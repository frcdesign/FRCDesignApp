/** Drawing a path for wires on a plate or a tube. Everything is in the part's own axes and meters until it's sent. */
import {
    add,
    cross,
    dot,
    scale,
    sub,
    unit,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import type {
    DrawnPath,
    TaggedGeometry
} from "../../../../skill/src/assembly/comment.ts";
import type {
    AssemblyScene,
    SceneBoard,
    SceneWirePath
} from "../../../../skill/src/assembly/scene.ts";

export type Point = [number, number];

/** What a freehand line may be off by once it's only a few points, in meters. */
const STRAYS = 0.005;
/** How near another path's line one that ends there joins it. */
const JOINS = 0.015;
/** What each point is rounded to, by the units it's sent in. */
const STEP = { in: 0.05, mm: 1 };
const METERS = { in: 0.0254, mm: 0.001 };

/** One side of a plate or a tube, and how its `[x, y]` is laid out there. */
export interface Side extends Pick<DrawnPath, "face" | "under"> {
    part: string;
    origin: Vec3;
    out: Vec3;
    u: Vec3;
    v: Vec3;
}

/** A path that's being drawn. */
export interface WireDraft {
    side?: Side;
    points: Point[];
    /** How many points there were before each stroke or tap. */
    before: number[];
    /** The one in the file it's drawn in place of. */
    replaces?: SceneWirePath;
}

export const NEW_DRAFT: WireDraft = { points: [], before: [] };

/** The side of a board that faces someone who looks from that way. `normal` is that of what they pressed. */
export function sideFacing(
    { part, top, heights = [0, 0] }: SceneBoard,
    bounds: readonly [readonly number[], readonly number[]],
    towardEye: Vec3,
    normal: Vec3 = towardEye
): Side {
    if (top) {
        return plateSide(part, top, heights, dot(towardEye, top) < 0);
    }
    const isAlong = Math.abs(normal[0]) > 0.7;
    const [, y, z] = isAlong ? towardEye : normal;
    const isUp = Math.abs(z) >= Math.abs(y);
    const sign = (isUp ? z : y) < 0 ? "-" : "+";
    return tubeSide(part, `${sign}${isUp ? "z" : "y"}`, bounds);
}

function plateSide(
    part: string,
    top: Vec3,
    [low, high]: readonly [number, number],
    under: boolean
): Side {
    // The part's own two axes along it, in order, as the file's wire paths are laid out
    const k = top.reduce(
        (best, each, i) => (Math.abs(each) > Math.abs(top[best]) ? i : best),
        0
    );
    const axis = (i: number) =>
        [0, 1, 2].map((each) => (each === i ? 1 : 0)) as Vec3;
    const [first, second] = [0, 1, 2].filter((i) => i !== k).map(axis);
    const u = unit(sub(first, scale(top, dot(first, top))));
    const across = cross(top, u);
    return {
        part,
        ...(under && { under }),
        origin: scale(top, under ? low : high),
        out: under ? scale(top, -1) : top,
        u,
        v: dot(across, second) < 0 ? scale(across, -1) : across
    };
}

function tubeSide(
    part: string,
    face: NonNullable<DrawnPath["face"]>,
    [, high]: readonly [readonly number[], readonly number[]]
): Side {
    const sign = face.startsWith("+") ? 1 : -1;
    const isUp = face.endsWith("z");
    const out: Vec3 = isUp ? [0, 0, sign] : [0, sign, 0];
    return {
        part,
        face,
        origin: scale(out, high[isUp ? 2 : 1]),
        out,
        u: [1, 0, 0],
        v: isUp ? [0, 1, 0] : [0, 0, 1]
    };
}

/** The side a path already drawn is on. */
export function sideOf(
    { boards = [] }: NonNullable<AssemblyScene["wiring"]>,
    scene: Pick<AssemblyScene, "parts" | "models">,
    {
        part,
        face,
        under = false
    }: Pick<DrawnPath, "face" | "under"> & {
        part?: string;
    }
): Side | undefined {
    const board = boards.find((each) => each.part === part);
    const on = scene.parts.find(({ id }) => id === part);
    if (!board || !on) return undefined;
    if (board.top) {
        return plateSide(board.part, board.top, board.heights ?? [0, 0], under);
    }
    return face && tubeSide(board.part, face, scene.models[on.model].bounds);
}

export function onSide({ origin, u, v }: Side, [x, y]: Point): Vec3 {
    return add(origin, add(scale(u, x), scale(v, y)));
}

/** Where a line of sight meets a side. None where it runs along it. */
export function meets(side: Side, from: Vec3, toward: Vec3): Point | undefined {
    const falls = dot(toward, side.out);
    if (Math.abs(falls) < 0.05) return undefined;
    const by = dot(sub(side.origin, from), side.out) / falls;
    const here = sub(add(from, scale(toward, by)), side.origin);
    return [dot(here, side.u), dot(here, side.v)];
}

/** Adds what was drawn in one go: a tap's one point, or a line's few that say as much. */
export function extended(
    draft: WireDraft,
    side: Side,
    drawn: readonly Point[],
    others: readonly Point[][]
): WireDraft {
    const line = simplified(drawn);
    const last = line.length - 1;
    const added = line.map((point, i) =>
        i === last || (i === 0 && draft.points.length === 0)
            ? joined(point, others)
            : point
    );
    return {
        ...draft,
        side,
        points: [...draft.points, ...added],
        before: [...draft.before, draft.points.length]
    };
}

export function undone(draft: WireDraft): WireDraft {
    const length = draft.before.at(-1) ?? 0;
    return {
        ...draft,
        points: draft.points.slice(0, length),
        before: draft.before.slice(0, -1),
        side: length ? draft.side : undefined
    };
}

/** The point of another path that's as good as the same place. */
function joined(point: Point, others: readonly Point[][]): Point {
    let nearest = { at: point, by: JOINS };
    for (const line of others) {
        for (let i = 1; i < line.length; i++) {
            const at = nearestOn(point, line[i - 1], line[i]);
            const by = apart(point, at);
            if (by < nearest.by) nearest = { at, by };
        }
    }
    return nearest.at;
}

/** Each of a line's corners, without what strays from it less than a hand does. */
function simplified(line: readonly Point[]): Point[] {
    if (line.length < 3) return [...line];
    const [first, last] = [line[0], line.at(-1)!];
    let furthest = { i: 0, by: 0 };
    line.forEach((point, i) => {
        const by = apart(point, nearestOn(point, first, last));
        if (by > furthest.by) furthest = { i, by };
    });
    if (furthest.by <= STRAYS) return [first, last];
    return [
        ...simplified(line.slice(0, furthest.i + 1)).slice(0, -1),
        ...simplified(line.slice(furthest.i))
    ];
}

function apart(a: Point, b: Point): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function nearestOn(point: Point, a: Point, b: Point): Point {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = dx * dx + dy * dy;
    const along = long
        ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / long
        : 0;
    const t = Math.max(0, Math.min(1, along));
    return [a[0] + t * dx, a[1] + t * dy];
}

/** What's sent of a path once it's drawn. */
export function tagOfDraft(
    { side, points, replaces }: WireDraft,
    units: AssemblyScene["units"]
): TaggedGeometry | undefined {
    if (!side || points.length < 2) return undefined;
    const { part, face, under } = side;
    const rounded = (meters: number) =>
        Number(
            (
                Math.round(meters / METERS[units] / STEP[units]) * STEP[units]
            ).toFixed(2)
        ) + 0;
    return {
        part,
        kind: "path",
        at: onSide(side, points[0]),
        name: replaces?.id,
        path: {
            face,
            under,
            units,
            at: points.map(([x, y]): Point => [rounded(x), rounded(y)])
        }
    };
}

/** A sent path's points. None once what it's on is gone. */
export function lineOfTag(
    scene: AssemblyScene,
    { part, path }: TaggedGeometry
): Vec3[] | undefined {
    const side =
        path && scene.wiring && sideOf(scene.wiring, scene, { part, ...path });
    return (
        side &&
        path.at.map(([x, y]) =>
            onSide(side, [x * METERS[path.units], y * METERS[path.units]])
        )
    );
}

/** What to look at to draw a path, and where from: square on, from the side it's on, or that's already nearer. */
export function lookToDraw(
    { parts, models, wiring }: AssemblyScene,
    pose: string,
    from: Vec3 = [0, 0, 1],
    replaces?: SceneWirePath
): { part: string; from: Vec3 } | undefined {
    const areaOf = (id: string) => {
        const part = parts.find((each) => each.id === id);
        return (part && models[part.model].plate?.area) ?? 0;
    };
    const plates = (wiring?.boards ?? []).filter(({ top }) => top);
    const [board] = replaces
        ? plates.filter(({ part }) => part === replaces.part)
        : plates
              .filter(({ isUsed }) => isUsed)
              .sort((a, b) => areaOf(b.part) - areaOf(a.part));
    const at = parts.find(({ id }) => id === board?.part)?.placed[pose];
    if (!board?.top || !at) return undefined;
    const [x, y, z] = board.top;
    const out = [0, 1, 2].map(
        (i) => x * at[i] + y * at[3 + i] + z * at[6 + i]
    ) as Vec3;
    const isUnder = replaces ? replaces.under : dot(out, from) < 0;
    return { part: board.part, from: isUnder ? scale(out, -1) : out };
}

/** The lines of the file's own paths on a side, for another to join. */
export function linesOn(
    side: Side,
    paths: readonly SceneWirePath[]
): Point[][] {
    return paths
        .filter(
            ({ part, face, under = false }) =>
                part === side.part &&
                face === side.face &&
                under === (side.under ?? false)
        )
        .map(({ line }) =>
            line.map((point): Point => {
                const here = sub(point, side.origin);
                return [dot(here, side.u), dot(here, side.v)];
            })
        );
}
