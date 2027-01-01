FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "shaftsAndFoam/shaftsAndFoamTables.gen.fs", version : "");

const FOAM_LENGTH_BOUNDS = { (inch) : [0.1, 30, 36], (millimeter) : 762 } as LengthBoundSpec;

/** WCP's output shafts, generated for FRCDesignApp (see shaftsAndFoam.md): from the origin up along Z, the turned end on top. */
annotation { "Feature Type Name" : "Output shaft",
        "Feature Type Description" : "A 1/2 in rounded hex shaft with a snap ring groove." ~ CREDIT }
export const libraryOutputShaft = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is OutputShaftVendor;

        annotation { "Name" : "End", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.end is OutputShaftEnd;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is OutputShaftLength;
    }
    {
        const shaft = chosenPart(OUTPUT_SHAFTS, definition, ["vendor", "end", "length"]);

        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        const center = vector(0, 0) * inch;
        skRegularPolygon(sketch, "hex", { "center" : center, "firstVertex" : vector(HEX / sqrt(3), 0 * inch), "sides" : 6 });
        skCircle(sketch, "rounded", { "center" : center, "radius" : ROUNDED / 2 });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch")->qContainsPoint(WORLD_ORIGIN),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : shaft.length
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        // Down from its top: outside it, then its bore
        const down = function(points is array) returns array
            {
                return mapArray(points, point => vector(point[0] * inch, shaft.length - point[1] * inch));
            };
        const turned = shaft.turned / inch;
        var lathed = [[0.2295 - OVERRUN, -OVERRUN], [0.2295, 0], [0.2495, 0.02], [0.2495, GROOVE_FROM], [0.234, GROOVE_FROM], [0.234, GROOVE_TO]];
        lathed = concatenateArrays([lathed, turned > GROOVE_TO ? [[0.2495, GROOVE_TO], [0.2495, turned]] : [], [[0.4, turned], [0.4, -OVERRUN]]]);
        subtract(context, id + "turn", body, revolvePolygon(context, id + "lathed", down(lathed), concatenateArrays([
                            ["past", "chamfer", "end", "grooveTop", "groove"], turned > GROOVE_TO ? ["grooveBottom", "turned"] : [], ["shoulder", "outside", "above"]
                        ])));
        const wide = 0.625;
        const bore = [[0, -OVERRUN], [0.125, -OVERRUN], [0.125, wide], [0.0795, wide + 0.0273], [0.0795, shaft.length / inch + OVERRUN], [0, shaft.length / inch + OVERRUN]];
        subtract(context, id + "drill", body, revolvePolygons(context, id + "bore", [down(bore)]));
        markHolesAt(context, id + "mark", body, [{ "start" : WORLD_ORIGIN, "direction" : Z_DIRECTION, "length" : shaft.length - (wide + 0.0273) * inch, "blind" : true }],
            TAPPED_HOLE_10_32);

        finishPart(context, id, body, shaft, shaft.length, ALUMINUM_7075, BLACK);
    });

/** WCP's live axle inserts for its tube roller hubs, generated for FRCDesignApp: along Z, its flange up from the origin, with its nose below. */
annotation { "Feature Type Name" : "Live axle insert",
        "Feature Type Description" : "A 1/2 in hex axle that turns with a tube roller." ~ CREDIT }
export const libraryLiveAxleInsert = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is LiveAxleVendor;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is LiveAxleLength;
    }
    {
        const insert = chosenPart(LIVE_AXLE_INSERTS, definition, ["vendor", "length"]);
        const top = insert.length / inch;
        const at = points => mapArray(points, point => vector(point[0], point[1]) * inch);

        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, -NOSE) * inch, Z_DIRECTION) });
        const center = vector(0, 0) * inch;
        skRegularPolygon(sketch, "hex", { "center" : center, "firstVertex" : vector(HEX / sqrt(3), 0 * inch), "sides" : 6 });
        skCircle(sketch, "rounded", { "center" : center, "radius" : 0.27 * inch });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch")->qContainsPoint(vector(0, 0, -NOSE) * inch),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : insert.length + NOSE * inch
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);
        const flange = revolvePolygons(context, id + "flange", [at([[0, 0], [0.3025, 0], [0.3125, 0.01], [0.3125, 0.0525], [0.3025, 0.0625], [0, 0.0625]])]);
        opBoolean(context, id + "union", { "tools" : qUnion([body, flange]), "operationType" : BooleanOperationType.UNION });

        const tapped = insert.tapped == undefined ? undefined : insert.tapped / inch - NOSE;
        var upper = [[0.1285, top - 0.0725], [0.1385, top - 0.0625], [0.188, top - 0.0625], [0.188, top - 0.01], [0.198, top], [0.198, top + OVERRUN]];
        if (tapped == undefined)
        {
            // The short one's end is turned round, past a groove for a snap ring
            const turned = top - 0.125;
            subtract(context, id + "turn", body, revolvePolygons(context, id + "lathed", [at([
                                [0.234, turned], [0.4, turned], [0.4, top + OVERRUN], [0.24 - OVERRUN, top + OVERRUN], [0.24, top], [0.2495, top - 0.0095], [0.2495, turned + 0.04], [0.234, turned + 0.04]
                            ])]));
        }
        else
        {
            upper = [[0.1285, tapped], [0.0795, tapped + 0.0294], [0.0795, top + OVERRUN]];
        }
        const lower = [[0, -NOSE - OVERRUN], [0.1385, -NOSE - OVERRUN], [0.1385, -NOSE], [0.1285, -NOSE + 0.01]];
        subtract(context, id + "drill", body, revolvePolygon(context, id + "bore", at(concatenateArrays([lower, upper, [[0, top + OVERRUN]]])), concatenateArrays([
                            ["below", "lead", "leadChamfer", "bore"],
                            tapped == undefined ? ["boreEnd", "recessFloor", "recess", "recessChamfer", "past"] : ["drillPoint", "hole"],
                            ["above", "axis"]
                        ])));
        markHolesAt(context, id + "mark", body, [{
                        "start" : vector(0, 0, -NOSE) * inch,
                        "direction" : Z_DIRECTION,
                        "length" : (tapped ?? top - 0.0625) * inch + NOSE * inch,
                        "blind" : tapped != undefined
                    }], TAPPED_HOLE_5_16_18);
        finishPart(context, id, body, insert, insert.length, ALUMINUM_7075, BLACK);
    });

const TAPPED_HOLE_5_16_18 = {
        "holeDiameter" : 0.257 * inch,
        "size" : "5/16",
        "thread" : { "size" : "5/16", "pitch" : "18 tpi", "majorDiameter" : 0.3125 * inch, "tapDrillDiameter" : 0.257 * inch }
    };
// How far a live axle insert reaches below its flange, in inches
const NOSE = 0.4325;

/** Bumper foam, generated for FRCDesignApp: from the origin up along Z, its thickness along X and its height along Y. */
annotation { "Feature Type Name" : "Bumper foam",
        "Feature Type Description" : "Foam for a bumper, cut to length." ~ CREDIT }
export const libraryBumperFoam = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is BumperFoamVendor;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.length, FOAM_LENGTH_BOUNDS);
    }
    {
        const foam = chosenPart(BUMPER_FOAM, definition, ["vendor"]);
        const corner = vector(foam.thickness, foam.height) / 2;
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRectangle(sketch, "rectangle", { "firstCorner" : -corner, "secondCorner" : corner });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : definition.length
                });
        finishPart(context, id, qCreatedBy(id + "extrude", EntityType.BODY), foam, definition.length, FOAM, CHARCOAL);
    });

/** What `parameters` pick from `sold` (see `resolveChoices`). */
function chosenPart(sold is map, definition is map, parameters is array) returns map
{
    const choices = resolveChoices(sold, definition, parameters);
    if (choices.unmade != undefined)
    {
        throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
    }
    return choices.made;
}

function finishPart(context is Context, id is Id, body is Query, part is map, length is ValueWithUnits, made is Material, appearance is Color)
{
    addEndConnectors(context, id, body, 0 * meter, 0 * meter, length);
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    setPartProperties(context, body, part, made, appearance);
}

const HEX = 0.5 * inch;
// Across its corners
const ROUNDED = 0.541 * inch;
// The snap ring groove, in inches from the end
const GROOVE_FROM = 0.085;
const GROOVE_TO = 0.125;
// How far a cut runs past what it cuts, in inches
const OVERRUN = 0.1;

// The Thrifty Bot's 36 in piece weighs 0.80 lb
const FOAM = material("Cross-linked polyethylene foam", 0.8 * pound / (3 * 4.5 * 36 * inch ^ 3));
const CHARCOAL = color(0.23, 0.24, 0.25);
