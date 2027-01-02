import {
    type ArticleId,
    ARTICLES,
    articleFor,
    excerptOf,
    LESSON_IDS
} from "./articles.ts";
import { TOPIC_IDS } from "./topics.ts";
import { ALL_MOVES } from "./view-ids.ts";
import { articleSchema } from "./article-schema.ts";
import { examplesOf, heldIn, readArticle } from "./read-article.ts";
import { framesOf, liftsOf, Mechanism } from "./motion.ts";
import { playedStops } from "./sequences.ts";
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { get } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi
} from "vitest";
import { agentSender, login } from "../app/session.ts";
import { lookAtRobot } from "../app/robots.ts";
import { propose, pull, robotDiff } from "../app/versions.ts";
import type { Send } from "../app/client.ts";
import type { PartLibrary } from "../library.ts";
import { command } from "../main.ts";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { readStep } from "../../../fs/tests/step-reader.ts";
import { partLibrary } from "../../part-library.ts";
import { check, drives, ratios, sweep, uncheckedReport } from "./checks.ts";
import { secondsFor } from "./ratio.ts";
import { sceneDrivesOf } from "./scene-drives.ts";
import { entryName, importStep } from "./import-step.ts";
import { madeToSize } from "./made-to-size.ts";
import { snapped } from "./snap.ts";
import { swapFor, swaps } from "./swaps.ts";
import { buildRobot } from "./build-robot.ts";
import { loadSandbox } from "./sandbox.ts";
import { billOfMaterials, describe as describeAssembly } from "./describe.ts";
import { findEnergyChains } from "./energy-chain-finder.ts";
import { exportStep } from "./export-step.ts";
import { StepFile } from "./step-file.ts";
import { OWN_MOTORS } from "./motors.ts";
import { changed, fix } from "./fix.ts";
import { setSize, sizesIn } from "./sizing.ts";
import { hang } from "./hang.ts";
import { gearing, gearingIn } from "./gearing.ts";
import { holeFits } from "./hole-fits.ts";
import { type JointOptions, joints } from "./joints.ts";
import { type PlugOptions, plugs } from "./plugs.ts";
import { ModelCache } from "./model-cache.ts";
import { readPart, writePart } from "./part-file.ts";
import { query } from "./query.ts";
import { nearPart } from "./near.ts";
import { drawPlate, tubeFrom } from "./plate.ts";
import { fillShaft, shaftLayouts } from "./shaft-layout.ts";
import { stackShaft } from "./shaft-stack.ts";
import {
    type Assembly,
    type KeptPart,
    type KeptParts,
    Loader
} from "./load.ts";
import { LIBRARY_ROBOTS } from "./library-robots.ts";
import { type ArticlePart, CHECK_IDS, type Finding } from "./report.ts";
import { posedMesh } from "./posed-mesh.ts";
import { isCable, isLoop } from "./cables.ts";
import type { AssemblyScene, SceneUpdate } from "./scene.ts";
import { type PlacedComment, WORKING_MINUTES } from "./comment.ts";
import { commentsFolder } from "./comments.ts";
import { diffScenes, groupChanges, groupMove } from "./diff.ts";
import {
    areaOf,
    cornersOf,
    edgeOf,
    isInside,
    nearestTo,
    outlineOf,
    ribbedOf,
    rounded,
    squarePockets,
    trussOf,
    trussPockets
} from "./outline.ts";
import { cornersFor } from "./corners.ts";
import type { Point } from "./footprint.ts";
import { overlap, overlaps } from "./overlap.ts";
import {
    directionFrom,
    type Frame,
    frame,
    inverse,
    pointFrom,
    turnedAbout,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { ropePath } from "./rope-path.ts";
import { Fitter } from "./fit.ts";
import { wiringOf } from "./wiring.ts";
import { wiringReport } from "./wiring-report.ts";
import { moved, worldOf } from "./world.ts";
import { fromBase64, packMeshes, unpackMeshes } from "./mesh-pack.ts";
import { publish } from "./publish.ts";
import { serveViewer } from "./serve.ts";
import type { PublishIn } from "../../../src/backend/features/aster/contract.ts";
import { spinsOf } from "./spins.ts";
import { withSlides } from "./tensioner-slides.ts";
import { categoryOf, isGuess } from "./category.ts";
import { roleFields, roleOf } from "./roles.ts";
import { toScene, touchingIn } from "./to-scene.ts";
import { makeShape } from "./shapes.ts";

// Building parts takes a CI machine far longer, as in the fs project
vi.setConfig({ testTimeout: 60_000 });

const ROOT = resolve(import.meta.dirname, "../../..");
let library: PartLibrary;
let loader: Loader;
let folder: string;

beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), "assembly-"));
    [library] = await Promise.all([
        partLibrary(ROOT, "test", [
            "hardware",
            "bearingHats",
            "bushings",
            "bearings",
            "blockMotors",
            "blockPlanetaries",
            "blockSwerves",
            "customPulleys",
            "electronics",
            "fasteners",
            "gears",
            "motors",
            "pulleys",
            "spacers",
            "rollerHardware",
            "sensors",
            "shaftHardware",
            "shaftSpacers",
            "sprockets",
            "elevatorBlocks",
            "elevatorHardware",
            "elevatorPlates",
            "chainAttachments",
            "tensioners",
            "tubePlugs",
            "wheels"
        ]),
        loadGeometryKernel(),
        loadSandbox()
    ]);
    loader = new Loader(library);
}, 120_000);

afterAll(() => rmSync(folder, { recursive: true, force: true }));

function save(name: string, content: string): string {
    const path = join(folder, name);
    writeFileSync(path, content);
    return path;
}

/** One of our shapes, as another CAD program would give it. */
function saveStep(name: string, shape: object): void {
    const solids = new Solids();
    save(
        name,
        solids.step(makeShape(solids, name, shape as never, "in").solid)
    );
    solids.dispose();
}

function load(parts: object, rest: object = {}) {
    const file = { format: 1, name: "Test", units: "in", parts, ...rest };
    return loader.load(save("test.assembly.json", JSON.stringify(file)));
}

/** What's wrong with an assembly, then what there is to consider. */
function allOf(assembly: Assembly): Finding[] {
    const { findings, guidance } = check(assembly);
    return [...findings, ...guidance];
}

/** Each finding as its check and parts. */
function found(parts: object, rest: object = {}): string[] {
    return allOf(load(parts, rest)).map((finding) =>
        [finding.check, ...finding.parts].join(" ")
    );
}

/** The same, with nothing asked about what holds bearings in, or about a screw alone in what's being tried. */
function fits(parts: object, rest: object = {}): string[] {
    return found(parts, rest).filter(
        (each) =>
            !each.startsWith("bearing-retention") &&
            !each.startsWith("screw-alone")
    );
}

const HOLES = [
    [1, 1],
    [3, 1]
];
const plate = (changes: object = {}, diameter = 0.201) => ({
    shape: "plate",
    material: "aluminum",
    thickness: 0.25,
    corner: 0.25,
    outline: [
        [0, 0],
        [4, 0],
        [4, 2],
        [0, 2]
    ],
    holes: { m: { at: HOLES, diameter } },
    ...changes
});
const screw = (length: string, on: string | string[], size = "NO_10_32") => ({
    part: "fasteners/screw",
    choices: {
        vendor: "GENERIC",
        size,
        head: "BUTTON",
        finish: "BLACK",
        length
    },
    on
});
const nut = (on: string | string[], size = "NO_10_32") => ({
    part: "fasteners/nut",
    choices: { vendor: "GENERIC", size, type: "NYLOCK" },
    on
});

/** 3 in across. */
const SQUARE = [
    [-1.5, -1.5],
    [1.5, -1.5],
    [1.5, 1.5],
    [-1.5, 1.5]
];

/** Two plates face to face, held by two screws and their nuts. */
const JOINT = {
    Bottom: plate(),
    Top: plate({ on: "Bottom.m#1", by: "m#1.back" }),
    Screws: screw("IN_0_75", "Top.m"),
    Nuts: nut("Bottom.m.back")
};

const ROBOTS = join(import.meta.dirname, "../../../robots");

const wholeOf = (id: string) =>
    LIBRARY_ROBOTS.find((robot) => robot.id === id)?.file ??
    "Robot.assembly.json";

const hasPose = (folder: string, file: string, pose: string): boolean => {
    const { poses = {} } = JSON.parse(
        readFileSync(join(folder, file), "utf8")
    ) as { poses?: Record<string, unknown> };
    return Object.hasOwn(poses, pose);
};

const partIn = (folder: string, file: string, name: string): boolean => {
    const { parts, runs, energyChains } = JSON.parse(
        readFileSync(join(folder, file), "utf8")
    ) as Record<
        "parts" | "runs" | "energyChains",
        Record<string, { assembly?: string }>
    >;
    const [first, ...rest] = name.split("/");
    const named = { ...parts, ...runs, ...energyChains };
    const entry = Object.hasOwn(named, first) ? named[first] : undefined;
    if (!entry || !rest.length) return !!entry;
    if (!entry.assembly) return false;
    const path = join(folder, entry.assembly);
    return partIn(dirname(path), basename(path), rest.join("/"));
};

it("has each library robot's assembly", () => {
    const missing = LIBRARY_ROBOTS.map(({ id, file }) =>
        join(ROBOTS, id, file)
    ).filter((path) => !existsSync(path));
    expect(missing).toEqual([]);
});

const EXAMPLES = join(ROOT, "skill/plugin/frcdesign/skills/frc-parts/examples");

/** The robots of ours that articles show, by their id in the app. */
const OURS: Partial<Record<string, string>> = {
    reefscape: join(EXAMPLES, "robot"),
    "thrifty-elevator": join(EXAMPLES, "elevator"),
    "wcp-elevator": join(EXAMPLES, "wcp-elevator"),
    "coral-robot": join(EXAMPLES, "coral-robot"),
    ...Object.fromEntries(
        LESSON_IDS.map((id) => [id, join(ROOT, "articles/models", id)])
    ),
    "climb-lessons": join(ROOT, "fields/2022")
};

it("has what each article points to, and an article for each check that names one", () => {
    const known: string[] = [
        ...TOPIC_IDS,
        ...LIBRARY_ROBOTS.map(({ id }) => id)
    ];
    for (const [topic, article] of Object.entries(ARTICLES)) {
        expect(known).toContain(topic);
        const { sections } = article;
        const ids = sections.map(({ id }) => id);
        expect(new Set(ids).size).toBe(ids.length);
        const examples = sections.flatMap(examplesOf);
        expect(articleSchema.safeParse(article).error).toBeUndefined();
        for (const { title } of examples) {
            expect(title, "its team and year go in source").not.toMatch(
                /^FRC /
            );
        }
        for (const section of sections) {
            const titles = examplesOf(section).map(({ title }) => title);
            expect(new Set(titles).size, section.title).toBe(titles.length);
        }
        const shown = examples.flatMap((example) => {
            const drawn = example.model;
            if (!drawn) return [];
            const { around = [], faint = [] } = example;
            const { moves = ALL_MOVES } = example;
            const rest = [
                ...around,
                ...faint,
                ...heldIn(example).flatMap(({ parts }) => parts),
                ...(moves === ALL_MOVES ? [] : [moves])
            ];
            return [
                { ...drawn, parts: drawn.parts && [...drawn.parts, ...rest] }
            ];
        });
        const gone = shown.flatMap(
            ({ robot: id, file, parts = [], view, pose }) => {
                const folder = OURS[id] ?? join(ROBOTS, id);
                const isSmall =
                    LESSON_IDS.includes(id) &&
                    !!file &&
                    existsSync(join(folder, file));
                // A robot's own article can show all of it, and a small model has only what it's about. Any other picks something out, or a pose
                if (!parts.length && !view && !pose && topic !== id && !isSmall)
                    return [id];
                if (pose && !hasPose(folder, file ?? wholeOf(id), pose)) {
                    return [`${id} ${pose}`];
                }
                return parts.filter((part) => !partIn(folder, file!, part));
            }
        );
        expect(gone).toEqual([]);
        const read = JSON.stringify(readArticle(topic, "https://a"));
        const own = [
            ...read.matchAll(/https:\/\/a\/aster\/articles\/([\w#-]+)/g)
        ];
        expect(own.length).toBeGreaterThan(0);
        for (const [, part] of own) {
            const isWhole = !part.includes("#");
            expect(
                isWhole
                    ? ARTICLES[part as ArticleId]
                    : excerptOf(part as ArticlePart)
            ).toBeDefined();
        }
    }
    const parts = [
        ...CHECK_IDS.flatMap((check) => articleFor(check) ?? []),
        "elevator#holding" as const
    ];
    for (const part of parts) expect(excerptOf(part)).toBeDefined();
});

it("has every small model in the one that's built for its folder", () => {
    for (const id of LESSON_IDS) {
        const folder = OURS[id]!;
        const files = readdirSync(folder).filter((file) =>
            file.endsWith(".assembly.json")
        );
        const inside = files.map((file) =>
            readFileSync(join(folder, file), "utf8")
        );
        const alone = files.filter(
            (file) => !inside.some((text) => text.includes(`"${file}"`))
        );
        expect({ id, alone }).toEqual({ id, alone: [expect.any(String)] });
    }
});

describe("looking at one part", () => {
    it("says what holds it and what it's against, however it's named", () => {
        save(
            "held.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Held",
                units: "in",
                parts: JOINT
            })
        );
        const whole = load({
            Joint: { assembly: "held.assembly.json" },
            Beside: plate({ at: [4.04, 0, 0] }),
            Away: plate({ at: [9, 0, 0] })
        });
        const near = nearPart(whole, "Joint/Bottom");
        expect(near).toMatchObject({
            part: "Joint/Bottom",
            is: "plate",
            size: ["4 in", "2 in", "0.25 in"],
            fastened: [
                {
                    to: ["Joint/Top"],
                    by: ["Joint/Screws#1", "Joint/Screws#2"],
                    nuts: ["Joint/Nuts#1", "Joint/Nuts#2"]
                }
            ],
            touches: [],
            close: [{ part: "Beside", is: "plate" }]
        });
        expect(nearPart(whole, "bottom")).toEqual(near);
        expect(nearPart(whole, "Joint/Screws")).toMatchObject({
            copies: 2,
            is: "screw",
            holds: ["Joint/Bottom", "Joint/Top"],
            nuts: ["Joint/Nuts#1"]
        });
        expect(nearPart(whole, "Botto")).toEqual({ called: ["Joint/Bottom"] });
        expect(() => nearPart(whole, "Gone")).toThrow("no part named Gone");
    });

    it("lists the parts that share a name, rather than picking one", () => {
        save(
            "one.assembly.json",
            JSON.stringify({
                format: 1,
                name: "One",
                units: "in",
                parts: { Base: plate() }
            })
        );
        const whole = load({
            Left: { assembly: "one.assembly.json" },
            Right: { assembly: "one.assembly.json", at: [0, 0, 5] }
        });
        expect(nearPart(whole, "Base")).toEqual({
            called: ["Left/Base", "Right/Base"]
        });
    });
});

describe("asking with JavaScript", () => {
    const ask = (script: string) => query(load(JOINT), script);

    it("answers an expression or a body, with parts by their ids", () => {
        expect(ask("shafts.length // none")).toEqual({ answer: 0 });
        expect(
            ask(
                `const [top] = parts.filter((p) => p.id === "Top");
                return { top, against: touching(top), third: 1 / 3 };`
            )
        ).toEqual({
            answer: {
                top: "Top",
                against: ["Bottom", "Screws#1", "Screws#2"],
                third: 0.333
            }
        });
        expect(ask("parts.slice(0, 1).map((p) => { return p.id; })")).toEqual({
            answer: ["Bottom"]
        });
        expect(ask("undefined")).toEqual({ answer: null });
    });

    it("says what's wrong with a script, and keeps an answer short", () => {
        expect(() => ask("parts[0].weight")).toThrow("part has no weight");
        expect(() => ask("parts.")).toThrow("SyntaxError");
        const { answer, notShown } = ask(
            `Array.from({ length: 9000 }, () => "part")`
        );
        const { length } = answer as string[];
        expect(length).toBeLessThan(2000);
        expect(length + notShown!).toBe(9000);
        expect(() => ask(`"a".repeat(20000)`)).toThrow("Ask for less");
    });

    it("has nothing to reach but the assembly", () => {
        const { answer } = ask(
            `const outside = ["fetch", "XMLHttpRequest", "WebSocket", "importScripts", "indexedDB", "caches", "navigator", "location", "self", "window", "document", "postMessage", "process", "require", "setTimeout", "std", "os"];
            const all = new Function("return this")();
            return outside.filter((name) => name in all);`
        );
        expect(answer).toEqual([]);
        for (const name of ["constructor", "toString", "report"]) {
            expect(() =>
                ask(
                    `const said = JSON.parse(globalThis.askHost("${name}", "[]"));
                    if (said.error) throw new Error(said.error);
                    return said;`
                )
            ).toThrow(`There's no ${name}`);
        }
        expect(() => ask(`return import("fs")`)).toThrow();
    });
});

describe("checking a joint", () => {
    it("finds nothing wrong with a sound one, and counts its screws", () => {
        const report = check(load(JOINT));
        expect(report.findings).toEqual([]);
        expect(report.joints).toEqual([
            { between: ["Bottom", "Top"], fasteners: 2 }
        ]);
        expect(report.massUnknown).toEqual([]);
    });

    it.each([
        [
            "a hole too small",
            { Top: plate({ on: "Bottom.m#1", by: "m#1.back" }, 0.188) },
            "hole-size Screws Top"
        ],
        [
            "a hole too big",
            { Top: plate({ on: "Bottom.m#1", by: "m#1.back" }, 0.25) },
            "hole-size Screws Top"
        ],
        [
            "holes out of line",
            {
                Top: plate({
                    on: "Bottom.m#1",
                    by: "m#1.back",
                    at: [0.02, 0, 0]
                })
            },
            "hole-size Screws Bottom"
        ],
        ["no nut", { Nuts: nut("Bottom.m#1.back") }, "screw-hold Screws#2"],
        [
            "a screw too short for its nut",
            { Screws: screw("IN_0_625", "Top.m") },
            "screw-length Screws Nuts"
        ],
        [
            "a screw far too long",
            { Screws: screw("IN_1_5", "Top.m") },
            "screw-length Screws Nuts"
        ],
        [
            "another thread's nut",
            { Nuts: nut("Bottom.m.back", "NO_8_32") },
            "thread Screws Nuts"
        ],
        [
            "one screw",
            {
                Screws: screw("IN_0_75", "Top.m#1"),
                Nuts: nut("Bottom.m#1.back")
            },
            "single-screw Bottom Top"
        ],
        [
            "a nut on nothing",
            { Spare: { ...nut("Top"), at: [2, 1, 2] } },
            "loose-nut Spare"
        ],
        [
            "a part held by nothing",
            { Spare: { ...plate(), at: [0, 0, 3] } },
            "loose-part Spare"
        ],
        [
            "parts held only to each other",
            {
                Far: { ...plate(), at: [0, 0, 3] },
                Near: { ...plate(), at: [0, 0, 4], fixedTo: ["Far"] }
            },
            "loose-part Far Near"
        ]
    ])("finds %s", (_, changes, expected) => {
        expect(found({ ...JOINT, ...changes })).toContain(expected);
    });

    it("lets a screw through a big hole where a sleeve fills it", () => {
        const parts = {
            ...JOINT,
            Top: plate({ on: "Bottom.m#1", by: "m#1.back" }, 0.323)
        };
        const sleeve = (across: number, hole: number) => ({
            shape: "shaft",
            profile: "round",
            across,
            bore: 0.196,
            length: 0.25,
            material: "steel",
            at: [...HOLES[hole], 0.25]
        });
        const sleeved = (across: number) =>
            found({
                ...parts,
                "First Sleeve": sleeve(across, 0),
                "Second Sleeve": sleeve(across, 1)
            });
        const loose = "hole-size Screws Top";
        expect(sleeved(0.3125)).not.toContain(loose);
        expect(sleeved(0.25)).toContain(loose);
    });

    it("takes a tapped hole for a nut, if it's the screw's thread and deep enough", () => {
        const tapped = (tap: string, thickness: number) => ({
            Bottom: plate({
                thickness,
                holes: { m: { at: HOLES, diameter: 0.159, tap } }
            }),
            Top: JOINT.Top,
            Screws: screw("IN_0_5", "Top.m")
        });
        expect(check(load(tapped("#10-32", 0.25))).findings).toEqual([]);
        expect(found(tapped("#10-32", 0.125))).toContain(
            "screw-length Screws Bottom"
        );
        expect(found(tapped("#10-24", 0.25))).toContain("thread Screws Bottom");
    });

    it("doesn't take one threaded hole's thread for another's in line with it", () => {
        const tube = (tap: string) => ({
            Tube: {
                shape: "tube",
                size: [2, 1],
                wall: 0.125,
                material: "aluminum",
                length: 4,
                holes: {
                    near: {
                        at: [1, 0],
                        diameter: 0.201,
                        face: "+z",
                        through: false
                    },
                    far: {
                        at: [1, 0],
                        diameter: 0.159,
                        face: "-z",
                        through: false,
                        tap
                    }
                }
            },
            // Its end is still inside the tube
            Screw: screw("IN_0_5", "Tube.near")
        });
        const checks = found(tube("#10-32"));
        expect(checks).toContain("screw-hold Screw");
        expect(checks.join()).not.toContain("screw-length");
    });

    it("measures a screw's grip past a threaded hole's chamfer", () => {
        const collar = (length: string) =>
            found({
                Collar: { partNumber: "WCP-2208" },
                Arm: plate({
                    at: [0, 0, 0.25],
                    outline: [
                        [-1.3, -1.3],
                        [1.3, -1.3],
                        [1.3, 1.3],
                        [-1.3, 1.3]
                    ],
                    holes: {
                        clamp: {
                            at: [
                                [0, 1],
                                [0.5, 0.866],
                                [0, -1]
                            ],
                            diameter: 0.201
                        }
                    }
                }),
                Screws: screw(length, "Arm.clamp")
            }).filter((each) => each.startsWith("screw-length"));
        expect(collar("IN_0_625")).toEqual([]);
        expect(collar("IN_0_375")).toHaveLength(1);
    });

    it("takes a screw into a stand-in as held", () => {
        const parts = {
            Box: { shape: "box", size: [4, 2, 1], massLb: 1 },
            Top: plate({ on: "Box.end", at: [-2, -1, 0] }),
            Screws: screw("IN_0_5", "Top.m")
        };
        expect(found(parts)).toEqual([]);
    });
});

describe("checking what fits", () => {
    it("tells parts that touch from parts that overlap", () => {
        const box = { shape: "box", size: [1, 1, 1], massLb: 1 };
        const pair = (x: number) => ({
            A: { ...box, fixedTo: ["C"] },
            B: { ...box, at: [x, 0, 0], fixedTo: ["C"] },
            C: { ...box, at: [0, 5, 0] }
        });
        expect(found(pair(1))).toEqual([]);
        expect(found(pair(0.98))).toEqual(["overlap A B"]);
        expect(allOf(load(pair(0.98)))[0].message).toBe(
            "A and B overlap by 0.02 in."
        );
        // One wholly inside the other, whose surfaces never cross
        const inside = {
            ...pair(0),
            B: { ...pair(0).B, size: [0.5, 0.5, 0.5], at: [0, 0, 0.25] }
        };
        expect(found(inside)).toEqual(["overlap A B"]);
    });

    it("asks whether a change to a bought part makes the room", () => {
        const sprocket = (modified?: string) => ({
            Pipe: {
                shape: "shaft",
                profile: "round",
                across: 1.5,
                length: 2,
                material: "aluminum",
                at: [0, 0, -1]
            },
            Sprocket: {
                part: "sprockets/sprocket",
                choices: {
                    vendor: "WCP",
                    chain: "ANSI_25",
                    bore: "HXL",
                    teeth: "T60_ALUMINUM"
                },
                ...(modified && { modified })
            }
        });
        const overlaps = (modified?: string) => {
            const { findings, guidance } = check(load(sprocket(modified)));
            return [...findings, ...guidance]
                .filter((each) => each.check === "overlap")
                .map(({ severity, fix }) => [severity, fix]);
        };
        expect(overlaps()).toEqual([["error", undefined]]);
        expect(overlaps("Bored to 1.5 in")).toEqual([
            ["consideration", 'Check that "Bored to 1.5 in" makes the room.']
        ]);
    });

    it("checks that a plate's edge is even around a roller", () => {
        const arm = (outline: number[][], fixedTo = ["Roller"]) => ({
            Arm: {
                shape: "plate",
                material: "aluminum",
                thickness: 0.25,
                outline,
                holes: { axle: { at: [0, 0], diameter: 1.125 } },
                fixedTo
            },
            Roller: {
                shape: "cylinder",
                diameter: 2,
                length: 5,
                material: "polycarbonate",
                on: "Arm.axle"
            }
        });
        const end = (top: number, right = 1) => [
            [-1, -8],
            [right, -8],
            [right, top],
            [-1, top]
        ];
        const round = (offset: number) => [
            [-1, -8],
            [1, -8],
            ...Array.from({ length: 13 }, (_, i) => [
                Math.cos((i * Math.PI) / 12),
                Math.sin((i * Math.PI) / 12) + offset
            ])
        ];
        expect(found(arm(end(1)))).toEqual([]);
        expect(found(arm(round(0)))).toEqual([]);
        expect(found(arm(end(1.25)))).toEqual(["uneven-edge Arm Roller"]);
        expect(found(arm(end(1, 1.4)))).toEqual(["uneven-edge Arm Roller"]);
        expect(found(arm(round(0.2)))).toEqual(["uneven-edge Arm Roller"]);
        // Far from its hole on one side, it's a plate that holds other things too
        expect(found(arm(end(1, 6)))).toEqual([]);
    });

    it("checks a bearing's hole", () => {
        const holding = (diameter: number) => ({
            Plate: plate({
                holes: { b: { at: [2, 1], diameter } },
                fixedTo: ["Plate"]
            }),
            Bearing: { partNumber: "WCP-0783", on: "Plate.b" }
        });
        expect(fits(holding(1.125))).toEqual([]);
        expect(fits(holding(1.1))).toEqual(["bearing-fit Bearing Plate"]);
        expect(fits(holding(1.15))).toEqual(["bearing-fit Bearing Plate"]);

        const row = Array.from({ length: 6 }, (_, i) => [2 + 2 * i, 1]);
        const many = {
            Plate: plate({
                outline: [
                    [0, 0],
                    [14, 0],
                    [14, 2],
                    [0, 2]
                ],
                holes: { b: { at: row, diameter: 1.1 } },
                fixedTo: ["Plate"]
            }),
            Bearings: { partNumber: "WCP-0783", on: "Plate.b" }
        };
        const said = allOf(load(many)).filter(
            ({ check }) => check === "bearing-fit"
        );
        expect(said).toMatchObject([
            {
                message: "6 bearings are too big for their holes.",
                fix: "Make each hole 1.125 in. They're 1.1 in."
            }
        ]);
    });

    it("takes a shaft in a bearing, and what's round on it, as held", () => {
        const disc = (radius: number, thickness: number, at: number[]) =>
            plate({
                at,
                thickness,
                corner: 0.001,
                outline: Array.from({ length: 32 }, (_, i) => [
                    radius * Math.cos((i * Math.PI) / 16),
                    radius * Math.sin((i * Math.PI) / 16)
                ]),
                holes: {}
            });
        const loose = (x: number, others: object) =>
            found({
                Plate: plate({
                    holes: { b: { at: [2, 1], diameter: 1.125 } },
                    fixedTo: ["Plate"]
                }),
                Bearing: { partNumber: "WCP-0783", on: "Plate.b" },
                Shaft: disc(0.25, 4, [x, 1, -1]),
                ...others
            }).filter((each) => each.startsWith("loose-part"));
        expect(loose(2, {})).toEqual([]);
        expect(loose(3, {})).toContain("loose-part Shaft");
        const washer = (x: number, bore: number) => ({
            Washer: {
                ...disc(0.5, 0.25, [x, 1, 2]),
                holes: { bore: { at: [0, 0], diameter: bore } }
            }
        });
        expect(loose(2, washer(2, 0.505))).toEqual([]);
        // Not touching it, or only beside it
        expect(loose(2, washer(2, 0.8))).toEqual(["loose-part Washer"]);
        expect(loose(2, washer(3.5, 0.505))).toEqual(["loose-part Washer"]);
    });

    it("lets a hex bearing's race turn to meet its shaft, but not grow", () => {
        const shaft = (across: number, turn: number) => ({
            Plate: plate({
                holes: { b: { at: [2, 1], diameter: 1.125 } },
                fixedTo: ["Plate"]
            }),
            Bearing: { partNumber: "WCP-0783", on: "Plate.b" },
            Shaft: {
                shape: "shaft",
                profile: "hex",
                across,
                length: 2,
                material: "steel",
                at: [2, 1, -1],
                turn,
                fixedTo: ["Plate"]
            }
        });
        expect(fits(shaft(0.5, 0))).toEqual([]);
        expect(fits(shaft(0.5, 17))).toEqual([]);
        expect(fits(shaft(0.625, 17))).toEqual(["overlap Bearing Shaft"]);
    });

    it("lets a wheel on a hex shaft be turned any way, but not be off its axis", () => {
        const wheel = (turn: number, x = 0) =>
            found({
                Shaft: {
                    shape: "shaft",
                    profile: "hex",
                    across: 0.5,
                    length: 3,
                    material: "steel",
                    at: [x, 0, -1.5],
                    turn
                },
                Gear: { partNumber: "am-4331" }
            }).filter((each) => each.startsWith("overlap"));
        expect(wheel(17)).toEqual([]);
        expect(wheel(17, 0.1)).toEqual(["overlap Shaft Gear"]);
    });

    it("threads a screw into a block's own holes", () => {
        const into = (length: string, x: number) => {
            const Module = {
                part: "blockSwerves/sdsMk5n",
                choices: {
                    moduleType: "B",
                    driveMotor: "KRAKEN_X60",
                    steerMotor: "KRAKEN_X44",
                    drivePowerpoleBoard: "false",
                    steerPowerpoleBoard: "false",
                    lPlate: "NONE"
                },
                massLb: 5,
                connectors: { rail: { at: [x, 0, 0.125], zAxis: [0, 0, -1] } }
            };
            return fits(
                { Module, Screw: screw(length, "Module.rail") },
                { kind: "mechanism" }
            ).filter((each) => each.includes("Screw"));
        };
        expect(into("IN_0_1875", -4)).toEqual([]);
        expect(into("IN_0_125", -4)).toEqual(["screw-length Screw Module"]);
        expect(into("IN_0_1875", -4.25)).not.toEqual([]);
    });

    it("checks how far apart gears are", () => {
        const manifest = JSON.parse(
            readFileSync(
                join(ROOT, "featurescripts/gears/gears.gen.json"),
                "utf-8"
            )
        ) as {
            studios: { gear: { records: { name: string; values: object }[] } };
        };
        const { records } = manifest.studios.gear;
        const teeth = (count: number) =>
            records.find((each) =>
                new RegExp(`^${count}t .*\\(20 DP, 1/2`).test(each.name)
            )!;
        const [one, two] = [teeth(40), teeth(60)];
        const pair = (apart: number) => ({
            A: { part: "gears/gear", choices: one.values },
            B: { part: "gears/gear", choices: two.values, at: [apart, 0, 0] }
        });
        expect(found(pair(2.5))).toEqual([]);
        expect(found(pair(2.503))).toEqual([]);
        expect(found(pair(2.45))).toEqual(["gear-spacing A B"]);
        expect(found(pair(2.55))).toEqual(["gear-spacing A B"]);
        // Only near each other, not meant to mesh
        expect(found(pair(2.75)).join()).not.toContain("gear-spacing");

        const slanted = (helix?: number, x = 0) => ({
            shape: "gear",
            teeth: 18,
            pitch: 10,
            thickness: 0.5,
            helix,
            material: "steel",
            at: [x, 0, 0]
        });
        const meshed = (...helix: [number?, number?]) =>
            found({ A: slanted(helix[0]), B: slanted(helix[1], 1.8) }).filter(
                (each) => !each.startsWith("loose-part")
            );
        expect(meshed(20, -20)).toEqual([]);
        expect(meshed(20, 20)).toEqual(["gear-spacing A B"]);
        expect(meshed(20)).toEqual(["gear-spacing A B"]);
    });

    it("finds gears whose teeth can't line up", () => {
        const gear = (at: [number, number]) => ({
            shape: "gear",
            teeth: 18,
            pitch: 10,
            thickness: 0.5,
            material: "steel",
            at: [...at, 0]
        });
        const clashing = (third: [number, number]) =>
            check(
                load({ A: gear([0, 0]), B: gear([1.8, 0]), C: gear(third) })
            ).findings.filter((each) => each.check === "overlap");
        expect(clashing([3.6, 0])).toEqual([]);
        // Three in a ring, each against both others
        expect(clashing([0.9, 0.9 * Math.sqrt(3)])).toMatchObject([
            {
                message: expect.stringMatching(
                    /teeth of .* run into each other/
                )
            }
        ]);
    });

    it("asks again about an overlap that was okayed, once its parts move", () => {
        const box = (x: number) => ({
            shape: "box",
            size: [1, 1, 1],
            massLb: 1,
            at: [x, 0, 0]
        });
        const overlapping = (x: number, state?: string) =>
            check(
                load(
                    {
                        A: box(0),
                        B: box(x)
                    },
                    {
                        kind: "mechanism",
                        accept: [
                            {
                                check: "overlap",
                                parts: ["A", "B"],
                                why: "Foam",
                                state
                            }
                        ]
                    }
                )
            );
        const about = (x: number, state?: string) =>
            overlapping(x, state).findings.filter(
                ({ check }) => check === "overlap"
            );
        const [{ state, inFile }] = about(0.9);
        expect(inFile).toContain("needs this state");
        expect(about(0.9, state)).toEqual([]);
        expect(about(0.8, state)).toMatchObject([
            { inFile: expect.stringContaining("have changed") }
        ]);
    });

    it("finds screws that leave a nut strip's threads unused", () => {
        const into = (length: string) =>
            found({
                Plate: plate({
                    holes: {
                        m: {
                            at: [
                                [1, 1],
                                [2, 1]
                            ],
                            diameter: 0.201
                        }
                    }
                }),
                Strip: {
                    shape: "nutStrip",
                    stock: "WCP-1553",
                    length: 1.5,
                    on: "Plate.m#1.back",
                    by: "top1#1"
                },
                Screws: screw(length, "Plate.m")
            });
        expect(into("IN_0_5")).toEqual([
            "strip-thread Screws#1 Screws#2 Strip"
        ]);
        expect(into("IN_0_75")).toEqual([]);
    });

    it("finds a hole near a plate's edge or another hole", () => {
        const holes = (at: number[][]) => ({
            Plate: plate({ holes: { m: { at, diameter: 0.201 } } })
        });
        expect(found(holes([[0.15, 1]]))).toEqual(["hole-edge Plate"]);
        expect(
            found(
                holes([
                    [1, 1],
                    [1.25, 1]
                ])
            )
        ).toEqual(["hole-edge Plate", "hole-edge Plate"]);
    });
});

describe("checking limits", () => {
    const box = { shape: "box", size: [10, 10, 10], massLb: 10 };
    const parts = {
        Base: box,
        Slide: {
            ...box,
            size: [2, 2, 10],
            massLb: 5,
            on: "Base.end",
            fixedTo: ["Base"],
            moves: { type: "slide", axis: "x" }
        }
    };
    const rest = (limits: object) => ({
        limits,
        poses: { Out: { Slide: 12 } }
    });

    it.each([
        [
            {
                startSize: [10, 10, 20],
                perimeter: 40,
                reach: 8,
                height: 20,
                massLb: 15
            },
            []
        ],
        [{ startSize: [10, 9.9, 20] }, ["size"]],
        [{ perimeter: 39 }, ["size"]],
        [{ startHeight: 19 }, ["size Slide"]],
        [{ reach: 7 }, ["reach Slide"]],
        [{ massLb: 14 }, ["mass"]]
    ])("%j", (limits, expected) => {
        expect(found(parts, rest(limits))).toEqual(expected);
    });

    it("fits a start box turned any way", () => {
        const turned = { Base: { ...box, turn: 45 } };
        expect(found(turned, { limits: { startSize: [10, 10, 10] } })).toEqual(
            []
        );
    });

    it("names a part whose mass isn't known, and leaves it out", () => {
        const report = check(
            load({
                Base: box,
                Other: {
                    ...box,
                    massLb: undefined,
                    at: [20, 0, 0],
                    fixedTo: ["Base"]
                }
            })
        );
        expect(report.massUnknown).toEqual(["Other"]);
        expect(report.massGrams).toBeCloseTo(4535.92, 1);
    });

    it("finds an overlap only a pose makes", () => {
        const wall = {
            ...box,
            size: [1, 1, 5],
            massLb: 1,
            at: [13.2, 0, 14],
            fixedTo: ["Base"]
        };
        const report = check(load({ ...parts, Wall: wall }, rest({})));
        expect(report.findings).toMatchObject([
            { check: "overlap", parts: ["Slide", "Wall"], pose: "Out" }
        ]);
    });
});

describe("accepting a finding", () => {
    it("leaves it out, and says when it's no longer found", () => {
        const one = {
            ...JOINT,
            Screws: screw("IN_0_75", "Top.m#1"),
            Nuts: nut("Bottom.m#1.back")
        };
        const accept = [
            {
                check: "single-screw",
                parts: ["Top", "Bottom"],
                why: "It's meant to turn"
            }
        ];
        const report = check(load(one, { accept }));
        expect(report.findings).toEqual([]);
        expect(report.accepted).toMatchObject(
            accept.map(({ check, why }) => ({ check, why }))
        );
        expect(found(JOINT, { accept })).toEqual(["accept"]);
    });

    it("leaves it out only where the file is checked by itself, if it says so", () => {
        const accept = [
            {
                check: "screw-hold",
                parts: ["Screw"],
                why: "It threads into the frame",
                alone: true
            }
        ];
        const mechanism = {
            Plate: plate({ holes: { m: { at: [1, 1], diameter: 0.201 } } }),
            Screw: screw("IN_0_75", "Plate.m")
        };
        const about = (assembly: Assembly) =>
            allOf(assembly)
                .filter(({ check }) => check === "screw-hold")
                .map(({ parts }) => parts);
        expect(about(load(mechanism))).toEqual([["Screw"]]);
        expect(about(load(mechanism, { accept }))).toEqual([]);
        const inner = { format: 1, name: "In", units: "in", accept };
        save(
            "Inner.assembly.json",
            JSON.stringify({ ...inner, parts: mechanism })
        );
        expect(
            about(load({ Inner: { assembly: "Inner.assembly.json" } }))
        ).toEqual([["Inner/Screw"]]);
    });
});

describe("holes that match another part's", () => {
    const Gearbox = (rest: object = {}) => ({
        shape: "plate",
        material: "aluminum",
        thickness: 0.5,
        outline: [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1]
        ],
        holes: {
            output: { at: [0, 0], diameter: 1.125 },
            mount: {
                at: [
                    [0.75, 0],
                    [0, 0.75]
                ],
                diameter: 0.159,
                tap: "#10-32"
            }
        },
        ...rest
    });
    const Side = (holes: object, rest: object = {}) => ({
        shape: "plate",
        material: "aluminum",
        thickness: 0.25,
        outline: { wall: 0.25 },
        holes,
        ...rest
    });
    const holesIn = (assembly: Assembly, id: string) => {
        const { entry } = assembly.parts.find((part) => part.id === id)!.entry;
        return (entry as { holes: Record<string, object> }).holes;
    };
    const match = { match: "Gearbox.mount" };

    it("are where the other part's are, wide enough for its screws", () => {
        const at = (x: number) =>
            load({
                Gearbox: Gearbox({ at: [x, 2, 0.25], turn: 90 }),
                "Side Plate": Side({ gearbox: match }),
                Screws: {
                    shape: "cylinder",
                    diameter: 0.19,
                    length: 0.25,
                    on: "Side Plate.gearbox.back"
                }
            });
        const near = holesIn(at(3), "Side Plate").gearbox;
        expect(near).toMatchObject({
            at: [
                [3, 2.75],
                [2.25, 2]
            ]
        });
        expect((near as { diameter: number }).diameter).toBeCloseTo(0.2, 2);
        const moved = at(5);
        expect(holesIn(moved, "Side Plate").gearbox).toMatchObject({
            at: [
                [5, 2.75],
                [4.25, 2]
            ]
        });
        const screws = moved.parts.flatMap(({ id }, i) =>
            id.startsWith("Screws")
                ? [moved.placed("start")[i].origin[0] / 25.4]
                : []
        );
        expect(screws[0]).toBeCloseTo(5, 5);
        expect(screws[1]).toBeCloseTo(4.25, 5);
    });

    it("can match a part that's on another of the plate's holes", () => {
        const assembly = load({
            "Side Plate": Side({
                output: { at: [4, 1], diameter: 1.125 },
                gearbox: match
            }),
            Gearbox: Gearbox({ on: "Side Plate.output" })
        });
        expect(holesIn(assembly, "Side Plate").gearbox).toMatchObject({
            at: [
                [4.75, 1],
                [4, 1.75]
            ]
        });
    });

    it("go in a tube's side", () => {
        const assembly = load({
            Gearbox: Gearbox({ at: [3, -0.5, 1], zAxis: [0, -1, 0] }),
            Rail: {
                shape: "tube",
                size: [1, 2],
                wall: 0.125,
                length: 6,
                material: "aluminum",
                holes: {
                    gearbox: { match: "Gearbox.output", face: "-y" }
                }
            }
        });
        expect(holesIn(assembly, "Rail").gearbox).toMatchObject({
            at: [[3, 1]],
            diameter: 1.125
        });
    });

    it("say what can't be matched", () => {
        const made = (holes: object, rest: object = {}) =>
            load({
                Gearbox: Gearbox(rest),
                Block: { shape: "box", size: [1, 1, 1] },
                "Side Plate": Side(holes)
            });
        expect(() => made({ gearbox: match }, { zAxis: [1, 0, 0] })).toThrow(
            /points another way/
        );
        expect(() => made({ gearbox: { match: "Block.end" } })).toThrow(
            /no hole there, so give its diameter/
        );
        expect(() => made({ gearbox: { match: "Gearbox" } })).toThrow(
            /needs one of its holes/
        );
        expect(() => made({ gearbox: { ...match, at: [0, 0] } })).toThrow(
            /or match for the same holes/
        );
        expect(() =>
            made({ gearbox: match }, { on: "Side Plate.gearbox#1" })
        ).toThrow(/in a circle/);
    });
});

describe("parts spaced by their gears", () => {
    const gear = (teeth: number, rest: object = {}) => ({
        shape: "gear",
        teeth,
        pitch: 20,
        thickness: 0.5,
        bore: { profile: "round", across: 0.5 },
        ...rest
    });
    const shaft = (rest: object = {}) => ({
        shape: "shaft",
        profile: "round",
        across: 0.5,
        length: 2,
        material: "aluminum",
        ...rest
    });
    const spaced = (toward: number, ...pairs: [string, string][]) => ({
        at: [0, 0, 0.5],
        spaced: { pairs, toward }
    });
    const originOf = (assembly: Assembly, id: string) => {
        const index = assembly.parts.findIndex((part) => part.id === id);
        const { origin } = assembly.placed("start")[index];
        return origin.map((value) => value / 25.4);
    };
    const near = (...point: number[]) =>
        point.map((value) => expect.closeTo(value, 4) as number);

    it("go as far apart as their teeth need, and take what's on them along", () => {
        const driven = (teeth: number) =>
            originOf(
                load({
                    Motor: shaft({ at: [1, 2, 0] }),
                    Pinion: gear(12, { on: "Motor" }),
                    Shaft: shaft(spaced(90, ["Gear", "Pinion"])),
                    Gear: gear(teeth, { on: "Shaft" }),
                    Plate: {
                        shape: "plate",
                        material: "aluminum",
                        thickness: 0.25,
                        outline: { wall: 0.25 },
                        holes: {
                            shaft: { match: "Shaft.start", diameter: 1.125 }
                        }
                    },
                    Bearing: {
                        shape: "cylinder",
                        diameter: 1.125,
                        length: 0.25,
                        on: "Plate.shaft"
                    }
                }),
                "Bearing"
            );
        expect(driven(54)).toEqual(near(1, 3.65, 0.25));
        expect(driven(60)).toEqual(near(1, 3.8, 0.25));
    });

    it("reach two at once, on the side they're asked to", () => {
        const middle = (toward: number) =>
            originOf(
                load({
                    Motor: shaft(),
                    Output: shaft({ at: [3, 0, 0] }),
                    Pinion: gear(20, { on: "Motor" }),
                    "Output Gear": gear(60, { on: "Output" }),
                    Shaft: shaft(
                        spaced(
                            toward,
                            ["Idler", "Pinion"],
                            ["Idler", "Output Gear"]
                        )
                    ),
                    Idler: gear(40, { on: "Shaft" })
                }),
                "Shaft"
            );
        // 1.5 in from one and 2.5 in from the other
        const [x, y] = [(9 + 2.25 - 6.25) / 6, Math.sqrt(2.25 - (5 / 6) ** 2)];
        expect(middle(80)).toEqual(near(x, y, 0.5));
        expect(middle(-100)).toEqual(near(x, -y, 0.5));
    });

    it("go as far apart as a belt is long", () => {
        const pulley = (on: string) => ({
            shape: "pulley",
            belt: "5mm HTD",
            beltWidth: 0.354,
            teeth: 24,
            material: "PLA",
            on
        });
        const apart = (rest: object) => {
            const assembly = load(
                {
                    Motor: shaft(),
                    Shaft: shaft(spaced(0, ["Driven", "Driving"])),
                    Driving: pulley("Motor"),
                    Driven: pulley("Shaft")
                },
                {
                    runs: {
                        Belt: {
                            type: "belt",
                            around: ["Driving", "Driven"],
                            ...rest
                        }
                    }
                }
            );
            return originOf(assembly, "Shaft")[0];
        };
        // Half of what isn't on the pulleys, as they're the same size
        expect(apart({ teeth: 70 })).toBeCloseTo((((70 - 24) / 2) * 5) / 25.4);
        expect(() => apart({})).toThrow(/Belt needs its teeth/);
        expect(() => apart({ teeth: 20 })).toThrow(/too short/);
    });

    it("say why they can't be", () => {
        const made = (rest: object, output: object = { at: [9, 0, 0] }) =>
            load({
                Motor: shaft(),
                Output: shaft(output),
                Pinion: gear(20, { on: "Motor" }),
                "Output Gear": gear(60, { on: "Output" }),
                "Fine Gear": gear(20, { on: "Output", pitch: 32 }),
                Idler: gear(40, { on: "Shaft" }),
                Shaft: shaft(rest)
            });
        const pair: [string, string] = ["Idler", "Pinion"];
        expect(() => made(spaced(0, pair, ["Idler", "Output Gear"]))).toThrow(
            /Shaft: they're too far apart/
        );
        expect(() => made(spaced(0, ["Idler", "Fine Gear"]))).toThrow(
            /can't mesh: one is 20 DP and the other 32 DP/
        );
        expect(() => made(spaced(0, ["Idler", "Motor"]))).toThrow(
            /aren't two gears/
        );
        expect(() => made({ ...spaced(0, pair), at: [1, 0, 0] })).toThrow(
            /only the last number of its at/
        );
        expect(() => made(spaced(0, ["Idler", "Gone"]))).toThrow(
            /Gone, which isn't here/
        );
        expect(() => made(spaced(0, ["Pinion", "Idler"]))).toThrow(
            /in a circle/
        );
    });
});

describe("sizes", () => {
    const tube = {
        shape: "tube",
        size: [2, 1],
        wall: 0.125,
        length: "=height",
        material: "aluminum"
    };
    const SIZED = {
        height: { is: 20, why: "It fits under the trench", step: 0.5 },
        top: "=height - 1.5"
    };
    const near = (value: number) => expect.closeTo(value, 5) as number;
    const origin = (assembly: Assembly, id: string) => {
        const index = assembly.parts.findIndex((part) => part.id === id);
        const { origin: at } = assembly.placed("start")[index];
        return at.map((value) => value / 25.4);
    };

    it("works out formulas wherever there's a number", () => {
        const box = { shape: "box", size: [1, 1, "=max(1, height / 10)"] };
        const assembly = load(
            {
                Box: { ...box, at: ["=-top", "=2 * (height - 18)", 0.1] },
                Turned: { ...box, at: [0, "=sin(30) + down(0.7, 0.5)", 0] }
            },
            { sizes: SIZED, limits: { height: "=height" } }
        );
        expect(origin(assembly, "Box")).toEqual([-18.5, 4, 0.1].map(near));
        expect(origin(assembly, "Turned")).toEqual([0, 1, 0].map(near));
        expect(assembly.file.limits).toEqual({ height: 20 });
        expect(assembly.file.parts.Box).toMatchObject({ size: [1, 1, 2] });
    });

    it("says what's wrong with one", () => {
        const tried = (length: string, sizes: object = SIZED) => {
            return () => load({ Tube: { ...tube, length } }, { sizes });
        };
        expect(tried("=width")).toThrow(
            /parts\.Tube\.length needs a size named width.*height, top/
        );
        expect(tried("=height -")).toThrow("=height - ends too soon");
        expect(tried("=height; 1")).toThrow("can't have ; in it");
        expect(tried("=height / 0")).toThrow("doesn't come to a number");
        expect(tried("=constructor")).toThrow("needs a size named constructor");
        expect(tried("=a", { a: "=b", b: "=a" })).toThrow("a > b > a");
        expect(tried("=a", { a: { is: 2.2, step: 0.5 } })).toThrow(
            "use 2 or 2.5"
        );
        expect(tried("20")).toThrow("parts.Tube.length");
    });

    it("takes a size from another file, so that it's written once", () => {
        const inner = (units: string) => ({
            format: 1,
            name: "Inner",
            units,
            sizes: { height: { from: "test.assembly.json" } },
            parts: { Tube: tube }
        });
        const whole = {
            Inner: { assembly: "Inner.assembly.json" },
            Cap: { shape: "box", size: [1, 1, 1], at: [0, 0, "=top"] }
        };
        save("Inner.assembly.json", JSON.stringify(inner("in")));
        const assembly = load(whole, { sizes: SIZED });
        const [height, top] = sizesIn(assembly);
        expect(height.sets.map(({ id }) => id)).toEqual(["Cap", "Inner/Tube"]);
        expect(top.sets.map(({ id }) => id)).toEqual(["Cap"]);
        // By itself it's the same size, and changes with the other
        const alone = loader.load(join(folder, "Inner.assembly.json"));
        expect(alone.file.parts.Tube).toMatchObject({ length: 20 });
        expect(alone.paths).toContain(join(folder, "test.assembly.json"));

        save("Inner.assembly.json", JSON.stringify(inner("mm")));
        expect(() => load(whole, { sizes: SIZED })).toThrow(
            "Both have to be in the same"
        );
    });

    it("counts holes from a tube's end, so what's there stays as it gets longer", () => {
        const at = (height: number, on: string) =>
            origin(
                load(
                    {
                        Tube: {
                            shape: "tube",
                            stock: "WCP-0895",
                            length: "=height"
                        },
                        Nut: nut(on)
                    },
                    { sizes: { height } }
                ),
                "Nut"
            )[0];
        expect(at(20, "Tube.top1#-1")).toBeCloseTo(at(20, "Tube.top1#39"));
        expect(at(24, "Tube.top1#-1")).toBeCloseTo(at(20, "Tube.top1#-1") + 4);
        expect(() => at(20, "Tube.top1#0")).toThrow("no such connector");
        expect(() => at(20, "Tube.top1#-99")).toThrow("no such connector");
    });

    it("changes a size where it's written, and puts back one that can't be", () => {
        load({ Tube: tube }, { sizes: SIZED });
        const path = join(folder, "test.assembly.json");
        const before = readFileSync(path, "utf8");
        expect(() => setSize(loader, path, "height=20.2")).toThrow(
            "use 20 or 20.5"
        );
        expect(() => setSize(loader, path, "top=4")).toThrow(
            "Set height instead"
        );
        expect(readFileSync(path, "utf8")).toBe(before);
        expect(setSize(loader, path, "height=24")).toMatchObject({
            was: 20,
            is: 24,
            changes: ["Tube: length"]
        });
        expect(JSON.parse(readFileSync(path, "utf8"))).toMatchObject({
            sizes: { height: { ...SIZED.height, is: 24 }, top: SIZED.top },
            parts: { Tube: { length: "=height" } }
        });
    });

    it("never writes a number over a formula", () => {
        const text = JSON.stringify({
            parts: { Plate: { corner: "=edge", outline: { wall: "=edge" } } }
        });
        const edit = (at: string[], to?: unknown) => () =>
            changed(text, [{ at: ["parts", "Plate", ...at], to }]);
        expect(edit(["corner"], 2)).toThrow("is worked out as =edge");
        expect(edit(["outline"], { wall: 1 })).toThrow("outline");
        expect(edit(["outline"], { wall: "=edge", arcs: [] })).not.toThrow();
        expect(edit(["holes"], {})).not.toThrow();
        expect(edit([])).not.toThrow();
    });
});

describe("placing", () => {
    const at = (
        parts: object,
        id: string,
        rest: object = {},
        pose = "start"
    ) => {
        const { parts: shown } = describeAssembly(
            load(parts, rest),
            pose,
            id
        ) as {
            parts: { atMm: number[]; zAxis: number[]; xAxis: number[] }[];
        };
        return shown[0];
    };
    const box = { shape: "box", size: [1, 1, 1] };

    it("puts a part on each hole of a pattern, and names each", () => {
        const { parts } = load(JOINT);
        expect(parts.map(({ id }) => id)).toEqual([
            "Bottom",
            "Top",
            "Screws#1",
            "Screws#2",
            "Nuts#1",
            "Nuts#2"
        ]);
        expect(at(JOINT, "Nuts#2")).toMatchObject({
            atMm: [76.2, 25.4, 0],
            zAxis: [0, 0, -1]
        });
    });

    it("takes what's on a part along as it moves", () => {
        const parts = {
            Arm: { ...box, moves: { type: "turn", axis: "z" } },
            Tip: { ...box, on: "Arm", at: [2, 0, 0] }
        };
        expect(
            at(parts, "Tip", { poses: { Out: { Arm: 90 } } }, "Out")
        ).toMatchObject({ atMm: [0, 50.8, 0], xAxis: [0, 1, 0] });
    });

    it("places another assembly's parts, in its own units", () => {
        const inner = {
            format: 1,
            name: "Inner",
            units: "mm",
            parts: {
                A: { ...box, at: [10, 0, 0] },
                B: { ...box, on: "A", at: [0, 5, 0] }
            }
        };
        save("Inner.assembly.json", JSON.stringify(inner));
        const parts = {
            Arm: { assembly: "Inner.assembly.json", at: [1, 0, 0], turn: 90 },
            On: { ...box, on: "Arm/B" }
        };
        expect(at(parts, "Arm/B").atMm).toEqual([20.4, 10, 0]);
        expect(at(parts, "On").atMm).toEqual([20.4, 10, 0]);
    });

    it("reads a part from a STEP file, with its holes", () => {
        saveStep("Plate.step", plate());
        const parts = {
            ...JOINT,
            Bottom: {
                step: "Plate.step",
                category: "plate",
                material: "aluminum",
                connectors: {
                    m: { at: [1, 1, 0.25] },
                    a: { at: [1, 1, 0], zAxis: [0, 0, -1] },
                    b: { at: [3, 1, 0], zAxis: [0, 0, -1] }
                }
            },
            Top: plate({ on: "Bottom.m", by: "m#1.back" }),
            Nuts: nut(["Bottom.a", "Bottom.b"])
        };
        expect(found(parts)).toEqual([]);
    });

    it("guesses how a STEP part is made only where its shape shows it", () => {
        const categories = {
            Sheet: plate(),
            Tube: { shape: "tube", size: [1, 1], wall: 0.125, length: 6 },
            Shaft: { shape: "shaft", profile: "hex", across: 0.5, length: 3 },
            // Thicker than sheet, and it could be printed or milled
            Block: plate({ thickness: 0.7 })
        };
        for (const [name, shape] of Object.entries(categories)) {
            saveStep(`${name}.step`, shape);
        }
        const kinds = (more: object = {}) =>
            load(
                Object.fromEntries(
                    Object.keys(categories).map((name) => [
                        name,
                        { step: `${name}.step`, ...more }
                    ])
                )
            ).parts.map((part) => [categoryOf(part), isGuess(part)]);
        expect(kinds()).toEqual([
            ["plate", true],
            ["stock", true],
            ["stock", true],
            ["other", false]
        ]);
        expect(kinds({ category: "print" })).toEqual(
            Array.from({ length: 4 }, () => ["print", false])
        );
    });

    it.each([
        [
            "a part that isn't there",
            { A: { ...box, on: "B" } },
            /A is on B, but there's no part B/
        ],
        [
            "a connector that isn't there",
            { A: box, B: { ...box, on: "A.side" } },
            /There are: start, end/
        ],
        [
            "parts mounted in a circle",
            { A: { ...box, on: "B" }, B: { ...box, on: "A" } },
            /in a circle: A on B on A/
        ],
        [
            "a field it doesn't know",
            { A: { ...box, colour: "red" } },
            /parts.A.*colour/
        ],
        [
            "a choice the part lacks",
            { A: { part: "fasteners/screw", choices: { thread: "x" } } },
            /A: fasteners\/screw has no input thread/
        ]
    ])("names %s", (_, parts, message) => {
        expect(() => load(parts)).toThrow(message);
    });
});

it("shows a file as it changes, to this computer alone", async () => {
    const parts = { Base: plate() };
    const file = { format: 1, name: "One", units: "in", parts };
    const path = save("viewed.assembly.json", JSON.stringify(file));
    const viewer = await serveViewer(loader, path, "<p>page</p>", 0);
    const scene = async () =>
        (await (await fetch(`${viewer.url}scene`)).json()) as {
            scene?: { name: string };
            error?: string;
        };
    try {
        expect((await scene()).scene?.name).toBe("One");
        save("viewed.assembly.json", "{");
        await vi.waitFor(
            async () => expect((await scene()).error).toMatch(/isn't JSON/),
            5000
        );
        save("viewed.assembly.json", JSON.stringify({ ...file, name: "Two" }));
        await vi.waitFor(
            async () => expect((await scene()).scene?.name).toBe("Two"),
            5000
        );
        const status = await new Promise((done) =>
            get(
                `${viewer.url}scene`,
                { headers: { host: "elsewhere.example" } },
                (response) => done(response.resume().statusCode)
            )
        );
        expect(status).toBe(403);
    } finally {
        viewer.close();
    }
});

describe("publishing", () => {
    const APP = "http://localhost:1";
    const sent = new Map<string, Uint8Array>();
    let manifest: PublishIn | undefined;
    let versions: PublishIn[] = [];
    let auth: (string | null)[] = [];
    let comments: object[] = [];

    beforeEach(() => {
        sent.clear();
        comments = [];
        auth = [];
        manifest = undefined;
        versions = [];
        vi.stubGlobal("fetch", async (sentTo: string, init: RequestInit) => {
            auth.push(new Headers(init.headers).get("authorization"));
            const url = sentTo.replace("?robot=one", "");
            if (url.endsWith("agent/robots/one")) {
                const documents = versions.at(-1)?.documents ?? [];
                return Response.json({ documents });
            }
            if (url.endsWith("agent/robots/one/comments")) {
                return Response.json({ comments });
            }
            const [, part, last] =
                /agent\/robots\/one\/(versions|files)\/?(\w*)$/.exec(url) ?? [];
            if (part === "files") {
                return new Response(
                    new Uint8Array(gunzipSync(sent.get(last)!))
                );
            }
            if (part === "versions") {
                const all = versions.map((each, i) => ({
                    ...each,
                    number: i + 1
                }));
                return Response.json(
                    last ? all[Number(last) - 1] : { versions: all.reverse() }
                );
            }
            const [, action, hash] =
                /aster-upload\/(\w+)\/?(\w*)$/.exec(url) ?? [];
            const body = await new Response(init.body).arrayBuffer();
            if (action === "files") {
                sent.set(hash, new Uint8Array(body));
                return new Response(null, { status: 204 });
            }
            const json = JSON.parse(Buffer.from(body).toString()) as object;
            const { base } = json as PublishIn;
            if (base !== undefined && base !== versions.length) {
                return Response.json({ message: "Newer" }, { status: 409 });
            }
            if (action === "missing") {
                const { files } = json as { files: string[] };
                return Response.json({
                    missing: files.filter((each) => !sent.has(each))
                });
            }
            manifest = json as PublishIn;
            versions.push(manifest);
            return Response.json({
                url: `${APP}/aster/one`,
                version: versions.length
            });
        });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        rmSync(join(folder, ".frcdesign-robots.json"), { force: true });
    });

    const write = (name: string, parts: object) =>
        save(
            `${name}.assembly.json`,
            JSON.stringify({ format: 1, name, units: "in", parts })
        );
    const robot = () => {
        write("PublishedArm", { Base: plate() });
        return write("PublishedRobot", {
            Base: plate(),
            Arm: { assembly: "PublishedArm.assembly.json", at: [0, 0, 5] }
        });
    };
    const read = (hash: string) =>
        JSON.parse(gunzipSync(sent.get(hash)!).toString()) as object;

    it("sends each assembly built and checked, and nothing of this computer", async () => {
        const path = robot();
        const { url } = await publish(loader, path, { app: APP, key: "key" });
        expect(url).toBe(`${APP}/aster/one`);
        expect(new Set(auth)).toEqual(new Set(["Bearer key"]));
        expect(manifest).toMatchObject({ parts: 2, units: "in" });
        expect(
            manifest?.documents.map(({ file, name, scene, report }) => [
                file,
                name,
                read(scene),
                read(report)
            ])
        ).toEqual([
            [
                "PublishedRobot.assembly.json",
                "PublishedRobot",
                expect.objectContaining({ name: "PublishedRobot" }),
                expect.objectContaining({ findings: expect.any(Array) })
            ],
            [
                "PublishedArm.assembly.json",
                "PublishedArm",
                expect.objectContaining({ name: "PublishedArm" }),
                expect.objectContaining({ findings: expect.any(Array) })
            ]
        ]);
        for (const { scene, report } of manifest!.documents) {
            for (const hash of [scene, report]) {
                expect(JSON.stringify(read(hash))).not.toContain(folder);
            }
        }
    });

    it("sends each mesh once, apart from what draws it and just as it was", async () => {
        const path = robot();
        await publish(loader, path, { app: APP, key: "key" });
        // Both assemblies' only part is the same plate
        expect(manifest?.packs).toHaveLength(1);
        const [mesh] = unpackMeshes(
            new Uint8Array(gunzipSync(sent.get(manifest!.packs![0])!)).buffer
        );
        for (const { scene } of manifest!.documents) {
            const { models, packs } = read(scene) as AssemblyScene;
            expect(packs).toEqual(manifest!.packs);
            expect(models).toHaveLength(1);
            expect(models[0].packed).toEqual([0, 0]);
            expect(models[0].mesh).toBeUndefined();
        }
        // Whole steps have no -0
        const floats = (text: string) =>
            new Float32Array(fromBase64(text)).map((value) => value + 0);
        const drawn = toScene(loader.load(path), (each) => each).models[0];
        expect(drawn.mesh!.primitives.length).toBeGreaterThan(0);
        drawn.mesh!.primitives.forEach((each, i) => {
            const { positions, normals, indices } = mesh.primitives[i];
            expect(positions).toEqual(floats(each.positions));
            expect(normals).toEqual(floats(each.normals));
            expect(indices).toEqual(new Uint32Array(fromBase64(each.indices)));
        });
        expect(mesh.edges).toEqual(floats(drawn.mesh!.edges));
    });

    it("sends only what changed the next time", async () => {
        const path = robot();
        const first = await publish(loader, path, { app: APP, key: "key" });
        expect(first.uploaded).toBeGreaterThan(3);
        expect(
            (await publish(loader, path, { app: APP, key: "key" })).uploaded
        ).toBe(0);
    });

    it("pulls a robot's files elsewhere, and publishes them from there", async () => {
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", join(folder, "config"));
        await login(APP).catch(() => undefined);
        const send = agentSender(APP);
        const design = (name: string, z: number) =>
            JSON.stringify({
                format: 1,
                name,
                units: "in",
                parts: {
                    Arm: {
                        assembly: "../arms/Arm.assembly.json",
                        at: [0, 0, z]
                    }
                }
            });
        for (const each of ["bots", "arms"]) {
            mkdirSync(join(folder, "team", each), { recursive: true });
        }
        const arm = JSON.stringify({
            format: 1,
            name: "Arm",
            units: "in",
            parts: { Base: plate() }
        });
        save("team/arms/Arm.assembly.json", arm);
        const mine = save("team/bots/Robot.assembly.json", design("One", 1));
        const to = { app: APP, robot: "one" };
        expect((await publish(loader, mine, to)).version).toBe(1);
        expect(versions[0].source.top).toBe("bots/Robot.assembly.json");

        const out = join(folder, "theirs");
        const options = { app: APP, out, version: undefined, isForced: false };
        const pulled = (await pull(send, "one", options)) as { file: string };
        const theirs = pulled.file;
        expect(readFileSync(theirs, "utf8")).toBe(design("One", 1));
        writeFileSync(theirs, design("Two", 2));
        expect((await publish(loader, theirs, to)).version).toBe(2);

        // Mine are out of date now, and changed too
        writeFileSync(mine, design("Mine", 3));
        await expect(publish(loader, mine, to)).rejects.toThrow("Newer");
        const back = { ...options, out: join(folder, "team") };
        await expect(pull(send, "one", back)).rejects.toThrow(
            /bots\/Robot\.assembly\.json.*--force/
        );
        expect(readFileSync(mine, "utf8")).toBe(design("Mine", 3));
        await pull(send, "one", { ...back, isForced: true });
        expect(readFileSync(mine, "utf8")).toBe(design("Two", 2));
        // What was only pulled is replaced without asking
        writeFileSync(theirs, design("Three", 4));
        await publish(loader, theirs, to);
        await pull(send, "one", back);
        expect(readFileSync(mine, "utf8")).toBe(design("Three", 4));
    });

    it("says what it renamed, and which comments it leaves behind", async () => {
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", join(folder, "config"));
        await login(APP).catch(() => undefined);
        const block = (x: number) => ({
            shape: "box",
            size: [x, 1, 1],
            massLb: 1
        });
        const arm = { assembly: "PublishedArm.assembly.json", at: [0, 0, 5] };
        const placed = (x: number) => ({ ...plate(), at: [x, 0, 0] });
        write("PublishedArm", { Base: plate(), Left: placed(20) });
        const path = write("PublishedRobot", { Motor: block(3), Arm: arm });
        const to = { app: APP, robot: "one", comments: ["c"] };
        await publish(loader, path, to);
        expect(versions[0].renames).toEqual([]);
        expect(versions[0].comments).toEqual(["c"]);

        const about = {
            file: "PublishedRobot.assembly.json",
            status: "open",
            messages: [{ by: "team", at: "2026-01-01", text: "Hm" }]
        };
        comments = [
            { ...about, id: "kept", parts: ["Lift/Rib"] },
            { ...about, id: "lost", parts: ["Lift/Rib", "Motor"] }
        ];
        write("PublishedArm", { Base: plate(), Rib: placed(20) });
        write("PublishedRobot", { Winch: block(2), Lift: arm });
        const { renamed, lostLinks } = await publish(loader, path, to);
        expect(renamed).toMatchObject({
            Arm: "Lift",
            "Arm/Left": "Lift/Rib",
            Left: "Rib"
        });
        expect(renamed).not.toHaveProperty("Motor");
        expect(versions[1].renames).toMatchObject([
            { file: "PublishedRobot.assembly.json", isSameShape: true },
            { file: "PublishedArm.assembly.json", parts: { Left: "Rib" } }
        ]);
        expect(lostLinks?.comments).toMatchObject([
            { id: "lost", gone: ["Motor"] }
        ]);
    });

    it("won't pull a file to anywhere outside the folder", async () => {
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", join(folder, "config"));
        await login(APP).catch(() => undefined);
        const path = robot();
        await publish(loader, path, { app: APP, key: "key" });
        const [hash] = Object.values(versions[0].source.files);
        versions[0].source = { top: "a", files: { a: hash, "../b": hash } };
        const out = join(folder, "inside", "it");
        await expect(
            pull(agentSender(APP), "one", {
                app: APP,
                out,
                version: 1,
                isForced: true
            })
        ).rejects.toThrow(/outside/);
        expect(existsSync(join(folder, "inside"))).toBe(false);
    });

    it("models a proposal in a folder of its own, and publishes only to it", async () => {
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", join(folder, "config"));
        await login(APP).catch(() => undefined);
        const design = (parts: object) =>
            JSON.stringify({ format: 1, name: "Bot", units: "in", parts });
        mkdirSync(join(folder, "mine"));
        const mine = save("mine/Bot.assembly.json", design({ Base: plate() }));
        await publish(loader, mine, { app: APP, robot: "one" });
        const agent = agentSender(APP);
        const made: unknown[] = [];
        // Its id is the robot's here, whose files are all it has at first
        const send: Send = (method, path, ...rest) => {
            if (!path.endsWith("/proposals"))
                return agent(method, path, ...rest);
            made.push(path, JSON.parse(rest[0] as string));
            return Promise.resolve(Response.json({ id: "one", url: "there" }));
        };
        const idea = { name: "Climber", description: "Hangs", commentId: "c" };
        const out = join(folder, "proposals");
        const proposed = await propose(send, "bot", idea, { app: APP, out });
        expect(made).toEqual(["agent/robots/bot/proposals", idea]);
        const { file } = proposed as { file: string };
        expect(file).toBe(join(out, "one", "Bot.assembly.json"));
        writeFileSync(
            file,
            design({
                Winch: { shape: "box", size: [4, 3, 3], massLb: 3 },
                Base: plate()
            })
        );
        const to = { app: APP, robot: "one", onto: 4, about: "Lighter" };
        expect((await publish(loader, file, to)).version).toBe(2);
        expect(manifest).toMatchObject({
            mockups: 1,
            onto: 4,
            about: "Lighter"
        });
    });

    it("hears a robot's proposals along with it, and says which each is on", async () => {
        const at = "2026-01-02T00:00:00.000Z";
        const said = (id: string, type: string) => ({
            id,
            type,
            status: "open",
            parts: [],
            file: "a",
            detail: type === "proposal" ? "blocks" : undefined,
            messages: [{ by: "team", at, text: "Hm" }]
        });
        const about = (id: string) => ({ id, askedAt: at });
        const answers: Record<string, object> = {
            "agent/robots": {
                robots: [
                    {
                        ...about("bot"),
                        proposals: [about("arm"), { id: "quiet" }]
                    }
                ]
            },
            "agent/robots/bot/comments": { comments: [said("1", "proposal")] },
            "agent/robots/arm/comments": { comments: [said("2", "change")] }
        };
        const send: Send = (_, path) =>
            Promise.resolve(Response.json(answers[path]));
        const look = async (id: string, after = 0) => {
            const found = await lookAtRobot(send, id, { after, out: folder });
            return found?.comments.map((each) => [each.robot, each.id]);
        };
        expect(await look("bot")).toEqual([
            ["bot", "1"],
            ["arm", "2"]
        ]);
        expect(await look("arm")).toEqual([["arm", "2"]]);
        expect(await look("quiet")).toBeUndefined();
        expect(await look("bot", Date.parse(at))).toBeUndefined();
        await expect(look("other")).rejects.toThrow("No robot other");
        const heard = await lookAtRobot(send, "bot", { after: 0, out: folder });
        expect(heard).toMatchObject({
            needReply: 2,
            howToAnswer: {
                proposal: expect.stringContaining("robot propose"),
                change: expect.any(String)
            },
            comments: [{ detail: "blocks" }, {}]
        });
    });

    it("knows a plate by its shape, and how much of it is cut away", () => {
        const at = (x: number) => ({ at: [x, 0, 5] });
        const square = (size: number) => [
            [0, 0],
            [size, 0],
            [size, size],
            [0, size]
        ];
        const { parts, models } = toScene(
            load({
                Plate: plate({ corner: 0 }),
                Rim: plate({
                    ...at(10),
                    corner: undefined,
                    thickness: 0.5,
                    outline: square(3),
                    holes: { m: { at: [[1.5, 1.5]], diameter: 2.8 } }
                }),
                Tube: {
                    shape: "tube",
                    size: [2, 1],
                    wall: 0.125,
                    length: 6,
                    ...at(20)
                }
            }),
            (each) => each
        );
        const plates = Object.fromEntries(
            parts.map(({ id, model }) => [id, models[model].plate])
        );
        expect(plates).toEqual({
            Plate: expect.any(Object),
            Rim: undefined,
            Tube: undefined
        });
        const { thickness, normal, area, cutAway } = plates.Plate!;
        expect(thickness).toBeCloseTo(0.25 * 25.4);
        expect(normal[2]).toBeCloseTo(1);
        expect(area / 25.4 ** 2).toBeCloseTo(8);
        expect(cutAway).toBeCloseTo((2 * Math.PI * 0.1005 ** 2) / 8, 3);
    });

    it("says which parts touch, or all but touch, for the wiki's cards", () => {
        const flat = (z: number) => plate({ corner: undefined, at: [0, 0, z] });
        const assembly = load({
            Base: flat(0),
            Resting: flat(0.25),
            Near: flat(0.52),
            Apart: flat(1)
        });
        const { parts } = toScene(assembly, (each) => each);
        expect(
            touchingIn(assembly).map((pair) => pair.map((i) => parts[i].id))
        ).toEqual([
            ["Base", "Resting"],
            ["Resting", "Near"]
        ]);
    });

    it("says all that a proposal changes in its robot, unless told", async () => {
        const scene = toScene(loader.load(robot()), (each) => each);
        const asked: string[] = [];
        const send: Send = (_, path) => {
            asked.push(path);
            if (path.endsWith("/versions")) {
                const versions = [{ number: 3 }, { number: 2 }, { number: 1 }];
                return Promise.resolve(Response.json({ versions }));
            }
            if (path.includes("/compare")) {
                const document = { scene: "s" };
                return Promise.resolve(
                    Response.json({
                        from: { number: 7, document },
                        to: { number: 3, document }
                    })
                );
            }
            const isScene = path.includes("/files/");
            return Promise.resolve(
                Response.json(isScene ? scene : { proposal: {} })
            );
        };
        expect(await robotDiff(send, "arm", {})).toMatchObject({
            from: 7,
            isFromRobot: true
        });
        await robotDiff(send, "arm", { from: 2 });
        expect(asked.filter((path) => path.includes("compare"))).toEqual([
            "agent/robots/arm/compare?to=3",
            "agent/robots/arm/compare?to=3&from=2"
        ]);
    });

    it("never sends the key where it could be read", async () => {
        const path = robot();
        await expect(
            publish(loader, path, {
                app: "http://app.example",
                key: "key"
            })
        ).rejects.toThrow(/https/);
        await expect(publish(loader, path, { app: APP })).rejects.toThrow(
            /--robot/
        );
        expect(auth).toEqual([]);
    });
});

it("finds parts that touch nothing else, though they're fixed to something", () => {
    const post = (at: number[]) => plate({ at, fixedTo: ["Bottom"] });
    const touching = (parts: object) =>
        allOf(load({ ...JOINT, ...parts }))
            .filter(({ check }) => check === "loose-part")
            .map(({ message }) => message);
    // JOINT's top is 0.5 in up
    expect(touching({ Post: post([0, 0, 0.5]) })).toEqual([]);
    expect(touching({ Post: post([0, 0, 2]) })).toEqual([
        "Post touches nothing."
    ]);
    expect(
        touching({ Post: post([0, 0, 3]), Cap: post([0, 0, 3.25]) })
    ).toEqual(["Cap and 1 more touch nothing else."]);
    // A mockup can hold a part, and isn't told of itself
    const block = { ...post([0, 0, 2]), mockup: true };
    expect(touching({ Post: post([0, 0, 3]), Block: block })).toEqual([
        "Post touches nothing."
    ]);
    expect(
        touching({
            Top: { ...JOINT.Top, mockup: true },
            Post: post([0, 0, 0.5])
        })
    ).toEqual([]);
});

it("finds an assembly that nothing holds, unless it's fixed to something", () => {
    save(
        "Pair.assembly.json",
        JSON.stringify({ format: 1, name: "Pair", units: "in", parts: JOINT })
    );
    const pair = { assembly: "Pair.assembly.json", at: [0, 0, 5] };
    expect(found({ ...JOINT, Pair: pair })).toEqual(["loose-part Pair"]);
    expect(found({ ...JOINT, Pair: { ...pair, fixedTo: ["Bottom"] } })).toEqual(
        []
    );
});

it("opens an assembly inside another by itself, and no other file", async () => {
    const write = (name: string, parts: object) =>
        save(
            `${name}.assembly.json`,
            JSON.stringify({ format: 1, name, units: "in", parts })
        );
    write("Arm", { Base: plate() });
    write("secret", { Base: plate() });
    const path = write("robot", {
        Base: plate(),
        Left: { assembly: "Arm.assembly.json", at: [0, 0, 5] },
        Right: { assembly: "Arm.assembly.json", at: [0, 0, 9] }
    });
    const viewer = await serveViewer(loader, path, "", 0);
    const open = async (file: string) => {
        const response = await fetch(
            `${viewer.url}scene?file=${encodeURIComponent(file)}`
        );
        return (await response.json()) as Extract<
            SceneUpdate,
            { file: string }
        >;
    };
    try {
        const arm = await open("Arm.assembly.json");
        expect(arm.documents.map(({ name }) => name)).toEqual(["robot", "Arm"]);
        expect(arm.scene.parts.map(({ id }) => id)).toEqual(["Base"]);

        const report = await fetch(
            `${viewer.url}report?file=${encodeURIComponent(arm.file)}`
        );
        expect(await report.json()).toMatchObject({ parts: 1, findings: [] });

        // It answers the next after one it can't
        for (const kind of ["report", "comments"]) {
            const { status } = await fetch(
                `${viewer.url}${kind}?file=secret.assembly.json`
            );
            expect(status).toBe(400);
        }
        const robot = await open("secret.assembly.json");
        expect(robot.file).toBe("robot.assembly.json");
        expect(robot.scene.assemblies.map(({ id }) => id)).toEqual([
            "Left",
            "Right"
        ]);
    } finally {
        viewer.close();
    }
});

it("finds the same overlaps after a part is slid as if placed there", () => {
    const [bottom, top] = load({
        Bottom: plate(),
        Top: plate({ on: "Bottom.m#1", by: "m#1.back" })
    }).parts;
    const at = (z: number) => ({ ...WORLD, origin: [0.3, 0.2, z] as Vec3 });
    const under = worldOf(bottom, WORLD);
    const start = worldOf(top, at(0));
    const hits = [-7, -6.2, -3, 0, 3, 6.2, 7].map((z) => {
        const slid = moved(start, [0, 0, z]).placed;
        const isIn = overlaps(slid, under.placed);
        expect(overlap(slid, under.placed) !== undefined).toBe(isIn);
        expect(overlaps(worldOf(top, at(z)).placed, under.placed)).toBe(isIn);
        return isIn;
    });
    expect(hits).toEqual([false, true, true, true, true, true, false]);
});

it("finds overlaps the same wherever the pair is, however it's turned", () => {
    const [plank, post] = load({
        Plank: { shape: "box", size: [4, 1, 0.25] },
        Post: { shape: "box", size: [0.5, 0.5, 2] }
    }).parts;
    const slanted = frame([5, 4, 3], [1, 2, 3], [3, 0, -1]);
    // Its box still meets the plank's once it's past the plank's corner
    const places = [
        { x: 0, turn: 0, isIn: true },
        { x: 60, turn: 45, isIn: false },
        { x: 58, turn: 45, isIn: true },
        { x: 58, turn: 0, isIn: false }
    ];
    for (const { x, turn, isIn } of places) {
        const own = { ...turnedAbout("z", turn), origin: [x, 0, -10] as Vec3 };
        const found = [WORLD, slanted].map((at) => {
            const one = worldOf(plank, at).placed;
            const other = worldOf(post, within(at, own)).placed;
            expect(overlaps(other, one)).toBe(isIn);
            const middle = overlap(one, other);
            expect(middle !== undefined).toBe(isIn);
            return middle && pointFrom(inverse(at), middle);
        });
        if (isIn) {
            found[1]!.forEach((value, i) =>
                expect(value).toBeCloseTo(found[0]![i], 4)
            );
        }
    }
});

it("sorts parts by how they're got", () => {
    const tube = (length: number, y: number) => ({
        shape: "tube",
        size: [1, 1],
        wall: 0.125,
        length,
        material: "aluminum",
        at: [0, y, 0]
    });
    const box = { shape: "box", size: [1, 1, 1] };
    const bill = billOfMaterials(
        load({
            Short: tube(8, 0),
            Long: tube(20, 3),
            Gusset: plate(),
            Bearing: { partNumber: "WCP-0783" },
            Bored: { partNumber: "WCP-0783", modified: "Bored to 0.51 in" },
            Spacer: { ...plate(), material: "PETG" },
            Mount: { ...box, category: "print" },
            Hub: {
                ...box,
                buy: { name: "Power hub", vendor: "REV", partNumber: "REV-1" }
            },
            Gearbox: box
        })
    );
    const parts = (lines: { parts: string[] }[]) =>
        lines.flatMap((line) => line.parts);
    expect(parts(bill.cots)).toEqual(["Bearing", "Bored", "Hub"]);
    expect(parts(bill.modify)).toEqual(["Bored"]);
    expect(
        bill.stock.map(({ stock, totalLength, cuts }) => [
            stock,
            totalLength,
            parts(cuts)
        ])
    ).toEqual([["1 x 1 x 0.125 in aluminum tube", 28, ["Short", "Long"]]]);
    expect(bill.plate.map(({ sheet }) => sheet)).toEqual(["0.25 in aluminum"]);
    expect(parts(bill.print)).toEqual(["Spacer", "Mount"]);
    expect(parts(bill.mockups)).toEqual(["Gearbox"]);
    expect(() => load({ A: { ...box, modified: "Cut" } })).toThrow(/add buy/);
});

it("counts what's in an assembly once for each", () => {
    const example = loader.load(
        join(EXAMPLES, "robot/Top Roller.assembly.json")
    );
    expect(
        billOfMaterials(example).cots.map(({ count, partNumber }) => [
            count,
            partNumber
        ])
    ).toEqual([
        [10, "WCP-1297"],
        [1, "WCP-1121"],
        [2, undefined],
        [2, undefined]
    ]);
});

describe("considering how it's made and put together", () => {
    const tube = (wall: number) => ({
        shape: "tube",
        size: [2, 1],
        wall,
        length: 6,
        material: "aluminum",
        holes: { m: { face: "+z", at: [3, 0], diameter: 0.201 } }
    });
    const BOUGHT = { name: "Tube", vendor: "Example" };
    const clamped = (wall: number, more: object = {}) => ({
        Tube: { ...tube(wall), fixedTo: ["Tube"], buy: BOUGHT },
        Screw: screw("IN_1_25", "Tube.m"),
        Nut: nut("Tube.m.back"),
        ...more
    });

    const blocked = (
        from: number,
        to: number,
        { wall = 0.0625, at = 3, lip = false } = {}
    ) => {
        const holes = { m: { at: [at, 0], diameter: 0.201 } };
        const { Tube, ...parts } = clamped(wall);
        return {
            ...parts,
            Tube: { ...Tube, holes: { m: { ...holes.m, face: "+z" } } },
            Block: plate({
                category: "print",
                outline: [
                    ...(lip
                        ? [
                              [from, 1],
                              [from - 0.125, 1],
                              [from - 0.125, -1],
                              [from, -1]
                          ]
                        : []),
                    [from, -0.8],
                    [to, -0.8],
                    [to, 0.8],
                    [from, 0.8]
                ],
                thickness: 0.8,
                corner: 0.05,
                material: "PETG",
                at: [0, 0, -0.4],
                fixedTo: ["Tube"],
                holes
            })
        };
    };

    it("asks about a printed block that's long, or deep in a tube, and not about going without", () => {
        expect(fits(clamped(0.0625))).toEqual([]);
        const asked = ["crush-block Block Tube"];
        const messages = (parts: object) =>
            check(load(parts)).guidance.map(({ message }) => message);
        expect(found(blocked(2.6, 3.4))).toEqual(asked);
        expect(messages(blocked(2.6, 3.4))).toEqual([
            "Block is in the middle of Tube, where it's hard to put."
        ]);
        const atEnd = { at: 0.5, lip: true };
        expect(messages(blocked(0, 3.4, atEnd))).toEqual([
            "Block is longer than it needs to be."
        ]);
        expect(found(blocked(0, 3.4, { lip: true }))).toEqual([]);
        expect(found(blocked(0, 0.9, atEnd))).toEqual([]);
        expect(messages(blocked(0, 0.9, { at: 0.5 }))).toEqual([
            "Block can fall into Tube."
        ]);
    });

    it("takes a wide hole in a printed block, which the tube's own holes line up", () => {
        const { Block, ...parts } = blocked(0, 0.9, { at: 0.5, lip: true });
        const wide = { m: { at: [0.5, 0], diameter: 0.25 } };
        expect(found({ ...parts, Block: { ...Block, holes: wide } })).toEqual(
            []
        );
        const wideTube = {
            ...parts.Tube,
            holes: { m: { ...wide.m, face: "+z" } }
        };
        expect(
            found({
                ...parts,
                Tube: wideTube,
                Block: { ...Block, holes: wide }
            })
        ).toContain("hole-size Screw Block");
    });

    it("leaves a printed block alone that a slot catches on a screw, anywhere in a tube", () => {
        /** One screw in a slot that ends at `slot`, and another in a hole. */
        const slotted = (from: number, to: number, slot: number) => {
            const [inSlot, inHole] = [from + 0.5, from + 1];
            const { Tube, Block, ...parts } = blocked(from, to, { at: inHole });
            const bolts = {
                ...Tube.holes.m,
                at: [[inSlot, 0], Tube.holes.m.at]
            };
            const closed = inSlot + (slot < inSlot ? 0.1 : -0.1);
            return found({
                ...parts,
                Tube: { ...Tube, holes: { m: bolts } },
                Block: {
                    ...Block,
                    cutouts: [
                        {
                            outline: [
                                [closed, -0.1],
                                [slot, -0.1],
                                [slot, 0.1],
                                [closed, 0.1]
                            ],
                            corner: 0.099
                        }
                    ]
                }
            });
        };
        expect(slotted(2.2, 3.6, 2)).toEqual([]);
        // One that stops short of the end goes onto nothing
        const asked = ["crush-block Block Tube"];
        expect(slotted(2.2, 3.6, 2.4)).toEqual(asked);
        // Near the tube's end, only one open to the inside stops it going further
        expect(slotted(0, 1.4, -0.2)).toEqual(asked);
    });

    it("asks for a block to reach screws just past it, where nothing's in the way", () => {
        const { Tube, ...parts } = blocked(0, 0.9, { at: 0.5, lip: true });
        const more = (at: number[], rest: object = {}) =>
            check(
                load({
                    ...parts,
                    Tube: {
                        ...Tube,
                        holes: {
                            ...Tube.holes,
                            more: {
                                face: "+z",
                                at: at.map((x) => [x, 0]),
                                diameter: 0.201
                            }
                        }
                    },
                    More: screw("IN_1_25", "Tube.more"),
                    Nuts: nut("Tube.more.back"),
                    ...rest
                })
            )
                .guidance.filter((each) => each.check === "crush-block")
                .map((each) => each.parts.join(" "));
        const asked = ["More#1 More#2 Block Tube"];
        expect(more([1.5, 2.5])).toEqual(asked);
        // Past the middle, it's nearer the other end
        expect(more([1.5, 2.5, 3.5])).toEqual(asked);
        // Too far for this block to be worth it
        expect(more([2.95])).toEqual([]);
        const Inside = {
            shape: "box",
            size: [0.2, 0.2, 0.2],
            at: [1.2, 0.6, 0],
            fixedTo: ["Tube"]
        };
        expect(more([1.5, 2.5], { Inside })).toEqual([]);
    });

    it("asks for a spacer in place of one of two collars side by side", () => {
        const collars = (apart: number) => {
            const collar = (at: number) => ({
                partNumber: "WCP-2208",
                on: "Shaft",
                at: [0, 0, at],
                fixedTo: ["Shaft"]
            });
            return found({
                Shaft: { shape: "shaft", stock: "WCP-2022", length: 6 },
                One: collar(1),
                Other: collar(1 + apart)
            }).filter((each) => each.startsWith("paired-collars"));
        };
        expect(collars(0.5)).toEqual(["paired-collars One Other"]);
        expect(collars(2)).toEqual([]);
    });

    it("asks for a lock nut behind a tapped plate, where one fits", () => {
        const { Bottom, Top } = JOINT;
        const { m } = Bottom.holes;
        const tapped = {
            Bottom: {
                ...Bottom,
                holes: { m: { ...m, diameter: 0.159, tap: "#10-32" } }
            },
            Top,
            Screws: screw("IN_0_5", "Top.m")
        };
        const asked = "tapped-plate Screws#1 Screws#2 Bottom";
        // Only their holes tell them apart
        expect(found(tapped)).toEqual([asked, "lookalike Bottom Top"]);
        const Behind = {
            shape: "box",
            size: [6, 6, 1],
            at: [2, 1, -1.05],
            fixedTo: ["Bottom"],
            category: "print"
        };
        expect(found({ ...tapped, Behind })).not.toContain(asked);
        expect(found(JOINT)).toEqual([]);
    });

    it("asks for heads outside and nuts inside, where there's room for them", () => {
        const Frame = plate({
            outline: [
                [-10, -10],
                [10, -10],
                [10, 10],
                [-10, 10]
            ],
            holes: {}
        });
        const side = (x: number, more: object = {}) =>
            found(
                {
                    Frame,
                    ...JOINT,
                    Bottom: plate({
                        at: [x, 0, 4],
                        zAxis: [-1, 0, 0],
                        xAxis: [0, 1, 0]
                    }),
                    ...more
                },
                { limits: { frame: ["Frame"] } }
            ).filter((each) => each.startsWith("nut-side"));
        expect(side(9)).toEqual(["nut-side Nuts#1 Nuts#2"]);
        expect(side(-9)).toEqual([]);
        const Inside = {
            shape: "box",
            size: [0.5, 6, 6],
            at: [8.1, 2, 1],
            category: "print"
        };
        expect(side(9, { Inside })).toEqual([]);
    });

    it("asks about pockets in plastic, and finds a hole that only one rib holds", () => {
        const pocketed = (ribs: string[][], material = "aluminum") => ({
            Plate: {
                shape: "plate",
                material,
                thickness: 0.25,
                outline: {
                    wall: 0.3,
                    links: [["pivot", "clamp", [0, 0, 1.4], "tube", "bolts"]]
                },
                holes: {
                    pivot: { at: [0, 0], diameter: 1.42 },
                    clamp: {
                        at: [
                            [0.5, 0.866],
                            [0, 1],
                            [-0.5, 0.866],
                            [-0.5, -0.866],
                            [0, -1],
                            [0.5, -0.866]
                        ],
                        diameter: 0.201
                    },
                    tube: {
                        at: [
                            [-0.5, 1.9],
                            [0.5, 1.9]
                        ],
                        diameter: 0.201
                    },
                    bolts: {
                        at: [
                            [-0.5, 4.4],
                            [0.5, 4.4]
                        ],
                        diameter: 0.201
                    }
                },
                lighten: {
                    pattern: "truss",
                    wall: 0.25,
                    tab: 0.2,
                    rib: 0.25,
                    corner: 0.1875,
                    ribs
                }
            }
        });
        const about = (parts: object) =>
            found(parts).filter((each) => /^plate-(rib|flimsy)/.test(each));
        const one = [["tube#1", "tube#2"]];
        const more = [...one, ["tube#1", "clamp#3"], ["tube#2", "clamp#1"]];
        // A cutout around all of its middle hole but for a way in
        const [inner, outer, half] = [0.32, 0.9, 0.125];
        const cutAround = plate({
            corner: undefined,
            fixedTo: ["Plate"],
            outline: { wall: 0.4 },
            holes: {
                screws: {
                    at: [-4, 4].flatMap((x) => [-4, 4].map((y) => [x, y])),
                    diameter: 0.201
                },
                middle: { at: [0, 0], diameter: 0.201 }
            },
            cutouts: [
                {
                    outline: [
                        [-outer, -outer],
                        [outer, -outer],
                        [outer, outer],
                        [-outer, outer],
                        [-outer, half],
                        [-inner, half],
                        [-inner, inner],
                        [inner, inner],
                        [inner, -inner],
                        [-inner, -inner],
                        [-inner, -half],
                        [-outer, -half]
                    ]
                }
            ],
            lighten: {
                pattern: "truss",
                wall: 0.25,
                tab: 0.2,
                rib: 0.25,
                corner: 0.1875
            }
        });
        expect(about({ Plate: cutAround })).toEqual(["plate-rib Plate"]);
        expect(about(pocketed(one))).toEqual([]);
        expect(about(pocketed(more))).toEqual([]);
        expect(about(pocketed(more, "polycarbonate"))).toEqual([
            "plate-flimsy Plate"
        ]);
        expect(() => load(pocketed([["tube#1", "tube#9"]]))).toThrow(/tube#9/);
    });

    it("asks again once what was accepted has changed", () => {
        const [{ state }] = check(load(blocked(2, 4))).guidance;
        const accept = [
            {
                check: "crush-block",
                parts: ["Block", "Tube"],
                why: "It holds a bearing",
                state
            }
        ];
        const asked = ["crush-block Block Tube"];
        expect(found(blocked(2, 4), { accept })).toEqual([]);
        expect(found(blocked(2, 4, { wall: 0.05 }), { accept })).toEqual(asked);
        expect(
            found(blocked(2, 4), {
                accept: [{ ...accept[0], state: undefined }]
            })
        ).toEqual(asked);
        // Where the assembly itself is doesn't matter, and its own file's reasons still count
        const parts = blocked(2, 4);
        const file = { format: 1, name: "In", units: "in", parts, accept };
        save("Inner.assembly.json", JSON.stringify(file));
        const inner = {
            assembly: "Inner.assembly.json",
            at: [1.03, 7, 2],
            turn: 33
        };
        expect(found({ Inner: inner })).toEqual([]);
    });

    it("finds sharp corners, and inside ones a router can't cut", () => {
        const outline = [
            [0, 0],
            [4, 0],
            [4, 1],
            [2, 1],
            [2, 3],
            [0, 3]
        ];
        const messages = (changes: object) =>
            check(
                load({
                    A: plate({ holes: {}, outline, fixedTo: ["A"], ...changes })
                })
            ).findings.map(({ inFile }) => inFile);
        expect(messages({ corner: 0 })).toEqual([
            expect.stringMatching(/Leave out the corner of its outline/)
        ]);
        expect(messages({})).toEqual([]);
        expect(messages({ corner: undefined })).toEqual([]);
        const square = [
            [0.4, 0.4],
            [1, 0.4],
            [1, 0.8]
        ];
        const cut = (more: object) =>
            messages({ cutouts: [{ outline: square, ...more }] });
        expect(cut({})).toEqual([]);
        expect(cut({ corner: [0, 0.1, 0.1] })).toEqual([
            expect.stringMatching(/its cutout 1/)
        ]);
        // No room for what a bit leaves
        const thin = [
            [1, 0.4],
            [1.1, 0.4],
            [1, 0.5]
        ];
        expect(cut({ outline: thin })).toContainEqual(
            expect.stringMatching(/Move the corners of its cutout 1 apart/)
        );
        expect(messages({ corner: 0, material: "PLA" })).toEqual([]);
    });

    it("rounds each corner a file gives no radius, as far as it fits", () => {
        const L = [
            [0, 0],
            [4, 0],
            [4, 0.3],
            [2, 0.3],
            [2, 3],
            [0, 3]
        ];
        const square = [
            [0.5, 1],
            [1.5, 1],
            [1.5, 2],
            [0.5, 2]
        ];
        const of = (changes: object) => {
            const made = plate({
                corner: undefined,
                outline: L,
                holes: {},
                cutouts: [{ outline: square }],
                ...changes
            });
            const { entry } = load({ A: made }).parts[0].entry;
            const { corner, cutouts } = entry as {
                corner?: number | number[];
                cutouts: { corner?: number | number[] }[];
            };
            return [corner, cutouts[0].corner];
        };
        const inside = 0.15625;
        expect(of({})).toEqual([
            [
                0.25,
                expect.closeTo(0.15),
                expect.closeTo(0.15),
                inside,
                0.25,
                0.25
            ],
            [inside, inside, inside, inside]
        ]);
        expect(of({ corner: 0.1 })[0]).toBe(0.1);
        for (const changes of [
            { material: "PETG" },
            { mockup: true },
            { gamePiece: true }
        ]) {
            expect(of(changes)).toEqual([undefined, undefined]);
        }
        // Traced from what a team made, so its cutouts are as they were too
        expect(of({ corner: 0 })).toEqual([0, undefined]);
        expect(() => of({ corner: [0.1, 0.1] })).toThrow(
            /has 6 corners, and its corner lists 2/
        );
    });

    it("finds an inside corner that only turns a little, and rounds it", () => {
        // In by 12 degrees halfway along its bottom edge
        const sharp = (x: number) => [
            [0, 0],
            [5, 0.5],
            [10, 0],
            [x, 3],
            [0, 3]
        ];
        // An inside curve, drawn as straight lines
        const curve = Array.from({ length: 11 }, (_, i) => {
            const angle = ((100 - 2 * i) * Math.PI) / 180;
            return [5 + 20 * Math.cos(angle), 20 * Math.sin(angle) - 19.5];
        });
        const curved = [[0, 0], ...curve, [10, 0], [10, 3], [0, 3]];
        const parts = (outline: number[][]) => ({
            A: plate({
                corner: 0,
                category: "plate",
                holes: {},
                outline,
                fixedTo: ["A"]
            })
        });
        const fixes = (outline: number[][]) =>
            check(load(parts(outline))).findings.flatMap(
                ({ check, changes }) =>
                    check === "sharp-corner" ? [changes?.[0].at.at(-1)] : []
            );
        const loop = sharp(10) as Point[];
        const outside = rounded(loop, [0.25, 0, 0.25, 0.25, 0.25])!;
        expect(fixes(loop)).toEqual(["corner"]);
        expect(fixes(outside)).toEqual(["corner"]);
        // Without a corner of its own, only what was sharp is filled in
        const filled = rounded(outside, cornersFor(outside, "in", false))!;
        const gained = areaOf(filled) - areaOf(outside);
        expect(gained).toBeGreaterThan(0);
        expect(gained).toBeLessThan(0.02);
        expect(fixes(filled)).toEqual([]);
        const smooth = rounded(curved as Point[], [
            0.25,
            ...curve.map(() => 0),
            ...[0.25, 0.25, 0.25]
        ])!;
        expect(fixes(smooth)).toEqual([]);
    });

    it("finds sharp points where a notch meets a plate's edge", () => {
        const notched = (low: number, slant: number) =>
            found({
                A: plate({
                    corner: 0.1,
                    fixedTo: ["A"],
                    cutouts: [
                        {
                            corner: 0.0625,
                            outline: [
                                [1.5, low],
                                [2.5, low],
                                [2.5 + slant, 9],
                                [1.5 + slant, 9]
                            ]
                        }
                    ]
                })
            });
        expect(notched(1.5, 0)).toEqual([]);
        expect(notched(1.5, 14)).toEqual(["sharp-corner A"]);
    });

    it("finds where a drawn plate's edge isn't smooth", () => {
        const holes = {
            a: { at: [0, 0], diameter: 1 },
            b: { at: [4, 0], diameter: 0.201 }
        };
        const joins = (changes: object) =>
            found({
                A: plate({
                    holes,
                    corner: undefined,
                    outline: { wall: 0.25, links: [["a", "b"]] },
                    fixedTo: ["A"],
                    ...changes
                })
            }).filter((each) => /plate-joins|sharp-corner/.test(each));
        expect(joins({})).toEqual([]);
        // An arc is tangent to the circles it joins
        const arc = { arc: ["a", [2.5, 1, 0.3], "b"] };
        expect(joins({ outline: { wall: 0.25, links: [arc] } })).toEqual([]);
        // A bump with short sides, until what's beside it is round enough to meet it
        const bump = (corner: number) =>
            joins({
                corner,
                holes: { ...holes, c: { at: [2, 0.8], diameter: 0.201 } },
                outline: {
                    wall: 0.25,
                    links: [
                        ["a", "b"],
                        ["c", [2, 0, 0.3]]
                    ]
                }
            });
        expect(bump(0.1)).toEqual(["plate-joins A"]);
        expect(bump(1)).toEqual([]);
        const outline = [
            [1.5, 0.2],
            [2.5, 0.2],
            [2.5, 3],
            [1.5, 3]
        ];
        expect(joins({ cutouts: [{ outline, corner: 0.0625 }] })).toEqual([]);
    });

    it("fixes what has one clear answer, and leaves the rest of the file alone", () => {
        const text = `{
    "format": 1, "name": "Test", "units": "in",
    "parts": {
        "Base": { "shape": "plate", "material": "aluminum", "thickness": 0.25, "corner": 0, "outline": [[0, 0], [4, 0], [4, 2], [0, 2]],
            "holes": { "m": { "at": [[1, 1], [3, 1]], "diameter": 0.188 } }, "fixedTo": ["Base"] },
        "Bolts": { "part": "fasteners/screw", "on": "Base.m",
            "choices": { "vendor": "GENERIC", "size": "NO_10_32", "head": "BUTTON", "finish": "BLACK", "length": "IN_0_375" } },
        "Nuts": { "part": "fasteners/nut", "on": "Base.m.back", "choices": { "vendor": "GENERIC", "size": "NO_10_32", "type": "NYLOCK" } }
    },
    "accept": [{ "check": "overlap", "parts": ["Base", "Nuts"], "why": "Gone" }]
}
`;
        const path = save("fix.assembly.json", text);
        const { fixed, putBack, findings } = fix(loader, library, path);
        const fields = fixed.map(({ field, to }) => [field, to]);
        expect(fields).toContainEqual(["parts.Base.corner", undefined]);
        expect(fields).toContainEqual(["parts.Base.holes.m.diameter", 0.201]);
        expect(fields).toContainEqual(["accept.0", undefined]);
        expect(putBack).toEqual([]);
        // Nothing says what else its bolts should hold
        expect(findings).toMatchObject([{ check: "screw-alone" }]);
        const [screws] = fields.filter(([field]) =>
            String(field).includes("length")
        );
        expect(screws).toEqual(["parts.Bolts.choices.length", "IN_0_5"]);
        const after = readFileSync(path, "utf8");
        expect(after).toContain('"outline": [[0, 0], [4, 0], [4, 2], [0, 2]],');
        expect(fix(loader, library, path).fixed).toEqual([]);
        expect(readFileSync(path, "utf8")).toBe(after);
    });

    it("puts back a fix that makes a new problem", () => {
        const pulley = {
            shape: "pulley",
            belt: "5mm HTD",
            beltWidth: 0.354,
            teeth: 18,
            material: "PETG",
            fixedTo: ["Pulley"]
        };
        // Right against it, where flanges would go
        const beside = plate({
            at: [0, 0, 0.225],
            holes: { m: { at: [2, 1], diameter: 0.201 } },
            fixedTo: ["Beside"]
        });
        const parts = { Pulley: pulley, Beside: beside };
        const text = JSON.stringify({
            format: 1,
            name: "Test",
            units: "in",
            parts
        });
        const path = save("fix.assembly.json", text);
        const { fixed, putBack } = fix(loader, library, path);
        expect(fixed).toEqual([]);
        expect(putBack.map(({ field }) => field)).toEqual([
            "parts.Pulley.flanges"
        ]);
        expect(readFileSync(path, "utf8")).toBe(text);
    });

    it("pockets a thick aluminum plate between its holes", () => {
        const solid = {
            shape: "plate",
            material: "aluminum",
            thickness: 0.25,
            outline: { wall: 0.3 },
            holes: {
                bearings: {
                    at: [
                        [0, 0],
                        [5, 0],
                        [2.5, 4]
                    ],
                    diameter: 1.125
                }
            },
            fixedTo: ["Plate"]
        };
        const parts = { Plate: solid };
        expect(found(parts)).toContain("plate-pockets Plate");
        expect(found({ Plate: { ...solid, thickness: 0.125 } })).toEqual([]);
        const file = { format: 1, name: "Test", units: "in", parts };
        const path = save("fix.assembly.json", JSON.stringify(file));
        const before = check(loader.load(path)).massGrams;
        const { guidance, massGrams } = fix(loader, library, path);
        expect(guidance).toEqual([]);
        expect(massGrams).toBeLessThan(before * 0.85);
        const [pocket] = trussPockets({
            loops: [
                [
                    [-1, -1],
                    [6, -1],
                    [6, 5],
                    [-1, 5]
                ]
            ],
            holes: [
                { center: [0, 0], radius: 0.5 },
                { center: [5, 0], radius: 0.5 },
                { center: [2.5, 4], radius: 0.5 }
            ],
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.125
        }).filter((loop) => isInside(loop, [2, 1.5]));
        // The holes, and the ribs between them, are left
        expect(isInside(pocket, [1.25, 2])).toBe(false);
        expect(isInside(pocket, [2.5, 4])).toBe(false);
        expect(isInside(pocket, [0.5, 0.4])).toBe(false);
    });

    it("only puts ribs side by side where a bit fits between them", () => {
        const sizes = { wall: 0.25, tab: 0.2, rib: 0.25, corner: 0.125 };
        const long = (apart: number) => {
            const holes = [0, 5].flatMap((x) =>
                [0, apart].map((y) => ({
                    center: [x, y] as [number, number],
                    radius: 0.1
                }))
            );
            const outline: [number, number][] = [
                [-1, -2],
                [6, -2],
                [6, 3],
                [-1, 3]
            ];
            const { ribs } = trussOf({ loops: [outline], holes, ...sizes });
            return ribs.filter(([a, b]) => Math.abs(a[0] - b[0]) > 4).length;
        };
        expect(long(0.5)).toBeLessThan(2);
    });

    it("ends ribs at holes, however big the plate is", () => {
        const holes = [0, 7, 14].flatMap((x) =>
            [0, 9].map((y) => ({ center: [x, y] as Point, radius: 0.1 }))
        );
        const { ribs } = trussOf({
            loops: [
                [
                    [-0.4, -0.4],
                    [14.4, -0.4],
                    [14.4, 9.4],
                    [-0.4, 9.4]
                ]
            ],
            holes,
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.125
        });
        expect(ribs.length).toBeGreaterThan(2);
        const centers = holes.map(({ center }) => center);
        for (const end of ribs.flat()) expect(centers).toContainEqual(end);
    });

    describe("a ring of screws around a hole", () => {
        const ringAt = (out: number): Point[] =>
            [30, 90, 150, 210, 270, 330].map((degrees) => {
                const angle = (degrees * Math.PI) / 180;
                return [out * Math.cos(angle), out * Math.sin(angle)];
            });
        const pivot = { shape: "plate", material: "aluminum", thickness: 0.25 };
        const lighten = { wall: 0.1875, tab: 0.1875, rib: 0.1875 };
        const cutFrom = (holes: object, outline: object) => {
            const entry = { ...pivot, holes, outline } as Parameters<
                typeof ribbedOf
            >[0];
            return {
                edge: outlineOf(entry).outline,
                ...trussOf(ribbedOf(entry, { ...lighten, corner: 0.125 }, []))
            };
        };

        it("has pockets and an edge that curve around all of it", () => {
            const { edge, pockets } = cutFrom(
                {
                    pivot: { at: [0, 0], diameter: 1.5 },
                    ring: { at: ringAt(1), diameter: 0.2 },
                    far: {
                        at: [
                            [6, 2],
                            [6, -2]
                        ],
                        diameter: 0.2
                    }
                },
                { wall: 0.3 }
            );
            const outs = pockets.flat().map(([x, y]) => Math.hypot(x, y));
            expect(outs.length).toBeGreaterThan(0);
            expect(Math.min(...outs)).toBeGreaterThan(1.28);
            const back = edge.filter(([x]) => x < 0);
            for (const [x, y] of back) {
                expect(Math.hypot(x, y)).toBeCloseTo(1.4, 1);
            }
        });

        it("has no rib from screw to screw by a round edge", () => {
            const { ribs } = cutFrom(
                {
                    pivot: { at: [0, 0], diameter: 1.5 },
                    ring: { at: ringAt(2), diameter: 0.2 }
                },
                { wall: 0.3, links: [["pivot", "ring", [0, 0, 2.41]]] }
            );
            expect(ribs).toHaveLength(6);
            for (const rib of ribs) expect(rib).toContainEqual([0, 0]);
        });
    });

    it("holds a bearing from every side, with pockets a bit can cut", () => {
        const screws: Point[] = [
            [0, 0],
            [6, 0],
            [6, 6],
            [0, 6]
        ];
        const bearing: Point = [2.5, 3.2];
        const plate = {
            loops: [
                [
                    [-0.4, -0.4],
                    [6.4, -0.4],
                    [6.4, 6.4],
                    [-0.4, 6.4]
                ] as Point[]
            ],
            holes: [
                { center: bearing, radius: 0.5625 },
                ...screws.map((center) => ({ center, radius: 0.1 }))
            ],
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.1875
        };
        const { ribs, pockets } = trussOf(plate);
        const ways = ribs
            .filter((rib) => rib.includes(bearing))
            .map(([a, b]) => {
                const to = a === bearing ? b : a;
                return Math.atan2(to[1] - bearing[1], to[0] - bearing[0]);
            })
            .sort((a, b) => a - b);
        const gaps = ways.map(
            (way, i) => (ways[i + 1] ?? ways[0] + 2 * Math.PI) - way
        );
        expect(ways.length).toBeGreaterThan(2);
        expect(Math.max(...gaps)).toBeLessThan(Math.PI);
        for (const pocket of pockets) {
            expect(cornersOf({ outline: pocket, ears: [] }, 15)).toEqual([]);
            for (const { center, radius } of plate.holes) {
                expect(nearestTo(pocket, center)).toBeGreaterThan(
                    (radius + plate.tab) * 0.99
                );
            }
        }
    });

    it("goes back and forth along an arm with nothing in its middle", () => {
        const { ribs } = trussOf({
            loops: [
                [
                    [-1, -1.5],
                    [15, -1.5],
                    [15, 1.5],
                    [-1, 1.5]
                ]
            ],
            holes: [
                { center: [0, 0], radius: 0.5625 },
                { center: [14, 0], radius: 0.5625 }
            ],
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.125
        });
        const sloped = ribs.filter(
            ([a, b]) => Math.abs(a[0] - b[0]) > 0.5 && a[1] * b[1] < 0
        );
        expect(sloped.length).toBeGreaterThan(3);
    });

    it("pockets both sides of a plate alike, and a left plate as a right one", () => {
        const sizes = { wall: 0.25, tab: 0.2, rib: 0.25, corner: 0.1875 };
        const pocketsAt = (
            outline: Point[],
            holes: [number, number, number][],
            side: 1 | -1 = 1
        ) => {
            const loop = outline.map(([x, y]): Point => [side * x, y]);
            return trussPockets({
                loops: [side > 0 ? loop : loop.reverse()],
                holes: holes.map(([x, y, radius]) => ({
                    center: [side * x, y],
                    radius
                })),
                ...sizes
            });
        };
        const expectMirrored = (left: Point[][], right: Point[][]) => {
            expect(left.length).toBe(right.length);
            for (const pocket of left) {
                const isMatched = right.some((other) =>
                    pocket.every(([x, y]) => nearestTo(other, [-x, y]) < 0.01)
                );
                expect(isMatched).toBe(true);
            }
        };
        const even = pocketsAt(
            [
                [-3, 0],
                [3, 0],
                [2, 7],
                [-2, 7]
            ],
            [
                [0, 2, 0.6],
                [-2.5, 0.5, 0.1],
                [2.5, 0.5, 0.1],
                [-1.5, 6.5, 0.1],
                [1.5, 6.5, 0.1],
                [-0.8, 4.3, 0.1],
                [0.8, 4.3, 0.1]
            ]
        );
        expect(even.length).toBeGreaterThan(2);
        expectMirrored(even, even);
        const outline: Point[] = [
            [0, 0],
            [7, 0],
            [7, 3],
            [3, 7],
            [0, 6]
        ];
        const holes: [number, number, number][] = [
            [3, 5.8, 0.56],
            [2.5, 2.5, 0.56],
            [0.5, 0.5, 0.1],
            [6.5, 0.5, 0.1],
            [6.4, 2.8, 0.1],
            [0.5, 5.4, 0.1]
        ];
        expectMirrored(
            pocketsAt(outline, holes),
            pocketsAt(outline, holes, -1)
        );
    });

    it("bends an edge in or out, tangent to the circles it's between", () => {
        const at: Point[] = [
            [0, 0],
            [10, 0],
            [5, 8]
        ];
        const drawnWith = (by?: number, between = ["m#1", "m#2"]) =>
            outlineOf(
                plate({
                    corner: undefined,
                    holes: { m: { at, diameter: 1 } },
                    outline: { wall: 0.25, arcs: [{ between, by }] }
                }) as unknown as Parameters<typeof outlineOf>[0]
            ).outline;
        // Straight, it's a wall and a radius below the holes
        expect(nearestTo(drawnWith(0.5), [5, -0.25])).toBeLessThan(0.01);
        expect(nearestTo(drawnWith(-0.5), [5, -1.25])).toBeLessThan(0.01);
        for (const outline of [drawnWith(0.5), drawnWith(-0.5), drawnWith()]) {
            expect(cornersOf({ outline, ears: [] })).toEqual([]);
            for (const each of at) {
                expect(nearestTo(outline, each)).toBeGreaterThan(0.74);
            }
        }
        expect(() => drawnWith(4)).toThrow(/only bend in by/);
        expect(() => drawnWith(0.5, ["m#1", "motor"])).toThrow(
            /doesn't run straight from m#1 to motor\. It does from/
        );
    });

    it("draws a plate from its holes, and puts back what makes a problem", () => {
        const holes = {
            axles: {
                at: [
                    [0, 0],
                    [6, 0]
                ],
                diameter: 1.125
            },
            mounts: {
                at: [
                    [3, 5],
                    [3, 1.5]
                ],
                diameter: 0.201
            }
        };
        const drawn = (others = {}, options = {}) => {
            const Side = {
                shape: "plate",
                material: "aluminum",
                thickness: 0.25,
                holes
            };
            const file = {
                format: 1,
                name: "Test",
                units: "in",
                parts: { Side, ...others }
            };
            const path = save("plate.assembly.json", JSON.stringify(file));
            const report = drawPlate(loader, path, "Side", options);
            return { report, text: readFileSync(path, "utf8"), file };
        };
        const { report, text } = drawn({}, { lighten: true });
        expect(report.saved).toBe(true);
        expect(report.circles).toEqual([
            { holes: ["axles#1", "axles#2"], diameter: 1.125, across: 1.625 },
            { holes: ["mounts#1", "mounts#2"], diameter: 0.201, across: 0.701 }
        ]);
        expect(report.boundary.map(({ between }) => between)).toEqual([
            ["axles#2", "mounts#1"],
            ["mounts#1", "axles#1"],
            ["axles#1", "axles#2"]
        ]);
        expect(report.inside).toEqual(["mounts#2"]);
        expect(JSON.parse(text)).toMatchObject({
            parts: {
                Side: {
                    outline: { wall: 0.25 },
                    lighten: { pattern: "truss" }
                }
            }
        });
        const [{ between, by }] = report.couldBend;
        const bent = drawn({}, { arcs: [{ between, by }] }).report;
        expect(bent.area).toBeLessThan(report.area);
        const inTheWay = {
            Block: {
                shape: "box",
                size: [1, 1, 1],
                material: "aluminum",
                at: [3, 0, 0]
            }
        };
        const blocked = drawn(inTheWay);
        expect(blocked.report.saved).toBe(false);
        expect(blocked.report.problems).toMatchObject([
            { check: "overlap" },
            { check: "loose-part" }
        ]);
        expect(blocked.text).toBe(JSON.stringify(blocked.file));
    });

    describe("a plate on a tube", () => {
        const Side = {
            shape: "plate",
            material: "aluminum",
            thickness: 0.25,
            outline: { wall: 0.25 },
            holes: {
                mount: {
                    at: [
                        [0.5, 0],
                        [2.5, 0]
                    ],
                    diameter: 0.201
                },
                axle: { at: [3.2, 4.5], diameter: 1.125 }
            }
        };
        const Rail = {
            shape: "tube",
            size: [1, 2],
            wall: 0.125,
            length: 12,
            material: "aluminum",
            at: [0, 0, -1]
        };
        const edge = (side: object, rail: object = {}) => {
            const parts = {
                "Left Rail": { ...Rail, ...rail },
                Side: { ...Side, ...side }
            };
            const { entry } = load(parts).parts[1].entry;
            return edgeOf(entry as Parameters<typeof edgeOf>[0]).outline;
        };
        const lowest = (outline: Point[]) =>
            Math.min(...outline.map(([, y]) => y));
        const rightAt = (outline: Point[], height: number) =>
            Math.max(...outline.flatMap(([x, y]) => (y < height ? [x] : [])));
        const rail = { match: "Left Rail" };

        it("goes around it, as far as its holes or as it's told", () => {
            expect(lowest(edge({}))).toBeCloseTo(-0.35, 2);
            const flush = edge({ tubes: { rail } });
            expect(lowest(flush)).toBeCloseTo(-0.5);
            expect(rightAt(flush, -0.3)).toBeCloseTo(2.5 + 0.1005 + 0.25, 1);
            const long = edge({ tubes: { rail: { ...rail, length: 5 } } });
            expect(rightAt(long, 0)).toBeCloseTo(5);
            const inset = { ...rail, length: 5, inset: 0.1 };
            expect(lowest(edge({ tubes: { rail: inset } }))).toBeCloseTo(-0.4);
            expect(cornersOf({ outline: long, ears: [] })).toEqual([]);
            const typed = { from: [0, 0], to: [5, 0], across: 1 };
            expect(edge({ tubes: { rail: typed } })).toEqual(long);
        });

        it("follows the tube when it moves", () => {
            const moved = edge(
                { tubes: { rail } },
                { at: [0, -0.1, -1], length: 3 }
            );
            expect(lowest(moved)).toBeCloseTo(-0.6);
            // To its end, where that's near the last hole
            expect(rightAt(moved, 0)).toBeCloseTo(3);
        });

        it("never bends in over it", () => {
            const tubes = { rail: { ...rail, length: 5 } };
            const tight = edge({ tubes, outline: { wall: 0.25, tight: true } });
            expect(areaOf(tight)).toBeLessThan(areaOf(edge({ tubes })) * 0.95);
            for (const at of [
                [4.9, 0],
                [3.5, 0.49],
                [0.4, 0.49]
            ] as Point[]) {
                expect(isInside(tight, at)).toBe(true);
            }
        });

        it("goes past a motor by its offset", () => {
            const motor = (offset?: number) => ({
                motors: {
                    drive: {
                        motor: "KRAKEN_X60",
                        at: [-2, 4],
                        bore: 0.95,
                        screws: [90, 210, 330],
                        offset
                    }
                }
            });
            const left = (side: object) =>
                Math.min(...edge(side).map(([x]) => x));
            expect(left(motor()) - left(motor(0.2))).toBeCloseTo(0.2, 2);
        });

        it("can't go around one that isn't flat on it, or that it has no holes on", () => {
            expect(() =>
                edge({ tubes: { rail } }, { zAxis: [1, 0, 0] })
            ).toThrow(/Side can't go around Left Rail, which isn't flat/);
            expect(() => edge({ tubes: { rail } }, { at: [0, 9, -1] })).toThrow(
                /Give a length/
            );
            expect(() => edge({ tubes: { rail: { match: "Side" } } })).toThrow(
                /isn't a tube/
            );
            expect(
                () =>
                edge({ tubes: { rail }, outline: [[0, 0], [4, 0], [4, 2]] }) // prettier-ignore
            ).toThrow(/Give it a wall instead/);
        });

        it("is asked about where it's narrower, and drawn by the tube's name", () => {
            const parts = { "Left Rail": Rail, Side };
            const about = () =>
                found(parts).filter((each) => each.startsWith("plate-tube"));
            expect(about()).toEqual(["plate-tube Side Left Rail"]);
            const file = { format: 1, name: "Test", units: "in", parts };
            const path = save("plate.assembly.json", JSON.stringify(file));
            const draw = (...tubes: string[]) =>
                drawPlate(loader, path, "Side", {
                    tubes: tubes.map(tubeFrom)
                });
            expect(draw().couldFollow).toEqual(["Left Rail"]);
            const report = draw("Left Rail,5");
            expect(report.couldFollow).toBeUndefined();
            expect(report.tubes).toEqual([
                { name: "leftRail", length: 5, across: 1 }
            ]);
            expect(report.inside).toEqual(["mount#1", "mount#2"]);
            const { parts: drawn } = JSON.parse(readFileSync(path, "utf8")) as {
                parts: Record<string, object>;
            };
            const after = drawn.Side;
            expect(after).toMatchObject({
                tubes: { leftRail: { match: "Left Rail", length: 5 } }
            });
            Object.assign(parts, { Side: after });
            expect(about()).toEqual([]);
        });
    });

    it("draws a tight outline that dips in, and keeps its wall", () => {
        const wall = 0.25;
        const drawnAround = (at: Point[], tight: boolean) => {
            const entry = plate({
                corner: undefined,
                holes: { m: { at, diameter: 1 } },
                outline: { wall, tight }
            }) as unknown as Parameters<typeof outlineOf>[0];
            const { outline } = outlineOf(entry);
            for (const each of at) {
                expect(isInside(outline, each)).toBe(true);
                expect(nearestTo(outline, each)).toBeGreaterThan(
                    (0.5 + wall) * 0.995
                );
            }
            expect(cornersOf({ outline, ears: [] })).toEqual([]);
            return outline;
        };
        const saved = (at: Point[]) =>
            1 - areaOf(drawnAround(at, true)) / areaOf(drawnAround(at, false));
        const triangle: Point[] = [
            [0, 0],
            [10, 0],
            [0, 10]
        ];
        expect(saved(triangle)).toBeGreaterThan(0.15);
        // Where a dip would save little, it stays straight
        expect(
            saved([
                [0, 0],
                [1.6, 0]
            ])
        ).toBeCloseTo(0);
        const even = drawnAround(
            [
                [-6, 0],
                [6, 0],
                [0, 9]
            ],
            true
        );
        for (const [x, y] of even) {
            expect(nearestTo(even, [-x, y])).toBeLessThan(0.02);
        }
    });

    it("puts ribs around a motor whose bore is most of its size", () => {
        const { ribs } = trussOf({
            loops: [
                [
                    [-3, -2],
                    [3, -2],
                    [3, 7],
                    [-3, 7]
                ]
            ],
            holes: [
                { center: [0, 0], radius: 0.6 },
                { center: [0, 0], radius: 0.4 },
                { center: [0, 4], radius: 0.6 }
            ],
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.125
        });
        const isBetween = ribs.some(
            ([a, b]) => a[0] === 0 && b[0] === 0 && a[1] + b[1] === 4
        );
        expect(isBetween).toBe(true);
    });

    it("pockets both ends of a plate with a narrow middle", () => {
        const pockets = trussPockets({
            loops: [
                [
                    [0, 0],
                    [7, 0],
                    [7, 1.8],
                    [0, 1.8]
                ]
            ],
            // They leave less than a corner's width under the top wall
            holes: [
                { center: [3.1, 0.8], radius: 0.4 },
                { center: [3.9, 0.8], radius: 0.4 }
            ],
            wall: 0.25,
            tab: 0.2,
            rib: 0.25,
            corner: 0.1875
        });
        for (const x of [1, 6]) {
            expect(pockets.some((each) => isInside(each, [x, 0.55]))).toBe(
                true
            );
        }
    });

    it("doesn't take a printed plate for a gearbox", () => {
        const gear = (x: number, teeth: number) => ({
            shape: "gear",
            teeth,
            pitch: 10,
            thickness: 0.5,
            material: "PETG",
            at: [x, 0, 0.5],
            fixedTo: ["Plate"]
        });
        const parts = (material: string) => ({
            Plate: {
                shape: "plate",
                material,
                thickness: 0.25,
                outline: { wall: 0.3 },
                holes: {
                    axles: {
                        at: [
                            [0, 0],
                            [2, 0]
                        ],
                        diameter: 0.266
                    }
                },
                fixedTo: ["Plate"]
            },
            Small: gear(0, 20),
            Large: gear(2, 20)
        });
        expect(found(parts("PETG"))).toContain("print-gearbox Plate");
        expect(found(parts("aluminum"))).not.toContain("print-gearbox Plate");
    });

    it("asks for a circle where a plate goes around one in flats", () => {
        const ring = [15, 45, 75, 195, 225, 255].map((degrees) => {
            const angle = (degrees * Math.PI) / 180;
            return [Math.cos(angle), Math.sin(angle)];
        });
        const ends = (radius: number) =>
            found({
                A: plate({
                    corner: undefined,
                    fixedTo: ["A"],
                    holes: {
                        pivot: { at: [0, 0], diameter: 1.35, wall: 0.3 },
                        clamp: { at: ring, diameter: 0.201 },
                        far: { at: [-6, 2], diameter: 1 }
                    },
                    outline: {
                        wall: 0.3,
                        links: [["pivot", "clamp", "far", [0, 0, radius]]]
                    }
                })
            }).filter((each) => each.startsWith("plate-round"));
        expect(ends(1.3)).toEqual(["plate-round A"]);
        expect(ends(1.41)).toEqual([]);
    });

    it("asks about a plate much bigger than its holes need", () => {
        const holes = {
            m: {
                at: [
                    [1, 1],
                    [3, 1],
                    [2, 2]
                ],
                diameter: 0.201
            }
        };
        const outline = (x: number, y: number) => [
            [0, 0],
            [x, 0],
            [x, y],
            [0, y]
        ];
        const sizes = (changes: object) =>
            found({ A: plate({ holes, fixedTo: ["A"], ...changes }) });
        expect(sizes({ outline: outline(8, 6) })).toEqual(["plate-size A"]);
        expect(sizes({ outline: { wall: 0.25 } })).toEqual([]);
    });

    it("asks about a sheet over holes that arms could join", () => {
        const corners = [
            [0, 0],
            [12, 0],
            [0, 12]
        ];
        const holes = Object.fromEntries(
            ["a", "b", "c"].map((name, i) => [
                name,
                { at: corners[i], diameter: 0.201 }
            ])
        );
        const sizes = (outline: object) =>
            found({
                A: plate({
                    holes,
                    corner: undefined,
                    thickness: 0.125,
                    outline,
                    fixedTo: ["A"]
                })
            });
        const wall = 0.75;
        expect(sizes({ wall })).toEqual(["plate-size A"]);
        const links = [
            ["a", "b"],
            ["a", "c"]
        ];
        expect(sizes({ wall, links })).toEqual([]);
    });

    it("asks about a plate drawn with several small dips", () => {
        const at = [
            [0, 0],
            [3, 0],
            [3, 3],
            [0, 3]
        ];
        const holes = Object.fromEntries(
            ["a", "b", "c", "d"].map((name, i) => [
                name,
                { at: at[i], diameter: 0.5 }
            ])
        );
        const dips = (links: object[], wall = 0.5) =>
            found({
                A: plate({
                    holes,
                    corner: undefined,
                    thickness: 0.125,
                    outline: { wall, links },
                    fixedTo: ["A"]
                })
            });
        const middle = [1.5, 1.5, 1.6];
        const lumpy = ["a", "b", "c", "d"].map((name) => [name, middle]);
        expect(dips(lumpy)).toEqual(["plate-dips A"]);
        expect(dips([["a", "b", "c", "d"]])).toEqual([]);
        // One long way in, such as around a game piece
        const open = [
            ["a", "b"],
            ["b", "c"],
            ["a", "d"]
        ];
        expect(dips(open, 0.4)).toEqual([]);
    });

    it("asks about a long side that dips in at its ends", () => {
        const at = [
            [0, 2],
            [0, 0],
            [2, 0],
            [6, 0],
            [8, 0],
            [8, 2]
        ];
        const dips = (wall: number) =>
            found({
                A: plate({
                    holes: {
                        ends: { at: [at[0], at[5]], diameter: 0.2 },
                        corners: { at: [at[1], at[4]], diameter: 0.2, wall },
                        side: { at: [at[2], at[3]], diameter: 0.2 }
                    },
                    corner: 0.5,
                    thickness: 0.125,
                    outline: {
                        wall: 0.3,
                        links: [
                            ["corners", "side"],
                            ["corners#1", "ends#1"],
                            ["corners#2", "ends#2"]
                        ]
                    },
                    fixedTo: ["A"]
                })
            }).filter((each) => each.startsWith("plate-dips"));
        expect(dips(0.12)).toEqual(["plate-dips A"]);
        expect(dips(0.3)).toEqual([]);
    });

    it("finds cutouts too small for a router bit", () => {
        const cut = (x: number, y: number) => ({
            outline: [
                [1, 1],
                [1 + x, 1],
                [1 + x, 1 + y],
                [1, 1 + y]
            ],
            corner: 0.05
        });
        const small = (cutouts: object[]) =>
            found({
                A: plate({ cutouts, corner: 0.25, fixedTo: ["A"] })
            }).filter((each) => each.startsWith("small-pocket"));
        expect(small([cut(0.2, 0.2)])).toEqual(["small-pocket A"]);
        expect(small([cut(1, 0.11)])).toEqual(["small-pocket A"]);
        // A zip tie's slot
        expect(small([cut(0.65, 0.3)])).toEqual([]);
    });

    it("leaves no nooks or tiny pockets in a pattern of squares", () => {
        const pair = {
            at: [
                [10, 0.5],
                [10, 1.5]
            ],
            diameter: 0.201
        };
        const sheet = (holes: object) => {
            const made = {
                shape: "plate",
                thickness: 0.09,
                outline: [
                    [0, -6],
                    [14, -6],
                    [14, 6],
                    [0, 6]
                ],
                holes
            } as unknown as Parameters<typeof ribbedOf>[0];
            const ribbed = { wall: 0.4, tab: 0.2, rib: 0.4, corner: 0.125 };
            return squarePockets({
                ...ribbedOf(made, ribbed, []),
                spacing: 2.25
            });
        };
        const pockets = sheet({ pair });
        expect(pockets.every((each) => areaOf(each) > 0.25)).toBe(true);
        expect(pockets.some((each) => isInside(each, [10, 1]))).toBe(false);
    });

    it("asks about printed gears and pulleys a hex shaft would wear out", () => {
        const gear = (more: object) => ({
            shape: "gear",
            teeth: 24,
            pitch: 10,
            thickness: 0.5,
            bore: { profile: "hex", across: 0.502 },
            adapter: "WCP-1121",
            material: "PETG",
            ...more
        });
        const adapter = {
            shape: "printAdapter",
            adapter: "WCP-1121",
            on: "Gear.adapter",
            fixedTo: ["Gear"]
        };
        const asked = (parts: object) =>
            found(parts).filter((each) => each.startsWith("print-"));
        expect(asked({ Gear: gear({}) })).toEqual(["print-bore Gear"]);
        expect(asked({ Gear: gear({}), Adapter: adapter })).toEqual([]);
        expect(asked({ Gear: gear({ material: "steel" }) })).toEqual([]);
        expect(asked({ Gear: gear({ pitch: 20 }), Adapter: adapter })).toEqual([
            "print-teeth Gear"
        ]);
    });

    it("asks for flanges on every printed pulley", () => {
        const teeth = { belt: "5mm HTD", beltWidth: 0.354, teeth: 22 };
        const flanged = { ...teeth, flanges: "small" };
        const asked = (part: object) =>
            found({ Hub: { material: "PETG", ...part } }).filter(
                (each) => each === "print-flange Hub"
            ).length;
        const hub = (...layers: object[]) => asked({ shape: "hub", layers });
        expect(asked({ shape: "pulley", ...teeth })).toBe(1);
        expect(asked({ shape: "pulley", ...flanged })).toBe(0);
        expect(hub(flanged, teeth)).toBe(1);
        expect(hub(flanged, flanged)).toBe(0);
    });

    describe("a motor on a plate", () => {
        const motor = {
            part: "blockMotors/blockMotor",
            choices: { motor: "KRAKEN_X60" },
            at: [0, 0, 0],
            fixedTo: ["Plate"]
        };
        const pinion = {
            shape: "gear",
            teeth: 20,
            pitch: 20,
            thickness: 0.4,
            material: "steel",
            at: [0, 0, 0.7],
            fixedTo: ["Motor"]
        };
        const bored = (diameter: number, z = 0) => ({
            shape: "plate",
            material: "aluminum",
            thickness: 0.25,
            corner: 0.25,
            outline: [
                [-2, -2],
                [2, -2],
                [2, 2],
                [-2, 2]
            ],
            holes: { bore: { at: [0, 0], diameter } },
            at: [0, 0, z]
        });
        const asked = (parts: object) =>
            allOf(load({ Motor: motor, Pinion: pinion, ...parts }))
                .filter(({ check }) => check.startsWith("motor-"))
                .map(({ check, severity, parts }) =>
                    [check, severity, ...parts].join(" ")
                );

        it("needs a hole its pinion fits through", () => {
            const across = bored(0.3, 2);
            expect(asked({ Plate: bored(0.8) })).toEqual([
                "motor-bore consideration Motor Pinion Plate"
            ]);
            expect(asked({ Plate: bored(0.8), Across: across })).toEqual([
                "motor-bore warning Motor Pinion Plate"
            ]);
            expect(asked({ Plate: bored(1.2), Across: across })).toEqual([]);
        });

        it("fixes that hole's size", () => {
            const parts = { Motor: motor, Pinion: pinion, Plate: bored(0.8) };
            const file = { format: 1, name: "Test", units: "in", parts };
            const path = save("fix.assembly.json", JSON.stringify(file));
            const { fixed, guidance } = fix(loader, library, path);
            expect(fixed.map(({ field }) => field)).toEqual([
                "parts.Plate.holes.bore.diameter"
            ]);
            expect(guidance.map(({ check }) => check)).not.toContain(
                "motor-bore"
            );
        });

        it("draws its own holes and goes all the way around it", () => {
            const on = (screws: number[]) => ({
                shape: "plate",
                material: "aluminum",
                thickness: 0.125,
                outline: { wall: 0.25, links: [["drive", "far"]] },
                holes: { far: { at: [3, 0], diameter: 0.201 } },
                motors: {
                    drive: {
                        motor: "KRAKEN_X44",
                        at: [0, 0],
                        bore: 0.95,
                        screws
                    }
                },
                fixedTo: ["Plate"]
            });
            const parts = {
                Plate: on([90, 210, 330]),
                Motor: {
                    ...motor,
                    choices: { motor: "KRAKEN_X44" },
                    on: "Plate.drive.back",
                    flip: true
                },
                Screws: screw("IN_0_375", "Plate.driveScrews")
            };
            const checks = found(parts).map((each) => each.split(" ")[0]);
            for (const check of [
                "hole-size",
                "thread",
                "plate-motor",
                "hole-edge"
            ]) {
                expect(checks).not.toContain(check);
            }
            // Its far side is the motor's own, 44 mm across
            const { geometry } = load({ Plate: on([90, 210, 330]) }).parts[0]
                .model;
            expect(geometry.bounds[0][0]).toBeCloseTo(-22, 0);
            expect(() => load({ Plate: on([0, 90]) })).toThrow(
                /KRAKEN_X44 has no screw hole at 0°/
            );
        });

        it("needs a plate that goes all the way around it", () => {
            const plate = {
                shape: "plate",
                material: "aluminum",
                thickness: 0.125,
                outline: { wall: 0.2 },
                holes: {
                    bore: { at: [0, 0], diameter: 0.95 },
                    mounts: {
                        at: [
                            [0, 0.6875],
                            [0, -0.6875]
                        ],
                        diameter: 0.201
                    },
                    far: { at: [-3, 0], diameter: 0.201 }
                },
                fixedTo: ["Plate"]
            };
            const parts = {
                Plate: plate,
                Motor: { ...motor, choices: { motor: "KRAKEN_X44" } }
            };
            const file = { format: 1, name: "Test", units: "in", parts };
            const path = save("fix.assembly.json", JSON.stringify(file));
            const { fixed, findings, guidance } = fix(loader, library, path);
            expect(fixed.map(({ message }) => message)).toContain(
                "Plate doesn't go all the way around Motor."
            );
            for (const { check } of [...findings, ...guidance]) {
                expect(["plate-motor", "hole-edge"]).not.toContain(check);
            }
        });

        it("needs one across from it when its screws leave no room", () => {
            const large = { ...pinion, teeth: 34 };
            const parts = { Plate: bored(0.8), Pinion: large };
            expect(asked(parts)).toEqual([]);
            expect(asked({ ...parts, Across: bored(0.3, 2) })).toEqual([
                "motor-bore warning Motor Pinion Across"
            ]);
            expect(asked({ ...parts, Across: bored(2, 2) })).toEqual([]);
        });

        it("suggests one spacer over one on each screw", () => {
            const spacers = (count: number) =>
                Object.fromEntries(
                    [30, 120, 210].slice(0, count).map((angle) => {
                        const turn = (angle * Math.PI) / 180;
                        const spacer = {
                            shape: "shaft",
                            profile: "round",
                            across: 0.375,
                            bore: 0.201,
                            length: 1,
                            material: "aluminum",
                            at: [Math.cos(turn), Math.sin(turn), 0],
                            fixedTo: ["Motor"]
                        };
                        return [`Spacer ${angle}`, spacer];
                    })
                );
            const on = (count: number) =>
                asked({ Plate: bored(1.2, 1), ...spacers(count) });
            expect(on(2)).toEqual([]);
            expect(on(3)).toEqual([
                "motor-spacer consideration Motor Spacer 30 Spacer 120 Spacer 210"
            ]);
        });
    });

    it("suggests one screw through a standoff over one in each end", () => {
        const standoff = (more: object, screws: object) => ({
            A: plate({ fixedTo: ["A"] }),
            Standoff: {
                shape: "shaft",
                profile: "round",
                across: 0.5,
                length: 2,
                material: "aluminum",
                bore: 0.159,
                on: "A.m#1",
                ...more
            },
            ...screws
        });
        const asked = (parts: object) =>
            found(parts).filter((each) => each.startsWith("through-screw"));
        const Bottom = screw("IN_0_75", "A.m#1.back");
        const Top = screw("IN_0_5", "Standoff.end");
        const tap = { tap: "#10-32" };
        expect(asked(standoff(tap, { Bottom, Top }))).toEqual([
            "through-screw Standoff"
        ]);
        expect(asked(standoff(tap, { Bottom }))).toEqual([]);
        const Through = screw("IN_2_5", "A.m#1.back");
        const Nut = nut("Standoff.end");
        expect(asked(standoff({ bore: 0.201 }, { Through, Nut }))).toEqual([]);
    });

    it("allows only the ways of making parts a team says it has", () => {
        const billet = { shape: "box", size: [1, 1, 1], massLb: 1 };
        const parts = { Hub: { ...billet, category: "billet" } };
        const settings = join(folder, "frcdesign.json");
        expect(found(parts)).toEqual(["shop Hub"]);
        try {
            save("frcdesign.json", `{ "format": 1, "allow": ["billet"] }`);
            expect(found(parts)).toEqual([]);
            save("frcdesign.json", `{ "format": 1, "allow": ["forge"] }`);
            expect(() => load(parts)).toThrow(/frcdesign.json isn't valid/);
        } finally {
            rmSync(settings);
        }
    });

    describe("a team's own checks", () => {
        const axle = {
            Axle: {
                shape: "shaft",
                stock: "WCP-0914",
                length: 24,
                connectors: { seats: { at: [1, 12, 23].map((z) => [0, 0, z]) } }
            },
            Bearings: { partNumber: "WCP-0783", on: "Axle.seats" }
        };
        const checks = () => join(folder, "checks");
        const script = (body: string, rest = `why: "We bent one"`) =>
            `export default { api: 1, ${rest}, check(robot) {\n${body}\n} };`;
        const team = (scripts: Record<string, string>, settings = {}) => {
            save("frcdesign.json", JSON.stringify({ format: 1, ...settings }));
            mkdirSync(checks(), { recursive: true });
            for (const [name, source] of Object.entries(scripts)) {
                writeFileSync(join(checks(), `${name}.js`), source);
            }
        };
        const broken = (from = loader) =>
            check(
                from.load(join(folder, "test.assembly.json"))
            ).findings.filter((each) => each.check === "check-script");
        const said = (body: string) => {
            team({ said: script(body) });
            return allOf(load(axle)).find(({ check }) => check === "team/said")
                ?.message;
        };

        afterEach(() => {
            vi.restoreAllMocks();
            rmSync(checks(), { recursive: true, force: true });
            rmSync(join(folder, "frcdesign.json"), { force: true });
        });

        it("find what they look for, with why the team has them", () => {
            const long = script(
                `for (const shaft of robot.shafts) {
                    if (shaft.longestSpanMm > 20 * shaft.diameterMm) {
                        robot.report({ parts: [shaft], message: shaft.name + " is long." });
                    }
                }`
            );
            team({ "long-axle": long });
            const assembly = load(axle);
            // What's published with it, and pulled
            expect(assembly.paths).toContain(join(checks(), "long-axle.js"));
            const { guidance, guides } = check(assembly);
            const [finding] = guidance.filter(
                (each) => each.check === "team/long-axle"
            );
            expect(finding).toMatchObject({
                parts: ["Axle"],
                message: "Axle is long.",
                severity: "consideration"
            });
            expect(guides![finding.guide!]).toEqual({
                title: "Long axle",
                points: ["We bent one"]
            });
            const accept = [
                {
                    check: "team/long-axle",
                    parts: ["Axle"],
                    why: "It only turns",
                    state: finding.state
                }
            ];
            const { accepted } = check(load(axle, { accept }));
            expect(accepted.map(({ why }) => why)).toEqual(["It only turns"]);
        });

        it("can be a copy of ours, in its place", async () => {
            vi.spyOn(process, "cwd").mockReturnValue(folder);
            const copy = (name: string, ...more: string[]) =>
                command(["assembly", "checks", "copy", name, ...more], {
                    library,
                    viewerPage: () => "",
                    loadKernel: () => undefined
                });
            await expect(copy("overlap")).rejects.toThrow(
                /can't be copied yet/
            );
            await expect(copy("long-shaft")).rejects.toThrow(/--note/);
            await copy("long-shaft", "--note", "Ours bent at 11 in");
            const path = join(checks(), "long-shaft.js");
            const asked = () =>
                allOf(load(axle)).filter(({ check }) =>
                    /long-shaft|check-script/.test(check)
                );
            expect(asked()).toEqual([]);
            const source = readFileSync(path, "utf-8");
            writeFileSync(path, source.replace("SLENDER = 36", "SLENDER = 20"));
            expect(asked()).toMatchObject([
                { check: "long-shaft", parts: ["Axle"], guide: "long-shaft" }
            ]);
            await expect(copy("long-shaft", "--note", "Again")).rejects.toThrow(
                /there already/
            );
        });

        it("can turn ours off, with a reason, and other checks go on without it", () => {
            const thread = {
                Hub: {
                    shape: "box",
                    size: [1, 1, 1],
                    massLb: 1,
                    category: "billet"
                }
            };
            team({}, { off: { shop: "Our sponsor mills them" } });
            const { findings, off } = check(load(thread));
            expect(findings).toEqual([]);
            expect(off).toEqual([
                { check: "shop", why: "Our sponsor mills them" }
            ]);
            const at = [1, 3, 2].map((x, i) => [x, i < 2 ? 1 : 2]);
            const sheet = {
                A: plate({
                    holes: { m: { at, diameter: 0.201 } },
                    outline: [
                        [0, 0],
                        [8, 0],
                        [8, 6],
                        [0, 6]
                    ],
                    fixedTo: ["A"]
                })
            };
            team({});
            expect(found(sheet)).toEqual(["plate-size A"]);
            // Pockets are only asked about once a plate is the right size
            team({}, { off: { "plate-size": "It covers the electronics" } });
            expect(found(sheet)).toContain("plate-pockets A");
            team({}, { off: { shpo: "Typo", accept: "Noise" } });
            load(thread);
            expect(broken().map(({ inFile }) => inFile)).toEqual([
                expect.stringMatching(/lists shpo/),
                expect.stringMatching(/lists accept/)
            ]);
            team({}, { off: { shop: "" } });
            expect(() => load(thread)).toThrow(/Say why it's off/);
        });

        it("say where they're wrong, and don't stop the others", () => {
            team({
                misspelled: script("robot.parts[0].massgrams"),
                unready: "export default {",
                whyless: script("", `guide: "tubes"`),
                newer: "export default { api: 2, check() {} }",
                later: `export default { api: 1, why: "x", async check() {} }`,
                hungry: script(
                    "const all = []; for (;;) all.push(new Array(1e5).fill(1));"
                ),
                deep: script("const dig = () => dig() + 1; dig();"),
                works: script(`robot.report({ parts: [], message: "Hello" });`)
            });
            expect(found(axle)).toContain("team/works");
            const inFile = broken().map((each) => each.inFile!);
            expect(inFile.sort()).toEqual([
                expect.stringMatching(
                    /^checks\/deep.js line 2: .*stack overflow/
                ),
                expect.stringMatching(/^checks\/hungry.js.*out of memory/),
                expect.stringMatching(/^checks\/later.js.*can't be async/),
                expect.stringMatching(
                    /^checks\/misspelled.js line 2: .*part has no massgrams. It has id, name/
                ),
                expect.stringMatching(/^checks\/newer.js: .*newer version/),
                expect.stringMatching(
                    /^checks\/unready.js line 1: SyntaxError/
                ),
                expect.stringMatching(/^checks\/whyless.js: why has to say/)
            ]);
        });

        it("are stopped if they never end", () => {
            team({ endless: script("for (;;) {}") });
            load(axle);
            let now = 0;
            vi.spyOn(performance, "now").mockImplementation(
                () => (now += 1000)
            );
            expect(broken()[0].inFile).toMatch(/took too long/);
        });

        it("reach nothing of the computer they run on", () => {
            const names = [
                "process",
                "require",
                "fetch",
                "Buffer",
                "WebAssembly"
            ];
            const body = `const all = [].constructor.constructor("return globalThis")();
                const seen = ${JSON.stringify(names)}.filter((each) => each in all);
                robot.report({ parts: [], message: "saw " + seen.length });`;
            expect(said(body)).toBe("saw 0");
            team({ reads: `import "node:fs";\n${script("")}` });
            load(axle);
            expect(broken()).toHaveLength(1);
        });

        it("are told what to use in place of what's going away", () => {
            const retired = {
                "part.sizeMm": "Use part.boxMm",
                "old-shop": "It's shop now"
            };
            const later = new Loader({
                ...library,
                checks: { ...library.checks, retired }
            });
            team(
                {
                    copied: script("", `why: "x", replaces: "old-shop"`),
                    old: script(
                        `robot.report({ parts: [], message: "Size " + robot.parts[0].sizeMm.length });`
                    )
                },
                { off: { "old-shop": "Gone" } }
            );
            load(axle);
            const all = check(later.load(join(folder, "test.assembly.json")));
            expect(all.guidance.map(({ message }) => message)).toContain(
                "Size 3"
            );
            expect(broken(later).map(({ inFile }) => inFile)).toEqual(
                expect.arrayContaining([
                    "off in frcdesign.json lists old-shop. It's shop now",
                    "checks/copied.js: replaces names old-shop, which isn't a check of ours. It's shop now",
                    "checks/old.js uses part.sizeMm: Use part.boxMm"
                ])
            );
        });

        it("can read what their reference says, and nothing it leaves out", () => {
            const reference = readFileSync(
                join(
                    ROOT,
                    "skill/plugin/frcdesign/skills/frc-parts/references/checks.md"
                ),
                "utf-8"
            );
            const fields = said(
                `const keys = [robot, robot.parts[0], robot.parts[0].at, robot.shafts[0].bearings[0], robot.parts.find((each) => each.holes.length).holes[0], robot.centerOfMass()].flatMap(Object.keys);
                robot.report({ parts: [], message: keys.join() });`
            )!.split(",");
            expect(fields).toContain("canSlide");
            expect(
                fields.filter((each) => !reference.includes(`\`${each}`))
            ).toEqual([]);
        });
    });

    describe("a shaft", () => {
        const wall = (at: number) => ({
            ...plate({
                holes: { b: { at: [2, 1], diameter: 1.125 } },
                at: [0, 0, at]
            }),
            fixedTo: ["Left"]
        });
        const end = (on: string) => ({
            ...screw("IN_0_5", on, "QUARTER_20"),
            on
        });
        const shaft = (more: object, changes: object = {}) => ({
            Left: wall(0),
            Right: { ...wall(4), fixedTo: ["Left"] },
            Bearings: {
                partNumber: "WCP-0783",
                on: ["Left.b.back", "Right.b"]
            },
            Shaft: {
                shape: "shaft",
                profile: "hex",
                across: 0.5,
                // Between the flanges' outsides
                length: 4.376,
                bore: 0.201,
                material: "steel",
                on: "Bearings#1.top",
                flip: true,
                ...changes
            },
            ...more
        });
        const ends = {
            Washers: {
                part: "fasteners/washer",
                choices: {
                    vendor: "GENERIC",
                    size: "QUARTER_20",
                    type: "OD_5_8_X_0_065",
                    finish: "BLACK"
                },
                on: ["Shaft.start", "Shaft.end"]
            },
            Screws: end("Washers.top")
        };
        const stuck = (parts: object) =>
            check(load(parts))
                .findings.filter(({ check }) => check === "shaft-slide")
                .map(({ inFile }) => /slides ([\w ]+)/.exec(inFile!)![1]);

        it("has to be stopped at both ends", () => {
            expect(stuck(shaft({}))).toEqual(["either way"]);
            expect(stuck(shaft(ends))).toEqual([]);
            const one = {
                Washers: { ...ends.Washers, on: "Shaft.end" },
                Screws: end("Washers.top")
            };
            // The screw at its end only stops it going toward its start
            expect(stuck(shaft(one))).toEqual(["toward its end"]);
        });

        it("holds its bearings in with the screws in its ends", () => {
            const loose = (parts: object) =>
                allOf(load(parts))
                    .filter((each) => each.check === "bearing-retention")
                    .flatMap(({ parts }) => parts);
            expect(loose(shaft({}))).toHaveLength(2);
            expect(loose(shaft(ends))).toEqual([]);
        });

        it("counts as one from CAD, and with a screw made for its end", () => {
            const { Shaft } = shaft({}) as { Shaft: object };
            saveStep("Axle.step", Shaft);
            const [role] = [
                roleOf(
                    ["Axle"],
                    load({ A: { step: "Axle.step" } }).parts[0].model.geometry
                )
            ];
            expect(role?.acts).toEqual({
                as: "shaft",
                axis: "axis",
                profile: "hex"
            });
            const drawn = (more: object) =>
                shaft(more, {
                    ...Object.fromEntries(
                        Object.keys(Shaft).map((key) => [key, undefined])
                    ),
                    step: "Axle.step",
                    on: "Bearings#1.top",
                    flip: true,
                    ...roleFields(role!, "in")
                });
            expect(stuck(drawn({}))).toEqual(["either way"]);
            const screws = {
                Screws: {
                    part: "hardware/shaftEndScrew",
                    choices: { vendor: "REV", type: "V1" },
                    on: ["Shaft.start", "Shaft.end"]
                }
            };
            expect(stuck(shaft(screws))).toEqual([]);
            // Its heads a little in the bearings
            expect(stuck(shaft(screws, { length: 4.35 }))).toEqual([]);
        });

        it("counts as one with a collar on it", () => {
            const collars = [0.4, 3.82].map((at) => ({
                part: "shaftHardware/collar",
                on: "Shaft",
                at: [0, 0, at]
            }));
            const [A, B] = collars;
            const inward = {
                ...shaft({ A, B }, { on: "Bearings#1.bottom", length: 4.25 }),
                Bearings: {
                    partNumber: "WCP-0783",
                    on: ["Left.b", "Right.b.back"]
                }
            };
            expect(stuck(inward)).toEqual([]);
        });

        it("can be stopped by what's fixed to it, or spacers", () => {
            const collar = (at: number) => ({
                shape: "cylinder",
                diameter: 1,
                length: 0.4,
                massLb: 0.1,
                buy: { name: "Collar", vendor: "Any" },
                on: "Shaft",
                at: [0, 0, at],
                fixedTo: ["Shaft"]
            });
            const outward = shaft({ A: collar(0.4), B: collar(3.57) });
            expect(stuck(outward)).toEqual(["either way"]);
            const [{ fix }] = check(load(outward)).findings;
            expect(fix).toMatch(/^Turn Bearings <1> and Bearings <2> around/);

            const inward = (at: number) => ({
                ...shaft(
                    { A: collar(0.35), B: collar(at) },
                    { on: "Bearings#1.bottom", length: 4.25 }
                ),
                Bearings: {
                    partNumber: "WCP-0783",
                    on: ["Left.b", "Right.b.back"]
                }
            });
            expect(stuck(inward(3.5))).toEqual([]);
            expect(stuck(inward(2))).toEqual(["toward its end"]);
        });

        it("shouldn't go too far between bearings for how thin it is", () => {
            const spans = (places: number[]) => {
                const at = places.map((z) => [0, 0, z]);
                const parts = {
                    Axle: {
                        shape: "shaft",
                        stock: "WCP-0914",
                        length: 24,
                        connectors: { seats: { at } }
                    },
                    Bearings: { partNumber: "WCP-0783", on: "Axle.seats" }
                };
                return check(load(parts))
                    .guidance.filter((each) => each.check === "long-shaft")
                    .map(({ message }) => message);
            };
            expect(spans([1, 23])).toEqual([
                "Axle is thin for the 22 in between its bearings."
            ]);
            expect(spans([1, 12, 23])).toEqual([]);
        });

        it("can be stopped by screws that hold its bearings in", () => {
            const beside = {
                holes: {
                    b: { at: [2, 1], diameter: 1.125 },
                    c: {
                        at: [
                            [1.28, 1],
                            [2.72, 1]
                        ],
                        diameter: 0.201
                    }
                }
            };
            const collar = (at: number) => ({
                shape: "cylinder",
                diameter: 0.75,
                length: 0.2,
                massLb: 0.1,
                buy: { name: "Collar", vendor: "Any" },
                on: "Shaft",
                at: [0, 0, at],
                fixedTo: ["Shaft"]
            });
            // Its collars push the bearings out, where only the screws are in the way
            const parts = shaft({ A: collar(0.313), B: collar(3.863) });
            const held = {
                ...parts,
                Left: { ...parts.Left, ...beside },
                Right: { ...parts.Right, ...beside },
                Screws: {
                    ...screw("IN_0_625", "Left.c.back"),
                    on: ["Left.c.back", "Right.c"],
                    at: [0, 0, 0.0625]
                },
                Nuts: nut(["Left.c", "Right.c.back"])
            };
            expect(stuck(parts)).toEqual(["either way"]);
            expect(stuck(held)).toEqual([]);
        });

        it("with grooves is lathe work", () => {
            const grooves = [{ at: 0.5, width: 0.05, diameter: 0.4 }];
            expect(fits(shaft(ends, { grooves }))).toEqual(["shop Shaft"]);
        });
    });
});

describe("getting a tool to a fastener", () => {
    const block = (at: number[], size = [4, 2, 1]) => ({
        shape: "box",
        size,
        massLb: 1,
        at,
        fixedTo: ["Bottom"]
    });

    it("has to come before what covers it", () => {
        const over = { ...JOINT, Lid: block([2, 1, 0.8]) };
        // The lid can go on last
        expect(check(load(over)).findings).toMatchObject([
            {
                check: "tool-access",
                severity: "warning",
                parts: ["Screws", "Lid"],
                message:
                    "No tool can reach Screws <1> once Lid is on. The same goes for 1 more."
            }
        ]);
        expect(found({ ...JOINT, Lid: block([2, 1, 6]) })).toEqual([]);
    });

    it("asks about one only a key's short end reaches", () => {
        const under = (above: number) =>
            check(load({ ...JOINT, Lid: block([2, 1, above]) }));
        const { findings, guidance } = under(2);
        expect(findings).toEqual([]);
        expect(guidance).toMatchObject([
            {
                check: "tool-access",
                parts: ["Screws", "Lid"],
                message:
                    "Only the short end of a hex key reaches Screws <1>. The same goes for 1 more."
            }
        ]);
        expect(under(6).guidance).toEqual([]);
    });

    it("isn't in the way of bumpers, which come off", () => {
        const blocked = (kind: string) => {
            const lid = { ...block([2, 1, 0.8]), fixedTo: ["Lid"] };
            save(
                "Lid.assembly.json",
                JSON.stringify({
                    format: 1,
                    name: "Lid",
                    kind,
                    units: "in",
                    parts: { Lid: lid }
                })
            );
            const Lid = { assembly: "Lid.assembly.json", fixedTo: ["Bottom"] };
            return found({ ...JOINT, Lid }).filter((each) =>
                each.startsWith("tool-access")
            ).length;
        };
        expect([blocked("mechanism"), blocked("bumpers")]).toEqual([1, 0]);
    });

    it("bends a wire out of the way", () => {
        const end = (x: number, out: number) => ({
            ...block([x, HOLES[0][1], 1], [1, 1, 1]),
            connectors: { w: { at: [0, 0, 0.5], zAxis: [out, 0, 0] } }
        });
        const Wire = { wire: "power", gauge: 4, from: "A.w", to: "B.w" };
        const over = load(
            { ...JOINT, A: end(-3, 1), B: end(7, -1) },
            { cables: { Wire } }
        );
        expect(over.parts.some(isCable)).toBe(true);
        expect(
            allOf(over).filter((each) => each.check === "tool-access")
        ).toEqual([]);
    });

    it("asks about one covered only by another assembly", () => {
        const file = { format: 1, name: "In", units: "in", parts: JOINT };
        save("Inner.assembly.json", JSON.stringify(file));
        const lid = { ...block([2, 1, 0.8]), fixedTo: ["Inner"] };
        const parts = { Inner: { assembly: "Inner.assembly.json" }, Lid: lid };
        expect(check(load(parts)).guidance).toMatchObject([
            { severity: "consideration", parts: ["Inner/Screws", "Lid"] }
        ]);
        // Out of the way in some pose is enough
        const slide = { ...lid, moves: { type: "slide", axis: "z" } };
        const poses = { Up: { Lid: 6 } };
        expect(found({ ...parts, Lid: slide }, { poses })).toEqual([]);
    });

    it("can't go through an assembly that's already together", () => {
        const parts = {
            Base: plate({ fixedTo: ["Base"] }),
            Lid: { ...block([2, 1, 0.75]), fixedTo: ["Base"] }
        };
        const file = { format: 1, name: "In", units: "in", parts };
        save("Inner.assembly.json", JSON.stringify(file));
        const joint = {
            Bottom: plate(),
            Inner: {
                assembly: "Inner.assembly.json",
                on: "Bottom",
                at: [0, 0, 0.25]
            },
            Screws: screw("IN_0_75", "Inner/Base.m"),
            Nuts: nut("Bottom.m.back")
        };
        expect(check(load(joint)).findings).toMatchObject([
            { severity: "error", parts: ["Screws", "Inner/Lid"] }
        ]);
    });
});

describe("driving an arm", () => {
    const box = { shape: "box", size: [1, 1, 1], massLb: 1 };
    const arm = (length: number, changes: object = {}) => ({
        Base: { ...box, at: [0, 0, -5] },
        Arm: {
            ...box,
            size: [1, length, 1],
            massLb: 10,
            at: [0, length / 2 + 1, 0],
            fixedTo: ["Pivot"],
            on: "Pivot"
        },
        Pivot: {
            ...box,
            size: [0.5, 0.5, 0.5],
            massLb: 0.1,
            fixedTo: ["Base"],
            moves: { type: "turn", axis: "x" }
        },
        ...changes
    });
    const encoder = (turns: number) => ({
        ...box,
        size: [0.2, 0.2, 0.2],
        at: [0, -3, 0],
        fixedTo: ["Base"],
        category: "print",
        measures: { part: "Pivot", turns }
    });
    const poses = { Up: { Pivot: 100 } };

    it("asks about how a big one is driven and measured", () => {
        const { findings, guidance } = check(load(arm(18), { poses }));
        expect(findings).toEqual([]);
        expect(guidance).toMatchObject([
            { check: "arm-encoder", guide: "arm-drives" },
            { check: "arm-drive", guide: "arm-drives" }
        ]);
        // 10 lb, 10 in out
        expect(guidance[0].fix).toMatch(/takes up to 100 in lb/);
        expect(found(arm(3), { poses })).toEqual([]);
        // One that turns flat lifts nothing
        const flat = arm(18, {
            Pivot: { ...arm(18).Pivot, moves: { type: "turn", axis: "z" } }
        });
        expect(found(flat, { poses })).toEqual([]);
        // The same arm, turning as an assembly
        const { Base, Pivot, ...inner } = arm(18);
        save(
            "arm.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Arm",
                units: "in",
                parts: {
                    Pivot: { ...Pivot, fixedTo: [], moves: undefined },
                    ...inner
                }
            })
        );
        const whole = {
            Base,
            Swing: {
                assembly: "arm.assembly.json",
                fixedTo: ["Base"],
                moves: { type: "turn", axis: "x" }
            }
        };
        expect(found(whole, { poses: { Up: { Swing: 100 } } })).toEqual([
            "arm-encoder Swing",
            "arm-drive Swing"
        ]);
    });

    it("needs its encoder to turn less than once", () => {
        const encoders = (turns: number) =>
            found(arm(18, { Encoder: encoder(turns) }), { poses }).filter(
                (each) => each.startsWith("arm-encoder")
            );
        expect(encoders(1)).toEqual([]);
        expect(encoders(3.5)).toEqual([]);
        expect(encoders(4)).toEqual(["arm-encoder Encoder Pivot"]);
    });

    it("asks about a thin shaft between its sides", () => {
        const sprocket = (bore: string, at: number) => ({
            part: "sprockets/sprocket",
            choices: {
                vendor: "WCP",
                chain: "ANSI_25",
                bore,
                teeth: "T24_ALUMINUM"
            },
            at: [0, 0, at],
            fixedTo: ["Shaft"]
        });
        const across = (shaft: object, bore: string, apart: number) =>
            found(
                {
                    Shaft: { shape: "shaft", length: 20, ...shaft },
                    Left: sprocket(bore, 1),
                    Right: sprocket(bore, 1 + apart),
                    Lifted: { ...sprocket(bore, 1), at: [0, 6, 1] }
                },
                {
                    runs: {
                        Lift: { type: "chain", around: ["Left", "Lifted"] }
                    }
                }
            ).filter((each) => each.startsWith("thin-jackshaft"));
        const thin = { profile: "hex", across: 0.5, material: "steel" };
        expect(across(thin, "HEX_1_2", 18)).toEqual([
            "thin-jackshaft Shaft Left Right"
        ]);
        expect(across(thin, "HEX_1_2", 2)).toEqual([]);
        expect(across({ stock: "WCP-2063" }, "HXL", 18)).toEqual([]);
        // With a chain on each side, nothing says that either turns the other
        const idle = found(
            {
                Shaft: { shape: "shaft", length: 20, ...thin },
                Left: sprocket("HEX_1_2", 1),
                Right: sprocket("HEX_1_2", 19),
                Low: { ...sprocket("HEX_1_2", 1), at: [0, 6, 1] },
                Far: { ...sprocket("HEX_1_2", 19), at: [0, 6, 19] }
            },
            {
                runs: {
                    One: { type: "chain", around: ["Left", "Low"] },
                    Two: { type: "chain", around: ["Right", "Far"] }
                }
            }
        );
        expect(idle.filter((each) => each.includes("jackshaft"))).toEqual([]);
    });

    it("can be turned by a large tube shaft that's clamped to it", () => {
        const sprocket = {
            part: "sprockets/sprocket",
            choices: {
                vendor: "WCP",
                chain: "ANSI_25",
                bore: "HXL",
                teeth: "T36_ALUMINUM"
            }
        };
        const clamp = [60, 90, 120, 240, 270, 300].map((degrees) => {
            const angle = (degrees * Math.PI) / 180;
            return [Math.cos(angle), Math.sin(angle)];
        });
        const lift = (more: object) => ({
            Base: { ...box, at: [0, 0, -9] },
            Shaft: {
                shape: "shaft",
                stock: "WCP-2022",
                length: 8,
                fixedTo: ["Base"],
                moves: { type: "turn", axis: "z" }
            },
            Big: {
                ...sprocket,
                on: "Shaft",
                at: [0, 0, 4],
                fixedTo: ["Shaft"]
            },
            Collar: {
                partNumber: "WCP-2208",
                on: "Shaft",
                at: [0, 0, 1],
                fixedTo: ["Shaft"]
            },
            Plate: {
                ...plate({
                    on: "Shaft",
                    at: [0, 0, 1.25],
                    corner: undefined,
                    outline: { wall: 0.4 },
                    holes: {
                        shaft: { at: [0, 0], diameter: 1.35 },
                        clamp: { at: clamp, diameter: 0.201 }
                    }
                })
            },
            Small: {
                ...sprocket,
                at: [0, 6, 4],
                fixedTo: ["Base"]
            },
            ...more
        });
        const drives = (more: object) =>
            found(lift(more), {
                poses: { Up: { Shaft: 100 } },
                runs: {
                    Lift: {
                        type: "chain",
                        around: ["Small", "Big"],
                        tensioner: "Base"
                    }
                }
            }).filter((each) => each.startsWith("arm-drive"));
        expect(drives({ Screws: screw("IN_0_625", "Plate.clamp") })).toEqual(
            []
        );
        // Nothing turns its plate with the shaft
        expect(drives({})).toEqual(["arm-drive Shaft Big"]);
    });

    it("needs its chain tensioned", () => {
        const sprocket = {
            part: "sprockets/sprocket",
            choices: {
                vendor: "WCP",
                chain: "ANSI_25",
                bore: "HEX_1_2",
                teeth: "T22_ALUMINUM"
            }
        };
        const parts = arm(18, {
            Encoder: encoder(1),
            Big: {
                ...sprocket,
                on: "Pivot",
                at: [2, 0, 0],
                zAxis: [1, 0, 0],
                fixedTo: ["Pivot"]
            },
            Small: {
                ...sprocket,
                at: [2, 5, 0],
                zAxis: [1, 0, 0],
                fixedTo: ["Base"]
            }
        });
        const runs = (more: object = {}) => ({
            poses,
            runs: { Lift: { type: "chain", around: ["Small", "Big"], ...more } }
        });
        const checks = (rest: object, more: object = {}) =>
            allOf(load({ ...parts, ...more }, rest))
                .map((each) => each.check)
                .filter((each) => !/overlap|loose-part/.test(each));
        expect(checks({ poses })).toEqual([
            "chain-run",
            "chain-run",
            "arm-drive"
        ]);
        const tensioned = runs({ tensioner: "Base" });
        // Its sprocket isn't screwed to it
        expect(checks(runs()).sort()).toEqual(["arm-drive", "chain-run"]);
        expect(checks(tensioned)).toEqual(["arm-drive"]);
        // 5 in apart they take 62 links, and at 5.1 they'd need part of one more
        const severityAt = (away: number) =>
            allOf(
                load(
                    {
                        ...parts,
                        Small: {
                            ...sprocket,
                            at: [2, away, 0],
                            zAxis: [1, 0, 0],
                            fixedTo: ["Base"]
                        }
                    },
                    runs()
                )
            ).find(({ check }) => check === "chain-run")?.severity;
        expect(severityAt(5)).toBe("consideration");
        expect(severityAt(5.1)).toBe("warning");
        expect(() => load(parts, runs({ tensioner: "Idler" }))).toThrow(
            /The run Lift names Idler, which isn't a part/
        );
    });
});

describe("symmetry", () => {
    const CORNERS = [
        [-2, 1],
        [2, 1],
        [-2, 4],
        [2, 4]
    ];
    const holed = (holes: object, outline: object = { wall: 0.25 }) => ({
        shape: "plate",
        material: "aluminum",
        thickness: 0.25,
        outline,
        holes
    });
    const bolts = (at: number[][]) => ({ bolts: { at, diameter: 0.201 } });
    const uneven = (parts: object) =>
        allOf(load(parts)).filter(({ check }) => check.startsWith("uneven-"));

    it("finds a hole that's a little off from the other side's", () => {
        const [a, b, c, d] = CORNERS;
        const sides = (at: number[][]) =>
            uneven({ Plate: holed(bolts(at)) }).filter(
                ({ check }) => check === "uneven-sides"
            );
        const middle = [
            [-1, 2],
            [1, 2]
        ];
        expect(sides([a, b, c, d, ...middle])).toEqual([]);
        expect(sides([a, b, c, d, [-1, 2], [1.1, 2]])).toMatchObject([
            {
                severity: "consideration",
                parts: ["Plate"],
                message:
                    "Plate is nearly the same on both sides, but some of its holes are 0.1 in off."
            }
        ]);
        // Far off, it's there for something else
        expect(sides([a, b, c, d, [-1, 2], [0.4, 3]])).toEqual([]);
    });

    it("finds an edge that goes another way on each side", () => {
        const links = (...some: string[][]) =>
            uneven({
                Plate: holed(bolts(CORNERS), { wall: 0.25, links: some })
            });
        const [across, left, right] = [
            ["bolts#1", "bolts#2"],
            ["bolts#1", "bolts#3"],
            ["bolts#2", "bolts#4"]
        ];
        expect(links(across, left, right)).toEqual([]);
        expect(links(across, left, ["bolts#1", "bolts#4"])).toMatchObject([
            { check: "uneven-sides", parts: ["Plate"] }
        ]);
    });

    it("compares a left plate with the right one, whichever way each is drawn", () => {
        const pair = (at: number[][], more: object = {}) =>
            uneven({
                "Left Plate": holed(bolts([...CORNERS, [0.5, 2]])),
                "Right Plate": {
                    ...holed(bolts(at)),
                    at: [0, 0, 8],
                    ...more
                }
            }).filter(({ check }) => check === "uneven-pair");
        expect(pair([...CORNERS, [0.5, 2]])).toEqual([]);
        expect(pair([...CORNERS, [-0.5, 2]])).toEqual([]);
        expect(pair([...CORNERS, [0.5, 2.1]])).toMatchObject([
            { parts: ["Left Plate", "Right Plate"] }
        ]);
        expect(
            pair([...CORNERS, [-0.5, 2]], { thickness: 0.125 })
        ).toMatchObject([
            { message: expect.stringContaining("thick") as string }
        ]);
    });

    it("finds a left or right part that's not quite where the others have the middle", () => {
        const block = (x: number, z: number) => ({
            shape: "box",
            size: [1, 1, 1],
            at: [x, 0, z]
        });
        const parts = (last: number) => ({
            "Left Foot": block(-6, 0),
            "Right Foot": block(6, 0),
            "Left Knee": block(-5, 2),
            "Right Knee": block(5, 2),
            "Left Hip": block(-4, 4),
            "Right Hip": block(4, 4),
            "Left Hand": block(-7, 6),
            "Right Hand": block(last, 6)
        });
        expect(uneven(parts(7))).toEqual([]);
        expect(uneven(parts(7.1))).toMatchObject([
            { check: "uneven-pair", parts: ["Left Hand", "Right Hand"] }
        ]);
        expect(uneven(parts(9))).toEqual([]);
    });

    it("finds a shaft that reaches further on one side for nothing", () => {
        const disk = (diameter: number, z: number, length = 0.5) => ({
            shape: "cylinder",
            diameter,
            length,
            at: [0, 0, z]
        });
        const parts = (length: number, more: object = {}) => ({
            Shaft: { shape: "shaft", stock: "WCP-0914", length, at: [0, 0, 0] },
            "Left Gear": disk(3, 2),
            "Right Gear": disk(3, 7.5),
            "Left Block": disk(1.5, -0.75, 1.5),
            "Right Block": disk(1.5, 9.25, 1.5),
            ...more
        });
        expect(uneven(parts(10))).toEqual([]);
        expect(uneven(parts(10.5))).toMatchObject([
            {
                check: "uneven-shaft",
                parts: ["Shaft"],
                message: expect.stringContaining("0.5 in further") as string
            }
        ]);
        // What's only on that side needs it
        const pulley = { Pulley: disk(2, 10.1) };
        expect(uneven(parts(10.5, pulley))).toEqual([]);
        // Bare past the block, it may be to turn by hand
        const short = {
            "Left Block": disk(1.5, 0.25),
            "Right Block": disk(1.5, 9.25)
        };
        expect(uneven(parts(10.5, short))).toEqual([]);
    });
});

describe("sizing a hole", () => {
    const holes = (size: string, units: "in" | "mm" = "in") =>
        holeFits(loader.operations, size, units).fits.map(({ hole }) => hole);

    it("gives the features' own fits for a shaft", () => {
        expect(holes("1/2")).toEqual(["0.531 in", "0.516 in", "0.5 in"]);
        expect(holes("1 1/8")).toEqual(["1.156 in", "1.141 in", "1.125 in"]);
        expect(holes("12.7mm")).toEqual(holes("0.5"));
    });

    it("gives a screw's clearance holes, by its size or its thread", () => {
        expect(holes("#10-32")).toEqual(["0.201 in", "0.196 in", "0.19 in"]);
        expect(holes("10-32")).toEqual(holes("#10"));
        expect(holes("1/4-20")).toEqual(["0.266 in", "0.257 in", "0.25 in"]);
        expect(holes("M5x0.8", "mm")).toEqual(["5.5 mm", "5.3 mm", "5 mm"]);
    });

    it("refuses what isn't a size", () => {
        expect(() => holes("half")).toThrow("isn't a size");
        expect(() => holes("0")).toThrow("isn't a size");
        expect(() => holes("1/0")).toThrow("isn't a size");
        expect(() => holes("#99")).toThrow("no clearance hole");
    });
});

describe("laying out gears, belts and chains", () => {
    const laidOut = (kind: string, pair?: string, given: object = {}) =>
        gearing(library, loader.operations, kind, pair, {
            units: "in",
            ...given
        }) as unknown as {
            ratio: number;
            apart?: string;
            orSpacedAs?: object;
            stages: { each: number }[];
            pairs: { teeth: string; apart?: string }[];
            spacings: { [name: string]: unknown; spacing: string }[];
        };

    it("spaces gears as they're sold", () => {
        expect(laidOut("gears", "12:54")).toMatchObject({
            ratio: 4.5,
            apart: "1.65 in",
            orSpacedAs: { "14t": "1.7 in" }
        });
        const { pairs, stages } = laidOut("gears", undefined, { ratio: "4.5" });
        expect(pairs).toContainEqual(
            expect.objectContaining({ teeth: "12:54", apart: "1.65 in" })
        );
        expect(stages[1].each).toBe(2.121);
    });

    it("spaces a belt for lengths that are sold", () => {
        // Two the same size are half of what's left of the belt apart
        const { spacings } = laidOut("belt", "18:18", { apart: "4.6" });
        expect(spacings).toContainEqual(
            expect.objectContaining({
                beltTeeth: 65,
                spacing: "4.626 in",
                onSmall: "9 teeth"
            })
        );
        const [least] = laidOut("belt", "12:36", { apart: "1.9" }).spacings;
        expect(least).toMatchObject({ onSmall: "4 teeth", mightSkip: true });
    });

    it("spaces a chain for an even number of links", () => {
        const { spacings } = laidOut("chain", "16:16", { apart: "5" });
        expect(spacings.map(({ links }) => links)).toEqual([
            52, 54, 56, 58, 60
        ]);
        // 40 links left over the two sprockets, half on each side
        expect(spacings[2].spacing).toBe("5 in");
    });

    it("puts a belt where the check wants it", () => {
        const [{ beltTeeth, spacing }] = laidOut("belt", "24:36").spacings;
        const pulley = (teeth: number, x: number) => ({
            shape: "pulley",
            belt: "5mm HTD",
            beltWidth: 0.354,
            teeth,
            material: "PLA",
            at: [x, 0, 0]
        });
        const assembly = load(
            { A: pulley(24, 0), B: pulley(36, parseFloat(spacing)) },
            { runs: { Belt: { type: "belt", around: ["A", "B"] } } }
        );
        const checks = allOf(assembly).map((each) => each.check);
        expect(checks).not.toContain("run-fit");
        expect(checks).not.toContain("run-wrap");
        expect(gearingIn(assembly, loader.operations).pairs).toMatchObject([
            { teeth: { A: 24, B: 36 }, fitsTeeth: beltTeeth, ratio: 1.5 }
        ]);
    });

    it("says what it takes", () => {
        expect(() => laidOut("gears")).toThrow("Name a pair");
        expect(() => laidOut("rope")).toThrow("gears, belt or chain");
        expect(() => laidOut("belt", "12-36")).toThrow("such as 12:54");
    });
});

/** A screw that picks its own length. */
const fitting = (on: string, length: unknown = "fit") => {
    const { part, choices } = screw("IN_1", on);
    const others = Object.entries(choices).filter(
        ([input]) => input !== "length"
    );
    return { part, choices: Object.fromEntries(others), length, on };
};

describe("screws that pick their own length", () => {
    const lengthIn = (parts: object, id = "Screws#1") => {
        const { choices } = partNamed(load(parts), id).model;
        return choices?.length;
    };
    const partNamed = (assembly: Assembly, id: string) =>
        assembly.parts.find((part) => part.id === id)!;
    const tapped = (thickness: number) => ({
        ...plate({ thickness }),
        holes: { m: { ...plate().holes.m, diameter: 0.159, tap: "#10-32" } }
    });
    const Screws = fitting("Top.m");

    it("reach through a nut, and change with the plates", () => {
        expect(lengthIn({ ...JOINT, Screws })).toBe("IN_0_75");
        const Bottom = plate({ thickness: 0.5 });
        expect(lengthIn({ ...JOINT, Bottom, Screws })).toBe("IN_1");
    });

    it("go 1/2 in into threads, as deep as asked, or through a thin plate", () => {
        const { Top } = JOINT;
        const into = (thickness: number, length?: unknown) =>
            lengthIn({
                Bottom: tapped(thickness),
                Top,
                Screws: fitting("Top.m", length)
            });
        expect(into(2)).toBe("IN_0_75");
        expect(into(2, { threads: 1 })).toBe("IN_1_25");
        expect(into(0.25)).toBe("IN_0_5");
    });

    it("say why where none fits, without guessing one", () => {
        const { findings } = check(load({ Top: plate(), Screws }));
        expect(
            findings.filter(({ parts }) => parts[0] === "Screws")
        ).toMatchObject([
            {
                check: "screw-length",
                severity: "error",
                fix: "Nothing in its own assembly holds it, so it needs a length written for it."
            }
        ]);
    });

    it("take no length in their choices too", () => {
        const both = { ...JOINT.Screws, length: "fit" };
        expect(() => load({ ...JOINT, Screws: both })).toThrow(
            "without a length in its choices"
        );
    });

    it("are listed when a size changes which one to buy", () => {
        const { m } = plate().holes;
        const path = save(
            "fit.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Test",
                units: "in",
                sizes: { thick: 0.25 },
                parts: {
                    ...JOINT,
                    Bottom: { ...plate(), holes: { m }, thickness: "=thick" },
                    Screws
                }
            })
        );
        expect(setSize(loader, path, "thick=0.5").newLengths).toEqual([
            "Screws: 0.75 in -> 1 in"
        ]);
    });
});

describe("lengths that reach another part", () => {
    const to = (reference: string, plus?: number) => ({
        to: reference,
        ...(plus && { plus })
    });
    const { m } = plate().holes;
    /** Two plates this far apart, and what's between them. */
    const apart = (room: number, between: object) =>
        load({
            Left: plate(),
            Between: between,
            Right: plate({ holes: { far: m }, at: [0, 0, 0.25 + room] })
        });
    const spanOf = (assembly: Assembly) => {
        const { bounds } = assembly.parts.find(({ id }) =>
            id.startsWith("Between")
        )!.model.geometry;
        return Math.max(...bounds[1].map((v, i) => v - bounds[0][i])) / 25.4;
    };
    const rod = (length: object) => ({
        shape: "shaft",
        profile: "round",
        across: 0.5,
        material: "aluminum",
        on: "Left.m#1",
        length
    });
    const standoff = (length: object) => ({
        part: "spacers/spacer",
        on: "Left.m#1",
        length
    });

    it("are cut to the room, and more where asked", () => {
        for (const room of [2, 3.3]) {
            const fit = apart(room, rod(to("Right.far#1.back")));
            expect(spanOf(fit)).toBeCloseTo(room, 4);
            const past = apart(room, rod(to("Right.far#1", 0.5)));
            expect(spanOf(past)).toBeCloseTo(room + 0.75, 4);
        }
        const tube = {
            shape: "tube",
            stock: "WCP-1025",
            on: "Left.m#1",
            zAxis: [1, 0, 0],
            xAxis: [0, 0, 1],
            length: to("Right.far#1.back")
        };
        expect(spanOf(apart(8, tube))).toBeCloseTo(8, 4);
    });

    it("are ones that are sold, and say so where none is that long", () => {
        const spacer = (room: number) =>
            apart(room, standoff(to("Right.far#1.back")));
        const lengthIn = (assembly: Assembly) =>
            assembly.parts.find(({ id }) => id === "Between")!.model.choices!
                .length;
        const unsold = (assembly: Assembly) =>
            check(assembly).findings.filter(
                (finding) => finding.check === "sold-length"
            );
        expect(lengthIn(spacer(1))).toBe("IN_1");
        expect(unsold(spacer(1))).toEqual([]);
        const short = spacer(0.97);
        expect(lengthIn(short)).toBe("IN_0_9375");
        expect(unsold(short)).toMatchObject([
            {
                parts: ["Between"],
                fix: expect.stringContaining("1 in") as string
            }
        ]);
    });

    it("need somewhere ahead of them, the same from each of their places", () => {
        const at = (length: object, over: object = {}) =>
            apart(2, { ...rod(length), ...over });
        expect(() => at(to("Left.m#1.back"))).toThrow("behind");
        expect(() => at(to("Between.end"))).toThrow("in a circle");
        expect(() => at(to("Right.far#1.back"), { by: "end" })).toThrow(
            "behind"
        );
        expect(() =>
            at(to("Right.far#1.back"), { on: ["Left.m#1", "Left.m#1.back"] })
        ).toThrow("different length");
    });
});

describe("bolting parts together", () => {
    const { Bottom, Top } = JOINT;
    const file = (parts: object) =>
        save(
            "joints.assembly.json",
            JSON.stringify({ format: 1, name: "Test", units: "in", parts })
        );
    const at = (parts: object, holes?: string, given: JointOptions = {}) =>
        joints(loader, library, file(parts), holes, given) as unknown as {
            open?: object[];
            joints: { at: string[]; ways: object[]; why?: string }[];
            saved?: boolean;
            added: Record<string, object>;
        };

    it("lists holes in line with no screws yet, from either side", () => {
        expect(at({ Bottom, Top }).open).toEqual([
            { from: ["Bottom.m.back", "Top.m"], joins: ["Bottom", "Top"] }
        ]);
        expect(at(JOINT).open).toEqual([]);
    });

    it("puts in the screws and nuts a person would", () => {
        const {
            joints: found,
            added,
            saved
        } = at({ Bottom, Top }, "Top.m", { hold: "nut" });
        expect(found).toMatchObject([
            {
                at: ["Top.m#1", "Top.m#2"],
                ways: [{ hold: "nut", length: "0.75 in", behind: "Bottom" }]
            }
        ]);
        expect(saved).toBe(true);
        expect(added).toEqual({
            "Top M Screws": fitting("Top.m"),
            "Top M Nuts": JOINT.Nuts
        });
        const { findings } = check(
            loader.load(join(folder, "joints.assembly.json"))
        );
        expect(findings).toEqual([]);
    });

    it("threads into a plate that's tapped", () => {
        const { m } = Bottom.holes;
        const tapped = {
            ...Bottom,
            holes: { m: { ...m, diameter: 0.159, tap: "#10-32" } }
        };
        expect(at({ Bottom: tapped, Top }, "Top.m").joints[0].ways).toEqual([
            {
                hold: "threads",
                length: "0.5 in",
                into: "Bottom",
                uses: "0.25 in of 0.25 in"
            }
        ]);
    });

    it("says what's in a screw's way, and leaves the file alone", () => {
        const Wall = {
            shape: "box",
            size: [6, 6, 1],
            at: [2, 1, -1],
            category: "print"
        };
        const parts = { Bottom, Top, Wall };
        const [{ ways, why }] = at(parts, "Top.m").joints;
        expect(ways).toEqual([]);
        expect(why).toBe("Wall is in the way after 0.5 in.");
        const before = file(parts);
        const text = readFileSync(before, "utf8");
        expect(() => at(parts, "Top.m", { hold: "nut" })).toThrow(
            "can't be held by a nut"
        );
        expect(() => at(parts, "Bottom.m")).toThrow("Top is on that face");
        expect(() => at(JOINT, "Top.m", { hold: "nut" })).toThrow("already");
        file(parts);
        expect(readFileSync(before, "utf8")).toBe(text);
    });
});

describe("putting plugs in tubes", () => {
    const Rail = { shape: "tube", stock: "WCP-1025", length: 10 };
    const End = {
        shape: "plate",
        material: "aluminum",
        thickness: 0.25,
        corner: 0.25,
        outline: [
            [-1.5, -1.5],
            [1.5, -1.5],
            [1.5, 1.5],
            [-1.5, 1.5]
        ],
        at: [10, 0, 0],
        zAxis: [1, 0, 0],
        xAxis: [0, 1, 0]
    };
    const path = () => join(folder, "plugs.assembly.json");
    const at = (parts: object, tube?: string, given: PlugOptions = {}) => {
        save(
            "plugs.assembly.json",
            JSON.stringify({ format: 1, name: "Test", units: "in", parts })
        );
        return plugs(loader, library, path(), tube, given) as unknown as Record<
            string,
            unknown
        >;
    };
    const written = () =>
        (
            JSON.parse(readFileSync(path(), "utf8")) as {
                parts: Record<string, Record<string, unknown>>;
            }
        ).parts;
    const about = () =>
        allOf(loader.load(path())).filter(({ check }) =>
            ["tube-plug", "loose-plug", "screw-alone", "overlap"].includes(
                check
            )
        );

    it("lists ends with no plug, and the plugs that fit", () => {
        expect(at({ Rail, End }).open).toEqual([
            { tube: "Rail", end: "end", against: ["End"], long: "10 in" }
        ]);
        const { plugs: fitting } = at({ Rail, End }, "Rail");
        expect(fitting).toMatchObject([
            { vendor: "WCP", partNumber: "WCP-2067", endHoles: 7 },
            { vendor: "REV", partNumber: "REV-21-3613", endHoles: 3 },
            { vendor: "THRIFTYBOT", partNumber: "TTB-0260" },
            { vendor: "SWYFT", partNumber: "SR-TUBEBLOCK-11" },
            { vendor: "LAI", partNumber: "240105" }
        ]);
    });

    it("puts one in, drills the plate, and screws both to it", () => {
        const made = at({ Rail, End }, "Rail", { vendor: "WCP" });
        expect(made).toMatchObject({
            saved: true,
            added: [
                "Rail End Plug",
                "Rail End Plug End Screws",
                "Rail End Plug Side Screws"
            ]
        });
        expect(made.notScrewed).toBeUndefined();
        expect(written().End.holes).toEqual({
            railPlug: {
                at: [
                    [0, -0.5],
                    [0, 0.5]
                ],
                diameter: 0.201
            }
        });
        // In the tube's own holes, short of the screws in the plug's end
        expect(written()["Rail End Plug Side Screws"]).toMatchObject({
            on: [
                expect.stringMatching(/^Rail\.(left|right)1#\d+$/),
                expect.stringMatching(/^Rail\.(left|right)3#\d+$/)
            ],
            choices: { length: "IN_0_375" }
        });
        expect(written().Rail).toEqual(Rail);
        expect(about()).toEqual([]);
        expect(at(written(), undefined).open).toEqual([]);
        expect(() => at(written(), "Rail", { vendor: "WCP" })).toThrow(
            "filled there already, by Rail End Plug"
        );
    });

    it("drills a tube with no holes, and says what it can't screw to", () => {
        const Tube = {
            shape: "tube",
            material: "aluminum",
            size: [1, 1],
            wall: 0.0625,
            length: 10
        };
        const Block = {
            shape: "box",
            size: [1, 1, 1],
            at: [10.5, 0, -0.5],
            category: "print"
        };
        const made = at({ Tube, Block }, "Tube", { vendor: "wcp" });
        expect(made).toMatchObject({
            saved: true,
            notScrewed: [{ end: "end", to: "Block" }]
        });
        expect(written().Tube.holes).toMatchObject({
            plugEnd: { at: [[9.5, 0]], diameter: 0.201, through: false }
        });
        const text = readFileSync(path(), "utf8");
        expect(() => at({ Tube }, "Tube", { vendor: "REX" })).toThrow(
            "These do: WCP, REV, THRIFTYBOT, SWYFT, SDS, LAI"
        );
        expect(text).toContain("WALL_1_16");
    });

    it("leaves alone a tube whose holes would run into the plug's", () => {
        const Cut = { ...Rail, firstHole: 0.4 };
        const { notScrewed } = at({ Rail: Cut, End }, "Rail", {
            vendor: "WCP"
        });
        expect(notScrewed).toMatchObject([
            { to: "Rail", why: expect.stringContaining("Cut it so") as string }
        ]);
    });
});

describe("parts that are easy to mix up", () => {
    /** A printed block to keep a tube from being crushed, with two holes through it. */
    const block = (holes: number[][], more: object = {}) => ({
        shape: "plate",
        material: "PLA",
        category: "print",
        thickness: 0.9,
        outline: [
            [0, 0],
            [2, 0],
            [2, 1],
            [0, 1]
        ],
        holes: { bolts: { at: holes, diameter: 0.201 } },
        ...more
    });
    const EVEN = [
        [0.5, 0.5],
        [1.5, 0.5]
    ];
    const told = (parts: object, check: string) =>
        allOf(load(parts)).filter((each) => each.check === check);

    it("finds two that are nearly the same", () => {
        const pair = (more: object, holes = EVEN) =>
            told(
                {
                    One: block(EVEN),
                    Two: block(holes, { at: [0, 5, 0], ...more })
                },
                "lookalike"
            );
        expect(pair({ thickness: 0.95 })).toMatchObject([
            {
                severity: "consideration",
                parts: ["One", "Two"],
                message:
                    "One and Two are easy to mix up: they're only 0.05 in different."
            }
        ]);
        // The same part, a plainly thinner one, and one in its own color
        expect(pair({})).toEqual([]);
        expect(pair({ thickness: 0.5 })).toEqual([]);
        expect(pair({ thickness: 0.95, color: "#ff0000" })).toEqual([]);
        // Drawn from its other end, it's still the same part
        const [one, other] = [
            [0.4, 0.5],
            [1.5, 0.5]
        ];
        const turned = [
            [0.5, 0.5],
            [1.6, 0.5]
        ];
        expect(
            told(
                {
                    One: block([one, other]),
                    Two: block(turned, { at: [0, 5, 0] })
                },
                "lookalike"
            )
        ).toEqual([]);
    });

    it("finds a hole that's only right one way around", () => {
        const wrong = (holes: number[][]) =>
            told({ Block: block(holes) }, "wrong-way");
        expect(wrong(EVEN)).toEqual([]);
        const [first] = EVEN;
        // Off the middle one way, it's off the other way when it's turned over
        const [found] = [
            ...wrong([first, [1.5, 0.56]]),
            ...told({ Block: block([first, [1.5, 0.56]]) }, "uneven-sides")
        ];
        expect(found).toMatchObject({ parts: ["Block"] });
        expect(found.message).toContain("wrong way around");
        // Anyone sees which end this one is
        expect(wrong([first, [1.1, 0.5]])).toEqual([]);
    });

    it("draws a robot of parts it kept or read from files just as one it builds", () => {
        const path = save(
            "drawn.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Test",
                units: "in",
                parts: {
                    Block: block(EVEN),
                    Bolts: screw("IN_1", "Block.bolts")
                }
            })
        );
        const files = new Map<string, Uint8Array>();
        let built = 0;
        const drawn = () => {
            const cache: KeptParts = {
                get: (key) => {
                    const file = files.get(key);
                    return file && readPart(file);
                },
                set: (key, part) => {
                    built++;
                    files.set(key, writePart(part));
                }
            };
            const { parts } = new Loader(library, { cache }).load(path);
            return parts.map(({ model }) => model);
        };
        const first = drawn();
        expect(built).toBe(2);
        expect(drawn()).toEqual(first);
        expect(built).toBe(2);
    });

    it("keeps a part once, however its defaults are written", () => {
        const kept = new Map<string, KeptPart>();
        const cache: KeptParts = {
            get: (key) => kept.get(key),
            set: (key, part) => void kept.set(key, part)
        };
        const part = "tubePlugs/sleeve";
        const made = (choices?: Record<string, string>) =>
            new Loader(library, { isDrawn: false, cache }).modelOf({
                part,
                choices
            })!;
        const { choices, defaulted, geometry } = made();
        const named = made(choices);
        expect(kept.size).toBe(1);
        expect(named.geometry).toBe(geometry);
        // What each says was chosen is its own
        expect(defaulted).toEqual(Object.keys(choices!));
        expect(named.defaulted).toEqual([]);
    });

    it("keeps every number of a part in its file as it was", () => {
        const numbers = [-0, 0, 1 / 3, 1e-300, 4294967295, 4294967296, -1];
        const long = numbers.concat(numbers, numbers);
        const points = [numbers.slice(0, 3), numbers.slice(2, 5)];
        const part = {
            model: {
                massGrams: -0,
                connectors: new Map([["main", points]]),
                geometry: {
                    mesh: {
                        triangles: Float64Array.from(long.concat(long)),
                        normals: Float64Array.from(numbers)
                    },
                    bounds: [Infinity, NaN],
                    long
                }
            },
            tookMs: 0.1
        } as unknown as KeptPart;
        expect(readPart(writePart(part))).toStrictEqual(part);
    });

    it("checks a part it kept just as one it builds", () => {
        const cache = mkdtempSync(join(tmpdir(), "parts-"));
        try {
            const path = save(
                "kept.assembly.json",
                JSON.stringify({
                    format: 1,
                    name: "Test",
                    units: "in",
                    parts: {
                        Block: block(EVEN),
                        Bolts: screw("IN_1", "Block.bolts")
                    }
                })
            );
            const checked = (made: string) =>
                check(
                    new Loader(library, {
                        isDrawn: false,
                        cache: ModelCache.in(cache, made)
                    }).load(path)
                );
            const built = checked("one");
            const [folder] = readdirSync(cache);
            const files = readdirSync(join(cache, folder));
            expect(files.length).toBeGreaterThan(1);
            expect(checked("one")).toEqual(built);
            // What can't be read is built again
            files.forEach((name) =>
                writeFileSync(join(cache, folder, name), "broken")
            );
            expect(checked("one")).toEqual(built);
            // Another plugin starts over
            expect(checked("two")).toEqual(built);
            expect(readdirSync(cache)).not.toContain(folder);
        } finally {
            rmSync(cache, { recursive: true });
        }
    });
});

describe("a shaft's layout", () => {
    const tube = (length: number, z: number, more: object = {}) => ({
        shape: "shaft",
        profile: "round",
        across: 0.75,
        bore: 0.64,
        length,
        material: "PLA",
        on: "Shaft",
        at: [0, 0, z],
        ...more
    });
    /** A gear between two bearings, from 1 to 1.5 in along a 3 in shaft. */
    const parts = (changes: object = {}) => ({
        Shaft: { shape: "shaft", stock: "WCP-0914", length: 3 },
        "First Bearing": { partNumber: "WCP-0783", on: "Shaft" },
        "Last Bearing": {
            partNumber: "WCP-0783",
            on: "Shaft",
            at: [0, 0, 3],
            flip: true
        },
        Gear: {
            shape: "gear",
            teeth: 40,
            pitch: 20,
            thickness: 0.5,
            bore: { profile: "hex", across: 0.5 },
            material: "steel",
            on: "Shaft",
            at: [0, 0, 1]
        },
        Spacer: tube(0.3, 0.4),
        ...changes
    });
    const saved = (contents: object) =>
        save(
            "shaft.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Test",
                units: "in",
                parts: contents
            })
        );
    const entries = (path: string) =>
        (
            JSON.parse(readFileSync(path, "utf8")) as {
                parts: Record<string, { length: number; at: number[] }>;
            }
        ).parts;

    it("lists what's on it in order, and the room between", () => {
        const { shafts } = shaftLayouts(load(parts()));
        expect(shafts).toHaveLength(1);
        const [{ order, spaces }] = shafts;
        expect(order.map(({ part }) => part)).toEqual([
            "First Bearing",
            "Spacer",
            "Gear",
            "Last Bearing"
        ]);
        expect(spaces).toMatchObject([
            { between: ["First Bearing", "Gear"], spacers: ["Spacer"] },
            { between: ["Gear", "Last Bearing"], spacers: [] }
        ]);
    });

    it("makes a spacer as long as its room, whichever way up it is", () => {
        const [{ spaces }] = shaftLayouts(load(parts())).shafts;
        const start = Number.parseFloat(spaces[0].from);
        for (const spacer of [tube(0.3, 0.4), tube(0.3, 0.7, { flip: true })]) {
            const path = saved(parts({ Spacer: spacer }));
            const { resized, notFilled } = fillShaft(loader, path, "Shaft");
            expect(resized).toMatchObject([{ spacer: "Spacer" }]);
            expect(notFilled).toEqual([]);
            const { length, at } = entries(path).Spacer;
            const from = "flip" in spacer ? at[2] - length : at[2];
            expect(length).toBeCloseTo(1 - start, 1);
            expect(from).toBeCloseTo(start, 2);
            expect(from + length).toBeCloseTo(1, 2);
            // It's filled now, so there's nothing more to do
            const text = readFileSync(path, "utf8");
            expect(fillShaft(loader, path, "Shaft").resized).toEqual([]);
            expect(readFileSync(path, "utf8")).toBe(text);
        }
    });

    it("leaves two spacers that share a room to a person", () => {
        const path = saved(parts({ "Other Spacer": tube(0.1, 0.8) }));
        const text = readFileSync(path, "utf8");
        const { resized, notFilled } = fillShaft(loader, path, "Shaft");
        expect(resized).toEqual([]);
        expect(notFilled).toEqual(["Spacer"]);
        expect(readFileSync(path, "utf8")).toBe(text);
    });

    it("puts what's named in order between the bearings, each touching the last", () => {
        const { Shaft, Gear, ...rest } = parts();
        const loose = {
            // Lying down, so that along it isn't up
            Shaft: { ...Shaft, at: [5, 1, 2], zAxis: [0, 1, 0] },
            ...rest,
            Gear: { ...Gear, on: undefined, at: [0, 0, 0] },
            Spacer: tube(0.4, 0.1),
            "Far Spacer": { ...tube(0.25, 0), on: undefined, flip: true }
        };
        const path = saved(loose);
        const names = [
            "First Bearing",
            "Spacer",
            "Gear",
            "Far Spacer",
            "Last Bearing"
        ];
        const stacked = stackShaft(loader, path, "Shaft", names);
        expect(stacked).toMatchObject({
            saved: true,
            stayed: ["First Bearing", "Last Bearing"]
        });
        const [{ order }] = stacked.shafts;
        expect(order.map(({ part }) => part)).toEqual(names);
        for (const i of [1, 2, 3]) {
            expect(Number.parseFloat(order[i].from)).toBeCloseTo(
                Number.parseFloat(order[i - 1].to),
                2
            );
        }
        // From the far bearing when it's the only one named
        const back = stackShaft(loader, path, "Shaft", [
            "Gear",
            "Last Bearing"
        ]);
        const ends = back.shafts[0].order;
        const [gear, last] = ["Gear", "Last Bearing"].map(
            (name) => ends.find(({ part }) => part === name)!
        );
        expect(Number.parseFloat(gear.to)).toBeCloseTo(
            Number.parseFloat(last.from),
            2
        );
    });

    it("changes nothing where what's named is too long for its room", () => {
        const path = saved(parts({ Spacer: tube(2.5, 0.1) }));
        const text = readFileSync(path, "utf8");
        const names = ["First Bearing", "Spacer", "Gear", "Last Bearing"];
        expect(stackShaft(loader, path, "Shaft", names)).toMatchObject({
            saved: false,
            tooLong: { before: "Last Bearing" }
        });
        expect(readFileSync(path, "utf8")).toBe(text);
        expect(() =>
            stackShaft(loader, path, "Shaft", ["Gear", "Nothing"])
        ).toThrow(/no part named Nothing/);
        expect(readFileSync(path, "utf8")).toBe(text);
    });

    it("fills nothing where the bearings aren't in the file", () => {
        const { Shaft, Gear, Spacer } = parts();
        const path = saved({ Shaft, Gear, Spacer });
        const text = readFileSync(path, "utf8");
        expect(() => fillShaft(loader, path, "Shaft")).toThrow(/in a bearing/);
        expect(readFileSync(path, "utf8")).toBe(text);
    });
});

describe("what drives something", () => {
    const motor = (name: string, more: object = {}) => ({
        part: "blockMotors/blockMotor",
        choices: { motor: name },
        ...more
    });
    const gear = (teeth: number, pitch = 20) => ({
        shape: "gear",
        teeth,
        pitch,
        thickness: 0.5,
        material: "steel"
    });
    /** 10 lb, 10 in out, on a 60 tooth gear that a motor's 12 tooth one turns. */
    const geared = (name: string, changes: object = {}) => ({
        Motor: motor(name, { zAxis: [1, 0, 0], at: [0, 1.8, 0] }),
        Pinion: { ...gear(12), on: "Motor", at: [0, 0, 1], fixedTo: ["Motor"] },
        Big: {
            ...gear(60),
            at: [1, 0, 0],
            zAxis: [1, 0, 0],
            moves: { type: "turn" }
        },
        Arm: {
            shape: "box",
            size: [1, 1, 1],
            massLb: 10,
            on: "Big",
            at: [0, 10, 3],
            fixedTo: ["Big"]
        },
        ...changes
    });
    const poses = { Up: { Big: 100 } };
    const loads = (parts: object) =>
        allOf(load(parts, { poses })).filter(
            ({ check }) => check === "motor-load"
        );

    it("follows gears from the motor, and weighs what it holds up", () => {
        const { moves } = drives(load(geared("KRAKEN_X60"), { poses }));
        expect(moves).toMatchObject([
            {
                part: "Big",
                travel: { from: 0, to: 100 },
                motors: [
                    {
                        part: "Motor",
                        reduction: 5,
                        steps: ["Pinion (12t) to Big (60t)"]
                    }
                ]
            }
        ]);
        const [, inLb] = /^(\d+) in lb$/.exec(moves[0].holdingTakes)!;
        expect(Number(inLb)).toBeGreaterThan(95);
        expect(Number(inLb)).toBeLessThan(110);
        // 6000 / 5 rpm is 7200 degrees a second
        expect(moves[0].secondsAtFreeSpeed).toBeCloseTo(100 / 7200, 2);
    });

    it("turns each gear at its own speed and way, and leaves what they move to its pose", () => {
        /** How fast some parts turn about X, for each turn of the fastest. */
        const spinsIn = (parts: object, rest?: object) => {
            const assembly = load(parts, rest);
            const at = assembly.placed("start");
            const { trains, spins } = spinsOf(assembly);
            const turns = (name: string) => {
                const i = assembly.parts.findIndex(({ id }) => id === name);
                const spin = spins.get(assembly.parts[i]);
                return spin && directionFrom(at[i], spin.axis)[0] * spin.turns;
            };
            return { trains, turns };
        };
        const moved = geared("KRAKEN_X60");
        const { trains, turns } = spinsIn(moved, { poses });
        expect(trains).toMatchObject([{ motor: "Motor", motorTurns: 1 }]);
        // Five turns of the motor for each of the arm's, whose amount is in degrees
        expect(Math.abs(trains[0].mover!.turns)).toBeCloseTo(
            (5 * Math.PI) / 180
        );
        expect(Math.abs(turns("Pinion")!)).toBeCloseTo(1);
        expect(turns("Big")).toBeUndefined();

        const free = spinsIn({
            ...moved,
            Big: { ...moved.Big, moves: undefined }
        });
        expect(free.turns("Big")! / free.turns("Pinion")!).toBeCloseTo(-0.2);
    });

    it("slides an idler as far as its slot goes, with its chain bent around it", () => {
        const sprocket = (y: number) => ({
            part: "sprockets/sprocket",
            choices: {
                vendor: "WCP",
                chain: "ANSI_25",
                bore: "HEX_1_2",
                teeth: "T22_ALUMINUM"
            },
            at: [0, y, 1]
        });
        const slot = [
            [0.4, 2.4],
            [1.6, 2.4],
            [1.6, 2.6],
            [0.4, 2.6]
        ];
        const plated = (outline: number[][]) =>
            load(
                {
                    Plate: {
                        ...plate({
                            outline: [
                                [-2, -1],
                                [2, -1],
                                [2, 6],
                                [-2, 6]
                            ],
                            holes: {},
                            cutouts: [{ outline }]
                        })
                    },
                    Small: sprocket(0),
                    Big: sprocket(5),
                    Idler: {
                        shape: "cylinder",
                        diameter: 0.75,
                        length: 0.3,
                        material: "acetal",
                        at: [1.25, 2.5, 1]
                    }
                },
                {
                    runs: {
                        Chain: {
                            type: "chain",
                            around: ["Small", "Big"],
                            tensioner: "Idler"
                        }
                    }
                }
            );
        const { motion, slides } = withSlides(plated(slot));
        // The slot is an inch longer than it's wide, and the idler is 3/4 in along that
        const [{ id, range }] = motion.movers;
        expect(id).toBe("Idler");
        const [from, to] = range!.map(Math.abs).sort((a, b) => a - b);
        expect(from).toBeCloseTo(0.25);
        expect(to).toBeCloseTo(0.75);
        const [loop] = spinsOf(plated(slot), slides).loops.values();
        expect(loop.wheels).toHaveLength(3);
        expect(loop.wheels[2].isOutside).toBe(true);
        // A round hole holds it where it is
        const hole = slot.map(([x, y]) => [x > 1 ? 1.35 : 1.15, y]);
        expect(withSlides(plated(hole)).motion.movers).toEqual([]);
    });

    it("knows a detailed motor's strength, as a block one's", () => {
        const detailed = { part: "motors/neo550" };
        const parts = geared("NEO_550");
        expect(
            loads({
                ...parts,
                Motor: { ...parts.Motor, ...detailed, choices: {} }
            })
        ).toEqual(loads(parts));
        expect(loads(parts)).toHaveLength(1);
    });

    it("says when its motors can't lift it, or only just", () => {
        expect(loads(geared("NEO_550"))).toMatchObject([
            {
                severity: "error",
                parts: ["Big", "Motor"],
                message: "Motor can't lift Big."
            }
        ]);
        expect(loads(geared("KRAKEN_X60"))).toMatchObject([
            { severity: "consideration", parts: ["Big", "Motor"] }
        ]);
        const { Arm } = geared("KRAKEN_X60");
        expect(
            loads(geared("KRAKEN_X60", { Arm: { ...Arm, massLb: 1 } }))
        ).toEqual([]);
        // Gears too far apart to mesh turn nothing
        const apart = motor("NEO_550", { zAxis: [1, 0, 0], at: [0, 3, 0] });
        expect(loads(geared("NEO_550", { Motor: apart }))).toEqual([]);
    });

    it("weighs a game piece that it holds, though it isn't built", () => {
        const piece = {
            shape: "box",
            size: [1, 1, 1],
            massLb: 10,
            gamePiece: true,
            on: "Big",
            at: [0, 10, 5],
            fixedTo: ["Big"]
        };
        const holding = (parts: object) => {
            const { moves } = drives(load(parts, { poses }));
            return Number.parseInt(moves[0].holdingTakes);
        };
        const without = holding(geared("KRAKEN_X60"));
        const held = holding(geared("KRAKEN_X60", { Piece: piece }));
        expect(held - without).toBeGreaterThan(95);
        expect(held - without).toBeLessThan(105);
    });

    it("times a move by what its motors give, and stops at the end", () => {
        const motor = { stallTorque: 1, stallAmps: 100, freeRpm: 60_000 };
        const travel = {
            step: 0.1,
            loads: Array.from({ length: 10 }, () => 0),
            inertias: Array.from({ length: 10 }, () => 2)
        };
        const seconds = (turns: number, loads = travel.loads) =>
            secondsFor({ ...travel, loads }, [{ spec: motor, turns }], 50);
        // 0.5 N m, of which 80% gets through, 10 times over: 2 rad/s², halfway there and then back down
        expect(seconds(10)).toBeCloseTo(2 * Math.sqrt(0.5), 1);
        // At 0.1 rad/s, as fast as it goes
        expect(seconds(20_000 * Math.PI)).toBeCloseTo(10, 0);
        expect(
            seconds(
                10,
                travel.loads.map(() => 5)
            )
        ).toBeUndefined();
    });

    it("gives the viewer what a mechanism takes to move, only where that's known", () => {
        const { Arm } = geared("KRAKEN_X60");
        const light = geared("KRAKEN_X60", { Arm: { ...Arm, massLb: 1 } });
        const [drive, ...others] = sceneDrivesOf(load(light, { poses }));
        expect(others).toEqual([]);
        expect(drive).toMatchObject({
            mover: "Big",
            motors: [{ spec: { freeRpm: 6000 }, turns: 5 }]
        });
        expect(drive.loads).toHaveLength(drive.inertias.length);
        // Gears too far apart to mesh turn nothing
        const apart = motor("KRAKEN_X60", { zAxis: [1, 0, 0], at: [0, 3, 0] });
        expect(
            sceneDrivesOf(load({ ...light, Motor: apart }, { poses }))
        ).toEqual([]);
    });

    it("finds a faster gear ratio, and sold gears for it", () => {
        const assembly = load(geared("KRAKEN_X60"), { poses });
        const [move] = ratios(assembly, library, "Big", {}).moves;
        expect(move).toMatchObject({
            part: "Big",
            now: { reduction: 5, cantMove: true }
        });
        const { fastest } = move as { fastest: { reduction: number } };
        expect(fastest.reduction).toBeGreaterThan(20);
        const [chosen] = ratios(assembly, library, undefined, {
            motor: "NEO",
            count: "2"
        }).moves;
        const { stages } = chosen as unknown as {
            stages: { stages: number; gears: string[]; makes: number }[];
        };
        expect(stages.at(-1)!.stages).toBe(3);
        for (const { gears, makes } of stages) {
            const ratio = gears
                .map((pair) => pair.split(":").map(Number))
                .reduce(
                    (all, [driving, driven]) => (all * driven) / driving,
                    1
                );
            expect(ratio).toBeCloseTo(makes, 0);
        }
        expect(() =>
            ratios(assembly, library, undefined, { motor: "WINDOW" })
        ).toThrow(/--motor is one of/);
        expect(() => ratios(assembly, library, "Motor", {})).toThrow(
            /doesn't move by itself/
        );
    });

    it("knows when a motor can break a gear's teeth", () => {
        const teeth = (thickness: number, material: string) => {
            const thin = { ...gear(12, 32), thickness, material };
            const parts = geared("KRAKEN_X60");
            return load({
                ...parts,
                Motor: motor("KRAKEN_X60", {
                    zAxis: [1, 0, 0],
                    at: [0, 1.125, 0]
                }),
                Pinion: { ...parts.Pinion, ...thin },
                Big: { ...parts.Big, ...thin, teeth: 60 }
            });
        };
        const broken = (assembly: Assembly) =>
            allOf(assembly).filter(({ check }) => check === "gear-strength");
        expect(broken(teeth(0.125, "aluminum"))).toMatchObject([
            { severity: "warning", parts: ["Pinion"] },
            { severity: "warning", parts: ["Big"] }
        ]);
        expect(broken(teeth(0.5, "steel"))).toEqual([]);
        // 13.7 in lb at 80 A, 0.1875 in out, on a tooth with a form factor of 0.21
        const [pinion] = drives(teeth(0.5, "steel")).strength.teeth;
        expect(pinion).toMatchObject({ part: "Pinion", toothTakes: "73 lb" });
        expect(pinion.shareOfLimit).toBeCloseTo(0.37, 1);
    });

    it("takes a team's own gear for its strength, whichever way it turns", () => {
        const parts = geared("KRAKEN_X60");
        const own = {
            shape: "box",
            size: [0.5, 0.6, 0.6],
            material: "steel",
            on: "Motor",
            at: [0, 0, 1],
            connectors: { bore: { at: [0, 0, 0.3], zAxis: [1, 0, 0] } },
            by: "bore",
            fixedTo: ["Motor"],
            acts: { as: "gear", axis: "bore", teeth: 12, pitch: 20 },
            buy: { name: "Pinion", vendor: "Someone" }
        };
        const taken = (Pinion: object) =>
            drives(load({ ...parts, Pinion })).strength.teeth.find(
                ({ part }) => part === "Pinion"
            );
        expect(taken(own)?.shareOfLimit).toBe(
            taken(parts.Pinion)?.shareOfLimit
        );
    });

    it("knows when a motor can twist a shaft", () => {
        const { Motor, Pinion } = geared("KRAKEN_X60");
        const rolling = (across: number, length = 6) =>
            load({
                Motor,
                Pinion,
                Shaft: {
                    shape: "shaft",
                    profile: "hex",
                    across,
                    length,
                    material: "aluminum",
                    zAxis: [1, 0, 0]
                },
                Big: {
                    ...gear(60),
                    on: "Shaft",
                    at: [0, 0, 1],
                    fixedTo: ["Shaft"]
                },
                Wheel: {
                    part: "wheels/wheel",
                    choices: {
                        vendor: "WCP",
                        wheelType: "FLEX",
                        bore: "HEX_1_2",
                        size: "D2_W0_5",
                        durometer: "A45"
                    },
                    on: "Shaft",
                    at: [0, 0, length - 2],
                    fixedTo: ["Shaft"]
                }
            });
        const weak = (across: number, length?: number) =>
            allOf(rolling(across, length)).filter(
                ({ check }) => check === "shaft-strength"
            );
        expect(weak(0.2)).toMatchObject([
            { severity: "warning", message: "Shaft could twist." }
        ]);
        expect(weak(0.5)).toEqual([]);
        // Holds, but winds up over a long way
        expect(weak(0.375, 40)).toMatchObject([
            { severity: "consideration", message: "Shaft could twist." }
        ]);
        // 5 times the motor's 13.7 in lb
        expect(drives(rolling(0.5)).strength.shafts).toMatchObject([
            { part: "Shaft", twistedBy: "69 in lb" }
        ]);
    });

    it("asks what turns an arm that nothing does", () => {
        const { Big, Arm } = geared("KRAKEN_X60");
        const asked = (parts: object) =>
            found(parts, { poses }).filter((each) =>
                each.startsWith("arm-drive")
            );
        expect(asked({ Big, Arm })).toEqual(["arm-drive Big"]);
        expect(asked(geared("KRAKEN_X60"))).toEqual([]);
    });

    it("goes through a gearbox once it says its reduction", () => {
        const lift = (reduction?: number) => {
            const parts = {
                Gearbox: {
                    shape: "box",
                    size: [2, 2, 2],
                    massLb: 1,
                    reduction,
                    zAxis: [1, 0, 0]
                },
                Motor: motor("NEO", {
                    at: [0, 0, 0],
                    zAxis: [1, 0, 0]
                }),
                Shaft: {
                    shape: "shaft",
                    profile: "hex",
                    across: 0.5,
                    material: "steel",
                    length: 6,
                    at: [1.9, 0, 0],
                    zAxis: [1, 0, 0],
                    moves: { type: "turn" }
                }
            };
            return drives(load(parts, { poses: { Up: { Shaft: 90 } } }))
                .moves[0];
        };
        expect(lift(20).motors).toMatchObject([{ reduction: 20 }]);
        expect(lift().motors).toEqual([]);
    });

    it("checks an encoder's turns against the teeth", () => {
        const turning = (turns: number) =>
            allOf(
                load(
                    geared("KRAKEN_X60", {
                        Axle: {
                            shape: "shaft",
                            profile: "hex",
                            across: 0.5,
                            material: "steel",
                            length: 2,
                            on: "Pinion",
                            at: [0, 0, 0.5],
                            fixedTo: ["Pinion"]
                        },
                        Encoder: {
                            shape: "box",
                            size: [1, 1, 0.3],
                            massLb: 0.1,
                            on: "Axle.end",
                            measures: { part: "Big", turns }
                        }
                    }),
                    { poses: { Up: { Big: 60 } } }
                )
            ).filter(({ check }) => check === "arm-encoder");
        expect(turning(5)).toEqual([]);
        expect(turning(4)).toMatchObject([
            {
                message: "Encoder turns 5 times as Big turns once, not 4.",
                changes: [
                    { at: ["parts", "Encoder", "measures", "turns"], to: 5 }
                ]
            }
        ]);
    });

    it("asks about a load hung out past its shaft's bearings", () => {
        const hung = (at: number) =>
            found({
                Shaft: {
                    shape: "shaft",
                    profile: "hex",
                    across: 0.5,
                    material: "steel",
                    length: 8
                },
                Bearings: {
                    partNumber: "WCP-0783",
                    at: [0, 0, 1]
                },
                Other: { partNumber: "WCP-0783", at: [0, 0, 2.5] },
                Gear: {
                    ...gear(40),
                    at: [0, 0, at],
                    bore: { profile: "hex", across: 0.5 },
                    fixedTo: ["Shaft"]
                }
            }).filter((each) => each.startsWith("shaft-overhang"));
        expect(hung(3)).toEqual([]);
        expect(hung(6)).toEqual(["shaft-overhang Shaft Gear"]);
    });

    it("finds a loaded shaft that's only held at one place", () => {
        const held = (parts: object) =>
            found({
                Shaft: {
                    shape: "shaft",
                    profile: "hex",
                    across: 0.5,
                    material: "steel",
                    length: 4
                },
                Bearing: { partNumber: "WCP-0783", at: [0, 0, 1] },
                Gear: {
                    ...gear(40),
                    at: [0, 0, 2],
                    bore: { profile: "hex", across: 0.5 },
                    fixedTo: ["Shaft"]
                },
                ...parts
            }).filter((each) => each.startsWith("shaft-support"));
        expect(held({})).toEqual(["shaft-support Shaft Bearing"]);
        expect(
            held({ Other: { partNumber: "WCP-0783", at: [0, 0, 3.5] } })
        ).toEqual([]);
        // The bearing in it isn't drawn
        const plate = (hole: number) => ({
            Plate: {
                shape: "plate",
                thickness: 0.25,
                material: "aluminum",
                outline: SQUARE,
                holes: { shaft: { at: [0, 0], diameter: hole } },
                at: [0, 0, 3.5]
            }
        });
        expect(held(plate(1.125))).toEqual([]);
        expect(held(plate(2))).toHaveLength(1);
    });

    it("asks about a screw that holds a roller far from what it's in", () => {
        const plate = (z: number) => ({
            shape: "plate",
            thickness: 0.25,
            material: "aluminum",
            outline: SQUARE,
            holes: { axle: { at: [0, 0.4], diameter: 0.266 } },
            at: [0, -0.4, z]
        });
        const hung = (out: number, more: object = {}) =>
            allOf(
                load({
                    Plate: plate(0),
                    Spacer: {
                        shape: "shaft",
                        profile: "round",
                        across: 0.5,
                        bore: 0.266,
                        length: out - 0.25,
                        material: "aluminum",
                        at: [0, 0, 0.25]
                    },
                    Roller: {
                        shape: "shaft",
                        profile: "round",
                        across: 0.75,
                        bore: 0.266,
                        length: 0.5,
                        material: "acetal",
                        at: [0, 0, out]
                    },
                    Screw: {
                        part: "fasteners/screw",
                        choices: {
                            vendor: "GENERIC",
                            size: "QUARTER_20",
                            head: "SOCKET",
                            finish: "BLACK",
                            length: "IN_2_5"
                        },
                        at: [0, 0, 2.15]
                    },
                    Nut: {
                        part: "fasteners/nut",
                        choices: {
                            vendor: "GENERIC",
                            size: "QUARTER_20",
                            type: "NYLOCK"
                        },
                        on: "Plate.axle.back"
                    },
                    ...more
                })
            ).filter(({ check }) => check === "screw-overhang");
        expect(hung(1.6)).toMatchObject([
            {
                parts: ["Screw", "Plate", "Roller"],
                fix: expect.stringContaining(
                    "1.6 in from Plate, and a screw this wide is good for about 0.86"
                ) as string
            }
        ]);
        expect(hung(0.6)).toEqual([]);
        expect(hung(1.35, { Front: plate(1.87) })).toEqual([]);
    });

    it("asks about bushings on fast shafts", () => {
        const { Motor, Pinion } = geared("KRAKEN_X60");
        const running = (teeth: number, material: object) =>
            allOf(
                load({
                    Motor,
                    Pinion,
                    Shaft: {
                        shape: "shaft",
                        profile: "hex",
                        across: 0.5,
                        length: 6,
                        material: "aluminum",
                        zAxis: [1, 0, 0],
                        at: [0, 1.8 - (12 + teeth) / 40, 0]
                    },
                    Gear: {
                        ...gear(teeth),
                        on: "Shaft",
                        at: [0, 0, 1],
                        fixedTo: ["Shaft"]
                    },
                    Bushing: {
                        part: "bushings/bushing",
                        choices: {
                            type: "FLANGED",
                            bore: "ROUNDED_HEX",
                            size: "IN_1_2",
                            ...material
                        },
                        on: "Shaft",
                        at: [0, 0, 3]
                    }
                })
            ).filter(({ check }) => check === "bushing-speed");
        const bronze = { vendor: "WCP", material: "BRONZE" };
        const nylon = { vendor: "THRIFTYBOT", material: "NYLON" };
        // 6000 rpm on a 3/4 in circle is 1178 ft a minute
        expect(running(12, bronze)).toMatchObject([
            { severity: "consideration", parts: ["Bushing", "Shaft"] }
        ]);
        expect(running(12, nylon)).toMatchObject([{ severity: "warning" }]);
        expect(running(84, bronze)).toEqual([]);
    });

    it("finds a screw through only one part, unless its head holds another", () => {
        const plate = (z: number, holes: object) => ({
            shape: "plate",
            thickness: 0.25,
            material: "aluminum",
            outline: SQUARE,
            holes,
            at: [0, 0, z]
        });
        const m = { at: [1, 1], diameter: 0.196 };
        const lone = (parts: object, holes: object = {}, rest: object = {}) =>
            found(
                {
                    Plate: plate(0, { m, ...holes }),
                    Screw: screw("IN_0_75", "Plate.m"),
                    Nut: nut("Plate.m.back"),
                    ...parts
                },
                rest
            ).filter((each) => each.startsWith("screw-alone"));
        expect(lone({})).toEqual(["screw-alone Screw Plate"]);
        const rivet = {
            part: "fasteners/rivet",
            choices: {
                vendor: "GENERIC",
                size: "IN_3_16",
                head: "DOME",
                material: "ALUMINUM",
                grip: "GRIP_3_16"
            },
            on: "Plate.m"
        };
        const riveted = { Screw: undefined, Nut: undefined, Rivet: rivet };
        const robot = { limits: { frame: ["Plate"] } };
        expect(lone(riveted, {}, robot)).toEqual(["screw-alone Rivet Plate"]);
        // Room for another part, which can be in the robot this goes in
        const long = { Nut: { ...nut("Plate.m.back"), at: [0, 0, 0.25] } };
        expect(lone(long)).toEqual([]);
        expect(lone(long, {}, robot)).toEqual(["screw-alone Screw Plate"]);
        expect(
            lone({
                Other: plate(-0.25, { m }),
                Nut: nut("Other.m.back")
            })
        ).toEqual([]);
        // Its head is over the bearing's flange
        const hole = { at: [1, 0.27], diameter: 1.125 };
        expect(
            lone(
                { Bearing: { partNumber: "WCP-0783", on: "Plate.b" } },
                { b: hole }
            )
        ).toEqual([]);
    });

    it("asks about a chain that hardly goes around its small sprocket", () => {
        const sprocket = (teeth: string, bore: string, x: number) => ({
            part: "sprockets/sprocket",
            choices: {
                vendor: "WCP",
                chain: "ANSI_25",
                bore,
                teeth
            },
            at: [x, 0, 0]
        });
        const wrap = (x: number) =>
            found(
                {
                    Small: sprocket("T16_STEEL", "HEX_1_2", 0),
                    Large: sprocket("T60_ALUMINUM", "HXL", x)
                },
                {
                    runs: {
                        Lift: { type: "chain", around: ["Small", "Large"] }
                    }
                }
            ).filter((each) => each.startsWith("run-wrap"));
        expect(wrap(3)).toEqual(["run-wrap Lift Small"]);
        expect(wrap(8)).toEqual([]);
    });

    describe("a team's own parts", () => {
        /** A motor whose shaft comes out of its side, as it might in a vendor's file. */
        const own = (numbers: object) => ({
            shape: "box",
            size: [2, 2, 3],
            buy: { name: "Snow Blower Motor", vendor: "AndyMark" },
            massLb: 1,
            connectors: { shaft: { at: [1, 0, 1], zAxis: [1, 0, 0] } },
            at: [-1, 1.8, -1],
            acts: { as: "motor", axis: "shaft", ...numbers }
        });
        const using = (numbers: object, changes: object = {}) => {
            const { Pinion } = geared("NEO");
            return geared("NEO", {
                Motor: own(numbers),
                Pinion: { ...Pinion, on: "Motor.shaft" },
                ...changes
            });
        };

        it("drive things by what's known of them", () => {
            const known = { stallTorqueNm: 7.91, stallAmps: 24, freeRpm: 100 };
            const motorIn = (numbers: object) =>
                drives(load(using(numbers), { poses })).moves[0];
            const { motors, shareOfStall, secondsAtFreeSpeed } = motorIn(known);
            expect(motors).toMatchObject([
                { part: "Motor", motor: "Snow Blower Motor", reduction: 5 }
            ]);
            // About 11.5 N m, over 5 * 7.91
            expect(shareOfStall).toBeCloseTo(0.29, 1);
            expect(motors[0].ampsToHold).toBeCloseTo(24 * shareOfStall!, 0);
            // 20 rpm is 120 degrees a second
            expect(secondsAtFreeSpeed).toBeCloseTo(100 / 120, 2);

            // Torque times speed is 4 times what it gives at its best
            const { shareOfStall: byPower } = motorIn({
                freeRpm: 100,
                peakWatts: 20.7
            });
            expect(byPower).toBeCloseTo(shareOfStall!, 2);

            const unknown = motorIn({ freeRpm: 100 });
            expect(unknown.shareOfStall).toBeUndefined();
            expect(unknown.notes?.join()).toMatch(/stall torque of Motor/);
        });

        it("are too weak, or hold still without power, as they say", () => {
            expect(loads(using({ stallTorqueNm: 1 }))).toMatchObject([
                { severity: "error", message: "Motor can't lift Big." }
            ]);
            expect(loads(using({ freeRpm: 100 }))).toEqual([]);
            const hot = { stallTorqueInLb: 40, stallAmps: 100 };
            expect(loads(using(hot))).toMatchObject([
                { severity: "consideration" }
            ]);
            expect(loads(using({ ...hot, holdsStill: true }))).toEqual([]);
        });

        it("mesh, and take a chain, by their teeth", () => {
            const Pinion = {
                shape: "cylinder",
                diameter: 0.7,
                length: 0.5,
                buy: { name: "Pinion", vendor: "Someone" },
                massLb: 0.1,
                on: "Motor.shaft",
                at: [0, 0, 1],
                fixedTo: ["Motor"],
                acts: { as: "gear", teeth: 12, pitch: 20 }
            };
            const [{ motors }] = drives(
                load(using({}, { Pinion }), { poses })
            ).moves;
            expect(motors).toMatchObject([{ reduction: 5 }]);

            const sprocket = (teeth: number, x: number) => ({
                shape: "cylinder",
                diameter: 2,
                length: 0.25,
                buy: { name: "Sprocket", vendor: "Someone" },
                massLb: 0.1,
                at: [x, 0, 0],
                acts: { as: "sprocket", teeth, chain: "#25" }
            });
            const { runs } = load(
                { A: sprocket(16, 0), B: sprocket(32, 10) },
                { runs: { Chain: { type: "chain", around: ["A", "B"] } } }
            );
            // 20 in of it straight, and 24 links of 1/4 in around
            expect(runs[0].length / 25.4).toBeCloseTo(26, 0);
        });

        it("are bearings a shaft can slide in", () => {
            const bearing = (acts?: object) => ({
                shape: "plate",
                outline: { wall: 0.3 },
                holes: { bore: { at: [0, 0], diameter: 0.5 } },
                thickness: 0.3,
                material: "steel",
                buy: { name: "Bearing", vendor: "Someone" },
                acts
            });
            const slides = (acts?: object) =>
                found({
                    Shaft: {
                        shape: "shaft",
                        profile: "round",
                        across: 0.5,
                        material: "steel",
                        length: 4
                    },
                    First: bearing(acts),
                    Last: { ...bearing(acts), at: [0, 0, 3] }
                });
            expect(slides({ as: "bearing" })).toContain("shaft-slide Shaft");
            expect(slides({ as: "bearing" }).join()).not.toMatch(/loose-part/);
            expect(slides()).not.toContain("shaft-slide Shaft");
        });

        it("say what they are in a way that's understood", () => {
            expect(() => load(using({ axis: "side" }), { poses })).toThrow(
                /turns about side/
            );
            expect(() =>
                load({ Gear: { ...gear(20), acts: { as: "bearing" } } })
            ).toThrow(/is a gear already/);
            expect(() => load(using({ torque: 3 }), { poses })).toThrow(
                /torque/
            );
        });
    });

    describe("a spring", () => {
        /** 10 lb that goes 5 in up, with a place to push and one to pull. */
        const lift = (springs: object, more: object = {}, parts = {}) =>
            load(
                {
                    Carriage: {
                        shape: "box",
                        size: [2, 2, 2],
                        massLb: 10,
                        moves: { type: "slide", range: [0, 5] },
                        connectors: { pin: { at: [0, 0, 0] } }
                    },
                    Base: {
                        shape: "box",
                        size: [2, 2, 1],
                        at: [0, 0, -10],
                        connectors: { pin: { at: [0, 0, 0] } }
                    },
                    Top: {
                        shape: "box",
                        size: [2, 2, 1],
                        at: [0, 0, 10],
                        connectors: { pin: { at: [0, 0, 0] } }
                    },
                    ...parts
                },
                { springs, poses: { Up: { Carriage: 5 } }, ...more }
            );
        const holding = (...args: Parameters<typeof lift>) =>
            drives(lift(...args)).moves[0];
        const gas = { between: ["Base.pin", "Carriage.pin"], pushes: true };
        const pull = { between: ["Top.pin", "Carriage.pin"] };

        it("takes some of the weight, or more than all of it", () => {
            expect(holding({})).toMatchObject({ holdingTakes: "10 lb" });
            expect(holding({ Gas: { ...gas, forceLb: 6 } })).toMatchObject({
                holdingTakes: "4 lb",
                withoutSprings: "10 lb",
                springs: ["Gas"]
            });
            // Its motor has to pull it down
            expect(holding({ Gas: { ...gas, forceLb: 25 } }).holdingTakes).toBe(
                "15 lb"
            );
            expect(
                holding({ Pull: { ...pull, forceN: 44.4822 } }).holdingTakes
            ).toBe("0 lb");
        });

        it("pulls harder the further it's stretched", () => {
            // 10 lb at the start, and 5 lb once it's 5 in up
            const Pull = { ...pull, lbPerIn: 1, restLength: 0.001 };
            expect(holding({ Pull }).holdingTakes).toBe("5 lb");
            // Slack from the start
            const Slack = { ...Pull, restLength: 12 };
            expect(holding({ Slack }).holdingTakes).toBe("10 lb");
        });

        it("is a run, by its own force, its library name's, or not at all", () => {
            const Coil = {
                part: "elevatorHardware/elevatorHardware",
                choices: { hardwareType: "SPRING" },
                at: [0, 0, 8],
                zAxis: [1, 0, 0],
                xAxis: [0, 1, 0]
            };
            const strip = (run: object, coil: object = Coil) =>
                holding(
                    {},
                    {
                        runs: {
                            Strip: {
                                type: "spring",
                                around: ["Coil", "Carriage"],
                                ...run
                            }
                        }
                    },
                    { Coil: coil }
                );
            // 16.5 lb, less 10
            expect(strip({}).holdingTakes).toBe("7 lb");
            const { holdingTakes } = strip({ forceLb: 4 });
            expect(holdingTakes).toBe("6 lb");
            const plain = {
                shape: "cylinder",
                diameter: 1.5,
                length: 1,
                at: [0, 0, 8],
                zAxis: [1, 0, 0]
            };
            const unknown = strip({}, plain);
            expect(unknown.holdingTakes).toBe("10 lb");
            expect(unknown.notes?.join()).toMatch(/how hard Strip pulls/);
        });

        it("can be surgical tubing around a roller", () => {
            const tubing = (run: object = {}) => ({
                runs: {
                    Tubing: {
                        type: "elastic",
                        around: ["Top.pin", "Carriage.pin"],
                        diameter: 0.375,
                        restLength: 5,
                        lbPerIn: 1,
                        ...run
                    }
                }
            });
            // 10 in long pulls 5 lb, and 5 in long pulls none
            expect(holding({}, tubing()).holdingTakes).toBe("10 lb");
            expect(
                holding({}, tubing({ restLength: 0.001 })).holdingTakes
            ).toBe("5 lb");
            const [run] = lift({}, tubing()).runs;
            expect(run.length / 25.4).toBeCloseTo(10, 3);
            const { cots } = billOfMaterials(lift({}, tubing()));
            expect(cots.map(({ name }) => name)).toEqual([
                "Elastic, 0.375 in across, 5 in long at rest"
            ]);
            // It stretches, so it isn't a rope that can't
            const { findings } = check(lift({}, tubing()));
            expect(findings.map((each) => each.check)).not.toContain(
                "rope-length"
            );
            const Roller = {
                shape: "cylinder",
                diameter: 1,
                length: 1,
                at: [3, 0, 5],
                zAxis: [0, 1, 0]
            };
            const [bent] = lift(
                {},
                tubing({ around: ["Top.pin", "Roller", "Carriage.pin"] }),
                { Roller }
            ).runs;
            expect(bent.length / 25.4).toBeGreaterThan(11);
        });

        it("has to say how hard it pulls once, and where", () => {
            const bad: [object, RegExp][] = [
                [{ ...gas }, /needs either a force/],
                [{ ...gas, lbPerIn: 1 }, /restLength/],
                [{ ...gas, forceLb: 1, forceN: 1 }, /needs either a force/],
                [{ between: ["Base.pin", "Gone"], forceLb: 1 }, /no part Gone/]
            ];
            for (const [Bad, message] of bad) {
                expect(() => lift({ Bad })).toThrow(message);
            }
            expect(() =>
                lift(
                    {},
                    {
                        runs: {
                            Rope: {
                                type: "cable",
                                around: ["Base", "Top"],
                                diameter: 0.1,
                                forceLb: 3
                            }
                        }
                    }
                )
            ).toThrow(/only a spring has a force/);
        });
    });

    it("lets a team's check read what drives what, and its springs", () => {
        const checks = join(folder, "checks");
        save("frcdesign.json", JSON.stringify({ format: 1 }));
        mkdirSync(checks, { recursive: true });
        writeFileSync(
            join(checks, "reads.js"),
            `export default { api: 1, why: "To see", check(robot) {
                const [joint] = robot.joints;
                const [motor] = joint.motors;
                const spring = robot.springs.find((each) => each.id === "Bungee");
                const [mesh] = robot.meshes;
                robot.report({ parts: [motor.part], message: JSON.stringify({
                    joint: [joint.name, joint.type, joint.range, joint.amounts.Up],
                    carries: joint.carries.map((each) => each.name),
                    motor: [motor.part.acts, motor.reduction, motor.stallAmps],
                    isHeld: joint.holdNm > 5 && joint.holdN === undefined,
                    spring: [spring.name, spring.on.map((each) => each.name), spring.forceN.start],
                    mesh: [mesh.parts.map((each) => each.name), mesh.teeth],
                    runs: robot.runs.map(({ type, around }) => [type, around.length])
                }) });
            } };`
        );
        try {
            const { Arm } = geared("KRAKEN_X60");
            const parts = geared("KRAKEN_X60", {
                Arm: { ...Arm, connectors: { pin: { at: [0, 0, 0] } } },
                Post: { shape: "box", size: [1, 1, 1], at: [4, 0, 20] }
            });
            const all = allOf(
                load(parts, {
                    poses,
                    springs: {
                        Bungee: { between: ["Post", "Arm.pin"], forceN: 20 }
                    },
                    runs: {
                        Tubing: {
                            type: "elastic",
                            around: ["Post", "Arm.pin"],
                            diameter: 0.25,
                            restLength: 5
                        }
                    }
                })
            );
            expect(all.filter(({ check }) => check === "check-script")).toEqual(
                []
            );
            const { message } = all.find(
                ({ check }) => check === "team/reads"
            )!;
            expect(JSON.parse(message)).toMatchObject({
                joint: ["Big", "turn", [0, 100], 100],
                carries: ["Big", "Arm", "Tubing"],
                motor: ["motor", 5, 366],
                isHeld: true,
                spring: ["Bungee", ["Post", "Arm"], 20],
                mesh: [
                    ["Pinion", "Big"],
                    [12, 60]
                ],
                runs: [["elastic", 2]]
            });
        } finally {
            rmSync(checks, { recursive: true, force: true });
            rmSync(join(folder, "frcdesign.json"), { force: true });
        }
    });
});

describe("block CAD", () => {
    const box = (at: number[], more: object = {}) => ({
        shape: "box",
        size: [1, 1, 1],
        massLb: 1,
        at,
        ...more
    });
    const block = { stage: "block" };
    const saveAs = (name: string, parts: object, rest: object = {}) =>
        save(
            name,
            JSON.stringify({ format: 1, name, units: "in", parts, ...rest })
        );
    const loose = { Block: box([0, 0, 0]), Bottom: plate({ at: [9, 0, 0] }) };

    it("asks nothing of how it's held, and says that it hasn't", () => {
        expect(found(loose)).toContain("loose-part Bottom");
        const report = check(load(loose, block));
        expect([...report.findings, ...report.guidance]).toEqual([]);
        expect(report.blockCad).toEqual({ isWhole: true, others: [] });
        expect(check(load(loose)).blockCad).toBeUndefined();
    });

    it("still finds what's in the way, too large or too heavy", () => {
        const parts = {
            Block: box([0, 0, 0]),
            Other: box([0.5, 0, 0]),
            Post: box([0, 9, 0], { size: [1, 1, 60], massLb: 200 })
        };
        const limits = { startHeight: 42, massLb: 115 };
        const checks = found(parts, { ...block, kind: "robot", limits });
        expect(checks).toContain("overlap Block Other");
        expect(checks.join()).toMatch(/size/);
        expect(checks.join()).toMatch(/mass/);
        expect(checks.join()).not.toMatch(/electronics|battery|imu/);
    });

    it("finds what two mechanisms hit on the way, once", () => {
        saveAs("arm.assembly.json", {
            Tube: box([0, 0, 0]),
            Tip: box([0, 0, 1])
        });
        const parts = {
            Arm: {
                assembly: "arm.assembly.json",
                moves: { type: "slide", axis: "x" }
            },
            Post: box([4, 0, 0], { size: [1, 1, 3] })
        };
        const poses = { Out: { Arm: 8 } };
        const { guidance } = check(load(parts, { ...block, poses }));
        expect(guidance).toMatchObject([
            {
                check: "on-the-way",
                message: "Arm and Post hit on the way to Out."
            }
        ]);
        expect(check(load(parts, { poses })).guidance).toEqual([]);
    });

    it("checks all of a mechanism that has moved on, and none it's joined to", () => {
        const arm = { assembly: "arm.assembly.json" };
        const intake = { assembly: "intake.assembly.json", at: [0, 20, 0] };
        saveAs("arm.assembly.json", loose, { stage: "detailed" });
        const inner = saveAs("intake.assembly.json", loose);
        const parts = { Arm: arm, Intake: intake };
        const robot = load(parts, block);
        const report = check(robot);
        expect(report.findings.map(({ parts }) => parts)).toEqual([
            ["Arm/Bottom"]
        ]);
        expect(report.blockCad).toEqual({ isWhole: true, others: ["Arm"] });
        // By itself, it's at the stage of the robot it's in
        expect(check(loader.load(inner)).findings).toEqual([]);
        load(parts);
        expect(check(loader.load(inner)).findings).toHaveLength(1);
    });

    it("says when nothing is left to design", () => {
        expect(found({ Bottom: plate() }, block)).toEqual(["stage"]);
    });

    it("runs a team's own check only if it's for blocks", () => {
        const checks = join(folder, "checks");
        const write = (more: string) => {
            mkdirSync(checks, { recursive: true });
            save("frcdesign.json", '{ "format": 1 }');
            save(
                "checks/no-blocks.js",
                `export default { api: 1, why: "Ours", ${more} check({ parts, report }) {
                    report({ parts: [parts[0]], message: "Block is one." });
                } };`
            );
        };
        try {
            write("");
            expect(found({ Block: box([0, 0, 0]) }, block)).toEqual([]);
            write("inBlocks: true,");
            expect(found({ Block: box([0, 0, 0]) }, block)).toEqual([
                "team/no-blocks Block"
            ]);
        } finally {
            rmSync(checks, { recursive: true, force: true });
            rmSync(join(folder, "frcdesign.json"), { force: true });
        }
    });
});

describe("what's hit on the way to a pose", () => {
    const block = (at: number[], more: object = {}) => ({
        shape: "box",
        size: [1, 1, 1],
        massLb: 1,
        at,
        ...more
    });
    const parts = (y: number) => ({
        Slider: block([0, 0, 0], { moves: { type: "slide", axis: "x" } }),
        Post: block([4, y, 0])
    });
    const rest = { poses: { Out: { Slider: 8 } } };

    it("finds what a pose's ends miss, and says when", () => {
        const assembly = load(parts(0), rest);
        expect(
            check(assembly).findings.filter(({ check }) => check === "overlap")
        ).toEqual([]);
        expect(sweep(assembly).hits).toMatchObject([
            {
                way: "start to Out",
                pairs: [{ parts: ["Slider", "Post"], atPercent: 50 }]
            }
        ]);
        expect(sweep(load(parts(3), rest)).hits).toEqual([]);
    });

    it("goes along a sequence, from one of its poses to the next", () => {
        const assembly = load(parts(0), {
            poses: { Near: { Slider: 2 }, Out: { Slider: 8 } },
            sequences: { Reach: { steps: ["start", "Near", "Out"] } }
        });
        expect(sweep(assembly).hits.map(({ way }) => way)).toEqual([
            "Near to Out"
        ]);
    });

    it("leaves what a pose already hits to check", () => {
        const there = { poses: { Out: { Slider: 4 } } };
        expect(sweep(load(parts(0), there)).hits).toEqual([]);
    });
});

describe("what's outside the frame", () => {
    const flat = (size: number, material: string, more: object = {}) => ({
        shape: "plate",
        material,
        thickness: 0.25,
        corner: 0.25,
        outline: [
            [0, 0],
            [size, 0],
            [size, 4],
            [0, 4]
        ],
        ...more
    });
    const bore = { bearing: { at: [2, 2], diameter: 1.125 } };
    const frame = {
        Frame: flat(10, "aluminum", { at: [0, 0, 0] }),
        Arm: flat(8, "polycarbonate", {
            at: [9, 0, 0.25],
            fixedTo: ["Frame"],
            holes: {
                ...bore,
                m: {
                    at: [
                        [1.28, 2],
                        [2.72, 2]
                    ],
                    diameter: 0.201
                }
            }
        }),
        Bearing: { partNumber: "WCP-0783", on: "Arm.bearing" }
    };
    const limits = { limits: { frame: ["Frame"] } };
    const past = (parts: object, rest: object = {}) =>
        found({ ...frame, ...parts }, { ...limits, ...rest }).filter((each) =>
            /^(outside-frame|bearing-retention|bumper-gap)/.test(each)
        );

    it("should bend, but for small plates that stiffen it", () => {
        expect(past({ Bearing: { ...frame.Frame, at: [0, 0, 5] } })).toEqual(
            []
        );
        const metal = { ...frame.Arm, material: "aluminum" };
        expect(past({ Arm: metal })).toContain("outside-frame Arm");
        // Only as far out as a screw's head
        expect(past({ Arm: { ...metal, at: [2.2, 0, 0.25] } })).not.toContain(
            "outside-frame Arm"
        );
        // Flat against the frame, which keeps it straight
        expect(
            past({
                Arm: {
                    ...metal,
                    at: [1, 4, 3],
                    zAxis: [0, 1, 0],
                    xAxis: [1, 0, 0]
                }
            })
        ).not.toContain("outside-frame Arm");
        const stiffener = flat(3, "aluminum", {
            at: [9.5, 0, 0.5],
            holes: {
                m: {
                    at: [
                        [0.78, 2],
                        [2.22, 2]
                    ],
                    diameter: 0.201
                }
            }
        });
        const bolted = {
            Stiffener: stiffener,
            Screws: screw("IN_0_875", "Stiffener.m"),
            Nuts: nut("Arm.m.back")
        };
        expect(past(bolted)).not.toContain("outside-frame Stiffener");
        expect(past({ Stiffener: stiffener })).toContain(
            "outside-frame Stiffener"
        );
    });

    it("needs its bearings held in by more than their fit", () => {
        expect(past({})).toEqual(["bearing-retention Bearing"]);
        // Bolted through beside it, their heads over its flange and nuts over its other side
        const held = {
            Screws: { ...screw("IN_0_625", "Arm.m"), at: [0, 0, 0.0625] },
            Nuts: nut("Arm.m.back")
        };
        expect(past(held)).toEqual([]);
        // A tapped shaft through it isn't the plate it's in
        const Shaft = {
            shape: "shaft",
            stock: "WCP-0914",
            length: 1,
            bore: 0.201,
            tap: "1/4-20",
            on: "Bearing",
            at: [0, 0, -0.5]
        };
        const parts = { Shaft, ...frame, ...held };
        expect(
            found(parts, limits).filter((each) => each.startsWith("bearing"))
        ).toEqual([]);
        // Only a consideration for one that never leaves the frame
        const severity = (at: number) =>
            allOf(
                load(
                    { ...frame, Arm: { ...frame.Arm, at: [at, 0, 0.25] } },
                    limits
                )
            ).find((each) => each.check === "bearing-retention")?.severity;
        expect(severity(9)).toBe("warning");
        expect(severity(1)).toBe("consideration");
    });

    it("says when the screws beside a bearing don't hold it", () => {
        const beside = (on: string, at: number) =>
            allOf(
                load(
                    {
                        ...frame,
                        Screws: { ...screw("IN_0_625", on), at: [0, 0, at] },
                        // A nut over its flange would hold it as well
                        ...(on === "Arm.m" && { Nuts: nut("Arm.m.back") })
                    },
                    limits
                )
            ).filter(({ check }) => check === "bearing-retention");
        expect(beside("Arm.m", 0.0625)).toEqual([]);
        // Its flange already stops it on the side their heads are on
        expect(beside("Arm.m.back", 0)).toMatchObject([
            {
                severity: "warning",
                message: "Screws <1> and Screws <2> don't hold Bearing in."
            }
        ]);
    });

    it("isn't there in the starting configuration", () => {
        const starts = (parts: object, rest: object = {}) =>
            allOf(load({ ...frame, ...parts }, { ...limits, ...rest })).filter(
                ({ check }) => check === "starting-configuration"
            );
        const [out] = starts({});
        expect(out).toMatchObject({
            severity: "error",
            parts: ["Arm", "Bearing"],
            message:
                "Arm and Bearing are past the frame perimeter in the starting configuration."
        });
        // Folded in by a pose of its own, and still allowed out in the others
        const Arm = {
            ...frame.Arm,
            fixedTo: undefined,
            moves: { type: "slide", axis: "x" }
        };
        const folded = {
            startingPose: "Stowed",
            poses: { Stowed: { Arm: -8 }, Out: { Arm: 2 } }
        };
        expect(starts({ Arm }, folded)).toEqual([]);
        expect(
            starts({ Arm }, { ...folded, startingPose: "Out" })
        ).toMatchObject([{ parts: ["Arm", "Bearing"], pose: "Out" }]);
        expect(() => starts({}, { startingPose: "Gone" })).toThrow(
            "startingPose is Gone, which isn't one of its poses"
        );
        expect(() => starts({}, { shownPose: "Gone" })).toThrow(
            "shownPose is Gone, which isn't one of its poses"
        );
        // A plate bolted flat on the frame is part of what's measured, and so is what barely sticks out of it
        const side = { zAxis: [0, 1, 0], xAxis: [1, 0, 0] };
        const against = {
            Arm: { ...frame.Arm, ...side, at: [1, 4, 3], fixedTo: ["Frame"] }
        };
        expect(starts(against)).toEqual([]);
    });

    it("can hold a middle bearing by what's on its shaft", () => {
        const ends = (middle: object) => {
            const at = (x: number) => ({ ...frame.Arm, at: [9, 0, x] });
            const tube = (from: number, length: number) => ({
                shape: "shaft",
                profile: "round",
                across: 0.75,
                bore: 0.64,
                length,
                material: "polycarbonate",
                on: "Bearing",
                at: [0, 0, from]
            });
            return past({
                Far: at(20.25),
                Other: { ...frame.Bearing, on: "Far.bearing.back" },
                ...middle,
                Below: tube(0.0675, 9.1775),
                Above: tube(9.5675, 10.115)
            });
        };
        const middle = {
            Middle: { ...frame.Arm, at: [9, 0, 9.75] },
            Between: { ...frame.Bearing, on: "Middle.bearing" }
        };
        // Those at its ends still need their own
        expect(ends(middle)).toEqual([
            "bearing-retention Bearing",
            "bearing-retention Other"
        ]);
    });

    it("traps bearings between plates near each other", () => {
        const loose = (apart: number) =>
            past({
                Far: { ...frame.Arm, at: [9, 0, 0.25 + apart] },
                // Both flanges are inside, with a spacer from one to the other
                Other: { ...frame.Bearing, on: "Far.bearing.back" },
                Spacer: {
                    shape: "shaft",
                    profile: "round",
                    across: 0.75,
                    bore: 0.64,
                    length: apart - 0.385,
                    material: "polycarbonate",
                    on: "Bearing",
                    at: [0, 0, 0.0675]
                }
            });
        expect(loose(3)).toEqual([]);
        expect(loose(8)).toEqual([
            "bearing-retention Bearing",
            "bearing-retention Other"
        ]);
    });

    it("leaves a plate's room inside the bumpers", () => {
        const board = (y: number) => ({
            Board: {
                shape: "plate",
                material: "plywood",
                thickness: 0.75,
                corner: 0.125,
                outline: [
                    [-1, 0],
                    [11, 0],
                    [11, 5],
                    [-1, 5]
                ],
                at: [0, y, 0],
                zAxis: [0, 1, 0],
                xAxis: [-1, 0, 0],
                fixedTo: ["Frame"]
            }
        });
        const gaps = (y: number) =>
            past(board(y)).filter((each) => each.startsWith("bumper"));
        expect(gaps(4)).toEqual(["bumper-gap Board"]);
        expect(gaps(4.3)).toEqual([]);
    });
});

describe("a robot's electronics", () => {
    const roles = [
        "battery",
        "main-breaker",
        "power-distribution",
        "robot-controller",
        "radio",
        "signal-light"
    ];
    const nameOf = (role: string) =>
        role.replace(
            /(^|-)(.)/g,
            (_, dash: string, letter: string) =>
                `${dash ? " " : ""}${letter.toUpperCase()}`
        );
    const box = (electrical: string, i: number) => ({
        shape: "box",
        size: [1, 1, 1],
        massLb: 1,
        at: [i * 3, 0, 0],
        fixedTo: ["Battery"],
        electrical
    });
    const core = Object.fromEntries(
        roles.map((role, i) => [nameOf(role), box(role, i)])
    );
    const motor = (kind: string, i: number) => ({
        part: "blockMotors/blockMotor",
        choices: { motor: kind },
        at: [i * 5, 20, 0]
    });
    const main = ["Battery", "Main Breaker", "Power Distribution"];
    const wires = [
        main,
        ["Power Distribution", "Robot Controller", "Signal Light"],
        ["Power Distribution", "Radio"]
    ];
    const electrical = (parts: object, rest: object) =>
        check(load(parts, rest))
            .findings.filter(({ check }) =>
                ["electronics", "wiring", "motor-controller"].includes(check)
            )
            .map(({ message }) => message);
    const robot = { kind: "robot" };

    it("has to be there and have power, on a whole robot", () => {
        expect(electrical(core, { ...robot, wires })).toEqual([]);
        const { Battery, Radio } = core;
        expect(electrical({ Battery, Radio }, robot)).toEqual([
            expect.stringMatching(
                /^The robot has no main breaker, power distribution, robot controller or robot signal light\.$/
            )
        ]);
        expect(electrical({ Battery, Radio }, {})).toEqual([]);
        expect(electrical({ Battery }, { kind: "bumpers" })).toEqual([]);
        expect(electrical(core, { ...robot, wires: [main.slice(1)] })).toEqual([
            expect.stringMatching(/^Battery isn't wired to Main Breaker\.$/),
            expect.stringMatching(
                /^Robot Controller and Radio have no power\.$/
            )
        ]);
    });

    it("lists what's only planned, but not where a wire is routed", () => {
        const { Battery, Radio } = core;
        const at = (y: number, z: number) => ({
            w: { at: [0, y, 0], zAxis: [0, z, 0] }
        });
        const assembly = load(
            {
                Battery: { ...Battery, connectors: at(0.6, 1) },
                Radio: { ...Radio, at: [0, 9, 0], connectors: at(-0.6, -1) },
                Motor: motor("KRAKEN_X60", 1)
            },
            {
                wires: [["Radio", "Battery", "Motor"]],
                cables: {
                    Wire: { wire: "power", from: "Battery.w", to: "Radio.w" }
                }
            }
        );
        expect(wiringOf(assembly)).toMatchObject({
            links: [
                {
                    wire: "power",
                    from: { part: "Battery" },
                    to: { part: "Radio" },
                    parts: ["Wire"]
                },
                {
                    from: { part: "Battery" },
                    to: { part: "Motor" },
                    parts: []
                }
            ],
            mated: [],
            roles: { Battery: "battery", Radio: "radio" }
        });
        expect(wiringOf(load({ Battery }))).toBeUndefined();
    });

    it("has everything designed so far in a mechanism", () => {
        const Motor = motor("NEO", 0);
        const Block = { shape: "box", size: [1, 1, 1], at: [9, 0, 0] };
        const loose = (parts: object, rest: object = robot) =>
            found(parts, rest).filter((each) =>
                each.startsWith("no-mechanism")
            );
        expect(loose({ Motor, Block })).toEqual(["no-mechanism Motor"]);
        expect(loose({ Motor, Block }, {})).toEqual([]);
        const intake = { format: 1, name: "Intake", units: "in" };
        save(
            "Intake.assembly.json",
            JSON.stringify({ ...intake, parts: { Motor } })
        );
        expect(loose({ Intake: { assembly: "Intake.assembly.json" } })).toEqual(
            []
        );
    });

    it("leaves its battery out of its weight, and out of a tool's way", () => {
        const { massGrams } = check(load(core));
        expect(massGrams / 453.592).toBeCloseTo(roles.length - 1, 3);
        const over = (more: object) =>
            found({
                ...JOINT,
                Battery: {
                    shape: "box",
                    size: [6, 6, 1],
                    at: [2, 1, 0.8],
                    massLb: 12,
                    fixedTo: ["Top"],
                    ...more
                }
            }).filter((each) => each.startsWith("tool-access"));
        expect(over({})).not.toEqual([]);
        expect(over({ electrical: "battery" })).toEqual([]);
    });

    it("knows the motor of every detailed one", () => {
        const detailed = Object.keys(library.parts).filter((id) =>
            id.startsWith("motors/")
        );
        expect(Object.keys(OWN_MOTORS)).toEqual(
            expect.arrayContaining(detailed)
        );
    });

    it("has a controller for each motor without its own", () => {
        const parts = {
            ...core,
            Kraken: motor("KRAKEN_X60", 0),
            Neo: motor("NEO", 1),
            Vortex: motor("NEO_VORTEX", 2),
            Max: box("motor-controller", 10)
        };
        const powered = [...wires, ["Power Distribution", "Max"]];
        const messages = (more: string[][]) =>
            electrical(parts, { ...robot, wires: [...powered, ...more] });
        expect(messages([])).toEqual([
            expect.stringMatching(/^Kraken has no power/),
            "Neo has no motor controller.",
            "Vortex has no motor controller."
        ]);
        const kraken = ["Power Distribution", "Kraken"];
        const shared = messages([kraken, ["Max", "Neo"], ["Max", "Vortex"]]);
        expect(shared).toEqual([
            expect.stringMatching(/^Max is wired to more than one motor/)
        ]);
    });
});

it("finds what hangs down from a belly pan, but not button heads or what's on the frame below", () => {
    const pan = (screws: object, nuts: object, up = 1.5) =>
        found(
            {
                Pan: plate({
                    thickness: 0.09,
                    at: [0, 0, up]
                }),
                Hub: {
                    ...plate(),
                    electrical: "power-distribution",
                    massLb: 1,
                    at: [0, 0, up + 0.09]
                },
                Screws: screws,
                Nuts: nuts
            },
            { kind: "drivetrain" }
        ).filter((each) => each.startsWith("pan-snag"));
    const down = [screw("IN_0_75", "Hub.m"), nut("Pan.m.back")] as const;
    expect(pan(...down)).toEqual([
        "pan-snag Screws#1 Nuts#1 Screws#2 Nuts#2 Pan"
    ]);
    expect(pan(screw("IN_0_75", "Pan.m.back"), nut("Hub.m"))).toEqual([]);
    expect(pan(...down, 12)).toEqual([]);
});

it("says how far a block nothing holds is from the holes it's meant for", () => {
    const row = (from: number, count: number, step: number) =>
        Array.from({ length: count }, (_, i) => [from + i * step, 0.5]);
    const block = (holes: number[][], x: number) => {
        const parts = {
            Plate: plate({
                outline: [
                    [0, 0],
                    [8, 0],
                    [8, 2],
                    [0, 2]
                ],
                holes: { m: { at: holes, diameter: 0.201 } }
            }),
            Block: plate({
                at: [x, 0, 0.25],
                outline: [
                    [-2, 0],
                    [2, 0],
                    [2, 1],
                    [-2, 1]
                ],
                holes: {
                    m: {
                        at: [
                            [-1.5, 0.5],
                            [0, 0.5],
                            [1, 0.5]
                        ],
                        diameter: 0.201
                    }
                }
            })
        };
        return allOf(load(parts))
            .filter(({ parts }) => parts.join() === "Block")
            .map(({ message }) => message);
    };
    const met = [
        [2, 0.5],
        [3.5, 0.5],
        [4.5, 0.5]
    ];
    expect(block(met, 4.5)).toContain(
        "Nothing holds Block. Its holes are 1 in off Plate's."
    );
    expect(block(met, 3.5)).toContain("Nothing holds Block.");
    // It fits a grid of holes in many places
    expect(block(row(0.5, 15, 0.5), 3.7)).toContain("Nothing holds Block.");
});

it("notices a bought plate that's on backwards, or has nothing in its holes", () => {
    const [far, close] = [0.25 + 0.118, 0.25];
    const parts = {
        Plate: plate({
            holes: {
                bearing: { at: [[0, 0]], diameter: 0.875 },
                m: {
                    at: [
                        [-0.625, 0],
                        [0.625, 0]
                    ],
                    diameter: 0.201
                }
            }
        }),
        Bearing: {
            part: "bearings/bearing",
            choices: {
                vendor: "GENERIC",
                type: "FLANGED",
                bore: "ROUND",
                size: "IN_3_8",
                dimensions: "OD_0_875_X_0_281",
                seal: "SHIELDED"
            },
            at: [0, 0, close]
        }
    };
    const retainer = (at: number, zAxis: number) => ({
        part: "bearingHats/bearingHat",
        choices: {
            vendor: "WCP",
            plateType: "RETENTION",
            size: "OD_0_875",
            centers: "IN_1_25"
        },
        at: [0, 0, at],
        zAxis: [0, 0, zAxis],
        xAxis: [1, 0, 0]
    });
    const about = (rest: object) =>
        allOf(load({ ...parts, ...rest }))
            .filter((each) => each.parts.includes("Retainer"))
            .map(({ message, fix }) => [message, fix].join(" "));
    const empty = expect.stringContaining(
        "Nothing holds Retainer. Its holes line up with Plate's, but there are no screws in them."
    );
    const backwards = expect.stringContaining(
        "Retainer may be on backwards. Turned over, it clears everything."
    );
    expect(about({ Retainer: retainer(far, -1) })).toEqual(
        expect.arrayContaining([empty, backwards])
    );
    const Retainer = retainer(close, 1);
    expect(about({ Retainer })).toEqual([empty]);
    const { part, choices } = screw("IN_0_625", "Plate");
    const Left = { part, choices, at: [-0.625, 0, far] };
    expect(about({ Retainer, Left }).join()).not.toContain("Nothing holds");
});

describe("how electronics are mounted", () => {
    const names = (parts: object, rest: object = {}) =>
        found(parts, { kind: "robot", ...rest }).filter((each) =>
            /^(battery|upright|imu|signal-light|wire-room)/.test(each)
        );
    const upright = { zAxis: [0, -1, 0], xAxis: [1, 0, 0] };
    const sound = {
        Plate: plate({ at: [-2, -1, 0] }),
        Battery: {
            partNumber: "ES17-12",
            at: [0, 12, 2],
            ...upright,
            fixedTo: ["Plate"]
        },
        Hub: { partNumber: "REV-11-1850", at: [0, 26, 6] },
        Pigeon: {
            shape: "box",
            size: [1.77, 1.77, 0.51],
            massLb: 0.07,
            electrical: "imu",
            at: [0, 0, 1]
        }
    };

    it("finds a battery on end or loose, a hub on edge, and an IMU off to a side", () => {
        expect(names(sound)).toEqual([]);
        const { Battery, Hub, Pigeon } = sound;
        const standing = { zAxis: [0, 0, 1] };
        expect(
            names({ ...sound, Battery: { ...Battery, ...standing } })
        ).toEqual(["battery Battery"]);
        expect(
            names({ ...sound, Battery: { ...Battery, fixedTo: [] } })
        ).toEqual(["battery Battery"]);
        expect(names({ ...sound, Hub: { ...Hub, ...upright } })).toEqual([
            "upright-electronics Hub"
        ]);
        const light = (zAxis: number[]) =>
            names({
                ...sound,
                Light: { partNumber: "am-3583", at: [0, 40, 6], zAxis }
            });
        expect(light([0, 0, 1])).toEqual([]);
        expect(light([1, 0, 0])).toEqual([]);
        expect(light([0, 0, -1])).toEqual(["signal-light Light"]);
        expect(
            names({ ...sound, Pigeon: { ...Pigeon, at: [6, 0, 1] } })
        ).toEqual([]);
        expect(
            names({ ...sound, Pigeon: { ...Pigeon, at: [10, 0, 1] } })
        ).toEqual(["imu Pigeon"]);
        const { Plate } = sound;
        expect(names({ Plate, Battery, Hub })).toEqual(["imu"]);
    });

    it("keeps clear where the hub's wires leave, on both sides", () => {
        const box = (x: number) => ({
            Box: { shape: "box", size: [1, 1, 1], massLb: 1, at: [x, 25, 6] }
        });
        for (const x of [-3, 3]) {
            expect(names({ ...sound, ...box(x) })).toEqual([
                "wire-room Hub Box"
            ]);
        }
        expect(names({ ...sound, ...box(4.3) })).toEqual([]);
    });

    it("says where each power wire goes", () => {
        const [hub] = (
            describeAssembly(load(sound), "start", "Hub") as {
                parts: { terminals?: { id: string }[] }[];
            }
        ).parts;
        expect(hub.terminals?.slice(0, 3)).toMatchObject([
            { id: "batteryPositive" },
            { id: "batteryNegative" },
            { id: "can" }
        ]);
        expect(hub.terminals?.map(({ id }) => id)).toContain("channel23");
        const wired = {
            ...sound,
            Lug: { ...sound.Pigeon, on: "Hub.batteryPositive" }
        };
        const lug = load(wired).placed("start").at(-1)!;
        expect(lug.z[1]).toBeCloseTo(-1);
    });
});

describe("cutting stock", () => {
    const rail = (more: object = {}) => ({
        shape: "tube",
        stock: "WCP-1025",
        length: 10,
        ...more
    });
    const custom = { shape: "tube", material: "aluminum", length: 10 };

    it("gives prepunched tube its holes, and its number in the bill", () => {
        const parts = {
            Rail: rail(),
            Top: plate({ on: "Rail.left2#2", by: "m#1.back" }, 0.201)
        };
        const assembly = load(parts);
        const [made] = assembly.parts;
        expect(made.model).toMatchObject({
            vendor: "WCP",
            partNumber: "WCP-1025"
        });
        // One row on its 1 in faces, and three on its 2 in ones, each 0.5 in
        const count = (name: string) => made.model.connectors.get(name)?.length;
        expect(["top1", "top2", "left1", "left3", "left4"].map(count)).toEqual([
            19,
            undefined,
            19,
            19,
            undefined
        ]);
        expect(billOfMaterials(assembly).stock).toMatchObject([
            { partNumber: "WCP-1025", vendor: "WCP" }
        ]);
    });

    it("gives nut strip its tapped holes, both ways through it", () => {
        const strip = { shape: "nutStrip", stock: "WCP-1553", length: 1.25 };
        const parts = {
            Plate: plate(),
            Strip: { ...strip, on: "Plate.m#1.back", by: "top1#1" },
            Screws: screw("IN_0_75", "Plate.m#1"),
            Side: screw("IN_0_5", "Strip.left1#2")
        };
        const [, made] = load(parts).parts;
        expect(made.model).toMatchObject({
            vendor: "WCP",
            partNumber: "WCP-1553"
        });
        const along = (name: string) =>
            made.model.connectors
                .get(name)
                ?.map(({ origin }) => Number((origin[0] / 25.4).toFixed(3)));
        expect(["top1", "bottom1", "left1", "right1"].map(along)).toEqual([
            [0.25, 0.75],
            [0.25, 0.75],
            [0.5, 1],
            [0.5, 1]
        ]);
        expect(
            fits({ ...parts, Plate: plate({ fixedTo: ["Strip"] }) })
        ).toEqual([]);
        const drilled = { holes: ["top1#1"], diameter: 0.201 };
        const loose = { ...parts, Strip: { ...parts.Strip, drilled } };
        expect(found(loose)).toContain("screw-hold Screws");
        expect(() =>
            load({
                Strip: { ...strip, drilled: { ...drilled, holes: ["top1#9"] } }
            })
        ).toThrow("Strip has no hole top1#9 to drill");
        expect(() => load({ Strip: { ...strip, length: 4 } })).toThrow(
            /only sold 3 in long/
        );
        expect(() => load({ Strip: { ...strip, stock: "nope" } })).toThrow(
            /no nut strip is sold as nope/
        );
    });

    it("can start prepunched tube partway to its first hole", () => {
        const holes = (more: object) => {
            const [{ model }] = load({ Rail: rail(more) }).parts;
            const drawn = model.geometry.holes.map(({ start }) => start[0]);
            const named = model.connectors.get("top1")!;
            expect(Math.min(...drawn)).toBeCloseTo(named[0].origin[0], 3);
            return named.map(({ origin }) => origin[0] / 25.4);
        };
        expect(holes({})[0]).toBeCloseTo(0.5);
        const cut = holes({ length: 10.375, firstHole: 0.1875 });
        expect(cut).toHaveLength(21);
        expect(cut[0]).toBeCloseTo(0.1875);
    });

    it("cuts windows in a tube's faces", () => {
        const size = [2, 1];
        const grams = (windows?: object[]) =>
            load({ Rail: rail({ windows }) }).parts[0].model.massGrams!;
        const one = { face: "+y", at: [5.25, 0], size };
        const whole = grams();
        const near = whole - grams([one]);
        expect(near).toBeGreaterThan(0);
        expect(whole - grams([{ ...one, through: true }])).toBeCloseTo(
            2 * near,
            1
        );
        const both = grams([one, { ...one, face: "-y", corner: 0.125 }]);
        expect(whole - both).toBeGreaterThan(1.8 * near);
        expect(() => grams([{ ...one, face: "top" }])).toThrow(/windows/);
    });

    it("warns where a window in a tube cuts partway through its holes", () => {
        const about = (window: object, more: object = {}) =>
            check(
                load({
                    Rail: rail({
                        windows: [{ face: "+y", corner: 0.125, ...window }],
                        ...more
                    })
                })
            ).findings.filter(({ check }) =>
                /sharp-corner|hole-edge/.test(check)
            );
        const at = [5.25, 0];
        // Its holes are every half inch, and 0.196 in across
        expect(about({ at, size: [1, 0.5] })).toEqual([]);
        // One drilled out for a wrench doesn't make the rest bigger
        const wrench = {
            holes: { wrench: { face: "+y", at: [[1, 0]], diameter: 0.4 } }
        };
        expect(about({ at, size: [1, 0.5] }, wrench)).toEqual([]);
        expect(about({ at, size: [0.5, 0.5] })).toMatchObject([
            {
                check: "sharp-corner",
                message:
                    "Rail has a pocket that cuts partway through its holes, which leaves sharp inside corners."
            }
        ]);
        expect(about({ at, size: [1.2, 0.5] })).toMatchObject([
            { check: "hole-edge" }
        ]);
        expect(about({ at, size: [1, 0.5], corner: 0 })).toMatchObject([
            { message: "Rail has unfilleted corners." }
        ]);
        expect(about({ at, size: [1, 0.5], corner: undefined })).toEqual([]);
    });

    it("asks about custom tube", () => {
        const tubes = (parts: object) =>
            found(parts).filter((each) => each.startsWith("custom-tube"));
        expect(tubes({ Rail: rail() })).toEqual([]);
        const plain = { ...custom, size: [1, 1], wall: 0.125 };
        expect(tubes({ Rail: plain })).toEqual([]);
        const holes = { m: { face: "+z", at: [[1, 0]], diameter: 0.201 } };
        expect(tubes({ Rail: { ...plain, holes } })).toEqual([
            "custom-tube Rail"
        ]);
    });

    it("asks about a tube cut to an odd length", () => {
        const odd = (length: number) =>
            found({ Rail: rail({ length }) }).filter((each) =>
                each.startsWith("tube-length")
            );
        expect(odd(38.375)).toEqual(["tube-length Rail"]);
        // Short by enough to go in between
        for (const length of [38.5, 38, 8.99]) expect(odd(length)).toEqual([]);
    });

    it("asks for a plug where a tube ends at a plate", () => {
        const end = (more: object = {}) => ({
            Rail: rail(),
            End: plate({
                at: [10, -2, -1],
                zAxis: [1, 0, 0],
                xAxis: [0, 1, 0]
            }),
            ...more
        });
        const plugs = (parts: object) =>
            found(parts).filter((each) => each.startsWith("tube-plug"));
        expect(plugs({ Rail: rail() })).toEqual([]);
        expect(plugs(end())).toEqual(["tube-plug Rail End"]);
        const Plug = {
            part: "tubePlugs/tubePlug",
            choices: {
                vendor: "WCP",
                dimensions: "TUBE_2X1",
                wall: "WALL_1_8"
            },
            on: "Rail.end",
            turn: 90
        };
        expect(plugs(end({ Plug }))).toEqual([]);
    });

    it("asks for screws from a plug into its tube and what it's against", () => {
        const plugs = (parts: object) =>
            found({
                Rail: rail(),
                Plug: {
                    part: "tubePlugs/tubePlug",
                    choices: {
                        vendor: "WCP",
                        dimensions: "TUBE_2X1",
                        wall: "WALL_1_8"
                    },
                    on: "Rail.end",
                    turn: 90
                },
                End: plate({
                    at: [10, -2, -1],
                    zAxis: [1, 0, 0],
                    xAxis: [0, 1, 0],
                    holes: { plug: { at: [2, 1], diameter: 0.201 } }
                }),
                ...parts
            }).filter((each) => each.startsWith("loose-plug"));
        const Side = screw("IN_0_5", "Rail.top1#19");
        const Across = screw("IN_0_5", "End.plug");
        const loose = ["loose-plug Plug Rail"];
        expect(plugs({})).toEqual(loose);
        expect(plugs({ Across })).toEqual(loose);
        expect(plugs({ Side })).toEqual(loose);
        expect(plugs({ Side, Across })).toEqual([]);
        // Through a plate, but still only in by the tube's side
        const Strap = plate({
            at: [8, -1, 0.5],
            holes: { side: { at: [1.5, 0.5], diameter: 0.201 } }
        });
        const Through = screw("IN_0_5", "Strap.side");
        expect(plugs({ Strap, Through })).toEqual(loose);
    });

    it("cuts HXL tube, which fits what's made for its bore", () => {
        const { parts } = load({
            Tube: { shape: "shaft", stock: "WCP-2063", length: 47 }
        });
        const [{ model }] = parts;
        // As WCP weighs one: 1.96 lb
        expect(model.massGrams! / 453.59237).toBeCloseTo(1.96, 1);
        expect(
            fits({
                Tube: { shape: "shaft", stock: "WCP-2063", length: 4 },
                Sprocket: {
                    part: "sprockets/sprocket",
                    choices: {
                        vendor: "WCP",
                        chain: "ANSI_25",
                        bore: "HXL",
                        teeth: "T24_ALUMINUM"
                    },
                    at: [0, 0, 2],
                    fixedTo: ["Tube"]
                }
            }).filter((each) => each.startsWith("overlap"))
        ).toEqual([]);
    });

    it("bores and taps each end of a shaft as deep as it says", () => {
        const shaft = {
            shape: "shaft",
            stock: "WCP-0914",
            length: 6,
            bore: 0.201,
            boreDepth: 1,
            tap: "1/4-20"
        };
        const parts = {
            Shaft: shaft,
            Screws: screw("IN_0_5", ["Shaft.start", "Shaft.end"], "QUARTER_20")
        };
        expect(fits(parts)).toEqual([]);
        const [made] = load(parts).parts;
        const { holes } = made.model.geometry;
        const bored = holes.filter(({ radius }) => radius > 2.5);
        expect(
            bored.map(({ start, end }) => [start[2], end[2]].map(Math.round))
        ).toEqual([
            [0, 25],
            [127, 152]
        ]);
    });

    it.each([
        [{ stock: "WCP-9999" }, /no tube is sold as WCP-9999/],
        [{ length: 60 }, /WCP-1025 is only sold 47 in long/],
        [{ size: [1, 1] }, /needs stock, such as WCP-1025, or for custom tube/]
    ])("refuses %o", (changes, message) => {
        expect(() => load({ Rail: rail(changes) })).toThrow(message);
    });
});

describe("a robot that tips", () => {
    it("is asked about, in the pose it's worst in", () => {
        const base = {
            Frame: plate({ at: [-2, -1, 0], holes: undefined }),
            Mast: {
                shape: "box",
                size: [1, 1, 1],
                massLb: 20,
                at: [0, 0, 0.25],
                moves: { type: "slide" }
            }
        };
        const rest = (up: number) => ({
            kind: "robot",
            limits: { frame: ["Frame"] },
            poses: { Raised: { Mast: up } }
        });
        const tips = (up: number) =>
            allOf(load(base, rest(up))).filter(
                (each) => each.check === "balance"
            );
        expect(tips(0.1)).toEqual([]);
        expect(tips(5)).toMatchObject([
            { pose: "Raised", message: "Test can tip over in Raised." }
        ]);
        // Nowhere it's steady enough to drive
        const tall = { ...base, Mast: { ...base.Mast, at: [0, 0, 5] } };
        expect(
            allOf(load(tall, rest(1))).filter(
                ({ check }) => check === "balance"
            )
        ).toMatchObject([
            {
                message:
                    "Test can tip over while it drives, even at its steadiest."
            }
        ]);
    });
});

describe("a robot's layout", () => {
    const box = (size: number[], at: number[], more: object = {}) => ({
        shape: "box",
        size,
        massLb: 1,
        at,
        ...more
    });
    /** Wheels 20 in apart, the floor at their bottoms. */
    const wheels = Object.fromEntries(
        [-10, 10].flatMap((x) =>
            [-10, 10].map((y) => [
                `Wheel ${x + 11} ${y + 11}`,
                box([0.5, 0.5, 4], [x, y, 0])
            ])
        )
    );
    const pan = { Pan: box([20, 20, 0.25], [0, 0, 2]) };
    const of = (check: string, parts: object, rest: object = {}) =>
        allOf(load(parts, { kind: "robot", ...rest })).filter(
            (each) => each.check === check
        );

    it("says what's low, and what a ramp hits", () => {
        const ground = (parts: object, limits?: object) =>
            of("ground-clearance", { ...wheels, ...parts }, { limits });
        expect(ground(pan)).toEqual([]);
        expect(ground({ Skid: box([1, 1, 1], [0, 0, 0.25]) })).toMatchObject([
            { message: "Skid is only 0.25 in off the floor." }
        ]);
        // A flat top bends half as far as a peak
        expect(ground(pan, { ramp: { slope: 15 } })).toEqual([]);
        expect(ground(pan, { ramp: { slope: 15, crest: 30 } })).toMatchObject([
            {
                parts: ["Pan"],
                message:
                    "Pan would hit the field's ramp as the robot drives over it."
            }
        ]);
        const nose = { Nose: box([2, 2, 1], [0, -18, 2.2]) };
        expect(ground(nose, { ramp: { slope: 10 } })).toEqual([]);
        expect(ground(nose, { ramp: { slope: 15 } })).toHaveLength(1);
    });

    it("says when a slide hardly overlaps what it's on", () => {
        const stages = (travel: number) => ({
            Base: box([1, 1, 30], [0, 0, 0]),
            Stage: box([1, 1, 30], [1.25, 0, 1], {
                moves: { type: "slide", range: [0, travel] }
            })
        });
        const overlap = (travel: number) =>
            of("slide-overlap", stages(travel), { kind: "mechanism" });
        expect(overlap(24)).toEqual([]);
        expect(overlap(27)).toMatchObject([
            {
                parts: ["Stage", "Base"],
                message:
                    "Only 2 in of Stage is still in what it slides along at the end of its travel."
            }
        ]);
        expect(overlap(40)).toMatchObject([
            { message: "Stage comes out of what it slides along." }
        ]);
        // A carriage on that stage goes up with it
        const carriage = box([1, 1, 8], [2.5, 0, 2], {
            moves: { type: "slide", range: [0, 46] }
        });
        expect(
            of(
                "slide-overlap",
                { ...stages(24), Carriage: carriage },
                { kind: "mechanism" }
            )
        ).toEqual([]);
    });

    it("says what an elevator's tubes could still do, and what's in the way", () => {
        const stages = (travel: number, more: object = {}) => ({
            Base: box([1, 1, 30], [0, 0, 0]),
            Stage: box([1, 1, 30], [1.25, 0, 0], {
                moves: { type: "slide", range: [0, travel] }
            }),
            ...more
        });
        const unused = (...[travel, more]: Parameters<typeof stages>) =>
            of("unused-travel", stages(travel, more), { kind: "mechanism" });
        expect(unused(24)).toEqual([]);
        expect(unused(18)).toMatchObject([
            {
                parts: ["Stage"],
                message:
                    "Stage leaves 7.5 in of travel unused at the end of its range.",
                fix: expect.stringContaining("nothing is in the way")
            }
        ]);
        const shelf = { Shelf: box([4, 4, 1], [1.25, 0, 50]) };
        expect(unused(18, shelf)).toMatchObject([
            { parts: ["Stage", "Shelf"] }
        ]);
        // A carriage is kept off the bottom of what it's in
        const carriage = (from: number) => ({
            Carriage: box([1, 1, 8], [1.25, 0, from], {
                moves: { type: "slide", range: [0, 21 - from] }
            })
        });
        const carried = (from: number) =>
            of(
                "unused-travel",
                { Base: box([1, 1, 30], [0, 0, 0]), ...carriage(from) },
                { kind: "mechanism" }
            );
        expect(carried(1)).toEqual([]);
        expect(carried(6)).toMatchObject([
            {
                message:
                    "Carriage leaves 6 in of travel unused at the start of its range."
            }
        ]);
    });

    it("says when nothing solid stops what moves", () => {
        const arm = (stops: object) =>
            of("hard-stop", {
                Post: box([1, 1, 4], [0, 0, 0]),
                Arm: box([10, 1, 1], [6, 0, 4.5], {
                    moves: { type: "slide", axis: "z", range: [0, 10] }
                }),
                ...stops
            });
        const low = { Low: box([1, 1, 1], [8, 0, 3.4]) };
        const high = { High: box([1, 1, 1], [8, 0, 15.6]) };
        expect(arm({})).toMatchObject([
            {
                parts: ["Arm"],
                message: "Nothing solid stops Arm at either end of its travel."
            }
        ]);
        expect(arm(low)).toMatchObject([
            { message: "Nothing solid stops Arm at 10 in." }
        ]);
        expect(arm({ ...low, ...high })).toEqual([]);
    });

    it("says when a mechanism's stage has no stop, or a stop has nothing to meet", () => {
        const stops = (more: object) =>
            of(
                "hard-stop",
                {
                    Base: box([1, 1, 30], [0, 0, 0]),
                    Foot: box([4, 1, 1], [1.5, 0, -1]),
                    Stage: box([1, 1, 30], [1.25, 0, 0], {
                        moves: { type: "slide", range: [0, 20] }
                    }),
                    ...more
                },
                { kind: "mechanism" }
            );
        // What stops it can be on another mechanism
        const Arm = box([4, 1, 1], [20, 0, 0], {
            moves: { type: "slide", range: [0, 20] }
        });
        expect(stops({ Arm })).toMatchObject([
            { message: "Nothing solid stops Stage at 20 in." }
        ]);
        const plate = (z: number) => ({
            "Hard Stop Plate": box([3, 1, 0.5], [1.5, 0, z])
        });
        expect(stops(plate(50.2))).toEqual([]);
        expect(stops(plate(53))).toMatchObject([
            { message: "Nothing solid stops Stage at 20 in." },
            {
                parts: ["Hard Stop Plate"],
                message: "Hard Stop Plate never stops anything."
            }
        ]);
        // A carriage tied to the stage stops both where it meets the stage's top
        const tied = (ratio: number) => ({
            moves: { type: "slide", follows: { part: "Stage", ratio } }
        });
        const carriage = (ratio: number) => ({
            "Top Rail": box([1, 1, 1], [2.5, 0, 30], tied(1)),
            Carriage: box([1, 1, 8], [2.5, 0, 1.9], tied(ratio))
        });
        expect(stops(carriage(2))).toEqual([]);
        expect(stops(carriage(1.5))).toMatchObject([
            { message: "Nothing solid stops Stage at 20 in." }
        ]);
    });

    it("says when the battery can't come out", () => {
        const battery = {
            ...wheels,
            ...pan,
            Battery: box([7, 7, 3], [0, 0, 2.3], { electrical: "battery" })
        };
        const walls = Object.fromEntries(
            [
                [5, 0],
                [-5, 0],
                [0, 5],
                [0, -5]
            ].map(([x, y]) => [
                `Wall ${x + 6} ${y + 6}`,
                box([y ? 11 : 1, x ? 11 : 1, 6], [x, y, 2.3])
            ])
        );
        const lid = { Lid: box([12, 12, 0.25], [0, 0, 8.5]) };
        const shut = (parts: object, rest?: object) =>
            of("battery-access", { ...battery, ...parts }, rest);
        expect(shut({})).toEqual([]);
        expect(shut(walls)).toEqual([]);
        expect(shut({ ...walls, ...lid })).toMatchObject([
            {
                message:
                    "Battery can't come out without taking something apart."
            }
        ]);
        // Some pose where it does is enough
        const opens = { ...lid.Lid, moves: { type: "slide", axis: "z" } };
        expect(
            shut({ ...walls, Lid: opens }, { poses: { Open: { Lid: 20 } } })
        ).toEqual([]);
    });
});

describe("parts the operations make", () => {
    const roller = (at: number[], more: object = {}) => ({
        shape: "cylinder",
        diameter: 1,
        length: 1,
        material: "acetal",
        category: "print",
        at,
        fixedTo: ["Base"],
        ...more
    });
    const base = {
        shape: "box",
        size: [1, 1, 1],
        massLb: 1,
        at: [0, -5, 0],
        category: "print"
    };
    const belted = (apart: number, run: object = {}, more: object = {}) =>
        load(
            {
                Base: base,
                Pulley: roller([0, 0, 0]),
                Idler: roller([apart, 0, 0], more)
            },
            {
                runs: {
                    Belt: {
                        type: "belt",
                        size: "5mm HTD",
                        around: ["Pulley", "Idler"],
                        ...run
                    }
                },
                poses: { Out: {} }
            }
        );
    /** Between centers for a belt of 80 teeth, around rollers its band adds 0.57 mm to. */
    const apart = (400 - Math.PI * (25.4 + 2 * 0.5715)) / 2 / 25.4;

    it("draw a belt around its pulleys, and check its length and line", () => {
        const assembly = belted(apart);
        const [{ model, length }] = assembly.runs;
        expect(length).toBeCloseTo(400, 3);
        expect(model.name).toBe("5mm HTD belt, 15 mm wide, 80 teeth");
        const [low, high] = model.geometry.bounds;
        expect(high[0] - low[0]).toBeCloseTo(
            apart * 25.4 + 25.4 + 2 * (0.5715 + 1.16),
            1
        );
        expect(check(assembly).findings).toEqual([]);

        const messages = (each: ReturnType<typeof load>) =>
            check(each).findings.map(({ message }) => message);
        expect(messages(belted(apart, { teeth: 79 }))).toEqual([
            "Belt is too short for where its pulleys are."
        ]);
        expect(
            messages(belted(apart, { teeth: 79, tensioner: "Base" }))
        ).toEqual([]);
        const crooked = { at: [apart, 0, 0.25] };
        expect(messages(belted(apart, {}, crooked))).toEqual([
            "Belt's pulleys don't line up."
        ]);
    });

    it("draw a round cable around its pulleys, through what it's fixed to", () => {
        const roped = (run: object = {}) =>
            load(
                {
                    Base: base,
                    Pulley: roller([0, 0, 0]),
                    Idler: roller([10, 0, 0]),
                    Clamp: {
                        shape: "box",
                        size: [1, 0.5, 0.5],
                        at: [5, 0.55, 0.25],
                        material: "aluminum",
                        fixedTo: ["Base"]
                    }
                },
                {
                    runs: {
                        Rope: {
                            type: "cable",
                            diameter: 0.125,
                            around: ["Pulley", "Idler"],
                            ...run
                        }
                    }
                }
            );
        const [{ model, length }] = roped().runs;
        expect(length / 25.4).toBeCloseTo(20 + Math.PI * 1.125, 3);
        const [low, high] = model.geometry.bounds;
        expect(high[2] - low[2]).toBeCloseTo(0.125 * 25.4, 1);
        const [wider] = roped({ radius: 0.6 }).runs;
        expect(wider.length / 25.4).toBeCloseTo(20 + Math.PI * 1.2, 3);

        const overlaps = (run?: object) =>
            check(roped(run)).findings.filter(
                (each) => each.check === "overlap"
            );
        expect(overlaps().map(({ parts }) => parts)).toEqual([
            ["Clamp", "Rope"]
        ]);
        expect(overlaps({ fixedTo: ["Clamp"] })).toEqual([]);
        expect(() => roped({ fixedTo: ["Missing"] })).toThrow(/isn't a part/);
        expect(() => roped({ diameter: undefined })).toThrow(
            /needs a diameter/
        );
    });

    it("winds a rope onto its spool, anywhere along it", () => {
        const ended = (z: number) =>
            load(
                {
                    Base: base,
                    Post: roller([0, 0, 0], { diameter: 0.25 }),
                    Spool: roller([5, 0, z], { diameter: 0.5, length: 2 })
                },
                {
                    runs: {
                        Rope: {
                            type: "cable",
                            diameter: 0.125,
                            around: ["Post", "Spool"],
                            ends: true
                        }
                    }
                }
            );
        const [{ length }] = ended(-0.5).runs;
        const [post, spool] = [0.25, 0.5].map((across) => across / 2 + 0.0625);
        // The shortest way goes between them
        expect(length / 25.4).toBeCloseTo(
            2 * Math.PI * (post + spool) +
                Math.sqrt(5 ** 2 - (post + spool) ** 2),
            3
        );
        const checks = (z: number) =>
            check(ended(z)).findings.map((each) => each.check);
        expect(checks(-0.5)).toEqual([]);
        expect(checks(2)).toContain("run-fit");
    });

    it("takes a rope through points and around wheels that face different ways", () => {
        const at = (origin: number[], zAxis = [0, 0, 1]) => ({
            at: origin,
            zAxis
        });
        const ended = (run: object) =>
            load(
                {
                    Base: {
                        ...base,
                        connectors: {
                            from: at([0, 5, 1]),
                            under: at([0.2, 0, 1]),
                            side: at([5, -0.2, 1.3], [0, 1, 0]),
                            to: at([5.3, -0.2, 6])
                        }
                    }
                },
                {
                    runs: {
                        Rope: {
                            type: "cable",
                            diameter: 0.125,
                            around: [
                                "Base.from",
                                "Base.under",
                                "Base.side",
                                "Base.to"
                            ],
                            radius: [0, 0.2, 0.3, 0],
                            ends: true,
                            ...run
                        }
                    }
                }
            );
        const inches = (run: object = {}) => ended(run).runs[0].length / 25.4;
        // Straight down, a quarter turn, across, a quarter turn the other way about, and up
        const shortest = 5 + 4.8 + 4.7 + (Math.PI / 2) * (0.2 + 0.3);
        expect(inches()).toBeCloseTo(shortest, 3);
        expect(
            inches({
                ways: ["shortest", "clockwise", "shortest", "shortest"]
            })
        ).toBeGreaterThan(shortest + 0.5);
        const { parts } = describeAssembly(ended({}), "start", "Rope") as {
            parts: { massGrams: number; boundsMm: number[][] }[];
        };
        expect(parts).toHaveLength(1);
        expect(parts[0].boundsMm.map(([, , z]) => z / 25.4)).toEqual([
            expect.closeTo(1 - 0.0625, 2),
            expect.closeTo(6, 2)
        ]);
        expect(parts[0].massGrams).toBeCloseTo(
            Math.PI * (0.0625 * 25.4) ** 2 * shortest * 25.4 * 0.00073,
            0
        );
        expect(() => ended({ radius: [0, 0.2] })).toThrow(/2 radiuses/);
        expect(() => ended({ ways: ["shortest", "shortest"] })).toThrow(
            /2 ways/
        );
    });

    it("cut a belt to length around pulleys, flat on each, when it has ends", () => {
        const pitch = (24 * 5) / 25.4 / (2 * Math.PI);
        const belt = load(
            {
                Base: {
                    ...base,
                    at: [0, 0, 0],
                    connectors: {
                        from: { at: [0, 5, 1] },
                        to: { at: [5, 0, 1] }
                    }
                },
                Pulley: {
                    part: "pulleys/pulley",
                    choices: {
                        vendor: "WCP",
                        belt: "HTD_5MM",
                        bore: "HEX_1_2",
                        teeth: "T24_ALUMINUM",
                        width: "MM_15"
                    },
                    at: [pitch, 0, 1],
                    fixedTo: ["Base"]
                }
            },
            {
                runs: {
                    Belt: {
                        type: "belt",
                        size: "5mm HTD",
                        width: 15 / 25.4,
                        around: ["Base.from", "Pulley", "Base.to"],
                        radius: [0, pitch, 0],
                        ways: ["shortest", "counterclockwise", "shortest"],
                        ends: true
                    }
                }
            }
        );
        const away = 5 - pitch;
        const bend = Math.PI - Math.acos(pitch / away);
        expect(belt.runs[0].length / 25.4).toBeCloseTo(
            5 + bend * pitch + Math.sqrt(away ** 2 - pitch ** 2),
            2
        );
        const { parts } = describeAssembly(belt, "start", "Belt") as {
            parts: { boundsMm: number[][] }[];
        };
        // As wide as the belt along the pulley's axis, in every bend
        const [low, high] = parts[0].boundsMm;
        expect(high[2] - low[2]).toBeCloseTo(15, 1);
        expect(allOf(belt).filter(({ check }) => check === "run-fit")).toEqual(
            []
        );
    });

    it("turns a belt's pulleys by all that slides on it, each the way it goes, when it has ends", () => {
        const pitch = (24 * 5) / 25.4 / (2 * Math.PI);
        const pulley = (at: number[], zAxis = [0, 0, 1]) => ({
            part: "pulleys/pulley",
            choices: {
                vendor: "WCP",
                belt: "HTD_5MM",
                bore: "HEX_1_2",
                teeth: "T24_ALUMINUM",
                width: "MM_15"
            },
            at,
            zAxis,
            fixedTo: ["Base"]
        });
        const slides = { type: "slide", axis: "y" };
        const box = { shape: "box", size: [0.1, 1, 0.1], material: "aluminum" };
        const lift = load(
            {
                Base: {
                    ...base,
                    connectors: { end: { at: [-6, 5, 1] } }
                },
                Stage: { ...box, at: [3, 5, 1], moves: slides },
                Carriage: {
                    ...box,
                    at: [pitch - 3, 0, 0],
                    connectors: { clamp: { at: [0, 0, 0] } },
                    on: "Stage",
                    moves: slides
                },
                Drive: pulley([0, 0, 1]),
                Turned: pulley([-4, 0, 1], [0, 0, -1])
            },
            {
                runs: {
                    Belt: {
                        type: "belt",
                        size: "5mm HTD",
                        width: 15 / 25.4,
                        around: [
                            "Carriage.clamp",
                            "Drive",
                            "Turned",
                            "Base.end"
                        ],
                        radius: [0, pitch, pitch, 0],
                        ways: [
                            "shortest",
                            "clockwise",
                            "clockwise",
                            "shortest"
                        ],
                        fixedTo: ["Carriage"],
                        ends: true
                    }
                }
            }
        );
        const at = lift.placed("start");
        const { trains, spins } = spinsOf(lift);
        expect(trains).toHaveLength(1);
        const [{ mover, also = [] }] = trains;
        /** How far one turns about Z for each inch that something slides. */
        const turnsOf = (name: string, { turns }: { turns: number }) => {
            const i = lift.parts.findIndex(({ id }) => id === name);
            const spin = spins.get(lift.parts[i])!;
            return directionFrom(at[i], spin.axis)[2] * spin.turns * turns;
        };
        expect([mover!, ...also].map(({ index }) => index)).toEqual([0, 1]);
        for (const each of [mover!, ...also]) {
            expect(turnsOf("Drive", each)).toBeCloseTo(1 / pitch, 2);
            expect(turnsOf("Turned", each)).toBeCloseTo(-1 / pitch, 2);
        }
    });

    describe("a cascade elevator's rope", () => {
        /** From the carriage over the stage's pulley, down through a clamp that doesn't move, and back under to the carriage. */
        const cascade = (ratio?: number) => {
            const slides = { type: "slide", axis: "y" };
            return load(
                {
                    Base: {
                        ...base,
                        connectors: { clamp: { at: [1, 11, 0.5] } }
                    },
                    Stage: {
                        shape: "box",
                        size: [0.1, 10, 0.1],
                        at: [0, 5, -3],
                        material: "aluminum",
                        connectors: {
                            high: { at: [0, 5, 3.5] },
                            low: { at: [0, -5, 3.5] }
                        },
                        moves: { ...slides, range: [0, 3] }
                    },
                    Carriage: {
                        shape: "box",
                        size: [0.1, 1, 0.1],
                        // Without a ratio, it's a continuous one's
                        ...(!ratio && { on: "Stage" }),
                        at: ratio ? [-1, 1.5, -1] : [-1, -3.5, 2],
                        material: "aluminum",
                        connectors: {
                            top: { at: [0, 0.5, 1.5] },
                            bottom: { at: [0, -0.5, 1.5] }
                        },
                        moves: {
                            ...slides,
                            ...(ratio
                                ? { follows: { part: "Stage", ratio } }
                                : { range: [0, 2] })
                        }
                    }
                },
                {
                    poses: {
                        Up: { Stage: 3, ...(!ratio && { Carriage: 2 }) }
                    },
                    runs: {
                        Rope: {
                            type: "cable",
                            diameter: 0.125,
                            around: [
                                "Carriage.top",
                                "Stage.high",
                                "Base.clamp",
                                "Stage.low",
                                "Carriage.bottom"
                            ],
                            radius: [0, 1, 0, 1, 0],
                            ends: true,
                            fixedTo: ["Base"]
                        }
                    }
                }
            );
        };

        it("has stages that take turns only where nothing ties them", () => {
            const lifts = ({ motion, places }: Assembly) =>
                liftsOf(motion, places).map((lift) => lift.map(({ id }) => id));
            expect(lifts(cascade(2))).toEqual([]);
            expect(lifts(cascade())).toEqual([["Carriage", "Stage"]]);
        });

        it("says what it goes around, in order", () => {
            const { parts } = toScene(cascade(2), (path) => path);
            expect(parts.find(({ id }) => id === "Rope")!.run).toEqual({
                type: "cable",
                around: ["Carriage", "Stage", "Base", "Stage", "Carriage"]
            });
        });

        it("keeps its length as the carriage goes twice as far, and is drawn where it goes", () => {
            const assembly = cascade(2);
            expect(
                allOf(assembly).filter(
                    (finding) => finding.check === "rope-length"
                )
            ).toEqual([]);
            const topOf = (pose: string) => {
                const { parts } = describeAssembly(assembly, pose, "Rope") as {
                    parts: { boundsMm: number[][] }[];
                };
                return parts[0].boundsMm.map(([, y]) => y / 25.4);
            };
            expect(topOf("start")).toEqual([
                expect.closeTo(-1.0625, 2),
                expect.closeTo(11.0625, 2)
            ]);
            expect(topOf("Up")).toEqual([
                expect.closeTo(1.9375, 2),
                expect.closeTo(14.0625, 2)
            ]);
        });

        it("bends around something wide in more pieces", () => {
            const origin = (x: number, y: number) => ({
                ...WORLD,
                origin: [x, y, 0] as Vec3
            });
            const pieces = (radius: number) =>
                ropePath(
                    [
                        origin(-2 * radius, -radius),
                        origin(0, 0),
                        origin(-2 * radius, radius)
                    ],
                    [0, radius, 0],
                    3
                ).wheels[1].pieces;
            expect(pieces(20)).toBe(12);
            expect(pieces(150)).toBeGreaterThan(18);
        });

        it("finds one that would have to stretch", () => {
            const found = allOf(cascade(1)).filter(
                (finding) => finding.check === "rope-length"
            );
            expect(found).toEqual([
                expect.objectContaining({
                    pose: "Up",
                    message:
                        "Part of Rope, between its clamps, would have to get 3 in longer in Up."
                })
            ]);
        });
    });

    it("joins a chain to the inline tensioner in it, which goes near one end", () => {
        const sprocket = (z: number) => ({
            part: "sprockets/sprocket",
            choices: {
                vendor: "TTB",
                chain: "ANSI_25",
                bore: "HEX_1_2",
                teeth: "T22_ALUMINUM"
            },
            at: [0, 0, z],
            zAxis: [1, 0, 0],
            xAxis: [0, 1, 0],
            fixedTo: ["Base"]
        });
        const chained = (z: number, run: object = {}) =>
            load(
                {
                    Base: base,
                    Low: sprocket(0),
                    High: sprocket(35.6),
                    Tensioner: {
                        part: "tensioners/tensioner",
                        choices: { vendor: "THRIFTYBOT" },
                        at: [0, -0.8783, z],
                        zAxis: [1, 0, 0],
                        xAxis: [0, 0, 1]
                    }
                },
                {
                    runs: {
                        Chain: {
                            type: "chain",
                            around: ["Low", "High"],
                            tensioner: "Tensioner",
                            ...run
                        }
                    }
                }
            );
        const about = (assembly: Assembly) =>
            allOf(assembly)
                .filter(({ check }) =>
                    ["overlap", "tensioner-place"].includes(check)
                )
                .map(({ check }) => check);
        expect(about(chained(30))).toEqual([]);
        expect(about(chained(18))).toEqual(["tensioner-place"]);
        // Drawn past it, as around an idler, the chain would go through it
        expect(about(chained(30, { tensioner: "Base" }))).toEqual(["overlap"]);
    });

    it("ends a chain at each side of a team's own clamp, which slides with it", () => {
        const sprocket = (z: number) => ({
            part: "sprockets/sprocket",
            choices: {
                vendor: "TTB",
                chain: "ANSI_25",
                bore: "HEX_1_2",
                teeth: "T22_ALUMINUM"
            },
            at: [0, 0, z],
            zAxis: [1, 0, 0],
            xAxis: [0, 1, 0],
            fixedTo: ["Base"]
        });
        const pin = (z: number) => ({
            at: [0, 0, z],
            zAxis: [1, 0, 0],
            xAxis: [0, 0, 1]
        });
        const clamped = (away: number, breaks?: string[][]) =>
            load(
                {
                    Base: base,
                    Low: sprocket(0),
                    High: sprocket(36),
                    Clamp: {
                        shape: "box",
                        size: [0.25, 0.25, 2.4],
                        at: [0, away, 18],
                        material: "aluminum",
                        moves: { type: "slide", axis: "z" },
                        connectors: { low: pin(-0.3), high: pin(2.7) }
                    }
                },
                {
                    // The chain is drawn with its gap where the clamp starts
                    poses: { Up: { Clamp: 4 } },
                    runs: {
                        Chain: {
                            type: "chain",
                            around: ["Low", "High"],
                            ...(breaks && { breaks })
                        }
                    }
                }
            );
        const overlaps = (assembly: Assembly) =>
            allOf(assembly).filter(({ check }) => check === "overlap");
        const ends = [["Clamp.low", "Clamp.high"]];
        expect(overlaps(clamped(-0.8783, ends))).toEqual([]);
        expect(overlaps(clamped(-0.8783))).toHaveLength(1);
        expect(() => overlaps(clamped(-3, ends))).toThrow(
            "Chain doesn't go past Clamp.low, where it breaks"
        );
    });

    it("pays a constant force spring's strip out to what its end is on", () => {
        const pulled = (end: number[], run: object = {}) =>
            load(
                {
                    Coil: {
                        part: "elevatorHardware/elevatorHardware",
                        choices: { hardwareType: "SPRING" }
                    },
                    Carriage: {
                        shape: "box",
                        size: [0.25, 0.25, 0.25],
                        at: end,
                        material: "aluminum",
                        moves: { type: "slide", axis: "y" }
                    }
                },
                {
                    poses: { Down: { Carriage: -10 } },
                    runs: {
                        Strip: {
                            type: "spring",
                            around: ["Coil", "Carriage"],
                            ...run
                        }
                    }
                }
            );
        const assembly = pulled([0.95, -5, 0]);
        const [{ length }] = assembly.runs;
        expect(length / 25.4).toBeCloseTo(5.25, 1);
        const stretch = (pose: string) =>
            Math.hypot(...assembly.placed(pose).at(-1)!.x);
        expect(stretch("start")).toBeCloseTo(1, 6);
        expect(stretch("Down")).toBeCloseTo(15.25 / 5.25, 1);
        const { cots } = billOfMaterials(assembly);
        expect(cots.flatMap(({ parts }) => parts)).toEqual(["Coil"]);
        const messages = (each: ReturnType<typeof load>) =>
            check(each)
                .findings.filter((finding) => finding.check === "run-fit")
                .map(({ message }) => message);
        expect(messages(assembly)).toEqual([]);
        expect(messages(pulled([0.95, -5, 1]))).toEqual([
            "Strip doesn't pull straight."
        ]);
        expect(() => pulled([0.2, 0, 0])).toThrow(/is inside Coil/);
        expect(() => pulled([0, 0, 0], { around: ["Coil", "Coil"] })).toThrow();
    });

    it("mount screws in a library part's own holes", () => {
        const { parts } = load({
            Block: {
                part: "elevatorBlocks/elevatorBlock",
                choices: { vendor: "THRIFTYBOT", version: "V2" }
            },
            Screw: { ...screw("IN_0_625", "Block.holes"), on: "Block.holes" },
            Nut: nut("Block.holes.back#2")
        });
        expect(parts.map(({ id }) => id)).toEqual([
            "Block",
            "Screw#1",
            "Screw#2",
            "Screw#3",
            "Screw#4",
            "Nut"
        ]);
    });

    it("draw a belt around printed pulleys", () => {
        const example = join(EXAMPLES, "robot/Roller Frame.assembly.json");
        expect(loader.load(example).runs.map(({ id }) => id)).toEqual([
            "Motor Belt",
            "Roller Belt",
            "Centering/Motor Belt",
            "Centering/Reduction Belt",
            "Centering/Left Outer Belt",
            "Centering/Left Inner Belt",
            "Centering/Right Inner Belt",
            "Centering/Right Outer Belt"
        ]);
    }, 180_000);

    it("go around the pulleys of a printed hub", () => {
        const teeth = { belt: "5mm HTD", beltWidth: 0.354, teeth: 22 };
        const hub = {
            shape: "hub",
            material: "PETG",
            layers: [
                { across: 1.52, length: 0.5 },
                { name: "low", ...teeth },
                { across: 1.52, length: 0.125 },
                { name: "high", ...teeth },
                { across: 1.52, length: 0.125 }
            ],
            bore: { profile: "round", across: 0.44 },
            seats: { across: 0.625, depth: 0.15 }
        };
        const belt = (first: string, second: string) => ({
            type: "belt",
            around: [`Hub.${first}`, `Other.${second}`]
        });
        const parts = { Hub: hub, Other: { ...hub, at: [5.5, 0, 0] } };
        const { runs, parts: all } = load(parts, {
            runs: { Belt: belt("high", "high") }
        });
        expect(runs[0].length).toBeCloseTo(2 * 5.5 * 25.4 + 110, 3);
        const [{ model }] = all;
        const top = model.connectors.get("end")![0].origin[2] / 25.4;
        expect(top).toBeCloseTo(0.5 + 2 * 0.4375 + 2 * 0.125, 2);
        expect(found(parts, { runs: { Belt: belt("low", "high") } })).toContain(
            "run-fit Belt Hub Other"
        );
        expect(() =>
            load(parts, { runs: { Belt: belt("low", "top") } })
        ).toThrow("Other.top, which isn't a part");
    });

    it("move a belt with its pulleys", () => {
        const turn = { moves: { type: "turn" } };
        const { parts, placed } = load(
            {
                Base: { ...base, at: [0, 0, 5], ...turn },
                Pulley: roller([0, 0, 0], { on: "Base" }),
                Idler: roller([apart, 0, 0], { on: "Base" })
            },
            {
                runs: {
                    Belt: {
                        type: "belt",
                        size: "5mm HTD",
                        around: ["Pulley", "Idler"]
                    }
                },
                poses: { Out: { Base: 90 } }
            }
        );
        const at = parts.findIndex(({ id }) => id === "Belt");
        expect(placed("Out")[at].x[1]).toBeCloseTo(1, 6);
    });

    it("make a gear, and space it as any other", () => {
        const gear = (teeth: number, at: number[]) => ({
            shape: "gear",
            teeth,
            pitch: 20,
            thickness: 0.25,
            material: "aluminum",
            bore: { profile: "hex", across: 0.5 },
            at,
            fixedTo: ["Base"]
        });
        const pair = (apart: number) => ({
            Base: { ...base, at: [0, 0, -0.5] },
            Big: gear(40, [0, 0, 0]),
            Small: gear(20, [apart, 0, 0])
        });
        expect(found(pair(1.5))).toEqual([]);
        expect(found(pair(1.4))).toEqual(["gear-spacing Big Small"]);
        const [, { model }] = load(pair(1.5)).parts;
        // Two teeth over the pitch diameter
        expect(model.geometry.bounds[1][0] * 2).toBeCloseTo(42 * 1.27, 0);
    });

    it("make a printed pulley, with a pocket its adapter fits in", () => {
        const pulley = {
            shape: "pulley",
            belt: "5mm HTD",
            beltWidth: 0.354,
            teeth: 22,
            flanges: "small",
            bore: { profile: "hex", across: 0.5 },
            material: "PETG"
        };
        const adapter = {
            shape: "printAdapter",
            adapter: "WCP-1121",
            material: "steel",
            on: "Pulley.adapter",
            fixedTo: ["Pulley"]
        };
        const pocketed = { ...pulley, adapter: "WCP-1121" };
        const at = { Pulley: pocketed, Adapter: adapter };
        expect(found(at)).toEqual([]);
        // Pressed in, it's allowed to overlap
        const loose = { ...adapter, fixedTo: undefined };
        expect(found({ ...at, Adapter: loose })).not.toContain(
            "overlap Pulley Adapter"
        );
        const inside = { ...loose, on: "Pulley", at: [0, 0, 0.09] };
        expect(found({ Pulley: pulley, Adapter: inside })).toContain(
            "overlap Pulley Adapter"
        );

        const [solid] = load({ Pulley: pulley }).parts;
        const assembly = load(at);
        const [cut, insert] = assembly.parts;
        expect(cut.model.massGrams!).toBeLessThan(solid.model.massGrams!);
        expect(insert.model.partNumber).toBe("WCP-1121");
        const { cots } = billOfMaterials(assembly);
        expect(cots.map(({ partNumber }) => partNumber)).toEqual(["WCP-1121"]);
        expect(() =>
            load({ Adapter: { ...adapter, adapter: "WCP-1" } })
        ).toThrow("No 3D print adapter is sold as WCP-1. There are am-5654");
        expect(() =>
            load({ Pulley: { ...pulley, beltWidth: undefined } })
        ).toThrow("needs beltWidth");
    });

    it("bend a plate through three holes, with true arcs for its sides", () => {
        const { parts } = load({
            Plate: {
                shape: "plate",
                material: "PETG",
                thickness: 0.5,
                outline: { wall: 0.2, links: [{ arc: ["m#1", "m#2", "m#3"] }] },
                holes: {
                    m: {
                        at: [
                            [2, 0],
                            [0, 2],
                            [-2, 0]
                        ],
                        diameter: 0.2
                    }
                }
            }
        });
        const [{ model }] = parts;
        // Half a ring from 1.7 to 2.3 in, and a half circle on each end
        const area = (Math.PI / 2) * (2.3 ** 2 - 1.7 ** 2) + Math.PI * 0.3 ** 2;
        const holes = 3 * Math.PI * 0.1 ** 2;
        const volume = (area - holes) * 0.5 * 25.4 ** 3;
        expect(model.massGrams! / (volume * 0.00127)).toBeCloseTo(1, 2);
        const { triangles } = model.geometry.mesh;
        const tops = Array.from(
            { length: triangles.length / 3 },
            (_, i) => Math.hypot(triangles[3 * i], triangles[3 * i + 1]) / 25.4
        );
        expect(Math.max(...tops)).toBeCloseTo(2.3, 3);
    });

    it("draw a plate around its holes, and only those each link has", () => {
        const holes = {
            a: { at: [0, 0], diameter: 0.5 },
            b: {
                at: [
                    [4, 0],
                    [0, 4]
                ],
                diameter: 0.5
            }
        };
        const area = (outline: object) => {
            const { parts } = load({
                Plate: { ...plate({ holes, corner: undefined }), outline }
            });
            const [{ model }] = parts;
            return model.massGrams! / 2.7 / (0.635 * 2.54 ** 2);
        };
        const drilled = 3 * Math.PI * 0.25 ** 2;
        // A triangle, half an inch outside its corners
        const whole = 8 + (8 + Math.sqrt(32)) * 0.5 + Math.PI * 0.25 - drilled;
        expect(area({ wall: 0.25 })).toBeCloseTo(whole, 2);
        const links = [
            ["a", "b#1"],
            ["a", "b#2"]
        ];
        // Two links with round ends, less what both cover, and an inside corner a quarter inch round
        const link = 4 + Math.PI * 0.25;
        const both = 0.25 + (3 * Math.PI) / 16;
        const legs = 2 * link - both + (1 - Math.PI / 4) * 0.0625 - drilled;
        expect(area({ wall: 0.25, links })).toBeCloseTo(legs, 2);
        expect(
            fits({
                Plate: {
                    ...plate({ holes }),
                    outline: { wall: 0.25, links },
                    fixedTo: ["Plate"]
                }
            })
        ).toEqual([]);
        expect(() => area({ wall: 0.25, links: [["a"], ["b"]] })).toThrow(
            /share a hole/
        );
    });

    it("raise bosses from a plate, each with its hole all the way through", () => {
        const mount = plate({
            material: "PETG",
            category: "print",
            corner: undefined,
            outline: { wall: 0.25 },
            holes: { shaft: { at: [0, 0], diameter: 0.5 } },
            bosses: {
                legs: {
                    at: [
                        [2, 0],
                        [0, 2]
                    ],
                    across: 0.6,
                    height: 1,
                    diameter: 0.201
                }
            }
        });
        const { parts } = load({ Mount: mount });
        const { holes, bounds } = parts[0].model.geometry;
        expect(bounds[1][2]).toBeCloseTo(1.25 * 25.4, 2);
        const legs = holes.filter(({ radius }) => radius < 3);
        expect(
            legs.map(({ start, end }) => Math.abs(end[2] - start[2]))
        ).toEqual([
            expect.closeTo(1.25 * 25.4, 2),
            expect.closeTo(1.25 * 25.4, 2)
        ]);
        const screws = {
            Mount: { ...mount, fixedTo: ["Mount"] },
            Screws: { ...screw("IN_1_5", "Mount.legs.back"), at: [0, 0, 0] },
            Nuts: nut("Mount.legs")
        };
        expect(fits(screws)).toEqual([]);
    });

    it("join bosses to a plate that has many holes", () => {
        const at = (radius: number) =>
            [0, 1, 2, 3].map((i) => [
                radius * Math.cos((i * Math.PI) / 2 + 0.3),
                radius * Math.sin((i * Math.PI) / 2 + 0.3)
            ]);
        const mount = plate({
            corner: undefined,
            outline: { wall: 0.3 },
            holes: {
                motor: { at: [0, 0], diameter: 0.76 },
                mounts: { at: at(1), diameter: 0.201 },
                shafts: { at: at(2.2), diameter: 1.125 }
            },
            bosses: {
                legs: { at: at(3.4), across: 0.6, height: 1, diameter: 0.201 }
            }
        });
        const [{ model }] = load({ Mount: mount }).parts;
        expect(model.geometry.holes).toHaveLength(13);
    });

    it("drill a plate's edges, square to them or not", () => {
        const slope = Math.SQRT1_2;
        const bracket = plate({
            material: "PETG",
            category: "print",
            thickness: 1.5,
            corner: undefined,
            outline: [
                [0, 0],
                [3, 0],
                [2, 1],
                [0, 1]
            ],
            holes: undefined,
            drilled: {
                top: {
                    at: [
                        [0.5, 1, 0.5],
                        [0.5, 1, 1]
                    ],
                    zAxis: [0, 1, 0],
                    depth: 1,
                    diameter: 0.201
                },
                slant: {
                    at: [2.5, 0.5, 0.75],
                    zAxis: [slope, slope, 0],
                    depth: 0.4,
                    diameter: 0.159,
                    tap: "#10-32"
                }
            }
        });
        const [{ model }] = load({ Bracket: bracket }).parts;
        const lengths = model.geometry.holes
            .map(({ start, end }) =>
                Math.hypot(...start.map((value, i) => value - end[i]))
            )
            .sort((a, b) => a - b);
        expect(lengths[0] / 25.4).toBeCloseTo(0.4, 1);
        expect(lengths.slice(1).map((each) => each / 25.4)).toEqual([
            expect.closeTo(1, 2),
            expect.closeTo(1, 2)
        ]);
        expect(
            fits({
                Bracket: { ...bracket, fixedTo: ["Bracket"] },
                Screws: screw("IN_1_25", "Bracket.top"),
                Nuts: nut("Bracket.top.back"),
                Set: screw("IN_0_375", "Bracket.slant")
            })
        ).toEqual([]);
        expect(() =>
            load({
                Bracket: {
                    ...bracket,
                    holes: { top: { at: [1, 0.5], diameter: 0.2 } }
                }
            })
        ).toThrow(/two holes named top/);
    });

    it("bend a plate's outline along an arc", () => {
        const holes = {
            ends: {
                at: [
                    [0, 0],
                    [6, 0]
                ],
                diameter: 0.5
            }
        };
        const strip = (link: unknown) =>
            load({
                A: plate({
                    holes,
                    corner: 2,
                    outline: { wall: 0.25, links: [link] }
                })
            }).parts[0].model;
        const bent = strip({ arc: ["ends#1", [3, 2, 0.5], "ends#2"] });
        const [low, high] = bent.geometry.bounds;
        expect(low[1] / 25.4).toBeCloseTo(-0.5, 1);
        expect(high[1] / 25.4).toBeCloseTo(2.5, 1);
        // As wide all the way along as a straight one
        const straight = strip(["ends#1", "ends#2"]);
        const ratio = bent.massGrams! / straight.massGrams!;
        expect(ratio).toBeGreaterThan(1.15);
        expect(ratio).toBeLessThan(1.45);
        expect(() => strip({ arc: ["ends#1", "ends#2"] })).toThrow();
    });

    it("notch a plate where a cutout goes past its edge", () => {
        const mass = (cutouts: object[], corner = 0) =>
            load({ A: plate({ cutouts, corner }) }).parts[0].model.massGrams!;
        const square = (x: number) => ({
            corner: 0,
            outline: [
                [x, 0.5],
                [x + 1, 0.5],
                [x + 1, 1.5],
                [x, 1.5]
            ]
        });
        const lost = (x: number) => mass([]) - mass([square(x)]);
        expect(lost(3.5) / lost(1.5)).toBeCloseTo(0.5, 2);
        // Its corner rounds where it meets the edge too
        const cut =
            mass([square(3.5)]) - mass([{ ...square(3.5), corner: 0.2 }]);
        const inch = lost(1.5);
        // Two corners at the edge come off, and two inside are filled in
        expect(cut / inch).toBeCloseTo(0, 3);
    });

    it("draw a part's decals where it's placed, and send them with its mesh", () => {
        const assembly = load({
            A: { part: "motors/krakenX60" },
            B: { part: "motors/krakenX60", at: [4, 0, 0] }
        });
        const { decals } = posedMesh(assembly, "start");
        expect(decals).toHaveLength(10);
        expect(decals![5].positions[0] - decals![0].positions[0]).toBeCloseTo(
            4 * 0.0254,
            6
        );
        const [{ mesh }] = toScene(assembly, (each) => each).models;
        const [sent] = unpackMeshes(new Uint8Array(packMeshes([mesh!])).buffer);
        expect(sent.decals).toHaveLength(5);
        sent.decals!.forEach(({ image, uvs }, i) => {
            const decal = mesh!.decals![i];
            expect(image).toBe(decal.image);
            const before = new Float32Array(fromBase64(decal.uvs));
            uvs.forEach((value, k) => expect(value).toBeCloseTo(before[k], 4));
        });
    });

    it("see through polycarbonate, and nothing else", () => {
        const seen = (material: string) =>
            posedMesh(load({ A: plate({ material }) }), "start");
        expect(seen("aluminum").highlights).toBeUndefined();
        const { primitives, highlights } = seen("polycarbonate");
        expect(primitives).toEqual([]);
        expect(highlights?.primitives.length).toBeGreaterThan(0);
    });

    it("clear a cutout's corners with dog ears, but for those past its edge", () => {
        const mass = (cutouts: object[]) =>
            load({ A: plate({ cutouts, corner: 0 }) }).parts[0].model
                .massGrams!;
        const ears = (x: number) => {
            const outline = [
                [x, 0.5],
                [x + 1, 0.5],
                [x + 1, 1.5],
                [x, 1.5]
            ];
            return (
                mass([{ outline, corner: 0 }]) -
                mass([{ outline, dogEars: 0.25 }])
            );
        };
        expect(ears(1.5)).toBeGreaterThan(0);
        expect(ears(3.5) / ears(1.5)).toBeCloseTo(0.5, 2);
    });

    it("lighten a plate, keeping its walls", () => {
        const mass = (more: object) =>
            load({ A: plate({ ...more }) }).parts[0].model.massGrams!;
        const lighten = { wall: 0.15, rib: 0.1, spacing: 1 };
        const left = mass({ lighten }) / mass({});
        expect(left).toBeGreaterThan(0.4);
        expect(left).toBeLessThan(0.8);
        expect(() => mass({ lighten: { ...lighten, wall: 0.9 } })).toThrow(
            /A: its walls and ribs leave no room/
        );
        // Each hole gets a tab, which reaches over to a rib where none goes under it
        const squares = { ...lighten, pattern: "squares", tab: 0.1 };
        const diagonal = mass({ lighten: squares }) / mass({});
        expect(diagonal).toBeGreaterThan(0.3);
        expect(diagonal).toBeLessThan(0.8);
        // A tab doesn't bulge past a rib that leaves enough beside its hole
        const along = Math.SQRT1_2 + 0.02;
        const pockets = squarePockets({
            loops: [
                [
                    [-6, -6],
                    [6, -6],
                    [6, 6],
                    [-6, 6]
                ]
            ],
            holes: [{ center: [along, along], radius: 0.06 }],
            wall: 0.4,
            tab: 0.2,
            rib: 0.4,
            corner: 0.125,
            spacing: 2
        });
        expect(pockets.length).toBeGreaterThan(10);
        const isConvex = (loop: Point[]) =>
            loop.every((b, i) => {
                const a = loop.at(i - 1)!;
                const c = loop[(i + 1) % loop.length];
                const turn =
                    (b[0] - a[0]) * (c[1] - b[1]) -
                    (b[1] - a[1]) * (c[0] - b[0]);
                return turn * areaOf(loop) > -1e-9;
            });
        expect(pockets.every(isConvex)).toBe(true);
        // One of its walls cuts a pocket right at its corner
        const pivot = {
            outline: [
                [4.9, 2],
                [4.9, 8.8],
                [-0.4, 9.4],
                [-5.4, 11.4],
                [-8.4, 11.4],
                [-8.4, 8.4],
                [-6.6, 2]
            ],
            holes: {},
            corner: 0.5,
            lighten: { wall: 0.4, rib: 0.25, spacing: 2.5, corner: 0.125 }
        };
        expect(mass(pivot)).toBeLessThan(
            mass({ ...pivot, lighten: undefined }) * 0.8
        );
    });
});

describe("going from blocks to real parts", () => {
    const block = {
        shape: "box",
        size: [4, 2, 2],
        connectors: { output: { at: [0, 0, 2.5] } }
    };
    const tip = { ...block, on: "Gearbox.output" };

    it("counts what's still a mockup, and asks nothing else of it", () => {
        const report = check(load({ Gearbox: block, Tip: tip }));
        expect(report.mockups).toEqual(["Gearbox", "Tip"]);
        expect(report.findings).toEqual([]);
        const sketched = { ...plate({ corner: undefined }), mockup: true };
        expect(
            found({ Plate: sketched, Other: { ...sketched, at: [9, 0, 0] } })
        ).toEqual([]);
    });

    it("keeps what's mounted on one where it was once it's real", () => {
        const real = {
            partNumber: "WCP-0783",
            connectors: block.connectors
        };
        const file = {
            format: 1,
            name: "Gearbox",
            units: "in",
            parts: { Plate: plate() }
        };
        save("gearbox.assembly.json", JSON.stringify(file));
        const assembly = {
            assembly: "gearbox.assembly.json",
            connectors: block.connectors
        };
        for (const gearbox of [block, real, assembly]) {
            const loaded = load({ Gearbox: gearbox, Tip: tip });
            const at = loaded.parts.findIndex(({ id }) => id === "Tip");
            expect(loaded.placed("start")[at].origin[2]).toBeCloseTo(63.5, 6);
        }
    });
});

describe("a file's names", () => {
    const box = { shape: "box", size: [1, 1, 1] };

    it.each(["left-rail", "left rail", "Left_rail ", "Left  Rail"])(
        "can't be %s",
        (name) => {
            expect(() => load({ [name]: box })).toThrow(/like Left Rail/);
        }
    );

    it("can be put in folders, each in one", () => {
        const parts = { "Left Rail": box, Radio: box };
        const inside = (folders: object) => () => load(parts, { folders });
        expect(inside({ Electronics: ["Radio"] })).not.toThrow();
        expect(inside({ Electronics: ["Battery"] })).toThrow(
            /lists Battery, which isn't a part/
        );
        expect(inside({ A: ["Radio"], B: ["Radio"] })).toThrow(
            /Radio is in two folders/
        );
    });
});

it("asks for a robot to be centered on its origin, on the ground", () => {
    const frame = (at: number[]) => ({ Frame: { ...plate(), at } });
    const origin = (at: number[]) =>
        check(
            load(frame(at), {
                kind: "drivetrain",
                limits: { frame: ["Frame"] }
            })
        ).findings.filter(({ check }) => check === "origin");
    expect(origin([-2, -1, 0])).toEqual([]);
    expect(origin([-2, 0, 1])).toMatchObject([
        { inFile: "Move it all by 0, -1, -1" }
    ]);
});

it("answers a check of a big robot with some of each problem, and counts the rest", async () => {
    const box = (at: number[]) => ({ shape: "box", size: [1, 1, 1], at });
    const pairs = Array.from({ length: 50 }, (_, i) => [
        [`Box ${i}`, box([3 * i, 0, 0])],
        [`Lid ${i}`, box([3 * i, 0, 0.5])]
    ]).flat() as [string, object][];
    const file = save(
        "many.assembly.json",
        JSON.stringify({
            format: 1,
            name: "Many",
            units: "in",
            limits: { height: 1 },
            parts: Object.fromEntries(pairs)
        })
    );
    const run = async (...options: string[]) =>
        (await command(["assembly", "check", file, ...options], {
            library,
            viewerPage: () => "",
            loadKernel: () => undefined
        })) as { findings: Finding[]; massUnknown: string[] };
    const all = await run("--all");
    const kinds = (findings: Finding[]) =>
        new Set(findings.map(({ check }) => check));
    const overlaps = ({ findings }: { findings: Finding[] }) =>
        findings.filter(({ check }) => check === "overlap").length;
    expect(all).not.toHaveProperty("notShown");
    expect(overlaps(all)).toBe(50);

    const short = await run();
    expect(short.findings.length).toBeLessThan(20);
    expect(kinds(short.findings)).toEqual(kinds(all.findings));
    expect(short).toMatchObject({
        notShown: { findings: { overlap: 50 - overlaps(short) } }
    });

    const about = await run("--on", "Lid 49");
    expect(about.findings).toMatchObject([{ parts: ["Box 49", "Lid 49"] }]);
    await expect(run("--on", "Lid 50")).rejects.toThrow("No part Lid 50");
});

describe("comments", () => {
    const PNG = Buffer.from("89504e470d0a1a0a", "hex").toString("base64");
    const write = (name: string, parts: object) =>
        save(
            `${name}.assembly.json`,
            JSON.stringify({ format: 1, name, units: "in", parts })
        );
    const run = (...argv: string[]) =>
        command(["assembly", ...argv], {
            library,
            viewerPage: () => "",
            loadKernel: () => undefined
        });
    let robot: string;
    let viewer: Awaited<ReturnType<typeof serveViewer>>;
    const post = (path: string, body: object, origin?: string) => {
        const { origin: own } = new URL(viewer.url);
        return fetch(`${viewer.url}${path}`, {
            method: "POST",
            headers: { origin: origin ?? own },
            body: JSON.stringify(body)
        });
    };
    const comments = async () =>
        (await (
            await fetch(`${viewer.url}comments`)
        ).json()) as PlacedComment[];

    beforeEach(async () => {
        write("grip", { Base: plate() });
        robot = write("bot", {
            Base: plate(),
            Left: { assembly: "grip.assembly.json", at: [0, 0, 5] },
            Right: { assembly: "grip.assembly.json", at: [0, 0, 9] }
        });
        viewer = await serveViewer(loader, robot, "", 0);
    });
    afterEach(() => {
        viewer.close();
        for (const name of ["bot", "grip"]) {
            rmSync(join(folder, `${name}.comments`), {
                recursive: true,
                force: true
            });
        }
    });

    it("go from the team to the AI and back, without changing the design", async () => {
        const design = readFileSync(robot, "utf-8");
        await post("comments", {
            text: "Make this thicker",
            parts: ["Base"],
            pin: [0, 0, 0.1],
            pose: "start",
            moved: { Arm: 40 },
            picture: PNG
        });
        const listed = (await run("comments", robot)) as {
            comments: {
                id: string;
                picture: string;
                parts: string[];
                moved: object;
            }[];
        };
        const [{ id, picture, parts, moved }] = listed.comments;
        expect(parts).toEqual(["Base"]);
        expect(moved).toEqual({ Arm: 40 });
        expect(readFileSync(picture).toString("base64")).toBe(PNG);
        expect(await run("check", robot)).toMatchObject({ openComments: 1 });

        await run("reply", robot, id, "Now 3/8 in", "--resolve");
        expect(await run("comments", robot)).toMatchObject({
            open: 0,
            comments: []
        });
        expect(await comments()).toMatchObject([
            {
                status: "resolved",
                hasPicture: true,
                messages: [
                    { by: "team", text: "Make this thicker" },
                    { by: "ai", text: "Now 3/8 in" }
                ]
            }
        ]);
        await post(`comments/${id}`, { status: "open" });
        expect(await run("check", robot)).toMatchObject({ openComments: 1 });
        expect(readFileSync(robot, "utf-8")).toBe(design);
    });

    it("tell an agent what waits for it, and leave a question to whoever asked", async () => {
        const text = "Why two screws?";
        await post("comments", {
            text,
            parts: ["Left/Base"],
            type: "question"
        });
        interface Listed {
            needReply: number;
            howToAnswer?: object;
            comments: { id: string; type: string; needsReply?: boolean }[];
        }
        const listed = async () => (await run("comments", robot)) as Listed;
        const asked = await listed();
        const [{ id }] = asked.comments;
        expect(asked).toMatchObject({
            needReply: 1,
            howToAnswer: { question: expect.stringContaining("Explain why") },
            comments: [{ type: "question", needsReply: true }]
        });
        expect(Object.keys(asked.howToAnswer!)).toEqual(["question"]);
        await expect(
            run("reply", robot, id, "So it can't turn", "--resolve")
        ).rejects.toThrow("Only the team resolves");
        const only = ["--option", "Three"];
        await expect(run("reply", robot, id, "Or", ...only)).rejects.toThrow(
            "2 to 4"
        );
        await expect(
            run("reply", robot, id, "This", "--on", "Lid")
        ).rejects.toThrow("No part Lid");
        const options = ["--option", "Two", ...only, "--on", "Base"];
        await run("reply", robot, id, "One lets it turn", ...options);
        expect((await comments())[0]).toMatchObject({
            status: "open",
            messages: [{}, { parts: ["Base"], options: ["Two", "Three"] }]
        });
        const answered = await listed();
        expect(answered.needReply).toBe(0);
        expect(answered.howToAnswer).toBeUndefined();
    });

    it("leave a large update to the team to resolve, and not a small fix", async () => {
        const text = "Make it a four-bar";
        for (const type of ["update", "change"]) {
            await post("comments", { text, parts: [], type });
        }
        const idOf = async (type: string) =>
            (await comments()).find((each) => each.type === type)!.id;
        const resolve = async (type: string) =>
            run("reply", robot, await idOf(type), "Done", "--resolve");
        await expect(resolve("update")).rejects.toThrow("Only the team");
        await resolve("change");
        expect(await run("comments", robot)).toMatchObject({
            needReply: 1,
            howToAnswer: { update: expect.any(String) }
        });
    });

    it("show which one an agent is on, until it answers", async () => {
        const grip = "comments?file=grip.assembly.json";
        await post(grip, { text: "Wider", parts: ["Base"] });
        const [{ id }] = await comments();
        const isWorking = async () => (await comments())[0].isWorking;
        expect(await isWorking()).toBeUndefined();
        await run("work-on", robot, id);
        expect(await isWorking()).toBe(true);
        await expect(run("work-on", robot, id)).rejects.toThrow("already");
        await run("work-on", robot, id, "--again");
        await run("reply", robot, id, "Now 3 in", "--resolve");
        expect(await isWorking()).toBeUndefined();
        await expect(run("work-on", robot, id)).rejects.toThrow("resolved");

        await post(`comments/${id}?file=grip.assembly.json`, {
            status: "open"
        });
        const started = new Date(Date.now() - (WORKING_MINUTES + 1) * 60_000);
        writeFileSync(
            join(
                commentsFolder(join(folder, "grip.assembly.json")),
                `${id}.working`
            ),
            started.toISOString()
        );
        expect(await isWorking()).toBeUndefined();
    });

    it("follow a part that's renamed, on an assembly inside too", async () => {
        const grip = "comments?file=grip.assembly.json";
        await post(grip, { text: "Wider", parts: ["Old"], pin: [0, 0, 1] });
        const listed = async () =>
            ((await run("comments", robot)) as { comments: object[] })
                .comments[0];
        expect(await listed()).toMatchObject({ gone: ["Left/Old"] });
        await expect(run("relink", robot, "Left/Old=Left/Lid")).rejects.toThrow(
            "No part Left/Lid"
        );
        await run("relink", robot, "Left/Old=Left/Base");
        const [{ parts, pin }] = await comments();
        expect(parts).toEqual(["Left/Base"]);
        expect(pin).toBeUndefined();
        expect(await listed()).not.toHaveProperty("gone", expect.anything());
    });

    it("saved before they had types are changes to make", async () => {
        const messages = [
            { by: "team", at: new Date().toISOString(), text: "A" }
        ];
        const saved = { format: 1, status: "open", parts: [], messages };
        mkdirSync(commentsFolder(robot));
        const file = join(commentsFolder(robot), "abcdefgh.json");
        writeFileSync(file, JSON.stringify(saved));
        expect((await comments())[0].type).toBe("change");
        await run("reply", robot, "abcdefgh", "Done", "--resolve");
        expect((await comments())[0].status).toBe("resolved");
    });

    it("wake an agent that's listening, once each", async () => {
        const listening = run("listen", robot) as Promise<{
            comments: { file: string; parts: string[] }[];
            next: string;
        }>;
        const grip = "comments?file=grip.assembly.json";
        await post(grip, { text: "Wider", parts: ["Base"] });
        const { comments, next } = await listening;
        expect(comments).toMatchObject([{ parts: ["Left/Base"] }]);
        const [, after] = /--after (\S+)/.exec(next)!;
        const again = ["--after", after, "--minutes", "0.01"];
        expect(await run("listen", robot, ...again)).toMatchObject({
            comments: []
        });
        await expect(run("listen", robot, "--after", "then")).rejects.toThrow(
            "--after"
        );
    });

    it("on an assembly are seen, and answered, from the one it's in", async () => {
        const grip = join(folder, "grip.assembly.json");
        await run("comment", grip, "Is this strong enough?", "--on", "Base");
        const [comment] = await comments();
        expect(comment).toMatchObject({
            file: "grip.assembly.json",
            parts: ["Left/Base"]
        });
        await run("reply", robot, comment.id, "Yes");
        expect((await comments())[0].messages).toHaveLength(2);
        expect(existsSync(commentsFolder(robot))).toBe(false);
        await expect(run("comment", grip, "Hm", "--on", "Lid")).rejects.toThrow(
            "No part Lid"
        );
    });

    it("are written only by the viewer's own page, and only as comments", async () => {
        const comment = { text: "Hello", parts: [] };
        const status = async (response: Promise<Response>) =>
            (await response).status;
        expect(
            await status(post("comments", comment, "http://elsewhere.example"))
        ).toBe(403);
        const refused = [
            post("comments?file=../other.json", comment),
            post("comments", { ...comment, picture: "bm90IGEgcG5n" }),
            post("comments", { ...comment, text: " " }),
            post("comments/abcdefgh", { text: "Hello" })
        ];
        for (const each of refused) expect(await status(each)).toBe(400);
        expect(await status(post("comments/..%2Fbot", comment))).toBe(404);
        expect(await comments()).toEqual([]);
    });
});

describe("what changed between two versions", () => {
    const sceneOf = (parts: object, rest: object = {}) =>
        toScene(load(parts, rest), (path) => path);
    const changed = (before: object, after: object, rest: object = {}) => {
        const scenes = [sceneOf(before, rest), sceneOf(after, rest)] as const;
        return groupChanges(diffScenes(...scenes), ...scenes);
    };
    const kinds = (groups: ReturnType<typeof changed>) =>
        groups.map(({ kind, id, changes }) => [kind, id, changes.length]);
    const at = (x: number) => ({ ...plate(), at: [x, 0, 0] });

    it("says what's new, gone, different and elsewhere, and nothing else", () => {
        const same = plate();
        const groups = changed(
            { Same: same, Gone: at(20), Hole: at(40), Far: at(60) },
            {
                Same: same,
                New: at(80),
                Hole: { ...at(40), ...plate({}, 0.25) },
                Far: at(62)
            }
        );
        expect(kinds(groups)).toEqual([
            ["added", "New", 1],
            ["removed", "Gone", 1],
            ["changed", "Hole", 1],
            ["moved", "Far", 1]
        ]);
        expect(groupMove(groups[3])!.meters).toBeCloseTo(0.0508);
    });

    it("isn't fooled by copies counted again, or a new name", () => {
        const { parts, ...scene } = sceneOf({ A: at(0) });
        const copies = (...along: number[]) => ({
            ...scene,
            parts: along.map((x, i) => ({
                ...parts[0],
                id: `A#${i + 1}`,
                placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, x, 0, 0] }
            }))
        });
        const [gone, ...rest] = diffScenes(copies(0, 1, 2), copies(1, 2));
        expect(rest).toEqual([]);
        expect(gone).toMatchObject({
            kind: "removed",
            before: { id: "A#1" }
        });
        expect(changed({ A: at(0) }, { B: at(0) })).toEqual([]);
    });

    it("says a whole assembly moved, rather than each of its parts", () => {
        save(
            "moving.assembly.json",
            JSON.stringify({
                format: 1,
                name: "Moving",
                units: "in",
                parts: { A: at(0), B: at(20) }
            })
        );
        const arm = (z: number) => ({
            Arm: { assembly: "moving.assembly.json", at: [0, 0, z] }
        });
        const [group, ...rest] = changed(arm(5), arm(6));
        expect(rest).toEqual([]);
        expect(group).toMatchObject({ kind: "moved", id: "Arm" });
        expect(group.changes).toHaveLength(2);
        expect(kinds(changed({ C: at(90) }, { C: at(90), ...arm(5) }))).toEqual(
            [["added", "Arm", 2]]
        );
    });
});

describe("moving", () => {
    const box = { shape: "box", size: [1, 1, 1] };
    const slide = (rest: object = {}) => ({
        ...box,
        moves: { type: "slide", axis: "z", ...rest }
    });
    const turn = { type: "turn", axis: "z" };
    /** Where a part is in the `Out` pose, in inches. */
    const outAt = (assembly: Assembly, id: string) => {
        const i = assembly.parts.findIndex((part) => part.id === id);
        const { origin } = assembly.placed("Out")[i];
        return origin.map((value) => Number((value / 25.4).toFixed(3)));
    };

    it("takes a follower along by its ratio", () => {
        const parts = {
            Stage: slide({ range: [0, 10] }),
            Carriage: slide({ follows: { part: "Stage", ratio: 2 } })
        };
        const assembly = load(parts, { poses: { Out: { Stage: 4 } } });
        expect(outAt(assembly, "Carriage")).toEqual([0, 0, 8]);
        expect(() => load(parts, { poses: { Out: { Carriage: 4 } } })).toThrow(
            "which follows Stage"
        );
        expect(() => load(parts, { poses: { Out: { Stage: 11 } } })).toThrow(
            "its range is 0 to 10"
        );
        const circle = {
            A: slide({ follows: { part: "B", ratio: 1 } }),
            B: slide({ follows: { part: ["C", "A"], ratio: 1 } }),
            C: slide()
        };
        expect(() => load(circle)).toThrow("in a circle");
    });

    it("takes a follower along by how far all that it follows have gone", () => {
        const parts = {
            Middle: slide({ range: [0, 10] }),
            Inner: { on: "Middle", ...slide({ range: [0, 10] }) },
            Spool: slide({ follows: { part: ["Middle", "Inner"], ratio: -2 } })
        };
        const assembly = load(parts, {
            poses: { Out: { Middle: 1, Inner: 4 } }
        });
        expect(outAt(assembly, "Spool")).toEqual([0, 0, -10]);
        const { motion, places } = assembly;
        const drivers = new Mechanism(motion).driversOf(places[2]);
        expect(drivers.map(({ mover }) => mover)).toEqual([0, 1]);
    });

    it("goes only as far as where another part is lets it", () => {
        const limits = [
            { while: { part: "Arm", range: [0, 5] }, range: [-90, 20] }
        ];
        const parts = {
            Arm: slide({ range: [0, 10] }),
            Wrist: { ...box, moves: { ...turn, range: [-90, 100], limits } }
        };
        const { motion } = load(parts, {
            poses: { Out: { Arm: 5, Wrist: 60 } }
        });
        const mechanism = new Mechanism(motion);
        const rangeAt = (index: number, arm: number, wrist: number) =>
            mechanism.rangeIn(
                index,
                mechanism.moveTo({ Arm: arm, Wrist: wrist }).position
            );
        expect(rangeAt(1, 0, 0)).toEqual([-90, 20]);
        expect(rangeAt(1, 6, 0)).toEqual([-90, 100]);
        // Pulled in, the arm stops where the wrist would hit it
        expect(rangeAt(0, 8, 60)).toEqual([5, 10]);
        expect(rangeAt(0, 8, 10)).toEqual([0, 10]);
        expect(() =>
            load(parts, { poses: { Out: { Arm: 4, Wrist: 60 } } })
        ).toThrow("it only goes -90 to 20 while Arm is at 4");
        const missing = {
            Wrist: { ...box, moves: { ...turn, limits } }
        };
        expect(() => load(missing)).toThrow("isn't a part that poses move");
    });

    it("goes as far as the poses take it, unless it has a range", () => {
        const poses = { Out: { A: 4 }, In: { A: -2 } };
        const parts = { A: slide(), B: slide(), C: slide({ range: [-1, 1] }) };
        const { movers } = load(parts, { poses }).motion;
        expect(movers.map(({ range }) => range)).toEqual([
            [-2, 4],
            undefined,
            [-1, 1]
        ]);
    });

    it("keeps a four bar together, and says where it can't go", () => {
        const bars = (end: number[], tip: number[]) => ({
            Crank: { ...box, moves: turn },
            Coupler: {
                ...box,
                on: "Crank",
                at: [0, 3, 0],
                moves: turn,
                connectors: { end: { at: end } }
            },
            Rocker: {
                ...box,
                at: [4, 0, 0],
                moves: turn,
                connectors: { tip: { at: tip } }
            }
        });
        const linkages = {
            Bar: {
                joins: ["Coupler.end", "Rocker.tip"],
                solves: ["Coupler", "Rocker"]
            }
        };
        const poses = { Out: { Crank: 60 } };
        const level = load(bars([4, 0, 0], [0, 3, 0]), { linkages, poses });
        const i = level.parts.findIndex(({ id }) => id === "Coupler");
        expect(outAt(level, "Coupler")).toEqual([-2.598, 1.5, 0]);
        expect(level.placed("Out")[i].x[0]).toBeCloseTo(1, 6);

        const short = bars([4, -2, 0], [0, 1, 0]);
        expect(() => load(short, { linkages, poses })).toThrow(
            "Pose Out goes further than its linkages can"
        );
        expect(() => load(bars([5, 0, 0], [0, 3, 0]), { linkages })).toThrow(
            "Bar's connectors are 1 in apart at the start"
        );
    });

    describe("hanging a robot", () => {
        const piece = { shape: "box", size: [1, 1, 1], gamePiece: true };
        const slide = (axis: string) => ({ type: "slide", axis });
        const rung = (at: number[]) => ({
            ...piece,
            at,
            connectors: { middle: { at: [0, 0, 0], zAxis: [0, 1, 0] } }
        });
        const parts = {
            Low: rung([0, 0, 50]),
            High: rung([-10, 0, 60]),
            Across: { ...piece, moves: slide("x") },
            Up: { ...piece, on: "Across", moves: slide("z") },
            Robot: {
                ...box,
                on: "Up",
                moves: { type: "turn", axis: "y" },
                connectors: { weight: { at: [0, 0, 0] } }
            },
            Hook: {
                ...box,
                on: "Robot",
                at: [3, 0, 4],
                connectors: { tip: { at: [0, 0, 0] } }
            },
            Arm: {
                ...box,
                on: "Robot",
                at: [0, 3, 0],
                moves: { type: "turn", axis: "y" }
            },
            Tube: {
                ...box,
                on: "Arm",
                moves: { ...slide("z"), range: [0, 20] },
                connectors: { tip: { at: [0, 0, 5] } }
            }
        };
        const options = {
            pose: "Hung",
            hook: "Hook.tip",
            on: "Low.middle",
            weight: "Robot.weight"
        };
        const reach = {
            ...options,
            reach: "Tube.tip",
            to: "High.middle",
            by: "Arm,Tube"
        };
        const saved = (rest: object = {}) =>
            save(
                "hang.assembly.json",
                JSON.stringify({
                    format: 1,
                    name: "Hang",
                    units: "in",
                    parts: { ...parts, ...rest }
                })
            );

        it("puts its hook on the rung, and its weight under that", () => {
            const path = saved();
            const { moved } = hang(loader, path, options);
            // A 3, 4, 5 triangle, turned until its long side is upright
            expect(moved.Robot).toBeCloseTo(-36.87, 2);
            expect(moved.Across).toBeCloseTo(0, 2);
            expect(moved.Up).toBeCloseTo(45, 2);
            expect(JSON.parse(readFileSync(path, "utf8"))).toMatchObject({
                poses: { Hung: moved }
            });
        });

        it("reaches the next rung, or says what falls short", () => {
            const path = saved();
            const { moved } = hang(loader, path, reach);
            // From its weight at [0, 45] to [-10, 60], less the tip's own 5
            expect(moved.Tube).toBeCloseTo(Math.hypot(10, 15) - 5, 2);
            const short = saved({
                Tube: { ...parts.Tube, moves: { ...slide("z"), range: [0, 9] } }
            });
            const before = readFileSync(short, "utf8");
            expect(hang(loader, short, reach)).toMatchObject({
                saved: false,
                problems: [
                    "Tube would be at 13.028 in, and only goes from 0 to 9"
                ]
            });
            expect(readFileSync(short, "utf8")).toBe(before);
        });

        it("never counts a field element as the robot's", () => {
            const hangar = loader.load(
                join(ROOT, "fields/2022/Hangar.assembly.json")
            );
            expect(billOfMaterials(hangar)).toEqual(
                billOfMaterials({ ...hangar, parts: [], runs: [] })
            );
        });

        it("refuses a robot that can't go everywhere across the rung", () => {
            const path = saved({ Up: { ...piece, on: "Across" } });
            expect(() => hang(loader, path, options)).toThrow(
                "The robot has to be on parts that slide it across and up"
            );
        });
    });

    describe("an energy chain", () => {
        const chained = (apart: number, travel: number) =>
            load(
                {
                    Base: { ...box, connectors: { top: { at: [0, 0, 1] } } },
                    Mast: {
                        ...slide(),
                        at: [apart, 0, 0],
                        connectors: { top: { at: [0, 0, 1] } }
                    }
                },
                {
                    poses: { Out: { Mast: travel } },
                    energyChains: {
                        Chain: {
                            from: "Base.top",
                            to: "Mast.top",
                            links: 20,
                            pitch: 1,
                            bend: 2,
                            size: [1, 0.5],
                            massLb: 2
                        }
                    }
                }
            );
        const problems = (assembly: Assembly) =>
            allOf(assembly).filter(({ check }) => check === "energy-chain");

        it("rolls around its bend, one length however far it goes", () => {
            const assembly = chained(4, 8);
            expect(problems(assembly)).toEqual([]);
            for (const pose of ["start", "Out"]) {
                const middles = assembly
                    .placed(pose)
                    .slice(2)
                    .map(({ origin, x }) =>
                        origin.map((value, i) => value / 25.4 + x[i] * 0.75)
                    );
                expect(middles).toHaveLength(20);
                const gaps = middles
                    .slice(1)
                    .map((at, i) =>
                        Math.hypot(...at.map((each, k) => each - middles[i][k]))
                    );
                expect(Math.max(...gaps)).toBeCloseTo(1, 1);
                expect(Math.min(...gaps)).toBeGreaterThan(0.95);
                const [first, last] = [middles[0], middles[19]];
                // Its round end is on the connector, and its first pin half its height on
                expect(first[2]).toBeCloseTo(1.75, 1);
                expect(last[0]).toBeCloseTo(4, 3);
                expect(last[2]).toBeCloseTo(pose === "Out" ? 9.75 : 1.75, 1);
            }
        });

        it("goes back over a round to an end that slides inside", () => {
            const rolled = (links: number) =>
                load(
                    {
                        Tube: {
                            ...box,
                            connectors: {
                                top: { at: [0, 0, 4], zAxis: [0, 1, 0] },
                                back: { at: [0, -1, 3] }
                            }
                        },
                        Slide: {
                            ...box,
                            moves: { type: "slide", axis: "y" },
                            connectors: {
                                back: { at: [0, -1, 0], zAxis: [0, -1, 0] }
                            }
                        }
                    },
                    {
                        poses: { Out: { Slide: 20 } },
                        energyChains: {
                            Chain: {
                                from: "Tube.top",
                                to: "Slide.back",
                                over: "Tube.back",
                                links,
                                pitch: 0.5,
                                bend: 1,
                                size: [1, 0.5]
                            }
                        }
                    }
                );
            const assembly = rolled(72);
            expect(problems(assembly)).toEqual([]);
            const pinsIn = (pose: string) =>
                assembly
                    .placed(pose)
                    .slice(2)
                    .map(({ origin, x }) =>
                        origin.map((value, i) => value / 25.4 + x[i] * 0.25)
                    );
            for (const [pose, front] of [
                ["start", 12.5],
                ["Out", 2.5]
            ] as const) {
                const pins = pinsIn(pose);
                const along = pins.map(([, y]) => y);
                const above = pins.filter(([, , z]) => z > 3);
                expect(Math.max(...above.map(([, y]) => y))).toBeCloseTo(
                    front,
                    0
                );
                // Around the back, wherever it's gone to
                expect(Math.min(...along)).toBeCloseTo(-4, 0);
                expect(Math.max(...pins.map(([, , z]) => z))).toBeCloseTo(6, 1);
                expect(pins.at(-1)![2]).toBeCloseTo(0, 0);
            }
            expect(problems(rolled(40))).toMatchObject([
                { message: "Chain is too short in Out." }
            ]);
        });

        it("goes around a guide's two corners, flat between them", () => {
            const assembly = load(
                {
                    Tube: {
                        ...box,
                        connectors: {
                            top: { at: [0, 0, 4], zAxis: [0, 1, 0] },
                            high: { at: [0, -1, 4] },
                            low: { at: [0, -2, 1] }
                        }
                    },
                    Slide: {
                        ...box,
                        moves: { type: "slide", axis: "y" },
                        connectors: {
                            back: { at: [0, -1, 0], zAxis: [0, -1, 0] }
                        }
                    }
                },
                {
                    energyChains: {
                        Chain: {
                            from: "Tube.top",
                            to: "Slide.back",
                            over: ["Tube.high", "Tube.low"],
                            links: 72,
                            pitch: 0.5,
                            bend: 1,
                            size: [1, 0.5]
                        }
                    }
                }
            );
            expect(problems(assembly)).toEqual([]);
            const pins = assembly
                .placed("start")
                .slice(2)
                .map(({ origin, x }) =>
                    origin.map((value, i) => value / 25.4 + x[i] * 0.25)
                );
            const flat = pins.filter(([, , z]) => z > 1.3 && z < 3.7);
            expect(flat.length).toBeGreaterThan(3);
            for (const [, y] of flat) expect(y).toBeCloseTo(-3, 1);
            expect(Math.max(...pins.map(([, , z]) => z))).toBeCloseTo(6, 1);
            expect(pins.at(-1)![2]).toBeCloseTo(0, 0);
        });

        it("is one part to buy and to look at", () => {
            const assembly = chained(4, 8);
            const scene = toScene(assembly, (path) => path);
            expect(scene.parts.map(({ id }) => id)).toEqual([
                "Base",
                "Mast",
                "Chain"
            ]);
            expect(check(assembly).parts).toBe(3);
            const model = scene.models[scene.parts[2].model];
            expect(model.massGrams).toBeCloseTo(907.18, 1);
        });

        it("has to be long enough, and as far across as it bends", () => {
            expect(problems(chained(4, 15))).toMatchObject([
                {
                    parts: ["Chain", "Base", "Mast"],
                    message: "Chain is too short in Out.",
                    fix: "Add 1 link, or start it nearer the middle of the travel."
                }
            ]);
            expect(problems(chained(5, 8))).toMatchObject([
                { message: "Chain's ends are too far apart for how it bends." }
            ]);
        });

        it("is known by its part number", () => {
            const named = (chain: object) =>
                load(
                    {
                        Base: {
                            ...box,
                            connectors: { top: { at: [0, 0, 1] } }
                        },
                        Mast: {
                            ...slide(),
                            at: [2.2047, 0, 0],
                            connectors: { top: { at: [0, 0, 1] } }
                        }
                    },
                    {
                        energyChains: {
                            Chain: {
                                from: "Base.top",
                                to: "Mast.top",
                                links: 20,
                                ...chain
                            }
                        }
                    }
                );
            const assembly = named({ partNumber: "am-4695" });
            expect(problems(assembly)).toEqual([]);
            const [line] = billOfMaterials(assembly).cots;
            expect(line).toMatchObject({
                name: "igus E08-30-028-0 energy chain, 20 links",
                vendor: "AndyMark",
                massGramsEach: 112
            });
            const [, , { model }] = assembly.parts;
            const [low, high] = model.geometry.bounds;
            expect(high.map((each, i) => each - low[i])).toEqual([
                expect.closeTo(39.3, 1),
                expect.closeTo(38.2, 1),
                expect.closeTo(19.3, 1)
            ]);
            expect(() => named({ partNumber: "E08-31-028-0" })).toThrow(
                "no energy chain E08-31-028-0"
            );
            expect(() => named({ partNumber: "am-4695", pitch: 1 })).toThrow(
                "either a partNumber"
            );
            expect(() => named({ pitch: 1 })).toThrow("either a partNumber");
        });

        it("is found where other CAD drew it as one solid", () => {
            // An igus E08-30's height, with one side 12 in long and the other 4 in
            const [bend, half] = [1.1024, 0.38];
            const around = (radius: number) =>
                Array.from({ length: 33 }, (_, i) => {
                    const angle = (i * Math.PI) / 32;
                    return [
                        radius * Math.cos(angle),
                        radius * Math.sin(angle)
                    ] as [number, number];
                });
            const [outer, inner] = [bend + half, bend - half];
            const loopWith = (width: number) => {
                const solids = new Solids();
                const { solid } = makeShape(
                    solids,
                    "Loop",
                    {
                        shape: "plate",
                        thickness: width,
                        outline: [
                            [outer, -12],
                            ...around(outer),
                            [-outer, -4],
                            [-inner, -4],
                            ...around(inner).reverse(),
                            [inner, -12]
                        ]
                    },
                    "in"
                );
                save("Loop.step", solids.step(solid));
                solids.dispose();
                return load({
                    Loop: { step: "Loop.step", at: [0, 0, 5] },
                    Base: { ...box, at: [1, -13, 5] },
                    Mast: { ...box, at: [-1, -5, 5] }
                });
            };
            const drawn = loopWith(1.5);
            expect(findEnergyChains(drawn, "Base,Mast")).toMatchObject({
                energyChains: [
                    {
                        part: "Loop",
                        partNumber: "E08-30-028-0",
                        // 16 in of straight and 3.46 in around, but for its round ends
                        links: 24,
                        ends: [
                            {
                                part: "Base",
                                connector: {
                                    at: [
                                        expect.closeTo(bend - 1, 2),
                                        expect.closeTo(1, 2),
                                        expect.closeTo(0.75, 2)
                                    ],
                                    zAxis: [0, 1, 0]
                                }
                            },
                            { part: "Mast", connector: { zAxis: [0, 1, 0] } }
                        ]
                    }
                ]
            });
            // No chain is sold this wide, so it's something else
            expect(findEnergyChains(loopWith(0.25))).toMatchObject({
                energyChains: []
            });
        });
    });
});

describe("a sequence", () => {
    const along = (x: number) => ({ at: [x, 0, 0], zAxis: [0, 1, 0] });
    const wheel = (x: number, squeeze = 0.25) => ({
        shape: "cylinder",
        diameter: 2,
        length: 2,
        zAxis: [0, 1, 0],
        at: [x, 0, 3 - squeeze],
        acts: { as: "wheel" }
    });
    const Ball = {
        shape: "cylinder",
        diameter: 4,
        length: 2,
        gamePiece: true,
        zAxis: [0, 1, 0]
    };
    const Guide = {
        shape: "box",
        size: [1, 1, 1],
        at: [0, 20, 0],
        connectors: { out: { ...along(8), at: [8, -20, 0] } }
    };
    const through = (at = "Guide.out", more: object = {}) => ({
        Through: {
            piece: "Ball",
            steps: ["start", { pose: "start", at, ...more }]
        }
    });
    const block = { stage: "block" };
    const found = (parts: object, sequences: object = through()) => {
        const { findings, guidance } = check(
            load({ Ball, Guide, ...parts }, { ...block, sequences })
        );
        return [...findings, ...guidance]
            .filter(({ check }) => check.startsWith("piece-"))
            .map(({ check, parts }) => [check, ...parts].join(" "));
    };
    const wheels = {
        First: wheel(0),
        Second: wheel(3),
        Third: wheel(6),
        Fourth: wheel(8.5)
    };

    it("is clear where wheels drive its piece all the way", () => {
        expect(found(wheels)).toEqual([]);
    });

    it("finds where nothing drives its piece", () => {
        expect(found({ First: wheel(0), Fourth: wheel(8.5) })).toEqual([
            expect.stringMatching(/^piece-gap Ball/)
        ]);
    });

    it("finds what its piece hits on the way, and not what it misses", () => {
        const post = (z: number) => ({
            ...wheels,
            Post: { shape: "box", size: [1, 1, 1], at: [4, 0, z] }
        });
        expect(found(post(-2))).toEqual([
            expect.stringMatching(/^piece-path .*Post/)
        ]);
        expect(found(post(-4))).toEqual([]);
    });

    it("finds wheels that squeeze its piece too much, or just miss it", () => {
        const second = (squeeze: number) =>
            found({ ...wheels, Second: wheel(3, squeeze) }).filter((each) =>
                each.startsWith("piece-squeeze")
            );
        expect(second(1.9)).toEqual([expect.stringMatching(/Second/)]);
        expect(second(-0.1)).toEqual([expect.stringMatching(/Second/)]);
        expect(second(0.25)).toEqual([]);
    });

    it("takes its piece around a connector", () => {
        const Axle = {
            shape: "box",
            size: [0.1, 0.1, 0.1],
            at: [4, 20, 0],
            connectors: { axis: { at: [0, -20, 0], zAxis: [0, 1, 0] } }
        };
        const Post = { shape: "box", size: [1, 1, 1], at: [4, 0, 0] };
        const hits = (more: object) =>
            found({ Axle, Post }, through("Guide.out", more)).filter((each) =>
                each.startsWith("piece-path")
            );
        expect(hits({})).toHaveLength(1);
        expect(hits({ around: "Axle.axis" })).toEqual([]);
    });

    it("says what's wrong with one", () => {
        const fails = (steps: unknown[], piece?: string) => () =>
            load({ Ball, Guide }, { sequences: { Through: { piece, steps } } });
        expect(fails(["start", "Gone"])).toThrow(/goes to Gone/);
        expect(fails(["start", "start"], "Guide")).toThrow(/a game piece/);
        expect(fails(["start", { pose: "start", at: "Guide.out" }])).toThrow(
            /needs a piece/
        );
    });

    it("keeps a hook on what it hangs on as the robot moves", () => {
        const slide = (axis: string) => ({
            shape: "box",
            size: [1, 1, 1],
            moves: { type: "slide", axis }
        });
        const parts = {
            Floor: slide("x"),
            Height: { ...slide("z"), on: "Floor" },
            Robot: {
                shape: "box",
                size: [1, 1, 1],
                on: "Height",
                moves: { type: "turn", axis: "y" },
                connectors: { hook: { at: [0, 0, 10] } }
            },
            Rung: {
                shape: "box",
                size: [1, 1, 1],
                gamePiece: true,
                connectors: { middle: { at: [0, 0, 10] } }
            }
        };
        const holds = ["Robot.hook", "Rung.middle"];
        const assembly = load(parts, {
            poses: { Tilted: { Robot: 90, Floor: -10, Height: 10 } },
            sequences: {
                Climb: { steps: ["start", { pose: "Tilted", holds }] }
            }
        });
        const stops = playedStops(assembly, assembly.sequences[0]);
        const halfway = stops[(stops.length - 1) / 2];
        const size = 10 * Math.SQRT1_2;
        expect(halfway.Robot).toBe(45);
        expect(halfway.Floor).toBeCloseTo(-size, 3);
        expect(halfway.Height).toBeCloseTo(10 - size, 3);
    });

    it("is drawn with its piece going along it", () => {
        const assembly = load(
            { Ball, Guide, ...wheels },
            { sequences: through() }
        );
        const scene = toScene(assembly, (path) => path);
        const [{ mover, stops, piece }] = scene.sequences!;
        const xAt = (amount: number) =>
            framesOf(
                scene.parts[0].place!,
                new Mechanism(scene.motion!).moveTo({ [mover]: amount })
                    .position
            )[0].origin[0] / 25.4;
        expect(xAt(0)).toBeCloseTo(0);
        expect(xAt(1.5)).toBeCloseTo(4);
        expect(xAt(stops.at(-1)![mover])).toBeCloseTo(8);
        expect(piece).toMatchObject({
            part: "Ball",
            touching: ["First", "Second", "Third", "Fourth"]
        });
    });
});

describe("a game piece", () => {
    const parts = (at: number) => ({
        Arm: { ...plate({}), moves: { type: "slide" } },
        Wheel: { partNumber: "WCP-1300", at: [0, 0, 4], fixedTo: ["Arm"] },
        Ball: {
            shape: "cylinder",
            diameter: 4,
            length: 2,
            massLb: 1,
            gamePiece: true,
            at: [0, 0, at]
        }
    });

    it("isn't part of the robot", () => {
        const assembly = load(parts(3));
        const report = check(assembly);
        const without = check(
            load({ Arm: parts(3).Arm, Wheel: parts(3).Wheel })
        );
        expect(report.findings).toEqual(without.findings);
        expect(report).toMatchObject({
            parts: 2,
            massGrams: without.massGrams,
            sizeMm: without.sizeMm,
            mockups: []
        });
        const { cots, mockups } = billOfMaterials(assembly);
        expect([cots.length, mockups]).toEqual([1, []]);
        const { category } = toScene(assembly, (path) => path).parts.at(-1)!;
        expect(category).toBe("game-piece");
    });

    it("can press on a bought wheel the library doesn't have", () => {
        const hits = (name: string) => {
            const Wheel = {
                shape: "shaft",
                profile: "round",
                across: 2,
                length: 0.5,
                material: "nylon",
                at: [0, 0, 4],
                buy: { name, vendor: "Any" },
                fixedTo: ["Arm"]
            };
            return check(load({ ...parts(3), Wheel })).findings.filter(
                (each) => each.check === "game-piece"
            ).length;
        };
        expect(hits("Vectored Wheel")).toBe(0);
        expect(hits("Knob")).toBe(1);
    });

    it("can press on wheels, but hit nothing else in any pose", () => {
        const hits = (at: number, up: number) =>
            check(load(parts(at), { poses: { Up: { Arm: up } } }))
                .findings.filter((each) => each.check === "game-piece")
                .map(({ message }) => message);
        expect(hits(3, 0.5)).toEqual([]);
        expect(hits(0, 0.1)).toEqual(["Ball hits Arm."]);
        expect(hits(3, 4)).toEqual(["Ball hits Arm in Up."]);
    });

    it("can go over what it's scored on, but not hit it", () => {
        const pipe = {
            shape: "cylinder",
            diameter: 1.5,
            length: 10,
            gamePiece: true
        };
        const file = { format: 1, name: "Reef", units: "in" };
        save(
            "Reef.assembly.json",
            JSON.stringify({ ...file, parts: { Pipe: pipe, Post: pipe } })
        );
        const Ring = {
            shape: "shaft",
            profile: "round",
            across: 4.5,
            bore: 4,
            length: 2,
            material: "pvc",
            gamePiece: true,
            at: [0, 0, 3]
        };
        const hits = (x: number) =>
            check(
                load({
                    Ring,
                    Reef: { assembly: "Reef.assembly.json", at: [x, 0, 0] }
                })
            ).findings.map(({ message }) => message);
        expect(hits(0)).toEqual([]);
        expect(hits(1.8)).toEqual(["Ring hits Pipe and Post."]);
    });

    it("can be left out of a pose", () => {
        const posed = (poses: object) => load(parts(0), { poses });
        const hits = (poses: object) =>
            check(posed(poses))
                .findings.filter((each) => each.check === "game-piece")
                .map(({ message }) => message);
        const out = { Ball: false };
        expect(hits({ start: out, Up: { Arm: 0.1 } })).toEqual([
            "Ball hits Arm in Up."
        ]);
        expect(hits({ start: out, Up: { Arm: 0.1, ...out } })).toEqual([]);
        const scene = toScene(posed({ start: out }), (path) => path);
        const seen = scene.parts.filter(({ placed }) => placed.start);
        expect(seen.map(({ id }) => id)).toEqual(["Arm", "Wheel"]);
        expect(() => posed({ Up: { Arm: false } })).toThrow(
            "Pose Up leaves out Arm, which isn't a game piece"
        );
        expect(() => posed({ start: { Arm: 1 } })).toThrow(
            "Pose start moves Arm"
        );
    });
});

describe("a wire path", () => {
    const device = (at: number[], out: number[]) => ({
        shape: "box",
        size: [1, 1, 1],
        at: [...at, 0.09],
        connectors: {
            w: {
                at: out.map((each) => each / 2).concat(0.3),
                zAxis: [...out, 0]
            }
        }
    });
    const pan = (more: object = {}) => ({
        shape: "plate",
        material: "aluminum",
        thickness: 0.09,
        outline: [
            [0, 0],
            [20, 0],
            [20, 12],
            [0, 12]
        ],
        ...more
    });
    const power = (from: string, to: string, more: object = {}) => ({
        wire: "power",
        gauge: 12,
        from: `${from}.w`,
        to: `${to}.w`,
        ...more
    });
    const parts = {
        Hub: device([1, 2], [1, 0]),
        Left: device([19, 2], [-1, 0]),
        Right: device([10, 11], [0, -1]),
        Pan: pan()
    };
    const wirePaths = {
        trunk: {
            on: "Pan",
            at: [
                [3, 2],
                [17, 2]
            ]
        },
        branch: {
            on: "Pan",
            at: [
                [8, 2],
                [10, 4],
                [10, 9]
            ]
        }
    };
    const cables = {
        One: power("Hub", "Left"),
        Two: power("Hub", "Right")
    };
    const throughOf = (assembly: Assembly, wire: string) =>
        assembly.file.cables![wire].through;
    const tiesOn = (assembly: Assembly) => {
        const { Pan } = assembly.file.parts;
        return "shape" in Pan && Pan.shape === "plate" ? Pan.ties! : {};
    };
    const problems = (assembly: Assembly) =>
        allOf(assembly)
            .filter(({ check }) => ["wire-route", "overlap"].includes(check))
            .map(({ message }) => message);

    it("ties its wires down along it, and takes each to where it's plugged in", () => {
        const assembly = load(parts, { cables, wirePaths });
        expect(problems(assembly)).toEqual([]);
        expect(throughOf(assembly, "One")).toEqual(
            expect.arrayContaining(["Pan.trunk1", "Pan.trunk4"])
        );
        const branched = throughOf(assembly, "Two")!;
        expect(branched[0]).toBe("Pan.trunk1");
        expect(branched.at(-1)).toMatch(/^Pan\.branch/);
        const along = Object.entries(tiesOn(assembly))
            .filter(([name]) => name.startsWith("trunk"))
            .map(([, { at }]) => at[0][0]);
        along.slice(1).forEach((x, i) => {
            expect(x - along[i]).toBeGreaterThan(1);
            expect(x - along[i]).toBeLessThan(5);
        });
        // One wire's ties are narrower than two's
        const { trunk1, trunk4 } = tiesOn(assembly);
        expect(trunk1.across).toBeGreaterThan(trunk4.across);

        const swapped = load(parts, {
            cables: { One: power("Hub", "Right"), Two: power("Hub", "Left") },
            wirePaths
        });
        expect(throughOf(swapped, "One")).toEqual(branched);
    });

    it("doesn't ask again about what it ties down when its ties move", () => {
        // Too close, so that there's something to accept
        const near = {
            ...parts,
            Far: { ...device([19.5, 11.8], [-1, 0]), at: [19.5, 11.8, 0.05] }
        };
        const overlap = (wires: object) =>
            allOf(load(near, { cables: wires, wirePaths })).find(
                ({ check, parts }) =>
                    check === "overlap" && parts.includes("Pan")
            )!;
        const { state } = overlap(cables);
        expect(state).toBeDefined();
        expect(overlap({ One: power("Hub", "Right") }).state).toBe(state);
    });

    it("only has the ties its wires need, where there's room for their holes", () => {
        const assembly = load(
            {
                ...parts,
                Pan: pan({
                    holes: { screw: { at: [3.15, 2.2], diameter: 0.25 } }
                })
            },
            { cables: { One: cables.One }, wirePaths }
        );
        const ties = tiesOn(assembly);
        expect(
            Object.keys(ties).some((name) => name.startsWith("branch"))
        ).toBe(false);
        expect(ties.trunk1.at[0][0]).toBeGreaterThan(3.3);
    });

    it("can be kept for some wires, which then go nowhere else", () => {
        const assembly = load(parts, {
            cables: { One: cables.One },
            wirePaths: {
                ...wirePaths,
                trunk: { ...wirePaths.trunk, for: ["battery"] }
            }
        });
        expect(problems(assembly)).toEqual(["One has no path near Hub."]);
    });

    it("says which end of a wire it doesn't come near", () => {
        const assembly = load(
            { ...parts, Left: device([19, 11], [-1, 0]) },
            { cables, wirePaths: { trunk: wirePaths.trunk } }
        );
        expect(problems(assembly)).toEqual([
            "One has no path near Left.",
            "Two has no path near Right."
        ]);
    });

    it("leaves wires alone that say where they go", () => {
        const assembly = load(parts, {
            cables: {
                One: power("Hub", "Left", { through: [] }),
                Two: cables.Two
            },
            wirePaths
        });
        expect(throughOf(assembly, "One")).toEqual([]);
    });

    it("goes on over a joint, through what's named on each side", () => {
        const tie = {
            at: [0, 0, 1],
            zAxis: [0, 0, 1],
            tie: { across: 1, thickness: 1 }
        };
        const assembly = load(
            {
                ...parts,
                Carriage: {
                    ...device([19, 8], [-1, 0]),
                    moves: { type: "slide", axis: "z", range: [0, 6] },
                    connectors: {
                        w: { at: [0.5, 0, 0.5], zAxis: [1, 0, 0] },
                        tie
                    }
                },
                Post: {
                    shape: "box",
                    size: [1, 1, 1],
                    at: [19, 5, 0.09],
                    connectors: { tie }
                }
            },
            {
                poses: { Up: { Carriage: 6 } },
                cables: { One: power("Hub", "Carriage") },
                wirePaths: {
                    trunk: wirePaths.trunk,
                    lift: {
                        on: "Pan",
                        at: [[15, 2], [18, 3], "Post.tie", "Carriage.tie"]
                    }
                }
            }
        );
        const through = throughOf(assembly, "One")!;
        expect(through.slice(-2)).toEqual(["Post.tie", "Carriage.tie"]);
        expect(assembly.parts.some(isLoop)).toBe(true);
    });

    it("goes along an imported plate too, with its ties around the ribs", () => {
        const hole = (x: number, y: number) => [
            `x${x}y${y}`,
            { at: [x, y], diameter: 1.5 }
        ];
        // What's left between each two is half an inch wide
        const holes = [5, 9, 13].flatMap((x) => [hole(x, 1), hole(x, 3)]);
        saveStep("Pan.step", pan({ holes: Object.fromEntries(holes) }));
        const assembly = load(
            { ...parts, Pan: { step: "Pan.step" } },
            {
                cables: { One: cables.One },
                wirePaths: { trunk: wirePaths.trunk }
            }
        );
        expect(problems(assembly)).toEqual([]);
        const made = assembly.file.parts.Pan.connectors!;
        const through = throughOf(assembly, "One")!;
        expect(through).toEqual(Object.keys(made).map((tie) => `Pan.${tie}`));
        const around = Object.values(made).filter(({ tie }) => tie);
        expect(around.length).toBeGreaterThan(2);
        for (const { at } of around) {
            const [x, y] = at as number[];
            expect(y).toBe(2);
            expect(
                Math.min(...[5, 9, 13].map((rib) => Math.abs(x - rib)))
            ).toBeLessThan(0.75);
        }

        const { boards, paths, ties, unreached } = wiringOf(assembly)!;
        expect(boards).toMatchObject([{ part: "Pan", isUsed: true }]);
        expect(paths).toMatchObject([
            { id: "trunk", part: "Pan", wires: ["One"] }
        ]);
        expect(ties!.map(({ id }) => id)).toEqual(through);
        expect(unreached).toEqual([]);
        const report = wiringReport(assembly);
        expect(report.on).toMatchObject([
            {
                part: "Pan",
                is: "plate",
                to: [20, 12],
                inTheWay: [
                    { part: "Hub", from: [0.5, 1.5], to: [1.5, 2.5] },
                    { part: "Left" },
                    { part: "Right" }
                ],
                wires: [
                    { wire: "One", at: [1.5, 2], by: "Hub", goesTo: "Left" },
                    { wire: "One", at: [18.5, 2], by: "Left", goesTo: "Hub" }
                ]
            }
        ]);
        expect(() => wiringReport(assembly, ["Hub"])).toThrow(
            "Hub isn't a plate or a tube"
        );
    });

    it("takes a wire up to what it names after its own way", () => {
        const assembly = load(
            {
                ...parts,
                Pan: pan({
                    ties: {
                        last: { at: [[17, 4, 0]], across: 0.5, diameter: 0.19 }
                    }
                })
            },
            {
                cables: {
                    One: power("Hub", "Left", { through: ["...", "Pan.last"] })
                },
                wirePaths: { trunk: wirePaths.trunk }
            }
        );
        const through = throughOf(assembly, "One")!;
        expect(through[0]).toBe("Pan.trunk1");
        expect(through.at(-1)).toBe("Pan.last");
        expect(through).not.toContain("...");
    });

    it("says which wires no path takes all the way", () => {
        const assembly = load(
            { ...parts, Left: device([19, 11], [-1, 0]) },
            {
                cables: { One: cables.One },
                wirePaths: { trunk: wirePaths.trunk }
            }
        );
        expect(wiringReport(assembly).noPathReaches).toEqual(["One"]);
    });

    it("has to be on something that can be drilled, if it has points", () => {
        const at = wirePaths.trunk.at;
        expect(() =>
            load(parts, { cables, wirePaths: { trunk: { at } } })
        ).toThrow("a wire path with points needs the plate or tube they're on");
        expect(() =>
            load(parts, { cables, wirePaths: { trunk: { on: "Hub", at } } })
        ).toThrow("trunk is on Hub, which isn't a plate or a tube");
        expect(() =>
            load(
                {
                    ...parts,
                    Pan: pan({
                        ties: {
                            trunk1: {
                                at: [[5, 5, 0]],
                                across: 0.5,
                                diameter: 0.19
                            }
                        }
                    })
                },
                { cables, wirePaths }
            )
        ).toThrow(
            "trunk ties wires down at Pan.trunk1, which a zip tie already has"
        );
    });
});

describe("a routed wire", () => {
    const end = (x: number, out: number) => ({
        shape: "box",
        size: [1, 1, 1],
        at: [x, 2.5, 0.09],
        connectors: { w: { at: [0.5, 0.5, 0.5], zAxis: [out, 0, 0] } }
    });
    const pan = (ties: object, holes: object = {}) => ({
        shape: "plate",
        material: "aluminum",
        thickness: 0.09,
        outline: [
            [0, 0],
            [20, 0],
            [20, 6],
            [0, 6]
        ],
        holes,
        ties: {
            t: { across: 0.3, diameter: 0.19, ...ties }
        }
    });
    const wired = (ties: object, cable: object = {}) =>
        load(
            { Start: end(0.5, 1), End: end(18.5, -1), Pan: pan(ties) },
            {
                cables: {
                    Wire: {
                        wire: "power",
                        gauge: 12,
                        from: "Start.w",
                        to: "End.w",
                        through: ["Pan.t"],
                        ...cable
                    }
                }
            }
        );
    const about = (assembly: Assembly) =>
        allOf(assembly)
            .filter(({ parts }) => parts.includes("Wire"))
            .map(({ check, parts, message }) =>
                [check, ...parts, message].join(" ")
            );

    it("runs through its zip ties, and is a part of its own", () => {
        const assembly = wired({ at: [[10, 3, 0]] });
        const wire = assembly.parts.find(isCable)!;
        expect(wire.model.name).toMatch(/^12 AWG Power wire, /);
        expect(wire.cable.length / 25.4).toBeGreaterThan(17);
        expect(wire.cable.length / 25.4).toBeLessThan(18.5);
        expect(about(assembly)).toEqual([]);
    });

    it("says where it has no room to bend", () => {
        expect(about(wired({ at: [[1.3, 4.5, 90]] }))[0]).toMatch(
            /^wire-route Wire Wire has (no room to bend|to loop around) between Start and Pan\.$/
        );
    });

    it("lies the way it's going in a tie, whichever way the tie was turned", () => {
        const lineAt = (turn: number) =>
            wired({ at: [[10, 4, turn]] }).parts.find(isCable)!.cable.length;
        expect(lineAt(20)).toBeCloseTo(lineAt(0), 1);
    });

    it("mustn't pass through what it's tied to", () => {
        expect(about(wired({ at: [[10, 3, 0]], under: true }))).toContain(
            "overlap Wire Pan Wire runs through Pan."
        );
    });

    it("shares a zip tie with another wire, side by side", () => {
        const bundled = (across: number) =>
            load(
                {
                    Start: end(0.5, 1),
                    End: end(18.5, -1),
                    Other: { ...end(0.5, 1), at: [0.5, 4.5, 0.09] },
                    Far: { ...end(18.5, -1), at: [18.5, 4.5, 0.09] },
                    Pan: pan({ at: [[10, 3, 0]], across })
                },
                {
                    cables: {
                        Wire: {
                            wire: "power",
                            gauge: 12,
                            from: "Start.w",
                            to: "End.w",
                            through: ["Pan.t"]
                        },
                        Second: {
                            wire: "power",
                            gauge: 12,
                            from: "Other.w",
                            to: "Far.w",
                            through: ["Pan.t"]
                        }
                    }
                }
            );
        const roomy = bundled(0.8);
        const [first, second] = roomy.parts
            .filter(isCable)
            .map(({ cable }) =>
                cable.line.reduce((a, b) =>
                    Math.abs(a[0] - 254) < Math.abs(b[0] - 254) ? a : b
                )
            );
        expect(Math.abs(first[1] - second[1]) / 25.4).toBeCloseTo(0.27, 1);
        expect(
            allOf(roomy).filter(({ parts }) =>
                parts.some((part) => part == "Wire" || part == "Second")
            )
        ).toEqual([]);
        expect(
            allOf(bundled(0.3)).map(({ check, message }) => [check, message])
        ).toContainEqual([
            "wire-route",
            "A zip tie on Pan holds more wires than fit between its holes."
        ]);
    });

    describe("between things that move apart", () => {
        const box = { shape: "box", size: [1, 1, 1], massLb: 1 };
        const carried = (travel: number, more: object, cable: object) =>
            load(
                {
                    Base: {
                        ...box,
                        connectors: {
                            top: { at: [0, 0, 1] },
                            w: { at: [0.5, -0.5, 0.5], zAxis: [0, -1, 0] }
                        }
                    },
                    Mast: {
                        ...box,
                        moves: { type: "slide", axis: "z" },
                        at: [4, 0, 0],
                        connectors: {
                            top: { at: [0, 0, 1] },
                            w: { at: [0.5, -0.5, 0.5], zAxis: [0, -1, 0] }
                        }
                    }
                },
                {
                    poses: { Out: { Mast: travel } },
                    cables: {
                        Wire: {
                            wire: "can",
                            from: "Base.w",
                            to: "Mast.w",
                            ...cable
                        }
                    },
                    ...more
                }
            );
        const said = (assembly: Assembly) =>
            allOf(assembly)
                .filter(({ check }) => check === "wire-route")
                .map(({ message }) => message);

        it("hangs in a loop that's one length however they move", () => {
            const assembly = carried(5, {}, {});
            const loop = assembly.parts
                .map((part, i) => ({ part, i }))
                .filter(({ part }) => isLoop(part));
            expect(loop.length).toBeGreaterThan(8);
            const lengths = ["start", "Out"].map((pose) => {
                const placed = assembly.placed(pose);
                return loop.reduce(
                    (sum, { i }) => sum + Math.hypot(...placed[i].x),
                    0
                );
            });
            expect(lengths[1]).toBeCloseTo(lengths[0], 0);
            expect(said(assembly)).toEqual([]);
        });

        it("says when it has to stretch far with nothing to carry it", () => {
            expect(said(carried(12, {}, {}))[0]).toMatch(
                /^Wire has to stretch [\d.]+ in as the robot moves\.$/
            );
        });

        it("goes in an energy chain, if they all fit", () => {
            const chain = (size: [number, number]) => ({
                energyChains: {
                    Chain: {
                        from: "Base.top",
                        to: "Mast.top",
                        links: 24,
                        pitch: 1,
                        bend: 2,
                        size,
                        massLb: 2
                    }
                }
            });
            const through = { through: ["Chain"] };
            expect(said(carried(12, chain([1, 0.5]), through))).not.toContain(
                "Chain holds more wires than fit."
            );
            expect(said(carried(12, chain([0.12, 0.12]), through))).toContain(
                "Chain holds more wires than fit."
            );
        });
    });

    it("goes through a drilled hole, if it fits", () => {
        const through = (diameter: number) =>
            load(
                {
                    Start: { ...end(0.5, 1), at: [0.5, 2.5, 0.5] },
                    End: { ...end(18.5, -1), at: [18.5, 2.5, 0.5] },
                    Wall: {
                        shape: "tube",
                        size: [1, 2],
                        wall: 0.1,
                        length: 6,
                        at: [10, 0, 1],
                        xAxis: [0, 1, 0],
                        holes: { w: { face: "-y", at: [[3, 0]], diameter } }
                    }
                },
                {
                    cables: {
                        Wire: {
                            wire: "power",
                            gauge: 12,
                            from: "Start.w",
                            to: "End.w",
                            through: ["Wall.w.back", "Wall.w"]
                        }
                    }
                }
            );
        expect(about(through(0.5))).toEqual([]);
        expect(about(through(0.2))).toEqual([
            "wire-route Wire Wire doesn't fit through its hole in Wall."
        ]);
    });

    it("goes through an opening and around a rib that are a part's own connectors", () => {
        const own = (diameter: number) =>
            load(
                {
                    Start: { ...end(0.5, 1), at: [0.5, 2.5, 0.5] },
                    End: { ...end(18.5, -1), at: [18.5, 2.5, 0.5] },
                    Wall: {
                        shape: "tube",
                        size: [1, 2],
                        wall: 0.1,
                        length: 6,
                        at: [10, 0, 1],
                        xAxis: [0, 1, 0],
                        holes: {
                            w: {
                                face: "-y",
                                at: [[3, 0]],
                                diameter: 0.5
                            }
                        },
                        connectors: {
                            grommet: {
                                at: [3, 0, 0],
                                zAxis: [0, 1, 0],
                                hole: { diameter }
                            }
                        }
                    },
                    Rib: {
                        shape: "tube",
                        size: [0.25, 0.25],
                        wall: 0.05,
                        length: 6,
                        at: [4, 2.5, 0.125],
                        connectors: {
                            tie: {
                                at: [2, 0, 0.125],
                                tie: { across: 0.25, thickness: 0.25 }
                            }
                        }
                    }
                },
                {
                    cables: {
                        Wire: {
                            wire: "power",
                            gauge: 12,
                            from: "Start.w",
                            to: "End.w",
                            through: ["Rib.tie", "Wall.grommet"]
                        }
                    }
                }
            );
        expect(about(own(0.5))).toEqual([]);
        expect(about(own(0.2))).toEqual([
            "wire-route Wire Wire doesn't fit through its hole in Wall."
        ]);
    });

    it("ends in a joint that another wire plugs into", () => {
        const joined = (into: object, kind?: string) =>
            load(
                {
                    Start: end(0.5, 1),
                    End: end(18.5, -1),
                    Pan: pan({ at: [[6, 3, 0]] })
                },
                {
                    ...(kind && { kind }),
                    cables: {
                        Wire: {
                            wire: "power",
                            gauge: 12,
                            from: "Start.w",
                            through: ["Pan.t"],
                            joint: "powerpole",
                            slack: 3
                        },
                        ...(into && {
                            Rest: {
                                wire: "power",
                                gauge: 12,
                                from: "End.w",
                                to: "Wire.joint",
                                joint: "powerpole",
                                ...into
                            }
                        })
                    }
                }
            );
        const findings = (assembly: Assembly) =>
            allOf(assembly)
                .filter(({ parts }) =>
                    parts.some((part) => part === "Wire" || part === "Rest")
                )
                .map(({ check, message }) => `${check} ${message}`);
        const mated = joined({});
        const [wire, rest] = mated.parts.filter(isCable);
        // Into the back of each half, which meet 3 in past the tie
        expect(wire.cable.line.at(-1)![0]).toBeCloseTo(9 * 25.4 - 20.6, 1);
        expect(rest.cable.line.at(-1)![0]).toBeCloseTo(9 * 25.4 + 20.6, 1);
        expect(mated.parts.map(({ id }) => id)).toEqual(
            expect.arrayContaining([
                "Wire Anderson Powerpole",
                "Rest Anderson Powerpole"
            ])
        );
        expect(wire.cable.places).toEqual([
            "Start",
            "Pan",
            "its Anderson Powerpole"
        ]);
        expect(findings(mated)).toEqual([]);
        expect(findings(joined({ gauge: 10 }))).toContain(
            "wire-route Rest and Wire don't match where they join."
        );
        expect(findings(joined(undefined as never, "robot"))).toContain(
            "wire-route Nothing plugs into Wire's Anderson Powerpole."
        );
        expect(findings(joined(undefined as never))).toEqual([]);
        expect(wiringOf(joined(undefined as never))!.links).toMatchObject([
            { from: { part: "Start", terminal: "w" }, to: undefined }
        ]);
    });

    it("joins both of a battery's leads in one SB120", () => {
        const lead = (from: string, conductor: string, rest: object) => ({
            wire: "battery",
            gauge: 4,
            conductor,
            joint: "sb120",
            from: `${from}.w`,
            ...rest
        });
        const assembly = load(
            {
                Start: end(0.5, 1),
                Beside: { ...end(0.5, 1), at: [0.5, 1, 0.09] },
                End: end(18.5, -1),
                Far: { ...end(18.5, -1), at: [18.5, 1, 0.09] },
                Pan: {
                    ...pan({ at: [[6, 3, 0]], across: 0.5 }),
                    fixedTo: ["Start", "End"]
                }
            },
            {
                cables: {
                    Wire: lead("Start", "positive", {
                        through: ["Pan.t"],
                        slack: 3
                    }),
                    Return: lead("Beside", "negative", {
                        to: "Wire.joint",
                        beside: true
                    }),
                    Rest: lead("End", "positive", { to: "Wire.joint" }),
                    // Named from a wire that plugs in itself
                    Back: lead("Far", "negative", {
                        to: "Rest.joint",
                        beside: true
                    })
                }
            }
        );
        const ends = new Map(
            assembly.parts
                .filter(isCable)
                .map(({ id, cable }) => [id, cable.line.at(-1)!])
        );
        const joint = 9 * 25.4;
        for (const [id, side] of [
            ["Wire", -1],
            ["Return", -1],
            ["Rest", 1],
            ["Back", 1]
        ] as const) {
            expect(ends.get(id)![0], id).toBeCloseTo(joint + side * 52.4, 1);
        }
        // Each pole's two wires in line, the poles apart
        expect(ends.get("Rest")![1]).toBeCloseTo(ends.get("Wire")![1], 1);
        expect(ends.get("Back")![1]).toBeCloseTo(ends.get("Return")![1], 1);
        expect(
            Math.abs(ends.get("Wire")![1] - ends.get("Return")![1])
        ).toBeCloseTo(24.2, 1);
        const halves = assembly.parts
            .map(({ id }) => id)
            .filter((id) => id.endsWith("SB120"));
        expect(halves).toEqual(["Wire SB120", "Rest SB120"]);
        // Each pole is one wire, from one device to the other
        expect(
            wiringOf(assembly)!.links.map(({ from, to, conductor, parts }) => [
                from.part,
                to?.part,
                conductor,
                parts
            ])
        ).toEqual([
            [
                "Start",
                "End",
                "positive",
                ["Wire", halves[0], "Rest", halves[1]]
            ],
            ["Beside", "Far", "negative", ["Return", "Back"]]
        ]);
        expect(
            allOf(assembly).filter(
                ({ check, parts }) =>
                    check === "loose-part" &&
                    parts.some((part) => halves.includes(part))
            )
        ).toEqual([]);
    });

    it("is tied to a tube's face", () => {
        const assembly = load({
            Rail: {
                shape: "tube",
                size: [1, 2],
                wall: 0.1,
                length: 6,
                ties: {
                    t: {
                        face: "+y",
                        at: [[3, 0, 90]],
                        across: 0.3,
                        diameter: 0.19
                    }
                }
            }
        });
        const rail = assembly.parts[0];
        const [tie] = rail.model.connectors.get("t")!;
        expect(tie.origin.map((each) => each / 25.4)).toEqual([
            expect.closeTo(3, 5),
            expect.closeTo(0.5, 5),
            expect.closeTo(0, 5)
        ]);
        expect(rail.model.connectors.get("tHoles")).toHaveLength(2);
    });
});

describe("a STEP file of a whole assembly", () => {
    const SCREW = {
        part: "fasteners/screw",
        choices: { size: "NO_10_32", length: "IN_0_5" }
    };
    const Plate = {
        shape: "plate",
        outline: [
            [0, 0],
            [4, 0],
            [4, 2],
            [0, 2]
        ],
        thickness: 0.25,
        material: "aluminum"
    };
    let exact: Loader;
    beforeAll(() => {
        exact = new Loader(library, { isDrawn: false, isExact: true });
    });

    const saveAs = (name: string, parts: object, rest: object = {}) =>
        save(
            `${name}.assembly.json`,
            JSON.stringify({ format: 1, name, units: "in", parts, ...rest })
        );
    const exported = (path: string, pose = "start") =>
        exportStep(exact.load(path), path, { pose, out: join(folder, "cad") });
    const imported = (path: string, out: string) =>
        importStep(loader, library, path, {
            out: join(folder, out),
            units: "in",
            isForced: false
        });
    /** The middle of each part's box, in millimeters, however the parts are named. */
    const middles = (path: string, pose = "start") => {
        const assembly = loader.load(path);
        const frames = assembly.placed(pose);
        return assembly.parts
            .map(({ model }, i) => {
                const [low, high] = model.geometry.bounds;
                const middle = low.map(
                    (each, axis) => (each + high[axis]) / 2
                ) as Vec3;
                return pointFrom(frames[i], middle).map((value) =>
                    (Math.round(value * 100) / 100 + 0).toFixed(1)
                );
            })
            .map(String)
            .sort();
    };

    it("gives a pulley made to size its own flanges", () => {
        const flanges = {
            flangeSize: "CUSTOM",
            flangeHeight: "0.12 in",
            flangeWidth: "0.13 in"
        };
        for (const flangeAngle of ["0 deg", "40 deg"]) {
            const { geometry } = loader.modelOf({
                part: "customPulleys/customPulley",
                choices: { ...flanges, teeth: "28", flangeAngle }
            })!;
            const name = "28t 9mm HTD5";
            const [{ record }] = madeToSize(library, { name }, geometry);
            expect(record.values.flangeAngle).toBe(flangeAngle);
        }
    });

    it("writes a rope as one part, as long as it is in that pose", () => {
        const path = saveAs(
            "Roped",
            {
                Post: Plate,
                Slider: {
                    ...Plate,
                    at: [0, 5, 0],
                    moves: { type: "slide", axis: "y" }
                }
            },
            {
                poses: { Out: { Slider: 3 } },
                runs: {
                    Rope: {
                        type: "cable",
                        diameter: 0.125,
                        around: ["Post", "Slider"],
                        radius: [0, 0.5],
                        ends: true
                    }
                }
            }
        );
        const tall = (pose: string) => {
            const { file, parts, notToLength } = exported(path, pose);
            expect(parts).toBe(3);
            expect(notToLength).toBeUndefined();
            imported(file, `Roped ${pose}`);
            const text = readFileSync(file, "utf8");
            expect(text).toContain("Rope");
            return text;
        };
        expect(tall("Out")).not.toBe(tall("start"));
    });

    it("puts back a plate that's nearly the same both ways the right way around", () => {
        const Retainer = {
            part: "bearingHats/bearingHat",
            choices: {
                vendor: "WCP",
                plateType: "RETENTION",
                size: "OD_0_875",
                centers: "IN_1_25"
            }
        };
        const path = saveAs("Retainers", {
            Up: Retainer,
            Down: { ...Retainer, at: [3, 0, 0], zAxis: [0, 0, -1] },
            Side: { ...Retainer, at: [0, 3, 0], zAxis: [1, 0, 0] },
            Tilted: { ...Retainer, at: [3, 3, 0], zAxis: [0, 0.6, 0.8] }
        });
        /** Where each one's wide side is. */
        const wide = (path: string) => {
            const assembly = loader.load(path);
            const frames = assembly.placed("start");
            return assembly.parts
                .flatMap(({ model }, i) =>
                    model.geometry.holes
                        .filter(({ radius }) => radius > 12)
                        .flatMap(({ start, end }) =>
                            [start, end].map((each) =>
                                pointFrom(frames[i], each)
                                    .map((value) => (value + 0).toFixed(1))
                                    .join()
                            )
                        )
                )
                .sort();
        };
        const back = imported(exported(path).file, "Retainers back");
        expect(wide(back.file)).toEqual(wide(path));
    });

    it("comes back as it was, with the library's parts", async () => {
        saveAs("Side", {
            Plate,
            Screw: { ...SCREW, on: "Plate", at: [1, 1, 0.25] }
        });
        const side = { assembly: "Side.assembly.json" };
        const path = saveAs("Frame", {
            Left: side,
            Right: { ...side, at: [0, 5, 1], zAxis: [0, 1, 0] },
            Post: {
                shape: "box",
                size: [1, 1, 6],
                at: [2, 3, 0],
                turn: 30,
                gamePiece: false
            },
            Ball: { shape: "box", size: [9, 9, 9], gamePiece: true }
        });
        const answer = exported(path);
        expect(answer).toMatchObject({ parts: 5, distinct: 3 });

        const read = await readStep(readFileSync(answer.file));
        expect(read.isValid).toBe(true);
        expect(read.bounds[1][2]).toBeCloseTo(6 * 25.4, 3);

        const back = imported(answer.file, "back");
        expect(back).toMatchObject({
            parts: 5,
            fromLibrary: 2,
            asBoxes: [],
            leftOut: []
        });
        // Both sides are one file, as they were
        expect(back.assemblies).toEqual([
            join(folder, "back/Side.assembly.json")
        ]);
        const { parts } = JSON.parse(
            readFileSync(back.assemblies[0], "utf-8")
        ) as { parts: Record<string, object> };
        expect(Object.values(parts)).toContainEqual(
            expect.objectContaining({ part: "fasteners/screw" })
        );
        const isPiece = (middle: string) => middle === "0.0,0.0,114.3";
        expect(middles(back.file)).toEqual(
            middles(path).filter((each) => !isPiece(each))
        );
        expect(() => imported(answer.file, "back")).toThrow("already there");
    });

    it("says it was imported until that's taken out, and is published unchecked", () => {
        const back = imported(
            exported(saveAs("Fresh", { Plate })).file,
            "fresh"
        );
        const { findings } = check(loader.load(back.file));
        expect(findings.map((finding) => finding.check)).toContain("imported");
        const { manifest } = buildRobot(
            new Loader(library),
            back.file,
            uncheckedReport
        );
        expect(manifest.isImported).toBe(true);
    });

    it("knows a device by its outline, or as an assembly of its pieces", () => {
        const motor = loader.modelOf({
            part: "blockMotors/blockMotor",
            choices: { motor: "FALCON_500_V1_V2" }
        })!;
        const [low, high] = motor.geometry.bounds.map((corner) =>
            corner.map((each) => each / 25.4)
        );
        const across = high[1] - low[1];
        const size = (from: number, to: number) => ({
            shape: "cylinder",
            diameter: across,
            length: to - from
        });
        const middle = (low[2] + high[2]) / 2;
        saveAs("Falcon 500 Motor 217-6515", {
            Back: size(low[2], middle),
            Front: { ...size(middle, high[2]), at: [0, 0, middle - low[2]] }
        });
        const path = saveAs("Drive", {
            "Simplified Falcon 500 Motor": size(low[2], high[2]),
            Motor: {
                assembly: "Falcon 500 Motor 217-6515.assembly.json",
                at: [9, 0, 0]
            }
        });
        const back = imported(exported(path).file, "motors");
        expect(back).toMatchObject({ parts: 2, fromLibrary: 2 });
    });

    it("knows pulleys made to order, and belts to buy", () => {
        const pulley = (teeth: string, at: number[]) => ({
            part: "customPulleys/customPulley",
            choices: { teeth, boreType: "HEX_1_2_IN" },
            at
        });
        const from = saveAs(
            "Drive Belt",
            {
                Pulley: pulley("28", [0, 0, 0]),
                "Other Pulley": pulley("28", [3, 0, 0])
            },
            {
                runs: {
                    "59t HTD Belt": {
                        type: "belt",
                        around: ["Pulley", "Other Pulley"]
                    }
                }
            }
        );
        const { file } = exported(from);
        const back = imported(file, "drive-belt");
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(Object.values(parts)).toMatchObject([
            {
                part: "customPulleys/customPulley",
                choices: { teeth: "28", beltWidth: "_9_MM" }
            },
            { part: "customPulleys/customPulley" },
            { buy: { name: "59T 5mm HTD Belt, 9 mm wide" } }
        ]);
    });

    it("puts a device's loose pieces back together, and leaves one that others name", () => {
        const { geometry } = loader.modelOf({
            part: "sensors/pigeon",
            choices: {}
        })!;
        const [low, high] = geometry.bounds.map((corner) =>
            corner.map((each) => each / 25.4)
        );
        const size = low.map((each, i) => high[i] - each);
        const slab = (share: number, at: number[]) => ({
            shape: "box",
            size: [size[0], size[1], size[2] * share],
            at
        });
        const loose = {
            "Pigeon PCB": slab(0.4, [0, 0, 0]),
            "Top Housing": slab(0.6, [0, 0, size[2] * 0.4]),
            Far: slab(0.3, [20, 0, 0])
        };
        const { file } = exported(saveAs("Loose", loose));
        const back = imported(file, "loose");
        const { fits } = swaps(loader, library, back.file, {
            isApplied: true
        });
        expect(fits).toMatchObject([
            {
                parts: ["Pigeon PCB", "Top Housing"],
                to: { part: "sensors/pigeon" },
                isInPieces: true
            }
        ]);
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(Object.keys(parts)).toEqual(["Pigeon PCB", "Far"]);

        const named = imported(file, "loose-named");
        const text = readFileSync(named.file, "utf-8");
        writeFileSync(
            named.file,
            text.replace(
                /"parts": \{/,
                `$& "Post": {"shape": "box", "size": [1, 1, 1], "on": "Top Housing"},`
            )
        );
        expect(
            swaps(loader, library, named.file, { isApplied: true }).left
        ).toEqual(["Pigeon PCB"]);
    });

    it("lists the parts to swap, and swaps them where they are", () => {
        const from = saveAs("Kit", {
            Plate,
            Screw: { ...SCREW, on: "Plate", at: [1, 1, 0.25] }
        });
        const { file } = exported(from);
        const text = readFileSync(file, "utf-8");
        const [, called] = /=PRODUCT\('([^']*10-32[^']*)'/.exec(text)!;
        // One a library doesn't know by name comes in as only a shape
        writeFileSync(file, text.replaceAll(called, "Fastener A"));
        const back = imported(file, "kit");
        expect(back.fromLibrary).toBe(0);
        const before = middles(back.file);
        expect(
            swaps(loader, library, back.file, { isApplied: false })
        ).toMatchObject({ fits: [], maybe: [] });

        const answer = swapFor(loader, back.file, "Fastener A", SCREW);
        expect(answer).toEqual({
            swapped: ["Fastener A"],
            left: [],
            isPlacedByShape: true
        });
        expect(middles(back.file)).toEqual(before);
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(parts["Fastener A"]).toMatchObject(SCREW);
        expect(parts["Fastener A"]).not.toHaveProperty("step");

        // An older import has shapes whose names the library does know
        const named = join(folder, "kit/step/Named.step");
        writeFileSync(
            named,
            readFileSync(
                join(folder, "kit/step/Fastener A.step"),
                "utf-8"
            ).replaceAll("Fastener A", "BOLT BHCS 10-32 0.5")
        );
        writeFileSync(
            join(folder, "kit/step/Onshape.step"),
            readFileSync(named, "utf-8").replaceAll(
                "BOLT BHCS 10-32 0.5",
                "Socket button head cap screw 10-32 x 0.5"
            )
        );
        const old = saveAs("kit/Old", {
            Bolt: { step: "step/Named.step", at: [1, 2, 3] },
            "Other Bolt": { step: "step/Onshape.step", at: [6, 2, 3] },
            Post: { shape: "box", size: [1, 1, 1], at: [4, 0, 0] }
        });
        const placed = middles(old);
        const { fits } = swaps(loader, library, old, { isApplied: true });
        expect(fits).toMatchObject([
            { parts: ["Bolt"], to: { part: "fasteners/screw" } },
            { parts: ["Other Bolt"], to: { part: "fasteners/screw" } }
        ]);
        expect(middles(old)).toEqual(placed);

        const mounted = saveAs("kit/Mounted", {
            Bolt: { step: "step/Named.step" },
            Post: { shape: "box", size: [1, 1, 1], on: "Bolt" }
        });
        expect(
            swaps(loader, library, mounted, { isApplied: true }).left
        ).toEqual(["Bolt"]);
    });

    it("draws a rod end's ball no wider than the rod end", () => {
        const name = "2440K55_High-Strength Fully Threaded Rod End Bolt.step";
        writeFileSync(
            join(folder, "Rod End.step"),
            readFileSync(join(ROOT, "robots/2910-2025/step", name))
        );
        const [rod] = load({ Rod: { step: "Rod End.step" } }).parts;
        const [low, high] = rod.model.geometry.bounds;
        expect(high[0] - low[0]).toBeCloseTo(0.5 * 25.4, 1);
        expect(high[1] - low[1]).toBeCloseTo((5 / 16) * 25.4, 1);
    });

    it("puts a roughly drawn motor where its bolt holes are", () => {
        const motor = loader.modelOf({
            part: "blockMotors/blockMotor",
            choices: { motor: "KRAKEN_X60" }
        })!.geometry;
        const turn = (17 * Math.PI) / 180;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        const { origin, x } = snapped(
            motor,
            motor,
            {
                origin: [1.2, -0.7, 0.38],
                x: [cos, sin, 0],
                y: [-sin, cos, 0],
                z: [0, 0, 1]
            },
            3
        )!;
        [...origin, x[1]].forEach((each) => expect(each).toBeCloseTo(0));
        expect(x[0]).toBeCloseTo(1);
    });

    it("makes an imported belt a run around its pulleys, and says what a gear does", () => {
        const pulley = (teeth: number) => ({
            shape: "pulley",
            teeth,
            belt: "5mm HTD",
            beltWidth: 0.59,
            bore: { profile: "hex", across: 0.5 }
        });
        const { file } = exported(
            saveAs(
                "Belted",
                {
                    "23t HTD Pulley": pulley(23),
                    "37t HTD Pulley": { ...pulley(37), at: [6, 0, 0] },
                    "40t Gear": {
                        shape: "gear",
                        teeth: 40,
                        pitch: 20,
                        thickness: 0.5,
                        bore: { profile: "hex", across: 0.5 },
                        at: [0, 5, 0]
                    },
                    ...Object.fromEntries(
                        [1, 2, 3, 4].map((n) => [
                            `Block ${n}`,
                            { shape: "box", size: [1, 1, n], at: [n * 2, 9, 0] }
                        ])
                    )
                },
                {
                    runs: {
                        "Drive Belt": {
                            type: "belt",
                            around: ["23t HTD Pulley", "37t HTD Pulley"]
                        }
                    }
                }
            )
        );
        // Numbered as the team's own, so that nothing in the library is tried for them
        const names = [
            "23t HTD Pulley",
            "37t HTD Pulley",
            "40t Gear",
            "Drive Belt",
            ...[1, 2, 3, 4].map((n) => `Block ${n}`)
        ];
        writeFileSync(
            file,
            names.reduce(
                (text, name, i) =>
                    text.replaceAll(`'${name}'`, `'25-01-0${i + 1} ${name}'`),
                readFileSync(file, "utf-8")
            )
        );
        const { file: path } = imported(file, "belted");
        const read = () =>
            JSON.parse(readFileSync(path, "utf-8")) as {
                parts: Record<string, object>;
                folders?: object;
            };
        const [small, large, gear, belt] = names.map((_, i) =>
            Object.keys(read().parts).find((name) =>
                name.startsWith(`25 01 0${i + 1}`)
            )
        ) as string[];
        expect(read().parts[gear]).toMatchObject({
            acts: { as: "gear", axis: "axis", teeth: 40, pitch: 20 }
        });
        // Something else that names it would be left without it
        const { parts, ...rest } = read();
        writeFileSync(
            path,
            JSON.stringify({ ...rest, parts, folders: { Drive: [belt] } })
        );
        const report = swaps(loader, library, path, { isApplied: true });
        expect(report.runs).toEqual([{ part: belt, around: [small, large] }]);
        expect(read().parts).not.toHaveProperty([belt]);
        expect(read().folders).toEqual({ Drive: [belt] });
        const { runs } = loader.load(path);
        expect(runs.map(({ id }) => id)).toEqual([belt]);
    });

    it("takes a pulley's bore into account, and buys one thing in two pieces once", () => {
        const pulley = (across: number) => ({
            shape: "pulley",
            teeth: 24,
            belt: "5mm HTD",
            beltWidth: 0.45,
            bore: { profile: "hex", across }
        });
        const parts = {
            "Drive A": pulley(0.5),
            "Drive B": pulley(0.375)
        };
        const { file } = exported(saveAs("Bored", parts));
        const drawn = readFileSync(file, "utf-8");
        writeFileSync(file, drawn.replace(/Drive [AB]/g, "$& (WCP-0564)"));
        const path = imported(file, "bored").file;
        const { parts: back } = JSON.parse(readFileSync(path, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(Object.values(back)).toEqual([
            expect.objectContaining({ part: "pulleys/pulley" }),
            expect.objectContaining({ step: expect.any(String) as string })
        ]);

        const [shape] = Object.values(back).flatMap((each) =>
            "step" in each ? [each.step as string] : []
        );
        const text = readFileSync(join(path, "..", shape), "utf-8");
        ["Body", "Rod"].forEach((name) =>
            writeFileSync(
                join(folder, `bored/${name}.step`),
                text.replaceAll("Drive B (WCP-0564)", "Gas Spring (4138T525)")
            )
        );
        const sprung = saveAs("bored/Sprung", {
            Body: { step: "Body.step" },
            Rod: { step: "Rod.step", at: [0, 0, 0.3] },
            "Other Body": { step: "Body.step", at: [9, 0, 0] }
        });
        swaps(loader, library, sprung, { isApplied: true });
        const now = JSON.parse(readFileSync(sprung, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(
            Object.entries(now.parts)
                .filter(([, each]) => "buy" in each)
                .map(([name]) => name)
        ).toEqual(["Body", "Other Body"]);
    });

    it("goes by a part's name first, and leaves the team's own alone", () => {
        const { file } = exported(
            saveAs("Names", {
                Screw: SCREW,
                "CANdle LED Driver": { shape: "box", size: [2.7, 1, 0.89] }
            })
        );
        const back = imported(file, "names");
        // An older one is a different size
        expect(back).toMatchObject({
            parts: 2,
            fromLibrary: 2,
            roughly: ["CANdle LED Driver"]
        });

        const text = readFileSync(file, "utf-8");
        const [, called] = /=PRODUCT\('([^']*10-32[^']*)'/.exec(text)!;
        writeFileSync(file, text.replaceAll(called, "Fastener A"));
        const shape = readFileSync(
            join(imported(file, "plain").file, "../step/Fastener A.step"),
            "utf-8"
        );
        const names = [
            "Socket button head cap screw #10-32 x 0.5",
            "Button Head Cap Screw, 10-32, Drivetrain",
            "Gas Spring (4138T525) 4",
            "Odd Thing",
            ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `25-01-0${n} Screw`)
        ];
        const all = saveAs(
            "names/All",
            Object.fromEntries(
                names.map((name, i) => {
                    writeFileSync(
                        join(folder, `names/${i}.step`),
                        shape.replaceAll("Fastener A", name)
                    );
                    return [`Part ${i}`, { step: `${i}.step` }];
                })
            )
        );
        const buy = {
            name: "Gas Spring",
            vendor: "McMaster-Carr",
            partNumber: "4138T525",
            url: "https://www.mcmaster.com/4138T525"
        };
        expect(swaps(loader, library, all, { isApplied: true })).toMatchObject({
            fits: [
                { parts: ["Part 0"], to: { part: "fasteners/screw" } },
                { parts: ["Part 1"], to: { part: "fasteners/screw" } }
            ],
            bought: [{ parts: ["Part 2"], buy }],
            unknown: [{ parts: ["Part 3"] }],
            own: names.slice(4)
        });
        const { parts } = JSON.parse(readFileSync(all, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(parts["Part 2"]).toMatchObject({ buy });
        expect(parts["Part 4"]).toEqual({ step: "4.step" });
    });

    it("is of the pose asked for", () => {
        const path = saveAs(
            "Slide",
            {
                Plate,
                Block: {
                    shape: "box",
                    size: [1, 1, 1],
                    moves: { type: "slide" }
                }
            },
            { poses: { Up: { Block: 10 } } }
        );
        const back = imported(exported(path, "Up").file, "up");
        expect(middles(back.file)).toEqual(middles(path, "Up"));
        expect(() => exported(path, "Down")).toThrow("No pose Down");
    });

    it("can be SolidWorks', with parts turned in it", async () => {
        const path = join(
            ROOT,
            "featurescripts/shaftHardware/vendor/WCP-2502.step"
        );
        const back = imported(path, "sw");
        expect(back).toMatchObject({
            parts: 4,
            // One is only numbered as a piece of the part it's all of
            fromLibrary: 3,
            asBoxes: [],
            leftOut: []
        });
        // What goes in is what another program sees come out
        const again = await readStep(readFileSync(exported(back.file).file));
        const first = await readStep(readFileSync(path));
        // Most are the library's now, a hair off the vendor's
        expect(again.volume / first.volume).toBeCloseTo(1, 1);
        first.bounds.flat().forEach((value, i) => {
            expect(again.bounds.flat()[i]).toBeCloseTo(value, 1);
        });
    });

    it("can be Onshape's", () => {
        const body = (from: number, to: number) => ({
            ...Plate,
            outline: [
                [from, 0],
                [to, 0],
                [to, 2],
                [from, 2]
            ]
        });
        const { file } = exported(
            saveAs("Robot", {
                Rail: body(0, 4),
                "Rail 1": body(4, 6),
                Post: {
                    shape: "cylinder",
                    diameter: 1,
                    length: 2,
                    at: [1, 2, 3],
                    zAxis: [1, 0, 0]
                },
                Screw: { ...SCREW, at: [9, 0, 0], zAxis: [0, 1, 0] }
            })
        );
        let text = readFileSync(file, "utf-8");
        // A part used once is a solid of the assembly's, and one of several bodies is several solids
        const folded: string[] = [];
        for (const [name, called] of [
            ["Rail", "Rail"],
            ["Rail 1", "Rail_1"]
        ]) {
            const solid = new RegExp(
                `ADVANCED_BREP_SHAPE_REPRESENTATION\\('${name}',\\(#\\d+,(#\\d+)\\)`
            ).exec(text)![1];
            folded.push(solid);
            text = text
                .replace(
                    `${solid}=MANIFOLD_SOLID_BREP(''`,
                    `${solid}=MANIFOLD_SOLID_BREP('${called}'`
                )
                .replace(
                    new RegExp(
                        `#\\d+=PRODUCT\\('${name}',[^]*?SHAPE_DEFINITION_REPRESENTATION.*\\n`
                    ),
                    ""
                )
                .replace(
                    new RegExp(
                        `#\\d+=NEXT_ASSEMBLY_USAGE_OCCURRENCE\\('${name}'.*\\n.*\\n.*\\n`
                    ),
                    ""
                );
        }
        const screw = /=PRODUCT\('([^']*10-32[^']*)'/.exec(text)![1];
        // The assembly's own place comes first
        const places: string[] = [];
        text = text.replace(
            /(ITEM_DEFINED_TRANSFORMATION\('','',)(#\d+),(#\d+)/g,
            (_, start: string, part: string, place: string) => {
                places.push(place);
                return `${start}${place},${part}`;
            }
        );
        text = text
            .replace(
                /=SHAPE_REPRESENTATION\('Robot',\(#\d+\)/,
                `=SHAPE_REPRESENTATION('Robot',(${[...places, ...folded].join()})`
            )
            .replace(/=PRODUCT\('[^']*','[^']*'/g, "=PRODUCT('0','0'")
            .replace("('Screw','Screw'", `('Screw','${screw}'`)
            .replace(
                /(=NEXT_ASSEMBLY_USAGE_OCCURRENCE\('[^']*','[^']*)'/g,
                "$1 <1>'"
            )
            .replace(
                "=(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.));",
                "=(CONVERSION_BASED_UNIT('DEGREE',#1)NAMED_UNIT(*)PLANE_ANGLE_UNIT());"
            )
            .replace(
                /(=CONICAL_SURFACE\('',#\d+,[^,]+,)([^)]+)/g,
                (_, start: string, angle: string) =>
                    `${start}${(Number(angle) * 180) / Math.PI}`
            );
        expect(text).toContain("CONICAL_SURFACE");

        const back = imported(save("onshape.step", text), "onshape");
        expect(back).toMatchObject({
            parts: 3,
            fromLibrary: 1,
            asBoxes: [],
            leftOut: []
        });
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, object>;
        };
        expect(Object.keys(parts)).toContain("Post");
        expect(Object.keys(parts)).toContain("Rail");
        const found = middles(back.file);
        // The rail is one part again, and the post is where it was
        expect(found).toContain("76.2,25.4,3.2");
        expect(found).toContain("50.8,50.8,76.2");
    });

    it("finds a library part however it's turned", () => {
        const solid = loader.load(
            saveAs("Corner", {
                Plate: {
                    ...Plate,
                    outline: [
                        [0, 0],
                        [4, 0],
                        [4, 1],
                        [1, 1],
                        [1, 2],
                        [0, 2]
                    ]
                }
            })
        ).parts[0].model.geometry;
        const at = frame([5, -8, 13], [0.6, 0, 0.8], [0, 1, 0]);
        const each = (
            values: Float64Array,
            turn: (of: Frame, value: Vec3) => Vec3
        ) =>
            Float64Array.from({ length: values.length }, (_, i) => {
                const first = i - (i % 3);
                const value = [...values.slice(first, first + 3)] as Vec3;
                return turn(at, value)[i % 3];
            });
        const triangles = each(solid.mesh.triangles, pointFrom);
        const along = [0, 1, 2].map((axis) =>
            triangles.filter((_, i) => i % 3 === axis)
        );
        const turned = {
            ...solid,
            mesh: {
                triangles,
                normals: each(solid.mesh.normals, directionFrom)
            },
            bounds: [Math.min, Math.max].map((pick) =>
                along.map((values) => pick(...values))
            ) as [Vec3, Vec3]
        };
        const fit = new Fitter(turned).fit(solid)!;
        expect(fit.off).toBeLessThan(0.05);
        const corner: Vec3 = [101.6, 25.4, 6.35];
        pointFrom(at, corner).forEach((value, axis) => {
            expect(pointFrom(fit.at, corner)[axis]).toBeCloseTo(value, 0);
        });
    });

    it("says which parts it couldn't read", () => {
        const { file } = exported(
            saveAs("Odd", { Plate, Block: { ...Plate, at: [0, 5, 0] } })
        );
        const text = readFileSync(file, "utf-8");
        const torn = save(
            "torn.step",
            text.replace(
                /=ADVANCED_FACE\([^;]*;/,
                "=ADVANCED_FACE('',(),$,.T.);"
            )
        );
        const back = imported(torn, "torn");
        expect(back).toMatchObject({ parts: 2, asBoxes: ["Plate"] });
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, { shape: string; size: number[] }>;
        };
        expect(parts.Plate).toMatchObject({ shape: "box", size: [4, 2, 0.25] });

        // As SolidWorks wrote FIRST's 2025 field
        const edge = /#(\d+)\s*=\s*ORIENTED_EDGE\(/.exec(text)![1];
        const astray = save(
            "astray.step",
            text.replace(/(=\s*EDGE_CURVE\('[^']*',)#\d+/, `$1#${edge}`)
        );
        const read = imported(astray, "astray");
        expect(read).toMatchObject({ parts: 2, asBoxes: ["Plate"] });
        expect(JSON.parse(readFileSync(read.file, "utf-8"))).toMatchObject({
            parts: { Plate: { shape: "box", size: [4, 2, 0.25] } }
        });

        const drawing = save(
            "drawing.step",
            text.replace("MANIFOLD_SOLID_BREP(", "GEOMETRIC_SET(")
        );
        expect(() => imported(drawing, "drawing")).toThrow("no solid parts");
        expect(() => imported(save("no.step", "Hello"), "no")).toThrow(
            "isn't a STEP file"
        );
    });

    it("brings in a part drawn as surfaces, as one box for each that's apart", () => {
        const { file } = exported(saveAs("Skins", { Plate }));
        const text = readFileSync(file, "utf-8");
        const step = new StepFile(text);
        const [solid] = step.roots()[0].children[0].product.solids;
        // Another of it, 20 in along
        const copies = step.closure([solid]).map((id) => {
            const entity = step
                .entity(id)
                .replace(/#(\d+)/g, (_, each) => `#${100_000 + Number(each)}`)
                .replace(
                    /^(CARTESIAN_POINT\([^(]*\()([^,]*)/,
                    (_, start: string, x: string) =>
                        `${start}${(Number(x) + 508).toFixed(6)}`
                );
            return `#${100_000 + id}=${entity};`;
        });
        const skins = save(
            "skins.step",
            text
                .replace(/^#\d+=\w*SHAPE_REPRESENTATION\(.*$/gm, (line) =>
                    line.replace(`#${solid})`, `#${solid},#${100_000 + solid})`)
                )
                .replace(/ENDSEC;\s*END-ISO/, `${copies.join("\n")}\n$&`)
                .replaceAll(
                    "MANIFOLD_SOLID_BREP(",
                    "SHELL_BASED_SURFACE_MODEL("
                )
        );
        const back = imported(skins, "skins");
        expect(back).toMatchObject({
            parts: 2,
            asBoxes: ["Plate"],
            leftOut: []
        });
        const { parts } = JSON.parse(readFileSync(back.file, "utf-8")) as {
            parts: Record<string, { size: number[]; at?: number[] }>;
        };
        const [one, other] = [parts.Plate, parts["Plate 2"]];
        expect([one.size, other.size]).toEqual([
            [4, 2, 0.25],
            [4, 2, 0.25]
        ]);
        expect(Math.abs((other.at?.[0] ?? 0) - (one.at?.[0] ?? 0))).toBeCloseTo(
            20,
            3
        );
    });

    it("names parts as an assembly file does", () => {
        expect(
            ['#10-32 x 1/2" SHCS', "left_rail (1)", "Pièce", "???"].map(
                entryName
            )
        ).toEqual(["10 32 X 1 2 SHCS", "Left Rail 1", "Piece", "Part"]);
    });
});
