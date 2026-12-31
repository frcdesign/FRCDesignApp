/**
 * Runs the assembly checks on Aster's library robots, which the site shows without them, and lists what they find by kind.
 * Calls no Onshape.
 *
 *     npx tsx scripts/aster-check.ts                   every robot, by how many of each
 *     npx tsx scripts/aster-check.ts chill-out-2025    one robot, with each finding
 */
import { resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import { check } from "../skill/src/assembly/checks.ts";
import { LIBRARY_ROBOTS } from "../skill/src/assembly/library-robots.ts";
import { Loader } from "../skill/src/assembly/load.ts";
import type { Finding } from "../skill/src/assembly/report.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";

/** What these ask, a team's CAD doesn't say. */
const UNKNOWN_FROM_CAD = new Set(["shop", "defaults", "mass", "wiring"]);

const root = resolve(import.meta.dirname, "..");
const [only] = process.argv.slice(2);
const robots = LIBRARY_ROBOTS.filter(({ id }) => !only || id === only);
if (!robots.length) {
    const ids = LIBRARY_ROBOTS.map(({ id }) => id).join(", ");
    throw new Error(`"${only}" isn't a library robot. They are ${ids}`);
}

await Promise.all([loadGeometryKernel(), loadSandbox()]);
const library = await partLibrary(root, "examples");
for (const { id, name, file } of robots) {
    const robot = new Loader(library).load(`${root}/robots/${id}/${file}`);
    const { findings, guidance } = check(robot);
    const byCheck = new Map<string, Finding[]>();
    for (const finding of [...findings, ...guidance]) {
        if (UNKNOWN_FROM_CAD.has(finding.check)) continue;
        const known = byCheck.get(finding.check) ?? [];
        byCheck.set(finding.check, [...known, finding]);
    }
    const sorted = [...byCheck].sort(([, a], [, b]) => b.length - a.length);
    console.log(`\n${name}`);
    for (const [kind, found] of sorted) {
        console.log(`  ${kind}: ${found.length}`);
        if (!only) continue;
        for (const { message } of found) console.log(`    ${message}`);
    }
}
