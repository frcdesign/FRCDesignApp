/**
 * FRCDesign's library elevator blocks, generated for FRCDesignApp: each vendor's bearing blocks, built whole: the
 * vendor's own parts, modeled from its STEP files, with the bearings and screws in its kit.
 *
 * Each block is in `lib/kits/<blockKey>.ts`, in `lib/blockGeometry.ts`'s terms. The studio asks Vendor, Type, then every
 * input the blocks declare (`Block.choices`), each shown only where more than one of its options is made with the
 * choices before it (`LookupTable`). A block without an input has its `NONE` option, which is never shown.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import type { Block } from "./lib/block.ts";
import type { Material } from "./lib/blockGeometry.ts";
import { KitWriter } from "./lib/kitCode.ts";
import { BLOCKS } from "./lib/kits/index.ts";

export const ElevatorBlockVendor = new Enum("ElevatorBlockVendor", ["WCP", "REV", "SDS", "TTB"], {
    WCP: "WCP",
    REV: "REV",
    SDS: "SDS",
    TTB: "ThriftyBot"
});

const POUND = 0.45359237;
/**
 * Each kit's weight as its vendor publishes it, in kilograms, for the configuration it's sold as: WCP's Elevator
 * Components page (wcproducts.ca), REV's product pages, The Thrifty Bot's Sliding Elevator Bearing Block Kit page (one
 * block of the kit, with its hardware), and SDS's Billet Elevator Bearing Block page. Each is its configuration's mass
 * override (`SOLD_AS`); a configuration without one weighs what its own parts do (`buildKit`).
 */
export const PUBLISHED_WEIGHTS: Record<string, number> = {
    "WCP-2113": 0.248 * POUND,
    "WCP-2115": 0.002 * POUND,
    "WCP-0199": 0.31 * POUND,
    // Its store listing's 88 g. The Elevator Components table's 0.157 lb (71 g) can't hold its parts: its dowel pin and
    // WCP's published weights for its bearings and shoulder bolts are 53 g, leaving 18 g for a block of 34 g
    "WCP-0897": 0.088,
    "WCP-0323": 0.092 * POUND,
    "WCP-1810": 0.273 * POUND,
    "WCP-2072": 0.237 * POUND,
    "TTB-ELEV-SLIDE": (3 / 16) * POUND,
    "REV-20-2051": 0.026,
    "REV-21-2636": 0.033,
    "REV-21-2634": 0.086,
    "REV-21-2618": 0.1,
    // Short spacer, then long
    SDS: 0.25 * POUND,
    "SDS-LONG": 0.26 * POUND
};

// Each material's name, as robotProperties.fs's
/** The configuration each published weight is for, by its name: the kit as it's sold. */
export const SOLD_AS: Record<string, string> = {
    "Elevator Belt-in-Tube Block (No Pulley, Custom Hardstops)": "WCP-2113",
    '#10-32 x .156" L Alignment Pin (Steel, Black Oxide)': "WCP-2115",
    "Elevator Bearing Block - Inline (3/4 in Bearings)": "WCP-0199",
    "Elevator Bearing Block - Inline Clamping (WCP)": "WCP-0897",
    "Elevator Bearing Block - Clamping (WCP)": "WCP-0323",
    // Each kit has both spacers' lengths
    "Elevator Corner Bearing Block (Built-in Tube Plug, Long Spacers)": "WCP-1810",
    "Elevator Corner Bearing Block (Built-in Tube Plug, Short Spacers)": "WCP-1810",
    "Elevator Corner Bearing Block (Long Spacers)": "WCP-2072",
    "Elevator Corner Bearing Block (Short Spacers)": "WCP-2072",
    "Elevator Bearing Block (Short Spacers)": "SDS",
    "Elevator Bearing Block (Long Spacers)": "SDS-LONG",
    "Sliding Elevator Bearing Block V2": "TTB-ELEV-SLIDE",
    "Elevator Bearing Block (REV)": "REV-20-2051",
    "Elevator Bearing Block - Clamping (REV)": "REV-21-2636",
    "Elevator Bearing Block - MAXLift Face-Mount (REV)": "REV-21-2634",
    "Elevator Bearing Block - MAXLift End-Mount (REV)": "REV-21-2618"
};

const MATERIAL_NAMES: Record<Material, string> = {
    ALUMINUM: "Aluminum - 6061",
    STEEL: "Steel",
    PLASTIC: "Onyx",
    NYLON: "Nylon 6/6",
    ACETAL: "Acetal"
};

const NONE = "NONE";
const pascal = (id: string) => id[0]!.toUpperCase() + id.slice(1);

/** Each input after Vendor: its id, label and options in the order first declared. */
function inputsOf(blocks: readonly Block[]): { id: string; name: string; options: Map<string, string> }[] {
    const inputs = new Map<string, { id: string; name: string; options: Map<string, string> }>();
    inputs.set("blockType", { id: "blockType", name: "Type", options: new Map() });
    for (const block of blocks) {
        inputs.get("blockType")!.options.set(block.blockType.id, block.blockType.name);
        for (const choice of block.choices) {
            if (choice.input === "vendor" || choice.input === "blockType") throw new Error(`${block.name} declares ${choice.input} as a choice`);
            if (!inputs.has(choice.input)) inputs.set(choice.input, { id: choice.input, name: choice.inputName, options: new Map() });
            const input = inputs.get(choice.input)!;
            if (input.name !== choice.inputName) throw new Error(`${choice.input} is "${input.name}" and "${choice.inputName}"`);
            const name = input.options.get(choice.id);
            if (name !== undefined && name !== choice.name) throw new Error(`${choice.input}=${choice.id} is "${name}" and "${choice.name}"`);
            input.options.set(choice.id, choice.name);
        }
    }
    return [...inputs.values()];
}

const INPUTS = inputsOf(BLOCKS);
export const COLUMNS = ["vendor", ...INPUTS.map((input) => input.id)];
const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", ElevatorBlockVendor],
    ...Object.fromEntries(
        INPUTS.map((input) => {
            const values = [...input.options.keys()];
            const names = Object.fromEntries(input.options);
            if (input.id !== "blockType" && BLOCKS.some((block) => !block.choices.some((choice) => choice.input === input.id))) {
                values.push(NONE);
                names[NONE] = "None";
            }
            return [input.id, [input.name, new Enum(input.id === "blockType" ? "ElevatorBlockType" : `ElevatorBlock${pascal(input.id)}`, values, names)]];
        })
    )
};

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const blockKey = (block: Block): Key => [
    block.vendor,
    block.blockType.id,
    ...INPUTS.slice(1).map((input) => block.choices.find((choice) => choice.input === input.id)?.id ?? NONE)
];

const CATALOG = new KeyMap<Key, Block>(keyOf);
for (const block of BLOCKS) {
    if (CATALOG.has(blockKey(block))) throw new Error(`Two blocks are ${blockKey(block).join(", ")}`);
    CATALOG.set(blockKey(block), block);
}
for (const [name, key] of Object.entries(SOLD_AS)) {
    if (!BLOCKS.some((block) => block.name === name)) throw new Error(`No block is ${name}`);
    if (PUBLISHED_WEIGHTS[key] === undefined) throw new Error(`${name}'s published weight, ${key}, isn't listed`);
}
export const TABLE = new LookupTable(COLUMNS, CATALOG.keys());

// The first block listed is the default. An input it lacks defaults to its first option: `resolve` takes `NONE` for a
// block without it, its only option there
export const DEFAULTS = BLOCKS.length
    ? blockKey(BLOCKS[0]!).map((value, index) => (value === NONE ? ENUMS[COLUMNS[index]!]![1].values[0]! : value))
    : [];

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    elevatorBlock: new ConfiguredStudio({
        name: "elevatorBlock",
        feature: "libraryElevatorBlock",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Elevator Block",
        mateConnector: "mateConnector"
    })
};

class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly block: Block
    ) {}

    manifest(): { values: Record<string, string>; name: string; vendor: string; partNumber?: string; material: string } {
        return {
            values: this.values,
            name: this.block.name,
            vendor: ElevatorBlockVendor.names![this.block.vendor]!,
            ...(this.block.partNumber ? { partNumber: this.block.partNumber } : {}),
            material: MATERIAL_NAMES[this.block.kit.bodies[0]!.material]
        };
    }
}

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    elevatorBlock: new KeyMap(
        keyOf,
        CATALOG.items().map(([key, block]): [Key, Record_] => [key, new Record_(TABLE.shown(key), block)])
    )
};

/** What FRCDesign's manifest says of each configuration. */
export const MANIFEST_RECORDS = RECORDS.elevatorBlock!.values().map((record) => record.manifest());

export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function nested(entries: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of entries) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const lines = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1].replaceAll("\n", `\n${pad}    `) : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + lines.join(",\n") + `\n${pad}}`;
}

const predicate =
    "/** The feature's parameters: an enum per input of its configuration. */\nexport predicate elevatorBlockPredicate(definition is map)\n{\n" +
    COLUMNS.map((id) => {
        const [name, enumeration] = ENUMS[id]!;
        return `    annotation { "Name" : ${string(name)}, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }\n    definition.${id} is ${enumeration.name};\n`;
    }).join("\n") +
    "}";

const WRITER = new KitWriter();
const KITS = CATALOG.size
    ? nested(
          CATALOG.items().map(([key, block]): [Key, string] => [
              key,
              WRITER.kit(block.kit, {
                  name: block.name,
                  vendor: ElevatorBlockVendor.names![block.vendor]!,
                  ...(block.partNumber ? { partNumber: block.partNumber } : {}),
                  ...(SOLD_AS[block.name] ? { mass: PUBLISHED_WEIGHTS[SOLD_AS[block.name]!] } : {})
              })
          ]),
          COLUMNS.map((id) => ENUMS[id]![1])
      )
    : "{}";

export const CONTENTS = [
    new Import("bearings/bearingTables.gen.fs"),
    new Import("fasteners/fastenerTables.gen.fs"),
    new Import("pulleys/pulleyTables.gen.fs"),
    ...COLUMNS.map((id) => ENUMS[id]![1]),
    new Code(predicate),
    new Code(
        "/** The feature's parameters, in the order `ELEVATOR_BLOCKS` is nested by. */\nexport const ELEVATOR_BLOCK_INPUTS = [" +
            COLUMNS.map(string).join(", ") +
            "];"
    ),
    new Code("/** Every kit's steps, each once, in inches: `BODIES` refers to them by index (see lib/kitCode.ts). */\nexport const ELEVATOR_BLOCK_STEPS = " + WRITER.stepsCode() + ";"),
    new Code("/** Every kit's pieces, each once: `ELEVATOR_BLOCKS` refers to them by index. */\nconst BODIES = " + WRITER.bodiesCode() + ";"),
    new Code("/** What each vendor makes, by vendor, type and each input after: each kit's parts (see blockTables.ts). */\nexport const ELEVATOR_BLOCKS = " + KITS + ";")
];

// FRCDesign's manifest

export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/elevatorBlocks/blockTables.ts",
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
        vendors: ElevatorBlockVendor.values.map((id) => ({ id, name: ElevatorBlockVendor.names![id] })),
        elevatorBlocks: CATALOG.items().map(([key, block]) => ({
            ...Object.fromEntries(COLUMNS.map((id, index) => [id, key[index]])),
            ...(block.partNumber ? { partNumber: block.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "elevatorBlocks.gen.json": jsonDumps(manifest(), 2) + "\n" };
