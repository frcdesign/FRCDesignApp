/**
 * FRCDesign's library bearing hats, generated for FRCDesignApp: WCP's bearing retention plates, one for each of
 * FRCDesign's hand-made Bearing Retention Hat (WCP)'s records (in `vendor/frcdesign-hats.json`, which `npx tsx
 * featurescripts/bearingHats/hatTables.ts fetch` refreshes).
 *
 * The studio asks Vendor, then Size (the bearing's outer diameter it retains) and Centers (its mounting holes' centers),
 * each shown only where more than one is made with the choices before it (`LookupTable`).
 *
 * WCP publishes none of a plate's dimensions, so `SHAPE` is an estimate to confirm against FRCDesignLib's model: Robot
 * bearing's standard hat's outline, as thick as WCP-0328's listed 0.012 lb of 6061 makes it.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import * as library from "../../fs/src/cli/library.ts";
import { fsFields, type Key, keyOf, listInput, nested, partManifest, type PartRecord, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyFormatG, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const SNAPSHOT = join(FOLDER, "vendor", "frcdesign-hats.json");
export const LIBRARY_PART = "Bearing Retention Hat (WCP)";

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, [LIBRARY_PART]);
    process.exit();
}

export const INCH = 0.0254;

export const BearingHatVendor = vendorEnum("BearingHatVendor", ["WCP"]);
// By the bearing's outer diameter it retains
export const BearingHatSize = new Enum("BearingHatSize", ["OD_1_125", "OD_0_875"], { OD_1_125: "1.125 in", OD_0_875: "0.875 in" });
export const SIZES: Record<string, number> = { OD_1_125: 1.125, OD_0_875: 0.875 };
export const BearingHatCenters = new Enum("BearingHatCenters", ["IN_2", "IN_1_5", "IN_1_25"], {
    IN_2: "2 in",
    IN_1_5: "1.5 in",
    IN_1_25: "1.25 in"
});
export const CENTERS: Record<string, number> = { IN_2: 2.0, IN_1_5: 1.5, IN_1_25: 1.25 };

/** A plate's dimensions, in inches. Estimates: WCP publishes none (see the module's comment). */
export interface Shape {
    thickness: number;
    // Past the bearing's outer diameter, all round: its outline's radius about the bore
    rim: number;
    // Its mounting holes' lobes
    lobeRadius: number;
    // How far it reaches over the bearing's outer race, all round: its hole is the outer diameter less twice this
    overlap: number;
    // #10 free clearance
    holeDiameter: number;
}

export const SHAPE: Shape = { thickness: 0.09, rim: 0.125, lobeRadius: 0.25, overlap: 0.0625, holeDiameter: 0.201 };

// FRCDesign's Configuration options: `1.125" Bore, 2" C-C`
const OPTION = /^([\d.]+)" Bore, ([\d.]+)" C-C$/;

export class Hat {
    constructor(
        readonly size: string,
        readonly centers: string,
        readonly partNumber: string | null
    ) {}

    get outerDiameter(): number {
        return SIZES[this.size]!;
    }

    get name(): string {
        return `${pyFormatG(SIZES[this.size]!)}" OD Bearing Retention Plate (${pyFormatG(CENTERS[this.centers]!)}" C-C)`;
    }
}


/** Every plate FRCDesign's records name, by (vendor, size, centers). */
function catalog(): KeyMap<Key, Hat> {
    const byValue = new Map<number, string>([
        ...Object.entries(SIZES).map(([size, value]): [number, string] => [value, size]),
        ...Object.entries(CENTERS).map(([centers, value]): [number, string] => [value, centers])
    ]);
    const found = new KeyMap<Key, Hat>(keyOf);
    for (const record of library.records(library.load(definitionFiles(), SNAPSHOT)[LIBRARY_PART]!)) {
        const match = OPTION.exec(record.options.Configuration!);
        if (match === null) throw new Error(`Can't read ${jsonDumps(record)}`);
        const size = byValue.get(Number(match[1]))!;
        const centers = byValue.get(Number(match[2]))!;
        found.set(["WCP", size, centers], new Hat(size, centers, record.partNumber ?? null));
    }
    return found;
}

export const HATS = catalog();

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ implements PartRecord {
    constructor(
        readonly values: Record<string, string>,
        readonly hat: Hat
    ) {}

    get name(): string {
        return this.hat.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.hat.name,
            vendor: VENDORS.WCP.company,
            partNumber: this.hat.partNumber || undefined,
            material: "Aluminum - 6061"
        });
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "size", "centers"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", BearingHatVendor],
    size: ["Size", BearingHatSize],
    centers: ["Centers", BearingHatCenters]
};
export const SEAT_MATE_CONNECTOR = "mateConnector";
// The most used: the 1.125 in plate at 2 in centers
export const DEFAULTS = ["WCP", "OD_1_125", "IN_2"];

export const TABLE = new LookupTable(COLUMNS, HATS.keys());

export const STUDIOS = {
    bearingHat: new ConfiguredStudio({
        name: "bearingHat",
        feature: "libraryBearingHat",
        inputs: COLUMNS.map((id, index) => {
            const [name, enumeration] = ENUMS[id]!;
            return TABLE.input(listInput({ id, name, enumeration, default: DEFAULTS[index]! }));
        }),
        tab: "Bearing Hat",
        mateConnector: SEAT_MATE_CONNECTOR,
        topMateConnector: "topMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bearingHat: new KeyMap(
        keyOf,
        HATS.items().map(([key, hat]): [Key, Record_] => [key, new Record_(TABLE.shown(key), hat)])
    )
};

// Where the studio was last released: `fs parts bearingHats --release` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function hatFields(hat: Hat): string {
    return fsFields({
        outerDiameter: inch(hat.outerDiameter),
        centers: inch(CENTERS[hat.centers]!),
        thickness: inch(SHAPE.thickness),
        rim: inch(SHAPE.rim),
        lobeRadius: inch(SHAPE.lobeRadius),
        holeDiameter: inch(SHAPE.holeDiameter),
        innerDiameter: inch(hat.outerDiameter - 2 * SHAPE.overlap),
        name: string(hat.name),
        vendor: string(VENDORS.WCP.company),
        ...(hat.partNumber ? { partNumber: string(hat.partNumber) } : {})
    });
}

export const CONTENTS = [
    BearingHatVendor,
    BearingHatSize,
    BearingHatCenters,
    new Code(
        "/** What each vendor makes, by vendor, size and centers: each plate's sizes and properties. The sizes are" +
            " estimates (see hatTables.ts). */\nexport const BEARING_HATS = " +
            nested(
                HATS.items().map(([key, hat]): [Key, string] => [key, hatFields(hat)]),
                [BearingHatVendor, BearingHatSize, BearingHatCenters]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/bearingHats/hatTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(BearingHatVendor),
        hats: HATS.items().map(([[vendor, size, centers], hat]) => ({
            vendor,
            size,
            centers,
            outerDiameter: pyRound(hat.outerDiameter * INCH, 9),
            centerDistance: pyRound(CENTERS[centers!]! * INCH, 9),
            thickness: pyRound(SHAPE.thickness * INCH, 9),
            ...(hat.partNumber ? { partNumber: hat.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "bearingHats.gen.json": jsonDumps(manifest(), 2) + "\n" };
