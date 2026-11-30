/**
 * Writes a Preview's wrangler configs from wrangler.jsonc: `wrangler.preview.jsonc`,
 * which the build and `wrangler preview` read, and `wrangler.preview-migrations.jsonc`,
 * whose top-level DB is the Preview's, for `wrangler d1` commands. See
 * docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/preview-config.ts pr-12 <d1-id> <kv-id>
 *     npx tsx scripts/environments/preview-config.ts origin pr-12
 */
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import {
    previewOrigin,
    toPreviewName
} from "../../src/backend/features/environments/names.ts";
import { previewConfig, previewMigrationsConfig } from "./preview-resources.ts";

function main(): void {
    const [first, second, third] = process.argv.slice(2);
    if (first === "origin") {
        const name = toPreviewName(second);
        if (!name) throw new Error(`Not a Preview: ${second}`);
        console.log(previewOrigin(name));
        return;
    }
    const name = toPreviewName(first);
    if (!name || !second || !third) {
        throw new Error("Usage: preview-config.ts <pr-N|seed> <d1-id> <kv-id>");
    }
    const base = parse(readFileSync("wrangler.jsonc", "utf8")) as Record<
        string,
        unknown
    >;
    const ids = { d1Id: second, kvId: third };
    const write = (path: string, config: unknown) =>
        writeFileSync(path, JSON.stringify(config, null, 4) + "\n");
    write("wrangler.preview.jsonc", previewConfig(base, name, ids));
    write(
        "wrangler.preview-migrations.jsonc",
        previewMigrationsConfig(base, name, ids)
    );
    console.log(`Wrote the ${name} Preview's wrangler configs.`);
}

main();
