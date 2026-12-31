/** How hard an assembly's springs pull and push as it moves. */
import type { AssemblyFile, Run, SpringEntry } from "./file.ts";
import { norm, sub } from "./frames.ts";
import type { Assembly, SubAssembly } from "./load.ts";
import {
    type Held,
    heldAt,
    type Place,
    type Position,
    stripAlong
} from "./motion.ts";
import { eachFile } from "./names.ts";
import { layRope } from "./rope-path.ts";
import { PartsError } from "../library.ts";
import type { RunPart } from "./runs.ts";
import { MM_IN } from "./shapes.ts";

/** In newtons and millimeters. */
export interface Spring {
    id: string;
    /** What its ends are on, as the file names them. */
    on: string[];
    /** Whether it pushes its ends apart, rather than pulling them together. */
    pushes: boolean;
    /** The same wherever it is. */
    force?: number;
    /** How much more for each millimeter past its rest length. */
    rate?: number;
    rest?: number;
    lengthAt: (position: Position) => number;
}

const LB = 4.44822;
/** A turn or a slide this small changes no length, in millimeters. */
const STILL = 1e-6;

type Numbers = Pick<
    SpringEntry,
    "forceLb" | "forceN" | "lbPerIn" | "nPerMm" | "restLength"
>;

function numbersOf(
    { forceLb, forceN, lbPerIn, nPerMm, restLength }: Numbers,
    mm: number
): Pick<Spring, "force" | "rate" | "rest"> {
    return {
        force: forceN ?? (forceLb && forceLb * LB),
        rate: nPerMm ?? (lbPerIn && (lbPerIn * LB) / MM_IN.in),
        rest: restLength && restLength * mm
    };
}

/** The pounds in a library spring's name: `Constant Force Spring 50" Travel 16.5 lbs`. */
function namedForce(name: string): number | undefined {
    const [, pounds] = /([\d.]+) lbs/.exec(name) ?? [];
    return pounds ? Number(pounds) * LB : undefined;
}

/** Each file's springs that are only a force, by what their ends are held by. */
export function namedSprings(
    assembly: { file: AssemblyFile; assemblies: SubAssembly[] },
    heldBy: (from: string, folder: string, reference: string) => Held[]
): Spring[] {
    return eachFile(assembly).flatMap(({ file, folder }) =>
        Object.entries(file.springs ?? {}).map(([name, spring]): Spring => {
            const id = folder + name;
            const ends = spring.between.map((reference) => {
                const held = heldBy(id, folder, reference);
                if (held.length === 1) return held[0];
                throw new PartsError(
                    `${id} is on ${reference}, which is ${held.length} places. Name one, such as ${reference}#1`
                );
            });
            return {
                id,
                on: spring.between.map((each) => folder + each),
                pushes: spring.pushes ?? false,
                ...numbersOf(spring, MM_IN[file.units]),
                lengthAt: (position) => {
                    const [from, to] = ends.map((end) => heldAt(end, position));
                    return norm(sub(to.origin, from.origin));
                }
            };
        })
    );
}

/** The runs that are springs: a constant force one's strip, or an elastic. */
export function springRuns(
    runs: readonly RunPart[],
    placeOf: (run: RunPart) => Place
): Spring[] {
    return runs.flatMap((run): Spring[] => {
        const { id, entry, around } = run;
        const { type }: Run = run.run;
        if (type !== "spring" && type !== "elastic") return [];
        const numbers = numbersOf(run.run, MM_IN[entry.units]);
        const place = placeOf(run);
        return [
            {
                id,
                on: around.map(({ part }) => part.id),
                pushes: false,
                ...numbers,
                force:
                    numbers.force ??
                    (type === "spring" && around[0].part.model.part
                        ? namedForce(around[0].part.model.name)
                        : undefined),
                lengthAt: (position) => {
                    if ("strip" in place) {
                        const [coil, end] = place.strip.map((each) =>
                            heldAt(each, position)
                        );
                        return stripAlong(coil, end, place.path.radius).length;
                    }
                    if (!("rope" in place)) return 0;
                    const frames = place.rope.map((each) =>
                        heldAt(each, position)
                    );
                    return layRope(frames, place.path.wheels).length;
                }
            }
        ];
    });
}

export function isForceKnown({ force, rate }: Spring): boolean {
    return force !== undefined || rate !== undefined;
}

/** How hard it pulls or pushes at a length, in newtons. */
export function forceOf(
    { force, rate = 0, rest = 0, pushes }: Spring,
    length: number
): number {
    const past = pushes ? rest - length : length - rest;
    return force ?? rate * Math.max(0, past);
}

/** What it takes to get it to where it is, in joules, from any one place. */
export function energyOf(spring: Spring, position: Position): number {
    const { force, rate = 0, rest = 0, pushes } = spring;
    const length = spring.lengthAt(position);
    if (force !== undefined) {
        return ((pushes ? -1 : 1) * force * length) / 1000;
    }
    const past = Math.max(0, pushes ? rest - length : length - rest);
    return (rate * past ** 2) / 2000;
}

/** The springs that get longer or shorter from one place to another. */
export function springsMoved(
    { springs }: Pick<Assembly, "springs">,
    from: Position,
    to: Position
): Spring[] {
    return springs.filter(
        ({ lengthAt }) => Math.abs(lengthAt(from) - lengthAt(to)) > STILL
    );
}
