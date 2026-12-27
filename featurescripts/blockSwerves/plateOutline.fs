FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
// Also exports the specs a module marks its holes with
export import(path : "core/tappedHole.fs", version : "");

/**
 * The outlines REV's and The Thrifty Bot's block swerves are extruded from, and the shapes they share.
 *
 * An outline is an array of points and arcs (`arcAbout`), in order, joined by straight lines. A module's frame corner
 * is at the bottom right of its plates, seen from above, with its arms along -X and +Y. `side` says how it's built:
 * undefined as it's drawn, or mirrored to its other hand (`mirroredAbout`).
 */

/** A point, in inches. */
export function at(x is number, y is number) returns Vector
{
    return vector(x, y) * inch;
}

/** The shorter arc about `center` from `start` toward `end`, at `start`'s radius. */
export function arcAbout(center is Vector, start is Vector, end is Vector) returns map
{
    const radius = norm(start - center);
    return { "start" : start, "mid" : towards(center, (start + end) / 2, radius), "end" : towards(center, end, radius) };
}

/** The longer arc about `center` from `start` toward `end`, at `start`'s radius. */
export function longArcAbout(center is Vector, start is Vector, end is Vector) returns map
{
    const radius = norm(start - center);
    return { "start" : start, "mid" : towards(center, (start + end) / 2, -radius), "end" : towards(center, end, radius) };
}

/** The arc from `start` through `mid` to `end`. */
export function arcThrough(start is Vector, mid is Vector, end is Vector) returns map
{
    return { "start" : start, "mid" : mid, "end" : end };
}

/** The point `distance` from `from` in the direction of `to`. */
export function towards(from is Vector, to is Vector, distance is ValueWithUnits) returns Vector
{
    return from + normalize(to - from) * distance;
}

/** A side mirrored across the diagonal through `corner`, which swaps a module's two arms. */
export function mirroredAbout(corner is Vector) returns map
{
    return { "sum" : corner[0] + corner[1] };
}

/** Where `point`, or a unit-less direction, is on `side`. */
export function onSide(point is Vector, side) returns Vector
{
    if (side == undefined)
    {
        return point;
    }
    const sum = point[0] is ValueWithUnits ? side.sum : 0;
    return vector(sum - point[1], sum - point[0]);
}

/** `outline` mirrored to `side`, in reverse, which keeps its direction. */
export function outlineOnSide(outline is array, side) returns array
{
    if (side == undefined)
    {
        return outline;
    }
    return reverse(mapArray(outline, function(item)
            {
                return item is Vector ? onSide(item, side) :
                    { "start" : onSide(item.end, side), "mid" : onSide(item.mid, side), "end" : onSide(item.start, side) };
            }));
}

/**
 * An outline symmetric across the diagonal through `corner`.
 * @param outside : The arc round its frame corner.
 * @param half : What follows it, up to the diagonal.
 * @param inside : What crosses the diagonal between `half` and its mirror image: an array of points and arcs.
 */
export function symmetricOutline(corner is Vector, outside is map, half is array, inside is array) returns array
{
    return concatenateArrays([[outside], half, inside, outlineOnSide(half, mirroredAbout(corner))]);
}

/** `points`, and their mirror images across the diagonal through `corner`. */
export function withMirrored(corner is Vector, points is array) returns array
{
    return concatenateArrays([points, mapArray(points, point => onSide(point, mirroredAbout(corner)))]);
}

/** The arc round a plate's frame corner, from the edge along X to the one along Y. */
export function frameCornerArc(corner is Vector, radius is ValueWithUnits) returns map
{
    const center = corner + vector(-radius, radius);
    return arcAbout(center, center + vector(0 * meter, -radius), center + vector(radius, 0 * meter));
}

export function sketchOutline(sketch is Sketch, outline is array)
{
    for (var i, item in outline)
    {
        const next = outline[(i + 1) % size(outline)];
        const end = item is map ? item.end : item;
        const start = next is map ? next.start : next;
        if (item is map)
        {
            skArc(sketch, "arc" ~ i, item);
        }
        if (!tolerantEquals(end, start))
        {
            skLineSegment(sketch, "line" ~ i, { "start" : end, "end" : start });
        }
    }
}

/** Extrudes `outline` from `bottom` up to `top`. */
export function extrudeOutline(context is Context, id is Id, side, outline is array, bottom is ValueWithUnits, top is ValueWithUnits)
{
    extrudeAlong(context, id, horizontalPlane(bottom), top - bottom, function(sketch)
        {
            sketchOutline(sketch, outlineOnSide(outline, side));
        });
}

/** Extrudes a cylinder about each of `centers` from `bottom` up to `top`, each a body of its own. */
export function extrudeCylinders(context is Context, id is Id, side, centers is array, diameter is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits)
{
    for (var i, center in centers)
    {
        extrudeAlong(context, id + ("cylinder" ~ i), horizontalPlane(bottom), top - bottom, function(sketch)
            {
                skCircle(sketch, "circle", { "center" : onSide(center, side), "radius" : diameter / 2 });
            });
    }
}

/** The holes at `centers` up from `bottom` to `top`, for `finishModule` to mark. */
export function holesThrough(side, centers is array, bottom is ValueWithUnits, top is ValueWithUnits) returns array
{
    return mapArray(centers, function(center)
        {
            const place = onSide(center, side);
            return { "start" : vector(place[0], place[1], bottom), "direction" : Z_DIRECTION, "length" : top - bottom };
        });
}

/** Drills a hole into an edge from each of `starts`, `direction` its way in. Returns them, for `finishModule` to mark. */
export function extrudeEdgeHoles(context is Context, id is Id, side, starts is array, z is ValueWithUnits, direction is Vector, diameter is ValueWithUnits, depth is ValueWithUnits) returns array
{
    const inward = onSide(direction, side);
    var holes = [];
    for (var i, start in starts)
    {
        const place = onSide(start, side);
        const face = plane(vector(place[0], place[1], z), vector(inward[0], inward[1], 0));
        extrudeAlong(context, id + ("hole" ~ i), face, depth, function(sketch)
            {
                skCircle(sketch, "circle", { "center" : at(0, 0), "radius" : diameter / 2 });
            });
        holes = append(holes, { "start" : face.origin, "direction" : face.normal, "length" : depth, "blind" : true });
    }
    return holes;
}

/**
 * Builds a wheel, and a fork leg on each side of it.
 * @param wheel {{
 *      @field center {Vector} : In 3D, before `side`.
 *      @field axis {Vector} : A 2D unit vector, before `side`.
 *      @field diameter {ValueWithUnits}
 *      @field width {ValueWithUnits}
 *      @field legInset {ValueWithUnits} : The distance along the axis from the wheel's center to a leg.
 *      @field legThickness {ValueWithUnits}
 *      @field legOutline {array} : Across the wheel, and up from its center.
 *      @field legChamfer {ValueWithUnits} : @optional On the leg's outer face, all round but its top.
 * }}
 */
export function buildWheel(context is Context, id is Id, side, wheel is map)
{
    const middle = onSide(vector(wheel.center[0], wheel.center[1]), side);
    const center = vector(middle[0], middle[1], wheel.center[2]);
    const flat = onSide(wheel.axis, side);
    const axis = vector(flat[0], flat[1], 0);
    extrudeAlong(context, id + "wheel", planeAcross(center - axis * wheel.width / 2, axis), wheel.width, function(sketch)
        {
            skCircle(sketch, "wheel", { "center" : at(0, 0), "radius" : wheel.diameter / 2 });
        });
    for (var name, outward in { "legA" : axis, "legB" : -axis })
    {
        extrudeAlong(context, id + name, planeAcross(center + outward * wheel.legInset, outward), wheel.legThickness, function(sketch)
            {
                sketchOutline(sketch, wheel.legOutline);
            });
        if (wheel.legChamfer != undefined)
        {
            const edges = qCapEntity(id + name + "extrude", CapType.END, EntityType.EDGE);
            const topEdge = center + outward * (wheel.legInset + wheel.legThickness) + Z_DIRECTION * wheel.legOutline[0][1];
            opChamfer(context, id + name + "chamfer", {
                        "entities" : edges->qSubtraction(edges->qContainsPoint(topEdge)),
                        "chamferType" : ChamferType.EQUAL_OFFSETS,
                        "width" : wheel.legChamfer
                    });
        }
    }
}

/** The vertical plane at `origin` facing `normal`, its Y up. */
function planeAcross(origin is Vector, normal is Vector) returns Plane
{
    return plane(origin, normal, cross(Z_DIRECTION, normal));
}

function horizontalPlane(z is ValueWithUnits) returns Plane
{
    return plane(vector(0 * meter, 0 * meter, z), Z_DIRECTION, X_DIRECTION);
}

function extrudeAlong(context is Context, id is Id, sketchPlane is Plane, depth is ValueWithUnits, draw is function)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : sketchPlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
}

/** The solid bodies made under `id`. */
export function solidsOf(id is Id) returns Query
{
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/** Cuts the solids made under `id + "tools"` out of `targets`. */
export function cutTools(context is Context, id is Id, targets is Query)
{
    opBoolean(context, id + "cut", {
                "tools" : solidsOf(id + "tools"),
                "targets" : targets->qSubtraction(solidsOf(id + "tools")),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    deleteSketches(context, id);
}

function deleteSketches(context is Context, id is Id)
{
    opDeleteBodies(context, id + "deleteSketches", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
}

/**
 * Joins a module's solids into its one part, and gives it its mate connectors and properties.
 * @param definition {{
 *      @field name {string}
 *      @field vendor {string}
 *      @field url {string} : The page selling it.
 *      @field frameCorner {Vector} : The frame corner, on top of the frame, in 3D.
 *      @field holeGroups {array} : The holes a team mounts to: maps of `holes` and their `spec`, as `markHolesAt` takes them.
 * }}
 */
export function finishModule(context is Context, id is Id, definition is map) returns Query
{
    opBoolean(context, id + "union", {
                "tools" : solidsOf(id),
                "operationType" : BooleanOperationType.UNION
            });
    deleteSketches(context, id);
    const body = solidsOf(id);
    opMateConnector(context, id + "mateConnector", { "coordSystem" : WORLD_COORD_SYSTEM, "owner" : body });
    opMateConnector(context, id + "frameMateConnector", {
                "coordSystem" : coordSystem(definition.frameCorner, X_DIRECTION, -Z_DIRECTION),
                "owner" : body
            });
    for (var i, group in definition.holeGroups)
    {
        markHolesAt(context, id + ("mountingHoles" ~ i), body, group.holes, group.spec);
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : definition.name });
    setDescription(context, body, definition);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : definition.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
    return body;
}
