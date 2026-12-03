FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");

/**
 * A ring of windows cut between spokes, as wheels, gears, pulleys and sprockets have. Sections are numbers in
 * millimeters, as `skSection` takes.
 */

/**
 * One window between spokes, centered on X, as a section: between circles of radius `inner` and `outer`, its sides
 * `spoke / 2` from the centerlines of the spokes either side, `count` of them a turn. Its corners at the hub are
 * filleted to `innerFillet`, and at the rim to `outerFillet`.
 */
export function windowSection(window is map) returns array
{
    const ri = window.inner / millimeter;
    const ro = window.outer / millimeter;
    const side = window.spoke / millimeter / 2;
    const half = 180 * degree / window.count;

    // Each corner on the side of the spoke below the window, in the spoke's frame (its centerline on X): where the
    // fillet meets the side, its middle, and where it meets the circle
    const corner = function(radius is number, fillet is number, outside is boolean) returns map
        {
            const centerRadius = outside ? radius - fillet : radius + fillet;
            const cy = side + fillet;
            if (centerRadius <= cy)
            {
                throw regenError("Window is too narrow for its fillets.");
            }
            const center = vector(sqrt(centerRadius ^ 2 - cy ^ 2), cy);
            const onSide = vector(center[0], side);
            const onCircle = center * radius / centerRadius;
            const chord = (onSide + onCircle) / 2 - center;
            const mid = fillet == 0 || norm(chord) == 0 ? onSide : center + chord * fillet / norm(chord);
            return { "side" : onSide, "mid" : mid, "circle" : onCircle };
        };
    const lower = function(point is Vector) returns Vector
        {
            return rotate2d(point, -half);
        };
    const upper = function(point is Vector) returns Vector
        {
            return rotate2d(vector(point[0], -point[1]), half);
        };

    const hub = corner(ri, window.innerFillet / millimeter, false);
    const rim = corner(ro, window.outerFillet / millimeter, true);
    if (hub.side[0] >= rim.side[0] || lower(hub.circle)[1] >= 0)
    {
        throw regenError("Window is too narrow for its fillets.");
    }

    var entities = [
        arcEntity(lower(hub.circle), vector(ri, 0), upper(hub.circle)),
        lineEntity(upper(hub.side), upper(rim.side)),
        arcEntity(upper(rim.circle), vector(ro, 0), lower(rim.circle)),
        lineEntity(lower(rim.side), lower(hub.side))
    ];
    for (var fillet in [[hub, window.innerFillet], [rim, window.outerFillet]])
    {
        if (fillet[1] > 0 * meter)
        {
            entities = append(entities, arcEntity(lower(fillet[0].side), lower(fillet[0].mid), lower(fillet[0].circle)));
            entities = append(entities, arcEntity(upper(fillet[0].side), upper(fillet[0].mid), upper(fillet[0].circle)));
        }
    }
    return entities;
}

/**
 * Cuts `windows.count` windows (`windowSection`) from `body`, the first centered at `windows.angle` (default 0) from X,
 * between heights `windows.bottom` and `windows.top`.
 */
export function cutWindows(context is Context, id is Id, body is Query, windows is map)
{
    const section = windowSection(windows);
    const angle = windows.angle == undefined ? 0 * degree : windows.angle;
    const sketchPlane = plane(vector(0 * meter, 0 * meter, windows.bottom), Z_DIRECTION, X_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    for (var k = 0; k < windows.count; k += 1)
    {
        skTurnedSection(sketch, "window" ~ k ~ "_", section, angle + k * 360 * degree / windows.count);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : windows.top - windows.bottom
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

function rotate2d(point is Vector, angle is ValueWithUnits) returns Vector
{
    return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
}

function lineEntity(start is Vector, end is Vector) returns array
{
    return [0, start[0], start[1], end[0], end[1]];
}

function arcEntity(start is Vector, mid is Vector, end is Vector) returns array
{
    return [1, start[0], start[1], mid[0], mid[1], end[0], end[1]];
}
