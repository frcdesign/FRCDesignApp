FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bushings/bushingTables.gen.fs", version : "");
// The bearings' choices, bore, and properties, which bushings share
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library bushings, generated for FRCDesignApp: flanged, sleeve, thrust, and drill bushings, and those V-groove
 * bearings turn on, made as FRCDesign's bearings are (see `bearings/bearings.fs`), in a Part Studio whose configuration sets every parameter and offers only
 * what's made (see bushingTables.ts), so this dialog is a flat list of enums, with no conditions.
 *
 * Each bushing is built along the Z axis, with a mate connector where it seats, at the origin, pointing up, one on its
 * top pointing up, and one on its bottom pointing down, as the bearings' are. A bushing's flange, or the hex a V-groove
 * bearing sits against, is above the origin and its body below; a sleeve is below, its top face there, so it has no other top connector; and a thrust
 * bushing, which lies on a face, is above.
 */

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

annotation { "Feature Type Name" : "Bushing",
        "Feature Type Description" : "A bushing." ~ CREDIT }
export const libraryBushing = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is BushingVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bushingType is BushingType;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is BushingBore;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is BushingSize;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is BushingMaterial;

        annotation { "Name" : "Dimensions", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.dimensions is BushingDimensions;
    }
    {
        const choices = resolveChoices(BUSHINGS, definition, ["vendor", "bushingType", "bore", "size", "material", "dimensions"]);
        if (choices.unmade == "bushingType")
        {
            throw regenError("Selected vendor does not make this type of bushing, change the type.", ["bushingType"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this bushing with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this bushing in this size, change the size.", ["size"]);
        }
        if (choices.unmade == "material")
        {
            throw regenError("Selected vendor does not make this bushing in this material, change the material.", ["material"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this bushing, change the dimensions.", ["dimensions"]);
        }
        definition = choices.definition;
        const bushing = choices.made;

        // 1. Revolve its section, from the axis out
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        const points = bushingProfile(bushing, definition.bushingType);
        const top = bushingTop(bushing, definition.bushingType);
        const bottom = top - bushing.width;
        skNamedPolygon(sketch, points, bushingEdges(bushing));
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        const body = qCreatedBy(id + "revolve", EntityType.BODY);
        if (bushing.hexOutside != undefined)
        {
            // Its corners rounded to the flange's diameter where they'd pass it
            addHex(context, id + "hex", body, bushing.outerDiameter, bushing.flangeDiameter, bottom);
        }
        if (bushing.hexFlange != undefined)
        {
            addHex(context, id + "hex", body, bushing.flangeDiameter, undefined, top);
        }

        // 2. Cut its bore through, off its axis along X where it's eccentric
        if (bushing.eccentricity != undefined)
        {
            const axis = vector(bushing.eccentricity, 0 * meter, 0 * meter);
            fCylinder(context, id + "bore", {
                        "bottomCenter" : axis + 2 * bottom * Z_DIRECTION,
                        "topCenter" : axis + 2 * top * Z_DIRECTION,
                        "radius" : BUSHING_BORES[definition.bore][definition.size].diameter / 2
                    });
            opBoolean(context, id + "cutBore", {
                        "tools" : qCreatedBy(id + "bore", EntityType.BODY),
                        "targets" : body,
                        "operationType" : BooleanOperationType.SUBTRACTION
                    });
        }
        else
        {
            cutBore(context, id + "bore", body, BUSHING_BORES[definition.bore][definition.size], bottom, bushing.width);
        }

        // 3. Seat it, and mark its top and bottom, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        if (definition.bushingType != BushingType.SLEEVE)
        {
            opMateConnector(context, id + "topMateConnector", {
                        "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, top), X_DIRECTION, Z_DIRECTION),
                        "owner" : body
                    });
        }
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, bottom), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBearingProperties(context, body, bushing);
    });

/** How far a bushing stands above where it seats: its flange, or all of a thrust bushing. */
export function bushingTop(bushing is map, bushingType is BushingType) returns ValueWithUnits
{
    if (bushing.flangeThickness != undefined)
    {
        return bushing.flangeThickness;
    }
    return bushingType == BushingType.THRUST ? bushing.width : 0 * meter;
}

/**
 * The bushing's half section, revolved about the axis, from its bottom on the axis: out to its outer diameter, up it,
 * out to any step and flange, and back to the axis. Of a bushing with a hex outside it's the flange alone, and of one with
 * a hex flange its body alone, which `addHex` adds the hex to.
 */
export function bushingProfile(bushing is map, bushingType is BushingType) returns array
{
    const zero = 0 * meter;
    const radius = bushing.outerDiameter / 2;
    const top = bushingTop(bushing, bushingType);
    const bottom = top - bushing.width;
    if (bushing.hexFlange != undefined)
    {
        return [vector(zero, bottom), vector(radius, bottom), vector(radius, zero), vector(zero, zero), vector(zero, bottom)];
    }
    if (bushing.flangeDiameter == undefined)
    {
        return [vector(zero, bottom), vector(radius, bottom), vector(radius, top), vector(zero, top), vector(zero, bottom)];
    }
    const flange = bushing.flangeDiameter / 2;
    if (bushing.hexOutside != undefined)
    {
        return [vector(zero, zero), vector(flange, zero), vector(flange, top), vector(zero, top), vector(zero, zero)];
    }
    if (bushing.chamfer != undefined)
    {
        const chamfer = bushing.chamfer;
        return [vector(zero, bottom), vector(radius - chamfer, bottom), vector(radius, bottom + chamfer), vector(radius, zero), vector(flange, zero),
                vector(flange, top - chamfer), vector(flange - chamfer, top), vector(zero, top), vector(zero, bottom)];
    }
    var side = [vector(radius, bottom)];
    if (bushing.stepDiameter != undefined)
    {
        const step = bushing.stepDiameter / 2;
        side = concatenateArrays([side, [vector(radius, -bushing.stepThickness), vector(step, -bushing.stepThickness), vector(step, zero)]]);
    }
    else
    {
        side = append(side, vector(radius, zero));
    }
    return concatenateArrays([[vector(zero, bottom)], side, [vector(flange, zero), vector(flange, top), vector(zero, top), vector(zero, bottom)]]);
}

/** What each of `bushingProfile`'s edges is. */
function bushingEdges(bushing is map) returns array
{
    if (bushing.hexFlange != undefined || bushing.flangeDiameter == undefined)
    {
        return ["bottom", "outer", "top", "axis"];
    }
    if (bushing.hexOutside != undefined)
    {
        return ["flangeBottom", "flange", "top", "axis"];
    }
    if (bushing.chamfer != undefined)
    {
        return ["bottom", "bottomChamfer", "outer", "flangeBottom", "flange", "topChamfer", "top", "axis"];
    }
    return concatenateArrays([["bottom", "outer"], bushing.stepDiameter == undefined ? [] : ["stepBottom", "step"], ["flangeBottom", "flange", "top", "axis"]]);
}

/**
 * Adds a hex to a bushing, from the origin up or down to `end`, its corners rounded to `roundDiameter` where they'd pass
 * it.
 */
function addHex(context is Context, id is Id, body is Query, acrossFlats is ValueWithUnits, roundDiameter, end is ValueWithUnits)
{
    const corner = acrossFlats / sqrt(3);
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(WORLD_ORIGIN, Z_DIRECTION) });
    skRegularPolygon(sketch, "hex", {
                "center" : vector(0, 0) * meter,
                "firstVertex" : vector(corner, 0 * meter),
                "sides" : 6
            });
    if (roundDiameter != undefined && corner > roundDiameter / 2)
    {
        skCircle(sketch, "round", { "center" : vector(0, 0) * meter, "radius" : roundDiameter / 2 });
    }
    skSolve(sketch);
    // The region both enclose, around the axis
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId)->qContainsPoint(WORLD_ORIGIN),
                "direction" : end > 0 * meter ? Z_DIRECTION : -Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : abs(end)
            });
    opBoolean(context, id + "union", {
                "tools" : qUnion([body, qCreatedBy(id + "extrude", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });
}
