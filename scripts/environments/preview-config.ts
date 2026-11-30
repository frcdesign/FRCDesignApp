/**
 * Writes a Preview's wrangler configs from wrangler.jsonc and a built Worker
 * (`PreviewBuild`): `wrangler.preview.jsonc`, which `wrangler preview` reads,
 * and `wrangler.preview-migrations.jsonc`, whose top-level DB is the
 * Preview's, for `wrangler d1` commands. See docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/preview-config.ts pr-12 <d1-id> <kv-id> <build-dir>
 *     npx tsx scripts/environments/preview-config.ts origin pr-12
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "jsonc-parser";
import {
    previewOrigin,
    toPreviewName
} from "../../src/backend/features/environments/names.ts";
import {
    previewConfig,
    previewMigrationsConfig,
    workersSubdomainOf
} from "./preview-resources.ts";

function main(): void {
    const [first, second, third, fourth] = process.argv.slice(2);
    const base = parse(readFileSync("wrangler.jsonc", "utf8")) as Record<
        string,
        unknown
    >;
    if (first === "origin") {
        const name = toPreviewName(second);
        if (!name) throw new Error(`Not a Preview: ${second}`);
        console.log(previewOrigin(name, workersSubdomainOf(base)));
        return;
    }
    const name = toPreviewName(first);
    if (!name || !second || !third || !fourth) {
        throw new Error(
            "Usage: preview-config.ts <pr-N|seed> <d1-id> <kv-id> <build-dir>"
        );
    }
    const ids = { d1Id: second, kvId: third };
    const build = { dir: resolve(fourth) };
    const write = (path: string, config: unknown) =>
        writeFileSync(path, JSON.stringify(config, null, 4) + "\n");
    write("wrangler.preview.jsonc", previewConfig(base, name, ids, build));
    write(
        "wrangler.preview-migrations.jsonc",
        previewMigrationsConfig(base, name, ids, build)
    );
    console.log(`Wrote the ${name} Preview's wrangler configs.`);
}

main();
