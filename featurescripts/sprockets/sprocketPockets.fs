FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/windows.fs", version : "");

/**
 * A sprocket's pockets (sprockets/lib/pockets.ts): groups of shapes, each group cut between its heights `bottom` and
 * `top`. Each shape is drawn centered on X and turned to each of its `angles`:
 *
 * - `"hole"`: a circle `diameter` across, `radius` from the axis.
 * - `"slot"`: the hull of two circles, `inner` on X and `outer` turned `outer.angle` from it, each `radius` from the
 *   axis and `diameter` across.
 * - `"window"`: one of `count` windows between spokes (`windowSection`), clipped round any of its `bosses` it reaches
 *   (`clippedWindowSection`), their centers about the axis.
 * - `"band"`: a window with parallel sides `width` apart, between circles `inner` and `outer` in radius, its corners
 *   filleted to `innerFillet` and `outerFillet`.
 * - `"hex"`: a hexagon `across` its flats, centered `radius` from the axis, a corner `turn` from pointing out, its
 *   corners filleted `fillet`.
 * - `"groove"`: a slot `width` wide from the axis out to `reach`: a hub's marking.
 * - `"outline"`: a pocket that is none of these: its `entities`, as `skSection` takes them.
 */
export function cutPockets(context is Context, id is Id, body is Query, groups is array)
{
    for (var i, group in groups)
    {
        const groupId = id + ("group" ~ i);
        const sketchPlane = plane(vector(0 * meter, 0 * meter, group.bottom), Z_DIRECTION, X_DIRECTION);
        const sketch = newSketchOnPlane(context, groupId + "sketch", { "sketchPlane" : sketchPlane });
        for (var j, shape in group.shapes)
        {
            for (var k, angle in shape.angles)
            {
                skTurnedSection(sketch, "shape" ~ j ~ "_" ~ k ~ "_", pocketSection(shape, angle), angle);
            }
        }
        skSolve(sketch);
        opExtrude(context, groupId + "extrude", {
                    "entities" : qSketchRegion(groupId + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : group.top - group.bottom
                });
        opBoolean(context, groupId + "cut", {
                    "tools" : qCreatedBy(groupId + "extrude", EntityType.BODY),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
        cleanup(context, groupId + "deleteSketch", qCreatedBy(groupId + "sketch", EntityType.BODY));
    }
}

/** A pocket's section, centered on X, to be turned `angle`: in millimeters, as `skSection` takes it. */
function pocketSection(shape is map, angle is ValueWithUnits) returns array
{
    if (shape.shape == "hole")
    {
        return [[2, shape.radius / millimeter, 0, shape.diameter / millimeter / 2]];
    }
    if (shape.shape == "slot")
    {
        return slotHullSection(shape);
    }
    if (shape.shape == "window")
    {
        return shape.bosses == undefined ? windowSection(shape) : clippedWindowSection(shape, turnedBosses(shape.bosses, -angle));
    }
    if (shape.shape == "band")
    {
        return bandSection(shape);
    }
    if (shape.shape == "hex")
    {
        return hexSection(shape);
    }
    if (shape.shape == "groove")
    {
        const reach = shape.reach / millimeter;
        const side = shape.width / millimeter / 2;
        return [[0, 0, -side, reach, -side], [0, reach, -side, reach, side], [0, reach, side, 0, side], [0, 0, side, 0, -side]];
    }
    return shape.entities;
}

/** A band centered on X: its sides at Y = ±`width / 2`, between its circles about the axis, its corners filleted. */
function bandSection(band is map) returns array
{
    const side = band.width / millimeter / 2;
    // A corner below X: where its fillet meets the side, its middle, and where it meets the circle
    const corner = function(radius is number, fillet is number, outside is boolean) returns map
        {
            const centerRadius = outside ? radius - fillet : radius + fillet;
            const cy = fillet - side;
            if (centerRadius <= abs(cy))
            {
                throw regenError("Band is too narrow for its fillets.");
            }
            const center = vector(sqrt(centerRadius ^ 2 - cy ^ 2), cy);
            const onSide = vector(center[0], -side);
            const onCircle = center * radius / centerRadius;
            const chord = (onSide + onCircle) / 2 - center;
            return { "side" : onSide, "mid" : fillet == 0 ? undefined : center + chord * fillet / norm(chord), "circle" : onCircle };
        };
    const ri = band.inner / millimeter;
    const ro = band.outer / millimeter;
    const hub = corner(ri, band.innerFillet / millimeter, false);
    const rim = corner(ro, band.outerFillet / millimeter, true);
    var entities = [
        [1, hub.circle[0], hub.circle[1], ri, 0, hub.circle[0], -hub.circle[1]],
        [0, hub.side[0], side, rim.side[0], side],
        [1, rim.circle[0], -rim.circle[1], ro, 0, rim.circle[0], rim.circle[1]],
        [0, rim.side[0], -side, hub.side[0], -side]
    ];
    for (var at in [hub, rim])
    {
        if (at.mid != undefined)
        {
            entities = append(entities, [1, at.side[0], at.side[1], at.mid[0], at.mid[1], at.circle[0], at.circle[1]]);
            entities = append(entities, [1, at.side[0], -at.side[1], at.mid[0], -at.mid[1], at.circle[0], -at.circle[1]]);
        }
    }
    return entities;
}

/** A hexagon `across` its flats, centered `radius` along X, a corner `turn` from +X, its corners filleted `fillet`. */
function hexSection(hex is map) returns array
{
    const center = vector(hex.radius / millimeter, 0);
    const corner = hex.across / millimeter / sqrt(3);
    const fillet = hex.fillet / millimeter;
    // Each fillet meets the sides `fillet / tan(60)` from the corner, its center `fillet / sin(60)` in from it
    const along = fillet / tan(60 * degree);
    const inset = fillet / sin(60 * degree);
    var entities = [];
    for (var k = 0; k < 6; k += 1)
    {
        const toward = vector(cos(hex.turn + k * 60 * degree), sin(hex.turn + k * 60 * degree));
        const next = vector(cos(hex.turn + (k + 1) * 60 * degree), sin(hex.turn + (k + 1) * 60 * degree));
        const at = center + toward * corner;
        const to = center + next * corner;
        const edge = normalize(to - at);
        entities = append(entities, [0, at[0] + edge[0] * along, at[1] + edge[1] * along, to[0] - edge[0] * along, to[1] - edge[1] * along]);
        if (fillet > 0)
        {
            const before = normalize(at - (center + vector(cos(hex.turn + (k - 1) * 60 * degree), sin(hex.turn + (k - 1) * 60 * degree)) * corner));
            const mid = center + toward * (corner - inset + fillet);
            entities = append(entities, [1, at[0] - before[0] * along, at[1] - before[1] * along, mid[0], mid[1], at[0] + edge[0] * along, at[1] + edge[1] * along]);
        }
    }
    return entities;
}

/** The hull of a slot's two circles: an arc round the far side of each, joined by the lines tangent to both. */
function slotHullSection(slot is map) returns array
{
    const first = vector(slot.inner.radius / millimeter, 0);
    const second = vector(cos(slot.outer.angle), sin(slot.outer.angle)) * slot.outer.radius / millimeter;
    const a = slot.inner.diameter / millimeter / 2;
    const b = slot.outer.diameter / millimeter / 2;
    const distance = norm(second - first);
    if (distance <= abs(a - b))
    {
        throw regenError("Slot's circles are one inside the other.");
    }
    const along = (second - first) / distance;
    const across = vector(-along[1], along[0]);
    // Each tangent line touches both circles at the same normal, `(a - b) / distance` along the line between them
    const c = (a - b) / distance;
    const s = sqrt(1 - c ^ 2);
    const left = along * c + across * s;
    const right = along * c - across * s;
    return [
            [1, first[0] + left[0] * a, first[1] + left[1] * a, first[0] - along[0] * a, first[1] - along[1] * a, first[0] + right[0] * a,
                first[1] + right[1] * a],
            [0, first[0] + right[0] * a, first[1] + right[1] * a, second[0] + right[0] * b, second[1] + right[1] * b],
            [1, second[0] + right[0] * b, second[1] + right[1] * b, second[0] + along[0] * b, second[1] + along[1] * b, second[0] + left[0] * b,
                second[1] + left[1] * b],
            [0, second[0] + left[0] * b, second[1] + left[1] * b, first[0] + left[0] * a, first[1] + left[1] * a]
        ];
}
