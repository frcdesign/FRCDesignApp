FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "spacerStock/spacerStockTables.gen.fs", version : "");

const STOCK_LENGTH_BOUNDS = { (inch) : [0.01, 1, 36], (millimeter) : 25 } as LengthBoundSpec;

const COLORS = {
        SpacerStockColor.SILVER : LIGHT_GRAY,
        SpacerStockColor.RED : color(0.7, 0.12, 0.14),
        SpacerStockColor.GREEN : color(0.2, 0.55, 0.25),
        SpacerStockColor.PURPLE : color(0.35, 0.22, 0.55)
    };

/**
 * AndyMark's hex spacer stock, generated for FRCDesignApp (see spacerStock.md), from the origin up along Z, a corner of its
 * bore on X.
 */
annotation { "Feature Type Name" : "Spacer stock",
        "Feature Type Description" : "A hex shaft spacer, cut to length." ~ CREDIT }
export const librarySpacerStock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpacerStockVendor;

        annotation { "Name" : "Color", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.color is SpacerStockColor;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.length, STOCK_LENGTH_BOUNDS);
    }
    {
        const choices = resolveChoices(SPACER_STOCK, definition, ["vendor", "color"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }

        const center = vector(0, 0) * inch;
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "outside", { "center" : center, "radius" : OUTSIDE / 2 });
        skRegularPolygon(sketch, "bore", { "center" : center, "firstVertex" : vector(BORE / 2 / cos(30 * degree), 0 * inch), "sides" : 6 });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : definition.length
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);
        addEndConnectors(context, id, body, 0 * meter, 0 * meter, definition.length);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setPartProperties(context, body, mergeMaps(choices.made, { "mass" : definition.length * POUNDS_PER_FOOT / foot }), ALUMINUM_6005A, COLORS[definition.color]);
    });

const OUTSIDE = 0.7 * inch;
const BORE = 0.51 * inch; // TODO: assumed
const POUNDS_PER_FOOT = 0.226 * pound;
const ALUMINUM_6005A = material("Aluminum - 6005A", 0.098 * pound / inch ^ 3);
