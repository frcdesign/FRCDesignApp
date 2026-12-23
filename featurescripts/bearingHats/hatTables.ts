/**
 * FRCDesign's library bearing hats, generated for FRCDesignApp: every bearing retention and mount plate WCP, The Thrifty
 * Bot, AndyMark and REV sell (`vendor/store-hats.json`), each measured from its vendor's STEP file in `vendor/`.
 *
 * The studio asks Vendor, Type, Style, Bearing size and Center to center, each shown only where more than one is made
 * with the choices before it (`LookupTable`).
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const INCH = 0.0254;

const productPage = productPages(definitionFiles(), dirname(dirname(modulePath(import.meta.url))));

export const BearingHatVendor = new Enum("BearingHatVendor", ["WCP", "THRIFTYBOT", "ANDYMARK", "REV"], {
    WCP: "WCP",
    THRIFTYBOT: "ThriftyBot",
    ANDYMARK: "AndyMark",
    REV: "REV"
});
const VENDOR_NAMES: Record<string, string> = {
    WCP: "West Coast Products",
    THRIFTYBOT: "The Thrifty Bot",
    ANDYMARK: "AndyMark",
    REV: "REV Robotics"
};
// A retention plate holds a bearing's flange against what it's pressed into; a mount plate is what it's pressed into
export const BearingHatType = new Enum("BearingHatType", ["RETENTION", "MOUNT"], { RETENTION: "Retention", MOUNT: "Mount" });
// Where the bearing sits: between its mounting holes, or past them
export const BearingHatStyle = new Enum("BearingHatStyle", ["CENTER", "END"], { CENTER: "Center", END: "End" });
// By the bearing's outer diameter it takes
export const BearingHatSize = new Enum("BearingHatSize", ["OD_1_125", "OD_0_875"], { OD_1_125: "1.125 in", OD_0_875: "0.875 in" });
export const SIZES: Record<string, number> = { OD_1_125: 1.125, OD_0_875: 0.875 };
// Its mounting holes' spacing
export const BearingHatCenters = new Enum("BearingHatCenters", ["IN_2", "IN_1_5", "IN_1_25", "IN_1", "IN_0_5"], {
    IN_2: "2 in",
    IN_1_5: "1.5 in",
    IN_1_25: "1.25 in",
    IN_1: "1 in",
    IN_0_5: "0.5 in"
});
export const CENTERS: Record<string, number> = { IN_2: 2.0, IN_1_5: 1.5, IN_1_25: 1.25, IN_1: 1, IN_0_5: 0.5 };

/** A mounting hole: its distance along X from the bore's center. */
export interface Hole {
    x: number;
    // Round it, in the outline
    lobe: boolean;
    // Robot bearing retention's screws go through it; AndyMark's inner holes are spares
    screw: boolean;
}

/** A plate's dimensions, in inches, measured from its STEP file. */
export interface Shape {
    thickness: number;
    // Past the bearing's outer diameter, all round: its outline's radius about the bore
    rim: number;
    // Round each lobed hole
    lobeRadius: number;
    holeDiameter: number;
    // A tapped hole's thread; its diameter is the tap drill's
    thread?: string;
    // Each hole runs this far outward along X, as a slot
    slot?: number;
    // Through
    boreDiameter: number;
    // From the face it sits on, for the bearing's flange
    counterbore?: { diameter: number; depth: number };
    // An outline of these rounded corners, joined by tangents, counter-clockwise, in place of the bore's and lobes'
    corners?: readonly { x: number; y: number; radius: number }[];
}

export type Material = "ALUMINUM" | "NYLON";
export type Appearance = "LIGHT_GRAY" | "BLACK";

export class Hat {
    constructor(
        readonly key: Key,
        readonly name: string,
        readonly partNumber: string,
        readonly shape: Shape,
        readonly holes: readonly Hole[],
        readonly material: Material = "ALUMINUM",
        readonly appearance: Appearance = "LIGHT_GRAY"
    ) {}

    get vendor(): string {
        return this.key[0]!;
    }

    get url(): string {
        const url = productPage(this.vendor, this.partNumber);
        if (!url) throw new Error(`${this.vendor}'s store doesn't list ${this.partNumber}.`);
        return url;
    }

    get type(): string {
        return this.key[1]!;
    }

    get style(): string {
        return this.key[2]!;
    }

    get outerDiameter(): number {
        return SIZES[this.key[3]!]!;
    }

    get centers(): number {
        return CENTERS[this.key[4]!]!;
    }
}

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

const centerHoles = (centers: number): Hole[] => [
    { x: -centers / 2, lobe: true, screw: true },
    { x: centers / 2, lobe: true, screw: true }
];
// Both to one side of the bore, the far one lobed
const endHoles = (near: number, far: number): Hole[] => [
    { x: near, lobe: false, screw: true },
    { x: far, lobe: true, screw: true }
];
const od = (size: string): number => SIZES[size]!;
const sizeName = (size: string): string => (size === "OD_1_125" ? '1.125"' : '0.875"');
// The flange each bearing size's plates are counterbored for
const FLANGE: Record<string, number> = { OD_1_125: 1.25, OD_0_875: 1.0 };

/** Every plate made, by (vendor, type, style, size, centers), as its STEP file has it. */
function catalog(): KeyMap<Key, Hat> {
    const found = new KeyMap<Key, Hat>(keyOf);
    const add = (hat: Hat) => found.set(hat.key, hat);

    // WCP's retention plates: 3 mm thick, counterbored 1/16 in for the flange (vendor/WCP-0327.step and the rest)
    const wcpRetention = (size: string, centers: string, partNumber: string) =>
        add(
            new Hat(
                ["WCP", "RETENTION", "CENTER", size, centers],
                `${sizeName(size)} OD Bearing Retention Plate (${CENTERS[centers]}" C-C)`,
                partNumber,
                {
                    thickness: 0.1181,
                    rim: 0.125,
                    lobeRadius: 0.25,
                    holeDiameter: 0.196,
                    boreDiameter: od(size),
                    counterbore: { diameter: FLANGE[size]!, depth: 0.0625 }
                },
                centerHoles(CENTERS[centers]!)
            )
        );
    wcpRetention("OD_0_875", "IN_1_25", "WCP-0487");
    wcpRetention("OD_0_875", "IN_2", "WCP-0327");
    wcpRetention("OD_1_125", "IN_1_5", "WCP-0488");
    wcpRetention("OD_1_125", "IN_2", "WCP-0328");

    // WCP's roller plates: the bearing presses into them, with #10-32 tapped holes (vendor/WCP-0104.step and the rest)
    const wcpRoller = (size: string, style: string, centers: string, holes: Hole[], partNumber: string) => {
        const large = size === "OD_1_125";
        add(
            new Hat(
                ["WCP", "MOUNT", style, size, centers],
                `${sizeName(size)} OD Bearing Roller ${style === "CENTER" ? "Center" : "End"} Plate`,
                partNumber,
                {
                    thickness: large ? 0.25 : 0.2362,
                    rim: 0.125,
                    lobeRadius: large ? 0.25 : 0.1875,
                    holeDiameter: 0.159,
                    thread: "#10-32",
                    boreDiameter: od(size)
                },
                holes
            )
        );
    };
    wcpRoller("OD_0_875", "CENTER", "IN_2", centerHoles(2), "WCP-0105");
    wcpRoller("OD_0_875", "END", "IN_0_5", endHoles(1, 1.5), "WCP-0104");
    wcpRoller("OD_1_125", "CENTER", "IN_2", centerHoles(2), "WCP-0476");
    wcpRoller("OD_1_125", "END", "IN_1", endHoles(1, 2), "WCP-0475");

    // TTB's, anodized black (vendor/TTB-0059.stp, vendor/TTB-0101.stp)
    const ttb = { thickness: 0.125, rim: 0.1255, boreDiameter: 1.126, counterbore: { diameter: 1.235, depth: 0.065 } };
    add(
        new Hat(
            ["THRIFTYBOT", "RETENTION", "CENTER", "OD_1_125", "IN_2"],
            '1.125" OD Bearing Retention Hat (2" C-C)',
            "TTB-0059",
            { ...ttb, lobeRadius: 0.2205, holeDiameter: 0.191 },
            centerHoles(2),
            "ALUMINUM",
            "BLACK"
        )
    );
    add(
        new Hat(
            ["THRIFTYBOT", "RETENTION", "END", "OD_1_125", "IN_0_5"],
            '1.125" OD Inline Bearing Hat',
            "TTB-0101",
            { ...ttb, lobeRadius: 0.181, holeDiameter: 0.1969 },
            endHoles(1, 1.5),
            "ALUMINUM",
            "BLACK"
        )
    );

    // AndyMark's: symmetric ones have spare holes 1.414 in apart inside their 2 in ones (vendor/am-5273a.step and the rest)
    const amSymmetric = (size: string, type: string, partNumber: string) =>
        add(
            new Hat(
                ["ANDYMARK", type, "CENTER", size, "IN_2"],
                `${sizeName(size)} OD Bearing Symmetric ${type === "MOUNT" ? "Mount" : "Retention"} Plate`,
                partNumber,
                {
                    thickness: type === "MOUNT" ? 0.25 : 0.125,
                    rim: 0.125,
                    lobeRadius: 0.25,
                    holeDiameter: 0.196,
                    boreDiameter: od(size),
                    counterbore: { diameter: FLANGE[size]!, depth: 0.0625 }
                },
                [
                    ...centerHoles(2),
                    { x: -Math.SQRT1_2, lobe: false, screw: false },
                    { x: Math.SQRT1_2, lobe: false, screw: false }
                ]
            )
        );
    const amInline = (size: string, partNumber: string) =>
        add(
            new Hat(
                ["ANDYMARK", "RETENTION", "END", size, "IN_0_5"],
                `${sizeName(size)} OD Bearing Inline Retention Plate`,
                partNumber,
                {
                    thickness: 0.125,
                    rim: 0.125,
                    lobeRadius: 0.25,
                    holeDiameter: 0.196,
                    boreDiameter: od(size),
                    counterbore: { diameter: FLANGE[size]!, depth: 0.0625 }
                },
                endHoles(1, 1.5)
            )
        );
    amSymmetric("OD_0_875", "RETENTION", "am-5669");
    amSymmetric("OD_1_125", "RETENTION", "am-5273a");
    amSymmetric("OD_0_875", "MOUNT", "am-5671");
    amSymmetric("OD_1_125", "MOUNT", "am-5670");
    amInline("OD_0_875", "am-5668");
    amInline("OD_1_125", "am-5667");

    // REV's, glass-filled nylon, a diamond with slotted holes for mounting at an angle (vendor/REV-21-2286.step)
    const corner = (x: number, y: number) => ({ x, y, radius: 0.0625 });
    add(
        new Hat(
            ["REV", "RETENTION", "CENTER", "OD_1_125", "IN_2"],
            "Bearing Retaining Plate",
            "REV-21-2286",
            {
                thickness: 0.125,
                rim: 0,
                lobeRadius: 0,
                holeDiameter: 0.1969,
                slot: 0.118,
                boreDiameter: 1.1254,
                counterbore: { diameter: 1.25, depth: 0.0625 },
                corners: [
                    corner(1.243, -0.0719),
                    corner(1.243, 0.0719),
                    corner(0.1855, 0.6875),
                    corner(-0.1855, 0.6875),
                    corner(-1.243, 0.0719),
                    corner(-1.243, -0.0719),
                    corner(-0.1855, -0.6875),
                    corner(0.1855, -0.6875)
                ]
            },
            [
                { x: -1, lobe: false, screw: true },
                { x: 1, lobe: false, screw: true }
            ],
            "NYLON",
            "BLACK"
        )
    );
    return found;
}

export const HATS = catalog();

const MATERIAL_NAMES: Record<Material, string> = { ALUMINUM: "Aluminum - 6061", NYLON: "Nylon 6/6" };

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly hat: Hat,
        /** The inputs its configuration hides, each the one option it's made in, for FRCDesignApp's list to show. */
        readonly locked: Record<string, string> = {}
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            ...(Object.keys(this.locked).length ? { locked: this.locked } : {}),
            name: this.hat.name,
            vendor: VENDOR_NAMES[this.hat.vendor],
            partNumber: this.hat.partNumber,
            url: this.hat.url,
            material: MATERIAL_NAMES[this.hat.material]
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "plateType", "style", "size", "centers"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", BearingHatVendor],
    plateType: ["Type", BearingHatType],
    style: ["Style", BearingHatStyle],
    size: ["Bearing size", BearingHatSize],
    centers: ["Center to center", BearingHatCenters]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// The most used: WCP's 1.125 in retention plate at 2 in centers
export const DEFAULTS = ["WCP", "RETENTION", "CENTER", "OD_1_125", "IN_2"];

export const TABLE = new LookupTable(COLUMNS, HATS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    bearingHat: new ConfiguredStudio({
        name: "bearingHat",
        feature: "libraryBearingHat",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Bearing Hat",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bearingHat: new KeyMap(
        keyOf,
        HATS.items().map(([key, hat]): [Key, Record_] => [key, new Record_(TABLE.shown(key), hat, TABLE.locked(key))])
    )
};

// Where the studio was last released: `fs parts bearingHats --release` records it beside this file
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

const THREADS: Record<string, Record<string, string>> = {
    // As std's hole tables name them (core/tappedHole.fs)
    "#10-32": { size: string("#10"), pitch: string("32 tpi"), majorDiameter: inch(0.19) }
};

function hatFields(hat: Hat): string {
    const shape = hat.shape;
    const holes = hat.holes.map((hole) => `{ "x" : ${inch(hole.x)}, "lobe" : ${hole.lobe}, "screw" : ${hole.screw} }`).join(", ");
    const corners = shape.corners?.map(
        (corner) => `{ "location" : vector(${inch(corner.x)}, ${inch(corner.y)}), "radius" : ${inch(corner.radius)} }`
    );
    return fields({
        outerDiameter: inch(hat.outerDiameter),
        centers: inch(hat.centers),
        holes: `[${holes}]`,
        thickness: inch(shape.thickness),
        rim: inch(shape.rim),
        lobeRadius: inch(shape.lobeRadius),
        holeDiameter: inch(shape.holeDiameter),
        ...(shape.thread ? { thread: fields(THREADS[shape.thread]!) } : {}),
        ...(shape.slot ? { slot: inch(shape.slot) } : {}),
        boreDiameter: inch(shape.boreDiameter),
        ...(shape.counterbore
            ? { counterboreDiameter: inch(shape.counterbore.diameter), counterboreDepth: inch(shape.counterbore.depth) }
            : {}),
        ...(corners ? { corners: `[${corners.join(", ")}]` } : {}),
        name: string(hat.name),
        vendor: string(VENDOR_NAMES[hat.vendor]!),
        partNumber: string(hat.partNumber),
        url: string(hat.url),
        material: string(hat.material),
        appearance: string(hat.appearance)
    });
}

export const CONTENTS = [
    BearingHatVendor,
    BearingHatType,
    BearingHatStyle,
    BearingHatSize,
    BearingHatCenters,
    new Code(
        "/** What each vendor makes, by vendor, type, style, size and centers: each plate's sizes and properties, from" +
            " its STEP file. */\nexport const BEARING_HATS = " +
            nested(
                HATS.items().map(([key, hat]): [Key, string] => [key, hatFields(hat)]),
                [BearingHatVendor, BearingHatType, BearingHatStyle, BearingHatSize, BearingHatCenters]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/bearingHats/hatTables.ts",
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
        vendors: BearingHatVendor.values.map((id) => ({ id, name: BearingHatVendor.names![id] })),
        hats: HATS.items().map(([[vendor, type, style, size, centers], hat]) => ({
            vendor,
            type,
            style,
            size,
            centers,
            outerDiameter: pyRound(hat.outerDiameter * INCH, 9),
            centerDistance: pyRound(hat.centers * INCH, 9),
            thickness: pyRound(hat.shape.thickness * INCH, 9),
            partNumber: hat.partNumber
        }))
    };
}

export const EXPORTS = { "bearingHats.gen.json": jsonDumps(manifest(), 2) + "\n" };
