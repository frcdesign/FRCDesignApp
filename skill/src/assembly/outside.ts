import { roleOf } from "./electronics.ts";
import type { Fastened } from "./fastened.ts";
import {
    apart,
    cornersAt,
    footprint,
    frameOutline,
    outlineAt,
    outsideBy,
    type Point
} from "./footprint.ts";
import type { Assembly } from "./load.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { byEntry, length, type World, worldsIn } from "./world.ts";

/** What a screw's head can stick out past the frame, in millimeters: 1/4 in, and a little for a curve's flats. */
const MINOR = 6.5;
/** Metal no further out than this is flat against the frame, which keeps it from bending, in millimeters: 1/2 in. Assumed. */
const AGAINST = 12.7;
/** The least between the bumpers and the frame, in millimeters: a 1/4 in plate. */
const BUMPER_GAP = 6.35;
const STIFF =
    /aluminum|steel|titanium|brass|\bcarbon|6061|7075|5052|4130|2024|3003/i;
const WOOD = /wood|mdf/i;

/** What's hit in a match: the parts ever past the frame perimeter, which it gives, and the bumpers. */
export function checkOutside(
    assembly: Assembly,
    start: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): Set<string> {
    const { file, poses } = assembly;
    if (!file.limits?.frame) return new Set();
    const frame = frameOutline(assembly);
    checkBumperGap(assembly, start, frame, findings);

    const outside = new Set<string>();
    const isFlat = new Map<string, boolean>();
    for (const pose of poses) {
        for (const world of worldsIn(assembly, start, pose)) {
            const { id } = world.part;
            if (!isPast(frame, world, MINOR)) continue;
            outside.add(id);
            isFlat.set(
                id,
                isFlat.get(id) !== false && !isPast(frame, world, AGAINST)
            );
        }
    }
    const out = start.filter(({ part }) => outside.has(part.id));
    checkStiff(
        out.filter(({ part }) => !isFlat.get(part.id)),
        fastened,
        findings
    );
    const wheels = out.filter(({ part }) =>
        part.model.part?.startsWith("wheels/")
    );
    const senses = assembly.parts.some((part) => roleOf(part) === "sensor");
    if (file.kind === "robot" && wheels.length && !senses) {
        findings.push({
            check: "piece-sensor",
            severity: "consideration",
            parts: [...new Set(wheels.map(({ part }) => part.entry.id))],
            message: "Nothing tells the robot it has a game piece.",
            fix: "Consider a sensor that sees it where it's held, such as a distance sensor or beam break.",
            inFile: 'Add the sensor, with electrical: "sensor"'
        });
    }
    return outside;
}

function isPast(
    frame: readonly Point[],
    { part, at, box }: World,
    most: number
): boolean {
    const [[x0, y0], [x1, y1]] = box;
    const isNear = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
    ].every(([x, y]) => outsideBy(frame, [x, y]) <= most);
    if (isNear) return false;
    return outlineAt(part.model.geometry.mesh, at).some(
        ([x, y]) => outsideBy(frame, [x, y]) > most
    );
}

/** Metal plates and tubes, but for a small one that only stiffens a bigger plastic one. */
function checkStiff(
    out: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const isMetal = ({ part }: World) => STIFF.test(part.model.material ?? "");
    const isMade = ({ part: { entry, model } }: World) =>
        "shape" in entry.entry &&
        (entry.entry.shape === "plate" || entry.entry.shape === "tube") &&
        model.part === undefined;
    const stiff = out.filter((world) => {
        if (!isMade(world) || !isMetal(world)) return false;
        return !fastened.some(
            ({ held }) =>
                held.includes(world) &&
                held.some(
                    (other) =>
                        isMade(other) &&
                        !isMetal(other) &&
                        sizeOf(world) < sizeOf(other) * 0.7
                )
        );
    });
    for (const parts of byEntry(stiff)) {
        const { part } = parts[0];
        findings.push({
            check: "outside-frame",
            severity: "consideration",
            parts: [part.entry.id],
            message: `${labelOf(part.entry.id)} is metal, and goes outside the frame.`,
            fix: "Consider polycarbonate, with small metal plates where it needs them. What bends and springs back lasts longer than what's stiff."
        });
    }
}

/** From one corner of it to the other. */
function sizeOf({ part }: World): number {
    const [low, high] = part.model.geometry.bounds;
    return Math.hypot(...high.map((value, i) => value - low[i]));
}

function checkBumperGap(
    { file: { units } }: Assembly,
    start: readonly World[],
    frame: readonly Point[],
    findings: Finding[]
): void {
    const near = start.flatMap((world) => {
        const { entry, model } = world.part;
        if (!WOOD.test(model.material ?? "")) return [];
        const board = footprint(
            cornersAt(world.part.model.geometry.mesh, world.at)
        );
        // Bumpers go all the way around, so a board under the robot isn't one
        const middle = [0, 1].map(
            (axis) =>
                board.reduce((sum, point) => sum + point[axis], 0) /
                board.length
        ) as Point;
        if (outsideBy(frame, middle) === 0) return [];
        const gap = apart(frame, board);
        return gap < BUMPER_GAP - 0.05 ? [{ id: entry.id, gap }] : [];
    });
    if (!near.length) return;
    const ids = [...new Set(near.map(({ id }) => id))];
    findings.push({
        check: "bumper-gap",
        severity: "consideration",
        parts: ids,
        message: `${listed(ids)} ${ids.length > 1 ? "are" : "is"} too close to the frame for a plate to fit between.`,
        fix: `Consider ${length(BUMPER_GAP, units)} or a bit more between the bumper wood and the frame. There's ${length(Math.min(...near.map(({ gap }) => gap)), units)}.`
    });
}
