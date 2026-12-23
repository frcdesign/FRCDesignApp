/** A sketch's regions (`fs/src/eval/regions.ts`), and revolving one that has arcs whole (`revolved.ts`). */

import { beforeAll, expect, it } from "vitest";
import { loadGeometryKernel } from "../src/eval/geometry-node.ts";
import { sketchRegions, type Piece, type Region } from "../src/eval/regions.ts";
import type { Curve, Point } from "../src/eval/sketch.ts";
import { Solids } from "../src/eval/solids.ts";

beforeAll(loadGeometryKernel, 60_000);

const XY = { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], normal: [0, 0, 1] } satisfies Parameters<Solids["regionFace"]>[1];

function line(start: Point, end: Point): Curve {
    return { kind: "line", id: "line", construction: false, start, end } as unknown as Curve;
}

function polygon(...points: Point[]): Curve[] {
    return points.map((point, i) => line(point, points[(i + 1) % points.length]!));
}

function circle(center: Point, radius: number): Curve {
    const start: Point = [center[0] + radius, center[1]];
    return { kind: "circle", id: "circle", construction: false, center, radius, start, end: start } as unknown as Curve;
}

/** Each region's volume, extruded by 1 m, smallest first. */
function areas(regions: readonly Region[]): number[] {
    const solids = new Solids();
    return regions
        .map((region) => solids.extrude([solids.regionFace(region, XY)], [0, 0, 1], 0, 1).reduce((total, solid) => total + solids.volume(solid).volume, 0))
        .sort((a, b) => a - b);
}

const SQUARE = polygon([0, 0], [4, 0], [4, 4], [0, 4]);

it.each<[string, Curve[], number[]]>([
    ["a square", SQUARE, [16]],
    ["a hole and what fills it", [...SQUARE, circle([2, 2], 1)], [Math.PI, 16 - Math.PI]],
    ["squares sharing part of an edge", [...SQUARE, ...polygon([4, 1], [6, 1], [6, 3], [4, 3])], [4, 16]],
    ["overlapping squares", [...SQUARE, ...polygon([2, 2], [6, 2], [6, 6], [2, 6])], [4, 12, 12]],
    ["a square cut by a line that reaches past it", [...SQUARE, line([1, -1], [1, 5])], [4, 12]],
    ["loose ends left out", [...SQUARE, line([4, 4], [7, 7]), line([1, 1], [2, 2])], [16]],
    ["squares touching at a corner", [...SQUARE, ...polygon([4, 4], [6, 4], [6, 6], [4, 6])], [4, 16]],
    ["nested circles", [circle([0, 0], 3), circle([0, 0], 2), circle([0, 0], 1)], [Math.PI, 3 * Math.PI, 5 * Math.PI]]
])("finds %s", (_, curves, expected) => {
    const found = areas(sketchRegions(curves));
    expect(found).toHaveLength(expected.length);
    found.forEach((area, i) => expect(area).toBeCloseTo(expected[i]!, 6));
});

it("marks the regions inside another's hole as nested", () => {
    const regions = sketchRegions([...SQUARE, circle([2, 2], 1)]);
    expect(regions.map((region) => [region.holes.length, region.nested]).sort()).toEqual([[0, true], [1, false]]);
});

it("finds nothing in curves that don't close", () => {
    expect(sketchRegions([line([0, 0], [1, 0]), line([1, 0], [1, 1])])).toEqual([]);
});

it("revolves a profile with an arc into whole faces", () => {
    const solids = new Solids();
    // A 2 mm radius cylinder 3 mm tall, a hemisphere on it: in the XZ plane, about Z
    const mm = 1e-3;
    const [axisLow, low, high, top]: Point[] = [[0, 0], [2 * mm, 0], [2 * mm, 3 * mm], [0, 5 * mm]];
    const outer: Piece[] = [
        { kind: "line", start: axisLow!, end: low! },
        { kind: "line", start: low!, end: high! },
        { kind: "arc", start: high!, end: top!, center: [0, 3 * mm], radius: 2 * mm, sweep: Math.PI / 2 },
        { kind: "line", start: top!, end: axisLow! }
    ];
    const face = solids.regionFace({ outer, holes: [], nested: false }, { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], normal: [0, -1, 0] });
    const [solid] = solids.revolve([face], [[0, 0, 0], [0, 0, 1]], 0, 2 * Math.PI);
    expect(solids.shapeOf(solid!).faces.map((each) => solids.surface(each).type).sort()).toEqual(["cylinder", "plane", "sphere"]);
    expect(solids.volume(solid!).volume * 1e9).toBeCloseTo(Math.PI * 4 * 3 + (2 / 3) * Math.PI * 8, 6);
});
