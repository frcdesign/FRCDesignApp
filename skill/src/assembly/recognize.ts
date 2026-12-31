/** Finds which of the library's parts a shape from another CAD program is, by its name and then its shape. */
import type { PartLibrary, PartRecord } from "../library.ts";
import type { Bought } from "./file.ts";
import { Fitter, type Loose, OUTLINE, VERSION } from "./fit.ts";
import {
    type Frame,
    inverse,
    norm,
    pointFrom,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Loader } from "./load.ts";
import { boughtBelt, madeToSize } from "./made-to-size.ts";
import { Matcher, type Named } from "./matching.ts";
import { boughtBy, isModified, Numbering } from "./part-names.ts";

export interface Recognized {
    entry: { part: string; choices: Record<string, string> };
    record: PartRecord;
    /** From the shape's axes to those the part is placed by. */
    by: Frame;
    /** Whether it fits only roughly: the shape was an outline, or another version of it. */
    isOutline: boolean;
}

/** How a part has to fit what its name says it is. */
interface Closeness {
    /** Whose limits its size and surface have, where only roughly. */
    loose?: Loose;
    /** How different their volumes can be, of the whole. */
    volume?: number;
    /** How far apart their surfaces can be, on average. */
    off?: number;
}

/** For a name that says only some of what it is, so that the shape has to say the rest. */
const CLOSE: Closeness = { off: 0.15, volume: 0.12 };
/** For one that says all of it, where the vendor changed it since, or a team lightened it. */
const ROUGH: Closeness = { loose: OUTLINE, volume: 0.55 };
/** More that a whole name says than this, and it doesn't say which. */
const MOST_ROUGH = 6;

export class Recognizer {
    readonly matcher: Matcher;
    private readonly numbering: Numbering;

    /** For a robot whose parts have these names. */
    constructor(
        private readonly loader: Loader,
        private readonly library: PartLibrary,
        names: Iterable<string> = []
    ) {
        this.matcher = new Matcher(library);
        this.numbering = new Numbering(names);
    }

    /** Whether the team numbered it, and so makes it. */
    isOwn(name: string): boolean {
        return this.numbering.isOwn(name);
    }

    /** What a single part is: what its name says, once its shape agrees. */
    part(
        name: string,
        color: string | undefined,
        shape: () => Geometry
    ): Recognized | undefined {
        const own = { name, color };
        const fit = (named: readonly Named[], how?: Closeness) =>
            libraryPart(this.loader, named, own, shape, how);
        return (
            (this.isOwn(name) ? undefined : this.byName(name, fit, shape)) ??
            fit(madeToSize(this.library, own, shape()))
        );
    }

    private byName(
        name: string,
        fit: (
            named: readonly Named[],
            how?: Closeness
        ) => Recognized | undefined,
        shape: () => Geometry
    ): Recognized | undefined {
        const numbered = this.matcher.named(name);
        const { named, isWhole, close } = this.matcher.described(name);
        const isRough = !isModified(name);
        const sure = isWhole ? named.filter(({ doubt }) => !doubt) : [];
        const isOne =
            new Set(sure.map(({ record }) => record.name)).size <= MOST_ROUGH;
        return (
            fit(numbered) ??
            this.device(name, shape) ??
            (isWhole ? fit(named) : undefined) ??
            fit([...close, ...this.matcher.numberedPiece(name)], CLOSE) ??
            (isRough ? fit(numbered, ROUGH) : undefined) ??
            (isRough && isOne ? fit(sure, ROUGH) : undefined)
        );
    }

    /** What a motor, controller or other device is, which may be an assembly, only an outline or an older version. */
    device(
        name: string,
        shape: () => Geometry | undefined
    ): Recognized | undefined {
        const named = this.matcher.devicesCalled(name);
        const isOne = new Set(named.map(({ part }) => part)).size === 1;
        return (
            this.fitted(named, name, shape) ??
            (isOne
                ? libraryPart(this.loader, named, { name }, shape, {
                      loose: VERSION
                  })
                : undefined)
        );
    }

    /** Whichever of these is about the shape's outline. */
    fitted(
        named: readonly Named[],
        name: string,
        shape: () => Geometry | undefined
    ): Recognized | undefined {
        return libraryPart(this.loader, named, { name }, shape, {
            loose: OUTLINE
        });
    }

    /** What to buy for a part the library doesn't have, or that was cut from one it does. */
    bought(name: string, shape: () => Geometry): Bought | undefined {
        if (this.isOwn(name)) return undefined;
        const [known] = this.matcher.named(name);
        if (known) {
            const { record } = known;
            return {
                name: record.name,
                vendor: record.vendor ?? "Any",
                ...(record.partNumber && { partNumber: record.partNumber })
            };
        }
        return boughtBelt(name, shape()) ?? boughtBy(name);
    }
}

/** Whichever of the library's parts is the shape in the file, turned to be where it is. */
function libraryPart(
    loader: Loader,
    named: readonly Named[],
    { name, color }: { name: string; color?: string },
    shape: () => Geometry | undefined,
    { loose, volume = Infinity, off = Infinity }: Closeness = {}
): Recognized | undefined {
    if (!named.length) return undefined;
    const target = shape();
    if (!target) return undefined;
    const fitter = new Fitter(target, loose);
    let best: { own: Recognized; score: number } | undefined;
    for (const { part, record, isDevice, doubt = 0 } of named) {
        const entry = { part, choices: record.values };
        const model = loader.modelOf(entry);
        const fit = model && fitter.fit(model.geometry);
        if (!fit || fit.volume > volume || fit.off > off) continue;
        const [main] = model.connectors.get("main") ?? [WORLD];
        const by = within(fit.at, main);
        if (
            BORED.test(part) &&
            !isBoredAlike(target, by, model.geometry, main)
        ) {
            continue;
        }
        const score =
            (loose ? fit.off : fit.volume) +
            durometerOff(name, color, record) +
            // A detailed model over an outline of the same thing
            (isDevice && loose && !record.partNumber ? 1 : 0) +
            doubt;
        if (best && best.score <= score) continue;
        best = {
            own: {
                entry,
                record,
                by,
                isOutline: loose !== undefined
            },
            score
        };
    }
    return best?.own;
}

/** Those whose bore says what they go on, and is sold in many. */
const BORED = /^(pulleys|gears|sprockets)\//;
/** How different their bores can be across half, in millimeters. A spline is often drawn as a plain round. */
const SAME_BORE = 1;

function isBoredAlike(
    target: Geometry,
    by: Frame,
    model: Geometry,
    main: Frame
): boolean {
    const [there, own] = [boreIn(target, by), boreIn(model, main)];
    return !there || !own || Math.abs(there - own) < SAME_BORE;
}

/** How far the nearest of its surface is from an axis. 0 where it's on it. */
function boreIn({ mesh: { triangles } }: Geometry, at: Frame): number {
    const back = inverse(at);
    let least = Infinity;
    for (let i = 0; i < triangles.length; i += 9) {
        const corners = [0, 3, 6].map((k) => {
            const [x, y, z] = triangles.subarray(i + k, i + k + 3);
            return pointFrom(back, [x, y, z]);
        });
        corners.forEach(([ax, ay], k) => {
            const [bx, by] = corners[(k + 1) % 3];
            const [dx, dy] = [bx - ax, by - ay];
            const along = -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1);
            const share = Math.max(0, Math.min(1, along));
            least = Math.min(
                least,
                Math.hypot(ax + share * dx, ay + share * dy)
            );
        });
    }
    return least;
}

/** AndyMark's durometers, by how their part numbers end. */
const DUROMETERS: Record<string, Vec3> = {
    green: [40, 160, 70],
    orange: [240, 130, 40],
    blue: [30, 90, 190],
    black: [30, 30, 30],
    gray: [140, 140, 140]
};

/** How unlikely a record's durometer is a part's, going by its name and then by its color. */
function durometerOff(
    name: string,
    color: string | undefined,
    { partNumber, name: recordName }: PartRecord
): number {
    const wanted = DUROMETERS[partNumber?.split("_").at(-1) ?? ""];
    if (!wanted) return 0;
    const [said] = /\b\d\dA\b/i.exec(name) ?? [];
    if (said) return recordName.includes(said.toUpperCase()) ? 0 : 1;
    if (!color) return 0;
    const own = [1, 3, 5].map((at) =>
        parseInt(color.slice(at, at + 2), 16)
    ) as Vec3;
    return norm(sub(own, wanted)) / 1000;
}
