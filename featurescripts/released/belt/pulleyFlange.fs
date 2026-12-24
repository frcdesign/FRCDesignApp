FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/unitSystem.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");

/**
 * A pulley's flanges, which Robot pulley's and custom pulleys share.
 * @type {{
 *      @field height {ValueWithUnits} : How far out they reach, past where their slope starts.
 *      @field width {ValueWithUnits} : How wide each is.
 *      @field angle {ValueWithUnits} : How far their inner faces lean away from the belt.
 * }}
 */
export type PulleyFlange typecheck canBePulleyFlange;

export predicate canBePulleyFlange(value)
{
    value is map;
    isLength(value.height);
    isLength(value.width);
    isAngle(value.angle);
}

/**
 * A standard flange, which slopes at 45 degrees.
 */
export function standardPulleyFlange(beltType is BeltType, flangeSize is FlangeSize, unitSystem is UnitSystem) returns PulleyFlange
{
    return {
                "height" : getFlangeRadiusOffset(beltType, flangeSize, unitSystem),
                "width" : getFlangeWidth(beltType, flangeSize, unitSystem),
                "angle" : 45 * degree
            } as PulleyFlange;
}

/**
 * Adds `flange` to each end of `pulley`'s teeth, which are `teethWidth` wide and centered on `pulleyPlane`. Their slope
 * starts `radius` from the axis. Throws where they lean further than they're wide, showing how far.
 *
 * @param parameters {array} : The parameters which set `flange`, for the error.
 */
export function addPulleyFlanges(context is Context, id is Id, pulleyPlane is Plane, teethWidth is ValueWithUnits, radius is ValueWithUnits,
    flange is PulleyFlange, pulley is Query, parameters is array)
{
    const top = radius + flange.height;
    const lean = flange.height * tan(flange.angle);
    if (lean > flange.width - TOLERANCE.zeroLength * meter)
    {
        revolveFlanges(context, id, pulleyPlane, teethWidth, [vector(0 * meter, radius), vector(lean, top), vector(lean, radius)]);
        addDebugEntities(context, pulley, DebugColor.BLUE);
        throw regenError("Flanges are too narrow for their angle, widen them or reduce it.", parameters,
            qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID));
    }
    // Square to the teeth, its inner face is one line from the axis
    const inner = tolerantEqualsZero(lean) ? [] : [vector(0 * meter, radius)];
    revolveFlanges(context, id, pulleyPlane, teethWidth, concatenateArrays([
                    [vector(0, 0) * meter],
                    inner,
                    [vector(lean, top), vector(flange.width, top), vector(flange.width, 0 * meter)]
                ]));
    opBoolean(context, id + "boolean", {
                "tools" : qUnion(pulley, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)),
                "operationType" : BooleanOperationType.UNION
            });
}

/**
 * Revolves a closed profile about the pulley's axis, past each end of its teeth. Each of `points` is how far past the end
 * it is, then how far out from the axis.
 */
function revolveFlanges(context is Context, id is Id, pulleyPlane is Plane, teethWidth is ValueWithUnits, points is array)
{
    const endPlane = plane(pulleyPlane.origin + pulleyPlane.normal * teethWidth / 2, pulleyPlane.x, pulleyPlane.normal);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : endPlane });
    skPolyline(sketch, "profile", { "points" : append(points, points[0]) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "axis" : line(pulleyPlane.origin, pulleyPlane.normal),
                "angleForward" : 0 * radian
            });
    opPattern(context, id + "mirror", {
                "entities" : qCreatedBy(id + "revolve", EntityType.BODY),
                "transforms" : [mirrorAcross(pulleyPlane)],
                "instanceNames" : ["flangeCopy"]
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}
