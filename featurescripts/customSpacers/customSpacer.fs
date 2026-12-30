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
// falconOutline
import(path : "pulleys/pulleyBody.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "customSpacers/customSpacerTables.gen.fs", version : "");

/**
 * Custom spacers, generated for FRCDesignApp, in a Part Studio whose configuration sets every parameter (see
 * customSpacerTables.ts), so this dialog is a flat list, with no conditions.
 *
 * Each is one part, from the origin up along Z, a hex bore's corner on X.
 */
const SIZE_BOUNDS = { (meter) : [1e-4, 0.0127, 10], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;
const OUTSIDE_BOUNDS = { (meter) : [1e-4, 0.01905, 10], (inch) : 0.75, (millimeter) : 20 } as LengthBoundSpec;
const SPACER_LENGTH_BOUNDS = { (meter) : [1e-4, 0.0254, 10], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const GAP_BOUNDS = { (meter) : [0, 0, 10], (inch) : 0, (millimeter) : 0 } as LengthBoundSpec;

/** Each bore, as `borePredicate`'s parameters. */
const BORES = {
        CustomSpacerBore.HEX_1_2_IN : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize._1_2_IN },
        CustomSpacerBore.ROUND : { "boreShape" : BoreShape.ROUND },
        CustomSpacerBore.HEX_3_8_IN : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize._3_8_IN },
        CustomSpacerBore.SPLINE_XS : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.SPLINE_XS },
        CustomSpacerBore.SPLINE_XL : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.SPLINE_XL },
        CustomSpacerBore.MAX_SPLINE : { "boreShape" : BoreShape.SPLINE, "splineType" : SplineType.MAX_SPLINE },
        CustomSpacerBore.FALCON : { "boreShape" : BoreShape.ROUND },
        CustomSpacerBore.HEX_CUSTOM : { "boreShape" : BoreShape.HEX, "boreHexSize" : BoreHexSize.CUSTOM }
    };

/** The parameters of the bores whose size is typed in. */
const BORE_SIZES = { CustomSpacerBore.ROUND : "boreDiameter", CustomSpacerBore.HEX_CUSTOM : "hexWidth" };

const SPACER_MATERIALS = {
        CustomSpacerMaterial.PLA : material("PLA", 1.24 * gram / centimeter ^ 3),
        CustomSpacerMaterial.PETG : material("PETG", 1.27 * gram / centimeter ^ 3),
        CustomSpacerMaterial.ABS : ABS,
        CustomSpacerMaterial.ONYX : PLASTIC,
        CustomSpacerMaterial.ACETAL : ACETAL,
        CustomSpacerMaterial.ALUMINUM : ALUMINUM
    };

annotation { "Feature Type Name" : "Custom spacer",
        "Feature Type Description" : "A round spacer of any size." ~ CREDIT }
export const customSpacer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Bore type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.boreType is CustomSpacerBore;

        annotation { "Name" : "Bore diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.boreDiameter, SIZE_BOUNDS);

        annotation { "Name" : "Hex width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Across the hex's flats." }
        isLength(definition.hexWidth, SIZE_BOUNDS);

        annotation { "Name" : "Fit", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.fit is Fit;

        annotation { "Name" : "Clearance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.fitClearance, FIT_CLEARANCE_BOUNDS);

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.outside, OUTSIDE_BOUNDS);

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.length, SPACER_LENGTH_BOUNDS);

        annotation { "Name" : "Snap-on gap", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "An opening in its side, so it snaps onto a shaft." }
        isLength(definition.gap, GAP_BOUNDS);

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is CustomSpacerMaterial;

        // An expression, so the configuration's Color text sets it (`#color`)
        annotation { "Name" : "Color", "Default" : "\"4DD188\"", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAnything(definition.color);
    }
    {
        const body = extrudeCircle(context, id + "spacer", definition.outside, definition.length);
        cutSpacerBore(context, id, definition, body);
        if (definition.gap > TOLERANCE.zeroLength * meter)
        {
            cutGap(context, id + "gap", definition, body);
        }
        addEndConnectors(context, id, body, 0 * meter, 0 * meter, definition.length);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        const appearance = definition.color is string ? parseColor(definition.color) : undefined;
        if (appearance == undefined)
        {
            addDebugEntities(context, body, DebugColor.BLUE);
            throw regenError("Unknown color, enter a hex code like 4DD188.", ["color"]);
        }
        const name = SPACER_MATERIAL_NAMES[definition.material] ~ " Spacer, " ~ SPACER_BORE_NAMES[definition.boreType] ~ " (" ~ CUSTOM_SPACER_VENDOR ~ ")";
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : CUSTOM_SPACER_VENDOR });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : SPACER_MATERIALS[definition.material] });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    });

function extrudeCircle(context is Context, id is Id, diameter is ValueWithUnits, length is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skCircle(sketch, "circle", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/** Cuts a slot from the bore out through its side, square to a hex bore's flats. */
function cutGap(context is Context, id is Id, definition is map, body is Query)
{
    fCuboid(context, id + "slot", {
                "corner1" : vector(-definition.gap / 2, 0 * meter, -definition.length / 8),
                "corner2" : vector(definition.gap / 2, definition.outside, definition.length * 1.125)
            });
    const tool = qCreatedBy(id + "slot", EntityType.BODY);
    if (definition.gap > definition.outside - 2 * TOLERANCE.zeroLength * meter)
    {
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError("Gap is wider than the spacer, shrink it.", ["gap"], tool);
    }
    opBoolean(context, id + "cut", { "tools" : tool, "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
}

/** Cuts the bore. Throws where it reaches the outside, or its clearance is more than its spline takes. */
function cutSpacerBore(context is Context, id is Id, definition is map, body is Query)
{
    const boreDefinition = mergeMaps(mergeMaps(definition, { "addBore" : true, "entranceChamfer" : false, "splineType" : SplineType.SPLINE_XS }), BORES[definition.boreType]);
    var bore = definitionBore(boreDefinition);
    if (definition.boreType == CustomSpacerBore.FALCON)
    {
        bore.outline = falconOutline();
    }
    bore.parameters = [BORE_SIZES[definition.boreType] ?? "boreType"];
    if (boreHasFit(boreDefinition) && definition.fit == Fit.CUSTOM && definition.fitClearance > 0 * meter)
    {
        bore.parameters = append(bore.parameters, "fitClearance");
    }
    // Shown as far as this past the spacer's ends, where what's cut goes through everything
    const shown = { "depth" : definition.length * 1.25 };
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
    if (profileAcross(context, tool, XY_PLANE) > definition.outside - 2 * TOLERANCE.zeroLength * meter)
    {
        addDebugEntities(context, body, DebugColor.BLUE);
        throw regenError("Bore is bigger than the spacer, shrink it or widen the outside.", append(bore.parameters, "outside"), tool);
    }
    opBoolean(context, id + "cut", { "tools" : tool, "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
}
