/** Says what an imported pulley, sprocket, gear, wheel or shaft does, where its name says it's one and its shape agrees. */
import { barOf } from "./bar.ts";
import type { Acts, Units } from "./file.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    norm,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import { placeOf } from "./placing.ts";
import { MM_IN } from "./shapes.ts";

export interface Role {
    acts: Acts;
    /** What it turns about, in its own axes, at the middle of its teeth. */
    axis: Frame;
}

/** The name of the connector an imported part turns about. */
export const AXIS = "axis";

/** How far apart each belt's teeth are, and how far its pitch line is from the tips of a pulley's. In millimeters. */
const BELTS = {
    "5mm HTD": { pitch: 5, toTips: 0.571 },
    "3mm HTD": { pitch: 3, toTips: 0.381 },
    "3mm GT2": { pitch: 3, toTips: 0.381 },
    "2mm GT2": { pitch: 2, toTips: 0.254 }
} as const;
const CHAINS = { "#25": 6.35, "#35": 9.525 } as const;
/** What a tooth or link takes of each belt or chain, in millimeters. */
export const SIZES_AROUND = {
    ...CHAINS,
    "5mm HTD": 5,
    "3mm HTD": 3,
    "3mm GT2": 3,
    "2mm GT2": 2
} as const;
const GEAR_PITCHES = [20, 32];
/** How far a tooth's tip can be from where its size puts it, in millimeters. */
const SAME_TIPS = 0.4;
const SAME_TOOTH_TIPS = 0.2;
/** How far what it turns about can be from its middle. */
const OFF_MIDDLE = 1;

/** After "gear" or the like, these say it's a part for one. */
const FOR_ONE =
    /\b(spacer|standoff|plate|guard|flange|hub|shaft|axle|cover|mount|block|clamp|tensioner|screw|guide|belt|rack|gearbox|insert|ring|disc|tray|box|housing|roller)s?\b/i;

/** For a part with these names: what CAD called it, and what it's called now. */
export function roleOf(
    names: readonly string[],
    geometry: Geometry
): Role | undefined {
    const kind = names.map(kindIn).find(Boolean);
    if (!kind) return shaftIn(names, geometry);
    const round = roundIn(geometry);
    if (!round) return undefined;
    const said = names.map(teethIn).find(Boolean);
    const all = names.join(" ");
    if (kind === "wheel") {
        return {
            acts: { as: "wheel", axis: AXIS },
            axis: middleOf(round, round.points)
        };
    }
    if (kind === "pulley") return pulley(round, said, all, geometry);
    const teeth = said ?? tipsOf(round);
    if (!teeth || teeth < 6) return undefined;
    const axis = middleOf(
        round,
        round.points.filter(({ out }) => out > round.radius - SAME_TIPS)
    );
    if (kind === "gear") {
        const pitch = GEAR_PITCHES.find((each) =>
            isNear(((teeth + 2) / 2 / each) * MM_IN.in, round.radius)
        );
        return pitch
            ? { acts: { as: "gear", axis: AXIS, teeth, pitch }, axis }
            : undefined;
    }
    const [chain] = Object.entries(CHAINS).find(([, pitch]) =>
        isNear(
            (pitch / 2) * (0.6 + 1 / Math.tan(Math.PI / teeth)),
            round.radius
        )
    ) ?? [undefined];
    return chain
        ? {
              acts: {
                  as: "sprocket",
                  axis: AXIS,
                  teeth,
                  chain: chain as keyof typeof CHAINS
              },
              axis
          }
        : undefined;
}

/** Names of what else is a long hexagon or round, and of what a shaft is only for. */
const NOT_SHAFT =
    /\b(standoff|spacer|screw|bolt|nut|pin|bit|wrench|tube|tubing|roller|churro|tie|rail|handle|key|collar|coupler|cap|clip)s?\b/i;
const SHAFT = /\b(shaft|axle)s?\b/i;
/** The thinnest hexagon that's a shaft, in millimeters: a little under 3/8 in. */
const LEAST_HEX = 9;
/** How many times as long as it's wide one is at least. */
const SHAFT_LENGTH = 3;

/** One bar of hexagon, or a round one that's called a shaft. */
function shaftIn(
    names: readonly string[],
    { mesh }: Geometry
): Role | undefined {
    const words = names.map((name) =>
        name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_,-]+/g, " ")
    );
    if (words.some((name) => !SHAFT.test(name) && NOT_SHAFT.test(name))) {
        return undefined;
    }
    const isNamed = words.some((name) => SHAFT.test(name));
    const bar = barOf(mesh);
    if (!bar || bar.profile === "rectangle" || bar.isHollow) return undefined;
    const { profile, at, long, across } = bar;
    const isShaft =
        long > SHAFT_LENGTH * across[0] &&
        (isNamed || (profile === "hex" && across[0] > LEAST_HEX));
    return isShaft
        ? { acts: { as: "shaft", axis: AXIS, profile }, axis: at }
        : undefined;
}

/** As an imported part's entry says it. */
export function roleFields({ acts, axis }: Role, units: Units) {
    const { at = [0, 0, 0], zAxis, xAxis } = placeOf(axis, units);
    return {
        acts,
        connectors: { [AXIS]: { at, ...(zAxis && { zAxis, xAxis }) } }
    };
}

function kindIn(name: string) {
    const words = name.replace(/\([^)]*\)/g, " ").replace(/[_,-]+/g, " ");
    const last = [
        ...words.matchAll(/\b(gear|pinion|sprocket|pulley|wheel)\b/gi)
    ].at(-1);
    if (!last || FOR_ONE.test(words.slice(last.index + last[0].length))) {
        return undefined;
    }
    const kind = last[0].toLowerCase();
    return kind === "pinion"
        ? "gear"
        : (kind as "gear" | "sprocket" | "pulley" | "wheel");
}

function teethIn(name: string): number | undefined {
    const [, said] = /\b(\d{1,3})[ -]?(?:t|tooth|teeth)\b/i.exec(name) ?? [];
    return said ? Number(said) : undefined;
}

/** One for a single belt, whose teeth have a cylinder at their tips. */
function pulley(
    round: Turned,
    said: number | undefined,
    names: string,
    { shanks }: Geometry
): Role | undefined {
    const belts = Object.entries(BELTS).filter(([belt]) => {
        const [size, kind] = belt.split(" ");
        return new RegExp(`\\b${size[0]}\\s?mm?\\b.*${kind}`, "i").test(names);
    });
    const isHtd = /\bhtd/i.test(names);
    const likely = belts.length
        ? belts
        : Object.entries(BELTS).filter(
              ([belt]) => !isHtd || belt === "5mm HTD"
          );
    if (!said && !belts.length && !isHtd) return undefined;
    const found = likely.flatMap(([belt, { pitch, toTips }]) => {
        const rows = shanks.flatMap((shank) => {
            if (!isOn(round, shank.start) || !isOn(round, shank.end)) return [];
            const teeth = (2 * Math.PI * (shank.radius + toTips)) / pitch;
            const whole = Math.round(teeth);
            const off = (Math.abs(teeth - whole) * pitch) / 2 / Math.PI;
            return whole >= 10 &&
                off < SAME_TOOTH_TIPS / (said ? 1 : 3) &&
                (!said || whole === said)
                ? [{ ends: [shank.start, shank.end], teeth: whole }]
                : [];
        });
        const wide = rows.filter(
            ({ ends: [start, end] }) => norm(sub(end, start)) > pitch
        );
        return wide.length === 1 ? [{ belt, ...wide[0] }] : [];
    });
    if (found.length !== 1) return undefined;
    const [{ belt, teeth, ends }] = found;
    return {
        acts: {
            as: "pulley",
            axis: AXIS,
            teeth,
            belt: belt as keyof typeof BELTS
        },
        axis: { ...round.at, origin: scale(add(ends[0], ends[1]), 0.5) }
    };
}

/** A part that's round about an axis, by how far out and along it each of its corners is. */
interface Turned {
    at: Frame;
    radius: number;
    points: { out: number; along: number; angle: number }[];
}

function roundIn({
    bounds,
    holes,
    shanks,
    mesh
}: Geometry): Turned | undefined {
    const middle = scale(add(bounds[0], bounds[1]), 0.5);
    let best: { start: Vec3; way: Vec3; area: number } | undefined;
    for (const { start, end, radius } of [...holes, ...shanks]) {
        const long = norm(sub(end, start));
        if (long < 0.2) continue;
        const way = unit(sub(end, start));
        const area = radius * long;
        if (norm(cross(sub(middle, start), way)) > OFF_MIDDLE) continue;
        if (area > (best?.area ?? 0)) best = { start, way, area };
    }
    if (!best) return undefined;
    // The way most of it is along, so that two of one part turn the same way
    const z = best.way.some((each) => each > 0.5)
        ? best.way
        : scale(best.way, -1);
    const x = unit(cross(Math.abs(z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], z));
    const at: Frame = { origin: best.start, x, y: cross(z, x), z };
    const points: Turned["points"] = [];
    for (let i = 0; i < mesh.triangles.length; i += 3) {
        const [a, b, c] = mesh.triangles.subarray(i, i + 3);
        const from = sub([a, b, c], at.origin);
        const [u, v] = [dot(from, at.x), dot(from, at.y)];
        points.push({
            out: Math.hypot(u, v),
            along: dot(from, z),
            angle: Math.atan2(v, u)
        });
    }
    const radius = points.reduce((most, { out }) => Math.max(most, out), 0);
    // A block with a hole in its middle has nothing this far out most of the way around
    const around = new Set(
        points
            .filter(({ out }) => out > radius * 0.85)
            .map(({ angle }) => Math.floor((angle / Math.PI) * 6))
    );
    return around.size >= 12 ? { at, radius, points } : undefined;
}

function isOn({ at }: Turned, point: Vec3): boolean {
    return norm(cross(sub(point, at.origin), at.z)) < 0.1;
}

function middleOf({ at }: Turned, points: Turned["points"]): Frame {
    const along = points.map((each) => each.along);
    const [low, high] = along.reduce(
        ([a, b], each) => [Math.min(a, each), Math.max(b, each)],
        [Infinity, -Infinity]
    );
    return { ...at, origin: add(at.origin, scale(at.z, (low + high) / 2)) };
}

/** How many teeth it has, if their tips are evenly spaced. */
function tipsOf({ points, radius }: Turned): number | undefined {
    const angles = points
        .filter(({ out }) => out > radius - SAME_TIPS / 2)
        .map(({ angle }) => angle)
        .sort((a, b) => a - b);
    const gaps = angles.map(
        (angle, i) => (angles[i + 1] ?? angles[0] + 2 * Math.PI) - angle
    );
    const widest = Math.max(...gaps);
    const between = gaps.filter((gap) => gap > widest * 0.7);
    return between.length * widest < 2 * Math.PI &&
        between.length * widest > Math.PI
        ? between.length
        : undefined;
}

const isNear = (a: number, b: number) => Math.abs(a - b) < SAME_TIPS;
