import { isMotor } from "./motors.ts";
import { categoryOf } from "./category.ts";
import { isBattery } from "./electronics.ts";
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
import { bumperFolders } from "./names.ts";
import { laidOut, overlaps, Placed } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { isLink } from "./energy-chains.ts";
import { near, type World, worldsIn } from "./world.ts";

/** Belts, chains and cables, but not a spring's strip. */
function isLoop({ entry: { entry } }: World["part"]): boolean {
    return "around" in entry && entry.type !== "spring";
}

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

/** Farther than any tool reaches from what it turns, past its own size. */
const REACH = 2 * DRIVER;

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
    // On their own, they're what's being worked on
    const bumpers = bumperFolders(assembly).filter(Boolean);
    /** Bumpers and batteries come off for any work on the robot. */
    const isOff = ({ part }: World) =>
        // They bend out of the way, or come off
        isLink(part) ||
        isLoop(part) ||
        isBattery(part) ||
        bumpers.some((folder) => part.id.startsWith(folder));

    for (const { screw, nuts, held } of fastened) {
        for (const each of [screw, ...nuts]) {
            const own = new Set(
                [screw, ...nuts].map((one) => indexOf.get(one))
            );
            const heldAt = held.map((one) => indexOf.get(one)!);
            let best: Blocked | undefined;
            // With a driver or a whole key, not only a key's short end
            let easiest: Blocked | undefined;
            for (const pose of assembly.poses) {
                const worlds = inPose(pose);
                const at = (one: World) => worlds[indexOf.get(one)!];
                const around = aroundOf(at(each));
                const others = worlds.filter(
                    (one, i) => near(around, one) && !own.has(i) && !isOff(one)
                );
                const present = heldAt.map((i) => worlds[i]);
                const least = (ways: Iterable<Way>, so?: Blocked) =>
                    leastBlocked(ways, at(each), others, present, so);
                if (each === screw) {
                    easiest = least(waysToDrive(at(screw)), easiest);
                    best = rank(easiest!)
                        ? least(waysByShortEnd(at(screw)), best ?? easiest)
                        : easiest;
                } else {
                    const away = scale(at(screw).at.z, -1);
                    best = least(waysToHold(at(each), away), best);
                }
                if (best && !rank(best)) break;
            }
            if (easiest && best && isCramped(easiest, best)) {
                findings.push(crampedFinding(each, easiest));
            }
            if (!best || !rank(best)) continue;
            // A nut's pocket in a print holds it with no tool
            const isPocketed =
                each !== screw &&
                best.always.every(({ part }) => categoryOf(part) === "print");
            if (best.always.length && isPocketed) continue;
            const isMotors =
                each === screw && held.some(({ part }) => isMotor(part));
            findings.push(findingFor(each, best, isMotors));
        }
    }
}

/** Whether what's on its own assembly leaves room for only a key's short end. */
function isCramped(easiest: Blocked, best: Blocked): boolean {
    const isShut = ({ always, later }: Blocked) =>
        always.length + later.length > 0;
    return isShut(easiest) && !isShut(best);
}

function crampedFinding(each: World, { always, later }: Blocked): Finding {
    const { id } = each.part;
    const names = [
        ...new Set([...always, ...later].map(({ part }) => part.id))
    ];
    return {
        check: "tool-access",
        severity: "consideration",
        parts: [id, ...names],
        message: `Only the short end of a hex key reaches ${labelOf(id)}.`,
        fix: `Consider turning it around, so its head is outside, or cutting an access hole. ${listed(names)} ${names.length > 1 ? "are" : "is"} in the way.`,
        atMm: each.at.origin
    };
}

function findingFor(
    each: World,
    { always, later, outside }: Blocked,
    isMotors: boolean
): Finding {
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
            fix: `${isMotors ? "Use others of the motor's holes" : "Move it, turn it around"}, or cut an access hole. ${what}`,
            inFile: undefined
        },
        warning: {
            message: `No tool can reach ${own} once ${listed(names)} ${isMany ? "are" : "is"} on.`,
            fix: isMotors
                ? "Use others of the motor's holes, or cut an access hole. Motors get changed at events."
                : "Move it, or tighten it first.",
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
            // More in the way only makes it worse
            if (best && rank(now) >= rank(best)) break;
        }
        if (!best || rank(now) < rank(best)) best = now;
        if (!rank(best)) return best;
    }
    return best;
}

/** A box no tool for it reaches out of. A short key's long arm is the longest, by the screw's size. */
function aroundOf({ at, part }: World): Pick<World, "box"> {
    const { bounds } = part.model.geometry;
    const size = Math.max(...bounds.flat().map(Math.abs));
    const reach = REACH + size * 20;
    const { origin } = at;
    return {
        box: [
            origin.map((value) => value - reach) as Vec3,
            origin.map((value) => value + reach) as Vec3
        ]
    };
}

/** Ways to turn a screw with a driver, straight or leaning, each with room to put the screw in. */
function* waysToDrive({ at, part }: World): Generator<Way> {
    const { key, from, entering } = socketOf({ at, part });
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
}

/** An L key's short arm in the screw, and its long one swinging the 60 degrees between flats. */
function* waysByShortEnd({ at, part }: World): Generator<Way> {
    const { major, key, from, entering } = socketOf({ at, part });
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

/** A screw's size, the key for it, how high its head is, and the room to put it in. */
function socketOf({ at, part }: Pick<World, "at" | "part">) {
    const { bounds, shanks } = part.model.geometry;
    const [[, , low], [head, , top]] = bounds;
    const major = 2 * Math.min(...shanks.map(({ radius }) => radius), head);
    const from = top + CLEAR;
    return {
        major,
        key: Math.max(1.2, major * 0.45),
        from,
        entering: rod(at, [0, 0, from], [0, 0, 1], head, top - low)
    };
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
export function rod(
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
    const all = [...near, ...far];
    const most = (way: 1 | -1) =>
        [0, 1, 2].map(
            (k) => way * Math.max(...all.map((point) => way * point[k]))
        ) as Vec3;
    const place = `tool ${[near[0], near[1], near[2], far[0]].join()}`;
    return {
        placed: new Placed(`${place} ${ring.length}`, () =>
            prismBody(near, far)
        ),
        box: [most(-1), most(1)]
    };
}

function prismBody(near: readonly Vec3[], far: readonly Vec3[]) {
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
    near.forEach((_, i) => {
        const next = (i + 1) % near.length;
        face(near[i], near[next], far[i]);
        face(near[next], far[next], far[i]);
        if (i > 0 && next > 0) {
            face(near[0], near[i], near[next]);
            face(far[0], far[i], far[next]);
        }
    });
    return laidOut(
        {
            triangles: Float64Array.from(triangles),
            normals: Float64Array.from(normals)
        },
        WORLD
    );
}
