import {
    type ConfiguredStudio,
    inputShows
} from "../../../fs/src/cli/configured-studios.ts";
import type { PartEntry, Units } from "./file.ts";
import type { Part } from "./load.ts";
import type {
    ParameterField,
    ParameterValue,
    SceneParameter
} from "./scene.ts";
import { MM_IN } from "./shapes.ts";

type Shape = Extract<PartEntry, { shape: string }>;
type Layer = Extract<Shape, { shape: "hub" }>["layers"][number];
type Teeth = Extract<Shape, { shape: "pulley" }>;
type Value = ParameterValue | undefined;
type Rows = Partial<Record<ParameterField, Value>>;
type FieldParameter = Extract<SceneParameter, { field: string }>;

/** A library part's inputs that show, by the names Onshape shows, in its order. */
export function chosenParameters(
    { inputs }: Pick<ConfiguredStudio, "inputs">,
    choices: Readonly<Record<string, string>>
): SceneParameter[] {
    return inputs.flatMap((input) => {
        const { id, name, kind, options } = input;
        const choice = choices[id];
        if (choice === undefined || !inputShows(input, choices)) return [];
        const isCheckbox = kind === "boolean" || kind === "switch";
        const text =
            options.find((option) => option.id === choice)?.name ?? choice;
        return {
            name,
            value: isCheckbox ? { isOn: choice === "true" } : { text }
        };
    });
}

/**
 * What a part was made with, for whoever looks at it. Everyone who can see a robot can read these, so they say only its
 * shape: never a team's own names or notes from its file.
 */
export function parametersOf({
    entry: { entry, units },
    model
}: Pick<Part, "entry" | "model">): SceneParameter[] {
    if (model.parameters) return model.parameters;
    if ("shape" in entry) return shapeParameters(entry, units);
    return "around" in entry && entry.diameter !== undefined
        ? rows({ diameter: lengthIn(units)(entry.diameter) })
        : [];
}

function shapeParameters(entry: Shape, units: Units): SceneParameter[] {
    const long = lengthIn(units);
    switch (entry.shape) {
        case "tube": {
            const [height, width] = entry.size ?? [];
            return [
                ...rows({
                    stock: text(entry.stock),
                    height: long(height),
                    width: long(width),
                    wall: long(entry.wall),
                    length: long(entry.length),
                    firstHole: long(entry.firstHole)
                }),
                ...holeRows(entry.holes, units)
            ];
        }
        case "nutStrip":
            return rows({
                stock: text(entry.stock),
                length: long(entry.length)
            });
        case "shaft":
            return rows({
                stock: text(entry.stock),
                profile: entry.profile && { option: entry.profile },
                across: long(entry.across),
                length: long(entry.length),
                bore: long(entry.bore),
                boreDepth: long(entry.boreDepth),
                tap: text(entry.tap)
            });
        case "gear":
            return [
                ...gearRows(entry, long),
                ...boreRows(entry.bore, long),
                ...rows({ adapter: text(entry.adapter) }),
                ...holeRows(entry.holes, units)
            ];
        case "pulley":
            return [
                ...pulleyRows(entry, long),
                ...boreRows(entry.bore, long),
                ...rows({ adapter: text(entry.adapter) })
            ];
        case "hub":
            return [
                ...entry.layers.flatMap((layer, i) =>
                    layerRows(layer, long).map((row) => ({
                        ...row,
                        group: { layer: i + 1 }
                    }))
                ),
                ...boreRows(entry.bore, long),
                ...rows({
                    seat: long(entry.seats?.across),
                    seatDepth: long(entry.seats?.depth)
                })
            ];
        case "plate": {
            const { lighten } = entry;
            return [
                ...rows({
                    thickness: long(entry.thickness),
                    corner: long(entry.corner)
                }),
                ...(lighten
                    ? rows({
                          pattern: { option: lighten.pattern },
                          wall: long(lighten.wall),
                          tab: long(lighten.tab),
                          rib: long(lighten.rib),
                          spacing: long(lighten.spacing),
                          corner: long(lighten.corner)
                      }).map((row) => ({
                          ...row,
                          group: "lightening" as const
                      }))
                    : []),
                ...holeRows(entry.holes, units)
            ];
        }
        case "printAdapter":
            return rows({ adapter: text(entry.adapter) });
        case "box": {
            const [width, depth, height] = entry.size;
            return rows({
                width: long(width),
                depth: long(depth),
                height: long(height)
            });
        }
        case "cylinder":
            return rows({
                diameter: long(entry.diameter),
                length: long(entry.length)
            });
    }
}

interface Band {
    size: string;
    widthMm: number;
    /** Its teeth, or a chain's links. */
    count: number;
    isChain: boolean;
}

/** A belt or chain's, whose file can leave its width and length to be worked out. */
export function bandParameters(band: Band): SceneParameter[] {
    return rows({
        size: text(band.size),
        width: band.isChain ? undefined : lengthIn("mm")(band.widthMm),
        [band.isChain ? "links" : "teeth"]: count(band.count)
    });
}

type Long = ReturnType<typeof lengthIn>;

function gearRows(
    gear: Extract<Layer, { pitch: number }> | Extract<Shape, { shape: "gear" }>,
    long: Long
): FieldParameter[] {
    return rows({
        teeth: count(gear.teeth),
        pitch: count(gear.pitch),
        pressureAngle: { degrees: gear.pressureAngle },
        helix: gear.helix ? { degrees: gear.helix } : undefined,
        thickness: long(gear.thickness)
    });
}

function pulleyRows(
    pulley: Pick<Teeth, "belt" | "beltWidth" | "teeth" | "flanges">,
    long: Long
): FieldParameter[] {
    return rows({
        belt: text(pulley.belt),
        beltWidth: long(pulley.beltWidth),
        teeth: count(pulley.teeth),
        flanges: pulley.flanges && { option: pulley.flanges }
    });
}

function layerRows(layer: Layer, long: Long): FieldParameter[] {
    if ("belt" in layer) return pulleyRows(layer, long);
    if ("pitch" in layer) return gearRows(layer, long);
    return rows({ across: long(layer.across), length: long(layer.length) });
}

function boreRows(
    bore: Extract<Shape, { shape: "gear" }>["bore"],
    long: Long
): SceneParameter[] {
    if (!bore) return [];
    return rows({
        boreProfile: { option: bore.profile },
        bore: long(bore.across)
    });
}

/** Each size of hole, and how many of it there are. */
function holeRows(
    holes: Extract<Shape, { shape: "plate" | "tube" | "gear" }>["holes"],
    units: Units
): SceneParameter[] {
    const found = new Map<
        string,
        { meters: number; tap?: string; count: number }
    >();
    for (const { at, diameter, tap } of Object.values(holes ?? {})) {
        const key = JSON.stringify([diameter, tap]);
        const count = Array.isArray(at[0]) ? at.length : 1;
        const known = found.get(key);
        if (known) known.count += count;
        else found.set(key, { meters: metersIn(diameter, units), tap, count });
    }
    return [...found.values()]
        .sort((a, b) => a.meters - b.meters)
        .map((hole) => ({ hole }));
}

function rows(values: Rows): FieldParameter[] {
    return Object.entries(values).flatMap(([field, value]) =>
        value ? { field: field as ParameterField, value } : []
    );
}

function metersIn(length: number, units: Units): number {
    return Number(((length * MM_IN[units]) / 1000).toPrecision(9));
}

const lengthIn =
    (units: Units) =>
    (length: number | undefined): Value =>
        length === undefined ? undefined : { meters: metersIn(length, units) };
const text = (value: string | undefined): Value =>
    value === undefined ? undefined : { text: value };
const count = (value: number | undefined): Value =>
    value === undefined ? undefined : { text: String(value) };
