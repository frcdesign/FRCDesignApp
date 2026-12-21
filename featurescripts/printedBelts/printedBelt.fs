FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// parseColor, which reads the Color text
import(path : "color/robotColor.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "printedBelts/printedBeltTables.gen.fs", version : "");
// Robot belt's teeth: each belt type's pitch and tooth shape
import(path : "released/belt/robotBeltCommon.fs", version : "");

/**
 * 3D printed belts, generated for FRCDesignApp: a closed loop of timing belt with Robot belt's teeth, in a Part Studio
 * whose configuration sets every parameter and offers what each catalog prints (see printedBeltTables.ts), so this
 * dialog is a flat list, with no conditions.
 *
 * Each belt is a ring in the XY plane, its teeth inward, centered on the origin and as wide above it as below, with a
 * mate connector at the origin along its axis.
 */

const SKETCH_PLANE = plane(WORLD_ORIGIN, Z_DIRECTION, X_DIRECTION);

const WIDTH_BOUNDS = { (meter) : [1e-3, 0.009, 1], (inch) : 0.375, (millimeter) : 9 } as LengthBoundSpec;
const BACK_THICKNESS_BOUNDS = { (meter) : [1e-4, 0.0016, 0.05], (inch) : 0.0625, (millimeter) : 1.6 } as LengthBoundSpec;
const TEETH_BOUNDS = { (unitless) : [10, 60, 500] } as IntegerBoundSpec;

annotation { "Feature Type Name" : "Printed belt",
        "Feature Type Description" : "A 3D printed timing belt, its teeth inward, centered on the origin." ~ CREDIT }
export const printedBelt = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Belt type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.beltType is PrintedBeltType;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.width, WIDTH_BOUNDS);

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isInteger(definition.teeth, TEETH_BOUNDS);

        annotation { "Name" : "Back thickness", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.backThickness, BACK_THICKNESS_BOUNDS);

        // An expression, so the configuration's Color text sets it (`#color`)
        annotation { "Name" : "Color", "Default" : "\"4DD188\"", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAnything(definition.color);

        annotation { "Name" : "Catalog", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.catalog is PrintedBeltCatalog;
    }
    {
        const beltType = BELT_TYPES[definition.beltType];
        const appearance = definition.color is string ? parseColor(definition.color) : undefined;
        if (appearance == undefined)
        {
            throw regenError("Unknown color, enter a hex code like 4DD188.", ["color"]);
        }
        const width = printedBeltWidth(definition);
        const profile = printedBeltProfile(beltType, definition.teeth, definition.backThickness);

        // 1. Sketch the ring: its back, and the loop of teeth, fillets, and lands inside it
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : SKETCH_PLANE });
        skCircle(sketch, "back", { "center" : vector(0, 0) * meter, "radius" : profile.outerRadius });
        for (var i, arc in profile.arcs)
        {
            skArc(sketch, "arc" ~ i, arc);
        }
        skSolve(sketch);

        // 2. Extrude it, as wide above the origin as below
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(sketchId, true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : width / 2,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : width / 2
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setProperty(context, {
                    "entities" : body,
                    "propertyType" : PropertyType.NAME,
                    "value" : printedBeltName(beltType, width, definition.teeth, definition.backThickness)
                });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : PRINTED_BELT_VENDOR });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : TPU });
        setProperty(context, {
                    "entities" : body,
                    "propertyType" : PropertyType.APPEARANCE,
                    "value" : appearance
                });
    });

/**
 * The belt's width: the one its catalog prints its type in, else `definition.width`. The width input is hidden where
 * there's one, and keeps whatever it was set to before.
 */
export function printedBeltWidth(definition is map) returns ValueWithUnits
{
    const widths = PRINTED_BELT_WIDTHS[definition.catalog][definition.beltType];
    return widths != undefined && size(widths) == 1 ? widths[0] : definition.width;
}

/**
 * A printed belt's name, as its records name it but for its teeth: `60T 5mm HTD Printed Belt, 9 mm wide, 2.4 mm back (Custom)`.
 */
export function printedBeltName(beltType is BeltType, width is ValueWithUnits, teeth is number, backThickness is ValueWithUnits) returns string
{
    const widthMm = roundToPrecision(width / millimeter, 2);
    const backMm = roundToPrecision(backThickness / millimeter, 2);
    return teeth ~ "T " ~ getBeltTypeName(beltType) ~ " Printed Belt, " ~ widthMm ~ " mm wide, " ~ backMm ~ " mm back (" ~
        PRINTED_BELT_VENDOR ~ ")";
}

/**
 * The belt's section, in the sketch plane: the radius of its back, and the loop inside it, as `skArc` definitions
 * from the first tooth counterclockwise. Each tooth is Robot belt's circle (`getBeltModelInfo`), centered `toothOffset`
 * inside the pitch circle, joined to the lands between teeth by fillets of `toothFilletRadius`. The lands are
 * `insideThickness` inside the pitch circle, and the back `backThickness` outside them.
 *
 * @returns {{
 *      @field outerRadius {ValueWithUnits} : The radius of the belt's back.
 *      @field arcs {array} : Each tooth's fillet, tooth, fillet, and the land after it, each a map of `start`, `mid`
 *              and `end`.
 * }}
 */
export function printedBeltProfile(beltType is BeltType, teeth is number, backThickness is ValueWithUnits) returns map
{
    const info = getBeltModelInfo(beltType);
    const pitchRadius = teeth * getBeltPitch(beltType) / (2 * PI);
    const landRadius = pitchRadius - info.insideThickness;
    const toothCenter = pitchRadius - info.toothOffset;
    const toothRadius = info.toothRadius;
    const filletRadius = info.toothFilletRadius;

    // Each fillet's center is inside the land circle and outside the tooth, tangent to both: a triangle of the origin,
    // the tooth's center, and the fillet's, whose angle at the origin is how far round from the tooth it is
    const filletDistance = landRadius - filletRadius;
    const cosine = (filletDistance ^ 2 + toothCenter ^ 2 - (toothRadius + filletRadius) ^ 2) / (2 * filletDistance * toothCenter);
    const halfPitchAngle = PI / teeth * radian;
    if (abs(cosine) > 1 || acos(cosine) >= halfPitchAngle)
    {
        throw regenError("Too few teeth for this belt type, add teeth.", ["teeth"]);
    }
    const filletAngle = acos(cosine);

    // The first tooth's points, along X: each side's point on the land, its fillet's mid point, and its point on the tooth
    const center = vector(toothCenter, 0 * meter);
    var sides = [];
    for (var side in [-1, 1])
    {
        const direction = vector(cos(filletAngle), side * sin(filletAngle));
        const filletCenter = direction * filletDistance;
        const land = direction * landRadius;
        const tooth = center + (filletCenter - center) * toothRadius / (toothRadius + filletRadius);
        const mid = filletCenter + normalize(normalize(land - filletCenter) + normalize(tooth - filletCenter)) * filletRadius;
        sides = append(sides, [land, mid, tooth]);
    }
    const toothMid = vector(toothCenter - toothRadius, 0 * meter);
    const landMid = vector(cos(halfPitchAngle), sin(halfPitchAngle)) * landRadius;

    // Every tooth's, turned round the origin; each land ends where the next tooth's first fillet starts
    var points = [];
    for (var i = 0; i < teeth; i += 1)
    {
        const angle = 2 * PI * i / teeth * radian;
        points = append(points, {
                    "before" : mapArray(sides[0], function(point) { return turn(point, angle); }),
                    "toothMid" : turn(toothMid, angle),
                    "after" : mapArray(sides[1], function(point) { return turn(point, angle); }),
                    "landMid" : turn(landMid, angle)
                });
    }
    var arcs = [];
    for (var i = 0; i < teeth; i += 1)
    {
        const before = points[i].before;
        const after = points[i].after;
        const nextLand = points[(i + 1) % teeth].before[0];
        arcs = concatenateArrays([arcs, [
                        { "start" : before[0], "mid" : before[1], "end" : before[2] },
                        { "start" : before[2], "mid" : points[i].toothMid, "end" : after[2] },
                        { "start" : after[2], "mid" : after[1], "end" : after[0] },
                        { "start" : after[0], "mid" : points[i].landMid, "end" : nextLand }
                    ]]);
    }
    return { "outerRadius" : landRadius + backThickness, "arcs" : arcs };
}

function turn(point is Vector, angle is ValueWithUnits) returns Vector
{
    return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
}
