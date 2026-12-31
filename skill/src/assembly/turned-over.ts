/** Parts put on backwards. */
import { add, pointFrom, scale, sub, type Vec3 } from "./frames.ts";
import { overlaps } from "./overlap.ts";
import { touches } from "./floating.ts";
import { near, type World, worldOf } from "./world.ts";

/** Parts whose cables, screen or lens say which way they go. */
const FACING = /^(electronics|blockElectronics|sensors)\//;

const HALF_TURNS: Vec3[] = [
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1]
];

/** Whether a part that runs into others would only sit against them turned over where it is. */
export function clearsTurnedOver(
    world: World,
    worlds: readonly World[]
): boolean {
    const { part, at } = world;
    if (part.model.fastener || FACING.test(part.model.part ?? "")) return false;
    const hit = worlds.filter((other) => isIn(world, other));
    const [least, most] = part.model.geometry.bounds;
    const middle = scale(add(least, most), 0.5);
    return HALF_TURNS.some((turn) => {
        const [x, y, z] = [at.x, at.y, at.z].map((axis, i) =>
            scale(axis, turn[i])
        );
        const turned = { origin: at.origin, x, y, z };
        const off = sub(pointFrom(at, middle), pointFrom(turned, middle));
        const there = worldOf(part, {
            ...turned,
            origin: add(at.origin, off)
        });
        return (
            !worlds.some((other) => other !== world && isIn(there, other)) &&
            hit.every((other) => touches(there, other))
        );
    });
}

function isIn(world: World, other: World): boolean {
    return (
        other !== world &&
        near(world, other) &&
        overlaps(world.placed, other.placed)
    );
}
