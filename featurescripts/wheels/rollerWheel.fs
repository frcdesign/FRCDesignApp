FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * A wheel of rollers round a hub, omni or mecanum (`lib/rollers.ts`): the hub its `profile` revolved, less its `windows`
 * and a pocket round each roller, with its bore; and its rollers, barrels on axles whose ends reach into the hub, so
 * hub and rollers are one part.
 *
 * `rollers` is a roller's shape about its own axis (`radius` at its middle, `endRadius` at its faces, `half` its length
 * either side, its axle's `axleRadius` and `axleHalf`), how far a pocket stands off it (`gap`), and its `rows`: each
 * `count` rollers `radius` from the axis at height `z`, the first at `angle` from X, each tilted `tilt` from its tangent
 * towards Z.
 */
export function buildRollerWheel(context is Context, id is Id, model is map) returns Query
{
    const hub = rollerWheelHub(context, id + "hub", model);
    cutWheelBore(context, id + "bore", hub, model.bore, function(errorId is Id)
        {
            rollerWheelHub(context, errorId, model);
        });
    const rollers = placeRollers(context, id + "rollers", model.rollers.rows, model.rollers);
    // The hub goes first, so the union keeps it as the result
    opBoolean(context, id + "join", { "tools" : qUnion([hub, rollers]), "operationType" : BooleanOperationType.UNION });
    return qBodyType(qUnion([hub, rollers]), BodyType.SOLID);
}

function rollerWheelHub(context is Context, id is Id, model is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    skSection(sketch, "profile", model.profile);
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    const hub = qCreatedBy(id + "revolve", EntityType.BODY);
    for (var i, windows in model.windows)
    {
        cutWindows(context, id + ("windows" ~ i), hub, windows);
    }
    const rollers = model.rollers;
    const pockets = placeRollers(context, id + "pockets", rollers.rows, pocketShape(rollers));
    opBoolean(context, id + "cut", { "tools" : pockets, "targets" : hub, "operationType" : BooleanOperationType.SUBTRACTION });
    return hub;
}

/** The room a roller is given: its barrel, `gap` bigger all round, with no axle. */
function pocketShape(rollers is map) returns map
{
    return {
            "radius" : rollers.radius + rollers.gap,
            "endRadius" : rollers.endRadius + rollers.gap,
            "half" : rollers.half + rollers.gap
        };
}

/**
 * Builds a roller of `shape` (`rollers`, or `pocketShape`, which has no axle) about Z, then moves it, and copies of it,
 * to each place in `rows`: all of them.
 */
function placeRollers(context is Context, id is Id, rows is array, shape is map) returns Query
{
    const half = shape.half;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    const zero = 0 * meter;
    var corners = [vector(zero, -half), vector(shape.endRadius, -half)];
    var top = [vector(shape.endRadius, half), vector(zero, half)];
    if (shape.axleHalf != undefined)
    {
        corners = [vector(zero, -shape.axleHalf), vector(shape.axleRadius, -shape.axleHalf), vector(shape.axleRadius, -half), vector(shape.endRadius, -half)];
        top = [vector(shape.endRadius, half), vector(shape.axleRadius, half), vector(shape.axleRadius, shape.axleHalf), vector(zero, shape.axleHalf)];
    }
    for (var i = 0; i + 1 < size(corners); i += 1)
    {
        skLineSegment(sketch, "bottom" ~ i, { "start" : corners[i], "end" : corners[i + 1] });
    }
    skArc(sketch, "barrel", { "start" : vector(shape.endRadius, -half), "mid" : vector(shape.radius, zero), "end" : vector(shape.endRadius, half) });
    for (var i = 0; i + 1 < size(top); i += 1)
    {
        skLineSegment(sketch, "top" ~ i, { "start" : top[i], "end" : top[i + 1] });
    }
    skLineSegment(sketch, "axis", { "start" : top[size(top) - 1], "end" : corners[0] });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));

    var transforms = [];
    for (var row in rows)
    {
        for (var k = 0; k < row.count; k += 1)
        {
            const angle = row.angle + k * 360 * degree / row.count;
            const out = vector(cos(angle), sin(angle), 0);
            const along = vector(-sin(angle), cos(angle), 0);
            const center = out * row.radius + vector(0 * meter, 0 * meter, row.z);
            transforms = append(transforms, toWorld(coordSystem(center, out, along * cos(row.tilt) + Z_DIRECTION * sin(row.tilt))));
        }
    }
    const roller = qCreatedBy(id + "revolve", EntityType.BODY);
    opPattern(context, id + "copies", {
                "entities" : roller,
                "transforms" : subArray(transforms, 1),
                "instanceNames" : mapArray(range(1, size(transforms) - 1), function(i is number) returns string
                    {
                        return "copy" ~ i;
                    })
            });
    opTransform(context, id + "place", { "bodies" : roller, "transform" : transforms[0] });
    return qCreatedBy(id, EntityType.BODY);
}
