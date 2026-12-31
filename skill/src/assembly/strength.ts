import { axisOf, boundsOnAxis, ownAxisOf } from "./acts.ts";
import type { Units } from "./file.ts";
import {
    add,
    cross,
    dot,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { gearOf, isWheel } from "./names.ts";
import type { Drive, Power } from "./power.ts";
import { type Finding, labelOf } from "./report.ts";
import { isShaft, turnedBy } from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import { besideAxis, type World } from "./world.ts";

/** What a motor's controller is taken to let through, in amps, as nothing says. */
export const USUAL_AMPS = 80;
/** Past this much of what bends it for good, something that a hit or a hard stop adds to is close. Assumed. */
const CLOSE = 0.6;
/** Winding up this far, in degrees, an arm or roller is felt to give. Assumed. */
const WOUND = 5;
/** How stiff each is against twisting, in megapascals. */
const SHEAR = { aluminum: 26_000, steel: 79_000 };
const LB_FORCE = 4.44822;
/** N m for each in lb. */
const IN_LB = 0.112985;
/** How much two gears push apart for what they push each other around by: nearly all of FRC's are 14.5 degrees. */
const PUSH_APART = Math.tan((14.5 * Math.PI) / 180);
/** What turns with a shaft and pushes on it. */
const LOADED = /^(gears|pulleys|sprockets|customPulleys|wheels|hubs)\//;
/** Vertices this near a gear's outside are its teeth's tips. */
const TIPS = 0.985;

/** The stress each bends for good at, in megapascals. */
const YIELD = { al6061: 276, al7075: 503, steel: 415, brass: 124 };
/** Shafts whose vendors say they're 7075, where their names don't. */
const IS_7075 = /^(WCP-09(11|12|14|15)|REV-21-1135)$/;

interface Strength {
    mpa: number;
    /** What its vendor doesn't say. */
    assumed?: string;
}

/** What one part takes, and how much of what it can that is: at 1 it bends for good. */
interface Taken {
    share: number;
    assumed?: string;
}

export interface TeethTaken extends Taken {
    gear: World;
    /** On one tooth, in newtons. */
    force: number;
}

export interface ShaftTaken extends Taken {
    shaft: World;
    /** In newton meters. */
    twist: number;
    bend: number;
    /** How far one end turns past the other before it moves, in degrees. */
    woundBy: number;
}

/** Two parts that meet, and the most their motors can turn the first by, in newton meters. */
interface Meet {
    from: World;
    to: World;
    torque: number;
    /** Out of the second. */
    out: number;
    run?: Assembly["runs"][number];
}

function strengthOf({ model }: Part): Strength | undefined {
    const material = model.material?.toLowerCase() ?? "";
    const name = `${model.name} ${material}`;
    const isGear = model.part === "gears/gear";
    if (material.includes("aluminum")) {
        const isStronger =
            name.includes("7075") ||
            IS_7075.test(model.partNumber ?? "") ||
            (isGear && model.vendor === "West Coast Products");
        if (isStronger) return { mpa: YIELD.al7075 };
        return name.includes("6061") && !isGear
            ? { mpa: YIELD.al6061 }
            : { mpa: YIELD.al6061, assumed: "6061 aluminum" };
    }
    if (material.startsWith("steel")) {
        return { mpa: YIELD.steel, assumed: "steel that isn't hardened" };
    }
    if (material === "brass") return { mpa: YIELD.brass };
    return undefined;
}

/** How wide a gear's teeth are along its axis, in millimeters, without its hub. */
function faceOf({ part }: World): number {
    const { triangles } = part.model.geometry.mesh;
    const axis = ownAxisOf(part);
    const back = axis && inverse(axis);
    const points = Array.from({ length: triangles.length / 3 }, (_, i) => {
        const point: Vec3 = [
            triangles[3 * i],
            triangles[3 * i + 1],
            triangles[3 * i + 2]
        ];
        const [x, y, z] = back ? pointFrom(back, point) : point;
        return { away: Math.hypot(x, y), z };
    });
    const outside = points.reduce((most, { away }) => Math.max(most, away), 0);
    let [low, high] = [Infinity, -Infinity];
    for (const { away, z } of points) {
        if (away < outside * TIPS) continue;
        low = Math.min(low, z);
        high = Math.max(high, z);
    }
    return high - low;
}

/** Everything that meets between the motors and what they turn. */
function meetsOf(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power
): Meet[] {
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    const drives = [
        ...power.driven.flatMap((driven) => driven.drives),
        ...worlds
            .filter(({ part }) => isWheel(part))
            .flatMap(({ part }) => power.drivesOf(part.id))
    ];
    // A motor turns each only once, however many things come after it
    const seen = new Set<string>();
    const meets = new Map<string, Meet>();
    for (const { motor, spec, steps } of drives) {
        let torque = motorTorque(spec);
        if (torque === undefined) continue;
        for (const { parts, ratio, teeth } of steps) {
            const [from, to] = parts.map((id) => byId.get(id));
            const into: number = torque;
            torque = into / ratio;
            const key = parts.join("\0");
            if (!teeth || !from || !to || seen.has(`${motor.part.id}\0${key}`))
                continue;
            seen.add(`${motor.part.id}\0${key}`);
            const known = meets.get(key);
            meets.set(key, {
                from,
                to,
                torque: into + (known?.torque ?? 0),
                out: torque + (known?.out ?? 0),
                run: assembly.runs.find(
                    ({ around }) =>
                        around.some(({ part }) => part === from.part) &&
                        around.some(({ part }) => part === to.part)
                )
            });
        }
    }
    return [...meets.values()];
}

/** The most a motor gives before its controller holds it back, in newton meters. */
export function motorTorque(
    spec: Drive["spec"],
    amps = USUAL_AMPS
): number | undefined {
    if (!spec?.stallTorque || !spec.stallAmps) return undefined;
    return spec.stallTorque * Math.min(1, amps / spec.stallAmps);
}

/** The Lewis form factor of a 14.5 degree tooth: how well its shape stands being bent. */
function tooth(teeth: number): number {
    return Math.PI * (0.124 - 0.684 / teeth);
}

/** What the teeth of each gear between a motor and what it moves take, as if one tooth took it all at its tip. */
function teethTaken(meets: readonly Meet[]): TeethTaken[] {
    const most = new Map<World, TeethTaken>();
    for (const { from, to, torque, run } of meets) {
        const gears = [from, to].map(({ part }) => gearOf(part));
        const [one] = gears;
        if (run || !one || !gears[1]) continue;
        const radius = ((one.teeth / one.pitch) * MM_IN.in) / 2;
        const force = (torque * 1000) / radius;
        const face = Math.min(faceOf(from), faceOf(to));
        [from, to].forEach((gear, i) => {
            const strength = strengthOf(gear.part);
            if (!strength) return;
            const { teeth, pitch } = gears[i]!;
            const stress = (force * pitch) / MM_IN.in / (face * tooth(teeth));
            const share = stress / strength.mpa;
            if (share <= (most.get(gear)?.share ?? 0)) return;
            most.set(gear, { gear, force, share, assumed: strength.assumed });
        });
    }
    return [...most.values()];
}

/** How much a hex or splined shaft stands being bent and twisted, in cubic millimeters, and how stiff it is, in millimeters to the fourth. */
function sectionOf(
    shaft: World
): { bend: number; twist: number; stiff: number } | undefined {
    const { entry } = shaft.part.entry;
    if (!("shape" in entry) || entry.shape !== "shaft") return undefined;
    const { name, geometry } = shaft.part.model;
    const isHex =
        entry.profile === "hex" || (!entry.profile && /hex/i.test(name));
    const isSolid = entry.profile !== undefined || isHex || name.includes("XS");
    if (!isSolid || name.includes("HXL")) return undefined;
    const { bounds } = geometry;
    const across = Math.min(
        ...[0, 1].map((axis) => bounds[1][axis] - bounds[0][axis])
    );
    const { origin, z } = shaft.at;
    const bore = Math.max(
        0,
        ...shaft.holes
            .filter((hole) => {
                const beside = besideAxis(hole, origin, z);
                return beside !== undefined && beside.offset < 0.1;
            })
            .map(({ radius }) => 2 * radius)
    );
    const left = (1 - (bore / across) ** 4) * across ** 3;
    return isHex
        ? {
              bend: 0.104 * left,
              twist: 0.188 * left,
              stiff: 0.115 * left * across
          }
        : {
              bend: 0.098 * left,
              twist: 0.196 * left,
              stiff: 0.098 * left * across
          };
}

/** Where a part's middle is along a shaft, in millimeters. */
function alongShaft(world: World, shaft: World): number {
    const [low, high] = boundsOnAxis(world.part);
    const at = axisOf(world);
    const middle = add(at.origin, scale(at.z, (low[2] + high[2]) / 2));
    return dot(sub(middle, shaft.at.origin), shaft.at.z);
}

/** What pushes on a shaft at one place, in newtons: with how it turns, and whichever way it does. */
interface Push {
    at: number;
    turning: Vec3;
    steady: Vec3;
}

/** The most each shaft between a motor and what it moves is twisted and bent. */
function shaftsTaken(
    worlds: readonly World[],
    power: Power,
    meets: readonly Meet[],
    turning: readonly (readonly [World, World])[]
): ShaftTaken[] {
    return worlds.filter(isShaft).flatMap((shaft) => {
        const section = sectionOf(shaft);
        const strength = strengthOf(shaft.part);
        if (!section || !strength) return [];
        const { z } = shaft.at;
        const on = new Set(
            turnedBy(shaft, worlds, LOADED).map(({ part }) => part)
        );
        const pushes: Push[] = [];
        const twists: { at: number; torque: number }[] = [];
        for (const { from, to, torque, out, run } of meets) {
            for (const [own, other, turn] of [
                [from, to, -torque],
                [to, from, out]
            ] as const) {
                if (!on.has(own.part)) continue;
                const at = alongShaft(own, shaft);
                twists.push({ at, torque: turn });
                const away = sub(axisOf(other).origin, axisOf(own).origin);
                const beside = sub(away, scale(z, dot(away, z)));
                const apart = norm(beside);
                if (!apart) continue;
                const toward = scale(beside, 1 / apart);
                const radius = radiusOf(own, run);
                if (!radius) continue;
                const force = (Math.abs(turn) * 1000) / radius;
                pushes.push(
                    run
                        ? {
                              at,
                              turning: [0, 0, 0],
                              steady: scale(toward, force)
                          }
                        : {
                              at,
                              turning: scale(
                                  cross(z, toward),
                                  Math.sign(turn) * force
                              ),
                              steady: scale(toward, -force * PUSH_APART)
                          }
                );
            }
        }
        if (!pushes.length) return [];
        const { most: twist, along } = twistOf(
            twists,
            endsOn(shaft, worlds, power)
        );
        const bearings = turning
            .filter(([, each]) => each === shaft)
            .map(([bearing]) => alongShaft(bearing, shaft))
            .sort((a, b) => a - b);
        const bend = bendOf(pushes, bearings);
        const [bending, twisting] = [
            (bend * 1000) / section.bend,
            (twist * 1000) / section.twist
        ];
        // As von Mises has it, for both at once
        const stress = Math.hypot(bending, Math.sqrt(3) * twisting);
        const { mpa, assumed } = strength;
        const isSteel = shaft.part.model.material
            ?.toLowerCase()
            .includes("steel");
        const woundBy =
            ((along * 1000) /
                (section.stiff * (isSteel ? SHEAR.steel : SHEAR.aluminum))) *
            (180 / Math.PI);
        return [{ shaft, twist, bend, woundBy, share: stress / mpa, assumed }];
    });
}

function radiusOf({ part }: World, run: Meet["run"]): number | undefined {
    if (run) {
        return run.pulleys?.[run.around.findIndex((each) => each.part === part)]
            ?.radius;
    }
    const gear = gearOf(part);
    return gear && ((gear.teeth / gear.pitch) * MM_IN.in) / 2;
}

/** Where a shaft is turned from by a motor or gearbox, and where it turns wheels and hubs. */
function endsOn(
    shaft: World,
    worlds: readonly World[],
    power: Power
): { inputs: number[]; outputs: number[] } {
    const { at, part } = shaft;
    const long = part.model.geometry.bounds[1][2];
    return {
        inputs: power.turningOn(shaft).map((each) => each.at),
        outputs: worlds
            .filter((world) => {
                const isTurned =
                    isWheel(world.part) ||
                    /\/(\w*[hH]ub)$/.test(world.part.model.part ?? "");
                if (!isTurned) return false;
                const own = axisOf(world);
                const beside = besideAxis(
                    {
                        radius: 0,
                        start: own.origin,
                        end: add(own.origin, own.z)
                    },
                    at.origin,
                    at.z
                );
                return beside !== undefined && beside.offset < 0.5;
            })
            .map((world) => alongShaft(world, shaft))
            .filter((along) => along > 0 && along < long)
    };
}

/** The most torque anywhere along a shaft, in newton meters, and what winds it up: how much over how many millimeters. */
function twistOf(
    twists: readonly { at: number; torque: number }[],
    { inputs, outputs }: { inputs: number[]; outputs: number[] }
): { most: number; along: number } {
    const left = twists.reduce((sum, { torque }) => sum + torque, 0);
    const into = Math.max(
        twists.reduce((sum, { torque }) => sum + Math.max(0, torque), 0),
        -left
    );
    const rest = left < 0 ? inputs : outputs;
    const isThrough = twists.some(({ torque }) => torque * left < 0);
    // Something bolted to what it turns doesn't twist the shaft it's on
    if (left && !rest.length && !isThrough) return { most: 0, along: 0 };
    const all = [
        ...twists,
        ...rest.map((at) => ({ at, torque: -left / rest.length }))
    ].toSorted((a, b) => a.at - b.at);
    // Two things that one motor turns can't both take all of it
    const held = (torque: number) => Math.max(-into, Math.min(into, torque));
    let sum = 0;
    let most = 0;
    const wound = [0];
    all.forEach(({ at, torque }, i) => {
        if (i) wound.push(wound[i - 1] + held(sum) * (at - all[i - 1].at));
        sum += torque;
        most = Math.max(most, Math.abs(held(sum)));
    });
    return { most, along: Math.max(...wound) - Math.min(...wound) };
}

/** The most a shaft is bent anywhere along it, in newton meters, whichever way it turns. */
function bendOf(pushes: readonly Push[], bearings: readonly number[]): number {
    if (bearings.length < 2) return 0;
    const places = [...bearings, ...pushes.map(({ at }) => at)];
    const most = [1, -1].flatMap((way) =>
        places.map((place) =>
            norm(
                pushes.reduce<Vec3>(
                    (sum, { at, turning, steady }) =>
                        add(
                            sum,
                            scale(
                                add(steady, scale(turning, way)),
                                bentAt(place, at, bearings)
                            )
                        ),
                    [0, 0, 0]
                )
            )
        )
    );
    return Math.max(...most) / 1000;
}

/** How much one newton at a place bends a shaft at another, in newton millimeters, held by the two bearings nearest it. */
function bentAt(
    place: number,
    push: number,
    bearings: readonly number[]
): number {
    const after = bearings.findIndex((each) => each >= push);
    const second = after < 0 ? bearings.length - 1 : Math.max(1, after);
    const [a, b] = [bearings[second - 1], bearings[second]];
    const span = b - a;
    if (span <= 0) return 0;
    if (push < a) {
        if (place <= push || place >= b) return 0;
        return place <= a ? place - push : ((a - push) * (b - place)) / span;
    }
    if (push > b) {
        if (place >= push || place <= a) return 0;
        return place >= b ? push - place : ((push - b) * (place - a)) / span;
    }
    if (place <= a || place >= b) return 0;
    return place <= push
        ? -((b - push) * (place - a)) / span
        : -((push - a) * (b - place)) / span;
}

/** What each gear's teeth and each shaft between a motor and what it moves takes, the closest to its limit first. */
export function strengthIn(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power,
    turning: readonly (readonly [World, World])[]
): { teeth: TeethTaken[]; shafts: ShaftTaken[] } {
    const meets = meetsOf(assembly, worlds, power);
    const byShare = (a: Taken, b: Taken) => b.share - a.share;
    return {
        teeth: teethTaken(meets).sort(byShare),
        shafts: shaftsTaken(worlds, power, meets, turning).sort(byShare)
    };
}

/** The numbers behind `gear-strength` and `shaft-strength`. */
export function strengthReport(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power,
    turning: readonly (readonly [World, World])[]
) {
    const { units } = assembly.file;
    const { teeth, shafts } = strengthIn(assembly, worlds, power, turning);
    return {
        teeth: teeth.map(({ gear, force, share, assumed }) => ({
            part: gear.part.id,
            toothTakes: forceText(force, units),
            shareOfLimit: Number(share.toFixed(2)),
            ...(assumed && { assumed })
        })),
        shafts: shafts.map(
            ({ shaft, twist, bend, woundBy, share, assumed }) => ({
                part: shaft.part.id,
                twistedBy: torqueText(twist, units),
                bentBy: torqueText(bend, units),
                windsUpDegrees: Number(woundBy.toFixed(1)),
                shareOfLimit: Number(share.toFixed(2)),
                ...(assumed && { assumed })
            })
        ),
        about: `Rough, with every motor pushing at ${USUAL_AMPS} A against something that won't move, and one tooth taking it all. A hit or a hard stop adds to it. At a share of 1, it bends for good.`
    };
}

/** What to use in place of a hex shaft: 1/16 in walls 1-1/8 in across are 9 times as stiff as 1/2 in hex. */
export const HXL =
    "HXL, a large hex tube that's about 9 times as hard to twist as 1/2 in hex";

/** Gear teeth and shafts that their motors can break. */
export function checkStrength(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power,
    turning: readonly (readonly [World, World])[],
    findings: Finding[]
): void {
    const { units } = assembly.file;
    const { teeth, shafts } = strengthIn(assembly, worlds, power, turning);
    for (const { gear, force, share, assumed } of teeth) {
        if (share < CLOSE) continue;
        findings.push({
            check: "gear-strength",
            severity: share < 1 ? "consideration" : "warning",
            parts: [gear.part.id],
            message:
                share < 1
                    ? `${labelOf(gear.part.id)}'s teeth are close to what they can take.`
                    : `${labelOf(gear.part.id)}'s teeth could break off.`,
            fix: `${share < 1 ? "Consider" : "Use"} a wider gear, a stronger metal, larger teeth, or more of the gearing after it. A tooth takes up to ${forceText(force, units)}, ${percent(share)} of what bends it. ${assumes(assumed)}`,
            inFile: "assembly drives gives the numbers"
        });
    }
    const isToldThin = new Set(
        findings
            .filter(({ check }) => check === "thin-jackshaft")
            .map(({ parts }) => parts[0])
    );
    for (const { shaft, twist, bend, woundBy, share, assumed } of shafts) {
        const { id } = shaft.part;
        if (share < CLOSE) {
            if (woundBy < WOUND || isToldThin.has(id)) continue;
            findings.push({
                check: "shaft-strength",
                severity: "consideration",
                parts: [id],
                message: `${labelOf(id)} could twist.`,
                fix: `Consider ${HXL}, or a shorter way between what turns it and what it turns. One end turns up to ${Math.round(woundBy)}° past the other. ${assumes(undefined)}`,
                inFile: "assembly drives gives the numbers"
            });
            continue;
        }
        findings.push({
            check: "shaft-strength",
            severity: share < 1 ? "consideration" : "warning",
            parts: [id],
            message:
                share < 1
                    ? `${labelOf(id)} is close to what it can take.`
                    : `${labelOf(id)} could ${twist > bend ? "twist" : "bend"}.`,
            fix: `${share < 1 ? "Consider" : "Use"} ${HXL}, a stronger metal, bearings closer to its load, or more of the gearing after it. It's twisted by up to ${torqueText(twist, units)} and bent by ${torqueText(bend, units)}, ${percent(share)} of what bends it for good. ${assumes(assumed)}`,
            inFile: "assembly drives gives the numbers"
        });
    }
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

const assumes = (assumed: string | undefined) =>
    `This is a rough estimate, and assumes ${USUAL_AMPS} A motor limits${assumed ? ` and ${assumed}` : ""}.`;

export function forceText(force: number, units: Units): string {
    return units === "in"
        ? `${Math.round(force / LB_FORCE)} lb`
        : `${Math.round(force)} N`;
}

export function torqueText(torque: number, units: Units): string {
    return units === "in"
        ? `${Math.round(torque / IN_LB)} in lb`
        : `${torque.toFixed(1)} N m`;
}
