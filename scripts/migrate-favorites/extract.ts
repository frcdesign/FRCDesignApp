/**
 * Pulls the favorites out of the legacy Datastore export into one JSON file.
 *
 * Step one of the favorites migration; `build-sql.ts` turns what this writes into D1 statements.
 *
 *     npx tsx scripts/migrate-favorites/extract.ts db-export out/favorites.json
 *
 * A legacy favorite is addressed by its key path alone -
 * `libraries/<library>/library-user-data/<user>/favorites/<element>` - and carries nothing but the configuration it
 * opens with. Display order lives apart from it, in the owning `library-user-data` row's `favoriteOrder`.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { iterEntities } from "./datastore.ts";

interface Extracted {
    favorites: {
        libraryId: unknown;
        userId: unknown;
        elementId: unknown;
        configuration: unknown;
    }[];
    favoriteOrder: Map<string, unknown>;
    userLibrary: Map<string, unknown>;
}

export function extract(exportDir: string): Extracted {
    const folder = path.join(exportDir, "all_namespaces", "all_kinds");
    const files = fs.existsSync(folder)
        ? fs
              .readdirSync(folder)
              .filter((name) => name.startsWith("output-"))
              .map((name) => `${exportDir}/all_namespaces/all_kinds/${name}`)
              .sort()
        : [];
    if (!files.length) {
        console.error(`no export output files under ${exportDir}`);
        process.exit(1);
    }

    const favorites: Extracted["favorites"] = [];
    // Maps, as ids can look like numbers, which a plain object would put first
    const favoriteOrder = new Map<string, unknown>();
    const userLibrary = new Map<string, unknown>();
    for (const entity of iterEntities(files)) {
        const { kind, path: keyPath, props } = entity;
        if (kind === "favorites") {
            favorites.push({
                libraryId: keyPath[0][1],
                userId: keyPath[1][1],
                elementId: keyPath[2][1],
                configuration: props.defaultConfiguration ?? null
            });
        } else if (kind === "library-user-data") {
            favoriteOrder.set(
                `${String(keyPath[0][1])}|${String(keyPath[1][1])}`,
                props.favoriteOrder || []
            );
        } else if (kind === "user-data") {
            const library = ((props.settings || {}) as Record<string, unknown>)
                .library;
            if (library) userLibrary.set(String(keyPath[0][1]), library);
        }
    }
    return { favorites, favoriteOrder, userLibrary };
}

/** Python's `json.dumps` default formatting (", " and ": ", ASCII only), with bigints written whole. */
function pythonJson(value: unknown): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "bigint") return value.toString();
    if (
        typeof value === "boolean" ||
        typeof value === "number" ||
        typeof value === "string"
    ) {
        return JSON.stringify(value).replace(
            /[\x7f-￿]/g,
            (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0")
        );
    }
    if (Array.isArray(value)) return `[${value.map(pythonJson).join(", ")}]`;
    const entries =
        value instanceof Map
            ? [...value]
            : Object.entries(value as Record<string, unknown>);
    return `{${entries.map(([key, item]) => `${pythonJson(String(key))}: ${pythonJson(item)}`).join(", ")}}`;
}

const args = process.argv.slice(2);
if (args.length !== 2) {
    console.error("usage: extract.ts <export dir> <out.json>");
    process.exit(1);
}
const [exportDir, outPath] = args as [string, string];
const data = extract(exportDir);
fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
fs.writeFileSync(outPath, pythonJson(data));
console.log(
    `${data.favorites.length} favorites, ` +
        `${data.favoriteOrder.size} order rows, ` +
        `${data.userLibrary.size} known user libraries -> ${outPath}`
);
