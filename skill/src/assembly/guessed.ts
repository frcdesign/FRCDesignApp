/** How a part from CAD is likely made, where its shape shows it. A print and a milled block look alike, so neither is guessed. */
import { actsOf } from "./acts.ts";
import { type Bar, barOf } from "./bar.ts";
import { dot, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import type { Part } from "./load.ts";
import { plateShapeOf } from "./plate-shape.ts";
import type { PartCategory, PlateShape } from "./scene.ts";
import { MM_IN } from "./shapes.ts";

/** Sheet as it's sold in the US and in metric, in millimeters. */
const SHEETS = [
    ...[1 / 16, 0.08, 0.09, 0.1, 1 / 8, 3 / 16, 1 / 4, 3 / 8, 1 / 2, 3 / 4].map(
        (inches) => inches * MM_IN.in
    ),
    3,
    6
];
/** How wide tube is sold, in millimeters. */
const TUBES = [0.5, 0.75, 1, 1.5, 2, 2.5, 3].map((inches) => inches * MM_IN.in);
const SAME_SHEET = 0.08;
const SAME_TUBE = 0.5;
/** Bar's sizes, in millimeters, and how many times as long as it's wide a cut of it is at least. */
const BARS = [6, 52];
const BAR_LENGTH = 2.8;
/** How far from both faces of a sheet a pocket's floor is, in millimeters. */
const AT_FACE = 0.05;

const known = new WeakMap<Mesh, { category?: PartCategory }>();

/** Nothing where its shape doesn't say, or for a gear or pulley, whose shape says what it does instead. */
export function guessedCategory(part: Part): PartCategory | undefined {
    const role = actsOf(part.entry)?.as;
    if (role) return role === "shaft" ? "stock" : undefined;
    const { entry } = part.entry;
    if (!("step" in entry)) return undefined;
    if (/(^|[^a-z])(3d ?)?print(ed)?\b/i.test(entry.step)) return "print";
    const { mesh } = part.model.geometry;
    const found = known.get(mesh) ?? { category: fromShape(mesh) };
    known.set(mesh, found);
    return found.category;
}

function fromShape(mesh: Mesh): PartCategory | undefined {
    const bar = barOf(mesh);
    if (bar && isSold(bar)) return "stock";
    const plate = plateShapeOf(mesh);
    const isSheet =
        plate &&
        isIn(SHEETS, plate.thickness, SAME_SHEET) &&
        !hasFloor(mesh, plate);
    return isSheet ? "plate" : undefined;
}

/** Whether anything flat is partway through it, which cutting a sheet out can't leave. */
function hasFloor(
    { triangles, normals }: Mesh,
    { normal, thickness }: PlateShape
): boolean {
    const heights: number[] = [];
    for (let i = 0; i < triangles.length; i += 9) {
        const [x, y, z] = normals.subarray(i / 3, i / 3 + 3);
        if (Math.abs(dot([x, y, z], normal)) < 0.9999) continue;
        const corner = [...triangles.subarray(i, i + 3)] as Vec3;
        heights.push(dot(corner, normal));
    }
    const top = heights.reduce((a, b) => Math.max(a, b), -Infinity);
    return heights.some(
        (height) => height < top - AT_FACE && height > top - thickness + AT_FACE
    );
}

function isSold({ profile, across, long }: Bar): boolean {
    if (profile === "rectangle") {
        return (
            across.every((each) => isIn(TUBES, each, SAME_TUBE)) &&
            long > Math.max(...across) / 2
        );
    }
    const [wide] = across;
    return wide >= BARS[0] && wide <= BARS[1] && long > BAR_LENGTH * wide;
}

function isIn(sizes: readonly number[], size: number, off: number): boolean {
    return sizes.some((each) => Math.abs(each - size) < off);
}
