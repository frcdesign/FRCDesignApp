import { roleOf } from "./electronics.ts";
import type { Fastened } from "./fastened.ts";
import {
    apart,
    footprint,
    footprintAt,
    frameOutline,
    outsideBy,
    type Point
} from "./footprint.ts";
import type { Vec3 } from "./frames.ts";
import { type Assembly, startingPoseOf } from "./load.ts";
import { bumperFolders } from "./names.ts";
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

/** What's past the frame perimeter in the starting configuration, but for the bumpers and what a screw's head sticks out. */
export function checkStartingConfiguration(
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    const { file } = assembly;
    if (!file.limits?.frame) return;
    const named = frameOutline(assembly);
    const bumpers = bumperFolders(assembly);
    const pose = startingPoseOf(file);
    const robot = worldsIn(assembly, start, pose).filter(
        ({ part }) => !bumpers.some((folder) => part.id.startsWith(folder))
    );
    const moving = new Set(
        assembly.poses.flatMap((each) =>
            worldsIn(assembly, start, each).flatMap((world, i) =>
                world === start[i] ? [] : [world.part.id]
            )
        )
    );
    // The rules measure around whatever's fixed to the frame, so a plate flat on its outside is part of it
    const frame = footprint([
        ...named.map(([x, y]): Vec3 => [x, y, 0]),
        ...robot
            .filter(
                (world) =>
                    isPlateOrTube(world) &&
                    !moving.has(world.part.id) &&
                    isPast(named, world, 0.05) &&
                    !isPast(named, world, AGAINST)
            )
            .flatMap(({ part, at }) =>
                footprintAt(part.model.geometry.mesh, at).map(
                    ([x, y]): Vec3 => [x, y, 0]
                )
            )
    ]);
    const past = robot.filter((world) => isPast(frame, world, MINOR));
    if (!past.length) return;
    const reach = Math.max(
        ...past.flatMap(({ part, at }) =>
            footprintAt(part.model.geometry.mesh, at).map((point) =>
                outsideBy(frame, point)
            )
        )
    );
    const ids = [...new Set(past.map(({ part }) => part.entry.id))];
    const others = ids.length > 3 ? ids.length - 2 : 0;
    const what = others
        ? `${ids.slice(0, 2).map(labelOf).join(", ")} and ${others} more parts`
        : listed(ids);
    findings.push({
        check: "starting-configuration",
        severity: "error",
        parts: ids,
        message: `${what} ${ids.length > 1 ? "are" : "is"} past the frame perimeter in the starting configuration.`,
        fix: `Fold or slide in what's out, by ${length(reach, file.units)}. When a match starts, only the bumpers and small things, such as screw heads, can be past it.`,
        inFile:
            pose === "start"
                ? "If it starts folded another way, make that a pose, and name it as startingPose"
                : `startingPose is ${pose}`,
        ...(pose === "start" ? {} : { pose })
    });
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
    return footprintAt(part.model.geometry.mesh, at).some(
        (point) => outsideBy(frame, point) > most
    );
}

function isPlateOrTube({ part: { entry, model } }: World): boolean {
    return (
        "shape" in entry.entry &&
        (entry.entry.shape === "plate" || entry.entry.shape === "tube") &&
        model.part === undefined
    );
}

/** Metal plates and tubes, but for a small one that only stiffens a bigger plastic one. */
function checkStiff(
    out: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const isMetal = ({ part }: World) => STIFF.test(part.model.material ?? "");
    const stiff = out.filter((world) => {
        if (!isPlateOrTube(world) || !isMetal(world)) return false;
        return !fastened.some(
            ({ held }) =>
                held.includes(world) &&
                held.some(
                    (other) =>
                        isPlateOrTube(other) &&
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
            message: `${labelOf(part.entry.id)} is metal, and goes outside the frame, where it gets hit.`,
            fix: "Consider polycarbonate, which bends and springs back where metal stays bent. Small metal plates can stiffen it where it needs them."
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
        const board = footprintAt(world.part.model.geometry.mesh, world.at);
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
