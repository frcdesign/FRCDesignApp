FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/moldedWheel.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * A crowned tread over a recessed, pocketed hub (`lib/stealth.ts`): AndyMark's Stealth wheels, The Thrifty Bot's 3 and
 * 4 in solid wheels and REV's ION grip wheels.
 *
 * Its rim is `rimWidth` wide, its faces rounding at `faceDiameter` into a crown from `edgeDiameter`, `edgeWidth` apart,
 * to `diameter`. A rim narrower than `width` sits on a hub `hubDiameter` across, chamfered out to `hubBaseDiameter`.
 * Each of `recesses` is an annulus between radii `inner` and `outer`, sunk `depth` into the face on its `side`.
 * Each of `pockets` is a ring of `count` windows (`windowSection`), or of slots (`slotSection`) where it has a
 * `slotWidth`, cut between each of its `depths`, round a boss at each hole they reach. `holes` go through.
 */
export function buildStealthWheel(context is Context, id is Id, model is map) returns Query
{
    const body = stealthBody(context, id + "body", model);
    for (var i, pockets in model.pockets)
    {
        for (var j, depth in pockets.depths)
        {
            cutPockets(context, id + ("pockets" ~ i ~ "_" ~ j), body, pockets, model.holes, depth);
        }
    }
    if (size(model.holes) > 0)
    {
        cutHoles(context, id + "holes", body, model);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            stealthBody(context, errorId, model);
        });
    markScrews(context, id + "screws", body, model);
    return body;
}

// A model's screws are all one size, and its recesses all reach across them or none
function markScrews(context is Context, id is Id, body is Query, model is map)
{
    const screws = filter(model.holes, hole => hole.screw != undefined);
    if (screws == [])
    {
        return;
    }
    var bottom = -model.width / 2;
    var top = model.width / 2;
    for (var recess in model.recesses)
    {
        if (screws[0].distance > recess.inner && screws[0].distance < recess.outer)
        {
            if (recess.side > 0)
            {
                top -= recess.depth;
            }
            else
            {
                bottom += recess.depth;
            }
        }
    }
    const centers = mapArray(screws, hole => vector(cos(hole.angle), sin(hole.angle)) * hole.distance);
    markScrewHoles(context, id, body, centers, screws[0].screw, screws[0].diameter, bottom, top);
}

function stealthBody(context is Context, id is Id, model is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    skSection(sketch, "profile", stealthProfile(model));
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/** The wheel's half section through its axis, as `skSection` draws it: around from the axis at its bottom face. */
export function stealthProfile(model is map) returns array
{
    // Each point is reached by a line, or by an arc through `mid`
    var path = faceProfile(model, -1);
    for (var side in [-1, 1])
    {
        const face = vector(model.faceDiameter / millimeter / 2, side * model.rimWidth / millimeter / 2);
        const edge = vector(model.edgeDiameter / millimeter / 2, side * model.edgeWidth / millimeter / 2);
        const corner = vector(face[0], edge[1]);
        const mid = corner + vector((edge[0] - face[0]) * cos(45 * degree), (face[1] - edge[1]) * sin(45 * degree));
        const rounded = !tolerantEquals(edge[0] * millimeter, face[0] * millimeter) && !tolerantEquals(edge[1] * millimeter, face[1] * millimeter);
        if (side == -1)
        {
            path = concatenateArrays([path, [rounded ? { "mid" : mid, "end" : edge } : edge, vector(model.diameter / millimeter / 2, 0)]]);
        }
        else
        {
            path = concatenateArrays([path, [edge, rounded ? { "mid" : mid, "end" : face } : face]]);
        }
    }
    const top = faceProfile(model, 1);
    for (var i = size(top) - 1; i >= 0; i -= 1)
    {
        path = append(path, top[i]);
    }
    path = append(path, path[0]);

    var entities = [];
    var at = path[0];
    for (var i = 1; i < size(path); i += 1)
    {
        if (path[i] is map)
        {
            entities = append(entities, [1, at[0], at[1], path[i].mid[0], path[i].mid[1], path[i].end[0], path[i].end[1]]);
            at = path[i].end;
        }
        else if (!tolerantEquals(norm(path[i] - at) * millimeter, 0 * meter))
        {
            entities = append(entities, [0, at[0], at[1], path[i][0], path[i][1]]);
            at = path[i];
        }
    }
    return entities;
}

// How far a hub's faces are sunk below its tread's, in millimeters: flush, they'd merge into one face, of one color
const HUB_STEP = 0.02;

/**
 * A face's points from the axis out to the rim, in millimeters: down into its recess, or out along its hub, and to where its
 * tread meets its hub.
 */
function faceProfile(model is map, side is number) returns array
{
    const half = model.width / millimeter / 2 - (model.treadDiameter == undefined ? 0 : HUB_STEP);
    const rim = model.rimWidth / millimeter / 2;
    const face = model.faceDiameter / millimeter / 2;
    var points = [vector(0, side * half)];
    for (var recess in model.recesses)
    {
        if (recess.side == side)
        {
            const floor = side * (model.width / 2 - recess.depth) / millimeter;
            // One round the axis has no inner wall
            points = recess.inner == 0 * meter ? [vector(0, floor)] :
                concatenateArrays([points, [vector(recess.inner / millimeter, side * half), vector(recess.inner / millimeter, floor)]]);
            points = concatenateArrays([points, [
                            vector(recess.outer / millimeter, floor),
                            vector(recess.outer / millimeter, side * half)
                        ]]);
        }
    }
    if (model.hubDiameter != undefined)
    {
        points = append(points, vector(model.hubDiameter / millimeter / 2, side * half));
        points = append(points, vector(model.hubBaseDiameter / millimeter / 2, side * rim));
    }
    if (model.treadDiameter != undefined)
    {
        points = append(points, vector(model.treadDiameter / millimeter / 2, side * half));
        points = append(points, vector(model.treadDiameter / millimeter / 2, side * rim));
    }
    return append(points, vector(face, side * rim));
}

/**
 * Cuts a ring of `pockets` between `depth.bottom` and `depth.top`, as `cutWindows` cuts windows, leaving a boss `pockets.boss`
 * across round each hole they reach.
 */
function cutPockets(context is Context, id is Id, body is Query, pockets is map, holes is array, depth is map)
{
    const section = pockets.slotWidth == undefined ? windowSection(pockets) : slotSection(pockets);
    const sketchPlane = plane(vector(0 * meter, 0 * meter, depth.bottom), Z_DIRECTION, X_DIRECTION);
    const extrude = { "direction" : Z_DIRECTION, "endBound" : BoundingType.BLIND, "endDepth" : depth.top - depth.bottom };
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    for (var k = 0; k < pockets.count; k += 1)
    {
        skTurnedSection(sketch, "pocket" ~ k ~ "_", section, pockets.angle + k * 360 * degree / pockets.count);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", mergeMaps(extrude, { "entities" : qSketchRegion(id + "sketch") }));
    const tools = qCreatedBy(id + "extrude", EntityType.BODY);

    var bossed = [];
    for (var hole in holes)
    {
        if (pockets.boss != undefined && hole.distance > pockets.inner && hole.distance < pockets.outer)
        {
            bossed = append(bossed, hole);
        }
    }
    if (bossed != [])
    {
        const bossSketch = newSketchOnPlane(context, id + "bossSketch", { "sketchPlane" : sketchPlane });
        for (var i = 0; i < size(bossed); i += 1)
        {
            skCircle(bossSketch, "boss" ~ i, {
                        "center" : vector(cos(bossed[i].angle), sin(bossed[i].angle)) * bossed[i].distance,
                        "radius" : pockets.boss / 2
                    });
        }
        skSolve(bossSketch);
        opExtrude(context, id + "bosses", mergeMaps(extrude, { "entities" : qCreatedBy(id + "bossSketch", EntityType.FACE) }));
        opBoolean(context, id + "leaveBosses", {
                    "tools" : qCreatedBy(id + "bosses", EntityType.BODY),
                    "targets" : tools,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    opBoolean(context, id + "cut", {
                "tools" : tools,
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketches", qUnion([qCreatedBy(id + "sketch", EntityType.BODY), qCreatedBy(id + "bossSketch", EntityType.BODY)]));
}

function cutHoles(context is Context, id is Id, body is Query, model is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var i = 0; i < size(model.holes); i += 1)
    {
        const hole = model.holes[i];
        skCircle(sketch, "hole" ~ i, {
                    "center" : vector(cos(hole.angle), sin(hole.angle)) * hole.distance,
                    "radius" : hole.diameter / 2
                });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "startBound" : BoundingType.THROUGH_ALL,
                "endBound" : BoundingType.THROUGH_ALL
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}
