FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "elevatorBlocks/revBlocks.fs", version : "");
import(path : "elevatorBlocks/sdsBlocks.fs", version : "");
import(path : "elevatorBlocks/ttbBlocks.fs", version : "");
import(path : "elevatorBlocks/wcpBlocks.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "elevatorBlocks/blockTables.gen.fs", version : "");

/**
 * FRCDesign's library elevator blocks, generated for FRCDesignApp: each vendor's bearing blocks, in a Part Studio whose
 * configuration sets every parameter and offers only what's made (see blockTables.ts).
 *
 * Each block is one part: its plates or housing with their mounting holes, and its bearings and rollers as cylinders
 * where they stand, each in its own color. It sits with the tube face it rides on, or mounts to, on the XY plane at the
 * origin, out of it along +Z, and has a mate connector there, pointing up.
 */
annotation { "Feature Type Name" : "Elevator block",
        "Feature Type Description" : "An elevator block." ~ CREDIT }
export const libraryElevatorBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        elevatorBlockPredicate(definition);
    }
    {
        const choices = resolveChoices(ELEVATOR_BLOCKS, definition, ELEVATOR_BLOCK_INPUTS);
        if (choices.unmade == "blockType")
        {
            throw regenError("Selected vendor does not make this type of block, change the type.", ["blockType"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this block with these options, change them.", [choices.unmade]);
        }
        const block = choices.made;

        // 1. Its pieces, and their union
        const cuts = BUILDERS[block.builder](context, id + "pieces", block);
        const body = qCreatedBy(id + "pieces", EntityType.BODY)->qBodyType(BodyType.SOLID);
        if (evaluateQueryCount(context, body) > 1)
        {
            opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
        }
        markTappedHoles(context, id + "tapped", body, cuts);

        // 2. Seat it on its tube's face
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBlockProperties(context, body, block);
    });

const BUILDERS = {
        "buildWcpBeltInTube" : buildWcpBeltInTube,
        "buildWcpAlignmentPin" : buildWcpAlignmentPin,
        "buildWcpPlate" : buildWcpPlate,
        "buildWcpInline" : buildWcpInline,
        "buildWcpInlineClamping" : buildWcpInlineClamping,
        "buildWcpClamping" : buildWcpClamping,
        "buildWcpCorner" : buildWcpCorner,
        "buildSdsBearingBlock" : buildSdsBearingBlock,
        "buildTtbBearingBlock" : buildTtbBearingBlock,
        "buildRevBearingBlock" : buildRevBearingBlock,
        "buildRevClamping" : buildRevClamping,
        "buildRevMaxLiftFace" : buildRevMaxLiftFace,
        "buildRevMaxLiftEnd" : buildRevMaxLiftEnd
    };

function setBlockProperties(context is Context, body is Query, block is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : block.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : block.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : block.vendor });
    if (block.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : block.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : block.material == "STEEL" ? STEEL : ALUMINUM });
    // It's simplified, and solid where its vendor's is hollow, so its volume doesn't give its weight
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : block.mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : block.color == "BLACK" ? BLACK : LIGHT_GRAY });
}
