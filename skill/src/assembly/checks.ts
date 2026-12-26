import type { PartEntry, Units } from "./file.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Round } from "./geometry.ts";
import {
    fits,
    footprint,
    outsideBy,
    perimeter,
    type Point
} from "./footprint.ts";
import type { Assembly, Part } from "./load.ts";
import { holds, overlap, type Placed, placed } from "./overlap.ts";
import type { CheckId, Finding, Joint, Report } from "./report.ts";
import { MM_IN } from "./shapes.ts";

/** How parallel axes are, as a cosine, to be one. */
const PARALLEL = 0.9999;
/** How far off its hole's or nut's axis a screw can be and still go in, in millimeters. */
const ON_AXIS = 0.3;
/** A hole this much wider than its screw lets the parts shift. A #10 screw's free fit is 1.06. */
const LOOSE_HOLE = 1.2;
/** A hole this much wider than a screw isn't that screw's: it goes through the opening. */
const NOT_ITS_HOLE = 2.5;
/** A hole a screw threads into, tapped or not, by how wide it is beside the screw. */
const THREADED: [number, number] = [0.7, 0.97];
/** Tighter than a light press, or looser than a slip fit, across, in millimeters. */
const BEARING_TIGHT = 0.05;
const BEARING_LOOSE = 0.15;
/** How far gears can be from their ideal spacing, in millimeters. FRC adds up to 0.003 in. */
const GEAR_SPACING = 0.12;
const LB = 453.59237;
/** How far apart two axes can be and still be one, in millimeters. */
const SAME_AXIS = 0.5;
/** 1/32 in: less of a difference in a plate's edge isn't seen. */
const UNEVEN = 0.8;

interface World {
    part: Part;
    at: Frame;
    holes: Round[];
    shanks: Round[];
    box: [Vec3, Vec3];
    placed: Placed;
}

function roundsAt(rounds: readonly Round[], at: Frame): Round[] {
    return rounds.map(({ radius, start, end }) => ({
        radius,
        start: pointFrom(at, start),
        end: pointFrom(at, end)
    }));
}

function worldOf(part: Part, at: Frame): World {
    const { mesh, holes, shanks } = part.model.geometry;
    const body = placed(mesh, at);
    const box = body.root.box;
    return {
        part,
        at,
        holes: roundsAt(holes, at),
        shanks: roundsAt(shanks, at),
        box: [
            [box[0], box[1], box[2]],
            [box[3], box[4], box[5]]
        ],
        placed: body
    };
}

function near(a: World, b: World): boolean {
    return [0, 1, 2].every(
        (i) => a.box[0][i] <= b.box[1][i] && b.box[0][i] <= a.box[1][i]
    );
}

/** A length as people read it, in the file's units. */
function length(mm: number, units: Units): string {
    const places = units === "in" ? 3 : 2;
    return `${Number((mm / MM_IN[units]).toFixed(places)) + 0} ${units}`;
}

/** Where a round part of `body` and a line from `origin` along `axis` are together: how far apart, and from where to where along it. */
function besideAxis(round: Round, origin: Vec3, axis: Vec3) {
    const along = sub(round.end, round.start);
    const size = norm(along);
    if (Math.abs(dot(along, axis)) < PARALLEL * size) return undefined;
    const from = sub(round.start, origin);
    const depth = dot(from, axis);
    const other = dot(sub(round.end, origin), axis);
    return {
        offset: norm(sub(from, scale(axis, depth))),
        from: Math.min(depth, other),
        to: Math.max(depth, other)
    };
}

/** Every pair a check has settled, so it isn't an overlap as well. */
class Pairs {
    private readonly found = new Set<string>();

    add(a: World, b: World): void {
        this.found.add(pairKey(a, b));
    }

    has(a: World, b: World): boolean {
        return this.found.has(pairKey(a, b));
    }
}

function pairKey({ part: a }: World, { part: b }: World): string {
    return JSON.stringify([a.id, b.id].sort());
}

export function check(assembly: Assembly): Report {
    const { file, parts, poses } = assembly;
    const findings: Finding[] = [];
    const worlds = parts.map((part, i) =>
        worldOf(part, assembly.placed("start")[i])
    );
    const settled = new Pairs();
    const joints = checkFasteners(worlds, file.units, settled, findings);
    checkHeld(assembly, joints, findings);
    checkBearings(worlds, file.units, settled, findings);
    checkRollers(worlds, file.units, findings);
    checkParts(assembly, findings);
    checkOverlaps(assembly, worlds, settled, findings);
    const sizeMm = checkSizes(assembly, findings);
    const { massGrams, massUnknown } = checkMass(assembly, findings);
    const { kept, accepted } = accept(assembly, findings);
    const rank = { error: 0, warning: 1 };
    return {
        findings: kept
            .sort((a, b) => rank[a.severity] - rank[b.severity])
            .map(tidy),
        accepted: accepted.map(tidy),
        joints,
        parts: parts.length,
        massGrams: rounded(massGrams),
        massUnknown,
        sizeMm: Object.fromEntries(
            poses.map((pose, i) => [pose, sizeMm[i].map(rounded) as Vec3])
        )
    };
}

function rounded(value: number): number {
    return Number(value.toFixed(2)) + 0;
}

function tidy<Each extends Finding>(finding: Each): Each {
    const { atMm } = finding;
    return atMm ? { ...finding, atMm: atMm.map(rounded) } : finding;
}

interface Reached {
    world: World;
    hole: Round;
    offset: number;
    /** How deep along the screw it starts and ends. */
    from: number;
    to: number;
}

/** What each screw and rivet goes through and holds, and what's wrong with its holes. */
function checkFasteners(
    worlds: readonly World[],
    units: Units,
    settled: Pairs,
    findings: Finding[]
): Joint[] {
    const mm = (value: number) => length(value, units);
    const joined = new Map<string, Joint>();
    const usedNuts = new Set<World>();
    const nuts = worlds.filter(({ part }) => part.model.fastener === "nut");
    for (const screw of worlds) {
        const { fastener, thread, geometry } = screw.part.model;
        if (fastener !== "screw" && fastener !== "rivet") continue;
        const axis = scale(screw.at.z, -1);
        const origin = screw.at.origin;
        const id = screw.part.id;
        const depthOfTip = -geometry.bounds[0][2];
        const shanks = screw.shanks.flatMap((round) => {
            const beside = besideAxis(round, origin, axis);
            // A head is above its seat
            return beside && beside.from > -0.1 && beside.offset < 0.01
                ? [{ ...beside, radius: round.radius }]
                : [];
        });
        if (!shanks.length) continue;
        const shank = shanks.reduce((a, b) => (b.to > a.to ? b : a));
        const major = shank.radius * 2;
        const report = (
            check: CheckId,
            severity: Finding["severity"],
            others: World[],
            message: string
        ) =>
            findings.push({
                check,
                severity,
                parts: [id, ...others.map(({ part }) => part.id)],
                message: `${id} ${message}`,
                atMm: origin
            });

        const reached: Reached[] = [];
        for (const world of worlds) {
            const { model } = world.part;
            if (
                world === screw ||
                model.isStandIn ||
                model.fastener === "nut" ||
                model.fastener === "screw" ||
                !near(screw, world)
            ) {
                continue;
            }
            for (const hole of world.holes) {
                const beside = besideAxis(hole, origin, axis);
                if (beside === undefined) continue;
                const { offset, from, to } = beside;
                const isIn =
                    offset < hole.radius + shank.radius &&
                    Math.min(to, depthOfTip) - Math.max(from, 0) > 0.1;
                if (isIn && hole.radius < shank.radius * NOT_ITS_HOLE) {
                    reached.push({ world, hole, offset, from, to });
                }
            }
        }

        const held = new Set<World>();
        let isCaught = fastener === "rivet";
        for (const { world, hole, offset, from, to } of reached) {
            const { part } = world;
            const across = hole.radius * 2;
            // The part of it that's in this hole, wider at a shoulder
            const widest = Math.max(
                0,
                ...shanks
                    .filter(
                        (each) => each.to > from + 0.1 && each.from < to - 0.1
                    )
                    .map((each) => each.radius * 2)
            );
            const room = across - widest;
            const tap = part.model.taps.find(({ at }) => {
                const spot = within(world.at, at);
                const away = sub(spot.origin, origin);
                return (
                    Math.abs(dot(spot.z, axis)) > PARALLEL &&
                    norm(sub(away, scale(axis, dot(away, axis)))) <
                        offset + 0.05
                );
            });
            const isThreaded =
                fastener === "screw" &&
                offset < ON_AXIS &&
                (tap !== undefined ||
                    (across >= major * THREADED[0] &&
                        across <= major * THREADED[1]));
            if (!part.model.fastener) held.add(world);
            if (isThreaded) {
                settled.add(screw, world);
                if (tap && thread && tap.thread !== thread) {
                    report(
                        "thread",
                        "error",
                        [world],
                        `is ${thread}, but ${part.id} is tapped ${tap.thread}`
                    );
                    continue;
                }
                isCaught = true;
                const engaged = Math.min(to, depthOfTip) - Math.max(from, 0);
                if (engaged < major * 0.99) {
                    report(
                        "screw-length",
                        "warning",
                        [world],
                        `is only ${mm(engaged)} into the threads in ${part.id}. Aim for ${mm(major)} or more`
                    );
                }
                continue;
            }
            if (room < -0.02) {
                settled.add(screw, world);
                report(
                    "hole-size",
                    "error",
                    [world],
                    `is ${mm(widest)} across, too big for the ${mm(across)} hole in ${part.id}`
                );
            } else if (offset > room / 2 + 0.05) {
                settled.add(screw, world);
                report(
                    "hole-size",
                    "error",
                    [world],
                    `is ${mm(offset)} off the center of the ${mm(across)} hole in ${part.id}, so it won't go through`
                );
            } else if (
                across > widest * LOOSE_HOLE &&
                part.model.fastener === undefined &&
                part.model.part === undefined
            ) {
                report(
                    "hole-size",
                    "warning",
                    [world],
                    `is ${mm(widest)} across, loose in the ${mm(across)} hole in ${part.id}`
                );
            }
        }

        for (const nut of nuts) {
            const away = sub(nut.at.origin, origin);
            const depth = dot(away, axis);
            const offset = norm(sub(away, scale(axis, depth)));
            const along = dot(nut.at.z, axis);
            if (offset > ON_AXIS || Math.abs(along) < PARALLEL) continue;
            const ends = nut.part.model.geometry.bounds.map(
                (corner) => depth + corner[2] * Math.sign(along)
            );
            const [start, end] = [Math.min(...ends), Math.max(...ends)];
            // Further along than any screw it could be meant for
            if (start < -0.5 || start > depthOfTip + major * 2) continue;
            usedNuts.add(nut);
            settled.add(screw, nut);
            isCaught = true;
            const nutThread = nut.part.model.thread;
            if (thread && nutThread && nutThread !== thread) {
                report(
                    "thread",
                    "error",
                    [nut],
                    `is ${thread}, but its nut ${nut.part.id} is ${nutThread}`
                );
            } else if (depthOfTip < end - 0.05) {
                report(
                    "screw-length",
                    "error",
                    [nut],
                    `is ${mm(end - depthOfTip)} too short to come through its nut ${nut.part.id}`
                );
            } else if (depthOfTip > end + Math.max(major * 2, 6)) {
                report(
                    "screw-length",
                    "warning",
                    [nut],
                    `sticks ${mm(depthOfTip - end)} past its nut ${nut.part.id}`
                );
            }
        }

        // Into a solid stand-in, whose real holes aren't modeled
        for (const world of worlds) {
            const { model } = world.part;
            if (!model.isStandIn || !near(screw, world)) continue;
            const isInside = [0.25, 0.5, 0.75, 0.98].some((part) =>
                holds(world.placed, add(origin, scale(axis, depthOfTip * part)))
            );
            if (!isInside) continue;
            settled.add(screw, world);
            held.add(world);
            isCaught = true;
        }

        if (!isCaught) {
            report(
                "screw-hold",
                "error",
                [],
                reached.length
                    ? "has no nut, and nothing it goes through is tapped for it"
                    : "goes through nothing"
            );
        }
        const between = [...held].map(({ part }) => part.id).sort();
        between.forEach((a, i) => {
            for (const b of between.slice(i + 1)) {
                const key = JSON.stringify([a, b]);
                const joint = joined.get(key) ?? {
                    between: [a, b],
                    fasteners: 0
                };
                joint.fasteners++;
                joined.set(key, joint);
            }
        });
    }
    for (const nut of nuts) {
        if (usedNuts.has(nut)) continue;
        findings.push({
            check: "loose-nut",
            severity: "warning",
            parts: [nut.part.id],
            message: `${nut.part.id} is on no screw`,
            atMm: nut.at.origin
        });
    }
    return [...joined.values()];
}

/** The parts each is fixed to, as the file says. */
function fixed(assembly: Assembly): [string, string][] {
    return assembly.parts.flatMap(({ id, entry }) =>
        (entry.entry.fixedTo ?? [])
            .flatMap((other) => partsOf(assembly, entry.folder + other))
            .map((other): [string, string] => [id, other])
    );
}

/** The parts of an entry: its copies, or all that's in an assembly. */
function partsOf(assembly: Assembly, entry: string): string[] {
    return assembly.parts
        .filter((part) => isPartOf(part, entry))
        .map(({ id }) => id);
}

function isPartOf({ entry }: Part, id: string): boolean {
    return entry.id === id || entry.id.startsWith(`${id}/`);
}

/** Parts joined to each other, but to nothing else. */
function checkGroups(
    assembly: Assembly,
    joined: readonly (readonly string[])[],
    isStructure: (id: string) => boolean,
    findings: Finding[]
): void {
    const { parts, assemblies, file } = assembly;
    const groupOf = new Map(parts.map(({ id }) => [id, new Set([id])]));
    const join = (ids: readonly string[]) => {
        const [first, ...others] = ids.map((id) => groupOf.get(id)!);
        for (const other of others) {
            if (other === first) continue;
            for (const id of other) {
                first.add(id);
                groupOf.set(id, first);
            }
        }
    };
    joined.forEach(join);
    for (const { id, entry } of parts) {
        // A bearing or shaft sits in what it's on, but a plate only touches it
        if (isStructure(id)) continue;
        for (const on of [entry.entry.on ?? []].flat()) {
            const [name] = on.split(/[.#]/);
            const [other] = partsOf(assembly, entry.folder + name);
            if (other) join([id, other]);
        }
    }
    for (const { id, folder, entry } of assemblies) {
        const [inside] = partsOf(assembly, id);
        for (const other of entry.fixedTo ?? []) {
            const [outside] = partsOf(assembly, folder + other);
            if (inside && outside) join([inside, outside]);
        }
    }

    const groups = [...new Set(groupOf.values())]
        .filter((group) => group.size > 1 && [...group].some(isStructure))
        .sort((a, b) => b.size - a.size);
    const [frame] = file.limits?.frame ?? [];
    const base =
        groups.find((group) =>
            parts.some((part) => isPartOf(part, frame) && group.has(part.id))
        ) ?? groups[0];
    for (const group of groups) {
        if (group === base) continue;
        const whole = assemblies.find(({ id }) => {
            const inside = partsOf(assembly, id);
            return (
                inside.length === group.size &&
                inside.every((each) => group.has(each))
            );
        });
        const names = whole
            ? [whole.id]
            : parts
                  .map(({ id }) => id)
                  .filter((id) => group.has(id) && isStructure(id));
        const what =
            names.length > 3
                ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`
                : names.join(" and ");
        findings.push({
            check: "loose-part",
            severity: "warning",
            parts: names,
            message: `Nothing holds ${what} to the rest. Fasten ${whole ? "it" : "them"}, or list what ${whole ? "it's" : "they're"} welded or glued to in fixedTo`
        });
    }
}

/** The team's own parts, held by nothing, or by one screw they can turn on. */
function checkHeld(
    assembly: Assembly,
    joints: readonly Joint[],
    findings: Finding[]
): void {
    const welds = fixed(assembly);
    const byId = new Map(assembly.parts.map((part) => [part.id, part]));
    const isStructure = (id: string) => {
        const { entry, model } = byId.get(id)!;
        const { entry: made } = entry;
        const isShaft = "shape" in made && made.shape === "shaft";
        return model.part === undefined && !isShaft;
    };
    if (assembly.parts.length > 1) {
        for (const { id } of assembly.parts) {
            if (!isStructure(id)) continue;
            const isHeld =
                joints.some(({ between }) => between.includes(id)) ||
                welds.some((pair) => pair.includes(id));
            if (isHeld) continue;
            findings.push({
                check: "loose-part",
                severity: "warning",
                parts: [id],
                message: `Nothing holds ${id}. Fasten it, or list what it's welded or glued to in fixedTo`
            });
        }
    }
    checkGroups(
        assembly,
        [...joints.map(({ between }) => between), ...welds],
        isStructure,
        findings
    );
    const links = new Map<string, number>();
    for (const { between, fasteners } of joints) {
        for (const id of between) {
            links.set(id, (links.get(id) ?? 0) + fasteners);
        }
    }
    for (const { between, fasteners } of joints) {
        const [a, b] = between;
        if (fasteners > 1 || !isStructure(a) || !isStructure(b)) continue;
        const isWelded = welds.some(
            (pair) => pair.includes(a) && pair.includes(b)
        );
        // One held elsewhere as well can't turn on this screw
        const isHeldElsewhere = Math.min(links.get(a)!, links.get(b)!) > 1;
        if (isWelded || isHeldElsewhere) continue;
        findings.push({
            check: "single-screw",
            severity: "warning",
            parts: [a, b],
            message: `One screw holds ${a} to ${b}, so it can turn`
        });
    }
}

function isBearing({ model }: Part): boolean {
    return /^(ftcB|b)(earings|ushings)\//.test(model.part ?? "");
}

function checkBearings(
    worlds: readonly World[],
    units: Units,
    settled: Pairs,
    findings: Finding[]
): void {
    for (const bearing of worlds) {
        if (!isBearing(bearing.part)) continue;
        const { origin, z } = bearing.at;
        const { id } = bearing.part;
        for (const world of worlds) {
            const { part } = world;
            if (part.model.part || part.model.isStandIn) continue;
            if (!near(bearing, world)) continue;
            for (const hole of world.holes) {
                const place = besideAxis(hole, origin, z);
                if (place === undefined || place.offset > hole.radius) continue;
                const inside = bearing.shanks.flatMap((round) => {
                    const beside = besideAxis(round, origin, z)!;
                    const shared =
                        Math.min(beside.to, place.to) -
                        Math.max(beside.from, place.from);
                    return beside && shared > 0.1 ? [round.radius * 2] : [];
                });
                if (!inside.length) continue;
                const across = Math.max(...inside);
                const room = hole.radius * 2 - across;
                // A shaft's own hole, or one the bearing only passes over
                if (room < -across / 4 || room > across / 4) continue;
                const is = `${id} is ${length(across, units)} across`;
                const hers = `the ${length(hole.radius * 2, units)} hole in ${part.id}`;
                const finding: Pick<Finding, "check" | "parts" | "atMm"> = {
                    check: "bearing-fit",
                    parts: [id, part.id],
                    atMm: origin
                };
                if (room < -BEARING_TIGHT) {
                    settled.add(bearing, world);
                    findings.push({
                        ...finding,
                        severity: "error",
                        message: `${is}, too big for ${hers}`
                    });
                } else if (room > BEARING_LOOSE) {
                    findings.push({
                        ...finding,
                        severity: "warning",
                        message: `${is}, loose in ${hers}`
                    });
                }
            }
        }
    }
}

/** What's wrong with a part wherever it is. */
function checkParts({ file, parts }: Assembly, findings: Finding[]): void {
    const { units } = file;
    const seen = new Set<string>();
    for (const { entry, model } of parts) {
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        if (model.partNumber?.includes("(Discontinued)")) {
            findings.push({
                check: "discontinued",
                severity: "warning",
                parts: [entry.id],
                message: `${entry.id} is ${model.vendor ?? ""} ${model.partNumber.replace(" (Discontinued)", "")}, which is discontinued`
            });
        }
        if (model.defaulted?.length) {
            const chose = model.defaulted.map(
                (input) => `${input}=${model.choices![input]}`
            );
            findings.push({
                check: "defaults",
                severity: "warning",
                parts: [entry.id],
                message: `${entry.id} has choices nobody made: ${chose.join(" ")}. Add them to its choices if they're right`
            });
        }
        checkEdges(entry, units, findings);
    }
}

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** Each hole of a plate, in its own units. */
function holesIn(plate: Plate): { name: string; at: Point; radius: number }[] {
    return Object.entries(plate.holes ?? {}).flatMap(([name, hole]) => {
        const points = (
            typeof hole.at[0] === "number" ? [hole.at] : hole.at
        ) as Point[];
        return points.map((at, i) => ({
            name: points.length > 1 ? `${name}#${i + 1}` : name,
            at,
            radius: hole.diameter / 2
        }));
    });
}

function isRoller({ entry: { entry }, model }: Part): boolean {
    if (model.part) return model.part === "wheels/wheel";
    return "shape" in entry && entry.shape === "cylinder";
}

/** Plates whose edge isn't as far from a roller's hole all the way around its end. */
function checkRollers(
    worlds: readonly World[],
    units: Units,
    findings: Finding[]
): void {
    const rollers = worlds.filter(({ part }) => isRoller(part));
    for (const { part, at: frame } of worlds) {
        const { entry, units: own } = part.entry;
        if (!("shape" in entry) || entry.shape !== "plate") continue;
        const mm = MM_IN[own];
        for (const { name, at, radius } of holesIn(entry)) {
            const start = pointFrom(frame, [at[0] * mm, at[1] * mm, 0]);
            const end = add(start, scale(frame.z, entry.thickness * mm));
            const round: Round = { radius: radius * mm, start, end };
            const roller = rollers.find((each) => {
                const place = besideAxis(round, each.at.origin, each.at.z);
                return place !== undefined && place.offset < SAME_AXIS;
            });
            if (roller === undefined) continue;
            // Further than the hole is wide, it's the rest of the plate, not its end
            const walls = edgesAround(at, entry.outline)
                .map((away) => (away - radius) * mm)
                .filter((wall) => wall > 0 && wall <= radius * mm * 2);
            const [least, most] = [Math.min(...walls), Math.max(...walls)];
            if (walls.length < 2 || least > radius * mm) continue;
            if (most - least <= Math.max(UNEVEN, least / 10)) continue;
            findings.push({
                check: "uneven-edge",
                severity: "warning",
                parts: [part.id, roller.part.id],
                message: `${part.id} has ${length(least, units)} of material on one side of its hole ${name} for ${roller.part.id}, and ${length(most, units)} on another. Make them the same`,
                atMm: start
            });
        }
    }
}

/** How far each edge that faces a point squarely, with no other between, is from it. */
function edgesAround(from: Point, outline: readonly Point[]): number[] {
    const edges = outline.map((a, i): [Point, Point] => [
        a,
        outline[(i + 1) % outline.length]
    ]);
    return edges.flatMap(([a, b], i) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const t =
            ((from[0] - a[0]) * dx + (from[1] - a[1]) * dy) /
            (dx * dx + dy * dy);
        if (!(t >= 0 && t <= 1)) return [];
        const foot: Point = [a[0] + dx * t, a[1] + dy * t];
        const isHidden = edges.some(
            ([c, d], k) => k !== i && crosses(from, foot, c, d)
        );
        return isHidden
            ? []
            : [Math.hypot(foot[0] - from[0], foot[1] - from[1])];
    });
}

/** Whether two segments cross, not counting where they only touch. */
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
    const side = (p: Point, q: Point, r: Point) =>
        (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const parts = [
        side(a, b, c) * side(a, b, d),
        side(c, d, a) * side(c, d, b)
    ];
    return parts.every((each) => each < -1e-9);
}

/** Holes too near a plate's edge or each other to be strong. */
function checkEdges(
    { id, entry, units: own }: Part["entry"],
    units: Units,
    findings: Finding[]
): void {
    if (!("shape" in entry) || entry.shape !== "plate") return;
    const mm = MM_IN[own];
    const loops = [
        entry.outline,
        ...(entry.cutouts ?? []).map((each) => each.outline)
    ];
    const holes = holesIn(entry);
    holes.forEach((hole, i) => {
        const toEdge = Math.min(
            ...loops.flatMap((loop) =>
                loop.map((from, k) =>
                    toSegment(hole.at, from, loop[(k + 1) % loop.length])
                )
            )
        );
        const toHole = Math.min(
            ...holes
                .filter((_, k) => k !== i)
                .map(
                    ({ at, radius }) =>
                        Math.hypot(at[0] - hole.at[0], at[1] - hole.at[1]) -
                        radius
                )
        );
        const wall = Math.min(toEdge, toHole) - hole.radius;
        // Half a screw hole's diameter, but no more than a bearing hole needs
        const enough = Math.min(hole.radius * mm, 4) / mm;
        if (wall > enough - 1e-6) return;
        const what = toEdge < toHole ? "the edge" : "another hole";
        findings.push({
            check: "hole-edge",
            severity: wall < 0 ? "error" : "warning",
            parts: [id],
            message:
                wall < 0
                    ? `${id}'s hole ${hole.name} runs into ${what}`
                    : `${id}'s hole ${hole.name} is ${length(wall * mm, units)} from ${what}. Leave ${length(enough * mm, units)} or more`
        });
    });
}

function toSegment([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
    const [dx, dy] = [bx - ax, by - ay];
    const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
    const near = Math.max(0, Math.min(1, t));
    return Math.hypot(x - ax - dx * near, y - ay - dy * near);
}

/** A gear's teeth, those it's spaced as, and its pitch, from its name: `60t Aluminum Spur Gear (20 DP, ...)`. */
function gearOf({
    model
}: Part): { spaced: number; pitch: number } | undefined {
    if (model.part !== "gears/gear") return undefined;
    const [, teeth, pitch] = /^(\d+)t .*\((\d+) DP/.exec(model.name) ?? [];
    if (!pitch) return undefined;
    const [, spaced] = /(\d+)t Center Distance/.exec(model.name) ?? [];
    return { spaced: Number(spaced ?? teeth), pitch: Number(pitch) };
}

/** Whether two parts mesh, so their teeth overlapping means nothing, and what's wrong with how far apart they are. */
function meshing(
    a: World,
    b: World,
    units: Units
): { finding?: Finding } | undefined {
    const [one, other] = [gearOf(a.part), gearOf(b.part)];
    if (one && other) {
        const away = sub(b.at.origin, a.at.origin);
        if (Math.abs(dot(a.at.z, b.at.z)) < PARALLEL) return {};
        const apart = norm(sub(away, scale(a.at.z, dot(away, a.at.z))));
        // Two on one shaft
        if (apart < 1) return undefined;
        const parts = [a.part.id, b.part.id];
        if (one.pitch !== other.pitch) {
            return {
                finding: {
                    check: "gear-spacing",
                    severity: "error",
                    parts,
                    message: `${parts.join(" and ")} don't mesh: one is ${one.pitch} DP and the other ${other.pitch}`
                }
            };
        }
        const ideal = ((one.spaced + other.spaced) / (2 * one.pitch)) * 25.4;
        const off = apart - ideal;
        if (Math.abs(off) <= GEAR_SPACING) return {};
        return {
            finding: {
                check: "gear-spacing",
                severity: "error",
                parts,
                message: `${parts.join(" and ")} are ${length(Math.abs(off), units)} too ${off < 0 ? "close" : "far apart"}. Space them ${length(ideal, units)}`
            }
        };
    }
    const kinds = [a, b].map(({ part }) => part.model.part ?? "");
    const isBelt = (kind: string) => /belts\//i.test(kind);
    const isPulley = (kind: string) => /pulleys?\//i.test(kind);
    const isDriven = kinds.some(isBelt) && kinds.some(isPulley);
    return isDriven ? {} : undefined;
}

function checkOverlaps(
    assembly: Assembly,
    start: readonly World[],
    settled: Pairs,
    findings: Finding[]
): void {
    const { file, parts, poses } = assembly;
    const welded = new Set(
        fixed(assembly).map((pair) => JSON.stringify(pair.sort()))
    );
    const reported = new Set<string>();
    for (const pose of poses) {
        const frames = assembly.placed(pose);
        const worlds =
            pose === "start"
                ? start
                : parts.map((part, i) =>
                      frames[i] === assembly.placed("start")[i]
                          ? start[i]
                          : worldOf(part, frames[i])
                  );
        for (let i = 0; i < worlds.length; i++) {
            for (let k = i + 1; k < worlds.length; k++) {
                const [a, b] = [worlds[i], worlds[k]];
                if (!near(a, b) || settled.has(a, b)) continue;
                const key = pairKey(a, b);
                if (welded.has(key) || reported.has(key)) continue;
                if (pose !== "start") {
                    if (isStill(start, frames, i, k)) continue;
                    // Its inner race turns with the shaft, but isn't modeled apart
                    if (isBearing(a.part) && isTurning(start, frames, i, k)) {
                        continue;
                    }
                    if (isBearing(b.part) && isTurning(start, frames, k, i)) {
                        continue;
                    }
                }
                const mesh = meshing(a, b, file.units);
                if (mesh) {
                    if (mesh.finding) {
                        reported.add(key);
                        findings.push(mesh.finding);
                    }
                    continue;
                }
                const at = overlap(a.placed, b.placed);
                if (at === undefined) continue;
                reported.add(key);
                const names = [a.part.id, b.part.id];
                findings.push({
                    check: "overlap",
                    severity: "error",
                    parts: names,
                    message: `${names.join(" and ")} overlap near ${at.map((value) => length(value, file.units).split(" ")[0]).join(", ")}${pose === "start" ? "" : ` in ${pose}`}`,
                    atMm: at,
                    ...(pose === "start" ? {} : { pose })
                });
            }
        }
    }
}

/** Whether all that's changed between a bearing and another part is a turn around the bearing's axis. */
function isTurning(
    start: readonly World[],
    now: readonly Frame[],
    bearing: number,
    other: number
): boolean {
    const seen = (at: Frame, from: Frame) => {
        const own = within(inverse(from), at);
        return [...own.origin, ...own.z];
    };
    const before = seen(start[bearing].at, start[other].at);
    return seen(now[bearing], now[other]).every(
        (value, i) => Math.abs(value - before[i]) < 1e-6
    );
}

/** Whether two parts are as they were to each other at the start, moved together or not at all. */
function isStill(
    start: readonly World[],
    now: readonly Frame[],
    i: number,
    k: number
): boolean {
    const seen = (from: Frame, to: Frame) => {
        const away = sub(to.origin, from.origin);
        return [
            ...[from.x, from.y, from.z].map((axis) => dot(away, axis)),
            ...[from.x, from.y, from.z].flatMap((axis) => [
                dot(to.x, axis) * 100,
                dot(to.z, axis) * 100
            ])
        ];
    };
    const before = seen(start[i].at, start[k].at);
    return seen(now[i], now[k]).every(
        (value, at) => Math.abs(value - before[at]) < 1e-6
    );
}

function checkSizes(
    { file, parts, poses, placed: placedIn }: Assembly,
    findings: Finding[]
): Vec3[] {
    const { limits = {}, units } = file;
    const mm = MM_IN[units];
    const say = (value: number) => length(value, units);
    const cornersIn = (pose: string) =>
        parts.map(({ model }, i) => {
            const at = placedIn(pose)[i];
            const { triangles } = model.geometry.mesh;
            const corners: Vec3[] = [];
            for (let k = 0; k < triangles.length; k += 3) {
                corners.push(
                    pointFrom(at, [
                        triangles[k],
                        triangles[k + 1],
                        triangles[k + 2]
                    ])
                );
            }
            return corners;
        });
    const add = (
        check: CheckId,
        message: string,
        pose: string,
        blamed: string[] = []
    ) =>
        findings.push({
            check,
            severity: "error",
            parts: blamed,
            message,
            ...(pose === "start" ? {} : { pose })
        });
    if (!parts.length) return poses.map(() => [0, 0, 0]);
    const start = cornersIn("start");
    const isFrame = ({ id, entry }: Part) =>
        limits.frame === undefined ||
        limits.frame.some((name) => name === id || name === entry.id);
    const unknown = limits.frame?.filter(
        (name) =>
            !parts.some(({ id, entry }) => name === id || name === entry.id)
    );
    if (unknown?.length) {
        add(
            "size",
            `limits.frame names ${unknown.join(", ")}, not a part`,
            "start"
        );
    }
    const hull = footprint(
        start.flatMap((each, i) => (isFrame(parts[i]) ? each : []))
    );
    const around = perimeter(hull);
    if (limits.perimeter && around > limits.perimeter * mm + 0.05) {
        add(
            "size",
            `The frame perimeter is ${say(around)}, over the limit of ${say(limits.perimeter * mm)}`,
            "start"
        );
    }
    const [floor] = spanOf(start.flat(), 2);
    return poses.map((pose) => {
        const corners = pose === "start" ? start : cornersIn(pose);
        const where = pose === "start" ? "at the start" : `in ${pose}`;
        const tops = corners.map((each) => spanOf(each, 2)[1]);
        const height = Math.max(...tops) - floor;
        const tallest = parts[tops.indexOf(Math.max(...tops))].id;
        const all = corners.flat();
        const size = [0, 1, 2].map((axis) => {
            const values = spanOf(all, axis);
            return values[1] - values[0];
        }) as Vec3;
        const highest =
            pose === "start"
                ? Math.min(
                      limits.startHeight ?? Infinity,
                      limits.height ?? Infinity
                  )
                : (limits.height ?? Infinity);
        if (height > highest * mm + 0.05) {
            add(
                "size",
                `It's ${say(height)} tall ${where}, over the limit of ${say(highest * mm)}. ${tallest} is the top`,
                pose,
                [tallest]
            );
        }
        if (pose === "start" && limits.startSize) {
            const [x, y, z] = limits.startSize.map((side) => side * mm);
            if (!fits(footprint(all), x, y) || size[2] > z + 0.05) {
                add(
                    "size",
                    `It's ${size.map(say).join(" x ")} at the start, which doesn't fit in ${[x, y, z].map(say).join(" x ")}`,
                    pose
                );
            }
        }
        if (limits.reach) {
            const most = limits.reach * mm;
            const past = corners.map((each) =>
                Math.max(
                    ...footprint(each).map((point) => outsideBy(hull, point))
                )
            );
            const furthest = Math.max(...past);
            if (furthest > most + 0.05) {
                const id = parts[past.indexOf(furthest)].id;
                add(
                    "reach",
                    `${id} reaches ${say(furthest)} past the frame perimeter ${where}, over the limit of ${say(most)}`,
                    pose,
                    [id]
                );
            }
        }
        return size;
    });
}

/** The least and most of an axis, without spreading a million numbers. */
function spanOf(points: readonly Vec3[], axis: number): [number, number] {
    let least = Infinity;
    let most = -Infinity;
    for (const point of points) {
        least = Math.min(least, point[axis]);
        most = Math.max(most, point[axis]);
    }
    return [least, most];
}

function checkMass(
    { file, parts }: Assembly,
    findings: Finding[]
): Pick<Report, "massGrams" | "massUnknown"> {
    const massUnknown = [
        ...new Set(
            parts
                .filter(({ model }) => model.massGrams === undefined)
                .map(({ entry }) => entry.id)
        )
    ];
    const massGrams = parts.reduce(
        (sum, { model }) => sum + (model.massGrams ?? 0),
        0
    );
    const { massLb, massKg } = file.limits ?? {};
    const most = massKg !== undefined ? massKg * 1000 : massLb && massLb * LB;
    const say = (grams: number) =>
        massKg !== undefined
            ? `${(grams / 1000).toFixed(1)} kg`
            : `${(grams / LB).toFixed(1)} lb`;
    if (most !== undefined && massGrams > most + 0.5) {
        findings.push({
            check: "mass",
            severity: "error",
            parts: [],
            message: `It weighs ${say(massGrams)}, over the limit of ${say(most)}`
        });
    }
    if (massUnknown.length) {
        findings.push({
            check: "mass",
            severity: "warning",
            parts: massUnknown,
            message: `The total leaves out ${massUnknown.length === 1 ? "a part" : `${massUnknown.length} parts`} of unknown mass: ${massUnknown.join(", ")}. Give each a material, massLb or massKg`
        });
    }
    return { massGrams, massUnknown };
}

/** Takes out what the file accepts, and reports what it accepts that's no longer found. */
function accept(
    { file, parts }: Assembly,
    findings: readonly Finding[]
): { kept: Finding[]; accepted: Report["accepted"] } {
    const entryOf = new Map(parts.map(({ id, entry }) => [id, entry.id]));
    const kept: Finding[] = [];
    const accepted: Report["accepted"] = [];
    const used = new Set<object>();
    for (const finding of findings) {
        const match = file.accept?.find(
            (each) =>
                each.check === finding.check &&
                each.parts.length === finding.parts.length &&
                each.parts.every((name) =>
                    finding.parts.some(
                        (id) => id === name || entryOf.get(id) === name
                    )
                )
        );
        if (match) {
            used.add(match);
            accepted.push({ ...finding, why: match.why });
        } else kept.push(finding);
    }
    for (const each of file.accept ?? []) {
        if (used.has(each)) continue;
        kept.push({
            check: "accept",
            severity: "warning",
            parts: [],
            message: `accept lists ${each.check} for ${each.parts.join(" and ")}, which isn't found any more. Remove it`
        });
    }
    return { kept, accepted };
}
