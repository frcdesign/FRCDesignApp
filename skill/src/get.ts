import { createHash } from "node:crypto";
import { featureStatus } from "../../fs/src/eval/build-part.ts";
import type { GeometryModel } from "../../fs/src/eval/geometry.ts";
import type { Evaluator } from "../../fs/src/eval/index.ts";
import type { Vec3 } from "../../fs/src/eval/vectors.ts";
import {
    markedHoles,
    meshPart,
    metadata,
    type PartMesh
} from "../../fs/src/cli/part-mesh.ts";
import { stepFile } from "../../fs/src/cli/part-step.ts";
import { png, render, VIEWS } from "../../fs/src/cli/raster.ts";
import {
    buildStudio,
    configuration,
    sourceEvaluator
} from "../../fs/src/cli/render-part.ts";
import {
    type Electrical,
    type Part,
    type PartLibrary,
    PartsError,
    recordOf,
    type Row,
    rowsOf
} from "./library.ts";
import { options } from "./options.ts";

const PICTURE_SIZE = 640;

interface Connector {
    id: string;
    /** `main` is where the part goes; another part sits on `top`, and this sits on another by `bottom`. */
    roles: ("main" | "top" | "bottom")[];
    originMm: Vec3;
    xAxis: Vec3;
    zAxis: Vec3;
}

export interface PartInfo {
    part: string;
    name: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    /** Absent when unknown. */
    massGrams?: number;
    /** `model` is the shape's volume at its material's density. */
    massFrom?: "vendor" | "model";
    choices: Record<string, string>;
    /** The inputs nobody chose, left at their defaults. */
    defaulted: string[];
    sizeMm: Vec3;
    boundsMm: { min: Vec3; max: Vec3 };
    centerOfMassMm?: Vec3;
    connectors: Connector[];
    /** Where its marked holes open, by the names an assembly mounts screws in them by. */
    holes?: Record<string, Vec3[]>;
    threads?: unknown;
    /** An electronic device's: its terminals, named for the connectors they're at, and its wires' room. */
    electrical?: Electrical;
    /** What its feature says of these choices. */
    message?: string;
}

export interface BuiltPart {
    info: PartInfo;
    /** Names its files, one for each configuration. */
    stem: string;
    step: string;
    png: Uint8Array;
}

/** What `metadata` holds, in meters and kilograms. */
interface Metadata {
    parts: {
        name?: string;
        vendor?: string;
        partNumber?: string;
        material?: string;
        density?: number;
        volume: number;
        mass?: number;
        centerOfMass?: Vec3;
        threads?: unknown;
    }[];
    bounds: { min: Vec3; max: Vec3; size: Vec3 };
    mateConnectors: { id: string; origin: Vec3; xAxis: Vec3; zAxis: Vec3 }[];
}

/** Rounded to `places`, with no negative zero. */
function rounded(value: number, places: number): number {
    return Number(value.toFixed(places)) + 0;
}

function vector(values: Vec3, scale: number, places: number): Vec3 {
    return values.map((value) => rounded(value * scale, places)) as Vec3;
}

const millimeters = (values: Vec3) => vector(values, 1000, 4);
const direction = (values: Vec3) => vector(values, 1, 6);

/** The configuration `choices` name, the rest at their defaults, and which those are. */
export function chosen(
    part: Part,
    choices: Row
): { combination: Row; defaulted: string[] } {
    const { settled } = options(part, choices);
    const combination = configuration(part.studio, { ...settled, ...choices });
    const row: Row = {
        ...rowsOf(part).find((each) =>
            Object.entries(each).every(
                ([id, option]) => (combination[id] ?? option) === option
            )
        ),
        ...combination
    };
    for (const [id, value] of Object.entries(choices)) {
        const input = part.studio.inputs.find((each) => each.id === id)!;
        if (row[id] !== input.spelled(value)) {
            throw new PartsError(
                `${id}=${value} has no effect with the other choices' defaults: ${JSON.stringify(combination)}`
            );
        }
    }
    return {
        combination,
        defaulted: Object.keys(combination).filter(
            (id) => !(id in choices) && !(id in settled)
        )
    };
}

export interface Built {
    info: PartInfo;
    model: GeometryModel;
    combination: Row;
}

/** Builds a part, and says what it is. The model is the caller's to dispose of. brepkit has to be loaded first. */
export function buildPart(
    evaluator: Evaluator,
    part: Part,
    choices: Row
): Built {
    const { studio, entry, id } = part;
    const { combination, defaulted } = chosen(part, choices);
    const record = recordOf(entry.records, combination);
    const model = buildStudio(
        evaluator,
        `/${entry.featureModule}`,
        studio,
        combination
    );
    try {
        const { parts, bounds, mateConnectors } = metadata(
            model
        ) as unknown as Metadata;
        if (parts.length !== 1) {
            throw new PartsError(`${id} made ${parts.length} parts, not 1`);
        }
        const [made] = parts;
        const own = (made.density ?? 0) * made.volume;
        const isVendors =
            record?.mass !== undefined ||
            (made.mass !== undefined && Math.abs(made.mass - own) > 1e-9);
        const mass =
            entry.isBlock && !isVendors
                ? undefined
                : (record?.mass ?? made.mass);
        const partNumber = made.partNumber ?? record?.partNumber;
        const name = made.name ?? record?.name ?? studio.tabName;
        const roles = {
            main: studio.mateConnector,
            top: record?.topMateConnector ?? studio.topMateConnector,
            bottom: studio.bottomMateConnector
        };
        const info: PartInfo = {
            part: id,
            name,
            vendor: made.vendor ?? record?.vendor,
            partNumber,
            url: record?.url,
            material: made.material ?? record?.material,
            ...(mass !== undefined && {
                massGrams: rounded(mass * 1000, 3),
                massFrom: isVendors ? "vendor" : "model"
            }),
            choices: combination,
            defaulted,
            sizeMm: millimeters(bounds.size),
            boundsMm: {
                min: millimeters(bounds.min),
                max: millimeters(bounds.max)
            },
            centerOfMassMm: made.centerOfMass && millimeters(made.centerOfMass),
            connectors: mateConnectors.map((connector) => ({
                id: connector.id,
                roles: (["main", "top", "bottom"] as const).filter(
                    (role) => roles[role] === connector.id
                ),
                originMm: millimeters(connector.origin),
                xAxis: direction(connector.xAxis),
                zAxis: direction(connector.zAxis)
            })),
            holes: holesIn(model),
            threads: made.threads,
            electrical: entry.electrical,
            message: featureStatus(evaluator, model, studio.feature)?.message
        };
        return { info, model, combination };
    } catch (error) {
        model.solids.dispose();
        throw error;
    }
}

function holesIn(model: Parameters<typeof markedHoles>[0]): PartInfo["holes"] {
    const sets: Record<string, Vec3[]> = {};
    for (const { set, origin } of markedHoles(model)) {
        (sets[set] ??= []).push(millimeters(origin));
    }
    return Object.keys(sets).length ? sets : undefined;
}

/** What builds a library's parts. */
export function partEvaluator(library: PartLibrary): Evaluator {
    return sourceEvaluator({ ...library, release: "", studios: {} });
}

export function checkView(view: string): void {
    if (VIEWS[view] === undefined) {
        throw new PartsError(
            `No view ${view}. There are: ${Object.keys(VIEWS).join(", ")}`
        );
    }
}

export function pictureOf(
    mesh: PartMesh,
    view: string,
    mateScale = 0
): Uint8Array {
    return png(
        render(mesh, view, PICTURE_SIZE, PICTURE_SIZE, undefined, mateScale)
    );
}

/** A part's facts and files. brepkit has to be loaded first. */
export function getPart(
    library: PartLibrary,
    part: Part,
    choices: Row,
    view = "iso"
): BuiltPart {
    checkView(view);
    const { info, model, combination } = buildPart(
        partEvaluator(library),
        part,
        choices
    );
    try {
        return {
            info,
            stem: stemOf(part.id, info.partNumber ?? info.name, combination),
            step: new TextDecoder().decode(stepFile(model)),
            png: pictureOf(meshPart(model), view, 1)
        };
    } finally {
        // Its WebAssembly memory, which isn't collected promptly
        model.solids.dispose();
    }
}

/** A part number can name several configurations, and a custom part has none, so a hash tells them apart. */
function stemOf(id: string, name: string, combination: Row): string {
    const hash = createHash("sha256")
        .update(JSON.stringify([id, combination]))
        .digest("hex")
        .slice(0, 6);
    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);
    return `${slug}-${hash}`;
}
