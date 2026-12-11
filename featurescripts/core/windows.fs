FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");

/**
 * A ring of windows cut between spokes, as wheels, gears, pulleys and sprockets have. Sections are numbers in
 * millimeters, as `skSection` takes.
 */

/**
 * One window between spokes, centered on X, as a section: between circles of radius `inner` and `outer`, its sides
 * `spoke / 2` from the centerlines of the spokes either side, `count` of them a turn. Its corners at the hub are
 * filleted to `innerFillet`, and at the rim to `outerFillet`.
 */
export function windowSection(window is map) returns array
{
    const ri = window.inner / millimeter;
    const ro = window.outer / millimeter;
    const side = window.spoke / millimeter / 2;
    const half = 180 * degree / window.count;

    // Each corner on the side of the spoke below the window, in the spoke's frame (its centerline on X): where the
    // fillet meets the side, its middle, and where it meets the circle
    const corner = function(radius is number, fillet is number, outside is boolean) returns map
        {
            const centerRadius = outside ? radius - fillet : radius + fillet;
            const cy = side + fillet;
            if (centerRadius <= cy)
            {
                throw regenError("Window is too narrow for its fillets.");
            }
            const center = vector(sqrt(centerRadius ^ 2 - cy ^ 2), cy);
            const onSide = vector(center[0], side);
            const onCircle = center * radius / centerRadius;
            const chord = (onSide + onCircle) / 2 - center;
            const mid = fillet == 0 || norm(chord) == 0 ? onSide : center + chord * fillet / norm(chord);
            return { "side" : onSide, "mid" : mid, "circle" : onCircle };
        };
    const lower = function(point is Vector) returns Vector
        {
            return rotate2d(point, -half);
        };
    const upper = function(point is Vector) returns Vector
        {
            return rotate2d(vector(point[0], -point[1]), half);
        };

    const hub = corner(ri, window.innerFillet / millimeter, false);
    const rim = corner(ro, window.outerFillet / millimeter, true);
    if (hub.side[0] >= rim.side[0] || lower(hub.circle)[1] >= 0)
    {
        throw regenError("Window is too narrow for its fillets.");
    }

    var entities = [
        arcEntity(lower(hub.circle), vector(ri, 0), upper(hub.circle)),
        lineEntity(upper(hub.side), upper(rim.side)),
        arcEntity(upper(rim.circle), vector(ro, 0), lower(rim.circle)),
        lineEntity(lower(rim.side), lower(hub.side))
    ];
    for (var fillet in [[hub, window.innerFillet], [rim, window.outerFillet]])
    {
        if (fillet[1] > 0 * meter)
        {
            entities = append(entities, arcEntity(lower(fillet[0].side), lower(fillet[0].mid), lower(fillet[0].circle)));
            entities = append(entities, arcEntity(upper(fillet[0].side), upper(fillet[0].mid), upper(fillet[0].circle)));
        }
    }
    return entities;
}

/**
 * A window as `windowSection` draws it, clipped round the one of `bosses` it reaches, if any: each boss a `center`
 * (a 2D vector, in the window's frame), a `radius` and a `fillet`. The boss's arc stands in for the window's edge
 * there, filleted into the rest.
 */
export function clippedWindowSection(window is map, bosses is array) returns array
{
    const ri = window.inner / millimeter;
    const ro = window.outer / millimeter;
    const side = window.spoke / millimeter / 2;
    const half = 180 * degree / window.count;
    // Each side's normal into the window: the window is where a point's dot with it is more than `side`
    const lowerNormal = vector(sin(half), cos(half));
    const upperNormal = vector(sin(half), -cos(half));

    var clips = [];
    for (var boss in bosses)
    {
        const center = vector(boss.center[0] / millimeter, boss.center[1] / millimeter);
        const radius = boss.radius / millimeter;
        if (norm(center) + radius > ri && norm(center) - radius < ro && dot(center, lowerNormal) > side - radius &&
            dot(center, upperNormal) > side - radius)
        {
            clips = append(clips, { "center" : center, "radius" : radius, "fillet" : boss.fillet / millimeter });
        }
    }
    if (clips == [])
    {
        return windowSection(window);
    }
    if (size(clips) > 1)
    {
        throw regenError("Window is too narrow for its bosses.");
    }
    const boss = clips[0];

    const innerFillet = window.innerFillet / millimeter;
    const outerFillet = window.outerFillet / millimeter;
    const lower = clippedSide(ri, ro, side, lowerNormal, innerFillet, outerFillet, boss, -1);
    const upper = clippedSide(ri, ro, side, upperNormal, innerFillet, outerFillet, boss, 1);
    var entities = [
        arcEntity(upper.rim.circle, vector(ro, 0), lower.rim.circle),
        lineEntity(lower.hub.side, lower.rim.side),
        lineEntity(upper.hub.side, upper.rim.side)
    ];
    for (var corner in [lower.hub, lower.rim, upper.hub, upper.rim])
    {
        if (corner.mid != undefined)
        {
            entities = append(entities, arcEntity(corner.side, corner.mid, corner.circle));
        }
    }
    // From the lower side's hub corner round to the upper's: along the window's inner edge, or the boss
    var from = lower.hub.circle;
    var onBoss = lower.onBoss;
    for (var fillet in [lower.toBoss, upper.toBoss])
    {
        if (fillet != undefined)
        {
            const start = onBoss ? fillet.boss : fillet.edge;
            entities = append(entities, onBoss ? bossArc(boss, from, start) : edgeArc(ri, from, start));
            if (fillet.mid != undefined)
            {
                entities = append(entities, arcEntity(fillet.edge, fillet.mid, fillet.boss));
            }
            from = onBoss ? fillet.edge : fillet.boss;
            onBoss = !onBoss;
        }
    }
    entities = append(entities, onBoss ? bossArc(boss, from, upper.hub.circle) : edgeArc(ri, from, upper.hub.circle));
    return entities;
}

/**
 * One side of a clipped window: its corner at the rim, and at the hub, round the boss where the boss's fillet meets the
 * side further out than the inner edge's (`onBoss`). Where it doesn't, `toBoss` is the fillet from the inner edge
 * onto the boss on this side (`turn` -1 toward -Y, 1 toward +Y), if the boss reaches the edge there.
 */
function clippedSide(ri is number, ro is number, side is number, normal is Vector, innerFillet is number, outerFillet is number,
    boss is map, turn is number) returns map
{
    const rim = sideCorner(normal, side, ro, outerFillet, true);
    const hub = sideCorner(normal, side, ri, innerFillet, false);
    const along = vector(-normal[1], normal[0]);
    const grown = boss.radius + boss.fillet;
    // The boss's fillet onto the side: its center `fillet` into the window from the side, `grown` from the boss's
    const offset = normal * (side + boss.fillet);
    const b = dot(offset - boss.center, along);
    const discriminant = b ^ 2 - squaredNorm(offset - boss.center) + grown ^ 2;
    if (discriminant > 0)
    {
        const first = offset + along * (-b + sqrt(discriminant));
        const second = offset + along * (-b - sqrt(discriminant));
        const center = norm(first) > norm(second) ? first : second;
        const onSide = center - normal * boss.fillet;
        if (norm(onSide) > norm(hub.side))
        {
            const onBoss = boss.center + (center - boss.center) * boss.radius / grown;
            return {
                    "rim" : rim,
                    "hub" : { "side" : onSide, "mid" : boss.fillet == 0 ? undefined : filletMiddle(center, onSide, onBoss, boss.fillet), "circle" : onBoss },
                    "onBoss" : true
                };
        }
    }
    // The boss's fillet onto the inner edge: its center `ri + fillet` from the axis, `grown` from the boss's
    const reach = ri + boss.fillet;
    const distance = norm(boss.center);
    const x = (reach ^ 2 - grown ^ 2 + distance ^ 2) / (2 * distance);
    if (reach ^ 2 <= x ^ 2)
    {
        return { "rim" : rim, "hub" : hub, "onBoss" : false };
    }
    const toward = boss.center / distance;
    const center = toward * x + vector(-toward[1], toward[0]) * sqrt(reach ^ 2 - x ^ 2) * turn;
    const onEdge = center * ri / reach;
    const onBoss = boss.center + (center - boss.center) * boss.radius / grown;
    return {
            "rim" : rim,
            "hub" : hub,
            "onBoss" : false,
            "toBoss" : { "edge" : onEdge, "mid" : boss.fillet == 0 ? undefined : filletMiddle(center, onEdge, onBoss, boss.fillet), "boss" : onBoss }
        };
}

/**
 * A window's corner between its side (where a point's dot with `normal`, into the window, is `side`) and a circle about
 * the axis of `radius`, the window inside it (`outside`) or outside: where its fillet meets the side, the fillet's
 * middle, and where it meets the circle.
 */
function sideCorner(normal is Vector, side is number, radius is number, fillet is number, outside is boolean) returns map
{
    const centerRadius = outside ? radius - fillet : radius + fillet;
    const offset = side + fillet;
    if (centerRadius <= offset)
    {
        throw regenError("Window is too narrow for its fillets.");
    }
    const along = vector(-normal[1], normal[0]);
    // Of the two points on the offset side that far from the axis, the one toward the window, along +X
    var center = normal * offset + along * sqrt(centerRadius ^ 2 - offset ^ 2);
    if (center[0] < 0)
    {
        center = normal * offset - along * sqrt(centerRadius ^ 2 - offset ^ 2);
    }
    const onSide = center - normal * fillet;
    const onCircle = center * radius / centerRadius;
    return { "side" : onSide, "mid" : fillet == 0 ? undefined : filletMiddle(center, onSide, onCircle, fillet), "circle" : onCircle };
}

function filletMiddle(center is Vector, start is Vector, end is Vector, fillet is number) returns Vector
{
    const chord = (start + end) / 2 - center;
    return center + chord * fillet / norm(chord);
}

function edgeArc(radius is number, start is Vector, end is Vector) returns array
{
    return arcEntity(start, normalize(start + end) * radius, end);
}

/** The boss's arc between two points on it, the shorter way round. */
function bossArc(boss is map, start is Vector, end is Vector) returns array
{
    const from = atan2(start[1] - boss.center[1], start[0] - boss.center[0]);
    var sweep = atan2(end[1] - boss.center[1], end[0] - boss.center[0]) - from;
    sweep = sweep > 180 * degree ? sweep - 360 * degree : (sweep < -180 * degree ? sweep + 360 * degree : sweep);
    return arcEntity(start, boss.center + vector(cos(from + sweep / 2), sin(from + sweep / 2)) * boss.radius, end);
}

/**
 * Cuts `windows.count` windows (`windowSection`) from `body`, the first centered at `windows.angle` (default 0) from X,
 * between heights `windows.bottom` and `windows.top`, each clipped round any of `windows.bosses` it reaches
 * (`clippedWindowSection`, their centers about the axis).
 */
export function cutWindows(context is Context, id is Id, body is Query, windows is map)
{
    const section = windowSection(windows);
    const angle = windows.angle == undefined ? 0 * degree : windows.angle;
    const sketchPlane = plane(vector(0 * meter, 0 * meter, windows.bottom), Z_DIRECTION, X_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    for (var k = 0; k < windows.count; k += 1)
    {
        const turn = angle + k * 360 * degree / windows.count;
        skTurnedSection(sketch, "window" ~ k ~ "_", windows.bosses == undefined ? section : clippedWindowSection(windows, turnedBosses(windows.bosses, -turn)),
            turn);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : windows.top - windows.bottom
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/** `bosses` with their centers turned `angle` about the axis: into a window's frame. */
export function turnedBosses(bosses is array, angle is ValueWithUnits) returns array
{
    var turned = [];
    for (var boss in bosses)
    {
        turned = append(turned, mergeMaps(boss, { "center" : rotate2d(boss.center, angle) }));
    }
    return turned;
}

function rotate2d(point is Vector, angle is ValueWithUnits) returns Vector
{
    return vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle));
}

function lineEntity(start is Vector, end is Vector) returns array
{
    return [0, start[0], start[1], end[0], end[1]];
}

function arcEntity(start is Vector, mid is Vector, end is Vector) returns array
{
    return [1, start[0], start[1], mid[0], mid[1], end[0], end[1]];
}
