/**
 * FRCDesign's library wheels, generated for FRCDesignApp: each vendor's wheels, each built by its kind (`lib/kinds.ts`) from
 * dimensions measured off its vendor's STEP file. A model no kind lists yet is built from `fs/src/cli/reduce-model.ts`'s
 * reduction: its outline revolved, less what's cut along its axis and with what's added beyond it.
 *
 * The catalog is `catalog/<folder>.json`, one per folder of FRCDesign's Wheels document (`CatalogFile`), so each folder's
 * wheels are added on their own. The studio asks Vendor, Type, Bore, Size and Durometer, each offering only what's made
 * with the choices above it, and shown only where that's more than one (`LookupTable`). A vendor's wheels of one kind
 * share a Type: AndyMark's compliant wheels are its Flex Wheels.
 *
 * The STEP files aren't kept: `vendor/models/<model>.json` holds what's read from each. Download them into a folder, each
 * in a subfolder named for its vendor as the catalog's models name it, then refresh them with
 * `npx tsx featurescripts/wheels/wheelTables.ts measure <folder> [model...]`, each in a process of its own. Each takes
 * half a minute to a few minutes.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { faceArea, joined, patterned, polygon, regionPoints, sectionEntity } from "../core/lib/sections.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import type { CutLayer, Reduced, Roller, SectionFace } from "../../fs/src/cli/reduce-model.ts";
import { KINDS, kindOf } from "./lib/kinds.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MODELS_FOLDER = join(FOLDER, "vendor", "models");
export const CATALOG_FOLDER = join(FOLDER, "catalog");

const INCH = 25.4;

// The catalog

/** A wheel's size: its diameter and width, in inches, and what tells it from others that size (`CatalogFile.variants`). */
export interface Size {
    diameter: number;
    width: number;
    variant?: string;
}

/** One wheel a vendor sells. */
export interface CatalogWheel {
    vendor: string;
    type: string;
    bore: string;
    size: Size;
    /** Its durometer, as `A30`; none for a wheel sold in one hardness, or a hard one. */
    durometer?: string;
    partNumber?: string;
    /** The vendor's name for it. */
    name: string;
    /** Its model in `vendor/models`, as `<vendor folder>/<file>` without `.step`. */
    model: string;
    /** Its material, a key of `CatalogFile.materials`. */
    material: string;
    /** Its colour, as hex, where its model's main colour isn't it. */
    color?: string;
    /** Its weight as its vendor publishes it, in the unit it gives first: its mass override. */
    weight?: { pounds: number } | { grams: number };
}

/**
 * A folder's catalog: its wheels, and the names of the options and materials they use. Files can name the same option;
 * where they do, they must name it alike.
 */
export interface CatalogFile {
    /** Each vendor's option name, and its full name, for parts' Vendor property. */
    vendors: Record<string, { name: string; fullName: string }>;
    types: Record<string, string>;
    bores: Record<string, string>;
    /** What tells sizes apart: `SPOKES_6` is `6 spoke`. */
    variants?: Record<string, string>;
    /** Each material's name and density, in g/cm³: the vendor's, or the material's usual one. */
    materials: Record<string, { name: string; density: number }>;
    wheels: CatalogWheel[];
}

const files = definitionFiles();
const CATALOG_FILES: CatalogFile[] = files
    .walk(CATALOG_FOLDER, ".json")
    .sort()
    .map((path) => JSON.parse(files.readText(path)) as CatalogFile);

/** Each file's map of `key`, merged, failing where two files name an option differently. */
function merged<T>(key: "vendors" | "types" | "bores" | "variants" | "materials"): Record<string, T> {
    const found: Record<string, T> = {};
    for (const file of CATALOG_FILES) {
        for (const [id, value] of Object.entries((file[key] ?? {}) as Record<string, T>)) {
            if (id in found && JSON.stringify(found[id]) !== JSON.stringify(value)) throw new Error(`Catalogs name ${key} ${id} differently`);
            found[id] = value;
        }
    }
    return found;
}

const VENDORS = merged<{ name: string; fullName: string }>("vendors");
const TYPES = merged<string>("types");
const BORES = merged<string>("bores");
const VARIANTS = merged<string>("variants");
const MATERIALS = merged<{ name: string; density: number }>("materials");
export const CATALOG: CatalogWheel[] = CATALOG_FILES.flatMap((file) => file.wheels);

// Configuration

// WCP first, as the default
const vendorIds = ["WCP", ...Object.keys(VENDORS).filter((id) => id !== "WCP").sort()].filter((id) => id in VENDORS);
export const WheelVendor = new Enum("WheelVendor", vendorIds, Object.fromEntries(vendorIds.map((id) => [id, VENDORS[id]!.name])));
export const WheelType = new Enum("WheelType", Object.keys(TYPES), TYPES);
export const WheelBore = new Enum("WheelBore", Object.keys(BORES), BORES);

const NO_DUROMETER = "NONE";
const durometerOf = (wheel: CatalogWheel): string => wheel.durometer ?? NO_DUROMETER;
const durometers = [...new Set(CATALOG.map(durometerOf))].sort((a, b) => (a === NO_DUROMETER ? -1 : b === NO_DUROMETER ? 1 : Number(a.slice(1)) - Number(b.slice(1))));
export const WheelDurometer = new Enum(
    "WheelDurometer",
    durometers,
    Object.fromEntries(durometers.map((id) => [id, id === NO_DUROMETER ? "None" : `${id.slice(1)}A`]))
);

const fraction = (inches: number): string => {
    const whole = Math.floor(inches + 1e-9);
    const sixteenths = Math.round((inches - whole) * 16);
    if (sixteenths === 0) return String(whole);
    if (whole === 0 && sixteenths % 2 === 0) {
        const [n, d] = sixteenths % 8 === 0 ? [sixteenths / 8, 2] : sixteenths % 4 === 0 ? [sixteenths / 4, 4] : [sixteenths / 2, 8];
        return `${n}/${d}`;
    }
    return String(inches);
};
const sizeId = (size: Size): string => `D${String(size.diameter).replace(".", "_")}_W${String(size.width).replace(".", "_")}${size.variant ? `_${size.variant}` : ""}`;
const sizeName = (size: Size): string => `${size.diameter} in x ${fraction(size.width)} in${size.variant ? `, ${VARIANTS[size.variant]}` : ""}`;

// Measuring the vendors' STEP files

/** What's read of a model: its size (mm) and colour, and its reduction. */
export interface ModelMeasurements extends Reduced {
    diameter: number;
    width: number;
    color?: string;
}

const modelPath = (model: string): string => join(MODELS_FOLDER, `${model.replace("/", "-")}.json`);

/** Measures one model's STEP file in `folder` (`<vendor folder>/<file>.step`), writing what's read to `MODELS_FOLDER`. */
async function measureModel(folder: string, model: string): Promise<void> {
    const { mkdirSync, readFileSync, writeFileSync } = await import("node:fs");
    const { bounds, loadKernel, mainColor, readModel, reduceWithRollers } = await import("../../fs/src/cli/reduce-model.ts");
    const oc = await loadKernel();
    mkdirSync(MODELS_FOLDER, { recursive: true });
    const start = Date.now();
    const bytes = readFileSync(join(folder, `${model}.step`));
    const shape = readModel(oc, bytes);
    const [lo, hi] = bounds(oc, shape);
    const color = mainColor(bytes.toString("latin1"));
    const measured: ModelMeasurements = {
        diameter: pyRound(Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!), 3),
        width: pyRound(hi[2]! - lo[2]!, 3),
        ...(color ? { color } : {}),
        ...reduceWithRollers(oc, shape)
    };
    writeFileSync(modelPath(model), jsonDumps(measured) + "\n");
    const error = ((measured.reducedVolume / measured.volume - 1) * 100).toFixed(2);
    console.log(`${model}: ${measured.diameter} x ${measured.width} mm, ${error}% of its volume, ${(Date.now() - start) / 1000} s`);
}

// V8 crashes OpenCascade now and then unless it compiles WebAssembly once, with TurboFan (see geometry-node.ts); set
// from a running process, as geometry-node.ts sets them, these don't always take, so each measuring process starts with them
const V8_FLAGS = ["--no-liftoff", "--no-wasm-tier-up", "--no-wasm-dynamic-tiering", "--no-wasm-lazy-compilation"];

// Models measured at once, each in a process of its own (each takes a gigabyte or more: several measures at once, at more
// each, crashed a 64 GB machine), and how many times one is tried
const PROCESSES = 2;
const TRIES = 3;

/** Measures each model named, or every model, each in a process of its own (see reduce-model.ts), retrying crashes. */
async function measure(folder: string, models: string[]): Promise<void> {
    if (models.length === 1) return measureModel(folder, models[0]!);
    const { spawn } = await import("node:child_process");
    const queue = models.length ? [...models] : [...new Set(CATALOG.map((wheel) => wheel.model))];
    const failed: string[] = [];
    const run = (model: string): Promise<boolean> =>
        new Promise((resolve) => {
            const child = spawn(process.execPath, [...V8_FLAGS, ...process.execArgv, modulePath(import.meta.url), "measure", folder, model], { stdio: "inherit" });
            child.on("exit", (code) => resolve(code === 0));
        });
    const worker = async (): Promise<void> => {
        for (let model = queue.shift(); model !== undefined; model = queue.shift()) {
            let done = false;
            for (let attempt = 0; attempt < TRIES && !done; attempt++) done = await run(model);
            if (!done) failed.push(model);
        }
    };
    await Promise.all(Array.from({ length: PROCESSES }, worker));
    if (failed.length) throw new Error(`Couldn't measure ${failed.join(", ")}`);
}

const script = scriptArguments(import.meta.url);
if (script !== null) {
    if (script[0] !== "measure" || script.length < 2) {
        console.error("Usage: npx tsx featurescripts/wheels/wheelTables.ts measure <folder of STEP files> [model...]");
        process.exit(1);
    }
    await measure(script[1]!, script.slice(2));
    process.exit(0);
}

// Tables

const MEASURED: Record<string, ModelMeasurements> = Object.fromEntries(
    [...new Set(CATALOG.map((wheel) => wheel.model))].flatMap((model) => {
        const path = modelPath(kindOf(model)?.mirrors?.[model] ?? model);
        return files.stat(path) === null ? [] : [[model, JSON.parse(files.readText(path)) as ModelMeasurements]];
    })
);

const sizes = [...new Map(CATALOG.map((wheel) => [sizeId(wheel.size), wheel.size])).values()].sort(
    (a, b) => a.diameter - b.diameter || a.width - b.width || (a.variant ?? "").localeCompare(b.variant ?? "")
);
export const WheelSize = new Enum("WheelSize", sizes.map(sizeId), Object.fromEntries(sizes.map((size) => [sizeId(size), sizeName(size)])));

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const wheelKey = (wheel: CatalogWheel): Key => [wheel.vendor, wheel.type, wheel.bore, sizeId(wheel.size), durometerOf(wheel)];

const order = (wheel: CatalogWheel): number[] => [
    WheelVendor.values.indexOf(wheel.vendor),
    WheelType.values.indexOf(wheel.type),
    WheelBore.values.indexOf(wheel.bore),
    WheelSize.values.indexOf(sizeId(wheel.size)),
    WheelDurometer.values.indexOf(durometerOf(wheel))
];

/** Every wheel, by (vendor, type, bore, size, durometer). */
export const WHEELS = new KeyMap<Key, CatalogWheel>(
    keyOf,
    [...CATALOG]
        .sort((a, b) => {
            const [x, y] = [order(a), order(b)];
            return x.map((value, index) => value - y[index]!).find((difference) => difference !== 0) ?? 0;
        })
        .map((wheel): [Key, CatalogWheel] => [wheelKey(wheel), wheel])
);
if (WHEELS.size !== CATALOG.length) throw new Error("Two wheels have the same configuration");

export const COLUMNS = ["vendor", "wheelType", "bore", "size", "durometer"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", WheelVendor],
    wheelType: ["Type", WheelType],
    bore: ["Bore", WheelBore],
    size: ["Size", WheelSize],
    durometer: ["Durometer", WheelDurometer]
};
// WCP's 4 in x 1 in, 30A flex wheel, on 1/2 in hex: FRCDesign's most used
export const DEFAULTS = ["WCP", "FLEX", "HEX_1_2", sizeId({ diameter: 4, width: 1 }), "A30"];

export const TABLE = new LookupTable(COLUMNS, WHEELS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const SEAT_MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    wheel: new ConfiguredStudio({
        name: "wheel",
        feature: "libraryWheel",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Wheel",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** One configuration of the studio: its inputs' options, and the wheel it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly wheel: CatalogWheel
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.wheel.name,
            vendor: VENDORS[this.wheel.vendor]!.fullName,
            ...(this.wheel.partNumber ? { partNumber: this.wheel.partNumber } : {}),
            material: MATERIALS[this.wheel.material]!.name
        };
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    wheel: new KeyMap(
        keyOf,
        WHEELS.items().map(([key, wheel]): [Key, Record_] => [key, new Record_(TABLE.shown(key), wheel)])
    )
};

// Where the studio was last released: `fs release wheels` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

const point = ([x, y]: [number, number]): string => `[${x}, ${y}]`;

// A section's slivers, left where faces were united, are smaller than this, in mm², or thinner, in mm, as twice their
// area over their perimeter: a ring a few microns wide, where the outline's simplification meets a section, is both
const SLIVER_AREA = 0.01;
const SLIVER_THICKNESS = 0.02;
// An added face thinner than this on average, in mm, is a skin where the outline was simplified inside a curve
const SKIN_THICKNESS = 0.2;
// A face this small, in mm², or this thin, in mm, too thin anywhere to find a point in, is left out: as the ring round
// AndyMark's dualies' bores, where a section's loops nearly meet
const SPECK_AREA = 1;
const SPECK_THICKNESS = 0.05;

const perimeter = (face: SectionFace): number =>
    face
        .map((loop) => polygon(loop))
        .reduce((sum, points) => sum + points.reduce((length, [x, y], i) => length + Math.hypot(x - points.at(i - 1)![0], y - points.at(i - 1)![1]), 0), 0);

// Twice its area over its perimeter
const thickness = (face: SectionFace): number => (2 * faceArea(face)) / perimeter(face);

const kept = (face: SectionFace, least = SLIVER_THICKNESS): boolean => faceArea(face) > SLIVER_AREA && thickness(face) > least;

/** Each face's entities and the points finding its regions, leaving out specks too thin to find a point in. */
function sketched(found: SectionFace[], where: string): [SectionFace, [number, number][]][] {
    return found
        .filter((face) => kept(face))
        .flatMap((face, i): [SectionFace, [number, number][]][] => {
            try {
                return [[face, regionPoints(face)]];
            } catch (error) {
                if (faceArea(face) < SPECK_AREA || thickness(face) < SPECK_THICKNESS) return [];
                throw new Error(`${where}, face ${i}: ${(error as Error).message}`);
            }
        });
}

const profileOf = (faces: [SectionFace, [number, number][]][]): string => "[" + faces.flatMap(([face]) => face.flatMap(joined)).map(sectionEntity).join(", ") + "]";
const pointsOf = (faces: [SectionFace, [number, number][]][]): string => "[" + faces.flatMap(([, points]) => points.map(point)).join(", ") + "]";

/**
 * A sketch's faces, as `sketchFaces` (wheels.fs) draws them: every loop's entities, and the points finding each face.
 * Faces repeated round the axis, as spokes are, are given once, as a `sector` drawn `count` times a turn.
 */
function facesFields(found: SectionFace[], where: string, least = SLIVER_THICKNESS): string {
    const pattern = patterned(found.filter((face) => kept(face, least)));
    const faces = sketched(pattern.faces, where);
    const sector = pattern.sector ? sketched(pattern.sector, `${where}, repeated`) : [];
    return fields({
        profile: profileOf(faces),
        points: pointsOf(faces),
        ...(pattern.count ? { sector: fields({ profile: profileOf(sector), points: pointsOf(sector) }), count: String(pattern.count) } : {})
    });
}

/** A reduction's layers of cuts, as FeatureScript; `where` names its model, or roller, in errors. */
function cutsField(cuts: CutLayer[], where: string): string {
    const layers = cuts.map((layer) => {
        const layerWhere = `${where}'s layer from ${layer.bottom} to ${layer.top} mm`;
        return fields({
            bottom: String(layer.bottom),
            top: String(layer.top),
            faces: facesFields(layer.faces, layerWhere),
            ...(layer.added?.some((face) => kept(face, SKIN_THICKNESS)) ? { added: facesFields(layer.added, `${layerWhere}, added`, SKIN_THICKNESS) } : {})
        });
    });
    return "[" + layers.join(", ") + "]";
}

const vectorField = (values: number[]): string => "[" + values.map(number).join(", ") + "]";

/** Each kind of roller, its outline and cuts about its own axis, and where its copies go (see `reduceWithRollers`). */
function rollersField(rollers: Roller[], model: string): string {
    const kinds = rollers.map((roller, i) => {
        const where = `${model}'s roller ${i}`;
        const placements = roller.placements.map((placement) =>
            fields({
                origin: vectorField(placement.origin),
                zAxis: vectorField(placement.zAxis),
                xAxis: vectorField(placement.xAxis),
                count: String(placement.count)
            })
        );
        return fields({
            outline: facesFields(roller.outline, `${where}'s outline`),
            cuts: cutsField(roller.cuts, where),
            placements: "[" + placements.join(", ") + "]"
        });
    });
    return "[" + kinds.join(", ") + "]";
}

for (const kind of KINDS) {
    for (const model of kind.models) {
        if (MEASURED[model] === undefined) throw new Error(`${kind.id} lists ${model}, which isn't measured`);
    }
}

/**
 * A model as its kind's builder takes it: its dimensions, or, where no kind lists it, its outline and cuts and its
 * rollers, numbers in millimeters.
 */
function modelFields(model: string): string {
    const measured = MEASURED[model];
    if (measured === undefined) throw new Error(`${model} isn't measured: run measure (see wheelTables.ts)`);
    const halfWidth = pyRound(measured.width / 2, 4);
    const kind = kindOf(model);
    if (kind !== undefined) {
        const wheels = CATALOG.filter((wheel) => wheel.model === model);
        if (new Set(wheels.map((wheel) => wheel.bore)).size > 1) throw new Error(`${model} is sold with several bores, and is built with one`);
        return fields({ kind: string(kind.id), ...kind.fields(measured, wheels[0]!), halfWidth: mm(halfWidth) });
    }
    return fields({
        kind: string("sliced"),
        outline: facesFields(measured.outline, `${model}'s outline`),
        cuts: cutsField(measured.cuts, model),
        ...(measured.rollers ? { rollers: rollersField(measured.rollers, model) } : {}),
        halfWidth: mm(halfWidth)
    });
}

const hexColor = (hex: string): string => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `color(${r} / 255, ${g} / 255, ${b} / 255)`;
};

function wheelFields(wheel: CatalogWheel): string {
    const color = wheel.color ?? MEASURED[wheel.model]?.color ?? "#373737";
    return fields({
        model: string(wheel.model),
        name: string(wheel.name),
        vendor: string(VENDORS[wheel.vendor]!.fullName),
        ...(wheel.partNumber ? { partNumber: string(wheel.partNumber) } : {}),
        material: `WHEEL_MATERIALS[${string(wheel.material)}]`,
        ...(wheel.weight ? { mass: "pounds" in wheel.weight ? `${number(wheel.weight.pounds)} * pound` : `${number(wheel.weight.grams)} * gram` } : {}),
        appearance: hexColor(color)
    });
}

export const CONTENTS = [

    WheelVendor,
    WheelType,
    WheelBore,
    WheelSize,
    WheelDurometer,
    new Code(
        "/** The wheels' materials, at their vendors' densities or the materials' usual ones (see the catalog). */\n" +
            "export const WHEEL_MATERIALS = {\n" +
            Object.entries(MATERIALS)
                .map(([id, { name, density }]) => `    ${string(id)} : material(${string(name)}, ${number(density)} * gram / centimeter ^ 3)`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each model, as its kind's builder takes it (see wheelTables.ts's `modelFields`). */\n" +
            "export const WHEEL_MODELS = {\n" +
            Object.keys(MEASURED)
                .sort()
                .map((model) => `    ${string(model)} : ${modelFields(model)}`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** What each vendor makes, by vendor, type, bore, size and durometer: each wheel's model and properties (see" +
            " wheelTables.ts). */\nexport const WHEELS = " +
            nested(
                WHEELS.items()
                    .filter(([, wheel]) => MEASURED[wheel.model] !== undefined)
                    .map(([key, wheel]): [Key, string] => [key, wheelFields(wheel)]),
                [WheelVendor, WheelType, WheelBore, WheelSize, WheelDurometer]
            ) +
            ";"
    )
];

// FRCDesign's manifest

const meters = (millimeters: number): number => pyRound(millimeters / 1000, 9);

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/wheels/wheelTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: RECORDS[name]!.values().map((record) => record.manifest())
                }
            ])
        ),
        vendors: WheelVendor.values.map((id) => ({ id, name: WheelVendor.names![id] })),
        wheels: WHEELS.items().map(([[vendor, wheelType, bore, size, durometer], wheel]) => ({
            vendor,
            bore,
            wheelType,
            size,
            durometer,
            diameter: meters(wheel.size.diameter * INCH),
            width: meters(wheel.size.width * INCH),
            ...(wheel.partNumber ? { partNumber: wheel.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "wheels.gen.json": jsonDumps(manifest(), 2) + "\n" };
