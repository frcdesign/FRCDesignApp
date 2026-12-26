FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/tappedHole.fs", version : "");

/**
 * What the elevator blocks are built from: prisms, and turned profiles, along X, Y or Z, united and cut, each piece in one
 * color. Every number is in inches, but where `buildPiece` takes a unit. A point across an axis is in the two directions
 * after it: (y, z) across X, (z, x) across Y and (x, y) across Z.
 *
 * Every part of a block is united into one, so a shaft is drawn `JOIN` over its bore, and a spacer `JOIN` into its
 * neighbor, rather than only touching.
 */

// fs check: ignore small-constant: how far pieces run into each other, not a tolerance
export const JOIN = 0.001;

/** A #10-32 tapped hole's drill, and a #10 screw's close clearance hole. */
export const TAPPED_10_32 = 0.159;
export const CLEARANCE_10 = 0.196;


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

/** A hexagon `across` its flats, with corners along its plane's x. */
export function hexagon(center is array, across is number) returns array
{
    return mapArray(range(0, 5), function(i is number) returns array
        {
            return [center[0] + across / sqrt(3) * cos(i * 60 * degree), center[1] + across / sqrt(3) * sin(i * 60 * degree)];
        });
}

/**
 * What to cut to round a rectangle's corner: `center` is the round's, and `side` points from it to the corner, each 1
 * or -1.
 */
export function roundingCut(center is array, side is array, radius is number) returns array
{
    const past = radius + 0.05;
    const middle = radius * sqrt(0.5);
    return [
            [center[0] + side[0] * past, center[1]],
            [center[0] + side[0] * past, center[1] + side[1] * past],
            [center[0], center[1] + side[1] * past],
            [center[0], center[1] + side[1] * radius],
            [center[0] + side[0] * radius, center[1], center[0] + side[0] * middle, center[1] + side[1] * middle]
        ];
}

/** All of the plane past `loop`, as far as `reach`: what to cut to leave a block its outline. */
export function outside(loop is array, reach is number) returns array
{
    return [rectangle([-reach, -reach], [reach, reach]), loop];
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

/**
 * A hole for a #10 screw, `diameter` across, from its head's seat at `from` out of the part at `to`: where it is, to mark,
 * once it's cut. `set` is what an assembly mounts on it by, where it isn't `holes`.
 */
export function mountingHole(axis is Vector, center is array, diameter is number, from is number, to is number, set) returns map
precondition
{
    set == undefined || set is string;
}
{
    return mergeMaps(cylinder(axis, center, diameter, min(from, to), max(from, to)), { "clearance" : diameter, "opening" : from, "blind" : false, "set" : set });
}

/**
 * A profile turned about `axis` (X, Y or Z, either way) through `base`, [x, y, z]: a loop of points [radius, height],
 * each height along `axis` from `base`.
 */
export function turned(base is array, axis is Vector, profile is array) returns map
{
    return { "axis" : axis, "base" : base, "profile" : profile };
}

export function tube(base is array, axis is Vector, inner is number, outer is number, length is number) returns map
{
    return turned(base, axis, [[inner / 2, 0], [outer / 2, 0], [outer / 2, length], [inner / 2, length]]);
}

/** A hex socket `depth` down from `top`, a height along `axis` from `base` as in `turned`. */
export function hexSocket(base is array, axis is Vector, across is number, top is number, depth is number) returns map
{
    const index = axisIndex(axis);
    const start = base[index] + axis[index] * top;
    const end = start - axis[index] * depth;
    return prism(axis * axis[index], min(start, end), max(start, end), [hexagon([base[(index + 1) % 3], base[(index + 2) % 3]], across)]);
}

/** Each solid's reflection in the plane through the origin across `axis`. */
export function mirrored(solids is array, axis is Vector) returns array
{
    const index = axisIndex(axis);
    return mapArray(solids, function(solid is map) returns map
        {
            const own = axisIndex(solid.axis);
            if (solid.profile != undefined)
            {
                solid.base[index] = -solid.base[index];
                solid.axis = own == index ? -solid.axis : solid.axis;
                return solid;
            }
            if (own == index)
            {
                const from = solid.from;
                solid.from = -solid.to;
                solid.to = -from;
                solid.opening = solid.opening == undefined ? undefined : -solid.opening;
                return solid;
            }
            const across = (index - own + 3) % 3 - 1;
            solid.loops = mapArray(solid.loops, function(loop)
                {
                    return mirroredLoop(loop, across);
                });
            return solid;
        });
}

/** The solids, and their reflections across `axis`. */
export function bothSides(solids is array, axis is Vector) returns array
{
    return concatenateArrays([solids, mirrored(solids, axis)]);
}

/** Each solid's reflection in the plane across `axis` at `at`. */
export function mirroredAbout(solids is array, axis is Vector, at is number) returns array
{
    return moved(mirrored(solids, axis), axis, 2 * at);
}

/** The solids moved `distance` along `axis`. */
export function moved(solids is array, axis is Vector, distance is number) returns array
{
    const index = axisIndex(axis);
    return mapArray(solids, function(solid is map) returns map
        {
            if (solid.profile != undefined)
            {
                solid.base[index] += distance;
                return solid;
            }
            const across = (index - axisIndex(solid.axis) + 3) % 3 - 1;
            if (across < 0)
            {
                solid.from += distance;
                solid.to += distance;
                solid.opening = solid.opening == undefined ? undefined : solid.opening + distance;
                return solid;
            }
            solid.loops = mapArray(solid.loops, function(loop)
                {
                    if (loop is map)
                    {
                        loop.center[across] += distance;
                        return loop;
                    }
                    return mapArray(loop, function(point is array) returns array
                        {
                            for (var i = across; i < size(point); i += 2)
                            {
                                point[i] += distance;
                            }
                            return point;
                        });
                });
            return solid;
        });
}

/**
 * A closed loop from one end's outline, from its corner at the most x to the one at the least: that end at +y, then its
 * reflection at -y.
 */
export function roundTrip(end is array) returns array
{
    return concatenateArrays([end, mirroredLoop(turnedBack(end), 1)]);
}

/** Part of a loop, from its last point back to its first. */
export function turnedBack(path is array) returns array
{
    // Each arc is written on the point it runs to
    var back = [];
    for (var i = size(path) - 1; i >= 0; i -= 1)
    {
        const next = i + 1 < size(path) ? path[i + 1] : [];
        back = append(back, size(next) == 4 ? [path[i][0], path[i][1], next[2], next[3]] : [path[i][0], path[i][1]]);
    }
    return back;
}

/** A loop's reflection: `across` is 0 for its first coordinate, 1 for its second. */
export function mirroredLoop(loop is map, across is number) returns map
{
    loop.center[across] = -loop.center[across];
    return loop;
}

export function mirroredLoop(loop is array, across is number) returns array
{
    return mapArray(loop, function(point is array) returns array
        {
            point[across] = -point[across];
            if (size(point) == 4)
            {
                point[across + 2] = -point[across + 2];
            }
            return point;
        });
}

// Which of X, Y and Z `axis` is along, either way
function axisIndex(axis is Vector) returns number
{
    return abs(axis[0]) > 0.5 ? 0 : (abs(axis[1]) > 0.5 ? 1 : 2);
}

// Builders

/**
 * Builds one piece of a block, in one color, from `stages`: arrays of solids, the first united, the next cut from it, the
 * next added, and so on. Its faces keep its color once the block's pieces are united.
 */
export function buildPiece(context is Context, id is Id, appearance is Color, stages is array)
{
    buildPiece(context, id, appearance, stages, inch);
}

/** `buildPiece` with one stage of each, its numbers in `unit`. */
export function buildPiece(context is Context, id is Id, appearance is Color, add is array, cut is array, unit is ValueWithUnits)
{
    buildPiece(context, id, appearance, cut == [] ? [add] : [add, cut], unit);
}

function buildPiece(context is Context, id is Id, appearance is Color, stages is array, unit is ValueWithUnits)
{
    for (var i, solids in stages)
    {
        const stageId = id + ("stage" ~ i);
        const piece = qUnion(evaluateQuery(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)));
        const made = buildSolids(context, stageId, solids, unit);
        if (i % 2 == 1)
        {
            opBoolean(context, stageId + "cut", { "tools" : made, "targets" : piece, "operationType" : BooleanOperationType.SUBTRACTION });
        }
        else if (i > 0 || size(solids) > 1)
        {
            opBoolean(context, stageId + "union", { "tools" : qUnion([piece, made]), "operationType" : BooleanOperationType.UNION });
        }
    }
    colorFaces(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), appearance);
}

export function colorFaces(context is Context, bodies is Query, appearance is Color)
{
    setProperty(context, {
                "entities" : qOwnedByBody(bodies, EntityType.FACE),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : appearance
            });
}

// Each solid's own body
function buildSolids(context is Context, id is Id, solids is array, unit is ValueWithUnits) returns Query
{
    var bodies = [];
    for (var i, solid in solids)
    {
        const solidId = id + ("solid" ~ i);
        if (solid.profile != undefined)
        {
            bodies = append(bodies, turnSolid(context, solidId, solid, unit));
            continue;
        }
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

function turnSolid(context is Context, id is Id, solid is map, unit is ValueWithUnits) returns Query
{
    const x = vector(solid.axis[1], solid.axis[2], solid.axis[0]);
    const origin = vector(solid.base) * unit;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(origin, cross(x, solid.axis), x) });
    sketchLoop(sketch, "profile", solid.profile, unit);
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(origin, solid.axis),
                "angleForward" : 2 * PI * radian
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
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

/** Marks the tapped and mounting holes among `solids`, cut in `body`, as the Hole feature marks them. */
export function markHoles(context is Context, id is Id, body is Query, solids is array)
{
    for (var i, hole in filter(solids, solid => solid.opening != undefined))
    {
        const across = crossPlane(hole.axis, hole.opening * inch);
        const starts = hole.opening == hole.from;
        const center = vector(hole.loops[0].center);
        markHolesAt(context, id + ("hole" ~ i), body, [{
                        "start" : planeToWorld(across, center * inch),
                        "direction" : hole.axis * (starts ? 1 : -1),
                        "length" : (hole.to - hole.from) * inch,
                        "blind" : hole.blind,
                        // Its x, which is a wall of a slot along its y
                        "wallDirection" : across.x,
                        "set" : hole.set
                    }], hole.spec ?? (hole.clearance == undefined ? TAPPED_HOLE_10_32 : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : hole.clearance * inch })));
    }
}
