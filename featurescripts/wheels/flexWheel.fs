FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * Flex wheels (`lib/flex.ts`): WCP's flex, AndyMark's compliant and The Thrifty Bot's squish wheels, with straight or
 * tapered spokes; REV's ION compliant wheels, with curved ones; and Swyft's, with swept spokes and fins.
 *
 * A disc with its `hub`, or with `fins` round it, less its `counterbore`, each ring of `windows`, and its bore. Its
 * middle is at the origin.
 */
export function buildFlexWheel(context is Context, id is Id, model is map) returns Query
{
    const body = flexBody(context, id + "body", model);
    if (model.counterbore != undefined)
    {
        cutCounterbore(context, id + "counterbore", body, model.counterbore);
    }
    for (var i, ring in model.windows)
    {
        cutWindowRing(context, id + ("windows" ~ i), body, ring);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            flexBody(context, errorId, model);
        });
    return body;
}

/** The wheel before anything is cut from it: a finned disc's outline extruded, or `flexProfile` revolved. */
function flexBody(context is Context, id is Id, model is map) returns Query
{
    if (model.fins != undefined)
    {
        return extrudeSections(context, id, [finnedSection(model.diameter / 2, model.fins)], -model.width / 2, model.width / 2);
    }
    const profile = flexProfile(model);
    // By what each is, so a mate to its face lasts when the hub changes
    const names = model.hub == undefined ? ["bottom", "tread", "top", "axis"] :
        (model.hub.drafted ? ["hubBottom", "bottom", "tread", "top", "hubTop", "axis"] :
            ["hubBottom", "hubBottomWall", "bottom", "tread", "top", "hubTopWall", "hubTop", "axis"]);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var i, point in profile)
    {
        skLineSegment(sketch, names[i], { "start" : point, "end" : profile[(i + 1) % size(profile)] });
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
 * The points of half the wheel's section, as (radius, height): `diameter` across, `topDiameter` at its top where its rim
 * is drafted, and `width` wide at the rim. Its hub, inside `hub.diameter`, is `hub.width` wide: a step from the rest,
 * or where it's `hub.drafted`, sloping to the rim's width.
 */
export function flexProfile(model is map) returns array
{
    const zero = 0 * meter;
    const rim = model.diameter / 2;
    const topRim = model.topDiameter == undefined ? rim : model.topDiameter / 2;
    const half = model.width / 2;
    if (model.hub == undefined)
    {
        return [vector(zero, -half), vector(rim, -half), vector(topRim, half), vector(zero, half)];
    }
    const hub = model.hub.diameter / 2;
    const hubHalf = model.hub.width / 2;
    if (model.hub.drafted)
    {
        return [vector(zero, -hubHalf), vector(hub, -hubHalf), vector(rim, -half), vector(topRim, half), vector(hub, hubHalf), vector(zero, hubHalf)];
    }
    return [
            vector(zero, -hubHalf), vector(hub, -hubHalf), vector(hub, -half), vector(rim, -half),
            vector(topRim, half), vector(hub, half), vector(hub, hubHalf), vector(zero, hubHalf)
        ];
}

/**
 * The outline of a disc with `fins.count` fins round it, as a section: each a blade `fins.thickness` thick, its
 * centerline passing `fins.offset` left of the axis on its way out at `fins.angle`. Its tip is a full round reaching
 * `radius`, and its base is filleted to `fins.fillet` where it meets the disc, `fins.floor` in radius.
 */
export function finnedSection(radius is ValueWithUnits, fins is map) returns array
{
    const offset = fins.offset / millimeter;
    const half = fins.thickness / millimeter / 2;
    const fillet = fins.fillet / millimeter;
    const floor = fins.floor / millimeter;
    const tipRadius = radius / millimeter - half;
    const tip = vector(sqrt(tipRadius ^ 2 - offset ^ 2), offset);

    // Each side's fillet, in the fin's frame (its centerline along X), with where it meets the disc and the blade
    const base = function(side is number) returns map
        {
            const y = offset + side * (half + fillet);
            const center = vector(sqrt((floor + fillet) ^ 2 - y ^ 2), y);
            return { "center" : center, "onDisc" : center * floor / (floor + fillet), "onBlade" : vector(center[0], offset + side * half) };
        };
    const right = base(-1);
    const left = base(1);
    const next = turned(right.onDisc, 360 * degree / fins.count);
    const fin = [
            sectionArc(right.onDisc, arcMiddle(right.center, fillet, right.onDisc, right.onBlade), right.onBlade),
            sectionLine(right.onBlade, vector(tip[0], offset - half)),
            sectionArc(vector(tip[0], offset - half), tip + vector(half, 0), vector(tip[0], offset + half)),
            sectionLine(vector(tip[0], offset + half), left.onBlade),
            sectionArc(left.onBlade, arcMiddle(left.center, fillet, left.onBlade, left.onDisc), left.onDisc),
            sectionArc(left.onDisc, arcMiddle(vector(0, 0), floor, left.onDisc, next), next)
        ];

    var section = [];
    for (var k = 0; k < fins.count; k += 1)
    {
        section = concatenateArrays([section, turnedSection(fin, fins.angle + k * 360 * degree / fins.count)]);
    }
    return section;
}

/** Cuts the annulus between radii `inner` and `outer`, from height `bottom` to `top`, from `body`. */
function cutCounterbore(context is Context, id is Id, body is Query, counterbore is map)
{
    const circles = [[2, 0, 0, counterbore.outer / millimeter], [2, 0, 0, counterbore.inner / millimeter]];
    cutSections(context, id, body, [circles], counterbore.bottom, counterbore.top);
}

/** Cuts `ring.count` windows from `body`, the first turned `ring.angle`, from height `ring.bottom` to `ring.top`. */
function cutWindowRing(context is Context, id is Id, body is Query, ring is map)
{
    // Straight spokes' windows are `windowSection`'s; the rest name their sides
    const section = ring.sides == undefined ? windowSection(ring) : flexWindowSection(ring);
    var sections = [];
    for (var k = 0; k < ring.count; k += 1)
    {
        sections = append(sections, turnedSection(section, ring.angle + k * 360 * degree / ring.count));
    }
    cutSections(context, id, body, sections, ring.bottom, ring.top);
}

function cutSections(context is Context, id is Id, body is Query, sections is array, bottom is ValueWithUnits, top is ValueWithUnits)
{
    const tools = extrudeSections(context, id, sections, bottom, top);
    opBoolean(context, id + "cut", {
                "tools" : tools,
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Extrudes `sections`, sketched together, from height `bottom` to `top`. */
function extrudeSections(context is Context, id is Id, sections is array, bottom is ValueWithUnits, top is ValueWithUnits) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, bottom), Z_DIRECTION, X_DIRECTION) });
    for (var i, section in sections)
    {
        skSection(sketch, "section" ~ i ~ "_", section);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : top - bottom
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * One window, as a section: a loop of `window.sides`, counterclockwise, each with a `fillet` to the next. A side is a
 * line, out at `angle` and `offset` left of the axis, the window on its left; or an `arc`, its center and radius, the
 * window `inside` it or out. `window.center` is how far along X a point in the window is, picking which way its sides
 * meet. Numbers are in millimeters.
 */
export function flexWindowSection(window is map) returns array
{
    const sides = mapArray(window.sides, function(side) { return windowSide(side); });
    const count = size(sides);
    var corners = [];
    for (var i = 0; i < count; i += 1)
    {
        corners = append(corners, windowCorner(sides[i], sides[(i + 1) % count], window.sides[i].fillet, vector(window.center, 0)));
    }

    var entities = [];
    for (var i = 0; i < count; i += 1)
    {
        const side = sides[i];
        const corner = corners[i];
        const start = corners[(i + count - 1) % count].end;
        entities = append(entities, side.direction != undefined
                ? sectionLine(start, corner.start)
                : sectionArc(start, arcMiddle(side.center, side.radius, start, corner.start), corner.start));
        if (corner.radius > 0)
        {
            entities = append(entities, sectionArc(corner.start, arcMiddle(corner.center, corner.radius, corner.start, corner.end), corner.end));
        }
    }
    return entities;
}

/** A side as a map: a line's `point`, unit `direction` and `left` normal, or a circle's `center`, `radius` and `inside`. */
function windowSide(side is map) returns map
{
    if (side.arc != undefined)
    {
        return { "center" : vector(side.arc[0], side.arc[1]), "radius" : side.arc[2], "inside" : side.inside };
    }
    const direction = vector(cos(side.angle), sin(side.angle));
    const left = vector(-direction[1], direction[0]);
    return { "point" : left * side.offset, "direction" : direction, "left" : left };
}

/** A side moved `distance` into the window. */
function movedSide(side is map, distance is number) returns map
{
    if (side.direction != undefined)
    {
        return mergeMaps(side, { "point" : side.point + side.left * distance });
    }
    return mergeMaps(side, { "radius" : side.radius + (side.inside ? -distance : distance) });
}

/** Where two sides meet, rounded to `fillet`: its center and radius, and where it leaves the first and meets the second. */
function windowCorner(first is map, second is map, fillet is number, hint is Vector) returns map
{
    const center = closestTo(meeting(movedSide(first, fillet), movedSide(second, fillet)), hint);
    if (fillet == 0)
    {
        return { "center" : center, "radius" : 0, "start" : center, "end" : center };
    }
    return { "center" : center, "radius" : fillet, "start" : nearestPoint(first, center), "end" : nearestPoint(second, center) };
}

/** The point of a side nearest `point`. */
function nearestPoint(side is map, point is Vector) returns Vector
{
    if (side.direction != undefined)
    {
        return side.point + side.direction * dot(point - side.point, side.direction);
    }
    return side.center + normalize(point - side.center) * side.radius;
}

/** Where two sides cross. */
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

function sectionLine(start is Vector, end is Vector) returns array
{
    return [0, start[0], start[1], end[0], end[1]];
}

function sectionArc(start is Vector, middle is Vector, end is Vector) returns array
{
    return [1, start[0], start[1], middle[0], middle[1], end[0], end[1]];
}

function turned(point is Vector, angle is ValueWithUnits) returns Vector
{
    return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
}

/** A section's lines and arcs, turned `angle` about the axis. */
function turnedSection(section is array, angle is ValueWithUnits) returns array
{
    return mapArray(section, function(entity)
        {
            var result = [entity[0]];
            for (var i = 1; i < size(entity); i += 2)
            {
                const point = turned(vector(entity[i], entity[i + 1]), angle);
                result = concatenateArrays([result, [point[0], point[1]]]);
            }
            return result;
        });
}
