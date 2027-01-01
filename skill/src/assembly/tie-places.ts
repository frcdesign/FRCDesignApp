/** Where a zip tie fits: around a rib, an edge or a standoff that wires can lie along. */
import {
    add,
    cross,
    dot,
    norm,
    scale,
    sub,
    unit,
    type Vec3,
    within
} from "./frames.ts";
import { MM_IN } from "./shapes.ts";
import { apart, type Group, isSmall, type Room, type Solid } from "./room.ts";

export interface TiePlace {
    part: string;
    group: Group;
    /** The middle of its rib's face, the way out of that, and the way wires run along it. */
    at: Vec3;
    up: Vec3;
    run: Vec3;
    across: number;
    thickness: number;
    /** The connector that's there already, where it isn't a new tie. */
    given?: string;
    /** Wires go through it, rather than lie on it. */
    isHole?: boolean;
}

/** The widest and thickest a zip tie goes around, and the room it needs beside that, in millimeters. */
const MOST_ACROSS = 32;
const MOST_THICK = 32;
const BESIDE = 3;
/** Where faces are looked at, and how close places on them can be. */
const SAMPLE = 6;
const SPACING = 18;
/** How many ways around a rib can go. */
const WAYS = 8;
/** How far a band stands off its rib, and about half its width, in millimeters. */
const BAND = 1.3;
/** What a thin wire lying there needs. */
const ROOM = 3;

/** The ties and holes for wires that the robot's own files have. */
export function givenPlaces(
    room: Room,
    isNear: (point: Vec3, group: Group, spare: number) => boolean,
    isLeftOut: (name: string) => boolean
): TiePlace[] {
    return room.solids.flatMap(({ part, at, group }) => {
        const { entry, connectors, units } = part.entry;
        const made =
            "shape" in entry &&
            (entry.shape === "plate" || entry.shape === "tube") &&
            entry.ties;
        const given = [
            ...Object.entries(made || {}).map(
                ([name, { across }]) => [name, across] as const
            ),
            ...Object.entries(entry.connectors ?? {}).flatMap(
                ([name, { hole, tie }]) =>
                    hole || tie ? [[name, tie?.across] as const] : []
            )
        ];
        return given.flatMap(([name, across]) => {
            if (isLeftOut(name)) return [];
            const frames = connectors.get(name) ?? [];
            return frames.flatMap((each, i): TiePlace[] => {
                const { origin, x, z } = within(at, each);
                if (!isNear(origin, group, 0)) return [];
                const isHole = across === undefined;
                return [
                    {
                        part: part.id,
                        group,
                        at: origin,
                        up: isHole ? x : z,
                        run: isHole ? z : x,
                        across: (across ?? 0) * MM_IN[units],
                        thickness: 0,
                        isHole,
                        given: frames.length > 1 ? `${name}#${i + 1}` : name
                    }
                ];
            });
        });
    });
}

/** What's made to be built on, rather than bought to do something. */
function isStructure(part: string | undefined): boolean {
    return (
        part === undefined ||
        /^(tubes?|structure|standoffs?|plates?)/i.test(part)
    );
}

export function tiePlaces(
    room: Room,
    isNear: (point: Vec3, group: Group, spare: number) => boolean
): TiePlace[] {
    const found: TiePlace[] = [];
    for (const solid of room.solids) {
        const { part, group, isTurning } = solid;
        if (isTurning || isSmall(part) || !isStructure(part.model.part))
            continue;
        if (part.id.includes("#")) continue;
        const [least, most] = solid.bounds;
        const middle = scale(add(least, most), 0.5);
        if (!isNear(middle, group, apart(least, most) / 2)) continue;
        const triangles = room.trianglesOf(solid);
        const around = room.around(group);
        const seen = new Set<string>();
        for (const [a, b, c] of triangles.all()) {
            const normal = cross(sub(b, a), sub(c, a));
            if (norm(normal) < 1) continue;
            const size = Math.max(apart(a, b), apart(b, c), apart(c, a));
            if (!isNear(a, group, size)) continue;
            const up = unit(normal);
            const down = scale(up, -1);
            const steps = Math.max(1, Math.ceil(size / SAMPLE));
            for (let i = 0; i < steps; i++) {
                for (let j = 0; j < steps - i; j++) {
                    const point = add(
                        a,
                        add(
                            scale(sub(b, a), (i + 1 / 3) / steps),
                            scale(sub(c, a), (j + 1 / 3) / steps)
                        )
                    );
                    if (!isNear(point, group, 0)) continue;
                    const key = [
                        ...point.map((value) =>
                            Math.round(value / SAMPLE / 1.4)
                        ),
                        ...up.map((value) => Math.round(value * 2))
                    ].join();
                    if (seen.has(key)) continue;
                    seen.add(key);
                    const thickness = triangles.hit(
                        sub(point, scale(up, 0.05)),
                        down,
                        MOST_THICK
                    );
                    if (thickness > MOST_THICK) continue;
                    if (around.at(add(point, scale(up, ROOM + 1))) < ROOM)
                        continue;
                    const first = perpendicular(up);
                    const second = cross(up, first);
                    for (let way = 0; way < WAYS; way++) {
                        const turn = (way * Math.PI) / WAYS;
                        const side = add(
                            scale(first, Math.cos(turn)),
                            scale(second, Math.sin(turn))
                        );
                        const isOpen = (out: number) =>
                            triangles.hit(
                                add(add(point, scale(side, out)), up),
                                down,
                                thickness + 2
                            ) === Infinity;
                        const edges = [1, -1].map((sign) =>
                            edgeOf((out) => isOpen(sign * out))
                        );
                        const across = edges[0] + edges[1];
                        if (across > MOST_ACROSS) continue;
                        const at = add(
                            point,
                            scale(side, (edges[0] - edges[1]) / 2)
                        );
                        const run = unit(cross(side, up));
                        const place = { at, up, run, across, thickness };
                        if (
                            triangles.hit(add(at, up), down, 1.6) ===
                                Infinity ||
                            around.at(add(at, scale(up, ROOM + 1))) < ROOM ||
                            !isBandClear(place, room, solid)
                        )
                            continue;
                        found.push({
                            part: part.id,
                            group,
                            ...place
                        });
                    }
                }
            }
        }
    }
    return thinned(found);
}

/** Whether a tie's band has room to go down one side of its rib, behind it and up the other. */
function isBandClear(
    { at, up, run, across, thickness }: Omit<TiePlace, "part" | "group">,
    room: Room,
    solid: Solid
): boolean {
    const triangles = room.trianglesOf(solid);
    const side = cross(up, run);
    const [out, under] = [across / 2 + BAND, thickness + BAND];
    return [-BAND, BAND].every((along) => {
        const corner = (by: number, depth: number) =>
            add(
                at,
                add(
                    scale(run, along),
                    add(scale(side, by * out), scale(up, depth))
                )
            );
        const path = [
            corner(1, 2),
            corner(1, -under),
            corner(-1, -under),
            corner(-1, 2)
        ];
        return path.slice(1).every((to, i) => {
            const way = sub(to, path[i]);
            const length = norm(way);
            const steps = Math.ceil(length / 3);
            return (
                triangles.hit(path[i], unit(way), length) === Infinity &&
                Array.from({ length: steps + 1 }).every((_, k) =>
                    room.isClearBeside(
                        solid,
                        add(path[i], scale(way, k / steps)),
                        BAND / 2
                    )
                )
            );
        });
    });
}

/** How far out the material ends, where a tie has room to go by. */
function edgeOf(isOpen: (out: number) => boolean): number {
    for (let out = 2; out <= MOST_ACROSS; out += 2) {
        if (!isOpen(out)) continue;
        const edge = isOpen(out - 1) ? out - 1 : out;
        return isOpen(edge + BESIDE) && isOpen(edge + BESIDE / 2)
            ? edge
            : Infinity;
    }
    return Infinity;
}

/** The narrowest first, and none beside another that's the same way around. */
function thinned(places: TiePlace[]): TiePlace[] {
    const size = ({ across, thickness }: TiePlace) => across + thickness;
    const kept = new Map<string, TiePlace[]>();
    const cell = (point: Vec3, by: number[] = [0, 0, 0]) =>
        point.map((value, k) => Math.floor(value / SPACING) + by[k]).join();
    const near = [-1, 0, 1];
    const around = near.flatMap((a) =>
        near.flatMap((b) => near.map((c) => [a, b, c]))
    );
    for (const place of places.toSorted((a, b) => size(a) - size(b))) {
        const isTaken = around.some((by) =>
            kept
                .get(cell(place.at, by))
                ?.some(
                    (other) =>
                        apart(other.at, place.at) < SPACING &&
                        dot(other.up, place.up) > 0.9 &&
                        Math.abs(dot(other.run, place.run)) > 0.85
                )
        );
        if (isTaken) continue;
        const key = cell(place.at);
        kept.set(key, [...(kept.get(key) ?? []), place]);
    }
    return [...kept.values()].flat();
}

export function perpendicular(way: Vec3): Vec3 {
    return unit(cross(way, Math.abs(way[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
}
