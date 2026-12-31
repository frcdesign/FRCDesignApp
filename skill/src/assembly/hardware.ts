import { longer } from "./changes.ts";
import type { Fastened } from "./fastened.ts";
import type { Units } from "./file.ts";
import { frameOutline, spanAt } from "./footprint.ts";
import { dot, scale } from "./frames.ts";
import type { Assembly } from "./load.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { rod } from "./tool-access.ts";
import { besideAxis, byEntry, length, near, type World } from "./world.ts";
import { categoryOf } from "./category.ts";

/** How far apart two collars can be and still be side by side, in millimeters. */
const TOUCHING = 1;
const SAME_AXIS = 0.3;
/** How far from upright a screw can lean and still have its head toward a side, as a cosine. */
const LEVEL = 0.1;
/** How near the middle of a robot neither of a screw's ends is outside, in millimeters: 3 in. */
const MIDDLE = 76;
/** Half a lock nut's width and all of its height, in screw widths. */
const NUT_RADIUS = 1.15;
const NUT_HEIGHT = 1.25;
/** How far short of the far side of a nut strip a screw can stop, in millimeters: 1/16 in. */
const NEARLY_THROUGH = 1.7;

/** Whether it clamps onto a shaft. */
export function isCollar({ part }: World): boolean {
    return part.model.part?.startsWith("shaftHardware/collar") ?? false;
}

/** Clamping collars side by side on a shaft, where one and a spacer would do. */
export function checkCollars(
    worlds: readonly World[],
    findings: Finding[]
): void {
    const collars = worlds.filter(isCollar);
    collars.forEach((one, i) => {
        const [from, to] = one.part.model.geometry.bounds.map(([, , z]) => z);
        for (const other of collars.slice(i + 1)) {
            const ends = other.part.model.geometry.bounds.map(([, , z]) => z);
            const beside = besideAxis(
                {
                    radius: 0,
                    start: along(other, ends[0]),
                    end: along(other, ends[1])
                },
                one.at.origin,
                one.at.z
            );
            if (!beside || beside.offset > SAME_AXIS) continue;
            const apart = Math.max(beside.from - to, from - beside.to);
            if (apart > TOUCHING) continue;
            const ids = [one.part.id, other.part.id];
            findings.push({
                check: "paired-collars",
                severity: "consideration",
                parts: ids,
                message: `${listed(ids)} are side by side.`,
                fix: "Consider one collar, with a 3D printed spacer in the other's place. It's lighter, and one less to tighten."
            });
        }
    });
}

function along({ at }: World, z: number): World["at"]["origin"] {
    return at.origin.map((value, i) => value + at.z[i] * z) as typeof at.origin;
}

/** What's where a lock nut would go around a screw's axis, on from a distance along it. */
export function inNutsPlace(
    worlds: readonly World[],
    at: World["at"],
    from: number,
    radius: number,
    around: readonly World[]
): World | undefined {
    const mesh = rod(
        [0, 0, from + 0.1],
        [0, 0, 1],
        radius * 2 * NUT_RADIUS,
        radius * 2 * NUT_HEIGHT
    );
    const nut = { placed: { mesh, at }, box: spanAt(mesh, at) };
    return worlds.find(
        (each) =>
            !around.includes(each) &&
            near(nut, each) &&
            overlaps(nut.placed, each.placed)
    );
}

/** Nuts on the outside of a robot, with their screws' heads inside and room there for the nuts. */
export function checkNutSides(
    assembly: Assembly,
    worlds: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const { file } = assembly;
    if (!file.limits?.frame) return;
    const frame = frameOutline(assembly);
    const middle = [0, 1].map((axis) => {
        const along = frame.map((point) => point[axis]);
        return (Math.min(...along) + Math.max(...along)) / 2;
    });
    const outward = fastened.flatMap(({ screw, nuts, radius }) => {
        const { origin, z } = screw.at;
        if (!nuts.length || Math.abs(z[2]) > LEVEL) return [];
        const away = [0, 1].reduce(
            (sum, i) => sum + (middle[i] - origin[i]) * z[i],
            0
        );
        return away > MIDDLE &&
            !inNutsPlace(worlds, screw.at, 0, radius, [screw])
            ? nuts
            : [];
    });
    for (const nuts of byEntry(outward)) {
        const ids = nuts.map(({ part }) => part.id);
        const isMany = ids.length > 1;
        findings.push({
            check: "nut-side",
            severity: "consideration",
            parts: ids,
            message: `${listed(ids)} ${isMany ? "are" : "is"} on the outside.`,
            fix: `Consider turning ${isMany ? "their screws" : "its screw"} around, with the head outside. A driver gets to that more easily than a wrench does.`
        });
    }
}

/** Screws into a plate's own threads, with room for a lock nut behind it. */
export function checkTapped(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const tapped = fastened.flatMap(({ screw, nuts, held, radius }) => {
        if (nuts.length) return [];
        const { origin } = screw.at;
        const axis = scale(screw.at.z, -1);
        const plate = held.find(({ part, at }) => {
            const { entry } = part.entry;
            return (
                "shape" in entry &&
                entry.shape === "plate" &&
                categoryOf(part) === "plate" &&
                part.model.taps.length > 0 &&
                Math.abs(dot(at.z, axis)) > 1 - LEVEL
            );
        });
        const hole = plate?.holes
            .map((each) => ({ ...each, ...besideAxis(each, origin, axis) }))
            .find(
                ({ offset = Infinity, radius: own }) =>
                    offset < SAME_AXIS && own < radius
            );
        if (!plate || hole?.to === undefined) return [];
        const behind = { ...screw.at, z: axis };
        return !inNutsPlace(worlds, behind, hole.to, radius, [screw, plate])
            ? [{ screw, plate }]
            : [];
    });
    for (const screws of byEntry(tapped.map(({ screw }) => screw))) {
        const ids = screws.map(({ part }) => part.id);
        const plates = tapped
            .filter(({ screw }) => screws.includes(screw))
            .map(({ plate }) => plate.part.id);
        findings.push({
            check: "tapped-plate",
            severity: "consideration",
            parts: [...ids, ...new Set(plates)],
            message: `${listed(ids)} ${ids.length > 1 ? "thread" : "threads"} into ${listed(plates)}.`,
            fix: `Consider lock nuts behind ${plates.every((each) => each === plates[0]) ? labelOf(plates[0]) : "them"}. They don't shake loose, and there's nothing to tap.`
        });
    }
}

export function isNutStrip({ part }: World): boolean {
    const { entry } = part.entry;
    return "shape" in entry && entry.shape === "nutStrip";
}

/** Screws that stop partway through a nut strip, with room to go on. */
export function checkStripThreads(
    fastened: readonly Fastened[],
    units: Units,
    findings: Finding[]
): void {
    const short = fastened.flatMap(({ screw, shortIn }) =>
        shortIn
            .filter(({ engaged, depth }) => depth - engaged > NEARLY_THROUGH)
            .map((each) => ({ screw, ...each }))
    );
    for (const screws of byEntry(short.map(({ screw }) => screw))) {
        const own = short.filter(({ screw }) => screws.includes(screw));
        const ids = [...new Set(screws.map(({ part }) => part.id))];
        const strips = [...new Set(own.map(({ strip }) => strip.part.id))];
        const least = own.reduce((a, b) => (b.engaged < a.engaged ? b : a));
        const more = Math.min(...own.map((each) => each.depth - each.engaged));
        findings.push({
            check: "strip-thread",
            severity: "consideration",
            parts: [...ids, ...strips],
            message: `${listed(ids)} ${ids.length > 1 ? "use" : "uses"} only ${length(least.engaged, units)} of the ${length(least.depth, units)} of threads in ${listed(strips)}.`,
            fix: `Consider ${ids.length > 1 ? "screws" : "one"} ${length(more, units)} longer. Soft aluminum threads strip less easily when a screw uses them all.`,
            changes: [longer(screws[0].part, more)]
        });
    }
}
