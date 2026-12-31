/**
 * Builds Aster's example robots, and the parts its imports are built with, into `public/`, for the app to serve; see
 * docs/architecture/aster.md. Calls no Onshape.
 *
 *     npm run aster:examples
 */
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import type { PartLibrary } from "../skill/src/library.ts";
import { LIBRARY_ROBOTS } from "../skill/src/assembly/library-robots.ts";
import { floatingIn } from "../skill/src/assembly/floating.ts";
import { type Assembly, Loader } from "../skill/src/assembly/load.ts";
import { buildRobot } from "../skill/src/assembly/build-robot.ts";
import { ModelCache } from "../skill/src/assembly/model-cache.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import { worldOf } from "../skill/src/assembly/world.ts";
import {
    commonParts,
    filesOf,
    keyOf,
    type LibraryChoice,
    whatMakesParts
} from "./aster-parts.ts";
import { countsOf, foundOn, overLimit } from "./robot-checks.ts";
import {
    exampleFilePath,
    EXAMPLES_PATH,
    LIBRARY_PATH,
    partFilePath,
    PARTS_PATH,
    type DesignExample,
    type PrebuiltParts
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
    },
    {
        id: "intake-lessons",
        name: "Intakes with game pieces",
        file: "articles/models/intake-lessons/Arm With Cube.assembly.json",
        isLesson: true as const
    },
    {
        id: "component-lessons",
        name: "Components articles name",
        file: "articles/models/component-lessons/Components.assembly.json",
        isLesson: true as const
    },
    {
        id: "way-lessons",
        name: "Ways to join, mount and cut parts",
        file: "articles/models/way-lessons/Ways.assembly.json",
        isLesson: true as const
    }
];

const root = resolve(import.meta.dirname, "..");
/** Marks a process of its own, which is sent its {@link Task}. */
const CHILD = "--child";
const inPublic = (path: string) => join(root, "public", path);
const folders = [exampleFilePath(""), partFilePath("")].map((path) =>
    dirname(inPublic(path))
);

const all: (Omit<DesignExample, "manifest"> & { file: string })[] = [
    ...EXAMPLES,
    ...MADE_UP,
    ...LESSONS,
    ...LIBRARY
];

interface Built {
    example: DesignExample;
    /** The library's parts in it. */
    parts: LibraryChoice[];
}

/** Holds the parts built for one robot, for the others and for the next build. */
const keptParts = (made: string) =>
    ModelCache.in(join(root, ".aster-parts"), made);

async function build(id: string, made: string): Promise<Built> {
    const { name, file, record, isMadeUp, isLesson } = all.find(
        (each) => each.id === id
    )!;
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const loader = new Loader(await partLibrary(root, "examples"), {
        cache: keptParts(made)
    });
    const robot = loader.load(join(root, file));
    if (record) checkImport(id, robot);
    const { files, manifest, source } = buildRobot(loader, join(root, file), {
        isChecked: !record && !isLesson
    });
    const sources = new Set(Object.values(source.files));
    for (const [hash, bytes] of files) {
        if (sources.has(hash)) continue;
        writeFileSync(inPublic(exampleFilePath(hash)), bytes);
    }
    return {
        example: { id, name, record, isMadeUp, isLesson, manifest },
        parts: robot.parts.flatMap(({ model: { part, choices } }) =>
            part && choices ? [{ part, choices }] : []
        )
    };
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

async function buildParts(
    choices: Record<string, LibraryChoice>,
    made: string
): Promise<PrebuiltParts["parts"]> {
    await loadGeometryKernel();
    const cache = keptParts(made);
    const library = await partLibrary(root, "examples");
    const parts: PrebuiltParts["parts"] = {};
    const write = (bytes: Uint8Array) => {
        const hash = createHash("sha256").update(bytes).digest("hex");
        writeFileSync(inPublic(partFilePath(hash)), bytes);
        return hash;
    };
    for (const [key, choice] of Object.entries(choices)) {
        // Each has its own loader, so that none holds more than one's memory
        const loader = new Loader(library, { cache });
        const files = filesOf(loader, cache, choice, key);
        if (!files) continue;
        parts[key] = {
            measured: write(files.measured),
            drawn: write(files.drawn)
        };
    }
    return parts;
}

type Task =
    | { robot: string; made: string }
    | { parts: Record<string, LibraryChoice>; made: string };

/** Does it in a process of its own, since one robot alone takes minutes. */
function apart<T>(task: Task): Promise<T> {
    return new Promise((done, fail) => {
        const child = fork(import.meta.filename, [CHILD]);
        let built: T | undefined;
        child.on("message", (message) => (built = message as T));
        child.on("error", fail);
        child.on("exit", () =>
            built
                ? done(built)
                : fail(
                      new Error(
                          `Couldn't build ${"robot" in task ? task.robot : "the library's parts"}`
                      )
                  )
        );
        child.send(task);
    });
}

/** A robot takes over 3 GB, and CI's runners have 16. */
const AT_ONCE = 3;

async function buildAll(made: string): Promise<Built[]> {
    const robots: Built[] = [];
    const left = all.entries();
    const work = async () => {
        for (const [i, { id }] of left) {
            robots[i] = await apart({ robot: id, made });
        }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
    return robots;
}

/** Those the examples have, and those most robots do. */
async function prebuild(
    library: PartLibrary,
    robots: Built[],
    made: string
): Promise<PrebuiltParts> {
    const choices = new Map(
        [...commonParts(library), ...robots.flatMap(({ parts }) => parts)].map(
            (choice) => [keyOf(library, choice), choice]
        )
    );
    // Dealt out, as those of one kind take about as long
    const shares = Array.from({ length: AT_ONCE }, (_, share) =>
        Object.fromEntries([...choices].filter((_, i) => i % AT_ONCE === share))
    );
    const parts = await Promise.all(
        shares.map((parts) => apart<PrebuiltParts["parts"]>({ parts, made }))
    );
    return {
        made,
        parts: Object.fromEntries(
            parts.flatMap((share) => Object.entries(share))
        )
    };
}

if (process.argv[2] === CHILD) {
    process.once("message", (task: Task) => {
        const built =
            "robot" in task
                ? build(task.robot, task.made)
                : buildParts(task.parts, task.made);
        built.then(
            (done) => process.send!(done, () => process.disconnect()),
            (error: unknown) => {
                console.error(error);
                process.exit(1);
            }
        );
    });
} else {
    for (const folder of folders) {
        rmSync(folder, { recursive: true, force: true });
        mkdirSync(folder, { recursive: true });
    }
    const library = await partLibrary(root, "examples");
    const made = await whatMakesParts(root, library);
    keptParts(made);
    const robots = await buildAll(made);
    const prebuilt = await prebuild(library, robots, made);
    const writeJson = (path: string, value: unknown) =>
        writeFileSync(inPublic(path), JSON.stringify(value));
    writeJson(
        EXAMPLES_PATH,
        robots.map(({ example }) => example)
    );
    writeJson(LIBRARY_PATH, library);
    writeJson(PARTS_PATH, prebuilt);
    console.log(
        `Built ${robots.length} example robots, and ${Object.keys(prebuilt.parts).length} of the library's parts`
    );
}
