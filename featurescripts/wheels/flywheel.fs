FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * A flywheel (`lib/flywheel.ts`): a disc `width` thick and `diameter` across, its bottom rim chamfered by `chamfer`,
 * with its bore through it. Then it's cut by its bolt patterns (`holes`), its `rings` round the hub, its `windows`
 * (`cutWindows`) and its `pockets`, each a ring of copies of a section between two heights.
 */
export function buildFlywheel(context is Context, id is Id, model is map) returns Query
{
    const body = flywheelDisc(context, id + "disc", model);
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            flywheelDisc(context, errorId, model);
        });
    for (var i, holes in model.holes)
    {
        cutTurnedSections(context, id + ("holes" ~ i), body, mergeMaps(holes, {
                        "section" : [[2, holes.radius / millimeter, 0, holes.diameter / millimeter / 2]],
                        "bottom" : -model.width / 2,
                        "top" : model.width / 2
                    }));
    }
    for (var i, ring in model.rings)
    {
        cutRing(context, id + ("ring" ~ i), body, ring);
    }
    for (var i, windows in model.windows)
    {
        cutWindows(context, id + ("windows" ~ i), body, windows);
    }
    for (var i, pockets in model.pockets)
    {
        cutTurnedSections(context, id + ("pockets" ~ i), body, pockets);
    }
    return body;
}

function flywheelDisc(context is Context, id is Id, model is map) returns Query
{
    const half = model.width / 2;
    const radius = model.diameter / 2;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    var points = [vector(0 * meter, -half), vector(radius - model.chamfer, -half)];
    if (model.chamfer > 0 * meter)
    {
        points = append(points, vector(radius, model.chamfer - half));
    }
    points = concatenateArrays([points, [vector(radius, half), vector(0 * meter, half)]]);
    skPolyline(sketch, "profile", { "points" : append(points, points[0]) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/** Cuts the ring between radii `ring.inner` and `ring.outer`, from height `ring.bottom` to `ring.top`. */
function cutRing(context is Context, id is Id, body is Query, ring is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    skRectangle(sketch, "ring", { "firstCorner" : vector(ring.inner, ring.bottom), "secondCorner" : vector(ring.outer, ring.top) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    subtractTools(context, id, body, qCreatedBy(id + "revolve", EntityType.BODY));
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * Cuts `cut.count` copies of `cut.section` (in mm, as `skSection` draws it), the first turned `cut.angle` about the
 * axis and the rest evenly round it, from height `cut.bottom` to `cut.top`.
 */
function cutTurnedSections(context is Context, id is Id, body is Query, cut is map)
{
    const sketchPlane = plane(vector(0 * meter, 0 * meter, cut.bottom), Z_DIRECTION, X_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    for (var k = 0; k < cut.count; k += 1)
    {
        skTurnedSection(sketch, "cut" ~ k ~ "_", cut.section, cut.angle + k * 360 * degree / cut.count);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : cut.top - cut.bottom
            });
    subtractTools(context, id, body, qCreatedBy(id + "extrude", EntityType.BODY));
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

function subtractTools(context is Context, id is Id, body is Query, tools is Query)
{
    opBoolean(context, id + "cut", {
                "tools" : tools,
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}
