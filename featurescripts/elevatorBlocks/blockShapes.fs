FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/tappedHole.fs", version : "");

/**
 * What the elevator blocks are built from: prisms and cylinders along X, Y or Z, united and cut, each piece in one color.
 * Every number is in inches, but where `buildPiece` takes a unit. A point across an axis is in the two directions after
 * it: (y, z) across X, (z, x) across Y and (x, y) across Z.
 *
 * Parts which only touch are drawn into each other instead, so their union doesn't depend on faces that coincide.
 */

/** A #10-32 tapped hole's drill, and a #10 screw's close clearance hole. */
export const TAPPED_10_32 = 0.159;
export const CLEARANCE_10 = 0.196;

const THREAD_10_32 = { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch, "tapDrillDiameter" : TAPPED_10_32 * inch };

// Loops: a circle is { "center", "radius" }; a path is an array of points, [x, y] reached by a line, or [x, y, mx, my]
// by an arc through (mx, my), its first point's from the last

export function circle(center is array, diameter is number) returns map
{
    return { "center" : center, "radius" : diameter / 2 };
}

export function rectangle(low is array, high is array) returns array
{
    return [low, [high[0], low[1]], high, [low[0], high[1]]];
}

export function roundedRectangle(low is array, high is array, radius is number) returns array
{
    return roundedLoop(rectangle(low, high), [radius, radius, radius, radius]);
}

/** A counterclockwise polygon with each corner rounded by its radius, 0 leaving it sharp. */
export function roundedLoop(points is array, radii is array) returns array
{
    var loop = [];
    for (var i, point in points)
    {
        if (radii[i] == 0)
        {
            loop = append(loop, point);
            continue;
        }
        const corner = vector(point);
        const before = normalize(vector(points[(i + size(points) - 1) % size(points)]) - corner);
        const after = normalize(vector(points[(i + 1) % size(points)]) - corner);
        const half = acos(dot(before, after)) / 2;
        const start = corner + before * radii[i] / tan(half);
        const end = corner + after * radii[i] / tan(half);
        const middle = corner + normalize(before + after) * radii[i] * (1 / sin(half) - 1);
        loop = concatenateArrays([loop, [[start[0], start[1]], [end[0], end[1], middle[0], middle[1]]]]);
    }
    return loop;
}

/** The outline a band pulled tight round `circles`, each [x, y, radius] and listed counterclockwise, takes. */
export function hull(circles is array) returns array
{
    const count = size(circles);
    // Out of the line from each circle to the next
    const normals = mapArray(range(0, count - 1), function(i is number) returns Vector
        {
            const from = circles[i];
            const to = circles[(i + 1) % count];
            const between = vector(to[0] - from[0], to[1] - from[1]);
            const along = normalize(between);
            const lean = (from[2] - to[2]) / norm(between);
            return along * lean + vector(along[1], -along[0]) * sqrt(1 - lean ^ 2);
        });
    var loop = [];
    for (var i, each in circles)
    {
        const center = vector(each[0], each[1]);
        const enter = normals[(i + count - 1) % count];
        const leave = normals[i];
        const turn = atan2(enter[0] * leave[1] - enter[1] * leave[0], dot(enter, leave));
        const half = (turn < 0 * degree ? turn + 360 * degree : turn) / 2;
        const middle = vector(enter[0] * cos(half) - enter[1] * sin(half), enter[0] * sin(half) + enter[1] * cos(half));
        const start = center + enter * each[2];
        const end = center + leave * each[2];
        const through = center + middle * each[2];
        loop = concatenateArrays([loop, [[start[0], start[1]], [end[0], end[1], through[0], through[1]]]]);
    }
    return loop;
}

/** A slot between two centers, `width` across. */
export function slot(from is array, to is array, width is number) returns array
{
    return hull([append(from, width / 2), append(to, width / 2)]);
}

/** Loops extruded along `axis` from `from` to `to`; a loop inside another is a hole. */
export function prism(axis is Vector, from is number, to is number, loops is array) returns map
{
    return { "axis" : axis, "from" : from, "to" : to, "loops" : loops };
}

export function cylinder(axis is Vector, center is array, diameter is number, from is number, to is number) returns map
{
    return prism(axis, from, to, [circle(center, diameter)]);
}

/** A #10-32 tapped hole through from `from` to `to`, or `blind`, opening at `from` into the part. */
export function tappedHole(axis is Vector, center is array, from is number, to is number) returns map
{
    return mergeMaps(cylinder(axis, center, TAPPED_10_32, min(from, to), max(from, to)), { "tapped" : true, "opening" : from, "blind" : false });
}

export function blindTappedHole(axis is Vector, center is array, from is number, to is number) returns map
{
    return mergeMaps(tappedHole(axis, center, from, to), { "blind" : true });
}

// Builders

/**
 * Builds one piece of a block, in one color: the solids `add` united, less the solids `cut`. Its faces keep its color
 * once the block's pieces are united.
 */
export function buildPiece(context is Context, id is Id, appearance is Color, add is array, cut is array)
{
    buildPiece(context, id, appearance, add, cut, inch);
}

/** `buildPiece`, its numbers in `unit`. */
export function buildPiece(context is Context, id is Id, appearance is Color, add is array, cut is array, unit is ValueWithUnits)
{
    const added = buildSolids(context, id + "add", add, unit);
    if (size(add) > 1)
    {
        opBoolean(context, id + "union", { "tools" : added, "operationType" : BooleanOperationType.UNION });
    }
    if (cut != [])
    {
        opBoolean(context, id + "cut", {
                    "tools" : buildSolids(context, id + "tools", cut, unit),
                    "targets" : added,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    setProperty(context, {
                "entities" : qOwnedByBody(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), EntityType.FACE),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : appearance
            });
}

/** Unites a block's pieces, then cuts what goes through more than one of them. */
export function uniteAndCut(context is Context, id is Id, bodies is Query, cut is array)
{
    const pieces = qUnion(evaluateQuery(context, bodies));
    if (evaluateQueryCount(context, pieces) > 1)
    {
        opBoolean(context, id + "union", { "tools" : pieces, "operationType" : BooleanOperationType.UNION });
    }
    opBoolean(context, id + "cut", {
                "tools" : buildSolids(context, id + "tools", cut, inch),
                "targets" : pieces,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

// Each solid's own body
function buildSolids(context is Context, id is Id, solids is array, unit is ValueWithUnits) returns Query
{
    var bodies = [];
    for (var i, solid in solids)
    {
        const solidId = id + ("solid" ~ i);
        const sketchPlane = crossPlane(solid.axis, solid.from * unit);
        const sketch = newSketchOnPlane(context, solidId + "sketch", { "sketchPlane" : sketchPlane });
        for (var j, loop in solid.loops)
        {
            sketchLoop(sketch, "loop" ~ j, loop, unit);
        }
        skSolve(sketch);
        opExtrude(context, solidId + "extrude", {
                    "entities" : qSketchRegion(solidId + "sketch", true),
                    "direction" : solid.axis,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : (solid.to - solid.from) * unit
                });
        bodies = append(bodies, qCreatedBy(solidId + "extrude", EntityType.BODY));
    }
    return qUnion(bodies);
}

// The plane across `axis`, X, Y or Z, `offset` along it, its x the direction after it
function crossPlane(axis is Vector, offset is ValueWithUnits) returns Plane
{
    return plane(axis * offset, axis, vector(axis[2], axis[0], axis[1]));
}

function sketchLoop(sketch is Sketch, id is string, loop is map, unit is ValueWithUnits)
{
    skCircle(sketch, id, { "center" : vector(loop.center) * unit, "radius" : loop.radius * unit });
}

function sketchLoop(sketch is Sketch, id is string, loop is array, unit is ValueWithUnits)
{
    var from = loop[size(loop) - 1];
    for (var i, to in loop)
    {
        const start = vector(from[0], from[1]) * unit;
        const end = vector(to[0], to[1]) * unit;
        if (size(to) == 4)
        {
            skArc(sketch, id ~ "." ~ i, { "start" : start, "mid" : vector(to[2], to[3]) * unit, "end" : end });
        }
        else if (!tolerantEquals(start, end))
        {
            skLineSegment(sketch, id ~ "." ~ i, { "start" : start, "end" : end });
        }
        from = to;
    }
}

/** Marks the tapped holes among `solids`, cut in `body`, as the Hole feature marks them. */
export function markTappedHoles(context is Context, id is Id, body is Query, solids is array)
{
    const tapped = filter(solids, solid => solid.tapped != undefined);
    for (var i, hole in tapped)
    {
        const across = crossPlane(hole.axis, hole.opening * inch);
        const center = vector(hole.loops[0].center) * inch;
        const into = hole.axis * (hole.opening == hole.from ? 1 : -1);
        const wall = planeToWorld(across, center + vector(TAPPED_10_32 / 2, 0) * inch) + into * (hole.to - hole.from) / 2 * inch;
        var marked = {
            // Found by where it is: the union of the block's pieces may give its face another's identity
            "faces" : qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)->qContainsPoint(wall),
            "coordSystem" : coordSystem(planeToWorld(across, center), across.x, into)
        };
        if (hole.blind)
        {
            marked.depth = (hole.to - hole.from) * inch;
        }
        setHoleAttributes(context, id + ("hole" ~ i), [marked], { "holeDiameter" : THREAD_10_32.tapDrillDiameter, "size" : THREAD_10_32.size, "thread" : THREAD_10_32 });
    }
}
