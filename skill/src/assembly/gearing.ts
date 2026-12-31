import { findPart, type PartLibrary, PartsError, rowsOf } from "../library.ts";
import type { Units } from "./file.ts";
import { dot, norm, scale, sub } from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { gearOf } from "./names.ts";
import type { BeltSize, Operations, SoldBelt } from "./operations.ts";
import {
    LEAST_TEETH,
    LEAST_WRAP,
    type Loop,
    loopLength,
    loopOf,
    middleOfPulley,
    pitchesIn,
    teethOf,
    wrapOn
} from "./runs.ts";
import { MM_IN } from "./shapes.ts";
import { length, near, PARALLEL, worldOf } from "./world.ts";

type Kind = "gears" | "belt" | "chain";

/** What each is made in, the usual first, and the input and option that say so in the library. */
const SIZES: Record<
    Kind,
    { part: string; input: string; options: Record<string, string> }
> = {
    gears: {
        part: "gears/gear",
        input: "pitch",
        options: { "20 DP": "DP_20", "10 DP": "DP_10", "32 DP": "DP_32" }
    },
    belt: {
        part: "pulleys/pulley",
        input: "belt",
        options: { "5mm HTD": "HTD_5MM", "3mm GT2": "GT2_3MM" }
    },
    chain: {
        part: "sprockets/sprocket",
        input: "chain",
        options: { "#25": "ANSI_25", "#35": "ANSI_35" }
    }
};

/** How far a pair can be from the ratio asked for and still be offered. */
const NEARLY_RATIO = 0.02;
const MOST_PAIRS = 10;
/** Smaller gears are for the smallest motors, or worn out by the rest. */
const LEAST_PINION = 12;
const MOST_SPACINGS = 5;
/** Room between two pulleys or sprockets for the belt or chain on both, in millimeters. Assumed. */
const BETWEEN = 6;
/** How far off its spacing gears can be and still be meant to mesh, in millimeters. */
const NEARLY_MESHED = 2;

const ABOUT =
    "Gears take the least room and don't slip, but have to be spaced exactly. A belt is light and quiet, and needs no tensioner when it's spaced for its length, but skips with few teeth on the small pulley. Chain takes more load over a distance, and any even number of links can be made, but it gets longer as it wears, so it needs a tensioner unless it's short. In each, a smaller pair is lighter and more compact, and a larger one shares the load over more teeth. `assembly guide ratios` has more.";

export interface GearingOptions {
    size?: string;
    ratio?: string;
    apart?: string;
    units: Units;
}

interface Teeth {
    teeth: number;
    /** Those it's spaced as, where that's not its own. */
    spaced: number;
}

/** Pairs sold for a ratio, or how far apart to put one pair, before anything's drawn. */
export function gearing(
    library: PartLibrary,
    operations: Operations,
    kindName: string | undefined,
    pair: string | undefined,
    { size, ratio, apart, units }: GearingOptions
) {
    if (!kindName || !Object.hasOwn(SIZES, kindName)) {
        throw new PartsError("Say gears, belt or chain");
    }
    const kind = kindName as Kind;
    const { options } = SIZES[kind];
    const chosen = size ?? Object.keys(options)[0];
    if (!Object.hasOwn(options, chosen)) {
        throw new PartsError(
            `--size for ${kind} is one of ${Object.keys(options).join(", ")}, not ${chosen}`
        );
    }
    const wanted = numberFrom("--ratio", ratio);
    const nearMm = numberFrom("--apart", apart);
    const layout: Layout = {
        kind,
        size: chosen,
        belts: kind === "belt" ? beltsOf(operations, chosen) : [],
        near: nearMm && nearMm * MM_IN[units],
        units
    };
    if (pair) {
        const [driving, driven] = pairFrom(pair);
        // Small steel gears are often cut to go where a larger one would
        const others =
            kind === "gears"
                ? soldTeeth(library, kind, chosen).filter(
                      ({ teeth, spaced }) =>
                          teeth === driving && spaced !== teeth
                  )
                : [];
        return {
            kind,
            size: chosen,
            ...ratioOf(driving, driven),
            ...spacedAs(
                layout,
                { teeth: driving, spaced: driving },
                { teeth: driven, spaced: driven }
            ),
            ...(others.length && {
                orSpacedAs: Object.fromEntries(
                    others.map(({ spaced }) => [
                        `${spaced}t`,
                        length(
                            gearsApart(Number.parseInt(chosen), spaced, driven),
                            units
                        )
                    ])
                )
            }),
            about: ABOUT
        };
    }
    if (!wanted) {
        throw new PartsError(
            "Name a pair, such as 12:54, or a ratio, such as --ratio 4.5"
        );
    }
    const pairs = pairsFor(soldTeeth(library, kind, chosen), wanted);
    return {
        kind,
        size: chosen,
        wanted,
        // What each stage has to do, where they share it evenly
        stages: [1, 2, 3].map((stages) => ({
            stages,
            each: rounded(wanted ** (1 / stages))
        })),
        pairs: pairs.slice(0, MOST_PAIRS).map(([driving, driven]) => {
            const { apart: exact, spacings } = spacedAs(
                layout,
                driving,
                driven
            );
            const across = 2 * radiusOf(layout, driven.teeth);
            return {
                teeth: `${driving.teeth}:${driven.teeth}`,
                ...(driving.spaced !== driving.teeth && {
                    drivingSpacedAs: driving.spaced
                }),
                ...ratioOf(driving.teeth, driven.teeth),
                drivenAcross: length(across, units),
                ...(exact ? { apart: exact } : { nearest: spacings?.[0] })
            };
        }),
        ...(pairs.length > MOST_PAIRS && { more: pairs.length - MOST_PAIRS }),
        about: ABOUT
    };
}

/** Each pair of gears that mesh, and each belt and chain around two, with what its spacing suits. */
export function gearingIn(assembly: Assembly, operations: Operations) {
    const { units } = assembly.file;
    const at = assembly.placed("start");
    const worlds = assembly.parts.map((part, i) => worldOf(part, at[i]));
    const gears = worlds.flatMap((world) => {
        const gear = gearOf(world.part);
        return gear ? [{ ...gear, world }] : [];
    });
    const meshes = gears.flatMap((one, i) =>
        gears.slice(i + 1).flatMap((other) => {
            const [a, b] = [one.world, other.world];
            if (one.pitch !== other.pitch || !near(a, b)) return [];
            if (Math.abs(dot(a.at.z, b.at.z)) < PARALLEL) return [];
            const away = sub(b.at.origin, a.at.origin);
            const apart = norm(sub(away, scale(a.at.z, dot(away, a.at.z))));
            const ideal = gearsApart(one.pitch, one.spaced, other.spaced);
            if (Math.abs(apart - ideal) > NEARLY_MESHED) return [];
            return [
                {
                    kind: "gears",
                    size: `${one.pitch} DP`,
                    teeth: {
                        [a.part.id]: one.teeth,
                        [b.part.id]: other.teeth
                    },
                    ...ratioOf(
                        ...([one.teeth, other.teeth].sort((x, y) => x - y) as [
                            number,
                            number
                        ])
                    ),
                    apart: length(apart, units),
                    shouldBe: length(ideal, units)
                }
            ];
        })
    );
    const runs = assembly.runs.flatMap((run) => {
        const { type, tensioner } = run.run;
        if (type !== "belt" && type !== "chain") return [];
        const size = sizeOfBand(run.band.pitch, type);
        const teeth = run.around.map(teethOf);
        const fits = pitchesIn(run);
        const told = {
            kind: type,
            run: run.id,
            size,
            teeth: Object.fromEntries(
                run.around.map(({ part }, i) => [part.id, teeth[i]])
            ),
            ...(tensioner && { tensioner }),
            [type === "belt" ? "fitsTeeth" : "fitsLinks"]: rounded(fits)
        };
        const [one, other] = teeth;
        if (teeth.length !== 2 || !one || !other || !size) return [told];
        const [from, to] = run.around.map((each) =>
            middleOfPulley(each, at[assembly.parts.indexOf(each.part)])
        );
        const away = sub(to.origin, from.origin);
        const apart = norm(sub(away, scale(from.z, dot(away, from.z))));
        const [small, big] = [one, other].sort((a, b) => a - b);
        const layout: Layout = {
            kind: type,
            size,
            belts: type === "belt" ? beltsOf(operations, size) : [],
            near: apart,
            units
        };
        return [
            {
                ...told,
                ...ratioOf(small, big),
                apart: length(apart, units),
                ...spacedAs(
                    layout,
                    { teeth: small, spaced: small },
                    { teeth: big, spaced: big }
                )
            }
        ];
    });
    return { pairs: [...meshes, ...runs], about: ABOUT };
}

interface Layout {
    kind: Kind;
    size: string;
    /** Those sold in this size. */
    belts: { teeth: number; soldBy: Record<string, string[]> }[];
    /** About how far apart they should be, in millimeters. */
    near?: number;
    units: Units;
}

/** How far apart a pair goes: one distance for gears, or one for each length of belt or chain. */
function spacedAs(
    layout: Layout,
    one: Teeth,
    other: Teeth
): { apart?: string; spacings?: object[] } {
    const { kind, size, belts, near: wanted, units } = layout;
    if (kind === "gears") {
        const pitch = Number.parseInt(size);
        return {
            apart: length(gearsApart(pitch, one.spaced, other.spaced), units)
        };
    }
    const pitch = PITCHES[size];
    const [small, big] = [one.teeth, other.teeth].sort((a, b) => a - b);
    const loop = loopOf([small, big], pitch, kind === "chain");
    const [least, most] = loop.radii;
    const closest = least + most + BETWEEN;
    const counts =
        kind === "belt"
            ? belts.map(({ teeth }) => teeth)
            : Array.from({ length: 200 }, (_, i) => 2 * i + 2);
    const fitting = counts.flatMap((count) => {
        const apart = apartFor(count * pitch, loop);
        if (apart === undefined || apart < closest) return [];
        const wrap = wrapOn(least, most, apart);
        const onSmall = Math.floor((small * wrap) / 360);
        const isEnough =
            kind === "chain" ? wrap >= LEAST_WRAP : onSmall >= LEAST_TEETH;
        return [{ count, apart, onSmall, isEnough }];
    });
    const enough = fitting.filter(({ isEnough }) => isEnough);
    const chosen =
        wanted === undefined
            ? (enough.length ? enough : fitting).slice(0, MOST_SPACINGS)
            : fitting
                  .toSorted(
                      (a, b) =>
                          Math.abs(a.apart - wanted) -
                          Math.abs(b.apart - wanted)
                  )
                  .slice(0, MOST_SPACINGS)
                  .toSorted((a, b) => a.apart - b.apart);
    return {
        spacings: chosen.map(({ count, apart, onSmall, isEnough }) => ({
            [kind === "belt" ? "beltTeeth" : "links"]: count,
            spacing: length(apart, units),
            onSmall: `${onSmall} teeth`,
            ...(!isEnough && { mightSkip: true }),
            ...(kind === "belt" && {
                soldBy: belts.find(({ teeth }) => teeth === count)?.soldBy
            })
        }))
    };
}

const PITCHES: Record<string, number> = {
    "5mm HTD": 5,
    "3mm GT2": 3,
    "#25": 6.35,
    "#35": 9.525
};

function sizeOfBand(
    pitch: number,
    type: "belt" | "chain"
): BeltSize | undefined {
    return Object.keys(SIZES[type].options).find(
        (size) => Math.abs(PITCHES[size] - pitch) < 0.01
    ) as BeltSize | undefined;
}

function gearsApart(pitch: number, one: number, other: number): number {
    return ((one + other) / (2 * pitch)) * MM_IN.in;
}

/** To where its teeth work, in millimeters. */
function radiusOf({ kind, size }: Layout, teeth: number): number {
    if (kind === "gears") {
        return (teeth / Number.parseInt(size) / 2) * MM_IN.in;
    }
    return loopOf([teeth, teeth], PITCHES[size], kind === "chain").radii[0];
}

/** How far apart two are for a loop this long to be tight around them, or nothing where it's too short. */
function apartFor(long: number, loop: Loop): number | undefined {
    const [least, most] = loop.radii;
    let [low, high] = [least + most, long / 2];
    if (high <= low || loopLength(loop, low) > long) return undefined;
    for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2;
        if (loopLength(loop, middle) > long) high = middle;
        else low = middle;
    }
    return low;
}

/** Each length sold in a size, and who sells it in what widths. */
function beltsOf(operations: Operations, size: string): Layout["belts"] {
    const own = operations.belts().filter((belt) => belt.size === size);
    return [...Map.groupBy(own, ({ teeth }) => teeth)]
        .map(([teeth, sold]) => ({ teeth, soldBy: sellers(sold) }))
        .sort((a, b) => a.teeth - b.teeth);
}

function sellers(sold: readonly SoldBelt[]): Record<string, string[]> {
    return Object.fromEntries(
        [...Map.groupBy(sold, ({ vendor }) => vendor)].map(([vendor, all]) => [
            vendor,
            [...new Set(all.map(({ width }) => width))]
        ])
    );
}

/** Every number of teeth sold in a size. */
function soldTeeth(library: PartLibrary, kind: Kind, size: string): Teeth[] {
    const { part, input, options } = SIZES[kind];
    const found = new Map<string, Teeth>();
    for (const row of rowsOf(findPart(library, part))) {
        if (row[input] !== options[size]) continue;
        const [, count, spaced] =
            /^T(\d+)(?:.*_CD(\d+))?/.exec(row.teeth) ?? [];
        if (!count) continue;
        const teeth = Number(count);
        const own = { teeth, spaced: Number(spaced ?? count) };
        found.set(`${own.teeth} ${own.spaced}`, own);
    }
    return [...found.values()];
}

/** How many teeth a gear or sprocket is sold with in place of a part's own, in the same size and bore. */
export function soldInPlaceOf(library: PartLibrary, { model }: Part): number[] {
    const kind = Object.values(SIZES).find(({ part }) => part === model.part);
    const { choices } = model;
    if (!kind || !choices) return [];
    const isSame = (row: Record<string, string>) =>
        [kind.input, "bore"].every((input) => row[input] === choices[input]);
    const sold = rowsOf(findPart(library, kind.part))
        .filter((row) => isSame(row) && row.teeth !== choices.teeth)
        .flatMap(({ teeth }) => /^T(\d+)/.exec(teeth)?.[1] ?? []);
    return [...new Set(sold.map(Number))];
}

/** The pair of 20 DP gears nearest a ratio, the most compact where many are. */
export function gearPairFor(
    library: PartLibrary,
    wanted: number
): [number, number] | undefined {
    const sold = soldTeeth(library, "gears", "20 DP").filter(
        ({ teeth }) => teeth >= LEAST_PINION
    );
    const [pair] = pairsFor(sold, wanted);
    return pair && [pair[0].teeth, pair[1].teeth];
}

/** The pairs near a ratio, the most compact first, or the nearest few where none is. */
function pairsFor(sold: readonly Teeth[], wanted: number): [Teeth, Teeth][] {
    const all = sold.flatMap((driving) =>
        sold.map((driven) => ({
            pair: [driving, driven] as [Teeth, Teeth],
            off: Math.abs(driven.teeth / driving.teeth / wanted - 1),
            size: driving.spaced + driven.spaced
        }))
    );
    const close = all.filter(({ off }) => off <= NEARLY_RATIO);
    const chosen = close.length
        ? close
        : all.toSorted((a, b) => a.off - b.off).slice(0, 3);
    return chosen
        .toSorted((a, b) => a.size - b.size || a.off - b.off)
        .map(({ pair }) => pair);
}

/** How many times the first turns for each turn of the second. */
function ratioOf(driving: number, driven: number): { ratio: number } {
    return { ratio: rounded(driven / driving) };
}

function rounded(value: number): number {
    return Number(value.toFixed(3));
}

function pairFrom(text: string): [number, number] {
    const [, driving, driven] = /^(\d+):(\d+)$/.exec(text) ?? [];
    const pair: [number, number] = [Number(driving), Number(driven)];
    if (pair.every((teeth) => teeth >= 6)) return pair;
    throw new PartsError(
        `A pair is the teeth that drive, then those that are driven, such as 12:54, not ${text}`
    );
}

function numberFrom(name: string, text?: string): number | undefined {
    if (text === undefined) return undefined;
    const value = Number(text);
    if (value > 0) return value;
    throw new PartsError(`${name} is a number, not ${text}`);
}
