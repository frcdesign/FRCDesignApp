FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
RobotNutStripIcon::import(path : "released/nutStrip/robotNutStripIcon.svg", version : "");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/cutStock.fs", version : "");
import(path : "released/nutStrip/nutStripTables.gen.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "core/linearStock.fs", version : "");

/**
 * Places a nut strip along an edge, on a face, or between holes, or extrudes one from a point.
 */
annotation { "Feature Type Name" : "Robot nut strip",
        "Feature Type Description" : "Add a nut strip along an edge or a face, such as inside a tube, or between holes, or extrude one from a point." ~ CREDIT,
        "Manipulator Change Function" : "stockManipulatorChange",
        "Editing Logic Function" : "robotNutStripEditLogic",
        "Icon" : RobotNutStripIcon::BLOB_DATA
    }
export const robotNutStrip = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        programPredicate(definition);

        annotation { "Group Name" : "Nut strip", "Collapsed By Default" : false }
        {
            if (isFrc(definition))
            {
                annotation { "Name" : "Nut strip", "Lookup Table" : frcNutStripTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.frcNutStrip is LookupTablePath;
            }
            else
            {
                annotation { "Name" : "Nut strip", "Lookup Table" : ftcNutStripTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.ftcNutStrip is LookupTablePath;
            }
        }

        stockLocationPredicate(definition, "nut strip");

        tieHolesPredicate(definition);
    }
    {
        placeStock(context, id, definition, getNutStrip(definition), "nut strip", buildCutStock);
    });

function getNutStrip(definition is map) returns Stock
{
    return nutStripStock(isFrc(definition) ?
            getLookupTable(frcNutStripTable, definition.frcNutStrip) :
            getLookupTable(ftcNutStripTable, definition.ftcNutStrip));
}

/**
 * @internal
 * A nut strip in a table (see nutStripTables.ts), as stock: a solid bar with its X and Y rows of tapped holes, and its
 * center hole if it has one.
 */
export function nutStripStock(nutStrip is map) returns Stock
{
    return {
            // e.g. Nut Strip (WCP 1/2 in., #10-32)
            "partName" : "Nut Strip (" ~ nutStrip.vendor ~ " " ~ nutStrip.sizeName ~ ", " ~ nutStrip.threadName ~ ")",
            "vendor" : nutStrip.vendor,
            "url" : nutStrip.url,
            "appearance" : nutStrip.appearance,
            "stock" : nutStrip.stock,
            "width" : nutStrip.width,
            "height" : nutStrip.height,
            "solid" : true,
            "holeDiameter" : nutStrip.tapDrillDiameter,
            "xRows" : [holeRow(nutStrip.xHoleStart, nutStrip.spacing)],
            "yRows" : [holeRow(nutStrip.yHoleStart, nutStrip.spacing)],
            "centerHole" : nutStrip.centerHole ?? false,
            "thread" : nutStrip,
            // Each hole counts, in either row
            "tieStart" : min(nutStrip.xHoleStart, nutStrip.yHoleStart),
            "tieUnit" : tolerantEquals(nutStrip.xHoleStart, nutStrip.yHoleStart) ? nutStrip.spacing : abs(nutStrip.xHoleStart - nutStrip.yHoleStart)
        } as Stock;
}

/**
 * @internal
 * The editing logic function for robot nut strip. Along an edge, each end's offset defaults to its distance to the
 * closest hole; between holes, to extending it by its pattern of holes (see `stockEditLogic`).
 */
export function robotNutStripEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,
    specifiedParameters is map, hiddenBodies is Query) returns map
{
    if (oldDefinition == {})
    {
        return definition;
    }
    const changed = oldDefinition.program != definition.program ||
        oldDefinition.frcNutStrip != definition.frcNutStrip ||
        oldDefinition.ftcNutStrip != definition.ftcNutStrip;
    const nutStrip = getNutStrip(definition);
    return stockEditLogic(context, id, oldDefinition, definition, specifiedParameters, hiddenBodies, nutStrip, nutStrip.tieStart, changed);
}
