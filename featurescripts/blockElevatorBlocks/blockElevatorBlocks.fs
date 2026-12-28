FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "blockElevatorBlocks/blockElevatorBlock.fs", version : "");

/**
 * FRCDesign's block elevator blocks, generated for FRCDesignApp: low-detail models of WCP's elevator bearing blocks and
 * belt-in-tube block, in a Part Studio whose configuration sets the block's type.
 *
 * Each has a mate connector at the middle of its tube's end, pointing out of the tube.
 */
annotation { "Feature Type Name" : "Block elevator block",
        "Feature Type Description" : "A low-detail elevator block." ~ CREDIT }
export const blockElevatorBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Block type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.blockType is BlockElevatorBlockType;
    }
    {
        const body = buildBlockElevatorBlock(context, id + "block", definition.blockType, WORLD_COORD_SYSTEM);
        opMateConnector(context, id + "mateConnector", { "coordSystem" : WORLD_COORD_SYSTEM, "owner" : body });

        const block = BLOCK_ELEVATOR_BLOCKS[definition.blockType];
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : block.name });
        setDescription(context, body, block);
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : "West Coast Products" });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : block.color == "BLACK" ? BLACK : LIGHT_GRAY });
        colorFaces(context, blockElevatorBlockBlackFaces(id + "block", definition.blockType), BLACK);
        colorFaces(context, blockElevatorBlockSteelFaces(id + "block", definition.blockType), STEEL_GRAY);
    });

function colorFaces(context is Context, faces is Query, appearance is Color)
{
    if (!isQueryEmpty(context, faces))
    {
        setProperty(context, { "entities" : faces, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    }
}
