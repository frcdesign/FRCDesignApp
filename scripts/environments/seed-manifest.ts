/**
 * Checks `seed.toml`, the seed's manifest. See docs/architecture/environments.md, "The seed".
 *
 *     npx tsx scripts/environments/seed-manifest.ts check   # what's missing, exiting 1 if anything is
 *     npx tsx scripts/environments/seed-manifest.ts json    # the groups, as the seed's build takes them
 */
import { readFileSync } from "node:fs";
import { readManifest } from "../../src/backend/features/environments/seed-manifest.ts";

function main(): void {
    const manifest = readManifest(
        readFileSync("seed.toml", "utf8"),
        readFileSync("fs.toml", "utf8")
    );
    const [command] = process.argv.slice(2);
    if (command === "check") {
        for (const problem of manifest.problems) console.error(problem);
        const unpinned = manifest.groups.filter(
            (group) => !group.versionId
        ).length;
        if (unpinned)
            console.error(
                `${unpinned} group(s) aren't pinned: the build loads their latest versions.`
            );
        process.exit(manifest.problems.length ? 1 : 0);
    }
    if (command === "json") {
        console.log(
            JSON.stringify({
                groups: manifest.groups,
                featureScripts: manifest.featureScriptsDocumentId !== undefined
            })
        );
        return;
    }
    throw new Error("Commands: check, json");
}

main();
