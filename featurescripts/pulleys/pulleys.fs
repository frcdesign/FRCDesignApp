FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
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

        // 2. Its bore (a layered one's, where its layers don't keep it), its notch, and WCP's engraving
        const bore = pulleyBore(pulley);
        if (bore != undefined)
        {
            cutBores(context, id + "bore", bore, [XY_PLANE], [undefined], [body], function(errorId is Id)
                {
                    if (pulley.layered)
                    {
                        layeredBody(context, errorId, pulley);
                    }
                    else
                    {
                        pulleyBody(context, errorId, pulley);
                    }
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
        addEndConnectors(context, id, body, 0 * meter, -pulley.halfWidth, pulley.halfWidth);

        // Aluminum ones are 6061-T6, black anodized but AndyMark's, which are clear; plastic ones black
        setPartProperties(context, body, pulley, pulley.plastic ? NYLON : ALUMINUM, pulley.clear ? MEDIUM_GRAY : BLACK);
    });

// WCP-2255's SplineXS bore's teeth's tips, measured from its STEP file
const SPLINE_XS_TIP_DIAMETER = 7.134 * millimeter;

// How far a layered pulley's layers reach into its teeth's ring, so they unite
// fs check: ignore small-constant: an overlap, so the bodies unite
const CORE_OVERLAP = 0.025 * millimeter;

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

    const hub = revolveAboutZ(context, id + "hub", function(sketch is Sketch)
        {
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
        });
    opBoolean(context, id + "union", {
                "tools" : qUnion([body, hub]),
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
    var bodies = [];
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
    skCircle(core, "core", { "center" : vector(0, 0) * meter, "radius" : pulley.coreRadius - CORE_OVERLAP });
    skSolve(core);
    opExtrude(context, id + "coreCut", {
                "entities" : qSketchRegion(id + "core"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.THROUGH_ALL,
                "startBound" : BoundingType.THROUGH_ALL
            });
    subtract(context, id + "ring", body, qCreatedBy(id + "coreCut", EntityType.BODY));
    bodies = append(bodies, body);

    if (pulley.flangeDiameter != undefined)
    {
        const rim = pulley.flangeDiameter / 2;
        const inner = pulley.teethTop;
        const face = pulley.halfWidth;
        const round = pulley.rimRound;
        bodies = append(bodies, revolveAboutZ(context, id + "flanges", function(sketch is Sketch)
                {
                    for (var side in [-1, 1])
                    {
                        const at = function(r is ValueWithUnits, z is ValueWithUnits) returns Vector
                            {
                                return vector(r, z * side);
                            };
                        const name = "side" ~ (side + 1);
                        skPolyline(sketch, name ~ "outline", { "points" : [at(rim - round, face), at(pulley.coreRadius - CORE_OVERLAP, face), at(pulley.coreRadius - CORE_OVERLAP, inner),
                                        at(rim - pulley.rimChamfer, inner), at(rim, inner + pulley.rimChamfer), at(rim, face - round)] });
                        skArc(sketch, name ~ "round", {
                                    "start" : at(rim, face - round),
                                    "mid" : at(rim - round * (1 - cos(45 * degree)), face - round * (1 - sin(45 * degree))),
                                    "end" : at(rim - round, face)
                                });
                    }
                }));
    }

    var flat = [];
    for (var i, layer in pulley.layers)
    {
        if (layer.lofts != undefined)
        {
            bodies = append(bodies, loftLayer(context, id + ("loft" ~ i), layer));
        }
        else
        {
            flat = append(flat, layer);
        }
    }
    bodies = concatenateArrays([bodies, extrudeLayers(context, id + "layers", flat)]);
    uniteBodies(context, id + "union", bodies);
    const solid = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)->qSubtraction(qCreatedBy(id + "coneTools", EntityType.BODY));
    if (pulley.coneSlivers != undefined)
    {
        subtract(context, id + "cones", solid, revolvePolygons(context, id + "coneTools", mapArray(pulley.coneSlivers, function(sliver)
                    {
                        var points = [];
                        for (var j = 0; j < size(sliver); j += 2)
                        {
                            points = append(points, vector(sliver[j], sliver[j + 1]) * millimeter);
                        }
                        return points;
                    })));
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/**
 * A layer whose faces slope between its ends (molded drafts, fillets): each face's loops lofted from its bottom's
 * section to its top's, or extruded where a loop's the same at both, and its holes cut from its outline.
 *
 * @returns {Query} : Its bodies.
 */
function loftLayer(context is Context, id is Id, layer is map) returns Query
{
    var faces = [];
    for (var f, face in layer.lofts)
    {
        var loops = [];
        for (var l, loop in face)
        {
            const loopId = id + ("face" ~ f ~ "loop" ~ l);
            var ends = [];
            for (var end, entities in loop)
            {
                const height = end == 0 ? layer.bottom : layer.top;
                const sketch = newSketchOnPlane(context, loopId + ("end" ~ end), { "sketchPlane" : plane(vector(0 * meter, 0 * meter, height), Z_DIRECTION, X_DIRECTION) });
                skSection(sketch, "section", entities);
                skSolve(sketch);
                ends = append(ends, qSketchRegion(loopId + ("end" ~ end)));
            }
            if (size(ends) == 2)
            {
                opLoft(context, loopId + "body", { "profileSubqueries" : ends, "bodyType" : ToolBodyType.SOLID });
            }
            else
            {
                opExtrude(context, loopId + "body", {
                            "entities" : ends[0],
                            "direction" : Z_DIRECTION,
                            "endBound" : BoundingType.BLIND,
                            "endDepth" : layer.top - layer.bottom
                        });
            }
            loops = append(loops, qCreatedBy(loopId + "body", EntityType.BODY));
        }
        subtract(context, id + ("face" ~ f ~ "holes"), loops[0], qUnion(subArray(loops, 1, size(loops))));
        faces = append(faces, loops[0]);
    }
    return qUnion(faces);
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
    subtract(context, id + "cut", body, revolveAboutZ(context, id + "tool", function(sketch is Sketch)
            {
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
            }));
}

/**
 * Its bore, as `cutBores` takes it: WCP's 1/2 in. hex, 0.002 in. over across its flats, or a SplineXS shaft's profile
 * (WCP-2255's flanks are within 0.0005 in. of it) with its teeth's tips cut back to `SPLINE_XS_TIP_DIAMETER`; or a
 * layered one's own outline, or none, where its layers keep it.
 */
export function pulleyBore(pulley is map)
{
    if (pulley.layered)
    {
        if (pulley.boreOutline == undefined)
        {
            return undefined;
        }
        return {
                    "shape" : BoreShape.ROUND,
                    "across" : 0 * meter,
                    "clearance" : 0 * meter,
                    "outline" : pulley.boreOutline,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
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
                "tipDiameter" : SPLINE_XS_TIP_DIAMETER,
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
    subtract(context, id + "cut", body, qCreatedBy(id + "extrude", EntityType.BODY));
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * Its vendor's engraving, as WCP etches it: its tooth count and belt round the top (+Y), and its vendor round the
 * bottom, each reading clockwise with the tops of its letters outward. It's on an aluminum pulley's +Z flange, and on
 * both of a molded one's, its halves being the same molding, so each reads so from its own side.
 */
function engraveText(context is Context, id is Id, pulley is map, body is Query)
{
    const face = pulley.layered ? pulley.halfWidth : pulley.flangeHalfWidth;
    const sizeText = arcTextLayout(context, id + "sizeWidths", pulley.teeth ~ "T - " ~ BELT_LABELS[pulley.belt], pulley.textHeight);
    const vendor = arcTextLayout(context, id + "vendorWidths", pulley.vendor, pulley.textHeight);
    for (var side in (pulley.molded ? [1, -1] : [1]))
    {
        const sideId = id + ("side" ~ (side + 1));
        const normal = side * Z_DIRECTION;
        const regions = qUnion([
                    arcTextLaidOut(context, sideId + "size", sizeText, pulley.textDiameter / 2, side * face, 90 * degree, normal),
                    arcTextLaidOut(context, sideId + "vendor", vendor, pulley.textDiameter / 2, side * face, 270 * degree, normal)
                ]);
        opExtrude(context, sideId + "extrude", {
                    "entities" : regions,
                    "direction" : -normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : pulley.engravingDepth
                });
    }
    subtract(context, id + "engrave", body, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID));
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
}

// Each belt as its vendor engraves it
const BELT_LABELS = {
        PulleyBelt.HTD_5MM : "HTD 5mm",
        PulleyBelt.GT2_3MM : "GT2 3mm"
    };

