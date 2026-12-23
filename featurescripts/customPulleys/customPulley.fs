FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// cutBores, and boreTool, which errors show
import(path : "core/bore.fs", version : "");
// parseColor, which reads the Color text
import(path : "color/colors.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "customPulleys/customPulleyTables.gen.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
// Robot pulley's teeth
import(path : "released/belt/robotPulleyCommon.fs", version : "");

/**
 * Custom timing pulleys, generated for FRCDesignApp: Robot pulley's teeth, with flanges, a bore and bosses, in a Part
 * Studio whose configuration sets every parameter (see customPulleyTables.ts), so this dialog is a flat list, with no
 * conditions.
 *
 * Each pulley is centered on the origin, its axis along Z, its teeth as wide above it as below, with a mate connector
 * at the origin along its axis. A pulley that can't be made reports why, highlighting its parameters, and shows what
 * can be in blue with what can't in red.
 */

const PULLEY_PLANE = plane(WORLD_ORIGIN, Z_DIRECTION, X_DIRECTION);

const TEETH_BOUNDS = { (unitless) : [3, 24, 300] } as IntegerBoundSpec;
const WIDTH_BOUNDS = { (meter) : [1e-3, 0.01, 1], (inch) : 0.375, (millimeter) : 10 } as LengthBoundSpec;
const PROFILE_OFFSET_BOUNDS = { (meter) : [-0.001, 0, 0.001], (inch) : 0, (millimeter) : 0 } as LengthBoundSpec;
const FLANGE_HEIGHT_BOUNDS = { (meter) : [1e-4, 0.001, 1], (inch) : 0.04, (millimeter) : 1 } as LengthBoundSpec;
const FLANGE_WIDTH_BOUNDS = { (meter) : [1e-4, 0.0015, 1], (inch) : 0.0625, (millimeter) : 1.5 } as LengthBoundSpec;
const FLANGE_ANGLE_BOUNDS = { (degree) : [0, 25, 80] } as AngleBoundSpec;
// Bigger than twice the least bore offset, so a bore always has a size
const BORE_BOUNDS = { (meter) : [0.003, 0.0095, 1], (inch) : 0.375, (millimeter) : 10 } as LengthBoundSpec;
const BORE_OFFSET_BOUNDS = { (meter) : [-0.0013, 0, 0.0013], (inch) : 0, (millimeter) : 0 } as LengthBoundSpec;
const BOSS_WALL_BOUNDS = { (meter) : [1e-4, 0.003, 1], (inch) : 0.125, (millimeter) : 3 } as LengthBoundSpec;
const BOSS_HEIGHT_BOUNDS = { (meter) : [1e-4, 0.0015, 1], (inch) : 0.0625, (millimeter) : 1.5 } as LengthBoundSpec;

/** The least wall between a bore and the bottoms of the teeth's grooves that isn't warned of. */
const THIN_WALL = 1 * millimeter;

annotation { "Feature Type Name" : "Custom pulley",
        "Feature Type Description" : "A 3D printed timing pulley, centered on the origin." ~ CREDIT }
export const customPulley = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Belt type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.beltType is PulleyBeltType;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isInteger(definition.teeth, TEETH_BOUNDS);

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Between the flanges." }
        isLength(definition.width, WIDTH_BOUNDS);

        annotation { "Name" : "Profile offset", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "How far the teeth are offset outward." }
        isLength(definition.profileOffset, PROFILE_OFFSET_BOUNDS);

        annotation { "Name" : "Flanges", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.flanges is boolean;

        annotation { "Name" : "Flange height", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Past the belt's pitch line." }
        isLength(definition.flangeHeight, FLANGE_HEIGHT_BOUNDS);

        annotation { "Name" : "Flange width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.flangeWidth, FLANGE_WIDTH_BOUNDS);

        annotation { "Name" : "Flange angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "How far the flanges' inner faces lean away from the belt." }
        isAngle(definition.flangeAngle, FLANGE_ANGLE_BOUNDS);

        annotation { "Name" : "Bore", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is boolean;

        annotation { "Name" : "Bore type", "Default" : PulleyBore.HEX, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.boreType is PulleyBore;

        annotation { "Name" : "Bore diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.boreDiameter, BORE_BOUNDS);

        annotation { "Name" : "Hex width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Across the hex's flats." }
        isLength(definition.hexWidth, BORE_BOUNDS);

        annotation { "Name" : "Bore offset", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "How far the bore's sides are offset outward." }
        isLength(definition.boreOffset, BORE_OFFSET_BOUNDS);

        annotation { "Name" : "Bore chamfer", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.boreChamfer is boolean;

        annotation { "Name" : "Chamfer distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.chamferDistance, ENTRANCE_CHAMFER_BOUNDS);

        annotation { "Name" : "Front boss", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.frontBoss is boolean;

        annotation { "Name" : "Front boss wall", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Around the bore." }
        isLength(definition.frontBossWall, BOSS_WALL_BOUNDS);

        annotation { "Name" : "Front boss height", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.frontBossHeight, BOSS_HEIGHT_BOUNDS);

        annotation { "Name" : "Back boss", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.backBoss is boolean;

        annotation { "Name" : "Back boss wall", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Around the bore." }
        isLength(definition.backBossWall, BOSS_WALL_BOUNDS);

        annotation { "Name" : "Back boss height", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.backBossHeight, BOSS_HEIGHT_BOUNDS);

        // An expression, so the configuration's Color text sets it (`#color`)
        annotation { "Name" : "Color", "Default" : "\"4DD188\"", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAnything(definition.color);
    }
    {
        const beltType = BELT_TYPES[definition.beltType];
        var profile = checkProfile(context, id + "error", definition, beltType);

        // Where the belt's pitch line sits, offset with the teeth: the flanges' slope starts at it, as Robot pulley's does
        profile.pitchRadius = getPulleyRadius(getBeltPitch(beltType), definition.teeth) + definition.profileOffset;

        extrudeTeeth(context, id + "teeth", definition, beltType, definition.profileOffset);
        const pulley = qCreatedBy(id + "teeth", EntityType.BODY);
        if (definition.flanges)
        {
            addFlanges(context, id + "flanges", definition, profile, pulley);
        }
        if (definition.bore)
        {
            addBore(context, id, definition, profile, pulley);
        }

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(PULLEY_PLANE),
                    "owner" : pulley
                });
        const appearance = definition.color is string ? parseColor(definition.color) : undefined;
        if (appearance == undefined)
        {
            addDebugEntities(context, pulley, DebugColor.BLUE);
            throw regenError("Unknown color, enter a hex code like 4DD188.", ["color"]);
        }
        setProperty(context, {
                    "entities" : pulley,
                    "propertyType" : PropertyType.NAME,
                    "value" : pulleyName(beltType, definition.teeth, definition.width, definition.bore ? definition.boreType : undefined)
                });
        setProperty(context, { "entities" : pulley, "propertyType" : PropertyType.VENDOR, "value" : CUSTOM_PULLEY_VENDOR });
        setProperty(context, { "entities" : pulley, "propertyType" : PropertyType.MATERIAL, "value" : PLASTIC });
        setProperty(context, { "entities" : pulley, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    });

/**
 * A pulley's name: `24T 5mm HTD Pulley, 10 mm wide, hex bore (Custom)`. Its record's is the same, less its teeth and width.
 * `boreType` is undefined with no bore.
 */
export function pulleyName(beltType is BeltType, teeth is number, width is ValueWithUnits, boreType) returns string
{
    const widthMm = roundToPrecision(width / millimeter, 2);
    const boreName = boreType == undefined ? "" : ", " ~ BORE_NAMES[boreType];
    return teeth ~ "T " ~ getBeltTypeName(beltType) ~ " Pulley, " ~ widthMm ~ " mm wide" ~ boreName ~ " (" ~ CUSTOM_PULLEY_VENDOR ~ ")";
}

/**
 * The teeth's profile (see `getPulleyProfile`). Throws where the profile offset closes them, showing them without it,
 * or where there are too few to have a profile at all.
 */
function checkProfile(context is Context, id is Id, definition is map, beltType is BeltType) returns map
{
    const profile = getPulleyProfile(beltType, definition.teeth, definition.profileOffset);
    if (hasTeeth(profile))
    {
        return profile;
    }
    if (!hasTeeth(getPulleyProfile(beltType, definition.teeth, 0 * meter)))
    {
        throw regenError("Too few teeth for this belt type, add teeth.", ["teeth"]);
    }
    extrudeTeeth(context, id, definition, beltType, 0 * meter);
    addDebugEntities(context, qCreatedBy(id, EntityType.BODY), DebugColor.BLUE);
    throw regenError("Profile offset is too large for this belt type's teeth.", ["profileOffset"], qNonCapEntity(id + "extrude", EntityType.FACE));
}

/**
 * Whether a profile's grooves, and the fillets beside them, have a size and fit between its lands.
 */
export predicate hasTeeth(profile is map)
{
    profile.grooveRadius > 0 * meter;
    profile.filletRadius > 0 * meter;
    profile.filletAngle != undefined;
}

function extrudeTeeth(context is Context, id is Id, definition is map, beltType is BeltType, profileOffset is ValueWithUnits)
{
    const region = sketchPulleyProfile(context, id + "profile", PULLEY_PLANE, beltType, definition.teeth, profileOffset);
    opExtrude(context, id + "extrude", {
                "entities" : region,
                "direction" : PULLEY_PLANE.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : definition.width / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : definition.width / 2
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "profile", EntityType.BODY));
}

/**
 * Adds a flange to each end of the teeth, its inner face leaning away from them. Throws where it leans further than the
 * flange is wide, showing how far.
 */
function addFlanges(context is Context, id is Id, definition is map, profile is map, pulley is Query)
{
    const radius = profile.pitchRadius;
    const top = radius + definition.flangeHeight;
    const lean = definition.flangeHeight * tan(definition.flangeAngle);
    if (lean > definition.flangeWidth - TOLERANCE.zeroLength * meter)
    {
        revolveBothEnds(context, id, definition, [vector(0 * meter, radius), vector(lean, top), vector(lean, radius)]);
        addDebugEntities(context, pulley, DebugColor.BLUE);
        throw regenError("Flanges are too narrow for their angle, widen them or reduce it.", ["flangeHeight", "flangeWidth", "flangeAngle"],
            qCreatedBy(id, EntityType.BODY));
    }
    // Square to the teeth, its inner face is one line from the axis
    const inner = tolerantEqualsZero(lean) ? [] : [vector(0 * meter, radius)];
    revolveBothEnds(context, id, definition, concatenateArrays([
                    [vector(0, 0) * meter],
                    inner,
                    [vector(lean, top), vector(definition.flangeWidth, top), vector(definition.flangeWidth, 0 * meter)]
                ]));
    opBoolean(context, id + "union", {
                "tools" : qUnion(pulley, qCreatedBy(id, EntityType.BODY)),
                "operationType" : BooleanOperationType.UNION
            });
}

/**
 * Revolves a closed profile about the pulley's axis, past each end of its teeth. Each of `points` is how far past the end
 * it is, then how far out from the axis.
 */
function revolveBothEnds(context is Context, id is Id, definition is map, points is array)
{
    const endPlane = plane(PULLEY_PLANE.origin + PULLEY_PLANE.normal * definition.width / 2, PULLEY_PLANE.x, PULLEY_PLANE.normal);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : endPlane });
    skPolyline(sketch, "profile", { "points" : append(points, points[0]) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "axis" : line(PULLEY_PLANE.origin, PULLEY_PLANE.normal),
                "angleForward" : 0 * radian
            });
    opPattern(context, id + "mirror", {
                "entities" : qCreatedBy(id + "revolve", EntityType.BODY),
                "transforms" : [mirrorAcross(PULLEY_PLANE)],
                "instanceNames" : ["back"]
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * The bore, as `cutBores` takes it: its size, and its offset, half its clearance.
 */
function pulleyBore(definition is map) returns Bore
{
    const shape = switch (definition.boreType) {
                PulleyBore.ROUND : BoreShape.ROUND,
                PulleyBore.HEX : BoreShape.HEX,
                PulleyBore.SPLINE_XS : BoreShape.SPLINE,
                PulleyBore.SPLINE_XL : BoreShape.SPLINE,
                PulleyBore.MAX_SPLINE : BoreShape.SPLINE
            };
    const splineType = switch (definition.boreType) {
                PulleyBore.SPLINE_XS : SplineType.SPLINE_XS,
                PulleyBore.SPLINE_XL : SplineType.SPLINE_XL,
                PulleyBore.MAX_SPLINE : SplineType.MAX_SPLINE,
                PulleyBore.ROUND : undefined,
                PulleyBore.HEX : undefined
            };
    const across = switch (shape) {
                BoreShape.ROUND : definition.boreDiameter,
                BoreShape.HEX : definition.hexWidth,
                BoreShape.SPLINE : splineType == undefined ? undefined : splineDiameter(splineType)
            };
    const sizeParameter = switch (shape) {
                BoreShape.ROUND : ["boreDiameter"],
                BoreShape.HEX : ["hexWidth"],
                BoreShape.SPLINE : ["boreType"]
            };
    return {
                "shape" : shape,
                "across" : across,
                "splineType" : splineType,
                "clearance" : definition.boreOffset * 2,
                "fit" : tolerantEqualsZero(definition.boreOffset) ? Fit.NONE : Fit.CUSTOM,
                // Only round and hex bores': a spline's teeth guide its shaft in, and the app's renderer can't chamfer them
                "chamfer" : definition.boreChamfer && shape != BoreShape.SPLINE ? definition.chamferDistance : undefined,
                "parameters" : definition.boreOffset > 0 * meter ? append(sizeParameter, "boreOffset") : sizeParameter,
                "chamferParameters" : ["chamferDistance"]
            } as Bore;
}

/**
 * Adds the bosses, and cuts the bore through them and the pulley. Throws where the bore reaches the teeth, or its chamfer
 * the outside of the pulley, or its offset is more than a spline takes, and warns where it leaves little under the teeth.
 */
function addBore(context is Context, id is Id, definition is map, profile is map, pulley is Query)
{
    var bore = pulleyBore(definition);
    const halfWidth = definition.width / 2 + (definition.flanges ? definition.flangeWidth : 0 * meter);
    const toolId = id + "boreTool";
    var tool;
    try
    {
        tool = boreTool(context, toolId, bore, PULLEY_PLANE, halfWidth * 1.5);
    }
    catch
    {
        // Offset past what its smallest arcs take: the bore's shown without it
        bore.clearance = 0 * meter;
        bore.fit = Fit.NONE;
        addDebugEntities(context, pulley, DebugColor.BLUE);
        throw regenError("Bore offset is too large for this spline.", ["boreOffset"], boreTool(context, id + "errorTool", bore, PULLEY_PLANE, halfWidth * 1.5));
    }
    cleanup(context, toolId + "deleteSketch", qCreatedBy(toolId, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const boreRadius = profileAcross(context, tool, PULLEY_PLANE) / 2;
    const grooveBottom = profile.grooveCenterRadius - profile.grooveRadius;
    if (boreRadius > grooveBottom - TOLERANCE.zeroLength * meter)
    {
        addDebugEntities(context, pulley, DebugColor.BLUE);
        const message = boreRadius < profile.landRadius ? "Bore cuts into the teeth, shrink it or add teeth." :
            "Bore is bigger than the pulley, shrink it or add teeth.";
        throw regenError(message, append(bore.parameters, "teeth"), tool);
    }
    opDeleteBodies(context, id + "deleteBoreTool", { "entities" : tool });

    // Each end of the bore: how far out the pulley reaches there
    const endRadius = definition.flanges ? profile.pitchRadius + definition.flangeHeight : grooveBottom;
    var length = halfWidth * 2;
    var endRadii = [endRadius, endRadius];
    for (var i, boss in [
                { "name" : "frontBoss", "add" : definition.frontBoss, "wall" : definition.frontBossWall, "height" : definition.frontBossHeight, "side" : 1 },
                { "name" : "backBoss", "add" : definition.backBoss, "wall" : definition.backBossWall, "height" : definition.backBossHeight, "side" : -1 }
            ])
    {
        if (boss.add)
        {
            const direction = PULLEY_PLANE.normal * boss.side;
            const bossPlane = plane(PULLEY_PLANE.origin + direction * halfWidth, direction, PULLEY_PLANE.x);
            endRadii[i] = boreRadius + boss.wall;
            length += boss.height;
            addBoss(context, id + boss.name, bossPlane, endRadii[i], boss.height, pulley);
        }
    }

    // How far the chamfer moves the bore's corners out: further than its distance at a hex's, whose sides it moves
    const chamferReach = bore.chamfer == undefined ? 0 * meter :
        bore.chamfer * (bore.shape == BoreShape.HEX ? 1 / cos(30 * degree) : 1);
    const chamferFits = bore.chamfer == undefined ||
        (boreRadius + chamferReach < min(endRadii) - TOLERANCE.zeroLength * meter && bore.chamfer * 2 < length - TOLERANCE.zeroLength * meter);
    if (!chamferFits)
    {
        bore.chamfer = undefined;
    }
    cutBores(context, id + "bore", bore, [PULLEY_PLANE], [undefined], [pulley], function(errorId is Id)
        {
            extrudeTeeth(context, errorId, definition, BELT_TYPES[definition.beltType], definition.profileOffset);
        });
    if (!chamferFits)
    {
        addDebugEntities(context, pulley, DebugColor.BLUE);
        throw regenError("Bore chamfer is too big for the pulley.", ["chamferDistance"], qCreatedBy(id + "bore" + "cut", EntityType.EDGE));
    }
    if (grooveBottom - boreRadius < THIN_WALL)
    {
        addDebugEntities(context, qCreatedBy(id + "bore" + "cut", EntityType.FACE), DebugColor.RED);
        reportFeatureWarning(context, id, "Bore leaves a thin wall under the teeth.", append(bore.parameters, "teeth"));
    }
}

/**
 * Adds a round boss of `radius` to the pulley, out from `bossPlane`.
 */
function addBoss(context is Context, id is Id, bossPlane is Plane, radius is ValueWithUnits, height is ValueWithUnits, pulley is Query)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : bossPlane });
    skCircle(sketch, "boss", { "center" : vector(0, 0) * meter, "radius" : radius });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : bossPlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : height
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    opBoolean(context, id + "union", {
                "tools" : qUnion(pulley, qCreatedBy(id + "extrude", EntityType.BODY)),
                "operationType" : BooleanOperationType.UNION
            });
}
