/**
 * Builds Aster's example robots, and the parts library that browsers edit robots with, into `public/`, for the app to serve; see
 * docs/architecture/aster.md. Calls no Onshape.
 *
 *     npm run aster:examples
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import { Loader } from "../skill/src/assembly/load.ts";
import { buildRobot } from "../skill/src/assembly/publish.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    LIBRARY_PATH,
    type DesignExample
} from "../src/backend/features/aster/contract.ts";

const EXAMPLES = [
    {
        id: "reefscape",
        name: "Reefscape robot",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/robot/Robot.assembly.json"
    },
    {
        id: "thrifty-elevator",
        name: "Thrifty Bot elevator",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/elevator/Elevator.assembly.json"
    }
];

const root = resolve(import.meta.dirname, "..");
const inPublic = (path: string) => join(root, "public", path);
const folder = dirname(inPublic(exampleFilePath("")));

await Promise.all([loadGeometryKernel(), loadSandbox()]);
const library = await partLibrary(root, "examples");
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

writeFileSync(inPublic(LIBRARY_PATH), JSON.stringify(library));
const examples = EXAMPLES.map(({ id, name, file }): DesignExample => {
    const { files, manifest, built } = buildRobot(
        new Loader(library),
        join(root, file)
    );
    for (const [hash, bytes] of files.byHash) {
        // Nobody edits one
        if (built.includes(hash)) continue;
        writeFileSync(inPublic(exampleFilePath(hash)), bytes);
    }
    return { id, name, manifest };
});
writeFileSync(inPublic(EXAMPLES_PATH), JSON.stringify(examples));
console.log(`Built ${examples.length} example robots`);
