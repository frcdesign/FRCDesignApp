import { bumperFolders } from "./names.ts";
import { categoryOf } from "./category.ts";
import type { Fastened } from "./fastened.ts";
import type { Units } from "./file.ts";
import { footprint, type Point } from "./footprint.ts";
import { add, dot, pointFrom, scale } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { holds } from "./overlap.ts";
import { areaOf, holesOf, joinedArea, outlineOf } from "./outline.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import type { Process } from "./settings.ts";
import { MM_IN } from "./shapes.ts";
import {
    besideAxis,
    byEntry,
    length,
    near,
    PARALLEL,
    type World
} from "./world.ts";

/** A tube's walls this thin or thinner bend in under a screw through both, in millimeters: 1/16 in. */
const THIN_WALL = 1.6;
/** The radius a 1/8 in router bit leaves, in millimeters. */
const BIT_RADIUS = 1.58;
/** Turns smaller than this, in degrees, are a curve drawn as straight lines. */
const SHARP_TURN = 30;

/** What a plate leaves around a small hole, in millimeters: 1/4 in. */
const HOLE_WALL = 6.35;
/** How many times what its holes need a plate can cover. */
const SPARE = 1.4;
/** Half as wide as a strip of plate between two holes has to be, in millimeters: 3/4 in. Assumed. */
const STRIP = 19.05;
/** How many times what joining its holes takes a plate drawn around them can cover. */
const SPREAD = 1.5;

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

/** Tubes that end at something, with nothing in them to screw it to. */
export function checkTubeEnds(
    worlds: readonly World[],
    welds: readonly (readonly string[])[],
    findings: Finding[]
): void {
    for (const tube of worlds) {
        const { part, at } = tube;
        const { entry } = part.entry;
        if (!("shape" in entry) || entry.shape !== "tube" || entry.mockup) {
            continue;
        }
        if (welds.some((pair) => pair.includes(part.id))) continue;
        const { bounds } = part.model.geometry;
        const [long, y, z] = bounds[1];
        const wall = part.model.wallMm ?? 0;
        const others = worlds.filter(
            (each) => each !== tube && !each.part.model.fastener
        );
        const holding = (points: Point3[], most: number) =>
            others.find(
                (each) =>
                    near(tube, { box: grown(each.box) }) &&
                    points.filter((point) =>
                        holds(each.placed, pointFrom(at, point))
                    ).length >= most
            );
        const against = [0, long].flatMap((end) => {
            const out = end ? 1 : -1;
            const [sideY, sideZ] = [y - wall / 2, z - wall / 2];
            const past = end + out * 0.5;
            const met = holding(
                [
                    [past, sideY, 0.3],
                    [past, -sideY, 0.3],
                    [past, 0.3, sideZ],
                    [past, 0.3, -sideZ]
                ],
                3
            );
            if (!met) return [];
            const inside = end - out * 4;
            const isFilled = holding(
                [0.35, 0.6, 0.8].flatMap((part): Point3[] => [
                    [inside, y * part, z * part],
                    [inside, -y * part, z * part],
                    [inside, y * part, -z * part],
                    [inside, -y * part, -z * part]
                ]),
                2
            );
            return isFilled ? [] : [met.part.id];
        });
        if (!against.length) continue;
        findings.push({
            check: "tube-plug",
            severity: "consideration",
            parts: [part.id, ...new Set(against)],
            message: `${labelOf(part.id)} has no plug where it meets ${listed(against)}.`,
            fix: "Consider a tube plug in its end, with screws into it."
        });
    }
}

type Point3 = [number, number, number];

function grown([low, high]: World["box"]): World["box"] {
    return [
        low.map((value) => value - 1) as Point3,
        high.map((value) => value + 1) as Point3
    ];
}

/** Plates with far more to them than their holes need. */
export function checkPlateSizes(assembly: Assembly, findings: Finding[]): void {
    const bumpers = bumperFolders(assembly);
    for (const part of eachEntry(assembly.parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        // Their boards are as long as the robot
        if (bumpers.some((folder) => id.startsWith(folder))) continue;
        if (categoryOf(part) !== "plate") continue;
        const holes = holesOf(entry);
        if (holes.length < 3) continue;
        const mm = MM_IN[units];
        const size = (area: number) =>
            `${Number(area.toPrecision(3))} sq ${units}`;
        if (!Array.isArray(entry.outline)) {
            if (entry.lighten) continue;
            const { outline, windows } = outlineOf(entry);
            const covered = [outline, ...windows].reduce(
                (sum, loop) => sum + areaOf(loop),
                0
            );
            const joining = joinedArea(
                holes.map(({ at, radius }) => ({
                    at,
                    radius: Math.max(
                        STRIP / mm,
                        radius + Math.max(radius / 2, HOLE_WALL / mm)
                    )
                }))
            );
            if (covered < joining * SPREAD) continue;
            findings.push({
                check: "plate-size",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} has a lot of plate between its holes.`,
                fix: `Consider arms from one to the next. It covers ${size(covered)}, and joining them takes about ${size(joining)}.`,
                inFile: "Give its outline links of only the holes next to each other"
            });
            continue;
        }
        const needed = areaOf(
            footprint(
                holes.flatMap(({ at: [x, y], radius }) => {
                    const reach = radius + Math.max(radius, HOLE_WALL / mm);
                    return around(reach).map(
                        ([dx, dy]): Point3 => [x + dx, y + dy, 0]
                    );
                })
            )
        );
        const own = Math.abs(areaOf(entry.outline));
        if (own < needed * SPARE) continue;
        findings.push({
            check: "plate-size",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} reaches well past its holes.`,
            fix: `Consider drawing its outline around them. It covers ${size(own)}, and they need about ${size(needed)}.`,
            inFile: 'Give its outline as { "wall": 0.25 }, with links for the holes to join'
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

/** Plates with corners a router can't cut, or that are sharp to touch. */
export function checkCorners({ parts }: Assembly, findings: Finding[]): void {
    for (const part of eachEntry(parts)) {
        const { id, entry, units } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        if (categoryOf(part) !== "plate") continue;
        const loops = [
            {
                name: "outline",
                ...(Array.isArray(entry.outline)
                    ? loopOf(
                          { outline: entry.outline, corner: entry.corner },
                          units,
                          false
                      )
                    : { inside: 0, outside: 0 })
            },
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
    { outline, corner = 0 }: { outline: readonly Point[]; corner?: number },
    units: Units,
    isCutout: boolean
): { inside: number; outside: number } {
    const isLeftTurn = areaOf(outline) > 0;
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

/** The longest a standoff is, in millimeters: 4 in. Much longer, and a screw through it is hard to find. */
const LONGEST_STANDOFF = 102;

/** Standoffs with a screw into each end, where one through them would do. */
export function checkStandoffs(
    fastened: readonly Fastened[],
    turning: readonly (readonly World[])[],
    findings: Finding[]
): void {
    const spinning = new Set(turning.map(([, shaft]) => shaft));
    const byShaft = new Map<World, World[]>();
    for (const { screw, nuts, held } of fastened) {
        if (nuts.length) continue;
        for (const each of held) {
            const { entry } = each.part.entry;
            if (!("shape" in entry) || entry.shape !== "shaft") continue;
            const long = each.part.model.geometry.bounds[1][2];
            const isAlong = Math.abs(dot(screw.at.z, each.at.z)) > PARALLEL;
            if (spinning.has(each) || long > LONGEST_STANDOFF || !isAlong) {
                continue;
            }
            byShaft.set(each, [...(byShaft.get(each) ?? []), screw]);
        }
    }
    const standoffs = [...byShaft].flatMap(([shaft, screws]) => {
        const ways = new Set(
            screws.map((screw) => dot(screw.at.z, shaft.at.z) > 0)
        );
        return ways.size === 2 ? [shaft] : [];
    });
    for (const [{ part }] of byEntry(standoffs)) {
        const { id } = part.entry;
        findings.push({
            check: "through-screw",
            severity: "consideration",
            parts: [id],
            message: `${labelOf(id)} takes a screw in each end.`,
            fix: "Consider one long screw through it all, with a nut. It's fewer parts, and nothing to tap."
        });
    }
}
