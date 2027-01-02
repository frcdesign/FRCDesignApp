/**
 * Custom crush blocks, generated for FRCDesignApp: a printed or machined block that fills box tube so its bolts don't
 * crush it, in one Part Studio whose configuration sets every parameter. Run `npm run fs -- gen` after editing. Every part
 * is the Custom vendor's.
 */

import { type Combination, ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { colorText, standardColor } from "../color/colorTables.ts";

interface Tube {
    name: string;
    width: number;
    height: number;
    /**
     * MAXTube's inside, in inches: its half size, and the half width of the channel on each side it has between its hollow
     * corners, where they stand proud of its walls. Without it, a tube's inside is a rectangle set by Wall.
     */
    inside?: { x: number; y: number; channel?: number };
}

// MAXTube's are REV's STEP files' (frameTables.ts's REV_MAXTUBE profiles)
const TUBES: Record<string, Tube> = {
    TUBE_2X1: { name: "2 x 1 in", width: 2, height: 1 },
    TUBE_1X1: { name: "1 x 1 in", width: 1, height: 1 },
    TUBE_2X2: { name: "2 x 2 in", width: 2, height: 2 },
    MAXTUBE_2X1: { name: "2 x 1 in MAXTube Classic", width: 2, height: 1, inside: { x: 0.96, y: 0.375, channel: 0.1925 } },
    MAXTUBE_2X1_LIGHT: { name: "2 x 1 in MAXTube Classic Light", width: 2, height: 1, inside: { x: 0.96, y: 0.46, channel: 0.1925 } },
    MAXTUBE_1X1: { name: "1 x 1 in MAXTube Classic", width: 1, height: 1, inside: { x: 0.46, y: 0.46, channel: 0.1925 } },
    MAXTUBE_2X2: { name: "2 x 2 in MAXTube", width: 2, height: 2, inside: { x: 0.875, y: 0.875 } }
};
export const CrushBlockTube = new Enum(
    "CrushBlockTube",
    Object.keys(TUBES),
    Object.fromEntries(Object.entries(TUBES).map(([tube, { name }]) => [tube, name]))
);
const PLAIN_TUBES = Object.keys(TUBES).filter((tube) => TUBES[tube]!.inside === undefined);

const WALLS: Record<string, [name: string, inches: number]> = {
    WALL_1_8: ["1/8 in", 0.125],
    WALL_1_16: ["1/16 in", 0.0625],
    WALL_3_32: ["3/32 in", 0.09375],
    WALL_3_16: ["3/16 in", 0.1875],
    WALL_1_MM: ["1 mm", 1 / 25.4]
};
export const CrushBlockWall = new Enum("CrushBlockWall", [...Object.keys(WALLS), "CUSTOM"], {
    ...Object.fromEntries(Object.entries(WALLS).map(([wall, [name]]) => [wall, name])),
    CUSTOM: "Custom"
});

/** Which way through the tube the screw goes that the block slides onto. */
export const CrushBlockSlot = new Enum("CrushBlockSlot", ["NONE", "HEIGHT", "WIDTH"], {
    NONE: "None",
    HEIGHT: "Through height",
    WIDTH: "Through width"
});

export const CrushBlockMaterial = new Enum("CrushBlockMaterial", ["PLA", "PETG", "ABS", "ONYX", "ACETAL", "ALUMINUM"], {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ACETAL: "Acetal",
    ALUMINUM: "Aluminum"
});
/** The materials' names in Onshape, by the names of crushBlock.fs's. */
const MATERIAL_NAMES: Record<string, string> = {
    PLA: "PLA",
    PETG: "PETG",
    ABS: "ABS",
    ONYX: "Onyx",
    ACETAL: "Acetal",
    ALUMINUM: "Aluminum - 6061"
};

export const VENDOR = "Custom";

const list = (id: string, name: string, values: Enum, shownWhen?: Combination[]): Input =>
    new Input({
        id,
        name,
        parameter: id,
        options: values.values.map((value) => new Option({ id: value, name: values.names![value]!, value })),
        enumName: values.name,
        default: values.values[0],
        shownWhen
    });
const inches = (id: string, name: string, value: number, min: number, max: number, shownWhen?: Combination[]): Input =>
    new Input({ id, name, parameter: id, kind: "quantity", default: `${value} in`, min, max, unit: "in", shownWhen });

export const STUDIOS: Record<string, ConfiguredStudio> = {
    crushBlock: new ConfiguredStudio({
        name: "crushBlock",
        feature: "crushBlock",
        tab: `Crush Block (${VENDOR})`,
        inputs: [
            list("tube", "Tube", CrushBlockTube),
            list("wall", "Wall", CrushBlockWall, PLAIN_TUBES.map((tube) => ({ tube }))),
            inches("wallThickness", "Wall thickness", 0.125, 0.01, 0.45, PLAIN_TUBES.map((tube) => ({ tube, wall: "CUSTOM" }))),
            inches("length", "Length", 1, 0.1, 48),
            inches("firstHole", "First hole", 0.5, 0, 48),
            list("slot", "Slot", CrushBlockSlot),
            inches("clearance", "Clearance", 0.005, 0, 0.1),
            list("material", "Material", CrushBlockMaterial),
            new Input({ id: "color", name: "Color", parameter: "color", kind: "text", default: colorText(standardColor("PRINTED_GREEN")) })
        ],
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};

/** A crush block's record: any length for its tube, in its material. */
export interface CrushBlockRecord {
    values: Combination;
    name: string;
}

export const RECORDS: Record<string, CrushBlockRecord[]> = {
    crushBlock: CrushBlockTube.values.flatMap((tube) =>
        CrushBlockMaterial.values.map((material) => ({
            values: { tube, material },
            name: `${CrushBlockMaterial.names![material]} Crush Block, ${TUBES[tube]!.name} (${VENDOR})`
        }))
    )
};

// Where the studio was last released: `fs release crushBlocks` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const byValue = (doc: string, constant: string, values: Enum, texts: Record<string, string>): Code =>
    new Code(
        `/** ${doc} */\nexport const ${constant} = {\n` +
            values.values.map((value) => `    ${values.get(value)} : "${texts[value]}"`).join(",\n") +
            "\n};"
    );

function tubeFields({ width, height, inside }: Tube): string {
    const fields = [`"width" : ${inch(width)}`, `"height" : ${inch(height)}`];
    if (inside) fields.push(`"inside" : vector(${inside.x}, ${inside.y}) * inch`);
    if (inside?.channel) fields.push(`"channel" : ${inch(inside.channel)}`);
    return `{ ${fields.join(", ")} }`;
}

const byKey = (doc: string, constant: string, values: Enum, texts: Record<string, string>): Code =>
    new Code(
        `/** ${doc} */\nexport const ${constant} = {\n` +
            Object.entries(texts)
                .map(([value, text]) => `    ${values.get(value)} : ${text}`)
                .join(",\n") +
            "\n};"
    );

export const CONTENTS = [
    CrushBlockTube,
    CrushBlockWall,
    CrushBlockSlot,
    CrushBlockMaterial,
    byKey(
        "Each tube's outside, and MAXTube's inside from its center, with half the width of the channels between its corners.",
        "CRUSH_BLOCK_TUBES",
        CrushBlockTube,
        Object.fromEntries(Object.entries(TUBES).map(([id, tube]) => [id, tubeFields(tube)]))
    ),
    byKey(
        "Each wall, but for the one typed in.",
        "CRUSH_BLOCK_WALLS",
        CrushBlockWall,
        Object.fromEntries(Object.entries(WALLS).map(([id, [, thickness]]) => [id, inch(thickness)]))
    ),
    byValue("Each tube as a crush block's name says it.", "CRUSH_BLOCK_TUBE_NAMES", CrushBlockTube, CrushBlockTube.names!),
    byValue("Each material as a crush block's name says it.", "CRUSH_BLOCK_MATERIAL_NAMES", CrushBlockMaterial, CrushBlockMaterial.names!),
    new Code(`/** Every crush block's vendor. */\nexport const CRUSH_BLOCK_VENDOR = "${VENDOR}";`)
];

export const EXPORTS = {
    "crushBlocks.gen.json":
        jsonDumps(
            {
                source: "featurescripts/crushBlocks/crushBlockTables.ts",
                studios: Object.fromEntries(
                    Object.entries(STUDIOS).map(([name, studio]) => [
                        name,
                        {
                            ...studio.manifest(),
                            location: LOCATIONS[name] ?? null,
                            records: RECORDS[name]!.map((record) => ({
                                ...record,
                                vendor: VENDOR,
                                material: MATERIAL_NAMES[record.values.material!]
                            }))
                        }
                    ])
                )
            },
            2
        ) + "\n"
};
