FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from blockElevatorBlockTables.ts by `fs gen` -- DO NOT EDIT */

export enum BlockElevatorBlockType
{
    annotation { "Name" : "Corner Bearing Block" }
    CORNER,
    annotation { "Name" : "Corner Bearing Block Tube Plug" }
    CORNER_TUBE_PLUG,
    annotation { "Name" : "Corner Bearing Block + BIT Block" }
    CORNER_BELT_IN_TUBE,
    annotation { "Name" : "Belt-In-Tube Block" }
    BELT_IN_TUBE,
    annotation { "Name" : "Inline Bearing Block" }
    INLINE
}

/** Each block's part name, product page and main color. */
export const BLOCK_ELEVATOR_BLOCKS = {
    BlockElevatorBlockType.CORNER : { "name" : "Elevator Corner Bearing Block (Block)", "url" : "https://wcproducts.com/products/wcp-2072", "color" : "LIGHT_GRAY" },
    BlockElevatorBlockType.CORNER_TUBE_PLUG : { "name" : "Elevator Corner Bearing Block with Tube Plug (Block)", "url" : "https://wcproducts.com/products/wcp-1810", "color" : "LIGHT_GRAY" },
    BlockElevatorBlockType.CORNER_BELT_IN_TUBE : { "name" : "Elevator Corner Bearing Block + Belt-in-Tube Block (Block)", "color" : "LIGHT_GRAY" },
    BlockElevatorBlockType.BELT_IN_TUBE : { "name" : "Elevator Belt-in-Tube Block (Block)", "url" : "https://wcproducts.com/products/wcp-2113", "color" : "LIGHT_GRAY" },
    BlockElevatorBlockType.INLINE : { "name" : "Elevator Inline Bearing Block (Block)", "url" : "https://wcproducts.com/products/wcp-0199", "color" : "BLACK" }
};
