FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Exports Fit, a parameter type
export import(path : "core/bore.fs", version : "");
// parseColor, which reads the Color text
import(path : "color/colors.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");
// skAnsiSprocketProfile, and ansiToothForm
import(path : "sprockets/sprockets.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "customSprockets/customSprocketTables.gen.fs", version : "");

/**
 * Custom sprockets, generated for FRCDesignApp, in a Part Studio whose configuration sets every parameter (see
 * customSprocketTables.ts), so this dialog is a flat list, with no conditions.
 *
 * Each is one part along Z, centered on its teeth, one of their gaps on X.
 */
const TEETH_BOUNDS = { (unitless) : [9, 24, 120] } as IntegerBoundSpec;
const HOLE_COUNT_BOUNDS = { (unitless) : [1, 6, 48] } as IntegerBoundSpec;
const SPROCKET_BORE_BOUNDS = { (meter) : [1e-4, 0.0127, 1], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;
const HUB_DIAMETER_BOUNDS = { (meter) : [1e-3, 0.0254, 1], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const HUB_LENGTH_BOUNDS = { (meter) : [1e-3, 0.0127, 1], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;
const HOLE_CIRCLE_BOUNDS = { (meter) : [1e-3, 0.03175, 1], (inch) : 1.25, (millimeter) : 32 } as LengthBoundSpec;
const HOLE_BOUNDS = { (meter) : [1e-4, 0.0051, 1], (inch) : 0.201, (millimeter) : 5 } as LengthBoundSpec;

const CHAINS = { CustomSprocketChain.ANSI_25 : ChainType.ANSI_25, CustomSprocketChain.ANSI_35 : ChainType.ANSI_35 };

/** Each bore, as `borePredicate`'s parameters. */
const BORES = {
        CustomSprocketBore.HEX_1_2_IN : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize._1_2_IN },
        CustomSprocketBore.HEX_3_8_IN : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize._3_8_IN },
        CustomSprocketBore.SPLINE_XS : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.SPLINE_XS },
        CustomSprocketBore.SPLINE_XL : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.SPLINE_XL },
        CustomSprocketBore.MAX_SPLINE : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.MAX_SPLINE },
        CustomSprocketBore.ROUND : { "boreShape" : BoreShape.ROUND },
        CustomSprocketBore.HEX_CUSTOM : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize.CUSTOM }
    };

/** The parameters of the bores whose size is typed in. */
const BORE_SIZES = { CustomSprocketBore.ROUND : "boreDiameter", CustomSprocketBore.HEX_CUSTOM : "hexWidth" };

const SPROCKET_MATERIALS = {
        CustomSprocketMaterial.PLA : material("PLA", 1.24 * gram / centimeter ^ 3),
        CustomSprocketMaterial.PETG : material("PETG", 1.27 * gram / centimeter ^ 3),
        CustomSprocketMaterial.ABS : ABS,
        CustomSprocketMaterial.ONYX : PLASTIC,
        CustomSprocketMaterial.ALUMINUM : ALUMINUM,
        CustomSprocketMaterial.STEEL : STEEL
    };

annotation { "Feature Type Name" : "Custom sprocket",
        "Feature Type Description" : "A chain sprocket of any size." ~ CREDIT }
export const customSprocket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Chain", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.chain is CustomSprocketChain;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isInteger(definition.teeth, TEETH_BOUNDS);

        annotation { "Name" : "Bore type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.boreType is CustomSprocketBore;

        annotation { "Name" : "Bore diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.boreDiameter, SPROCKET_BORE_BOUNDS);

        annotation { "Name" : "Hex width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Across the hex's flats." }
        isLength(definition.hexWidth, SPROCKET_BORE_BOUNDS);

        annotation { "Name" : "Fit", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.fit is Fit;

        annotation { "Name" : "Clearance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.fitClearance, FIT_CLEARANCE_BOUNDS);

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is CustomSprocketMaterial;

        // An expression, so the configuration's Color text sets it (`#color`)
        annotation { "Name" : "Color", "Default" : "\"4DD188\"", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAnything(definition.color);

        annotation { "Name" : "Hub", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.hub is boolean;

        annotation { "Name" : "Hub diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.hubDiameter, HUB_DIAMETER_BOUNDS);

        annotation { "Name" : "Hub length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "From end to end, centered on the teeth." }
        isLength(definition.hubLength, HUB_LENGTH_BOUNDS);

        annotation { "Name" : "Holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.holes is boolean;

        annotation { "Name" : "Hole circle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "The diameter of the circle the holes are on." }
        isLength(definition.holeCircle, HOLE_CIRCLE_BOUNDS);

        annotation { "Name" : "Hole diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.holeDiameter, HOLE_BOUNDS);

        annotation { "Name" : "Hole count", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isInteger(definition.holeCount, HOLE_COUNT_BOUNDS);
    }
    {
        const chain = CHAINS[definition.chain];
        const thickness = SPROCKET_THICKNESSES[definition.chain];
        const length = definition.hub ? max(definition.hubLength, thickness) : thickness;

        const teethId = id + "teeth";
        const sketch = newSketchOnPlane(context, teethId + "sketch", { "sketchPlane" : XY_PLANE });
        skAnsiSprocketProfile(sketch, chain, definition.teeth, 0 * degree);
        skSolve(sketch);
        const body = extrudeBoth(context, teethId, thickness);

        // As far out as the bottoms of the teeth's gaps
        const root = ansiToothForm(chain, definition.teeth).seat[0];
        if (length > thickness)
        {
            const hub = extrudeCircles(context, id + "hub", [vector(0, 0) * meter], definition.hubDiameter, length);
            if (definition.hubDiameter / 2 > root - TOLERANCE.zeroLength * meter)
            {
                addDebugEntities(context, body, DebugColor.BLUE);
                throw regenError("Hub reaches the teeth, shrink it or add teeth.", ["hubDiameter", "teeth"], hub);
            }
            opBoolean(context, id + "union", { "tools" : qUnion([body, hub]), "operationType" : BooleanOperationType.UNION });
        }
        const boreRadius = definition.boreType == CustomSprocketBore.NONE ? 0 * meter : cutSprocketBore(context, id, definition, body, root, length);
        if (definition.holes)
        {
            cutHoles(context, id + "holes", definition, body, { "root" : root, "bore" : boreRadius, "length" : length });
        }
        addEndConnectors(context, id, body, 0 * meter, -length / 2, length / 2);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        const appearance = definition.color is string ? parseColor(definition.color) : undefined;
        if (appearance == undefined)
        {
            addDebugEntities(context, body, DebugColor.BLUE);
            throw regenError("Unknown color, enter a hex code like 4DD188.", ["color"]);
        }
        const name = definition.teeth ~ "T " ~ SPROCKET_CHAIN_NAMES[definition.chain] ~ " " ~ SPROCKET_MATERIAL_NAMES[definition.material] ~ " Sprocket" ~
            SPROCKET_BORE_NAMES[definition.boreType] ~ " (" ~ CUSTOM_SPROCKET_VENDOR ~ ")";
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : CUSTOM_SPROCKET_VENDOR });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : SPROCKET_MATERIALS[definition.material] });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    });

/** Extrudes the sketch in `id`, half of `length` each way. */
function extrudeBoth(context is Context, id is Id, length is ValueWithUnits) returns Query
{
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : length / 2
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function extrudeCircles(context is Context, id is Id, centers is array, diameter is ValueWithUnits, length is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var i, center in centers)
    {
        skCircle(sketch, "circle" ~ i, { "center" : center, "radius" : diameter / 2 });
    }
    skSolve(sketch);
    return extrudeBoth(context, id, length);
}

/**
 * Cuts the bore, and returns how far out it reaches. Throws where that's the teeth's gaps or the hub's outside, or its
 * clearance is more than its spline takes.
 */
function cutSprocketBore(context is Context, id is Id, definition is map, body is Query, root is ValueWithUnits, length is ValueWithUnits) returns ValueWithUnits
{
    const boreDefinition = mergeMaps(mergeMaps(definition, { "addBore" : true, "entranceChamfer" : false, "splineType" : SplineType.SPLINE_XS }), BORES[definition.boreType]);
    var bore = definitionBore(boreDefinition);
    bore.parameters = [BORE_SIZES[definition.boreType] ?? "boreType"];
    if (boreHasFit(boreDefinition) && definition.fit == Fit.CUSTOM && definition.fitClearance > 0 * meter)
    {
        bore.parameters = append(bore.parameters, "fitClearance");
    }
    // Shown as far as this past the sprocket's ends, where what's cut goes through everything
    const shown = { "depth" : length * 1.25 };
    var tool;
    try
    {
        tool = boreTool(context, id + "bore", mergeMaps(bore, shown), XY_PLANE);
    }
    catch
    {
        // Past what its smallest arcs take: the bore's shown without its clearance
        bore.clearance = 0 * meter;
        bore.fit = Fit.NONE;
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError("Clearance is too large for this spline.", ["fitClearance"], boreTool(context, id + "errorBore", mergeMaps(bore, shown), XY_PLANE));
    }
    const radius = profileAcross(context, tool, XY_PLANE) / 2;
    if (radius > root - TOLERANCE.zeroLength * meter)
    {
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError("Bore reaches the teeth, shrink it or add teeth.", append(bore.parameters, "teeth"), tool);
    }
    if (definition.hub && radius > definition.hubDiameter / 2 - TOLERANCE.zeroLength * meter)
    {
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError("Bore is bigger than the hub, shrink it or widen the hub.", append(bore.parameters, "hubDiameter"), tool);
    }
    opBoolean(context, id + "cut", { "tools" : tool, "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
    return radius;
}

/** Cuts the circle of holes, the first on Y. Throws where they reach the teeth, the bore or each other. */
function cutHoles(context is Context, id is Id, definition is map, body is Query, room is map)
{
    const circle = definition.holeCircle / 2;
    const hole = definition.holeDiameter / 2;
    const centers = mapArray(range(0, definition.holeCount - 1), function(index)
        {
            const angle = 90 * degree + index * 360 * degree / definition.holeCount;
            return circle * vector(cos(angle), sin(angle));
        });
    const least = TOLERANCE.zeroLength * meter;
    const apart = 2 * circle * sin(180 * degree / definition.holeCount);
    const problem = circle + hole > room.root - least ? { "message" : "Holes reach the teeth, shrink their circle or add teeth.", "parameters" : ["holeCircle", "holeDiameter", "teeth"] } :
        (circle - hole < room.bore + least ? { "message" : "Holes reach the bore, widen their circle.", "parameters" : ["holeCircle", "holeDiameter"] } :
        (definition.holeCount > 1 && apart < 2 * hole + least ? { "message" : "Holes overlap, use fewer or widen their circle.", "parameters" : ["holeCount", "holeCircle", "holeDiameter"] } : undefined));
    if (problem != undefined)
    {
        // Each on its own, as they may overlap
        for (var i, center in centers)
        {
            extrudeCircles(context, id + ("shown" ~ i), [center], definition.holeDiameter, room.length * 1.25);
        }
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError(problem.message, problem.parameters, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID));
    }
    subtract(context, id + "cut", body, extrudeCircles(context, id + "holes", centers, definition.holeDiameter, room.length * 1.25));
}
