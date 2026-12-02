FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/text.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "pulleys/pulleyTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library pulleys, generated for FRCDesignApp: WCP's, AndyMark's, Last Anvil's, REV's and The Thrifty
 * Bot's HTD 5mm and GT2 3mm timing pulleys, in a Part Studio whose configuration sets every parameter and offers only
 * what's made (see pulleyTables.ts), so this dialog is a flat list of enums, with no conditions.
 *
 * Each pulley is centered on the origin, along the Z axis. A WCP aluminum HTD one is its teeth, a flange on each side of
 * them, and its hub, with WCP's engraving on its +Z flange and the notch in its hub's +Z end toward +Y. The rest are
 * layered (`layeredBody`): their teeth round their vendor's model, cut in layers; a molded (HXL) one has flat flanges,
 * engraved on both. Its mate connector is at the origin,
 * with Z along the axis and X toward +X, and ones on its +Z and -Z ends point out of it.
 */
annotation { "Feature Type Name" : "Pulley",
        "Feature Type Description" : "A pulley from FRCDesign's library, centered on the origin." ~ CREDIT }
export const libraryPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is PulleyVendor;

        annotation { "Name" : "Belt", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.belt is PulleyBelt;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is PulleyBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is PulleyTeeth;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.width is PulleyWidth;
    }
    {
        const choices = resolveChoices(PULLEYS, definition, ["vendor", "belt", "bore", "teeth", "width"]);
        if (choices.unmade == "belt")
        {
            throw regenError("Selected vendor does not make this pulley for this belt, change the belt.", ["belt"]);
        }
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
        const body = pulley.layered ? layeredBody(context, id + "body", pulley) : pulleyBody(context, id + "body", pulley);

        // 2. Its bore (a layered one's is in its layers), its notch, and WCP's engraving
        if (!pulley.layered)
        {
            cutBores(context, id + "bore", pulleyBore(pulley), [XY_PLANE], [undefined], [body], function(errorId is Id)
                {
                    pulleyBody(context, errorId, pulley);
                });
        }
        if (!pulley.layered && !pulley.hexBore)
        {
            // WCP's SplineXS bore's teeth stop short of the shaft's: their tips are on this circle
            cutBores(context, id + "splineTips", SPLINE_XS_TIPS, [XY_PLANE], [undefined], [body], function(errorId is Id)
                {
                    pulleyBody(context, errorId, pulley);
                });
        }
        if (!pulley.layered)
        {
            cutNotch(context, id + "notch", pulley, body);
        }
        if (pulley.textDiameter != undefined)
        {
            engraveText(context, id + "text", pulley, body);
        }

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

// Each belt's teeth, as Robot pulley draws them
const BELT_TYPES = {
        PulleyBelt.HTD_5MM : BeltType._5_MM_HTD,
        PulleyBelt.GT2_3MM : BeltType._3_MM_GT2
    };

/**
 * A pulley built from its vendor's model: Robot pulley's teeth for its belt, from `teethBottom` to `teethTop`, round
 * its core, and the model's own shape in layers (`layers`): each a sketch of the model's section between two heights,
 * its faces found by a point in each, extruded between them. Within its teeth, a layer reaches only its core radius.
 * A molded (HXL) one adds a flat flange each side, chamfered toward the teeth and rounded on its face, beyond its core.
 */
export function layeredBody(context is Context, id is Id, pulley is map) returns Query
{
    sketchPulleyProfile(context, id + "profile", plane(vector(0 * meter, 0 * meter, pulley.teethBottom), Z_DIRECTION, X_DIRECTION),
        BELT_TYPES[pulley.belt], pulley.teeth, 0 * meter);
    opExtrude(context, id + "teeth", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : pulley.teethTop - pulley.teethBottom
            });
    const body = qCreatedBy(id + "teeth", EntityType.BODY);
    const core = newSketchOnPlane(context, id + "core", { "sketchPlane" : XY_PLANE });
    skCircle(core, "core", { "center" : vector(0, 0) * meter, "radius" : pulley.coreRadius });
    skSolve(core);
    opExtrude(context, id + "coreCut", {
                "entities" : qSketchRegion(id + "core"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.THROUGH_ALL,
                "startBound" : BoundingType.THROUGH_ALL
            });
    opBoolean(context, id + "ring", {
                "tools" : qCreatedBy(id + "coreCut", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });

    if (pulley.flangeDiameter != undefined)
    {
        const rim = pulley.flangeDiameter / 2;
        const inner = pulley.teethTop;
        const face = pulley.halfWidth;
        const round = pulley.rimRound;
        const sketch = newSketchOnPlane(context, id + "flanges", { "sketchPlane" : PROFILE_PLANE });
        for (var side in [-1, 1])
        {
            const at = function(r is ValueWithUnits, z is ValueWithUnits) returns Vector
                {
                    return vector(r, z * side);
                };
            const name = "side" ~ (side + 1);
            skPolyline(sketch, name ~ "outline", { "points" : [at(rim - round, face), at(pulley.coreRadius, face), at(pulley.coreRadius, inner),
                            at(rim - pulley.rimChamfer, inner), at(rim, inner + pulley.rimChamfer), at(rim, face - round)] });
            skArc(sketch, name ~ "round", {
                        "start" : at(rim, face - round),
                        "mid" : at(rim - round * (1 - cos(45 * degree)), face - round * (1 - sin(45 * degree))),
                        "end" : at(rim - round, face)
                    });
        }
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(id + "flanges"),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
    }

    for (var i, layer in pulley.layers)
    {
        const layerId = id + ("layer" ~ i);
        if (layer.lofts != undefined)
        {
            loftLayer(context, layerId, layer);
            continue;
        }
        const sketch = newSketchOnPlane(context, layerId + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, layer.bottom), Z_DIRECTION, X_DIRECTION) });
        sketchSection(sketch, layer.profile);
        skSolve(sketch);
        const regions = qSketchRegion(layerId + "sketch");
        opExtrude(context, layerId + "extrude", {
                    "entities" : qUnion(mapArray(layer.points, function(point)
                            {
                                return qContainsPoint(regions, vector(point[0], point[1], layer.bottom));
                            })),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : layer.top - layer.bottom
                });
    }

    opBoolean(context, id + "union", {
                "tools" : qUnion([body, qCreatedBy(id + "revolve", EntityType.BODY), qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)]),
                "operationType" : BooleanOperationType.UNION
            });
    if (pulley.coneSlivers != undefined)
    {
        cutConeSlivers(context, id + "cones", pulley, body);
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return body;
}

/**
 * Cuts each cone about its axis out of a layered pulley: its countersinks, chamfers and flanges' flares, which its layers
 * leave square. Each sliver is the outline (radius, height, in millimeters) between the cone and the layers' edge.
 */
function cutConeSlivers(context is Context, id is Id, pulley is map, body is Query)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var i, sliver in pulley.coneSlivers)
    {
        const corner = function(i is number) returns Vector
            {
                return vector(sliver[2 * i], sliver[2 * i + 1]) * millimeter;
            };
        var points = [];
        for (var j = 0; j < size(sliver) / 2; j += 1)
        {
            points = append(points, corner(j));
        }
        skPolyline(sketch, "sliver" ~ i, { "points" : append(points, corner(0)) });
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
 * A layer whose faces slope between its ends (molded drafts, fillets): each face lofted, loop by loop, from its bottom's
 * section to its top's, straight between them, and its holes' lofts cut from its outline's.
 */
function loftLayer(context is Context, id is Id, layer is map)
{
    for (var f, face in layer.lofts)
    {
        for (var l, loop in face)
        {
            const loopId = id + ("face" ~ f ~ "loop" ~ l);
            for (var end in [0, 1])
            {
                const height = end == 0 ? layer.bottom : layer.top;
                const sketch = newSketchOnPlane(context, loopId + ("end" ~ end), { "sketchPlane" : plane(vector(0 * meter, 0 * meter, height), Z_DIRECTION, X_DIRECTION) });
                sketchSection(sketch, loop[end]);
                skSolve(sketch);
            }
            opLoft(context, loopId + "loft", {
                        "profileSubqueries" : [qSketchRegion(loopId + "end0"), qSketchRegion(loopId + "end1")],
                        "bodyType" : ToolBodyType.SOLID
                    });
        }
        if (size(face) > 1)
        {
            var holes = [];
            for (var l = 1; l < size(face); l += 1)
            {
                holes = append(holes, qCreatedBy(id + ("face" ~ f ~ "loop" ~ l) + "loft", EntityType.BODY));
            }
            opBoolean(context, id + ("face" ~ f ~ "holes"), {
                        "tools" : qUnion(holes),
                        "targets" : qCreatedBy(id + ("face" ~ f ~ "loop0") + "loft", EntityType.BODY),
                        "operationType" : BooleanOperationType.SUBTRACTION
                    });
        }
    }
}

/**
 * Adds a layered pulley's section to `sketch`: its entities as `pulleyTables.ts` writes them, in millimeters.
 */
function sketchSection(sketch is Sketch, entities is array)
{
    const at = function(x is number, y is number) returns Vector
        {
            return vector(x, y) * millimeter;
        };
    for (var i, entity in entities)
    {
        const name = "section" ~ i;
        if (entity[0] == 0)
        {
            skLineSegment(sketch, name, { "start" : at(entity[1], entity[2]), "end" : at(entity[3], entity[4]) });
        }
        else if (entity[0] == 1)
        {
            skArc(sketch, name, { "start" : at(entity[1], entity[2]), "mid" : at(entity[3], entity[4]), "end" : at(entity[5], entity[6]) });
        }
        else if (entity[0] == 2)
        {
            skCircle(sketch, name, { "center" : at(entity[1], entity[2]), "radius" : entity[3] * millimeter });
        }
        else
        {
            var points = [];
            for (var j = 1; j < size(entity); j += 2)
            {
                points = append(points, at(entity[j], entity[j + 1]));
            }
            skFitSpline(sketch, name, { "points" : points });
        }
    }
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
 * WCP's engraving, as WCP etches it: its tooth count and belt round the top (+Y), and WCP round the bottom, each reading
 * clockwise with the tops of its letters outward. It's on an aluminum pulley's +Z flange, and on both of a molded one's,
 * its halves being the same molding, so each reads so from its own side.
 */
function engraveText(context is Context, id is Id, pulley is map, body is Query)
{
    const face = pulley.layered ? pulley.halfWidth : pulley.flangeHalfWidth;
    for (var side in (pulley.molded ? [1, -1] : [1]))
    {
        const sideId = id + ("side" ~ (side + 1));
        const normal = side * Z_DIRECTION;
        const regions = qUnion([
                    arcTextFacing(context, sideId + "size", pulley.teeth ~ "T - HTD 5mm", pulley.textDiameter / 2, pulley.textHeight, side * face, 90 * degree, normal),
                    arcTextFacing(context, sideId + "vendor", "WCP", pulley.textDiameter / 2, pulley.textHeight, side * face, 270 * degree, normal)
                ]);
        opExtrude(context, sideId + "extrude", {
                    "entities" : regions,
                    "direction" : -normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : pulley.engravingDepth
                });
    }
    opBoolean(context, id + "engrave", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
}

function setPulleyProperties(context is Context, body is Query, pulley is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : pulley.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : pulley.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : pulley.partNumber });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : pulley.url });
    // Aluminum ones are 6061-T6, black anodized but AndyMark's, which are clear; plastic ones black
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : pulley.plastic ? NYLON : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : pulley.clear ? MEDIUM_GRAY : BLACK });
}
