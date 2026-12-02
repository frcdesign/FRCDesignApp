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
import { bodyCode, kitCode } from "./lib/blockGeometry.ts";
import { BLOCKS } from "./lib/kits/index.ts";

export const ElevatorBlockVendor = new Enum("ElevatorBlockVendor", ["WCP", "REV", "SDS", "TTB"], {
    WCP: "WCP",
    REV: "REV",
    SDS: "SDS",
    TTB: "ThriftyBot"
});

const POUND = 0.45359237;
/**
 * Each kit's weight as its vendor publishes it, in kilograms, by part number: WCP's Elevator Components page
 * (wcproducts.ca), REV's product pages, The Thrifty Bot's Sliding Elevator Bearing Block Kit page (one block of the kit,
 * with its hardware), and SDS's Billet Elevator Bearing Block page, by spacer. WCP publishes none for its plate bearing
 * block (WCP-1458), which weighs its volume at aluminum's density.
 */
function publishedMass(block: Block): number | undefined {
    const kilograms = publishedKilograms(block);
    return kilograms === undefined ? undefined : Math.round(kilograms * 1e6) / 1e6;
}

function publishedKilograms(block: Block): number | undefined {
    if (block.vendor === "SDS") return (block.choices.some((choice) => choice.id === "LONG") ? 0.26 : 0.25) * POUND;
    const pounds: Record<string, number> = {
        "WCP-2113": 0.248,
        "WCP-2115": 0.002,
        "WCP-0199": 0.31,
        "WCP-0897": 0.157,
        "WCP-0323": 0.092,
        "WCP-1810": 0.273,
        "WCP-2072": 0.237,
        "TTB-ELEV-SLIDE": 3 / 16
    };
    const grams: Record<string, number> = { "REV-20-2051": 26, "REV-21-2636": 33, "REV-21-2634": 86, "REV-21-2618": 100 };
    const partNumber = block.partNumber ?? "";
    if (partNumber in pounds) return pounds[partNumber]! * POUND;
    if (partNumber in grams) return grams[partNumber]! / 1000;
    return undefined;
}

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

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.block.name,
            vendor: ElevatorBlockVendor.names![this.block.vendor],
            ...(this.block.partNumber ? { partNumber: this.block.partNumber } : {})
        };
    }
}

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    elevatorBlock: new KeyMap(
        keyOf,
        CATALOG.items().map(([key, block]): [Key, Record_] => [key, new Record_(TABLE.shown(key), block)])
    )
};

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
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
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

// Each distinct body, written once: blocks share most of theirs between options
const BODIES = new Map<string, number>();
for (const block of BLOCKS) for (const body of block.kit.bodies) if (!BODIES.has(bodyCode(body))) BODIES.set(bodyCode(body), BODIES.size);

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
    new Code("/** Every kit's bodies, each once: `ELEVATOR_BLOCKS` refers to them by index. */\nconst BODIES = [\n    " + [...BODIES.keys()].join(",\n    ") + "\n];"),
    new Code(
        "/** What each vendor makes, by vendor, type and each input after: each kit's parts (see blockTables.ts). */\nexport const ELEVATOR_BLOCKS = " +
            (CATALOG.size
                ? nested(
                      CATALOG.items().map(([key, block]): [Key, string] => [key, kitCode(block.kit, block.name, block.partNumber, publishedMass(block), (body) => `BODIES[${BODIES.get(bodyCode(body))}]`)]),
                      COLUMNS.map((id) => ENUMS[id]![1])
                  )
                : "{}") +
            ";"
    )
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
            ...(block.partNumber ? { partNumber: block.partNumber } : {}),
            ...(publishedMass(block) === undefined ? {} : { mass: publishedMass(block) })
        }))
    };
}

export const EXPORTS = { "elevatorBlocks.gen.json": jsonDumps(manifest(), 2) + "\n" };
