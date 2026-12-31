/**
 * Builds Aster's example robots, and the parts its imports are built with, into `public/`, for the app to serve; see
 * docs/architecture/aster.md. Calls no Onshape.
 *
 *     npm run aster:examples
 */
import { fork } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import { LIBRARY_ROBOTS } from "../skill/src/assembly/library-robots.ts";
import { floatingIn } from "../skill/src/assembly/floating.ts";
import { type Assembly, Loader } from "../skill/src/assembly/load.ts";
import { buildRobot } from "../skill/src/assembly/build-robot.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import { worldOf } from "../skill/src/assembly/world.ts";
import { countsOf, foundOn, overLimit } from "./robot-checks.ts";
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
    },
    {
        id: "coral-robot",
        name: "Simple coral robot",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/coral-robot/Robot.assembly.json"
    }
];

/** The block CAD that the page about Aster shows. */
const MADE_UP = [
    { id: "tunnel-runner", name: "Tunnel Runner block CAD" },
    { id: "bridge-lift", name: "Bridge Lift block CAD" },
    { id: "anchor-chute", name: "Anchor Chute block CAD" }
].map((robot) => ({
    ...robot,
    file: `src/frontend/features/aster/examples/${robot.id}/Robot.assembly.json`,
    isMadeUp: true as const
}));

/** Robots teams played with. Their pages show no checks. */
const LIBRARY = LIBRARY_ROBOTS.map(({ id, name, file, record }) => ({
    id,
    name,
    file: `robots/${id}/${file}`,
    record
}));

/** What articles draw: each of `LESSON_IDS`. */
const LESSONS = [
    {
        id: "plate-lessons",
        name: "Plates to copy and to avoid",
        file: "articles/models/plate-lessons/Plates.assembly.json",
        isLesson: true as const
    },
    {
        id: "shaft-lessons",
        name: "Shafts and bearings",
        file: "articles/models/shaft-lessons/Shafts.assembly.json",
        isLesson: true as const
    },
    {
        id: "block-lessons",
        name: "Coral robot in blocks",
        file: "articles/models/block-lessons/Blocks.assembly.json",
        isLesson: true as const
    },
    {
        id: "frame-lessons",
        name: "Frames and their joints",
        file: "articles/models/frame-lessons/Frames.assembly.json",
        isLesson: true as const
    },
    {
        id: "drive-lessons",
        name: "Drives to copy and to avoid",
        file: "articles/models/drive-lessons/Drives.assembly.json",
        isLesson: true as const
    },
    {
        id: "pivot-lessons",
        name: "Pivots on MAXSpline and HXL",
        file: "articles/models/pivot-lessons/Pivots.assembly.json",
        isLesson: true as const
    }
];

const root = resolve(import.meta.dirname, "..");
const inPublic = (path: string) => join(root, "public", path);
const folder = dirname(inPublic(exampleFilePath("")));

const all: (Omit<DesignExample, "manifest"> & { file: string })[] = [
    ...EXAMPLES,
    ...MADE_UP,
    ...LESSONS,
    ...LIBRARY
];

async function build(id: string): Promise<DesignExample> {
    const { name, file, record, isMadeUp, isLesson } = all.find(
        (each) => each.id === id
    )!;
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const loader = new Loader(await partLibrary(root, "examples"));
    if (record) checkImport(id, loader.load(join(root, file)));
    const { files, manifest, source } = buildRobot(loader, join(root, file), {
        isChecked: !record && !isLesson
    });
    const sources = new Set(Object.values(source.files));
    for (const [hash, bytes] of files) {
        if (sources.has(hash)) continue;
        writeFileSync(inPublic(exampleFilePath(hash)), bytes);
    }
    return { id, name, record, isMadeUp, isLesson, manifest };
}

/** Parts that touch nothing mean an import left out what's between, and more for the checks to find means something moved. Visitors see no checks on these, so it stops here. */
function checkImport(id: string, robot: Assembly): void {
    const at = robot.placed("start");
    const floating = floatingIn(
        robot.parts.map((part, i) => worldOf(part, at[i])),
        robot.runs
    );
    if (floating.length) {
        const names = floating.map((group) =>
            group.map(({ part }) => part.id).join(", ")
        );
        throw new Error(
            `${robot.file.name} has parts that touch nothing else:\n${names.join("\n")}`
        );
    }
    const more = overLimit(id, countsOf(foundOn(robot)));
    if (!more.length) return;
    const message = `The checks find more than before:\n${more.join("\n")}\nList them with "npx tsx scripts/aster-check.ts ${id}". Fix what's wrong, or if they're right, keep them with --save.`;
    // Two changes that each pass can't stop a deploy together
    if (process.env.GITHUB_EVENT_NAME === "pull_request") {
        throw new Error(message);
    }
    console.warn(message);
}

/** Each in a process of its own, since one alone takes minutes. */
function buildApart(id: string): Promise<DesignExample> {
    return new Promise((done, fail) => {
        const child = fork(import.meta.filename, [id]);
        let built: DesignExample | undefined;
        child.on("message", (message) => (built = message as DesignExample));
        child.on("error", fail);
        child.on("exit", () =>
            built ? done(built) : fail(new Error(`Couldn't build ${id}`))
        );
    });
}

/** A robot takes over 3 GB, and CI's runners have 16. */
const AT_ONCE = 3;

async function buildAll(): Promise<DesignExample[]> {
    const examples: DesignExample[] = [];
    const left = all.entries();
    const work = async () => {
        for (const [i, { id }] of left) examples[i] = await buildApart(id);
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
    return examples;
}

const [only] = process.argv.slice(2);
if (only) {
    process.send!(await build(only), () => process.disconnect());
} else {
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder, { recursive: true });
    const examples = await buildAll();
    writeFileSync(inPublic(EXAMPLES_PATH), JSON.stringify(examples));
    writeFileSync(
        inPublic(LIBRARY_PATH),
        JSON.stringify(await partLibrary(root, "examples"))
    );
    console.log(`Built ${examples.length} example robots`);
}
