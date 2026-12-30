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

/**
 * What a part was made with that isn't in its feature's dialog, for whoever looks at it. Everyone who can see a robot can read these, so they say only its
 * shape: never a team's own names or notes from its file.
 */
export function parametersOf({
    entry: { entry, units },
    model
}: Pick<Part, "entry" | "model">): SceneParameter[] {
    if (model.parameters) return model.parameters;
    if ("shape" in entry) {
        return model.made
            ? addedParameters(entry, units)
            : shapeParameters(entry, units);
    }
    return "around" in entry && entry.diameter !== undefined
        ? rows({ diameter: lengthIn(units)(entry.diameter) })
        : [];
}

/** What's done to a shape after its feature. */
function addedParameters(entry: Shape, units: Units): SceneParameter[] {
    switch (entry.shape) {
        case "tube":
            return holeRows(entry.holes, units);
        case "gear":
            return [
                ...rows({ adapter: text(entry.adapter) }),
                ...holeRows(entry.holes, units)
            ];
        case "pulley":
            return rows({ adapter: text(entry.adapter) });
        case "shaft": {
            const long = lengthIn(units);
            return rows({
                bore: long(entry.bore),
                boreDepth: long(entry.boreDepth),
                tap: text(entry.tap)
            });
        }
        default:
            return [];
    }
}

function shapeParameters(entry: Shape, units: Units): SceneParameter[] {
    const long = lengthIn(units);
    switch (entry.shape) {
        case "tube": {
            const [height, width] = entry.size ?? [];
            return [
                ...rows(
                    {
                        stock: text(entry.stock),
                        height: long(height),
                        width: long(width),
                        wall: long(entry.wall),
                        length: long(entry.length),
                        firstHole: long(entry.firstHole)
                    },
                    { height: "size.0", width: "size.1" }
                ),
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
                    layerRows(layer, long, `layers.${i}.`).map((row) => ({
                        ...row,
                        group: { layer: i + 1 }
                    }))
                ),
                ...boreRows(entry.bore, long),
                ...rows(
                    {
                        seat: long(entry.seats?.across),
                        seatDepth: long(entry.seats?.depth)
                    },
                    { seat: "seats.across", seatDepth: "seats.depth" }
                )
            ];
        case "plate": {
            const { lighten } = entry;
            return [
                ...rows({
                    thickness: long(entry.thickness),
                    corner: long(entry.corner)
                }),
                ...(lighten
                    ? rows(
                          {
                              pattern: { option: lighten.pattern },
                              wall: long(lighten.wall),
                              tab: long(lighten.tab),
                              rib: long(lighten.rib),
                              spacing: long(lighten.spacing),
                              corner: long(lighten.corner)
                          },
                          {},
                          "lighten."
                      ).map((row) => ({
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
            return rows(
                {
                    width: long(width),
                    depth: long(depth),
                    height: long(height)
                },
                { width: "size.0", depth: "size.1", height: "size.2" }
            );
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
    }).map(({ field, value }) => ({ field, value }));
}

type Long = ReturnType<typeof lengthIn>;

function gearRows(
    gear: Extract<Layer, { pitch: number }> | Extract<Shape, { shape: "gear" }>,
    long: Long,
    inside = ""
): FieldParameter[] {
    return rows(
        {
            teeth: count(gear.teeth),
            pitch: count(gear.pitch),
            pressureAngle: { degrees: gear.pressureAngle },
            helix: gear.helix ? { degrees: gear.helix } : undefined,
            thickness: long(gear.thickness)
        },
        {},
        inside
    );
}

function pulleyRows(
    pulley: Pick<Teeth, "belt" | "beltWidth" | "teeth" | "flanges">,
    long: Long,
    inside = ""
): FieldParameter[] {
    return rows(
        {
            belt: text(pulley.belt),
            beltWidth: long(pulley.beltWidth),
            teeth: count(pulley.teeth),
            flanges: pulley.flanges && { option: pulley.flanges }
        },
        {},
        inside
    );
}

function layerRows(layer: Layer, long: Long, inside: string): FieldParameter[] {
    if ("belt" in layer) return pulleyRows(layer, long, inside);
    if ("pitch" in layer) return gearRows(layer, long, inside);
    return rows(
        { across: long(layer.across), length: long(layer.length) },
        {},
        inside
    );
}

function boreRows(
    bore: Extract<Shape, { shape: "gear" }>["bore"],
    long: Long
): SceneParameter[] {
    if (!bore) return [];
    return rows(
        {
            boreProfile: { option: bore.profile },
            bore: long(bore.across)
        },
        { boreProfile: "bore.profile", bore: "bore.across" }
    );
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

/** Each value, and where the entry says it: under its own name in what `inside` names, but for those in `named`. */
function rows(
    values: Rows,
    named: Partial<Record<ParameterField, string>> = {},
    inside = ""
): FieldParameter[] {
    return Object.entries(values).flatMap(([name, value]) => {
        const field = name as ParameterField;
        return value
            ? { field, value, at: inside + (named[field] ?? field) }
            : [];
    });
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
    value === undefined ? undefined : { number: value };
