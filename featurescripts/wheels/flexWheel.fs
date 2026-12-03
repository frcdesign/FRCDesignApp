FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * Flex wheels (`lib/flex.ts`): WCP's flex, AndyMark's compliant and The Thrifty Bot's squish wheels, with straight
 * spokes; REV's ION compliant wheels, with curved spokes; and Swyft's, with notches round the rim.
 *
 * Its `profile` revolved, less each ring of `windows` (`flexWindowSection`) and each of its `grooves`, an annulus
 * `inner` to `outer` between heights `bottom` and `top`, and its bore.
 */
export function buildFlexWheel(context is Context, id is Id, model is map) returns Query
{
    const body = flexBody(context, id + "body", model);
    for (var i, ring in model.windows)
    {
        cutFlexWindows(context, id + ("windows" ~ i), body, ring);
    }
    for (var i, groove in model.grooves)
    {
        cutGroove(context, id + ("groove" ~ i), body, groove);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            flexBody(context, errorId, model);
        });
    return body;
}

function flexBody(context is Context, id is Id, model is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    const count = size(model.profile);
    for (var i = 0; i < count; i += 1)
    {
        skLineSegment(sketch, "edge" ~ i, {
                    "start" : vector(model.profile[i][0], model.profile[i][1]) * millimeter,
                    "end" : vector(model.profile[(i + 1) % count][0], model.profile[(i + 1) % count][1]) * millimeter
                });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/**
 * Cuts `ring.count` windows (`flexWindowSection`) from `body`, the first turned `ring.angle`, from `ring.bottom` to
 * `ring.top`. One is sketched, and patterned: notches sketched together meet past the rim, closing a ring.
 */
function cutFlexWindows(context is Context, id is Id, body is Query, ring is map)
{
    const sketchPlane = plane(vector(0 * meter, 0 * meter, ring.bottom), Z_DIRECTION, X_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    skTurnedSection(sketch, "window", flexWindowSection(ring), ring.angle);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : ring.top - ring.bottom
            });
    var transforms = [];
    var names = [];
    for (var k = 1; k < ring.count; k += 1)
    {
        transforms = append(transforms, rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), k * 360 * degree / ring.count));
        names = append(names, "" ~ k);
    }
    opPattern(context, id + "pattern", {
                "entities" : qCreatedBy(id + "extrude", EntityType.BODY),
                "transforms" : transforms,
                "instanceNames" : names
            });
    opBoolean(context, id + "cut", {
                "tools" : qUnion([qCreatedBy(id + "extrude", EntityType.BODY), qCreatedBy(id + "pattern", EntityType.BODY)]),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

function cutGroove(context is Context, id is Id, body is Query, groove is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    skRectangle(sketch, "groove", { "firstCorner" : vector(groove.inner, groove.bottom), "secondCorner" : vector(groove.outer, groove.top) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "revolve", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/**
 * One window, as a section: a loop of `window.curves`, counterclockwise, each followed by a fillet of radius
 * `window.fillets[i]` to the next. A curve is a `line`, a point and a direction with the window on its left; a `circle`,
 * center and radius, the window `inside` it or out; or a `rim`, the wheel's rim, which the window runs out past. A
 * positive fillet rounds the window's corner; a negative one rounds the part's, its center outside the window. Where a
 * line's fillets overlap, they meet without it. `window.center` is a point inside the window, picking which way curves
 * meet. Numbers are in millimeters.
 */
export function flexWindowSection(window is map) returns array
{
    const curves = mapArray(window.curves, function(curve) { return flexCurve(curve); });
    const count = size(curves);
    var corners = [];
    for (var i = 0; i < count; i += 1)
    {
        corners = append(corners, flexCorner(curves[i], curves[(i + 1) % count], window.fillets[i], vector(window.center)));
    }

    // A line too short for its fillets: they meet at the point of the two nearest it
    var skipped = makeArray(count, false);
    for (var i = 0; i < count; i += 1)
    {
        const before = corners[(i + count - 1) % count];
        const after = corners[i];
        if (curves[i].direction != undefined && dot(after.start - before.end, curves[i].direction) < 0)
        {
            const meet = closestTo(circleCircle(before.center, before.radius, after.center, after.radius), before.end);
            corners[(i + count - 1) % count].end = meet;
            corners[i].start = meet;
            skipped[i] = true;
        }
    }

    var entities = [];
    for (var i = 0; i < count; i += 1)
    {
        const start = corners[(i + count - 1) % count].end;
        const end = corners[i].start;
        if (!skipped[i] && !tolerantEquals(start * millimeter, end * millimeter))
        {
            entities = concatenateArrays([entities, curveEntities(curves[i], start, end)]);
        }
        const corner = corners[i];
        if (corner.radius > 0 && !tolerantEquals(corner.start * millimeter, corner.end * millimeter))
        {
            entities = append(entities, sectionArc(corner.start, arcMiddle(corner.center, corner.radius, corner.start, corner.end), corner.end));
        }
    }
    return entities;
}

/** A curve as a map: a line's `point` and unit `direction`, or a circle's `center`, `radius` and side, `inside`. */
function flexCurve(curve is map) returns map
{
    if (curve.line != undefined)
    {
        const direction = normalize(vector(curve.line[2], curve.line[3]));
        return { "point" : vector(curve.line[0], curve.line[1]), "direction" : direction, "left" : vector(-direction[1], direction[0]), "rim" : false };
    }
    if (curve.rim != undefined)
    {
        return { "center" : vector(0, 0), "radius" : curve.rim, "inside" : true, "rim" : true };
    }
    return { "center" : vector(curve.circle[0], curve.circle[1]), "radius" : curve.circle[2], "inside" : curve.inside, "rim" : false };
}

/** A curve moved `distance` toward the window. A rim's window runs out past it, so its rounds move in. */
function offsetCurve(curve is map, distance is number) returns map
{
    if (curve.direction != undefined)
    {
        return mergeMaps(curve, { "point" : curve.point + curve.left * distance });
    }
    const inward = curve.inside || curve.rim;
    return mergeMaps(curve, { "radius" : curve.radius + (inward ? -distance : distance) });
}

/** Where two curves meet, rounded to `fillet`: its center and radius, and where it leaves the first and meets the second. */
function flexCorner(first is map, second is map, fillet is number, hint is Vector) returns map
{
    if (fillet == 0)
    {
        const point = closestTo(meeting(first, second), hint);
        return { "center" : point, "radius" : 0, "start" : point, "end" : point };
    }
    // A part's corner is rounded from outside the window: from the far side of a line, inside a rim
    const radius = abs(fillet);
    const lineDistance = fillet > 0 ? radius : -radius;
    const shift = function(curve is map) returns map
        {
            return offsetCurve(curve, curve.rim ? radius : lineDistance);
        };
    const center = closestTo(meeting(shift(first), shift(second)), hint);
    return { "center" : center, "radius" : radius, "start" : nearestPoint(first, center), "end" : nearestPoint(second, center) };
}

/** The point of a curve nearest `point`. */
function nearestPoint(curve is map, point is Vector) returns Vector
{
    if (curve.direction != undefined)
    {
        return curve.point + curve.direction * dot(point - curve.point, curve.direction);
    }
    return curve.center + normalize(point - curve.center) * curve.radius;
}

/** Where two curves cross. */
function meeting(first is map, second is map) returns array
{
    if (first.direction != undefined && second.direction != undefined)
    {
        const denominator = first.direction[0] * second.direction[1] - first.direction[1] * second.direction[0];
        const along = ((second.point[0] - first.point[0]) * second.direction[1] - (second.point[1] - first.point[1]) * second.direction[0]) / denominator;
        return [first.point + first.direction * along];
    }
    if (first.direction != undefined)
    {
        return lineCircle(first, second);
    }
    if (second.direction != undefined)
    {
        return lineCircle(second, first);
    }
    return circleCircle(first.center, first.radius, second.center, second.radius);
}

function lineCircle(line is map, circle is map) returns array
{
    const offset = line.point - circle.center;
    const b = dot(offset, line.direction);
    const discriminant = b ^ 2 - (dot(offset, offset) - circle.radius ^ 2);
    if (discriminant < 0)
    {
        throw regenError("A window's sides don't meet.");
    }
    return [line.point + line.direction * (-b - sqrt(discriminant)), line.point + line.direction * (-b + sqrt(discriminant))];
}

function circleCircle(firstCenter is Vector, firstRadius is number, secondCenter is Vector, secondRadius is number) returns array
{
    const between = secondCenter - firstCenter;
    const distance = norm(between);
    const along = (distance ^ 2 + firstRadius ^ 2 - secondRadius ^ 2) / (2 * distance);
    const across = firstRadius ^ 2 - along ^ 2;
    if (across < 0)
    {
        throw regenError("A window's sides don't meet.");
    }
    const unit = between / distance;
    const middle = firstCenter + unit * along;
    const normal = vector(-unit[1], unit[0]) * sqrt(across);
    return [middle + normal, middle - normal];
}

function closestTo(points is array, target is Vector) returns Vector
{
    var best = points[0];
    for (var point in points)
    {
        if (norm(point - target) < norm(best - target))
        {
            best = point;
        }
    }
    return best;
}

/** The middle of the shorter arc of a circle between two of its points. */
function arcMiddle(center is Vector, radius is number, start is Vector, end is Vector) returns Vector
{
    return center + normalize((start + end) / 2 - center) * radius;
}

/** A curve from `start` to `end`: a line or an arc, and a rim's run out past the rim and back. */
function curveEntities(curve is map, start is Vector, end is Vector) returns array
{
    if (curve.direction != undefined)
    {
        return [[0, start[0], start[1], end[0], end[1]]];
    }
    if (curve.rim)
    {
        const out = (curve.radius + 1) / curve.radius;
        return [
                [0, start[0], start[1], start[0] * out, start[1] * out],
                sectionArc(start * out, normalize(start + end) * (curve.radius + 1), end * out),
                [0, end[0] * out, end[1] * out, end[0], end[1]]
            ];
    }
    return [sectionArc(start, arcMiddle(curve.center, curve.radius, start, end), end)];
}

function sectionArc(start is Vector, middle is Vector, end is Vector) returns array
{
    return [1, start[0], start[1], middle[0], middle[1], end[0], end[1]];
}
