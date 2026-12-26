import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { get } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { partLibrary } from "../../part-library.ts";
import { check } from "./checks.ts";
import { billOfMaterials, describe as describeAssembly } from "./describe.ts";
import { Loader } from "./load.ts";
import type { SceneUpdate } from "./scene.ts";
import { serveViewer } from "./serve.ts";
import { makeShape } from "./shapes.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
let loader: Loader;
let folder: string;

beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), "assembly-"));
    const [library] = await Promise.all([
        partLibrary(ROOT, "test", ["bearings", "fasteners", "gears"]),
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
        expect(found(arm(round(0)))).toEqual([]);
        expect(found(arm(end(1.25)))).toEqual(["uneven-edge arm roller"]);
        expect(found(arm(end(1, 1.4)))).toEqual(["uneven-edge arm roller"]);
        expect(found(arm(round(0.2)))).toEqual(["uneven-edge arm roller"]);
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
        [4, "WCP-0783"]
    ]);
});
