import { categoryOf } from "./category.ts";
import type { Fastened } from "./fastened.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    WORLD
} from "./frames.ts";
import type { Assembly } from "./load.ts";
import { overlaps, placed, type Placed } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { boxOf, near, type World, worldsIn } from "./world.ts";

/** How far a driver or socket reaches back from its screw to a hand, in millimeters. */
const DRIVER = 75;
const SOCKET = 60;
/** A combination wrench for a small nut. */
const WRENCH = 80;
/** How far a ball end hex key can lean. */
const LEAN = 20;
/** Clear of the face a tool sits on, so that touching it isn't in the way. */
const CLEAR = 0.2;
const AROUND = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

/** One way to turn a screw or nut, and all it needs clear. */
type Way = { placed: Placed; box: [Vec3, Vec3] }[];

/** What's in the way, by when it's there. */
interface Blocked {
    /** Whenever the screw goes in: what it holds, and assemblies already together. */
    always: World[];
    /** Once the rest of its own assembly is on. */
    later: World[];
    /** Once its assembly is on the robot. */
    outside: World[];
}

/**
 * Screws and nuts no tool can get to. An assembly is put together before what it's in, so what's outside it is only in
 * the way of a repair.
 */
export function checkToolAccess(
    assembly: Assembly,
    start: readonly World[],
    fastened: readonly Fastened[],
    findings: Finding[]
): void {
    const known = new Map([["start", start]]);
    const inPose = (pose: string) => {
        const worlds = known.get(pose) ?? worldsIn(assembly, start, pose);
        known.set(pose, worlds);
        return worlds;
    };
    const indexOf = new Map(start.map((world, i) => [world, i]));

    for (const { screw, nuts, held } of fastened) {
        for (const each of [screw, ...nuts]) {
            const own = new Set(
                [screw, ...nuts].map((one) => indexOf.get(one))
            );
            const heldAt = held.map((one) => indexOf.get(one)!);
            let best: Blocked | undefined;
            for (const pose of assembly.poses) {
                const worlds = inPose(pose);
                const at = (one: World) => worlds[indexOf.get(one)!];
                const others = worlds.filter((_, i) => !own.has(i));
                const present = heldAt.map((i) => worlds[i]);
                const ways =
                    each === screw
                        ? waysToDrive(at(screw))
                        : waysToHold(at(each), scale(at(screw).at.z, -1));
                best = leastBlocked(ways, at(each), others, present, best);
                if (best && !rank(best)) break;
            }
            if (!best || !rank(best)) continue;
            // A nut's pocket in a print holds it with no tool
            const isPocketed =
                each !== screw &&
                best.always.every(({ part }) => categoryOf(part) === "print");
            if (best.always.length && isPocketed) continue;
            findings.push(findingFor(each, best));
        }
    }
}

function findingFor(each: World, { always, later, outside }: Blocked): Finding {
    const { id } = each.part;
    const [blocking, severity] = always.length
        ? [always, "error" as const]
        : later.length
          ? [later, "warning" as const]
          : [outside, "consideration" as const];
    const names = [...new Set(blocking.map(({ part }) => part.id))];
    const isMany = names.length > 1;
    const what = `${listed(names)} ${isMany ? "are" : "is"} in the way.`;
    const own = labelOf(id);
    const { message, fix, inFile } = {
        error: {
            message: `No tool can reach ${own}.`,
            fix: `Move it, turn it around, or cut an access hole. ${what}`,
            inFile: undefined
        },
        warning: {
            message: `No tool can reach ${own} once ${listed(names)} ${isMany ? "are" : "is"} on.`,
            fix: "Move it, or tighten it first.",
            inFile: "If it's tightened first, put it and what it holds in an assembly of their own"
        },
        consideration: {
            message: `No tool can reach ${own} on the robot.`,
            fix: `Check that nobody needs to tighten it there. ${what}`,
            inFile: undefined
        }
    }[severity];
    return {
        check: "tool-access",
        severity,
        parts: [id, ...names],
        message,
        fix,
        inFile,
        atMm: each.at.origin
    };
}

/** How bad what's in the way is: 0 with nothing. */
function rank({ always, later, outside }: Blocked): number {
    if (always.length) return 3000 + always.length;
    if (later.length) return 2000 + later.length;
    return outside.length ? 1000 + outside.length : 0;
}

function leastBlocked(
    ways: Iterable<Way>,
    each: World,
    others: readonly World[],
    held: readonly World[],
    best: Blocked | undefined
): Blocked | undefined {
    const { folder } = each.part.entry;
    // An assembly inside this one is whole before its screw goes in
    const wholeOf = ({ part }: World) =>
        part.id.startsWith(folder)
            ? /^[^/]+(?=\/)/.exec(part.id.slice(folder.length))?.[0]
            : undefined;
    const whole = new Set(held.map(wholeOf).filter(Boolean));
    for (const way of ways) {
        const now: Blocked = { always: [], later: [], outside: [] };
        for (const other of others) {
            const isBlocking = way.some(
                (tool) =>
                    near(tool, other) && overlaps(tool.placed, other.placed)
            );
            if (!isBlocking) continue;
            const inner = wholeOf(other);
            if (held.includes(other) || (inner && whole.has(inner))) {
                now.always.push(other);
            } else if (other.part.id.startsWith(folder)) now.later.push(other);
            else now.outside.push(other);
        }
        if (!best || rank(now) < rank(best)) best = now;
        if (!rank(best)) return best;
    }
    return best;
}

/** Ways to turn a screw by the socket in its head, each with room to put the screw in. */
function* waysToDrive({ at, part }: World): Generator<Way> {
    const { bounds, shanks } = part.model.geometry;
    const [[, , low], [head, , top]] = bounds;
    const major = 2 * Math.min(...shanks.map(({ radius }) => radius), head);
    const key = Math.max(1.2, major * 0.45);
    const from = top + CLEAR;
    const entering = rod(at, [0, 0, from], [0, 0, 1], head, top - low);
    yield [entering, rod(at, [0, 0, from], [0, 0, 1], key, DRIVER)];

    const lean = (LEAN * Math.PI) / 180;
    // Its low side would dip into the face around the head
    const lifted = from + key * Math.tan(lean);
    for (const angle of AROUND) {
        const way: Vec3 = [
            Math.sin(lean) * Math.cos(angle),
            Math.sin(lean) * Math.sin(angle),
            Math.cos(lean)
        ];
        yield [entering, rod(at, [0, 0, lifted], way, key, DRIVER)];
    }

    // An L key's short arm, and its long one swinging the 60 degrees between flats
    const short = major * 4.5;
    const riser = rod(at, [0, 0, from], [0, 0, 1], key, short);
    const arms = AROUND.map((angle) =>
        rod(
            at,
            [0, 0, from + short],
            [Math.cos(angle), Math.sin(angle), 0],
            key,
            major * 14
        )
    );
    for (let i = 0; i < arms.length; i++) {
        const swing = [0, 1, 2].map((k) => arms[(i + k) % arms.length]);
        yield [entering, riser, ...swing];
    }
}

/** Ways to hold a nut: a socket over it from the screw's far end, or a wrench from a side. */
function* waysToHold({ at, part }: World, out: Vec3): Generator<Way> {
    const [[, , low], [x, y, high]] = part.model.geometry.bounds;
    const way = Math.sign(dot(at.z, out));
    const radius = Math.max(x, y);
    const middle = (low + high) / 2;
    yield [rod(at, [0, 0, middle], [0, 0, way], radius + 1.2, SOCKET)];

    const thick = Math.min(4, (high - low) * 0.6);
    const jaw = rod(
        at,
        [0, 0, middle - thick / 2],
        [0, 0, 1],
        radius + 3,
        thick
    );
    const handles = AROUND.map((angle) =>
        bar(at, middle, angle, WRENCH, 8, thick)
    );
    for (let i = 0; i < handles.length; i++) {
        // Turned over, a wrench gets a new grip every 30 degrees
        yield [jaw, handles[i], handles[(i + 1) % handles.length]];
    }
}

/** A round tool from a point of a part, along one of its directions. */
function rod(
    at: Frame,
    from: Vec3,
    way: Vec3,
    radius: number,
    length: number
): Way[number] {
    const side = unit(
        cross(way, Math.abs(way[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
    );
    const up = cross(way, side);
    const ring = Array.from({ length: 10 }, (_, i): Vec3 => {
        const angle = (i * Math.PI) / 5;
        return add(
            from,
            add(
                scale(side, radius * Math.cos(angle)),
                scale(up, radius * Math.sin(angle))
            )
        );
    });
    return prism(at, ring, scale(way, length));
}

/** A flat bar out from a part's axis. */
function bar(
    at: Frame,
    height: number,
    angle: number,
    length: number,
    wide: number,
    thick: number
): Way[number] {
    const way: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
    const side = scale(cross([0, 0, 1], way), wide / 2);
    const up: Vec3 = [0, 0, thick / 2];
    const middle: Vec3 = [0, 0, height];
    const corners = [
        add(side, up),
        sub(up, side),
        scale(add(side, up), -1),
        sub(side, up)
    ].map((corner) => add(middle, corner));
    return prism(at, corners, scale(way, length));
}

/** A convex ring carried along a line, as a part's mesh is. */
function prism(at: Frame, ring: readonly Vec3[], along: Vec3): Way[number] {
    const near = ring.map((point) => pointFrom(at, point));
    const far = ring.map((point) => pointFrom(at, add(point, along)));
    const middle = scale(
        [...near, ...far].reduce(add),
        1 / (near.length + far.length)
    );
    const triangles: number[] = [];
    const normals: number[] = [];
    const face = (a: Vec3, b: Vec3, c: Vec3) => {
        const normal = cross(sub(b, a), sub(c, a));
        const isOut = dot(normal, sub(a, middle)) > 0;
        triangles.push(...a, ...(isOut ? [...b, ...c] : [...c, ...b]));
        normals.push(...scale(normal, (isOut ? 1 : -1) / norm(normal)));
    };
    ring.forEach((_, i) => {
        const next = (i + 1) % ring.length;
        face(near[i], near[next], far[i]);
        face(near[next], far[next], far[i]);
        if (i > 0 && next > 0) {
            face(near[0], near[i], near[next]);
            face(far[0], far[i], far[next]);
        }
    });
    const body = placed(
        {
            triangles: Float64Array.from(triangles),
            normals: Float64Array.from(normals)
        },
        WORLD
    );
    return { placed: body, box: boxOf(body) };
}
