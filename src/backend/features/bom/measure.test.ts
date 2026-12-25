/**
 * The app's cut scan (`cut-scan.fs`), evaluated offline on stock whose sizes are known, then read
 * as the app reads it.
 */

import { readFileSync } from "node:fs";
import { beforeAll, expect, it } from "vitest";
import { CutKind, type MeasuredPart } from "./contract";
import { toMeasuredParts } from "./measure";
import { loadConfig, type Config } from "../../../../fs/src/cli/config.ts";
import { runFeature } from "../../../../fs/src/cli/run-feature.ts";
import { loadGeometryKernel } from "../../../../fs/src/eval/geometry-node.ts";
import { toPlain } from "../../../../fs/src/eval/geometry-values.ts";
import { Evaluator } from "../../../../fs/src/eval/index.ts";
import type { Value } from "../../../../fs/src/eval/values.ts";
import { nodeFiles } from "../../../../fs/src/util/node-files.ts";
import { resolve } from "../../../../fs/src/util/node-io.ts";

const INCH = 0.0254;
const SCAN = readFileSync(
    "src/backend/features/bom/cut-scan.fs",
    "utf8"
).trim();

let config: Config;
let evaluator: Evaluator;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
}, 60_000);

/** The scan as Onshape runs it, which sees std's common.fs alone. */
function scan(context: Value): MeasuredPart[] {
    const fn = evaluator.eval(SCAN.slice(SCAN.indexOf("function(context")));
    return toMeasuredParts(toPlain(evaluator.call(fn, context, {})));
}

/** One of `scenes/stock.fs`'s parts, scanned. */
function scanStock(stock: string): MeasuredPart[] {
    const context = evaluator.eval("newContextWithDefaults()");
    evaluator.eval(
        `${stock}(context, makeId("stock"))`,
        evaluator.module(resolve("fs/tests/featurescript/scenes/stock.fs")),
        { context }
    );
    return scan(context);
}

const inches = (value: number): unknown => expect.closeTo(value * INCH, 6);

const BOX_TUBE = {
    kind: CutKind.BAR,
    length: inches(10),
    section: {
        shape: "rectangle",
        width: inches(2),
        height: inches(1),
        wall: inches(0.125)
    }
};

it.each<[string, object]>([
    ["boxTube", BOX_TUBE],
    [
        "angle",
        {
            kind: CutKind.BAR,
            length: inches(8),
            section: {
                shape: "profile",
                width: inches(1),
                height: inches(1),
                wall: inches(0.125)
            }
        }
    ],
    [
        "hexShaft",
        {
            kind: CutKind.BAR,
            length: inches(6),
            section: { shape: "hex", width: inches(0.5), height: inches(0.5) }
        }
    ],
    [
        "spacer",
        {
            kind: CutKind.BAR,
            length: inches(0.375),
            section: {
                shape: "round",
                width: inches(0.5),
                height: inches(0.5),
                wall: inches(0.125)
            }
        }
    ],
    [
        "plateWithPocket",
        {
            kind: CutKind.SHEET,
            thickness: inches(0.25),
            length: inches(6),
            width: inches(4)
        }
    ],
    [
        "lightenedPlate",
        {
            kind: CutKind.SHEET,
            thickness: inches(0.25),
            length: inches(6),
            width: inches(4)
        }
    ],
    [
        "thickenedPlate",
        {
            kind: CutKind.SHEET,
            thickness: inches(0.25),
            length: inches(6),
            width: inches(4)
        }
    ],
    ["lightenedTube", BOX_TUBE],
    ["mistaggedTube", BOX_TUBE],
    [
        "steppedBlock",
        { kind: CutKind.OTHER, size: [inches(4), inches(3), inches(3)] }
    ],
    [
        "miteredFrame",
        {
            kind: CutKind.BAR,
            length: inches(12),
            section: {
                shape: "rectangle",
                width: inches(1),
                height: inches(1)
            },
            name: "1x1 Bar",
            angles: [expect.closeTo(0, 6), expect.closeTo(45, 6)]
        }
    ]
])(
    "measures a %s",
    (stock, expected) => {
        expect(scanStock(stock)).toEqual([
            { partId: expect.any(String), ...expected }
        ]);
    },
    60_000
);

it("measures every part of a Part Studio", () => {
    const kinds = scanStock("allStock").map((part) => part.kind);
    expect(kinds.sort()).toEqual([
        CutKind.BAR,
        CutKind.BAR,
        CutKind.BAR,
        CutKind.BAR,
        CutKind.BAR,
        CutKind.OTHER,
        CutKind.SHEET
    ]);
}, 60_000);

/** What the app makes of the only part a feature builds with its defaults, but for `choices`. */
function scanFeature(
    path: string,
    scene: string,
    choices: Record<string, string> = {}
): MeasuredPart {
    const made = runFeature(
        config.project(nodeFiles),
        evaluator,
        `${config.codeDir}/${path}.fs`,
        {
            choices: new Map(Object.entries(choices)),
            scene: evaluator.module(
                resolve(`fs/tests/featurescript/scenes/${scene}.fs`)
            )
        }
    );
    const [part, ...others] = scan(made.context);
    expect(others).toEqual([]);
    return part;
}

it("reads Robot frame's tube as its stock, its holes and all", () => {
    expect(scanFeature("released/frame/robotFrame", "edge")).toMatchObject({
        kind: CutKind.BAR,
        length: inches(12),
        section: {
            shape: "rectangle",
            width: inches(2),
            height: inches(1),
            wall: inches(1 / 16)
        },
        name: expect.stringContaining("2x1 Tube"),
        soldLengths: [inches(47)],
        angles: [expect.closeTo(0, 6), expect.closeTo(0, 6)]
    });
}, 60_000);

it("reads Robot nut strip as itself, not as the bar it's shaped like", () => {
    expect(
        scanFeature("released/nutStrip/robotNutStrip", "edge")
    ).toMatchObject({
        kind: CutKind.BAR,
        length: inches(12),
        section: { shape: "profile" },
        name: expect.stringContaining("Nut Strip")
    });
}, 60_000);

it("reads Robot shaft as its stock", () => {
    const shaft = scanFeature("released/shaft/robotShaft", "point");
    expect(shaft).toMatchObject({
        kind: CutKind.BAR,
        name: expect.stringContaining("Shaft"),
        soldLengths: expect.arrayContaining([expect.any(Number)])
    });
}, 60_000);

it("reads Robot spacer as printed", () => {
    expect(scanFeature("released/spacer/robotSpacer", "point")).toMatchObject({
        printedFrom: "Onyx"
    });
}, 60_000);

it("reads Robot belt as finished", () => {
    expect(scanFeature("released/belt/robotBelt", "pulleys")).toMatchObject({
        isFinished: true
    });
}, 60_000);
