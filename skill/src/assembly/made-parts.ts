import { categoryOf } from "./category.ts";
import type { Fastened } from "./fastened.ts";
import type { PartEntry, Units } from "./file.ts";
import type { Point } from "./footprint.ts";
import { add, pointFrom, scale } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { holds } from "./overlap.ts";
import { type Finding, labelOf } from "./report.ts";
import type { Process } from "./settings.ts";
import { MM_IN } from "./shapes.ts";
import { besideAxis, length, PARALLEL, type World } from "./world.ts";

/** A tube's walls this thin or thinner bend in under a screw through both, in millimeters: 1/16 in. */
const THIN_WALL = 1.6;
/** The radius a 1/8 in router bit leaves, in millimeters. */
const BIT_RADIUS = 1.58;
/** Turns smaller than this, in degrees, are a curve drawn as straight lines. */
const SHARP_TURN = 30;

const MADE_BY: Record<Process, string> = {
    pocketed: "needs pockets milled part of the way through",
    billet: "has to be milled from billet",
    lathe: "has to be made on a lathe"
};

/** Parts made a way the team hasn't said it can, or that nobody has said how to make. */
export function checkShop(
    { parts, settings }: Assembly,
    findings: Finding[]
): void {
    for (const part of eachEntry(parts)) {
        const { id, entry } = part.entry;
        const category = categoryOf(part);
        const isPocketed =
            category === "pocketed" ||
            (category === "plate" && "step" in entry && hasPockets(part));
        const process = isPocketed ? "pocketed" : category;
        if (
            process === "pocketed" ||
            process === "billet" ||
            process === "lathe"
        ) {
            if (settings.allow.includes(process)) continue;
            findings.push({
                check: "shop",
                severity: "error",
                parts: [id],
                message: `${labelOf(id)} ${MADE_BY[process]}.`,
                fix: "Make it another way, unless your team can do that.",
                inFile: `Only if the person says they can, add "${process}" to allow in frcdesign.json`
            });
        } else if (process === "other") {
            const isUnsaid = !("category" in entry && entry.category);
            findings.push({
                check: "shop",
                severity: isUnsaid ? "warning" : "consideration",
                parts: [id],
                ...(isUnsaid
                    ? {
                          message: `Nothing says how ${labelOf(id)} is made.`,
                          inFile: "Give it a category, or buy if it's bought"
                      }
                    : {
                          message: `${labelOf(id)} may be hard to make.`,
                          fix: "Check that your team can. It isn't cut stock, a plate or a print."
                      })
            });
        }
    }
}

/** Tube with holes of the team's own, which takes longer to make and to change than prepunched. */
export function checkTubes({ parts }: Assembly, findings: Finding[]): void {
    for (const { entry } of eachEntry(parts)) {
        const { entry: made, id } = entry;
        if (!("shape" in made) || made.shape !== "tube") continue;
        if (made.stock || made.buy || made.mockup) continue;
        findings.push({
            check: "custom-tube",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} is custom tube.`,
            fix: "Consider prepunched tube, whose holes fit most parts, or a plate if it's short.",
            inFile: "Give it stock instead of size and wall. parts stock lists them"
        });
    }
}

/** Whether a plate along one of its own axes has a flat face between its top and bottom. */
function hasPockets({ model }: Part): boolean {
    const { bounds, mesh } = model.geometry;
    const sizes = [0, 1, 2].map((axis) => bounds[1][axis] - bounds[0][axis]);
    const axis = sizes.indexOf(Math.min(...sizes));
    const { triangles, normals } = mesh;
    for (let i = 0; i < normals.length; i += 3) {
        if (Math.abs(normals[i + axis]) < PARALLEL) continue;
        const at = triangles[i * 3 + axis];
        if (at > bounds[0][axis] + 0.05 && at < bounds[1][axis] - 0.05) {
            return true;
        }
    }
    return false;
}

function eachEntry(parts: readonly Part[]): Part[] {
    const seen = new Set<string>();
    return parts.filter(({ entry }) => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
    });
}

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** Plates with corners a router can't cut, or that are sharp to touch. */
export function checkCorners({ parts }: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (categoryOf(part) !== "plate") continue;
        const loops = [
            { name: "outline", ...loopOf(entry, units, false) },
            ...(entry.cutouts ?? []).map((cutout, i) => ({
                name: `cutout ${i + 1}`,
                ...loopOf(cutout, units, true)
            }))
        ].filter(({ inside, outside }) => inside + outside > 0);
        if (!loops.length) continue;
        const names = loops.map(({ name }) => name).join(" and ");
        const isUncut = loops.some(({ inside }) => inside);
        findings.push({
            check: "sharp-corner",
            severity: "warning",
            parts: [id],
            message: `${labelOf(id)} has unfilleted corners.`,
            inFile: `Give its ${names} a corner${isUncut ? ", of 0.0625 in or more inside, which is what a 1/8 in router bit leaves" : ""}`
        });
    }
}

/** How many of a loop's corners are sharp, by whether they're inside ones: those the plate goes around. */
function loopOf(
    { outline, corner = 0 }: Pick<Plate, "outline" | "corner">,
    units: Units,
    isCutout: boolean
): { inside: number; outside: number } {
    const isLeftTurn = area(outline) > 0;
    let inside = 0;
    let outside = 0;
    outline.forEach((at, i) => {
        const before = outline.at(i - 1)!;
        const after = outline[(i + 1) % outline.length];
        const a = [at[0] - before[0], at[1] - before[1]];
        const b = [after[0] - at[0], after[1] - at[1]];
        const turn =
            (Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) *
                180) /
            Math.PI;
        if (Math.abs(turn) < SHARP_TURN) return;
        const isConvex = turn > 0 === isLeftTurn;
        if (isConvex !== isCutout) {
            if (corner === 0) outside++;
        } else if (corner * MM_IN[units] < BIT_RADIUS) inside++;
    });
    return { inside, outside };
}

function area(outline: readonly Point[]): number {
    return outline.reduce((sum, [x, y], i) => {
        const [nextX, nextY] = outline[(i + 1) % outline.length];
        return sum + x * nextY - nextX * y;
    }, 0);
}

/** Screws clamping both walls of a thin tube, with nothing in it to press against. */
export function checkCrushing(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    units: Units,
    findings: Finding[]
): void {
    for (const { screw, held, tip, radius } of fastened) {
        const { origin } = screw.at;
        const axis = scale(screw.at.z, -1);
        for (const tube of held) {
            const wall = tube.part.model.wallMm;
            if (wall === undefined || wall > THIN_WALL) continue;
            // Its hole in each wall, along the screw
            const spans = tube.holes.flatMap((hole) => {
                const beside = besideAxis(hole, origin, axis);
                return beside && beside.offset < hole.radius ? [beside] : [];
            });
            const from = Math.min(...spans.map((span) => span.from));
            const to = Math.max(...spans.map((span) => span.to));
            if (to - from < wall * 3 || from < -0.5 || tip < to - 0.1) continue;
            const inside = [0.1, 0.5, 0.9].map(
                (part) => from + wall + (to - from - wall * 2) * part
            );
            const isFilled = worlds.some(
                (each) =>
                    each !== tube &&
                    each !== screw &&
                    inside.every((depth) =>
                        around(radius + 1).some(([x, y]) =>
                            holds(
                                each.placed,
                                add(
                                    pointFrom(screw.at, [x, y, 0]),
                                    scale(axis, depth)
                                )
                            )
                        )
                    )
            );
            if (isFilled) continue;
            findings.push({
                check: "tube-crush",
                severity: "consideration",
                parts: [screw.part.id, tube.part.id],
                message: `${labelOf(screw.part.id)} can crush ${labelOf(tube.part.id)}.`,
                fix: `Put a block or spacer inside the tube, or fasten to one wall. Its walls are ${length(wall, units)} thick.`,
                atMm: origin
            });
        }
    }
}

function around(radius: number): Point[] {
    return Array.from({ length: 8 }, (_, i): Point => {
        const angle = (i * Math.PI) / 4;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
}
