FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
export import(path : "core/windows.fs", version : "");

/**
 * What every kind of wheel's builder shares: the plane its profile is revolved in, its bore, and (from `core/windows.fs`)
 * a ring of windows cut between spokes. Lengths in a model's fields carry units; sections are numbers in millimeters, as `skSection` takes.
 */

/** The XZ plane, with the sketch's X along the radius and its Y along the axis. */
export const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * Marks holes along the axis for what a team screws into them (`screw`, from `lib/common.ts`), their walls between the
 * heights `bottom` and `top`. Each of `centers` is a point across the axis.
 */
export function markScrewHoles(context is Context, id is Id, body is Query, centers is array, screw is map, diameter is ValueWithUnits,
    bottom is ValueWithUnits, top is ValueWithUnits)
{
    markHolesAt(context, id, body, mapArray(centers, function(center)
            {
                return { "start" : vector(center[0], center[1], bottom), "direction" : Z_DIRECTION, "length" : top - bottom };
            }), mergeMaps(screw, { "holeDiameter" : diameter }));
}

/** `count` points evenly round a circle of `radius`, the first at `angle` from X. */
export function pointsRound(count is number, radius is ValueWithUnits, angle is ValueWithUnits) returns array
{
    return mapArray(range(0, count - 1), function(k)
        {
            const turned = angle + k * 360 * degree / count;
            return vector(cos(turned), sin(turned)) * radius;
        });
}

/**
 * A wheel's bore, as `cutBores` cuts it, from the `bore` field `lib/common.ts` writes: a `"hex"` across its flats,
 * a first corner on X, a `"round"` of its diameter, a `"maxSpline"`, or an `"outline"`, a section.
 */
export function wheelBore(bore is map) returns Bore
{
    var result = { "clearance" : 0 * meter, "parameters" : ["bore"], "chamferParameters" : [] };
    if (bore.shape == "hex")
    {
        result.shape = BoreShape.HEX;
        result.across = bore.across;
        if (bore.cornerRadius != undefined)
        {
            result.cornerRadius = bore.cornerRadius;
        }
    }
    else if (bore.shape == "round")
    {
        result.shape = BoreShape.ROUND;
        result.across = bore.across;
    }
    else if (bore.shape == "maxSpline")
    {
        result.shape = BoreShape.SPLINE;
        result.splineType = SplineType.MAX_SPLINE;
        result.across = splineDiameter(SplineType.MAX_SPLINE);
    }
    else
    {
        // `boreTool` sketches an outline whatever its shape
        result.shape = BoreShape.ROUND;
        result.across = 0 * meter;
        result.outline = bore.outline;
    }
    return result as Bore;
}

/**
 * Cuts a model's bore through `body`, centered on the origin. `rebuild` builds the wheel again under the id it's given,
 * to show if the bore uses it up.
 */
export function cutWheelBore(context is Context, id is Id, body is Query, bore is map, rebuild is function)
{
    cutBores(context, id, wheelBore(bore), [XY_PLANE], [undefined], [body], rebuild);
}

/** A hex `across` its flats as a section, centered on X at `radius`, a corner `turn` round from pointing out along X. */
export function hexSection(radius is ValueWithUnits, across is ValueWithUnits, turn is ValueWithUnits) returns array
{
    const at = radius / millimeter;
    const corner = across / millimeter / sqrt(3);
    var entities = [];
    for (var k = 0; k < 6; k += 1)
    {
        const from = turn + k * 60 * degree;
        const to = from + 60 * degree;
        entities = append(entities, [0, at + corner * cos(from), corner * sin(from), at + corner * cos(to), corner * sin(to)]);
    }
    return entities;
}
