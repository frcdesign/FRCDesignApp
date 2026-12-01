/**
 * WCP's aluminum HTD 5 mm timing pulleys, generated for FRCDesignApp: every SplineXS and 1/2 in. hex bore pulley on
 * WCP's SplineXS HTD Timing Pulleys and Aluminum HTD Timing Pulleys pages, by vendor, bore, teeth and width. Run
 * `npm run fs -- gen` after editing.
 *
 * This is the source of three things, which must agree:
 *
 * - pulleyTables.gen.fs: the enums and data the pulley feature builds from.
 * - The configuration of the Part Studio exposing it (`STUDIOS`), built by `fs build pulleys`: an input per feature
 *   parameter, laid out by `LookupTable` from what's made, so Teeth offers only what WCP makes with the bore chosen.
 * - pulleys.gen.json: the same catalog for FRCDesign, which inserts the studio with a configuration of these option ids.
 *   FRCDesign stores those configurations in documents, so never rename or remove a released option id; add new ones.
 *
 * Every dimension is measured from WCP's STEP files (vendor/, gzipped), and agrees with their drawings (vendor/Web-*):
 * their teeth, flanges and widths. Both widths of a pulley share its shape: the 15 mm one is the 9 mm one with its
 * teeth, and all beyond them, 7.9375 mm wider. Its teeth are Robot pulley's HTD 5 mm profile, which is WCP's simplest
 * (12T's and 15T's: a 1.499 mm groove with 0.432 mm fillets, to Robot pulley's 1.49 mm and 0.42 mm).
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, mm, number, string } from "../../fs/src/cli/tables.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const PulleyVendor = new Enum("PulleyVendor", ["WCP"], { WCP: "WCP" });
const VENDOR_NAMES: Record<string, string> = { WCP: "West Coast Products" };
export const PulleyBore = new Enum("PulleyBore", ["SPLINE_XS", "HEX_1_2"], { SPLINE_XS: "SplineXS", HEX_1_2: "1/2 in hex" });
export const TEETH = [12, 14, 15, 16, 18, 20, 24, 30, 36];
export const PulleyTeeth = new Enum(
    "PulleyTeeth",
    TEETH.map((teeth) => `T${teeth}`),
    Object.fromEntries(TEETH.map((teeth) => [`T${teeth}`, `${teeth}T`]))
);
export const PulleyWidth = new Enum("PulleyWidth", ["MM_9", "MM_15"], { MM_9: "9 mm", MM_15: "15 mm" });

const PAGES: Record<string, string> = {
    SPLINE_XS: "https://wcproducts.com/products/splinexs-htd-timing-pulleys",
    HEX_1_2: "https://wcproducts.com/products/htd-timing-pulleys"
};
// How WCP's pages name each bore, in its pulleys' names
const BORE_NAMES: Record<string, string> = { SPLINE_XS: "8mm SplineXS Bore", HEX_1_2: '1/2" Hex Bore' };

/**
 * A width's teeth, across, and its whole width, from its hub's end to the other's (the drawings' Inner Width and
 * Overall Width), in mm.
 */
export interface Width {
    belt: number;
    teethWidth: number;
    overallWidth: number;
}

export const WIDTHS: Record<string, Width> = {
    // 0.405 in. and 9/16 in.
    MM_9: { belt: 9, teethWidth: 10.2875, overallWidth: 14.2875 },
    // 0.7175 in. and 7/8 in.
    MM_15: { belt: 15, teethWidth: 18.225, overallWidth: 22.225 }
};

/** What a pulley's flanges and hub are, in mm, the same at both widths. */
export interface Shape {
    // The flanges: 1 mm thick rings pressed on the hub, flat out to `flatDiameter` (on their outside) and then flared
    // away from the belt by `flareAngle` (degrees) to `flangeDiameter`
    flangeDiameter: number;
    flatDiameter: number;
    flareAngle: number;
    // What the flanges sit on, reaching `hubLength` past each
    hubDiameter: number;
    // Past the hub to the pulley's ends; or the hub reaches them
    bossDiameter?: number;
    // A pocket in each side, from the boss to `pocketDiameter`, down to a web `webThickness` thick, its corners filleted
    pocketDiameter?: number;
    // WCP's engraving: a band of the flange's outside, between these diameters
    textInnerDiameter: number;
    textOuterDiameter: number;
}

const FLANGE_THICKNESS = 1;
// Past each flange, but on pulleys whose hub reaches their ends
const HUB_LENGTH = 0.75;
const WEB_THICKNESS = 3.175;
const POCKET_FILLET = 1;
// A 1/16 in. slot across the hub's end on the engraved side, toward the tooth count, from the bore to the boss's edge
const NOTCH_WIDTH = 1.5875;
// How deep it is: through a boss, a little past it where the boss stands in a pocket, or 1 mm into a hub
const NOTCH_DEPTH = { boss: 0.25, pocketBoss: 0.794, hub: 1 };
// How deep WCP etches it: 0.001 in.
const ENGRAVING_DEPTH = 0.0254;

const SPLINE_XS_BOSS = 11.112;
const HEX_BOSS = 19.05;

/**
 * Each tooth count's flanges and hub, from its 9 mm SplineXS pulley's STEP file. Its 1/2 in. hex pulley's are the same
 * (`HEX_SHAPES` has what differs).
 */
const SHAPES: Record<number, Shape> = {
    // WCP-2576: its flanges' rims are cut square to their flare
    12: { flangeDiameter: 23, flatDiameter: 20, flareAngle: 15, hubDiameter: 14, textInnerDiameter: 15.346, textOuterDiameter: 18.562 },
    // WCP-1801
    14: { flangeDiameter: 26, flatDiameter: 21.5, flareAngle: 9.5, hubDiameter: 17, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 17.474, textOuterDiameter: 20.828 },
    // WCP-2253
    15: { flangeDiameter: 28, flatDiameter: 24, flareAngle: 10, hubDiameter: 17.8, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 19.246, textOuterDiameter: 22.48 },
    // WCP-1802
    16: { flangeDiameter: 29, flatDiameter: 24.5, flareAngle: 9.5, hubDiameter: 20, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 20.514, textOuterDiameter: 23.858 },
    // WCP-1805 (the 15 mm one: WCP-1634, the 9 mm one, is `ODD_SHAPES`'s)
    18: { flangeDiameter: 32, flatDiameter: 27.5, flareAngle: 9.5, hubDiameter: 23, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 23.532, textOuterDiameter: 26.85 },
    // WCP-2254
    20: { flangeDiameter: 36, flatDiameter: 31, flareAngle: 15, hubDiameter: 25, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 26.368, textOuterDiameter: 29.538 },
    // WCP-2255
    24: { flangeDiameter: 42, flatDiameter: 38, flareAngle: 9.5, hubDiameter: 30.5, bossDiameter: SPLINE_XS_BOSS, textInnerDiameter: 31.714, textOuterDiameter: 36.478 },
    // WCP-2256
    30: { flangeDiameter: 51, flatDiameter: 46.6, flareAngle: 9.5, hubDiameter: 39, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 34.238, textInnerDiameter: 40.746, textOuterDiameter: 45.468 },
    // WCP-2257
    36: { flangeDiameter: 60, flatDiameter: 56, flareAngle: 9.5, hubDiameter: 47, bossDiameter: SPLINE_XS_BOSS, pocketDiameter: 42.238, textInnerDiameter: 49.752, textOuterDiameter: 54.476 }
};

/** What a 1/2 in. hex pulley's shape changes from its SplineXS one's: a bigger boss, and taller text. */
const HEX_SHAPES: Record<number, Partial<Shape>> = {
    // WCP-1420: no boss
    15: { bossDiameter: undefined, textInnerDiameter: 18.142, textOuterDiameter: 23.25 },
    // WCP-0563
    18: { bossDiameter: HEX_BOSS },
    // WCP-1754
    20: { bossDiameter: HEX_BOSS, textInnerDiameter: 27.138, textOuterDiameter: 30.46 },
    // WCP-0564
    24: { bossDiameter: HEX_BOSS, textInnerDiameter: 30.674, textOuterDiameter: 37.404 },
    // WCP-0565
    30: { bossDiameter: HEX_BOSS, textInnerDiameter: 39.31, textOuterDiameter: 46.038 },
    // WCP-0990
    36: { bossDiameter: HEX_BOSS, textInnerDiameter: 48.066, textOuterDiameter: 54.68 }
};

/** A pulley's own hub, where it isn't its shape's: WCP-1634's is shorter, with a deeper notch. */
const ODD_HUBS: Record<string, { hubLength: number; notchDepth: number }> = {
    "WCP-1634": { hubLength: 0.65, notchDepth: 0.35 }
};

/** One pulley WCP sells, and everything it's built from, in mm. */
export class Pulley {
    constructor(
        readonly bore: string,
        readonly teeth: number,
        readonly width: string,
        readonly partNumber: string
    ) {}

    get shape(): Shape {
        return { ...SHAPES[this.teeth]!, ...(this.bore === "HEX_1_2" ? HEX_SHAPES[this.teeth] : {}) };
    }

    get key(): string[] {
        return ["WCP", this.bore, `T${this.teeth}`, this.width];
    }

    // As WCP's pages name it
    get name(): string {
        return `${this.teeth}t x ${WIDTHS[this.width]!.belt}mm Wide Aluminum Pulley (HTD 5mm, ${BORE_NAMES[this.bore]})`;
    }

    get url(): string {
        return PAGES[this.bore]!;
    }

    /** Its sizes along its axis, from its center: where its teeth, flanges, hub and boss end. */
    get extents(): { teeth: number; flange: number; hub: number; end: number; notchDepth: number } {
        const width = WIDTHS[this.width]!;
        const shape = this.shape;
        const odd = ODD_HUBS[this.partNumber];
        const teeth = width.teethWidth / 2;
        const flange = teeth + FLANGE_THICKNESS;
        const end = width.overallWidth / 2;
        const hub = shape.bossDiameter === undefined ? end : flange + (odd?.hubLength ?? HUB_LENGTH);
        const notchDepth =
            odd?.notchDepth ??
            (shape.bossDiameter === undefined ? NOTCH_DEPTH.hub : shape.pocketDiameter === undefined ? NOTCH_DEPTH.boss : NOTCH_DEPTH.pocketBoss);
        return { teeth, flange, hub, end, notchDepth };
    }
}

// Each page's pulleys, as it lists them: WCP's 12T SplineXS WCP-1017 and WCP-1018 are its older motor pinions, with
// longer teeth and no boss, so each configuration builds WCP-2576 and WCP-2577
const SPLINE_XS_PART_NUMBERS: [number, string, string][] = [
    [12, "WCP-2576", "WCP-2577"],
    [14, "WCP-1801", "WCP-1803"],
    [15, "WCP-2253", "WCP-2258"],
    [16, "WCP-1802", "WCP-1804"],
    [18, "WCP-1634", "WCP-1805"],
    [20, "WCP-2254", "WCP-2259"],
    [24, "WCP-2255", "WCP-2260"],
    [30, "WCP-2256", "WCP-2261"],
    [36, "WCP-2257", "WCP-2262"]
];
const HEX_PART_NUMBERS: [number, string, string][] = [
    [15, "WCP-1420", "WCP-0562"],
    [18, "WCP-0563", "WCP-0991"],
    [20, "WCP-1754", "WCP-1755"],
    [24, "WCP-0564", "WCP-0992"],
    [30, "WCP-0565", "WCP-0993"],
    [36, "WCP-0990", "WCP-0994"]
];

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

export const PULLEYS = new KeyMap<Key, Pulley>(
    keyOf,
    (
        [
            ["SPLINE_XS", SPLINE_XS_PART_NUMBERS],
            ["HEX_1_2", HEX_PART_NUMBERS]
        ] as const
    ).flatMap(([bore, rows]) =>
        rows.flatMap(([teeth, narrow, wide]) =>
            [new Pulley(bore, teeth, "MM_9", narrow), new Pulley(bore, teeth, "MM_15", wide)].map((pulley): [Key, Pulley] => [
                pulley.key,
                pulley
            ])
        )
    )
);

/** One configuration of the studio: its inputs' options, and the pulley it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly pulley: Pulley
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.pulley.name,
            vendor: VENDOR_NAMES.WCP,
            partNumber: this.pulley.partNumber,
            url: this.pulley.url,
            material: "Aluminum - 6061"
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "bore", "teeth", "width"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", PulleyVendor],
    bore: ["Bore", PulleyBore],
    teeth: ["Teeth", PulleyTeeth],
    width: ["Width", PulleyWidth]
};
// FRCDesign's most used: WCP's 24T, 9 mm wide, 1/2 in. hex pulley
export const DEFAULTS = ["WCP", "HEX_1_2", "T24", "MM_9"];

export const TABLE = new LookupTable(COLUMNS, PULLEYS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const SEAT_MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    pulley: new ConfiguredStudio({
        name: "pulley",
        feature: "libraryPulley",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Pulley",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    pulley: new KeyMap(
        keyOf,
        PULLEYS.items().map(([key, pulley]): [Key, Record_] => [key, new Record_(TABLE.shown(key), pulley)])
    )
};

// Where the studio was last released: `fs release pulleys` records it beside this file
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

function pulleyFields(pulley: Pulley): string {
    const shape = pulley.shape;
    const extents = pulley.extents;
    const optional = (key: string, value: number | undefined): Record<string, string> => (value === undefined ? {} : { [key]: mm(value) });
    return fields({
        teeth: number(pulley.teeth),
        hexBore: String(pulley.bore === "HEX_1_2"),
        teethHalfWidth: mm(extents.teeth),
        flangeHalfWidth: mm(extents.flange),
        hubHalfWidth: mm(extents.hub),
        halfWidth: mm(extents.end),
        flangeDiameter: mm(shape.flangeDiameter),
        flatDiameter: mm(shape.flatDiameter),
        flareAngle: `${number(shape.flareAngle)} * degree`,
        hubDiameter: mm(shape.hubDiameter),
        ...optional("bossDiameter", shape.bossDiameter),
        ...optional("pocketDiameter", shape.pocketDiameter),
        ...(shape.pocketDiameter === undefined
            ? {}
            : { webThickness: mm(WEB_THICKNESS), pocketFillet: mm(POCKET_FILLET) }),
        notchWidth: mm(NOTCH_WIDTH),
        notchDepth: mm(extents.notchDepth),
        textDiameter: mm(pyRound((shape.textInnerDiameter + shape.textOuterDiameter) / 2, 4)),
        textHeight: mm(pyRound((shape.textOuterDiameter - shape.textInnerDiameter) / 2, 4)),
        engravingDepth: mm(ENGRAVING_DEPTH),
        name: string(pulley.name),
        vendor: string(VENDOR_NAMES.WCP!),
        partNumber: string(pulley.partNumber)
    });
}

export const CONTENTS = [
    PulleyVendor,
    PulleyBore,
    PulleyTeeth,
    PulleyWidth,
    new Code(
        "/** What each vendor makes, by vendor, bore, teeth and width: each pulley's sizes and properties (see" +
            " pulleyTables.ts). */\nexport const PULLEYS = " +
            nested(
                PULLEYS.items().map(([key, pulley]): [Key, string] => [key, pulleyFields(pulley)]),
                [PulleyVendor, PulleyBore, PulleyTeeth, PulleyWidth]
            ) +
            ";"
    )
];

// FRCDesign's manifest

const meters = (millimeters: number): number => pyRound(millimeters / 1000, 9);

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/pulleys/pulleyTables.ts",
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
        vendors: PulleyVendor.values.map((id) => ({ id, name: PulleyVendor.names![id] })),
        pulleys: PULLEYS.items().map(([[vendor, bore, , width], pulley]) => ({
            vendor,
            bore,
            teeth: pulley.teeth,
            width,
            beltWidth: meters(WIDTHS[width!]!.belt),
            pitchDiameter: meters((pulley.teeth * 5) / Math.PI),
            flangeDiameter: meters(pulley.shape.flangeDiameter),
            overallWidth: meters(WIDTHS[width!]!.overallWidth),
            partNumber: pulley.partNumber,
            url: pulley.url
        }))
    };
}

export const EXPORTS = { "pulleys.gen.json": jsonDumps(manifest(), 2) + "\n" };
