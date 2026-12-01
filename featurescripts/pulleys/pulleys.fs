FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "pulleys/pulleyTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library pulleys, generated for FRCDesignApp: WCP's aluminum HTD 5 mm timing pulleys, in a Part Studio
 * whose configuration sets every parameter and offers only what's made (see pulleyTables.ts), so this dialog is a flat
 * list of enums, with no conditions.
 *
 * Each pulley is centered on the origin, along the Z axis: its teeth, a flange on each side of them, and its hub, with
 * WCP's engraving on its +Z flange and the notch in its hub's +Z end toward +Y. Its mate connector is at the origin,
 * with Z along the axis and X toward +X, and ones on its +Z and -Z ends point out of it.
 */
annotation { "Feature Type Name" : "Pulley",
        "Feature Type Description" : "A pulley from FRCDesign's library, centered on the origin." ~ CREDIT }
export const libraryPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is PulleyVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is PulleyBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is PulleyTeeth;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.width is PulleyWidth;
    }
    {
        const choices = resolveChoices(PULLEYS, definition, ["vendor", "bore", "teeth", "width"]);
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this pulley with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "teeth")
        {
            throw regenError("Selected vendor does not make this pulley with these teeth, change the teeth.", ["teeth"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this pulley in this width, change the width.", ["width"]);
        }
        const pulley = choices.made;

        // 1. Its teeth, hub and flanges, with its pockets cut
        const body = pulleyBody(context, id + "body", pulley);

        // 2. Its bore, its notch, and WCP's engraving
        cutBores(context, id + "bore", pulleyBore(pulley), [XY_PLANE], [undefined], [body], function(errorId is Id)
            {
                pulleyBody(context, errorId, pulley);
            });
        if (!pulley.hexBore)
        {
            // WCP's SplineXS bore's teeth stop short of the shaft's: their tips are on this circle
            cutBores(context, id + "splineTips", SPLINE_XS_TIPS, [XY_PLANE], [undefined], [body], function(errorId is Id)
                {
                    pulleyBody(context, errorId, pulley);
                });
        }
        cutNotch(context, id + "notch", pulley, body);
        engraveText(context, id + "text", pulley, body);

        // 3. Center it, and mark its ends, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, pulley.halfWidth), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -pulley.halfWidth), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        setPulleyProperties(context, body, pulley);
    });

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

// WCP-2255's SplineXS bore's teeth's tips, measured from its STEP file
const SPLINE_XS_TIPS = {
            "shape" : BoreShape.ROUND,
            "across" : 7.134 * millimeter,
            "clearance" : 0 * meter,
            "parameters" : ["bore"],
            "chamferParameters" : []
        } as Bore;

/**
 * The pulley before its bore: its teeth, its hub (and boss) beyond them, and a flange each side, all revolved about Z
 * but the teeth, with a pocket cut in each side of a pulley which has them.
 */
export function pulleyBody(context is Context, id is Id, pulley is map) returns Query
{
    sketchPulleyProfile(context, id + "profile", XY_PLANE, BeltType._5_MM_HTD, pulley.teeth, 0 * meter);
    opExtrude(context, id + "teeth", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : pulley.teethHalfWidth,
                "startBound" : BoundingType.BLIND,
                "startDepth" : pulley.teethHalfWidth
            });
    const body = qCreatedBy(id + "teeth", EntityType.BODY);

    const sketch = newSketchOnPlane(context, id + "hub", { "sketchPlane" : PROFILE_PLANE });
    for (var side in [-1, 1])
    {
        skPolyline(sketch, "hub" ~ (side + 1), { "points" : mapArray(hubProfile(pulley), function(point)
                    {
                        return vector(point[0], point[1] * side);
                    }) });
        skPolyline(sketch, "flange" ~ (side + 1), { "points" : mapArray(flangeProfile(pulley), function(point)
                    {
                        return vector(point[0], point[1] * side);
                    }) });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "hub"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    opBoolean(context, id + "union", {
                "tools" : qUnion([body, qCreatedBy(id + "revolve", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });

    if (pulley.pocketDiameter != undefined)
    {
        cutPockets(context, id + "pocket", pulley, body);
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return body;
}

/**
 * The +Z side of its hub's half section, from the axis at its teeth: out to the hub, past its flange, and in to its
 * boss and up to its end, where it has one.
 */
export function hubProfile(pulley is map) returns array
{
    const hub = pulley.hubDiameter / 2;
    var points = [vector(0 * meter, pulley.teethHalfWidth), vector(hub, pulley.teethHalfWidth), vector(hub, pulley.hubHalfWidth)];
    if (pulley.bossDiameter != undefined)
    {
        points = concatenateArrays([points, [vector(pulley.bossDiameter / 2, pulley.hubHalfWidth), vector(pulley.bossDiameter / 2, pulley.halfWidth)]]);
    }
    return concatenateArrays([points, [vector(0 * meter, pulley.halfWidth), points[0]]]);
}

/**
 * The +Z flange's section: a 1 mm ring from the hub, flat out to its flat diameter on its outside (a little further
 * on its inside, round the bend), then flared away from the teeth by its flare angle out to its rim.
 */
export function flangeProfile(pulley is map) returns array
{
    const inner = pulley.teethHalfWidth;
    const outer = pulley.flangeHalfWidth;
    const hub = pulley.hubDiameter / 2;
    const flat = pulley.flatDiameter / 2;
    const rim = pulley.flangeDiameter / 2;
    const bend = flat + (outer - inner) * tan(pulley.flareAngle / 2);
    return [vector(hub, inner),
            vector(bend, inner),
            vector(rim, inner + (rim - bend) * tan(pulley.flareAngle)),
            vector(rim, outer + (rim - flat) * tan(pulley.flareAngle)),
            vector(flat, outer),
            vector(hub, outer),
            vector(hub, inner)];
}

/**
 * Cuts a pocket into each side, from its boss out to its pocket diameter, leaving a web between them, with its floor's
 * corners filleted.
 */
function cutPockets(context is Context, id is Id, pulley is map, body is Query)
{
    const boss = pulley.bossDiameter / 2;
    const outer = pulley.pocketDiameter / 2;
    const floor = pulley.webThickness / 2;
    const fillet = pulley.pocketFillet;
    // Past the pulley's end, so the cut leaves nothing there
    const top = pulley.halfWidth + 1 * millimeter;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var side in [-1, 1])
    {
        const at = function(r is ValueWithUnits, z is ValueWithUnits) returns Vector
            {
                return vector(r, z * side);
            };
        const name = "side" ~ (side + 1);
        skLineSegment(sketch, name ~ "inner", { "start" : at(boss, top), "end" : at(boss, floor + fillet) });
        skArc(sketch, name ~ "innerFillet", {
                    "start" : at(boss, floor + fillet),
                    "mid" : at(boss + fillet * (1 - cos(45 * degree)), floor + fillet * (1 - sin(45 * degree))),
                    "end" : at(boss + fillet, floor)
                });
        skLineSegment(sketch, name ~ "floor", { "start" : at(boss + fillet, floor), "end" : at(outer - fillet, floor) });
        skArc(sketch, name ~ "outerFillet", {
                    "start" : at(outer - fillet, floor),
                    "mid" : at(outer - fillet * (1 - cos(45 * degree)), floor + fillet * (1 - sin(45 * degree))),
                    "end" : at(outer, floor + fillet)
                });
        skLineSegment(sketch, name ~ "outer", { "start" : at(outer, floor + fillet), "end" : at(outer, top) });
        skLineSegment(sketch, name ~ "top", { "start" : at(outer, top), "end" : at(boss, top) });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "revolve", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Its bore, as `cutBores` takes it: WCP's 1/2 in. hex, 0.002 in. over across its flats, or a SplineXS shaft's profile
 * (WCP-2255's flanks are within 0.0005 in. of it), each sharp at its ends.
 */
export function pulleyBore(pulley is map) returns Bore
{
    if (pulley.hexBore)
    {
        return {
                    "shape" : BoreShape.HEX,
                    "across" : 0.5 * inch,
                    "clearance" : 0.05 * millimeter,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    return {
                "shape" : BoreShape.SPLINE,
                "across" : splineDiameter(SplineType.SPLINE_XS),
                "splineType" : SplineType.SPLINE_XS,
                "clearance" : 0 * meter,
                "fit" : Fit.NONE,
                "parameters" : ["bore"],
                "chamferParameters" : []
            } as Bore;
}

/**
 * The notch across its hub's +Z end, from the axis toward +Y: through its boss's edge, or its hub's where it has no
 * boss.
 */
function cutNotch(context is Context, id is Id, pulley is map, body is Query)
{
    const reach = (pulley.bossDiameter == undefined ? pulley.hubDiameter : pulley.bossDiameter) / 2 + 1 * millimeter;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, pulley.halfWidth), Z_DIRECTION, X_DIRECTION) });
    skRectangle(sketch, "notch", { "firstCorner" : vector(-pulley.notchWidth / 2, 0 * meter), "secondCorner" : vector(pulley.notchWidth / 2, reach) });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : -Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : pulley.notchDepth
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * WCP's engraving on its +Z flange, as WCP etches it: its tooth count and belt round the top (+Y), and WCP round the
 * bottom, each reading clockwise with the tops of its letters outward.
 */
function engraveText(context is Context, id is Id, pulley is map, body is Query)
{
    const radius = pulley.textDiameter / 2;
    const regions = qUnion([
                arcText(context, id + "size", pulley.teeth ~ "T - HTD 5mm", radius, pulley.textHeight, pulley.flangeHalfWidth, 90 * degree),
                arcText(context, id + "vendor", "WCP", radius, pulley.textHeight, pulley.flangeHalfWidth, 270 * degree)
            ]);
    // The evaluator draws no text, so `fs render`'s pulleys have none
    if (!isQueryEmpty(context, regions))
    {
        opExtrude(context, id + "extrude", {
                    "entities" : regions,
                    "direction" : -Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : pulley.engravingDepth
                });
        opBoolean(context, id + "engrave", {
                    "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
}

/**
 * Sketches `text` round a circle of `radius` about Z, at height `z`, centered at `angle` (from +X, counterclockwise),
 * reading clockwise with the tops of its letters outward, each letter `height` tall about the circle. Returns its
 * regions, or nothing where no text can be drawn.
 */
function arcText(context is Context, id is Id, text is string, radius is ValueWithUnits, height is ValueWithUnits, z is ValueWithUnits,
    angle is ValueWithUnits) returns Query
{
    const whole = textWidth(context, id + "whole", text, height);
    if (whole == undefined)
    {
        return qNothing();
    }
    // A space's width: kerning aside, what it adds between two letters
    const space = textWidth(context, id + "spaced", "T T", height) - textWidth(context, id + "unspaced", "TT", height);

    var regions = [];
    var along = 0 * meter;
    for (var i, character in splitIntoCharacters(text))
    {
        if (character == " ")
        {
            along += space;
            continue;
        }
        const sketchId = id + ("letter" ~ i);
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : XY_PLANE });
        skText(sketch, "text", {
                    "text" : character,
                    "fontName" : "OpenSans-Regular.ttf",
                    "firstCorner" : vector(0 * meter, height / 2),
                    "secondCorner" : vector(1 * meter, -height / 2)
                });
        skSolve(sketch);
        const width = evLength(context, { "entities" : textBox(sketchId) });
        const at = angle + (whole / 2 - along - width / 2) / radius * radian;
        const outward = vector(cos(at), sin(at), 0);
        const clockwise = vector(sin(at), -cos(at), 0);
        cleanup(context, sketchId + "deleteBox", qCreatedBy(sketchId, EntityType.BODY)->qConstructionFilter(ConstructionObject.YES));
        // Its inner faces are lost to the transform without tracking them
        regions = append(regions, startTracking(context, qSketchRegion(sketchId, true)));
        opTransform(context, sketchId + "place", {
                    "bodies" : qCreatedBy(sketchId, EntityType.BODY),
                    "transform" : toWorld(coordSystem(vector(0 * meter, 0 * meter, z) + outward * radius, clockwise, Z_DIRECTION)) *
                        transform(vector(-width / 2, 0 * meter, 0 * meter))
                });
        along += width;
    }
    return qUnion(regions);
}

/**
 * How wide `text` is, `height` tall, as Onshape lays it out; or `undefined` where no text can be drawn.
 */
function textWidth(context is Context, id is Id, text is string, height is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : XY_PLANE });
    skText(sketch, "text", {
                "text" : text,
                "fontName" : "OpenSans-Regular.ttf",
                "firstCorner" : vector(0 * meter, height / 2),
                "secondCorner" : vector(1 * meter, -height / 2)
            });
    skSolve(sketch);
    const top = textBox(id);
    const width = isQueryEmpty(context, top) ? undefined : evLength(context, { "entities" : top });
    cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY));
    return width;
}

/**
 * The top of the box Onshape lays a sketch's text out in: as wide as the text.
 */
function textBox(sketchId is Id) returns Query
{
    return qCreatedBy(sketchId, EntityType.EDGE)->qConstructionFilter(ConstructionObject.YES)->qNthElement(1);
}

function setPulleyProperties(context is Context, body is Query, pulley is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : pulley.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : pulley.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : pulley.partNumber });
    // 6061-T6, black anodized
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}
