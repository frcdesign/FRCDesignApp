import {
    type Combination,
    type ConfiguredStudio,
    type ConfiguredStudioFields,
    reviveStudio
} from "../../fs/src/cli/configured-studios.ts";
import type { Dialog } from "../../fs/src/cli/dialog.ts";
import type { RenderSource } from "../../fs/src/cli/render-part.ts";

/** What a person can fix, printed without a stack. */
export class PartsError extends Error {}

/** One configuration of a part, as its part set's definition lists it. */
export interface PartRecord {
    values: Record<string, string>;
    /** The inputs its configuration hides, each at the one option it's made in. */
    locked?: Record<string, string>;
    name: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    /** The vendor's, in kilograms, where the model is simplified. */
    mass?: number;
    /** Whether most teams use it. */
    common?: boolean;
    topMateConnector?: string;
}

/** What a device does in a robot's electronics, and where its wires go. */
export interface Electrical {
    role?: string;
    /** By the mate connector each is at. */
    terminals?: { id: string; name: string }[];
    /** What its wires need clear, in millimeters in its own axes. */
    wireRoom?: { name: string; from: Point3; to: Point3 }[];
    /** What a sensor looks along, from its connector `beam`, in millimeters in its own axes. */
    beam?: {
        from: Point3;
        along: Point3;
        rangeMm: number;
        /** Its whole angle. */
        spreadDegrees?: number;
        /** What has to be across from it. Without, it sees whatever is in front of it. */
        facing?: "emitter" | "receiver" | "reflector";
    };
}

type Point3 = [number, number, number];

export interface LibraryPart {
    /** Its part set's title. */
    set: string;
    program: "FRC" | "FTC";
    /** The Feature Studio exporting its feature, from the repo root. */
    featureModule: string;
    studio: ConfiguredStudioFields;
    /** Whether it's a plain solid block, whose own mass means nothing. */
    isBlock?: boolean;
    electrical?: Electrical;
    /** What it's listed as; none, for a part listed only by its options. */
    records: PartRecord[];
}

/**
 * The features an assembly's parts can be made by, and their Feature Studios. Any that's placed at a point can be added
 * here: its dialog and what it makes come from its FeatureScript.
 */
export const FEATURES = {
    robotFrame: "released/frame/robotFrame.fs",
    robotGear: "released/gear/robotGear.fs",
    robotNutStrip: "released/nutStrip/robotNutStrip.fs",
    robotPrintAdapter: "released/printAdapter/robotPrintAdapter.fs",
    robotPulley: "released/belt/robotPulley.fs",
    robotShaft: "released/shaft/robotShaft.fs",
    robotSpacer: "released/spacer/robotSpacer.fs",
    robotSplineProfile: "released/splineProfile/robotSplineProfile.fs",
    robotSprocket: "chain/robotSprocket.fs"
} as const;

export type FeatureName = keyof typeof FEATURES;

/** Every part, and the FeatureScript they build from. */
export interface PartLibrary extends Pick<
    RenderSource,
    "codeDir" | "stdDir" | "files"
> {
    /** The commit it was built from. */
    version: string;
    /** By id, `<set>/<studio>`. */
    parts: Record<string, LibraryPart>;
    /** Those of the features an assembly's parts can be made by. */
    dialogs: Record<FeatureName, Dialog>;
    checks: CheckScripts;
}

/** The assembly checks that are scripts, as teams' own are, so that a team can copy and change one. */
export interface CheckScripts {
    /** Run ahead of each. */
    setup: string;
    /** By check. */
    ours: Record<string, string>;
    /** What to use in place of each check, or field a script can read, such as `part.sizeMm`, that's going or gone. */
    retired: Record<string, string>;
}

/** Each input's option, those a configuration hides included. */
export type Row = Readonly<Record<string, string>>;

export interface Part {
    id: string;
    entry: LibraryPart;
    studio: ConfiguredStudio;
}

export function findPart(library: PartLibrary, id: string): Part {
    const entry = library.parts[id];
    if (entry === undefined) {
        throw new PartsError(
            `No part ${JSON.stringify(id)}. There are: ${Object.keys(library.parts).join(", ")}`
        );
    }
    return { id, entry, studio: reviveStudio(entry.studio) };
}

/** The record of a configuration: of those it matches, the one naming most of its choices. */
export function recordOf(
    records: readonly PartRecord[],
    combination: Combination
): PartRecord | undefined {
    let best: PartRecord | undefined;
    for (const record of records) {
        const values = Object.entries(record.values);
        if (values.some(([id, value]) => combination[id] !== value)) continue;
        if (!best || values.length > Object.keys(best.values).length) {
            best = record;
        }
    }
    return best;
}

const rows = new WeakMap<LibraryPart, readonly Row[]>();

/** Everything the part is made in, less what's typed in. */
export function rowsOf(part: Part): readonly Row[] {
    const known = rows.get(part.entry) ?? madeRows(part);
    rows.set(part.entry, known);
    return known;
}

function madeRows({ entry, studio }: Part): Row[] {
    const made = new Map(
        entry.records.map((record) => [keyOf(record.values), record.locked])
    );
    return studio.combinations().map((combination) => ({
        ...made.get(keyOf(combination)),
        ...combination
    }));
}

function keyOf(values: Row): string {
    return JSON.stringify(
        Object.entries(values).sort(([a], [b]) => (a < b ? -1 : 1))
    );
}

/** `INPUT=OPTION` arguments, by input. */
export function parseChoices(values: readonly string[]): Row {
    return Object.fromEntries(
        values.map((value) => {
            const at = value.indexOf("=");
            if (at <= 0) {
                throw new PartsError(
                    `Choices are INPUT=OPTION, like size=NO_10_32, not ${JSON.stringify(value)}`
                );
            }
            return [value.slice(0, at), value.slice(at + 1)];
        })
    );
}

/** Refuses a choice naming an input the part lacks, or an option its input does. */
export function checkChoices({ id, studio }: Part, choices: Row): void {
    const inputs = studio.configuredInputs();
    for (const [inputId, value] of Object.entries(choices)) {
        const input = inputs.find((each) => each.id === inputId);
        if (input === undefined) {
            throw new PartsError(
                `${id} has no input ${inputId}. It has: ${inputs.map((each) => each.id).join(", ")}`
            );
        }
        if (input.takes(value)) continue;
        const takes = input.typed
            ? input.takesWhat()
            : input.kind === "boolean"
              ? "true or false"
              : `one of ${input.options.map((option) => option.id).join(", ")}`;
        throw new PartsError(`${inputId}=${value} isn't ${takes}`);
    }
}
