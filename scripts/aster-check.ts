/**
 * Runs the assembly checks on Aster's library robots, which the site shows without them, and lists what they find by kind.
 * Calls no Onshape.
 *
 *     npx tsx scripts/aster-check.ts                   every robot, by how many of each
 *     npx tsx scripts/aster-check.ts chill-out-2025    one robot, with each finding
 *
 * With `--save`, what's found becomes the most a pull request may leave, in each robot's `checks.json`.
 */
import { resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import { LIBRARY_ROBOTS } from "../skill/src/assembly/library-robots.ts";
import { Loader } from "../skill/src/assembly/load.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import { countsOf, foundOn, saveLimits } from "./robot-checks.ts";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const isSaved = args.includes("--save");
const only = args.find((arg) => arg !== "--save");
const robots = LIBRARY_ROBOTS.filter(({ id }) => !only || id === only);
if (!robots.length) {
    const ids = LIBRARY_ROBOTS.map(({ id }) => id).join(", ");
    throw new Error(`"${only}" isn't a library robot. They are ${ids}`);
}

await Promise.all([loadGeometryKernel(), loadSandbox()]);
const library = await partLibrary(root, "examples");
for (const { id, name, file } of robots) {
    const loader = new Loader(library, { isDrawn: false });
    const found = foundOn(loader.load(`${root}/robots/${id}/${file}`));
    console.log(`\n${name}`);
    for (const [kind, findings] of found) {
        console.log(`  ${kind}: ${findings.length}`);
        if (!only) continue;
        for (const { message } of findings) console.log(`    ${message}`);
    }
    if (isSaved) saveLimits(id, countsOf(found));
}
