import {
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { get } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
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
import type { PartLibrary } from "../library.ts";
import { command } from "../main.ts";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { partLibrary } from "../../part-library.ts";
import { check } from "./checks.ts";
import { billOfMaterials, describe as describeAssembly } from "./describe.ts";
import { Loader } from "./load.ts";
import type { SceneUpdate } from "./scene.ts";
import type { PlacedComment } from "./comment.ts";
import { commentsFolder } from "./comments.ts";
import { overlap, overlaps } from "./overlap.ts";
import { type Vec3, WORLD } from "./frames.ts";
import { moved, worldOf } from "./world.ts";
import { serveViewer } from "./serve.ts";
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
            "bearings",
            "blockMotors",
            "fasteners",
            "gears",
            "sprockets"
        ]),
        loadGeometryKernel()
    ]);
    loader = new Loader(library);
}, 60_000);

afterAll(() => rmSync(folder, { recursive: true, force: true }));

function save(name: string, content: string): string {
    const path = join(folder, name);
    writeFileSync(path, content);
    return path;
}

function load(parts: object, rest: object = {}) {
    const file = { format: 1, name: "Test", units: "in", parts, ...rest };
    return loader.load(save("test.assembly.json", JSON.stringify(file)));
}

/** Each finding as its check and parts. */
function found(parts: object, rest: object = {}): string[] {
    return check(load(parts, rest)).findings.map((finding) =>
        [finding.check, ...finding.parts].join(" ")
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

/** Two plates face to face, held by two screws and their nuts. */
const JOINT = {
    bottom: plate(),
    top: plate({ on: "bottom.m#1", by: "m#1.back" }),
    screws: screw("IN_0_75", "top.m"),
    nuts: nut("bottom.m.back")
};

describe("checking a joint", () => {
    it("finds nothing wrong with a sound one, and counts its screws", () => {
        const report = check(load(JOINT));
        expect(report.findings).toEqual([]);
        expect(report.joints).toEqual([
            { between: ["bottom", "top"], fasteners: 2 }
        ]);
        expect(report.massUnknown).toEqual([]);
    });

    it.each([
        [
            "a hole too small",
            { top: plate({ on: "bottom.m#1", by: "m#1.back" }, 0.188) },
            "hole-size screws#1 top"
        ],
        [
            "a hole too big",
            { top: plate({ on: "bottom.m#1", by: "m#1.back" }, 0.25) },
            "hole-size screws#1 top"
        ],
        [
            "holes out of line",
            {
                top: plate({
                    on: "bottom.m#1",
                    by: "m#1.back",
                    at: [0.02, 0, 0]
                })
            },
            "hole-size screws#1 bottom"
        ],
        ["no nut", { nuts: nut("bottom.m#1.back") }, "screw-hold screws#2"],
        [
            "a screw too short for its nut",
            { screws: screw("IN_0_625", "top.m") },
            "screw-length screws#1 nuts#1"
        ],
        [
            "a screw far too long",
            { screws: screw("IN_1_5", "top.m") },
            "screw-length screws#1 nuts#1"
        ],
        [
            "another thread's nut",
            { nuts: nut("bottom.m.back", "NO_8_32") },
            "thread screws#1 nuts#1"
        ],
        [
            "one screw",
            {
                screws: screw("IN_0_75", "top.m#1"),
                nuts: nut("bottom.m#1.back")
            },
            "single-screw bottom top"
        ],
        [
            "a nut on nothing",
            { spare: { ...nut("top"), at: [2, 1, 2] } },
            "loose-nut spare"
        ],
        [
            "a part held by nothing",
            { spare: { ...plate(), at: [0, 0, 3] } },
            "loose-part spare"
        ],
        [
            "parts held only to each other",
            {
                far: { ...plate(), at: [0, 0, 3] },
                near: { ...plate(), at: [0, 0, 4], fixedTo: ["far"] }
            },
            "loose-part far near"
        ]
    ])("finds %s", (_, changes, expected) => {
        expect(found({ ...JOINT, ...changes })).toContain(expected);
    });

    it("takes a tapped hole for a nut, if it's the screw's thread and deep enough", () => {
        const tapped = (tap: string, thickness: number) => ({
            bottom: plate({
                thickness,
                holes: { m: { at: HOLES, diameter: 0.159, tap } }
            }),
            top: JOINT.top,
            screws: screw("IN_0_5", "top.m")
        });
        expect(found(tapped("#10-32", 0.25))).toEqual([]);
        expect(found(tapped("#10-32", 0.125))).toContain(
            "screw-length screws#1 bottom"
        );
        expect(found(tapped("#10-24", 0.25))).toContain(
            "thread screws#1 bottom"
        );
    });

    it("takes a screw into a stand-in as held", () => {
        const parts = {
            box: { shape: "box", size: [4, 2, 1], massLb: 1 },
            top: plate({ on: "box.end", at: [-2, -1, 0] }),
            screws: screw("IN_0_5", "top.m")
        };
        expect(found(parts)).toEqual([]);
    });
});

describe("checking what fits", () => {
    it("tells parts that touch from parts that overlap", () => {
        const box = { shape: "box", size: [1, 1, 1], massLb: 1 };
        const pair = (x: number) => ({
            a: { ...box, fixedTo: ["c"] },
            b: { ...box, at: [x, 0, 0], fixedTo: ["c"] },
            c: { ...box, at: [0, 5, 0] }
        });
        expect(found(pair(1))).toEqual([]);
        expect(found(pair(0.98))).toEqual(["overlap a b"]);
        // One wholly inside the other, whose surfaces never cross
        const inside = {
            ...pair(0),
            b: { ...pair(0).b, size: [0.5, 0.5, 0.5], at: [0, 0, 0.25] }
        };
        expect(found(inside)).toEqual(["overlap a b"]);
    });

    it("checks that a plate's edge is even around a roller", () => {
        const arm = (outline: number[][], fixedTo = ["roller"]) => ({
            arm: {
                shape: "plate",
                material: "aluminum",
                thickness: 0.25,
                corner: outline.length > 4 ? undefined : 0.25,
                outline,
                holes: { axle: { at: [0, 0], diameter: 1.125 } },
                fixedTo
            },
            roller: {
                shape: "cylinder",
                diameter: 2,
                length: 5,
                material: "polycarbonate",
                on: "arm.axle"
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
        // Too many short edges to round
        const sharp = "sharp-corner arm";
        expect(found(arm(round(0)))).toEqual([sharp]);
        expect(found(arm(end(1.25)))).toEqual(["uneven-edge arm roller"]);
        expect(found(arm(end(1, 1.4)))).toEqual(["uneven-edge arm roller"]);
        expect(found(arm(round(0.2)))).toEqual([
            "uneven-edge arm roller",
            sharp
        ]);
        // Far from its hole on one side, it's a plate that holds other things too
        expect(found(arm(end(1, 6)))).toEqual([]);
    });

    it("checks a bearing's hole", () => {
        const holding = (diameter: number) => ({
            plate: plate({
                holes: { b: { at: [2, 1], diameter } },
                fixedTo: ["plate"]
            }),
            bearing: { partNumber: "WCP-0783", on: "plate.b" }
        });
        expect(found(holding(1.125))).toEqual([]);
        expect(found(holding(1.1))).toEqual(["bearing-fit bearing plate"]);
        expect(found(holding(1.15))).toEqual(["bearing-fit bearing plate"]);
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
            a: { part: "gears/gear", choices: one.values },
            b: { part: "gears/gear", choices: two.values, at: [apart, 0, 0] }
        });
        expect(found(pair(2.5))).toEqual([]);
        expect(found(pair(2.503))).toEqual([]);
        expect(found(pair(2.45))).toEqual(["gear-spacing a b"]);
        expect(found(pair(2.55))).toEqual(["gear-spacing a b"]);
    });

    it("finds a hole near a plate's edge or another hole", () => {
        const holes = (at: number[][]) => ({
            plate: plate({ holes: { m: { at, diameter: 0.201 } } })
        });
        expect(found(holes([[0.15, 1]]))).toEqual(["hole-edge plate"]);
        expect(
            found(
                holes([
                    [1, 1],
                    [1.25, 1]
                ])
            )
        ).toEqual(["hole-edge plate", "hole-edge plate"]);
    });
});

describe("checking limits", () => {
    const box = { shape: "box", size: [10, 10, 10], massLb: 10 };
    const parts = {
        base: box,
        slide: {
            ...box,
            size: [2, 2, 10],
            massLb: 5,
            on: "base.end",
            fixedTo: ["base"],
            moves: { type: "slide", axis: "x" }
        }
    };
    const rest = (limits: object) => ({
        limits,
        poses: { out: { slide: 12 } }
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
        [{ startHeight: 19 }, ["size slide"]],
        [{ reach: 7 }, ["reach slide"]],
        [{ massLb: 14 }, ["mass"]]
    ])("%j", (limits, expected) => {
        expect(found(parts, rest(limits))).toEqual(expected);
    });

    it("fits a start box turned any way", () => {
        const turned = { base: { ...box, turn: 45 } };
        expect(found(turned, { limits: { startSize: [10, 10, 10] } })).toEqual(
            []
        );
    });

    it("names a part whose mass isn't known, and leaves it out", () => {
        const report = check(
            load({
                base: box,
                other: {
                    ...box,
                    massLb: undefined,
                    at: [20, 0, 0],
                    fixedTo: ["base"]
                }
            })
        );
        expect(report.massUnknown).toEqual(["other"]);
        expect(report.massGrams).toBeCloseTo(4535.92, 1);
    });

    it("finds an overlap only a pose makes", () => {
        const wall = {
            ...box,
            size: [1, 1, 5],
            massLb: 1,
            at: [13.2, 0, 14],
            fixedTo: ["base"]
        };
        const report = check(load({ ...parts, wall }, rest({})));
        expect(report.findings).toMatchObject([
            { check: "overlap", parts: ["slide", "wall"], pose: "out" }
        ]);
    });
});

describe("accepting a finding", () => {
    it("leaves it out, and says when it's no longer found", () => {
        const one = {
            ...JOINT,
            screws: screw("IN_0_75", "top.m#1"),
            nuts: nut("bottom.m#1.back")
        };
        const accept = [
            {
                check: "single-screw",
                parts: ["top", "bottom"],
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
            "bottom",
            "top",
            "screws#1",
            "screws#2",
            "nuts#1",
            "nuts#2"
        ]);
        expect(at(JOINT, "nuts#2")).toMatchObject({
            atMm: [76.2, 25.4, 0],
            zAxis: [0, 0, -1]
        });
    });

    it("takes what's on a part along as it moves", () => {
        const parts = {
            arm: { ...box, moves: { type: "turn", axis: "z" } },
            tip: { ...box, on: "arm", at: [2, 0, 0] }
        };
        expect(
            at(parts, "tip", { poses: { out: { arm: 90 } } }, "out")
        ).toMatchObject({ atMm: [0, 50.8, 0], xAxis: [0, 1, 0] });
    });

    it("places another assembly's parts, in its own units", () => {
        const inner = {
            format: 1,
            name: "Inner",
            units: "mm",
            parts: {
                a: { ...box, at: [10, 0, 0] },
                b: { ...box, on: "a", at: [0, 5, 0] }
            }
        };
        save("inner.assembly.json", JSON.stringify(inner));
        const parts = {
            arm: { assembly: "inner.assembly.json", at: [1, 0, 0], turn: 90 },
            on: { ...box, on: "arm/b" }
        };
        expect(at(parts, "arm/b").atMm).toEqual([20.4, 10, 0]);
        expect(at(parts, "on").atMm).toEqual([20.4, 10, 0]);
    });

    it("reads a part from a STEP file, with its holes", () => {
        const solids = new Solids();
        const made = makeShape(
            solids,
            "plate",
            { ...plate(), shape: "plate" } as never,
            "in"
        );
        save("plate.step", solids.step(made.solid));
        solids.dispose();
        const parts = {
            ...JOINT,
            bottom: {
                step: "plate.step",
                category: "plate",
                material: "aluminum",
                connectors: {
                    m: { at: [1, 1, 0.25] },
                    a: { at: [1, 1, 0], zAxis: [0, 0, -1] },
                    b: { at: [3, 1, 0], zAxis: [0, 0, -1] }
                }
            },
            top: plate({ on: "bottom.m", by: "m#1.back" }),
            nuts: nut(["bottom.a", "bottom.b"])
        };
        expect(found(parts)).toEqual([]);
    });

    it.each([
        [
            "a part that isn't there",
            { a: { ...box, on: "b" } },
            /a is on b, but there's no part b/
        ],
        [
            "a connector that isn't there",
            { a: box, b: { ...box, on: "a.side" } },
            /There are: start, end/
        ],
        [
            "parts mounted in a circle",
            { a: { ...box, on: "b" }, b: { ...box, on: "a" } },
            /in a circle: a on b on a/
        ],
        [
            "a field it doesn't know",
            { a: { ...box, colour: "red" } },
            /parts.a.*colour/
        ],
        [
            "a choice the part lacks",
            { a: { part: "fasteners/screw", choices: { thread: "x" } } },
            /a: fasteners\/screw has no input thread/
        ]
    ])("names %s", (_, parts, message) => {
        expect(() => load(parts)).toThrow(message);
    });
});

it("shows a file as it changes, to this computer alone", async () => {
    const parts = { base: plate() };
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

it("finds an assembly that nothing holds, unless it's fixed to something", () => {
    save(
        "pair.assembly.json",
        JSON.stringify({ format: 1, name: "Pair", units: "in", parts: JOINT })
    );
    const pair = { assembly: "pair.assembly.json", at: [0, 0, 5] };
    expect(found({ ...JOINT, pair })).toEqual(["loose-part pair"]);
    expect(found({ ...JOINT, pair: { ...pair, fixedTo: ["bottom"] } })).toEqual(
        []
    );
});

it("opens an assembly inside another by itself, and no other file", async () => {
    const write = (name: string, parts: object) =>
        save(
            `${name}.assembly.json`,
            JSON.stringify({ format: 1, name, units: "in", parts })
        );
    write("arm", { base: plate() });
    write("secret", { base: plate() });
    const path = write("robot", {
        base: plate(),
        left: { assembly: "arm.assembly.json", at: [0, 0, 5] },
        right: { assembly: "arm.assembly.json", at: [0, 0, 9] }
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
        const arm = await open("arm.assembly.json");
        expect(arm.documents.map(({ name }) => name)).toEqual(["robot", "arm"]);
        expect(arm.scene.parts.map(({ id }) => id)).toEqual(["base"]);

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
            "left",
            "right"
        ]);
    } finally {
        viewer.close();
    }
});

it("finds the same overlaps after a part is slid as if placed there", () => {
    const [bottom, top] = load({
        bottom: plate(),
        top: plate({ on: "bottom.m#1", by: "m#1.back" })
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
            short: tube(8, 0),
            long: tube(20, 3),
            gusset: plate(),
            bearing: { partNumber: "WCP-0783" },
            bored: { partNumber: "WCP-0783", modified: "Bored to 0.51 in" },
            spacer: { ...plate(), material: "PETG" },
            mount: { ...box, category: "print" },
            hub: {
                ...box,
                buy: { name: "Power hub", vendor: "REV", partNumber: "REV-1" }
            },
            gearbox: box
        })
    );
    const parts = (lines: { parts: string[] }[]) =>
        lines.flatMap((line) => line.parts);
    expect(parts(bill.cots)).toEqual(["bearing", "bored", "hub"]);
    expect(parts(bill.modify)).toEqual(["bored"]);
    expect(
        bill.stock.map(({ stock, totalLength, cuts }) => [
            stock,
            totalLength,
            parts(cuts)
        ])
    ).toEqual([["1 x 1 x 0.125 in aluminum tube", 28, ["short", "long"]]]);
    expect(bill.plate.map(({ sheet }) => sheet)).toEqual(["0.25 in aluminum"]);
    expect(parts(bill.print)).toEqual(["spacer", "mount"]);
    expect(parts(bill.undecided)).toEqual(["gearbox"]);
    expect(() => load({ a: { ...box, modified: "Cut" } })).toThrow(/add buy/);
});

it("the example is sound", () => {
    const example = loader.load(
        join(
            ROOT,
            "skill/plugin/frcdesign/skills/frc-parts/examples/roller.assembly.json"
        )
    );
    expect(check(example).findings).toEqual([]);
    expect(
        billOfMaterials(example).cots.map(({ count, partNumber }) => [
            count,
            partNumber
        ])
    ).toEqual([
        [6, undefined],
        [6, "90631A411"],
        [4, "WCP-0783"],
        [4, undefined],
        [4, undefined]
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
    const clamped = (wall: number, more: object = {}) => ({
        tube: { ...tube(wall), fixedTo: ["tube"] },
        screw: screw("IN_1_25", "tube.m"),
        nut: nut("tube.m.back"),
        ...more
    });

    it("asks about a screw through both walls of a thin tube", () => {
        expect(found(clamped(0.0625))).toEqual(["tube-crush screw tube"]);
        expect(found(clamped(0.125))).toEqual([]);
        const block = plate({
            outline: [
                [2, -0.8],
                [4, -0.8],
                [4, 0.8],
                [2, 0.8]
            ],
            thickness: 0.875,
            material: "PETG",
            at: [0, 0, -0.4375],
            fixedTo: ["tube"],
            holes: { m: { at: [3, 0], diameter: 0.201 } }
        });
        expect(found(clamped(0.0625, { block }))).toEqual([]);
    });

    it("asks again once what was accepted has changed", () => {
        const [{ state }] = check(load(clamped(0.0625))).findings;
        const accept = [
            {
                check: "tube-crush",
                parts: ["screw", "tube"],
                why: "Loose",
                state
            }
        ];
        const crush = ["tube-crush screw tube"];
        expect(found(clamped(0.0625), { accept })).toEqual([]);
        expect(found(clamped(0.05), { accept })).toEqual(crush);
        expect(
            found(clamped(0.0625), {
                accept: [{ ...accept[0], state: undefined }]
            })
        ).toEqual(crush);
        // Where the assembly itself is doesn't matter, and its own file's reasons still count
        const parts = clamped(0.0625);
        const file = { format: 1, name: "In", units: "in", parts, accept };
        save("inner.assembly.json", JSON.stringify(file));
        const inner = {
            assembly: "inner.assembly.json",
            at: [1.03, 7, 2],
            turn: 33
        };
        expect(found({ inner })).toEqual([]);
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
                    a: plate({ holes: {}, outline, fixedTo: ["a"], ...changes })
                })
            ).findings.map(({ message }) => message);
        expect(messages({ corner: undefined })).toEqual([
            expect.stringMatching(/its outline\. A router/)
        ]);
        expect(messages({})).toEqual([]);
        const square = [
            [0.4, 0.4],
            [1, 0.4],
            [1, 0.8]
        ];
        expect(messages({ cutouts: [{ outline: square }] })).toEqual([
            expect.stringMatching(/its cutout 1\. A router/)
        ]);
        expect(messages({ corner: undefined, material: "PLA" })).toEqual([]);
    });

    it("allows only the ways of making parts a team says it has", () => {
        const billet = { shape: "box", size: [1, 1, 1], massLb: 1 };
        const parts = { hub: { ...billet, category: "billet" } };
        const settings = join(folder, "frcdesign.json");
        expect(found(parts)).toEqual(["shop hub"]);
        try {
            save("frcdesign.json", `{ "format": 1, "allow": ["billet"] }`);
            expect(found(parts)).toEqual([]);
            save("frcdesign.json", `{ "format": 1, "allow": ["forge"] }`);
            expect(() => load(parts)).toThrow(/frcdesign.json isn't valid/);
        } finally {
            rmSync(settings);
        }
    });

    describe("a shaft", () => {
        const wall = (at: number) => ({
            ...plate({
                holes: { b: { at: [2, 1], diameter: 1.125 } },
                at: [0, 0, at]
            }),
            fixedTo: ["left"]
        });
        const end = (on: string) => ({
            ...screw("IN_0_5", on, "QUARTER_20"),
            on
        });
        const shaft = (more: object, changes: object = {}) => ({
            left: wall(0),
            right: { ...wall(4), fixedTo: ["left"] },
            bearings: {
                partNumber: "WCP-0783",
                on: ["left.b.back", "right.b"]
            },
            shaft: {
                shape: "shaft",
                profile: "hex",
                across: 0.5,
                // Between the flanges' outsides
                length: 4.376,
                bore: 0.201,
                material: "steel",
                on: "bearings#1.top",
                flip: true,
                ...changes
            },
            ...more
        });
        const ends = {
            washers: {
                part: "fasteners/washer",
                choices: {
                    vendor: "GENERIC",
                    size: "QUARTER_20",
                    type: "OD_5_8_X_0_065",
                    finish: "BLACK"
                },
                on: ["shaft.start", "shaft.end"]
            },
            screws: end("washers.top")
        };
        const stuck = (parts: object) =>
            check(load(parts))
                .findings.filter(({ check }) => check === "shaft-slide")
                .map(({ message }) => /sliding ([\w ]+)/.exec(message)![1]);

        it("has to be stopped at both ends", () => {
            expect(stuck(shaft({}))).toEqual(["either way"]);
            expect(stuck(shaft(ends))).toEqual([]);
            const one = {
                washers: { ...ends.washers, on: "shaft.end" },
                screws: end("washers.top")
            };
            // The screw at its end only stops it going toward its start
            expect(stuck(shaft(one))).toEqual(["toward its end"]);
        });

        it("can be stopped by what's fixed to it, or spacers", () => {
            const collar = (at: number) => ({
                shape: "cylinder",
                diameter: 1,
                length: 0.4,
                massLb: 0.1,
                buy: { name: "Collar", vendor: "Any" },
                on: "shaft",
                at: [0, 0, at],
                fixedTo: ["shaft"]
            });
            const outward = shaft({ a: collar(0.4), b: collar(3.57) });
            expect(stuck(outward)).toEqual(["either way"]);
            const [{ message }] = check(load(outward)).findings;
            expect(message).toMatch(/pushes bearings#1 and bearings#2 out/);

            const inward = (at: number) => ({
                ...shaft(
                    { a: collar(0.35), b: collar(at) },
                    { on: "bearings#1.bottom", length: 4.25 }
                ),
                bearings: {
                    partNumber: "WCP-0783",
                    on: ["left.b", "right.b.back"]
                }
            });
            expect(stuck(inward(3.5))).toEqual([]);
            expect(stuck(inward(2))).toEqual(["toward its end"]);
        });

        it("with grooves is lathe work", () => {
            const grooves = [{ at: 0.5, width: 0.05, diameter: 0.4 }];
            expect(found(shaft(ends, { grooves }))).toEqual(["shop shaft"]);
        });
    });
});

describe("getting a tool to a fastener", () => {
    const block = (at: number[], size = [4, 2, 1]) => ({
        shape: "box",
        size,
        massLb: 1,
        at,
        fixedTo: ["bottom"]
    });

    it("has to come before what covers it", () => {
        const over = { ...JOINT, lid: block([2, 1, 0.8]) };
        // The lid can go on last
        expect(check(load(over)).findings).toMatchObject([
            { check: "tool-access", severity: "warning" },
            { check: "tool-access", severity: "warning" }
        ]);
        expect(found({ ...JOINT, lid: block([2, 1, 6]) })).toEqual([]);
    });

    it("asks about one covered only by another assembly", () => {
        const file = { format: 1, name: "In", units: "in", parts: JOINT };
        save("inner.assembly.json", JSON.stringify(file));
        const lid = { ...block([2, 1, 0.8]), fixedTo: ["inner"] };
        const parts = { inner: { assembly: "inner.assembly.json" }, lid };
        expect(check(load(parts)).findings).toMatchObject([
            {
                severity: "consideration",
                parts: ["inner/screws#1", "lid"]
            },
            {
                severity: "consideration",
                parts: ["inner/screws#2", "lid"]
            }
        ]);
        // Out of the way in some pose is enough
        const slide = { ...lid, moves: { type: "slide", axis: "z" } };
        const poses = { up: { lid: 6 } };
        expect(found({ ...parts, lid: slide }, { poses })).toEqual([]);
    });

    it("can't go through an assembly that's already together", () => {
        const parts = {
            base: plate({ fixedTo: ["base"] }),
            lid: { ...block([2, 1, 0.75]), fixedTo: ["base"] }
        };
        const file = { format: 1, name: "In", units: "in", parts };
        save("inner.assembly.json", JSON.stringify(file));
        const joint = {
            bottom: plate(),
            inner: {
                assembly: "inner.assembly.json",
                on: "bottom",
                at: [0, 0, 0.25]
            },
            screws: screw("IN_0_75", "inner/base.m"),
            nuts: nut("bottom.m.back")
        };
        expect(check(load(joint)).findings).toMatchObject(
            [1, 2].map((copy) => ({
                severity: "error",
                parts: [`screws#${copy}`, "inner/lid"]
            }))
        );
    });
});

describe("driving an arm", () => {
    const box = { shape: "box", size: [1, 1, 1], massLb: 1 };
    const arm = (length: number, changes: object = {}) => ({
        base: { ...box, at: [0, 0, -5] },
        arm: {
            ...box,
            size: [1, length, 1],
            massLb: 10,
            at: [0, length / 2 + 1, 0],
            fixedTo: ["pivot"],
            on: "pivot"
        },
        pivot: {
            ...box,
            size: [0.5, 0.5, 0.5],
            massLb: 0.1,
            fixedTo: ["base"],
            moves: { type: "turn", axis: "x" }
        },
        ...changes
    });
    const encoder = (turns: number) => ({
        ...box,
        size: [0.2, 0.2, 0.2],
        at: [0, -3, 0],
        fixedTo: ["base"],
        category: "print",
        measures: { part: "pivot", turns }
    });
    const poses = { up: { pivot: 100 } };

    it("asks about how a big one is driven and measured", () => {
        const { findings } = check(load(arm(18), { poses }));
        expect(findings).toMatchObject([
            { check: "arm-encoder", severity: "consideration" },
            { check: "arm-drive", severity: "consideration" }
        ]);
        // 10 lb, 10 in out
        expect(findings[0].message).toMatch(/takes up to 100 in lb/);
        expect(found(arm(3), { poses })).toEqual([]);
        // One that turns flat lifts nothing
        const flat = arm(18, {
            pivot: { ...arm(18).pivot, moves: { type: "turn", axis: "z" } }
        });
        expect(found(flat, { poses })).toEqual([]);
    });

    it("needs its encoder to turn less than once", () => {
        const encoders = (turns: number) =>
            found(arm(18, { encoder: encoder(turns) }), { poses }).filter(
                (each) => each.startsWith("arm-encoder")
            );
        expect(encoders(1)).toEqual([]);
        expect(encoders(3.5)).toEqual([]);
        expect(encoders(4)).toEqual(["arm-encoder encoder pivot"]);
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
            encoder: encoder(1),
            big: {
                ...sprocket,
                on: "pivot",
                at: [0, 0, 2],
                fixedTo: ["pivot"]
            },
            small: { ...sprocket, at: [0, 5, -4], fixedTo: ["base"] }
        });
        const runs = (more: object = {}) => ({
            poses,
            runs: { lift: { type: "chain", around: ["small", "big"], ...more } }
        });
        const checks = (rest: object) =>
            check(load(parts, rest)).findings.map((each) => each.check);
        expect(checks({ poses })).toEqual([
            "chain-run",
            "chain-run",
            "arm-drive"
        ]);
        expect(checks(runs())).toEqual(["chain-run"]);
        expect(checks(runs({ tensioner: "base" }))).toEqual([]);
        expect(() => load(parts, runs({ tensioner: "idler" }))).toThrow(
            /The run lift names idler, which isn't a part/
        );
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
    const box = (electrical: string, i: number) => ({
        shape: "box",
        size: [1, 1, 1],
        massLb: 1,
        at: [i * 3, 0, 0],
        fixedTo: ["battery"],
        electrical
    });
    const core = Object.fromEntries(
        roles.map((role, i) => [role, box(role, i)])
    );
    const motor = (kind: string, i: number) => ({
        part: "blockMotors/blockMotor",
        choices: { motor: kind },
        at: [i * 5, 20, 0]
    });
    const main = ["battery", "main-breaker", "power-distribution"];
    const wires = [
        main,
        ["power-distribution", "robot-controller", "signal-light"],
        ["power-distribution", "radio"]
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
        const { battery, radio } = core;
        expect(electrical({ battery, radio }, robot)).toEqual([
            expect.stringMatching(
                /The robot has no main breaker, no power distribution, no robot controller, .* no robot signal light/
            )
        ]);
        expect(electrical({ battery, radio }, {})).toEqual([]);
        expect(electrical(core, { ...robot, wires: [main.slice(1)] })).toEqual([
            expect.stringMatching(/^battery isn't wired to main-breaker/),
            expect.stringMatching(/^robot-controller and radio have no power/)
        ]);
    });

    it("has a controller for each motor without its own", () => {
        const parts = {
            ...core,
            kraken: motor("KRAKEN_X60", 0),
            neo: motor("NEO", 1),
            vortex: motor("NEO_VORTEX", 2),
            max: box("motor-controller", 10)
        };
        const powered = [...wires, ["power-distribution", "max"]];
        const messages = (more: string[][]) =>
            electrical(parts, { ...robot, wires: [...powered, ...more] });
        expect(messages([])).toEqual([
            expect.stringMatching(/^kraken has no power/),
            "neo needs a SPARK MAX, and is wired to none",
            "vortex needs a SPARK Flex, and is wired to none"
        ]);
        const kraken = ["power-distribution", "kraken"];
        const shared = messages([kraken, ["max", "neo"], ["max", "vortex"]]);
        expect(shared).toEqual([
            expect.stringMatching(/^max is wired to neo and vortex/)
        ]);
    });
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
        write("grip", { base: plate() });
        robot = write("bot", {
            base: plate(),
            left: { assembly: "grip.assembly.json", at: [0, 0, 5] },
            right: { assembly: "grip.assembly.json", at: [0, 0, 9] }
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
            parts: ["base"],
            pin: [0, 0, 0.1],
            picture: PNG
        });
        const listed = (await run("comments", robot)) as {
            comments: { id: string; picture: string; parts: string[] }[];
        };
        const [{ id, picture, parts }] = listed.comments;
        expect(parts).toEqual(["base"]);
        expect(readFileSync(picture).toString("base64")).toBe(PNG);
        expect(await run("check", robot)).toMatchObject({ openComments: 1 });

        await run("reply", robot, id, "Now 3/8 in", "--resolve");
        expect(await run("comments", robot)).toEqual({ open: 0, comments: [] });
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

    it("on an assembly are seen, and answered, from the one it's in", async () => {
        const grip = join(folder, "grip.assembly.json");
        await run("comment", grip, "Is this strong enough?", "--on", "base");
        const [comment] = await comments();
        expect(comment).toMatchObject({
            file: "grip.assembly.json",
            parts: ["left/base"]
        });
        await run("reply", robot, comment.id, "Yes");
        expect((await comments())[0].messages).toHaveLength(2);
        expect(existsSync(commentsFolder(robot))).toBe(false);
        await expect(run("comment", grip, "Hm", "--on", "lid")).rejects.toThrow(
            "No part lid"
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
