/** Changes to one part of an assembly, made in its dialog, written into the file it's in. */
import {
    type Dialog,
    type DialogSettings,
    lookupLevels,
    parameterOf,
    settingOf,
    type ShownItem,
    shownItems
} from "../../../fs/src/cli/dialog.ts";
import { parseQuantity } from "../../../fs/src/cli/configured-studios.ts";
import { byPartNumber } from "../find.ts";
import { chosen } from "../get.ts";
import { findPart, type PartLibrary, PartsError } from "../library.ts";
import { featureOf, fieldsFeature, GEAR_PITCHES } from "./dialogs.ts";
import { type PartEntry, parseAssembly, type Units } from "./file.ts";
import { changed } from "./fix.ts";
import type { Operations, PrintAdapter, Stock } from "./operations.ts";
import { MM_IN } from "./shapes.ts";

/** What's set in a part's dialog, by its parameters' keys, or `at:` and the field of its entry that says it. */
export interface PartEdit {
    /** The file it's in, named as an `AssemblyDocument` is. */
    file: string;
    /** What that file calls it. */
    entry: string;
    set: DialogSettings;
}

type Shape = Extract<PartEntry, { shape: string }>;
type Fields = Record<string, unknown>;

/** What starts the key of a parameter that's a field of the entry. */
export const FIELD = "at:";

/** A file's text with an edit made in it, its formatting kept. The part isn't built, so it could still be refused. */
export function editedFile(
    text: string,
    path: string,
    { entry: name, set }: PartEdit,
    library: PartLibrary,
    operations: Operations
): string {
    const file = parseAssembly(text, path);
    const { units } = file;
    const fields = Object.entries(set).flatMap(([key, value]) =>
        key.startsWith(FIELD)
            ? [
                  {
                      at: key
                          .slice(FIELD.length)
                          .split(".")
                          .map((each) =>
                              /^\d+$/.test(each) ? Number(each) : each
                          ),
                      to: value
                  }
              ]
            : []
    );
    const settings = Object.fromEntries(
        Object.entries(set).filter(([key]) => !key.startsWith(FIELD))
    );
    const list = Object.hasOwn(file.parts, name) ? "parts" : "runs";
    const found = list === "parts" ? file.parts[name] : file.runs?.[name];
    if (!found) {
        throw new PartsError(`${name} isn't in ${file.name} anymore`);
    }
    const edits = fields.map(({ at, to }) => ({
        at: [list, name, ...at],
        to: fieldValue(found, at, to, units)
    }));
    if (Object.keys(settings).length) {
        const entry = found as PartEntry;
        const own = settingsEdits(entry, settings, units, library, operations);
        for (const [field, to] of Object.entries(own)) {
            edits.push({ at: [list, name, field], to });
        }
    }
    const next = changed(text, edits);
    parseAssembly(next, path);
    return next;
}

/** What a field takes, of the same kind as it had. */
function fieldValue(
    entry: object,
    at: readonly (string | number)[],
    value: string,
    units: Units
): unknown {
    const was = at.reduce<unknown>(
        (inside, key) => (inside as Record<string, unknown>)[key],
        entry
    );
    if (typeof was !== "number") return value;
    return /[a-z]/i.test(value)
        ? inUnits(value, parseQuantity(value)?.unit === "deg" ? "deg" : units)
        : Number(value);
}

function settingsEdits(
    entry: PartEntry,
    set: DialogSettings,
    units: Units,
    library: PartLibrary,
    operations: Operations
): Fields {
    if ("shape" in entry) {
        return shapeEdits(entry, set, units, library, operations);
    }
    if ("feature" in entry) {
        return { settings: { ...entry.settings, ...set } };
    }
    if ("step" in entry || "assembly" in entry) {
        throw new PartsError("it has no settings");
    }
    const sold =
        entry.partNumber === undefined || entry.part !== undefined
            ? undefined
            : byPartNumber(library, entry.partNumber);
    const part = entry.part ?? sold!.part;
    const choices = {
        ...sold?.choices,
        ...entry.choices
    };
    return {
        part,
        // It may be another part number now
        partNumber: undefined,
        choices: settled(library, part, choices, set)
    };
}

/** A library part's choices with some changed, less any that then mean nothing or can't go with them. */
function settled(
    library: PartLibrary,
    part: string,
    choices: Readonly<Record<string, string>>,
    set: DialogSettings
): Record<string, string> {
    const found = findPart(library, part);
    const works = (all: Record<string, string>) => {
        try {
            chosen(found, all);
            return true;
        } catch {
            return false;
        }
    };
    const kept: Record<string, string> = {};
    // In the order they're asked, since each can hide those after it
    const inputs = found.studio.configuredInputs().map(({ id }) => id);
    for (const all of [set, choices]) {
        for (const id of inputs) {
            if (all[id] === undefined || kept[id] !== undefined) continue;
            const next = { ...kept, [id]: all[id] };
            if (works(next)) kept[id] = all[id];
        }
    }
    const lost = Object.keys(set).find((id) => kept[id] !== set[id]);
    if (lost === undefined) return kept;
    // Says why
    chosen(found, { ...choices, ...set });
    return kept;
}

/**
 * Its fields say what they can, as the checks and what's mounted on it read those, and `settings` the rest. What can't be
 * the same shape anymore becomes whatever its feature makes.
 */
function shapeEdits(
    entry: Shape,
    set: DialogSettings,
    units: Units,
    library: PartLibrary,
    operations: Operations
): Fields {
    const from = {
        stock: stockOf(entry, operations),
        adapter:
            entry.shape === "printAdapter"
                ? operations.adapterSold(entry.adapter)
                : undefined
    };
    const use = featureOf(entry, units, from);
    if (!use) throw new PartsError("no feature makes it");
    const { feature } = use;
    const dialog = library.dialogs[feature];
    const wanted = { ...use.settings, ...set };
    if (Object.keys(set).some((key) => RESHAPES.test(key))) {
        const gone = Object.fromEntries(
            Object.keys(entry)
                .filter((field) => !KEPT.includes(field))
                .map((field) => [field, undefined])
        );
        return { ...gone, feature, settings: wanted };
    }
    const read = reader(dialog, wanted, units);
    const fields = fieldsFrom(entry, read, operations);
    const next = { ...entry, ...fields };
    const said = fieldsFeature(next, units, {
        stock: stockOf(next, operations),
        adapter:
            next.shape === "printAdapter"
                ? operations.adapterSold(next.adapter)
                : undefined
    })!.settings;
    const shown = new Set(keysShown(shownItems(dialog, wanted)));
    const rest = Object.entries(wanted).filter(
        ([key, value]) =>
            shown.has(key) &&
            !isSame(dialog, key, value, settingOf(dialog, said, key))
    );
    return {
        ...fields,
        settings: rest.length ? Object.fromEntries(rest) : undefined
    };
}

function keysShown(items: readonly ShownItem[]): string[] {
    return items.flatMap((item) =>
        item.t === "g"
            ? keysShown(item.items)
            : [item.key, ...(item.items ?? []).flatMap(keysShown)]
    );
}

/** What makes it another kind of thing, or puts it somewhere else on its point, which the shape's connectors don't follow. */
const RESHAPES =
    /^(program|source|shaftSource|gearType|creationMethod|libraryPulley|pulleyKind|placement|endBound|flip.*|oppositeDirection|oppositeEnd|secondaryAxisType|symmetric|startOffset.*|hasSecondDirection|hasOffset|hasStartOffset|hasEndOffset|hasExtrudeDirection|mirrorShaft|modifyFirstEnd|modifySecondEnd|trimEnds)$/;

/** What's said of any part, whatever makes it. */
const KEPT = [
    "on",
    "by",
    "at",
    "zAxis",
    "xAxis",
    "turn",
    "flip",
    "moves",
    "fixedTo",
    "connectors",
    "massLb",
    "massKg",
    "measures",
    "mockup",
    "gamePiece",
    "electrical",
    "category",
    "buy",
    "modified",
    "material",
    "color"
];

type Reader = ReturnType<typeof reader>;

function reader(dialog: Dialog, settings: DialogSettings, units: Units) {
    const text = (key: string) => settingOf(dialog, settings, key);
    return {
        units,
        text,
        is: (key: string) => text(key) === "true",
        number: (key: string) => Number(text(key)),
        long: (key: string) => inUnits(text(key), units),
        degrees: (key: string) => inUnits(text(key), "deg"),
        path: (key: string) =>
            lookupLevels(parameterOf(dialog, key)!.tree!, text(key))
                .map(({ choice }) => choice)
                .join(" > ")
    };
}

/** The fields that say what's set. One that can't leaves it to `settings`. */
function fieldsFrom(
    entry: Shape,
    read: Reader,
    operations: Operations
): Fields {
    switch (entry.shape) {
        case "gear":
            return {
                teeth: read.number("teeth"),
                ...pitchFrom(read),
                thickness: read.long("thickness"),
                helix: read.is("helical")
                    ? read.degrees("helixAngle") *
                      (read.text("hand") === "LEFT" ? -1 : 1)
                    : undefined,
                bore: read.is("addBore")
                    ? boreFrom(
                          read,
                          read.text("boreShape") === "HEX",
                          HEX_SIZES[read.text("boreHexSize")]
                      )
                    : undefined
            };
        case "pulley": {
            const [belt, width] = read.path("frcBeltTypePath").split(" > ");
            const listed = parseQuantity(width ?? "");
            return {
                belt,
                beltWidth: !width
                    ? undefined
                    : listed
                      ? inUnits(width, read.units)
                      : read.long("customBeltWidth"),
                teeth: read.number("pulleyTeeth"),
                flanges: read.is("addFlanges")
                    ? read.text("flangeSize").toLowerCase()
                    : undefined,
                bore: read.is("addBore")
                    ? boreFrom(read, read.text("boreType") === "HEX")
                    : undefined
            };
        }
        case "tube":
            return {
                stock: soldAs(operations, "tube", read.path("frcFrame")),
                length: read.long("depth"),
                firstHole:
                    entry.firstHole === undefined
                        ? undefined
                        : read.long("holeStart")
            };
        case "nutStrip":
            return {
                stock: soldAs(operations, "nutStrip", read.path("frcNutStrip")),
                length: read.long("depth")
            };
        case "shaft":
            return {
                stock: soldAs(operations, "shaft", read.path("frcShaft")),
                length: read.long("depth")
            };
        case "printAdapter":
            return { adapter: adapterFrom(read, operations) };
        default:
            return {};
    }
}

/** Robot gear's, by its option, in inches. */
const HEX_SIZES: Partial<Record<string, number>> = {
    _1_2_IN: 0.5,
    _3_8_IN: 0.375
};

function boreFrom(read: Reader, isHex: boolean, listedInches?: number) {
    const listed =
        listedInches && rounded((listedInches * MM_IN.in) / MM_IN[read.units]);
    return {
        profile: isHex ? "hex" : "round",
        across: isHex
            ? (listed ?? read.long("hexWidth"))
            : read.long("boreDiameter")
    };
}

/** Its diametral pitch and pressure angle. */
function pitchFrom(read: Reader) {
    const option = read.text("pitch");
    const pressureAngle = read.degrees("pressureAngle");
    const module = (mm: number) => rounded(MM_IN.in / mm);
    if (option !== "CUSTOM") {
        const [, kind, whole, part = "0"] =
            /^(DP|MODULE)_(\d+)(?:_(\d+))?$/.exec(option)!;
        const size = Number(`${whole}.${part}`);
        return kind === "DP"
            ? { pitch: size, pressureAngle: GEAR_PITCHES[size].angle }
            : { pitch: module(size), pressureAngle: 20 };
    }
    switch (read.text("customPitch")) {
        case "DIAMETRAL_PITCH":
            return { pitch: read.number("diametralPitch"), pressureAngle };
        case "CIRCULAR_PITCH":
            return {
                pitch: module(
                    inUnits(read.text("circularPitch"), "mm") / Math.PI
                ),
                pressureAngle
            };
        default:
            return {
                pitch: module(inUnits(read.text("module"), "mm")),
                pressureAngle
            };
    }
}

function stockOf(entry: Shape, operations: Operations): Stock | undefined {
    const number = "stock" in entry ? entry.stock?.toLowerCase() : undefined;
    return number === undefined
        ? undefined
        : operations
              .stock()
              .find(
                  ({ kind, partNumber }) =>
                      kind === entry.shape &&
                      partNumber.toLowerCase() === number
              );
}

function soldAs(
    operations: Operations,
    kind: Stock["kind"],
    path: string
): string {
    const found = operations
        .stock()
        .filter(
            (each) =>
                each.kind === kind &&
                Object.values(each.path).join(" > ") === path
        )
        // One that's sold in several lengths can be cut from the longest
        .sort((a, b) => b.lengthMm - a.lengthMm)[0];
    if (!found) throw new PartsError(`${path} isn't sold by the length`);
    return found.partNumber;
}

function adapterFrom(read: Reader, operations: Operations): string {
    const matches = ({ choice }: PrintAdapter) =>
        Object.entries(choice).every(
            ([key, value]) => read.text(key) === value
        );
    const found = operations
        .adapters()
        .find((each) => matches(operations.adapterSold(each)));
    if (!found) throw new PartsError("no print adapter is sold like that");
    return found;
}

/** A quantity such as `0.5 in`, in other units. */
function inUnits(text: string, units: Units | "deg"): number {
    const parsed = parseQuantity(text);
    if (!parsed) throw new PartsError(`${text} isn't a size`);
    const { value, unit } = parsed;
    if (unit === units) return value;
    if (units === "deg") return rounded((value * 180) / Math.PI);
    return rounded((value * MM_BY_UNIT[unit]) / MM_IN[units]);
}

const MM_BY_UNIT: Record<string, number> = {
    ...MM_IN,
    cm: 10,
    m: 1000,
    ft: 304.8
};

/** Past what converting it loses. */
function rounded(value: number): number {
    return Number(value.toPrecision(9));
}

function isSame(dialog: Dialog, key: string, a: string, b: string): boolean {
    if (a === b) return true;
    const parameter = parameterOf(dialog, key);
    switch (parameter?.kind) {
        case "length":
            return Math.abs(inUnits(a, "mm") - inUnits(b, "mm")) < 1e-6;
        case "angle":
            return Math.abs(inUnits(a, "deg") - inUnits(b, "deg")) < 1e-6;
        case "integer":
        case "real":
            return Math.abs(Number(a) - Number(b)) < 1e-6;
        case "lookup": {
            const whole = (path: string) =>
                lookupLevels(parameter.tree!, path)
                    .map(({ choice }) => choice)
                    .join(" > ");
            return whole(a) === whole(b);
        }
        default:
            return false;
    }
}
