/**
 * FRCDesign's block elevator blocks, generated for FRCDesignApp: WCP's elevator bearing blocks and belt-in-tube block,
 * simplified to their outlines, rollers, pulley and mounting holes. blockElevatorBlock.fs holds their sizes.
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

interface Block {
    /** FRCDesignLib's block document's name for it, which other tools pick it by. */
    option: string;
    name: string;
    url?: string;
    color: "LIGHT_GRAY" | "BLACK";
}

/** Each block, in the block document's order; the first is the default. */
export const BLOCKS: Record<string, Block> = {
    CORNER: {
        option: "Corner Bearing Block",
        name: "Elevator Corner Bearing Block (Block)",
        url: "https://wcproducts.com/products/wcp-2072",
        color: "LIGHT_GRAY"
    },
    CORNER_TUBE_PLUG: {
        option: "Corner Bearing Block Tube Plug",
        name: "Elevator Corner Bearing Block with Tube Plug (Block)",
        url: "https://wcproducts.com/products/wcp-1810",
        color: "LIGHT_GRAY"
    },
    CORNER_BELT_IN_TUBE: {
        option: "Corner Bearing Block + BIT Block",
        name: "Elevator Corner Bearing Block + Belt-in-Tube Block (Block)",
        color: "LIGHT_GRAY"
    },
    BELT_IN_TUBE: {
        option: "Belt-In-Tube Block",
        name: "Elevator Belt-in-Tube Block (Block)",
        url: "https://wcproducts.com/products/wcp-2113",
        color: "LIGHT_GRAY"
    },
    INLINE: {
        option: "Inline Bearing Block",
        name: "Elevator Inline Bearing Block (Block)",
        url: "https://wcproducts.com/products/wcp-0199",
        color: "BLACK"
    }
};

export const BlockElevatorBlockType = new Enum(
    "BlockElevatorBlockType",
    Object.keys(BLOCKS),
    Object.fromEntries(Object.entries(BLOCKS).map(([id, block]) => [id, block.option]))
);

export const MOUNT_MATE_CONNECTOR = "mateConnector";

export const STUDIOS = {
    elevatorBlock: new ConfiguredStudio({
        name: "elevatorBlock",
        feature: "blockElevatorBlock",
        inputs: [
            new Input({
                id: "blockType",
                name: "Block Type",
                parameter: "blockType",
                options: Object.entries(BLOCKS).map(([id, block]) => new Option({ id, name: block.option, value: id })),
                enumName: BlockElevatorBlockType.name,
                default: "CORNER"
            })
        ],
        tab: "Block Elevator Block",
        mateConnector: MOUNT_MATE_CONNECTOR
    })
};

export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function blockFields(block: Block): string {
    const url = block.url === undefined ? "" : `"url" : ${string(block.url)}, `;
    return `{ "name" : ${string(block.name)}, ${url}"color" : ${string(block.color)} }`;
}

const properties = Object.entries(BLOCKS).map(([id, block]) => `    ${BlockElevatorBlockType.get(id)} : ${blockFields(block)}`);

export const CONTENTS = [
    BlockElevatorBlockType,
    new Code(`/** Each block's part name, product page and main color. */\nexport const BLOCK_ELEVATOR_BLOCKS = {\n${properties.join(",\n")}\n};`)
];

/** The part set's manifest: its studios, and where each was last released. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockElevatorBlocks/blockElevatorBlockTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }])
        )
    };
}

export const EXPORTS = { "blockElevatorBlocks.gen.json": jsonDumps(manifest(), 2) + "\n" };
