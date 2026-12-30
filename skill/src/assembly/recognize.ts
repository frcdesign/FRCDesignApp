/** Finds which of the library's parts a shape from another CAD program is, by its name and then its shape. */
import type { PartLibrary, PartRecord } from "../library.ts";
import { Fitter } from "./fit.ts";
import { type Frame, norm, sub, type Vec3, within, WORLD } from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Loader } from "./load.ts";
import { madeToSize } from "./made-to-size.ts";
import { Matcher, type Named } from "./matching.ts";

export interface Recognized {
    entry: { part: string; choices: Record<string, string> };
    record: PartRecord;
    /** From the shape's axes to those the part is placed by. */
    by: Frame;
    /** Whether the shape was only its outline, so that it fits roughly. */
    isOutline: boolean;
}

export class Recognizer {
    readonly matcher: Matcher;

    constructor(
        private readonly loader: Loader,
        private readonly library: PartLibrary
    ) {
        this.matcher = new Matcher(library);
    }

    /** What a single part is. */
    part(
        name: string,
        color: string | undefined,
        shape: () => Geometry
    ): Recognized | undefined {
        const own = { name, color };
        const { named, isWhole } = this.matcher.described(name);
        return (
            libraryPart(this.loader, this.matcher.named(name), own, shape) ??
            this.device(name, shape) ??
            libraryPart(this.loader, isWhole ? named : [], own, shape) ??
            libraryPart(
                this.loader,
                madeToSize(this.library, own, shape()),
                own,
                shape
            )
        );
    }

    /** What a motor, controller or other device is, which may be an assembly or only an outline. */
    device(
        name: string,
        shape: () => Geometry | undefined
    ): Recognized | undefined {
        return this.fitted(this.matcher.devicesCalled(name), name, shape);
    }

    /** Whichever of these is about the shape's outline. */
    fitted(
        named: readonly Named[],
        name: string,
        shape: () => Geometry | undefined
    ): Recognized | undefined {
        return libraryPart(this.loader, named, { name }, shape, true);
    }
}

/** Whichever of the library's parts is the shape in the file, turned to be where it is. */
function libraryPart(
    loader: Loader,
    named: readonly Named[],
    { name, color }: { name: string; color?: string },
    shape: () => Geometry | undefined,
    isLoose = false
): Recognized | undefined {
    if (!named.length) return undefined;
    const target = shape();
    if (!target) return undefined;
    const fitter = new Fitter(target, isLoose);
    let best: { own: Recognized; score: number } | undefined;
    for (const { part, record } of named) {
        const entry = { part, choices: record.values };
        const model = loader.modelOf(entry);
        const fit = model && fitter.fit(model.geometry);
        if (!fit) continue;
        const score =
            (isLoose ? fit.off : fit.volume) +
            durometerOff(name, color, record) +
            // A detailed model over an outline of the same thing
            (isLoose && !record.partNumber ? 1 : 0);
        if (best && best.score <= score) continue;
        const [by] = model.connectors.get("main") ?? [WORLD];
        best = {
            own: { entry, record, by: within(fit.at, by), isOutline: isLoose },
            score
        };
    }
    return best?.own;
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
