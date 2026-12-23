FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * A wheel of rollers round a hub, omni or mecanum (`lib/rollers.ts`), as one part: the hub its `profile` revolved, less
 * its `windows`, with its bore; and its rollers, each on an axle whose ends sit in an `arm` square to it. The arms reach
 * the hub, or the `post`s between rollers, or where the model has a `plate`, the side plate on each face.
 *
 * `rollers` is a roller's shape about its own axis (`radius` at its middle, `endRadius` at its faces, `half` its length
 * either side, its axle's `axleRadius` and `axleHalf`), its side an arc, or straight with a `chamfer`; and its `rows`:
 * each `count` rollers `radius` from the axis at height `z`, the first at `angle` from X, each tilted `tilt` from its
 * tangent towards Z.
 *
 * The hub's own faces are built under `id + "molded"` and the rollers' under `id + "rollers"`, for `libraryWheel` to
 * color.
 */
export function buildRollerWheel(context is Context, id is Id, model is map) returns Query
{
    const hub = rollerHub(context, id, model);
    cutWheelBore(context, id + "bore", hub, model.bore, function(errorId is Id)
        {
            rollerHub(context, errorId, model);
        });
    const roller = revolvedRoller(context, id + "rollers" + "roller", model.rollers);
    const rollers = copyToPlaces(context, id + "rollers" + "places", roller, rollerPlaces(model.rollers.rows));
    // The hub goes first, so the union keeps it as the result
    opBoolean(context, id + "join", { "tools" : qUnion([hub, rollers]), "operationType" : BooleanOperationType.UNION });
    return qBodyType(qUnion([hub, rollers]), BodyType.SOLID);
}

/** The hub with everything holding the rollers, as one body, without its bore. */
function rollerHub(context is Context, id is Id, model is map) returns Query
{
    const rows = model.rollers.rows;
    var bodies = [revolvedHub(context, id + "molded", model)];
    if (model.plate != undefined)
    {
        for (var side in [["top", 1], ["bottom", -1]])
        {
            bodies = append(bodies, sidePlate(context, id + "plates" + side[0], model.plate, side[1]));
        }
    }
    if (model.post != undefined)
    {
        bodies = append(bodies, posts(context, id + "posts", model));
    }
    // A roller's other arm is its first turned half round its middle
    const turned = rotationAround(line(WORLD_ORIGIN, X_DIRECTION), 180 * degree);
    var places = [];
    for (var place in rollerPlaces(rows))
    {
        places = concatenateArrays([places, [place, place * turned]]);
    }
    const arm = model.plate == undefined ? hubArm(context, id + "arm", model.arm) : plateTab(context, id + "arm", model.arm, model.plate, rows[0]);
    bodies = append(bodies, copyToPlaces(context, id + "arms", arm, places));
    opBoolean(context, id + "unite", { "tools" : qUnion(bodies), "operationType" : BooleanOperationType.UNION });
    return qBodyType(qUnion(bodies), BodyType.SOLID);
}

function revolvedHub(context is Context, id is Id, model is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    skSection(sketch, "profile", model.profile);
    skSolve(sketch);
    const hub = revolveSketch(context, id);
    if (model.windows != undefined)
    {
        cutWindows(context, id + "windows", hub, model.windows);
    }
    return hub;
}

/** The plate on the wheel's top face (`side` 1) or its bottom (-1). */
function sidePlate(context is Context, id is Id, plate is map, side is number) returns Query
{
    const base = side > 0 ? plate.bottom : -plate.top;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(Z_DIRECTION * base, Z_DIRECTION, X_DIRECTION) });
    for (var edge in [["inner", plate.inner], ["outer", plate.outer]])
    {
        skCircle(sketch, edge[0], { "center" : vector(0, 0) * meter, "radius" : edge[1] });
    }
    skSolve(sketch);
    return extrudeSketch(context, id, qSketchRegion(id + "sketch", true), plate.top - plate.bottom);
}

/** A post between each two rollers of each row, as tall as the arms it holds. */
function posts(context is Context, id is Id, model is map) returns Query
{
    const post = model.post;
    const half = model.arm.side;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(-Z_DIRECTION * half, Z_DIRECTION, X_DIRECTION) });
    skRectangle(sketch, "post", { "firstCorner" : vector(post.inner, -post.side), "secondCorner" : vector(post.outer, post.side) });
    skSolve(sketch);
    const body = extrudeSketch(context, id, qSketchRegion(id + "sketch"), 2 * half);
    var places = [];
    for (var row in model.rollers.rows)
    {
        for (var k = 0; k < row.count; k += 1)
        {
            const turn = rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), row.angle + (k + 0.5) * 360 * degree / row.count);
            places = append(places, transform(Z_DIRECTION * row.z) * turn);
        }
    }
    return copyToPlaces(context, id + "places", body, places);
}

/** An arm off the hub at the end of a roller's axle towards +Z: the roller about Z at the origin, X out from the wheel's axis. */
function hubArm(context is Context, id is Id, arm is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(Z_DIRECTION * arm.start, Z_DIRECTION, X_DIRECTION) });
    skRectangle(sketch, "arm", { "firstCorner" : vector(-arm.inner, -arm.side), "secondCorner" : vector(arm.outer, arm.side) });
    skSolve(sketch);
    return extrudeSketch(context, id, qSketchRegion(id + "sketch"), arm.end - arm.start);
}

/** A side plate's tab, placed as `hubArm` is. It narrows to `rim`, inside the plate's rim, before it reaches the plate. */
function plateTab(context is Context, id is Id, arm is map, plate is map, row is map) returns Query
{
    const rise = abs(sin(row.tilt));
    const run = cos(row.tilt);
    // From the axle up to the plate's middle, where the tab's own middle meets it
    const reach = ((plate.bottom + plate.top) / 2 - (arm.start + arm.end) / 2 * rise) / run;
    const neck = reach - ((plate.top - plate.bottom) / 2 + (arm.end - arm.start) / 2 * rise) / run - 0.5 * millimeter;
    const across = arm.end * run - neck * rise;
    const rim = min(arm.outer, sqrt(plate.outer ^ 2 - across ^ 2) - row.radius - 0.5 * millimeter);

    // The plate is towards -Y where the roller leans up along its axis, and +Y where it leans down
    const up = row.tilt > 0 * degree ? -1 : 1;
    const zero = 0 * meter;
    const outer = arm.outer;
    const points = [
            vector(outer, zero),
            vector(rim, up * neck),
            vector(rim, up * reach),
            vector(-arm.inner, up * reach),
            vector(-arm.inner, -up * outer),
            vector(zero, -up * outer)
        ];
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(Z_DIRECTION * arm.start, Z_DIRECTION, X_DIRECTION) });
    for (var i = 0; i + 1 < size(points); i += 1)
    {
        skLineSegment(sketch, "side" ~ i, { "start" : points[i], "end" : points[i + 1] });
    }
    skArc(sketch, "round", { "start" : points[5], "mid" : vector(outer, -up * outer) * sqrt(0.5), "end" : points[0] });
    skSolve(sketch);
    return extrudeSketch(context, id, qSketchRegion(id + "sketch"), arm.end - arm.start);
}

/** A roller and its axle about Z, centered on the origin. */
function revolvedRoller(context is Context, id is Id, shape is map) returns Query
{
    const zero = 0 * meter;
    const half = shape.half;
    // From the axis at the axle's end round to where the roller's side starts, and the same below
    var top = [vector(zero, shape.axleHalf), vector(shape.axleRadius, shape.axleHalf), vector(shape.axleRadius, half), vector(shape.endRadius, half)];
    if (shape.chamfer != undefined)
    {
        top = append(top, vector(shape.radius, half - shape.chamfer));
    }
    const bottom = mapArray(top, function(point is Vector) returns Vector
        {
            return vector(point[0], -point[1]);
        });

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var side in [["top", top], ["bottom", bottom]])
    {
        for (var i = 0; i + 1 < size(top); i += 1)
        {
            skLineSegment(sketch, side[0] ~ i, { "start" : side[1][i], "end" : side[1][i + 1] });
        }
    }
    const start = top[size(top) - 1];
    const end = bottom[size(bottom) - 1];
    if (shape.chamfer != undefined)
    {
        skLineSegment(sketch, "side", { "start" : start, "end" : end });
    }
    else
    {
        skArc(sketch, "side", { "start" : start, "mid" : vector(shape.radius, zero), "end" : end });
    }
    skLineSegment(sketch, "axis", { "start" : top[0], "end" : bottom[0] });
    skSolve(sketch);
    return revolveSketch(context, id);
}

/** Each roller's place: from the origin, its axis on Z, to the wheel, its X out from the wheel's axis. */
function rollerPlaces(rows is array) returns array
{
    var places = [];
    for (var row in rows)
    {
        for (var k = 0; k < row.count; k += 1)
        {
            const angle = row.angle + k * 360 * degree / row.count;
            const out = vector(cos(angle), sin(angle), 0);
            const along = vector(-sin(angle), cos(angle), 0);
            const center = out * row.radius + Z_DIRECTION * row.z;
            places = append(places, toWorld(coordSystem(center, out, along * cos(row.tilt) + Z_DIRECTION * sin(row.tilt))));
        }
    }
    return places;
}

/** Moves `body` to the first of `places`, and copies of it to the rest: all of them. */
function copyToPlaces(context is Context, id is Id, body is Query, places is array) returns Query
{
    opPattern(context, id + "copies", {
                "entities" : body,
                "transforms" : subArray(places, 1),
                "instanceNames" : mapArray(range(1, size(places) - 1), function(i is number) returns string
                    {
                        return "copy" ~ i;
                    })
            });
    opTransform(context, id + "place", { "bodies" : body, "transform" : places[0] });
    return qUnion([body, qCreatedBy(id + "copies", EntityType.BODY)]);
}

/** Revolves the sketch at `id + "sketch"` about Z, and deletes it. */
function revolveSketch(context is Context, id is Id) returns Query
{
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/** Extrudes regions of the sketch at `id + "sketch"` up by `depth`, and deletes it. */
function extrudeSketch(context is Context, id is Id, regions is Query, depth is ValueWithUnits) returns Query
{
    opExtrude(context, id + "extrude", {
                "entities" : regions,
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "extrude", EntityType.BODY);
}
