/** Whether a robot's battery can come out without anything being taken apart. */
import { norm, sub, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import { closeTo } from "./close.ts";
import { isBattery } from "./electronics.ts";
import type { Assembly } from "./load.ts";
import { bumperFolders } from "./names.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { moved, near, type World, worldOf, worldsIn } from "./world.ts";

/** How far it's moved at a time, in millimeters: 1 in. */
const STEP = 25.4;
/** Places looked at before giving up, which says nothing. */
const MOST_PLACES = 6000;
/** How much smaller than it is it's taken to be, all around, in millimeters: 1/2 in, as it's tipped and wiggled past things. */
const WIGGLE = 12.7;
/** What's this near is what holds it, and is undone first: its strap or box, in millimeters. */
const HOLDS = 1;
/** And no bigger than this many of the battery, or it's the belly pan. */
const MOST_HOLDER = 2;
const WAYS: readonly Vec3[] = [
    [0, 0, 1],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, -1]
];

export function checkBatteryAccess(
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    if (assembly.file.kind !== "robot") return;
    const bumpers = bumperFolders(assembly);
    for (const [i, { part }] of start.entries()) {
        if (!isBattery(part)) continue;
        const inWay = new Set<World>();
        const isShut = assembly.poses.every((pose) => {
            const all = worldsIn(assembly, start, pose);
            const now = all[i];
            const holding = new Set(
                closeTo(now, all, HOLDS).filter(
                    (each) => sizeOf(each) < MOST_HOLDER * sizeOf(now)
                )
            );
            const met = whatKeepsIn(
                smaller(now),
                all.filter(
                    (each) =>
                        each !== now &&
                        !holding.has(each) &&
                        !each.part.model.fastener &&
                        !bumpers.some((folder) =>
                            each.part.id.startsWith(folder)
                        )
                )
            );
            // What's in the way in the first pose is what's named
            if (!inWay.size) met?.forEach((each) => inWay.add(each));
            return met !== undefined;
        });
        if (!isShut) continue;
        const ids = [...new Set([...inWay].map((each) => each.part.entry.id))];
        findings.push({
            check: "battery-access",
            severity: "consideration",
            parts: [part.entry.id, ...ids],
            message: `${labelOf(part.id)} can't come out without taking something apart.`,
            fix: `${listed(ids)} ${ids.length > 1 ? "are" : "is"} in the way. Consider a clear way out, up or to one side, in at least one pose, as it's changed before every match.`
        });
    }
}

/** From one corner of it to the other. */
function sizeOf({ part }: World): number {
    const [low, high] = part.model.geometry.bounds;
    return norm(sub(high, low));
}

/** The box that a battery fills, a bit smaller. */
function smaller({ part, at }: World): World {
    const { geometry } = part.model;
    const [low, high] = geometry.bounds;
    const mesh = boxAround(
        low.map((each) => each + WIGGLE) as Vec3,
        high.map((each) => each - WIGGLE) as Vec3
    );
    const model = { ...part.model, geometry: { ...geometry, mesh } };
    return worldOf({ ...part, model }, at);
}

function boxAround(low: Vec3, high: Vec3): Mesh {
    const corner = (i: number) =>
        [0, 1, 2].map((axis) => (i & (1 << axis) ? high : low)[axis]);
    // Each side's corners, counterclockwise from outside
    const sides = [
        [0, 2, 3, 1],
        [4, 5, 7, 6],
        [0, 1, 5, 4],
        [2, 6, 7, 3],
        [0, 4, 6, 2],
        [1, 3, 7, 5]
    ];
    const ways = [
        [0, 0, -1],
        [0, 0, 1],
        [0, -1, 0],
        [0, 1, 0],
        [-1, 0, 0],
        [1, 0, 0]
    ];
    return {
        triangles: new Float64Array(
            sides.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flatMap(corner))
        ),
        normals: new Float64Array(ways.flatMap((way) => [...way, ...way]))
    };
}

/** What's between a battery and every way out, or undefined where it comes out or can't be told. */
function whatKeepsIn(
    battery: World,
    others: readonly World[]
): World[] | undefined {
    const met = new Set<World>();
    const [low, high] = [0, 1].map((side) =>
        [0, 1, 2].map((axis) =>
            (side ? Math.max : Math.min)(
                ...others.map(({ box }) => box[side][axis])
            )
        )
    );
    const isOut = ({ box }: World) =>
        [0, 1, 2].some(
            (axis) => box[0][axis] > high[axis] || box[1][axis] < low[axis]
        );
    const seen = new Set(["0,0,0"]);
    // The last found first, and up before the rest, since most come out that way
    const next: Vec3[] = [[0, 0, 0]];
    while (next.length) {
        const from = next.pop()!;
        for (const way of WAYS.toReversed()) {
            const to = from.map((each, axis) => each + way[axis]) as Vec3;
            const key = to.join();
            if (seen.has(key)) continue;
            seen.add(key);
            if (seen.size > MOST_PLACES) return undefined;
            const now = moved(battery, to.map((each) => each * STEP) as Vec3);
            const into = others.find(
                (other) =>
                    near(now, other) && overlaps(now.placed, other.placed)
            );
            if (into) {
                met.add(into);
                continue;
            }
            if (isOut(now)) return undefined;
            next.push(to);
        }
    }
    return [...met];
}
