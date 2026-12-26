FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Sketches the shapes cut from a sprocket (sprockets/lib/shapes.ts), each repeated `count` times evenly about the axis,
 * the first turned `angle` from X:
 *
 * - `"hole"`: a circle `diameter` across, `radius` from the axis.
 * - `"slot"`: `width` wide with round ends, their centers `from` and `to`. With `holes`, it's two screws' holes run together.
 * - `"channel"`: as a slot, but with square ends at `from` and `to`.
 * - `"hex"`: a hexagon `across` its flats, centered `radius` from the axis, a corner `turn` from pointing out.
 * - `"window"`: the space between two spokes (see `windowSection`).
 */
export function skCutouts(sketch is Sketch, name is string, shapes is array)
{
    for (var i, shape in shapes)
    {
        for (var k = 0; k < shape.count; k += 1)
        {
            skCutout(sketch, name ~ i ~ "_" ~ k ~ "_", shape, rotation2d(shape.angle + k * 360 * degree / shape.count));
        }
    }
}

/**
 * The screws' holes among `shapes`: a map for each shape with any, of their `diameter` and their `centers`, each with the
 * direction its `wall` is in, as a slot's is on its outside.
 */
export function cutoutHoles(shapes is array) returns array
{
    var found = [];
    for (var shape in shapes)
    {
        var centers = [];
        for (var k = 0; k < shape.count; k += 1)
        {
            const turn = rotation2d(shape.angle + k * 360 * degree / shape.count);
            if (shape.shape == "hole")
            {
                centers = append(centers, { "center" : turn(vector(shape.radius, 0 * meter)), "wall" : turn(vector(1, 0)) });
            }
            else if (shape.holes ?? false)
            {
                const outward = turn(normalize(shape.to - shape.from));
                centers = concatenateArrays([centers, [{ "center" : turn(shape.from), "wall" : -outward }, { "center" : turn(shape.to), "wall" : outward }]]);
            }
        }
        if (centers != [])
        {
            found = append(found, { "diameter" : shape.shape == "hole" ? shape.diameter : shape.width, "centers" : centers });
        }
    }
    return found;
}

function skCutout(sketch is Sketch, name is string, shape is map, turn is function)
{
    if (shape.shape == "hole")
    {
        skCircle(sketch, name, { "center" : turn(vector(shape.radius, 0 * meter)), "radius" : shape.diameter / 2 });
    }
    else if (shape.shape == "hex")
    {
        const corner = shape.across / 2 / cos(30 * degree);
        const center = vector(shape.radius, 0 * meter);
        skRegularPolygon(sketch, name, {
                    "center" : turn(center),
                    "firstVertex" : turn(center + corner * vector(cos(shape.turn), sin(shape.turn))),
                    "sides" : 6
                });
    }
    else
    {
        for (var i, segment in shape.shape == "window" ? windowSection(shape) : slotSection(shape))
        {
            skSegment(sketch, name ~ i, segment, turn, false);
        }
    }
}

function slotSection(slot is map) returns array
{
    const along = normalize(slot.to - slot.from) * slot.width / 2;
    const across = vector(-along[1], along[0]);
    const isRound = slot.shape == "slot";
    return [
            { "start" : slot.from + across, "mid" : isRound ? slot.from - along : undefined, "end" : slot.from - across },
            { "start" : slot.from - across, "end" : slot.to - across },
            { "start" : slot.to - across, "mid" : isRound ? slot.to + along : undefined, "end" : slot.to + across },
            { "start" : slot.to + across, "end" : slot.from + across }
        ];
}

/**
 * One window between spokes, centered on X: between circles of radius `inner` and `outer`, its sides `spoke / 2` from
 * the centerlines of the spokes either side, six of them a turn. Its corners at the hub are filleted to `innerFillet`,
 * and at the rim to `outerFillet`.
 */
export function windowSection(window is map) returns array
{
    const half = 30 * degree;
    const hub = windowCorner(window.inner, window.innerFillet, window.spoke / 2, false);
    const rim = windowCorner(window.outer, window.outerFillet, window.spoke / 2, true);
    const lower = rotation2d(-half);
    const upper = function(point is Vector) returns Vector
        {
            return mirrorY(lower(point));
        };
    if (hub.side[0] >= rim.side[0] || lower(hub.circle)[1] >= 0 * meter)
    {
        throw regenError("Window is too narrow for its fillets.");
    }
    var section = [
        { "start" : lower(hub.circle), "mid" : vector(window.inner, 0 * meter), "end" : upper(hub.circle) },
        { "start" : upper(hub.side), "end" : upper(rim.side) },
        { "start" : upper(rim.circle), "mid" : vector(window.outer, 0 * meter), "end" : lower(rim.circle) },
        { "start" : lower(rim.side), "end" : lower(hub.side) }
    ];
    for (var corner in [hub, rim])
    {
        if (corner.mid != undefined)
        {
            section = append(section, { "start" : lower(corner.side), "mid" : lower(corner.mid), "end" : lower(corner.circle) });
            section = append(section, { "start" : upper(corner.side), "mid" : upper(corner.mid), "end" : upper(corner.circle) });
        }
    }
    return section;
}

/**
 * A window's corner on the spoke below it, whose centerline is X: where its fillet meets the spoke's side, the fillet's
 * middle, and where it meets the circle of `radius` the window is inside of (`isRim`) or outside of.
 */
function windowCorner(radius is ValueWithUnits, fillet is ValueWithUnits, side is ValueWithUnits, isRim is boolean) returns map
{
    const centerRadius = isRim ? radius - fillet : radius + fillet;
    const center = vector(sqrt(centerRadius ^ 2 - (side + fillet) ^ 2), side + fillet);
    const onSide = vector(center[0], side);
    const onCircle = center * radius / centerRadius;
    return {
            "side" : onSide,
            "mid" : tolerantEqualsZero(fillet) ? undefined : arcMiddle(center, onSide, onCircle),
            "circle" : onCircle
        };
}

/**
 * Sketches a line (`start` and `end`) or arc (and `mid`), its points mapped by `transform`, and reversed if `reversed`.
 */
export function skSegment(sketch is Sketch, name is string, segment is map, transform is function, reversed is boolean)
{
    const start = transform(reversed ? segment.end : segment.start);
    const end = transform(reversed ? segment.start : segment.end);
    if (segment.mid == undefined)
    {
        skLineSegment(sketch, name, { "start" : start, "end" : end });
    }
    else
    {
        skArc(sketch, name, { "start" : start, "mid" : transform(segment.mid), "end" : end });
    }
}

/**
 * A rotation of the sketch plane by `angle`, counterclockwise, as a function of a point.
 */
export function rotation2d(angle is ValueWithUnits) returns function
{
    return function(point is Vector) returns Vector
        {
            return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
        };
}

export function mirrorY(point is Vector) returns Vector
{
    return vector(point[0], -point[1]);
}

/**
 * The middle of an arc around `center` from `start` to `end`, the shorter way.
 */
export function arcMiddle(center is Vector, start is Vector, end is Vector) returns Vector
{
    return center + normalize(normalize(start - center) + normalize(end - center)) * norm(start - center);
}
