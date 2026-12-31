/** Hangs a robot from a field element: works out where a pose puts it, from what holds it and where its weight is. */
import { readFileSync, writeFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { changed } from "./fix.ts";
import { volumeOf } from "./fit.ts";
import {
    cross,
    dot,
    type Frame,
    norm,
    pointFrom,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import { type Assembly, type Loader, movedIn, withoutPieces } from "./load.ts";
import { framesOf, type Held, sizeOfAmount } from "./motion.ts";
import { checkPieces } from "./pieces.ts";
import type { Finding } from "./report.ts";
import { middleOf, worldOf } from "./world.ts";

interface HangOptions {
    pose: string;
    /** What holds it, as `Robot/Arm.hook`, and what that's on, as `Hangar/Mid Rung.middle`. */
    hook?: string;
    on?: string;
    /** Another of its hooks, and where that has to get to. */
    reach?: string;
    to?: string;
    /** The two parts that move to get it there. */
    by?: string;
    /** A connector where its weight is. Worked out from its parts' masses without. */
    weight?: string;
}

/** kg/m³, for a part whose mass nobody knows: between plastic and aluminum. */
const GUESSED_DENSITY = 2000;
const NUDGE = 1e-3;
/** In millimeters. */
const CLOSE = 1e-3;
const MOST_TRIES = 60;
/** The furthest one try goes, in millimeters or radians. */
const STEP = { slide: 150, turn: 0.35 };

type Amounts = Record<string, number>;

export function hang(
    loader: Loader,
    path: string,
    { pose, hook, on, reach, to, by, weight }: HangOptions
) {
    if (!hook || !on) {
        throw new PartsError(
            "Say which of its hooks holds it with --hook, and what that's on with --on, each as Part.connector"
        );
    }
    if (pose === "start") {
        throw new PartsError("Name the pose with --pose. start can't move");
    }
    const isReaching = Boolean(reach || to || by);
    const movedBy = by?.split(",") ?? [];
    if (isReaching && (!reach || !to || movedBy.length !== 2)) {
        throw new PartsError(
            "To reach something else too, give --reach, --to, and --by with the two parts that move, such as --by Robot/Arm,Robot/Arm/Tube"
        );
    }
    const assembly = loader.load(path);
    const { file, motion } = assembly;
    const held = oneAt(assembly, hook);
    const rung = oneAt(assembly, on);
    const carriers = carriersOf(assembly, held, rung);
    const weigh = weight
        ? { at: oneAt(assembly, weight) }
        : massesOf(assembly, carriers);
    const solved = [...carriers, ...movedBy];
    for (const id of movedBy) {
        const mover = motion.movers.findIndex((each) => each.id === id);
        if (mover < 0 || motion.movers[mover].follows) {
            throw new PartsError(`${id} isn't a part that poses move`);
        }
    }
    const reaching =
        reach && to
            ? { from: oneAt(assembly, reach), to: oneAt(assembly, to) }
            : undefined;

    const offBy = (amounts: Amounts) => {
        const position = assembly.moveTo(amounts);
        if (!position) return undefined;
        const at = (place: Held) => framesOf(place, position)[0];
        const bar = at(rung);
        const [across, up] = acrossOf(bar);
        const middle =
            "at" in weigh
                ? at(weigh.at).origin
                : weigh.middleIn(assembly.framesAt(position));
        const away = sub(at(held).origin, bar.origin);
        const gaps = [
            dot(away, across),
            dot(away, up),
            dot(sub(middle, bar.origin), across)
        ];
        if (reaching) {
            const left = sub(at(reaching.from).origin, at(reaching.to).origin);
            gaps.push(dot(left, across), dot(left, up));
        }
        return { gaps, isBelow: middle[2] < bar.origin[2] };
    };

    const now = movedIn(file, pose);
    const amounts = solve(assembly, solved, now, offBy);
    const problems = outOfRange(assembly, amounts, carriers);
    const isSaved = !problems.length;
    const amountsOf = (ids: readonly string[]) =>
        Object.fromEntries(ids.map((id) => [id, rounded(amounts[id])]));
    const answer = {
        saved: isSaved,
        pose,
        moved: amountsOf(solved),
        ...("at" in weigh
            ? {}
            : { massGuessed: weigh.guessed, massGrams: weigh.massGrams })
    };
    if (!isSaved) return { ...answer, problems };
    const kept = file.poses?.[pose] ?? {};
    const text = readFileSync(path, "utf8");
    const edit = {
        at: ["poses", pose],
        to: { ...kept, ...amountsOf(solved) }
    };
    writeFileSync(path, changed(text, [edit]));
    try {
        return { ...answer, hits: hitsIn(loader.load(path), pose) };
    } catch (error) {
        writeFileSync(path, text);
        throw error;
    }
}

function oneAt(assembly: Assembly, reference: string): Held {
    const places = assembly.connectorAt(reference);
    if (places.length === 1) return places[0];
    throw new PartsError(
        `${reference} is in ${places.length} places. Name one, such as ${reference.replace(".", "#1.")}`
    );
}

/** The two slides and the turn, in this file, that take the robot anywhere across the rung. */
function carriersOf(assembly: Assembly, hook: Held, rung: Held): string[] {
    const { movers, joints } = assembly.motion;
    const [across, up] = acrossOf(rung.at);
    const along = cross(across, up);
    const found: string[] = [];
    let ways: Vec3[] = [];
    for (let at = hook.joint; at !== undefined; at = joints[at].parent) {
        const { mover, axis } = joints[at];
        const { id, type } = movers[mover];
        if (id.includes("/")) continue;
        found.push(id);
        if (type === "slide") ways = [...ways, axis];
        else if (Math.abs(dot(axis, along)) < 0.999) found.pop();
    }
    const isAnywhere =
        found.length === 3 &&
        ways.length === 2 &&
        Math.abs(dot(cross(ways[0], ways[1]), along)) > 0.1;
    if (isAnywhere) return found;
    throw new PartsError(
        "The robot has to be on parts that slide it across and up, and turn around the rung's axis, each with moves in this file"
    );
}

/** Level across a rung, and up, from its connector, whose Z is along it. */
function acrossOf({ z }: Frame): [Vec3, Vec3] {
    const level = cross(z, [0, 0, 1]);
    if (norm(level) < 1e-6) {
        throw new PartsError(
            "What the robot hangs on has to be level, with its connector's zAxis along it"
        );
    }
    const across = unit(level);
    return [across, unit(cross(across, z))];
}

function massesOf(whole: Assembly, carriers: readonly string[]) {
    const robot = carriers.map((id) => `${id}/`);
    const guessed: string[] = [];
    const weights = whole.parts.flatMap(({ id, entry, model }, i) => {
        const isGamePiece =
            "gamePiece" in entry.entry && entry.entry.gamePiece === true;
        if (isGamePiece || !robot.some((folder) => id.startsWith(folder))) {
            return [];
        }
        const isKnown = model.massGrams !== undefined;
        if (!isKnown) guessed.push(id);
        const grams =
            model.massGrams ??
            Math.abs(volumeOf(model.geometry)) * GUESSED_DENSITY * 1e-6;
        return [{ i, grams, middle: middleOf(model.geometry.mesh) }];
    });
    const massGrams = weights.reduce((sum, { grams }) => sum + grams, 0);
    if (!massGrams) {
        throw new PartsError(
            "Nothing on the robot has a mass. Say where its weight is with --weight"
        );
    }
    return {
        massGrams: Math.round(massGrams),
        /** How many parts' masses are only from their size. */
        guessed: guessed.length,
        middleIn: (frames: readonly Frame[]): Vec3 => {
            const sum: Vec3 = [0, 0, 0];
            for (const { i, grams, middle } of weights) {
                pointFrom(frames[i], middle).forEach(
                    (value, k) => (sum[k] += (value * grams) / massGrams)
                );
            }
            return sum;
        }
    };
}

function solve(
    { motion }: Assembly,
    ids: readonly string[],
    from: Amounts,
    offBy: (
        amounts: Amounts
    ) => { gaps: number[]; isBelow: boolean } | undefined
): Amounts {
    const movers = ids.map(
        (id) => motion.movers.find((each) => each.id === id)!
    );
    const turn = movers.find(({ type }) => type === "turn")!;
    // Hung the other way up balances too, so it starts from both ways
    for (const start of [0, 180]) {
        let amounts = {
            ...from,
            [turn.id]: (from[turn.id] ?? 0) + start
        };
        for (let tries = 0; tries < MOST_TRIES; tries++) {
            const now = offBy(amounts);
            if (!now) break;
            if (Math.max(...now.gaps.map(Math.abs)) < CLOSE) {
                if (!now.isBelow) break;
                return amounts;
            }
            const columns = movers.map((mover) => {
                const by = NUDGE / sizeOfAmount(mover);
                const next = offBy({
                    ...amounts,
                    [mover.id]: (amounts[mover.id] ?? 0) + by
                });
                return next?.gaps.map((gap, i) => (gap - now.gaps[i]) / NUDGE);
            });
            if (columns.some((column) => !column)) break;
            const steps = solveLinear(columns as number[][], now.gaps);
            if (!steps) break;
            const most = Math.max(
                1,
                ...movers.map(({ type }, i) => Math.abs(steps[i]) / STEP[type])
            );
            amounts = { ...amounts };
            movers.forEach((mover, i) => {
                amounts[mover.id] =
                    (amounts[mover.id] ?? 0) -
                    steps[i] / most / sizeOfAmount(mover);
            });
        }
    }
    throw new PartsError(
        "There's no way for it to hang there. Look at which hook it's by, and how far its arms are out in this pose"
    );
}

/** What of each column adds up to `total`, by elimination, or undefined where they don't settle it. */
function solveLinear(
    columns: readonly number[][],
    total: readonly number[]
): number[] | undefined {
    const n = total.length;
    const rows = total.map((value, i) => [
        ...columns.map((column) => column[i]),
        value
    ]);
    for (let k = 0; k < n; k++) {
        const pivot = rows
            .slice(k)
            .reduce((a, b) => (Math.abs(b[k]) > Math.abs(a[k]) ? b : a));
        if (Math.abs(pivot[k]) < 1e-9) return undefined;
        rows.splice(rows.indexOf(pivot), 1);
        rows.splice(k, 0, pivot);
        for (const row of rows) {
            if (row === pivot) continue;
            const by = row[k] / pivot[k];
            for (let j = k; j <= n; j++) row[j] -= by * pivot[j];
        }
    }
    return rows.map((row, i) => row[n] / row[i]);
}

function outOfRange(
    { motion }: Assembly,
    amounts: Amounts,
    carriers: readonly string[]
): string[] {
    return motion.movers.flatMap(({ id, type, units, range }) => {
        const amount = rounded(amounts[id] ?? 0);
        // A carrier has only the range its poses have taken it
        if (!range || carriers.includes(id)) return [];
        if (amount >= range[0] && amount <= range[1]) return [];
        const unit = type === "slide" ? ` ${units}` : "°";
        return [
            `${id} would be at ${amount}${unit}, and only goes from ${range[0]} to ${range[1]}`
        ];
    });
}

function hitsIn(whole: Assembly, pose: string): string[] {
    const only = { ...whole, poses: [pose] };
    const assembly = withoutPieces(only);
    const frames = assembly.placed("start");
    const start = assembly.parts.map((part, i) => worldOf(part, frames[i]));
    const findings: Finding[] = [];
    checkPieces(only, assembly, start, findings);
    return findings.map(({ message }) => message);
}

function rounded(amount: number): number {
    return Math.round(amount * 1000) / 1000;
}
