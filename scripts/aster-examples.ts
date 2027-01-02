/**
 * Builds Aster's example robots, and the parts its imports are built with, into `public/`, for the app to serve; see
 * docs/architecture/aster.md. Calls no Onshape.
 *
 *     npm run aster:examples
 */
import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { loadGeometryKernel } from "../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../skill/part-library.ts";
import type { PartLibrary } from "../skill/src/library.ts";
import { LIBRARY_ROBOTS } from "../skill/src/assembly/library-robots.ts";
import { floatingIn } from "../skill/src/assembly/floating.ts";
import {
    type Assembly,
    isGamePiece,
    Loader
} from "../skill/src/assembly/load.ts";
import { buildRobot } from "../skill/src/assembly/build-robot.ts";
import { check, uncheckedReport } from "../skill/src/assembly/checks.ts";
import { ModelCache } from "../skill/src/assembly/model-cache.ts";
import { loadSandbox } from "../skill/src/assembly/sandbox.ts";
import { worldOf } from "../skill/src/assembly/world.ts";
import { type Built, hashOfCode, KEPT_IN, KeptRobots } from "./aster-kept.ts";
import {
    commonParts,
    filesOf,
    keyOf,
    type LibraryChoice,
    whatMakesParts
} from "./aster-parts.ts";
import {
    countsOf,
    foundOn,
    inchesOf,
    limitsOf,
    notOkayed,
    overLimit,
    overlapsOf,
    pairOf
} from "./robot-checks.ts";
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
        name: "Thriftybot elevator",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/elevator/Elevator.assembly.json"
    },
    {
        id: "wcp-elevator",
        name: "WCP belt elevator",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/wcp-elevator/Elevator.assembly.json"
    },
    {
        id: "coral-robot",
        name: "Simple coral robot",
        file: "skill/plugin/frcdesign/skills/frc-parts/examples/coral-robot/Robot.assembly.json"
    }
];

/** Robots teams played with. Their pages show no checks. */
const LIBRARY = LIBRARY_ROBOTS.map(({ id, name, file, record }) => ({
    id,
    name,
    file: `robots/${id}/${file}`,
    record
}));

/** What articles draw: each of `LESSON_IDS`. Those with a library robot in them have its overlaps, which it's checked for. */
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
        isLesson: true as const,
        hasRobot: true as const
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
    },
    {
        id: "reefscape-lessons",
        name: "Reefscape's field and game pieces",
        file: "articles/models/reefscape-lessons/Scenes.assembly.json",
        isLesson: true as const,
        hasRobot: true as const
    },
    {
        id: "climb-lessons",
        name: "Climbs",
        file: "fields/2022/Citrus 2022 On Hangar.assembly.json",
        isLesson: true as const,
        hasRobot: true as const
    }
];

const root = resolve(import.meta.dirname, "..");
/** Marks a process of its own, which is sent its {@link Task}. */
const CHILD = "--child";
const inPublic = (path: string) => join(root, "public", path);
const folders = [exampleFilePath(""), partFilePath("")].map((path) =>
    dirname(inPublic(path))
);

const all: (Omit<DesignExample, "manifest"> & {
    file: string;
    hasRobot?: true;
})[] = [...EXAMPLES, ...LESSONS, ...LIBRARY];
/** Those that take longest first, so that none is left to finish alone. */
const LARGEST_FIRST = all.toSorted(
    (a, b) => Number(!!b.record) - Number(!!a.record)
);

/** A deploy doesn't compare what the checks find, as its pull request did, and two that each pass can't stop it together. */
const isDeploy = process.env.ASTER_BUILD_FOR === "deploy";

/** Every robot and prebuilt part takes about 2 GB. */
const MOST_PART_BYTES = 5e9;

/** Holds the parts built for one robot, for the others and for the next build. */
const keptParts = (made: string) =>
    ModelCache.in(join(root, ".aster-parts"), made, MOST_PART_BYTES);

const keptDrawn = new KeptRobots<Built>(root, "drawn", ({ files }) =>
    files.every((hash) => existsSync(inPublic(exampleFilePath(hash))))
);
const keptChecked = new KeptRobots<{ sources: string[] }>(root, "checked");

/** What of a robot isn't as it was last built. */
interface RobotTask {
    robot: string;
    made: string;
    isDrawn: boolean;
    isCompared: boolean;
}

/** What it read, and what it drew if it was to. */
type RobotDone = { sources: string[] } | Built;

async function build({
    robot: id,
    made,
    isDrawn,
    isCompared
}: RobotTask): Promise<RobotDone> {
    const { name, file, record, isLesson } = all.find(
        (each) => each.id === id
    )!;
    await Promise.all([loadGeometryKernel(), loadSandbox()]);
    const loader = new Loader(await partLibrary(root, "examples"), {
        cache: keptParts(made)
    });
    const robot = loader.load(join(root, file));
    if (record) checkFloating(robot);
    if (isCompared && record) compareChecks(id, robot);
    if (isCompared && isLesson) checkLesson(robot);
    if (!isDrawn) return { sources: robot.paths };
    const { files, manifest, source } = buildRobot(
        loader,
        join(root, file),
        record || isLesson ? uncheckedReport : check,
        { isForWiki: !isLesson }
    );
    const sources = new Set(Object.values(source.files));
    const drawn = [...files].filter(([hash]) => !sources.has(hash));
    for (const [hash, bytes] of drawn) {
        writeFileSync(inPublic(exampleFilePath(hash)), bytes);
    }
    return {
        example: { id, name, record, isLesson, manifest },
        parts: robot.parts.flatMap(({ model: { part, choices } }) =>
            part && choices ? [{ part, choices }] : []
        ),
        files: drawn.map(([hash]) => hash),
        sources: robot.paths
    };
}

/** Parts that touch nothing mean an import left out what's between. Visitors see no checks on these, so it stops here. */
function checkFloating(robot: Assembly): void {
    const at = robot.placed("start");
    const floating = floatingIn(
        robot.parts.flatMap((part, i) =>
            isGamePiece(part) ? [] : [worldOf(part, at[i])]
        ),
        robot.runs
    );
    if (!floating.length) return;
    const names = floating.map((group) =>
        group.map(({ part }) => part.id).join(", ")
    );
    throw new Error(
        `${robot.file.name} has parts that touch nothing else:\n${names.join("\n")}`
    );
}

/** An article's model shows how it's done, so nothing in it clips. */
function checkLesson(robot: Assembly): void {
    const overlaps = new Map(foundOn(robot)).get("overlap");
    if (!overlaps) return;
    throw new Error(
        `${robot.file.name} has parts that overlap:\n${overlaps.map(({ message, state }) => `${message} (state ${state})`).join("\n")}\nFix each, or accept it with why.`
    );
}

/** More for the checks to find than before means something moved, and nobody has looked at a new overlap. */
function compareChecks(id: string, robot: Assembly): void {
    const found = foundOn(robot);
    const { overlaps, gone } = notOkayed(overlapsOf(id), found);
    if (overlaps.length || gone.length) {
        const list = [
            ...overlaps.map(
                (finding) =>
                    `${finding.message} "${pairOf(finding)}": ${inchesOf(finding)}`
            ),
            ...gone.map((pair) => `${pair} is gone.`)
        ];
        throw new Error(
            `${id} has overlaps that its overlaps.json doesn't:\n${list.join("\n")}\nFix each, or look at it and add it under okayed with why. "npx tsx scripts/aster-check.ts ${id} --save" takes out those that are gone.`
        );
    }
    const more = overLimit(id, countsOf(found));
    if (!more.length) return;
    throw new Error(
        `The checks find more than before:\n${more.join("\n")}\nList them with "npx tsx scripts/aster-check.ts ${id}". Fix what's wrong, or if they're right, keep them with --save.`
    );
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

type Task = RobotTask | { parts: Record<string, LibraryChoice>; made: string };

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

/** All that decides what's drawn of a robot besides its files: the code, and the library. */
async function whatDraws(library: PartLibrary) {
    const { files, parts } = library;
    const code = (reportOn: string) =>
        hashOfCode(
            root,
            `export { buildRobot } from "skill/src/assembly/build-robot.ts";
            export { Loader } from "skill/src/assembly/load.ts";
            export { ${reportOn} } from "skill/src/assembly/checks.ts";`
        );
    return {
        unchecked:
            (await code("uncheckedReport")) + JSON.stringify([files, parts]),
        checked: (await code("check")) + JSON.stringify(library)
    };
}

async function buildAll(library: PartLibrary, made: string): Promise<Built[]> {
    const { checked, unchecked } = await whatDraws(library);
    const robots: Built[] = [];
    const left = LARGEST_FIRST.values();
    const work = async () => {
        for (const robot of left) {
            const { id, file, name, record, isLesson } = robot;
            const drawnWith =
                (record || isLesson ? unchecked : checked) +
                JSON.stringify([name, record, isLesson]);
            const kept = keptDrawn.get(id, file, drawnWith);
            const checkedWith =
                checked +
                (record ? JSON.stringify([limitsOf(id), overlapsOf(id)]) : "");
            const isCompared =
                (!!record || (!!isLesson && !robot.hasRobot)) &&
                !isDeploy &&
                !keptChecked.get(id, file, checkedWith);
            const started = Date.now();
            const done =
                kept && !isCompared
                    ? kept
                    : await apart<RobotDone>({
                          robot: id,
                          made,
                          isDrawn: !kept,
                          isCompared
                      });
            if (isCompared) {
                keptChecked.set(id, file, checkedWith, {
                    sources: done.sources
                });
            }
            if ("example" in done && !kept) {
                keptDrawn.set(id, file, drawnWith, done);
            }
            robots[all.indexOf(robot)] = kept ?? (done as Built);
            const took = Math.round((Date.now() - started) / 1000);
            console.log(
                done === kept ? `Kept ${id}` : `Built ${id} in ${took} s`
            );
        }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
    return robots;
}

const LAST_PARTS = "parts.json";
/** One that took too little to build to be worth a file. */
const QUICK = "quick";

interface LastParts {
    made: string;
    parts: Record<string, PrebuiltParts["parts"][string] | typeof QUICK>;
}

/** The last builds' parts that were made the same way, and whose files are there. */
function lastParts(made: string): LastParts["parts"] {
    const last = KEPT_IN.map((folder) => join(root, folder, LAST_PARTS))
        .filter((path) => existsSync(path))
        .map((path) => JSON.parse(readFileSync(path, "utf8")) as LastParts)
        .filter((each) => each.made === made);
    return Object.fromEntries(
        last
            .flatMap(({ parts }) => Object.entries(parts))
            .filter(
                ([, part]) =>
                    part === QUICK ||
                    Object.values(part).every((hash) =>
                        existsSync(inPublic(partFilePath(hash)))
                    )
            )
    );
}

/** Takes away what an earlier build left that this one's don't use. */
function keepOnly(pathOf: (hash: string) => string, hashes: string[]): void {
    const kept = new Set(hashes.map((hash) => basename(pathOf(hash))));
    const folder = dirname(inPublic(pathOf("")));
    for (const file of readdirSync(folder)) {
        if (!kept.has(file)) rmSync(join(folder, file));
    }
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
    const before = lastParts(made);
    const left = [...choices].filter(([key]) => !(key in before));
    console.log(`Building ${left.length} of ${choices.size} library parts`);
    // Dealt out, as those of one kind take about as long
    const shares = Array.from({ length: AT_ONCE }, (_, share) =>
        Object.fromEntries(left.filter((_, i) => i % AT_ONCE === share))
    );
    const built = await Promise.all(
        shares
            .filter((parts) => Object.keys(parts).length)
            .map((parts) => apart<PrebuiltParts["parts"]>({ parts, made }))
    );
    const all: LastParts["parts"] = {
        ...before,
        ...Object.fromEntries(built.flatMap((each) => Object.entries(each)))
    };
    const parts = Object.fromEntries(
        [...choices.keys()].map((key) => [key, all[key] ?? QUICK] as const)
    );
    writeFileSync(
        join(root, KEPT_IN[0], LAST_PARTS),
        JSON.stringify({ made, parts } satisfies LastParts)
    );
    return {
        made,
        parts: Object.fromEntries(
            Object.entries(parts).filter(
                (each): each is [string, PrebuiltParts["parts"][string]] =>
                    each[1] !== QUICK
            )
        )
    };
}

if (process.argv[2] === CHILD) {
    process.once("message", (task: Task) => {
        const built: Promise<unknown> =
            "robot" in task ? build(task) : buildParts(task.parts, task.made);
        built.then(
            (done) => process.send!(done, () => process.disconnect()),
            (error: unknown) => {
                console.error(error);
                process.exit(1);
            }
        );
    });
} else {
    for (const folder of folders) mkdirSync(folder, { recursive: true });
    const library = await partLibrary(root, "examples");
    const made = await whatMakesParts(root, library);
    keptParts(made);
    const robots = await buildAll(library, made);
    const prebuilt = await prebuild(library, robots, made);
    keepOnly(
        exampleFilePath,
        robots.flatMap(({ files }) => files)
    );
    keepOnly(
        partFilePath,
        Object.values(prebuilt.parts).flatMap((part) => Object.values(part))
    );
    const writeJson = (path: string, value: unknown) =>
        writeFileSync(inPublic(path), JSON.stringify(value));
    writeJson(
        EXAMPLES_PATH,
        robots.map(({ example }) => example)
    );
    writeJson(LIBRARY_PATH, library);
    writeJson(PARTS_PATH, prebuilt);
    console.log(
        `There are ${robots.length} example robots, and ${Object.keys(prebuilt.parts).length} of the library's parts`
    );
}
