FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * AndyMark's molded Plaction and SmoothGrip wheels (`lib/molded.ts`): a profile revolved, with its pockets, windows and
 * holes cut from it, and its bore through it. Both its faces are alike.
 *
 * Its profile has a bearing seat each side of the bore, a hub as wide as the wheel, faces `faceWidth` apart out to
 * `faceDiameter`, and a rim `rimWidth` wide from `rimInnerDiameter`, its corners chamfered by `chamfer`. A `groove`
 * runs round the rim for a tread.
 *
 * Each of its `cuts` is `count` copies of a section evenly round the axis, the first `angle` from X, cut through the
 * wheel, or into each face down to the height `floor`: a `"window"` between spokes (`windowSection`), a `"slot"` with
 * parallel sides (`slotSection`), a `"round"` hole or a `"hex"` pocket. A window can leave a `boss` round
 * the middle of each spoke's end, `boss.radius` from the axis.
 */
export function buildMoldedWheel(context is Context, id is Id, model is map) returns Query
{
    const body = moldedBody(context, id + "body", model);
    for (var i, cut in model.cuts)
    {
        cutPattern(context, id + ("cut" ~ i), body, cut, model.halfWidth);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            moldedBody(context, errorId, model);
        });
    return body;
}

function moldedBody(context is Context, id is Id, model is map) returns Query
{
    const outer = model.diameter / 2;
    const rimHalf = model.rimWidth / 2;
    const seat = model.halfWidth - model.bearingDepth;
    var points = [
        vector(0 * meter, seat),
        vector(model.bearingDiameter / 2, seat),
        vector(model.bearingDiameter / 2, model.halfWidth),
        vector(model.hubDiameter / 2, model.halfWidth),
        vector(model.hubDiameter / 2, model.faceWidth / 2),
        vector(model.faceDiameter / 2, model.faceWidth / 2),
        vector(model.rimInnerDiameter / 2, rimHalf),
        vector(outer - model.chamfer, rimHalf),
        vector(outer, rimHalf - model.chamfer)
    ];
    if (model.groove == undefined)
    {
        points = append(points, vector(outer, 0 * meter));
    }
    else
    {
        points = concatenateArrays([points, [
                        vector(outer, model.groove.width / 2),
                        vector(model.groove.diameter / 2, model.groove.width / 2)
                    ]]);
    }

    // The upper half, then the lower mirrored, each point once
    var loop = [];
    for (var point in points)
    {
        if (size(loop) == 0 || !tolerantEquals(point, loop[size(loop) - 1]))
        {
            loop = append(loop, point);
        }
    }
    for (var i = size(loop) - 1; i >= 0; i -= 1)
    {
        const mirrored = vector(loop[i][0], -loop[i][1]);
        if (!tolerantEquals(mirrored, loop[size(loop) - 1]))
        {
            loop = append(loop, mirrored);
        }
    }

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var i = 0; i < size(loop); i += 1)
    {
        skLineSegment(sketch, "edge" ~ i, { "start" : loop[i], "end" : loop[(i + 1) % size(loop)] });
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

/** Cuts `cut.count` copies of its section from `body`, `halfWidth` its height, the first centered at `cut.angle` from X. */
function cutPattern(context is Context, id is Id, body is Query, cut is map, halfWidth is ValueWithUnits)
{
    const section = moldedSection(cut);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var k = 0; k < cut.count; k += 1)
    {
        skTurnedSection(sketch, "copy" ~ k ~ "_", section, cut.angle + k * 360 * degree / cut.count);
    }
    skSolve(sketch);
    const ranges = cut.floor == undefined ? [[-halfWidth, halfWidth]] : [[-halfWidth, -cut.floor], [cut.floor, halfWidth]];
    for (var i, range in ranges)
    {
        opExtrude(context, id + ("extrude" ~ i), {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : -range[0],
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : range[1]
                });
        if (cut.boss != undefined)
        {
            leaveBosses(context, id + ("bosses" ~ i), qCreatedBy(id + ("extrude" ~ i), EntityType.BODY), cut, halfWidth);
        }
        opBoolean(context, id + ("cut" ~ i), {
                    "tools" : qCreatedBy(id + ("extrude" ~ i), EntityType.BODY),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/** Takes the wheel's boss on each spoke out of `windows`, the tools that cut them. */
function leaveBosses(context is Context, id is Id, windows is Query, cut is map, halfWidth is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var k = 0; k < cut.count; k += 1)
    {
        const angle = cut.angle + (k + 0.5) * 360 * degree / cut.count;
        skCircle(sketch, "boss" ~ k, { "center" : vector(cos(angle), sin(angle)) * cut.boss.radius, "radius" : cut.boss.diameter / 2 });
    }
    skSolve(sketch);
    // Longer than the windows, so that no faces only touch
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "startBound" : BoundingType.BLIND,
                "startDepth" : 2 * halfWidth,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * halfWidth
            });
    opBoolean(context, id + "leave", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : windows,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}

/** One copy of a cut's section, centered on X, as `skSection` takes it. */
function moldedSection(cut is map) returns array
{
    if (cut.shape == "window")
    {
        return windowSection(cut);
    }
    if (cut.shape == "slot")
    {
        return slotSection(cut);
    }
    if (cut.shape == "round")
    {
        return [[2, cut.radius / millimeter, 0, cut.diameter / millimeter / 2]];
    }
    return hexSection(cut.radius, cut.across, cut.turn);
}

/**
 * A slot centered on X, as a section: between circles of radius `inner` and `outer`, its sides parallel, `slotWidth`
 * apart. Its corners at the hub are filleted to `innerFillet`, and at the rim to `outerFillet`.
 */
export function slotSection(slot is map) returns array
{
    const ri = slot.inner / millimeter;
    const ro = slot.outer / millimeter;
    const side = slot.slotWidth / millimeter / 2;

    // Each corner on the side below X: where its fillet meets the side, its middle, and where it meets the circle
    const corner = function(radius is number, fillet is number, outside is boolean) returns map
        {
            const centerRadius = outside ? radius - fillet : radius + fillet;
            const cy = fillet - side;
            if (centerRadius <= abs(cy))
            {
                throw regenError("Slot is too narrow for its fillets.");
            }
            const center = vector(sqrt(centerRadius ^ 2 - cy ^ 2), cy);
            const onSide = vector(center[0], -side);
            const onCircle = center * radius / centerRadius;
            const chord = (onSide + onCircle) / 2 - center;
            const mid = fillet == 0 || norm(chord) == 0 ? onSide : center + chord * fillet / norm(chord);
            return { "side" : onSide, "mid" : mid, "circle" : onCircle };
        };
    const upper = function(point is Vector) returns Vector
        {
            return vector(point[0], -point[1]);
        };

    const hub = corner(ri, slot.innerFillet / millimeter, false);
    const rim = corner(ro, slot.outerFillet / millimeter, true);
    if (hub.side[0] >= rim.side[0])
    {
        throw regenError("Slot is too short for its fillets.");
    }

    var entities = [
        [1, hub.circle[0], hub.circle[1], ri, 0, hub.circle[0], -hub.circle[1]],
        [0, hub.side[0], side, rim.side[0], side],
        [1, rim.circle[0], -rim.circle[1], ro, 0, rim.circle[0], rim.circle[1]],
        [0, rim.side[0], -side, hub.side[0], -side]
    ];
    for (var fillet in [[hub, slot.innerFillet], [rim, slot.outerFillet]])
    {
        if (fillet[1] > 0 * meter)
        {
            const lower = fillet[0];
            entities = append(entities, [1, lower.side[0], lower.side[1], lower.mid[0], lower.mid[1], lower.circle[0], lower.circle[1]]);
            entities = append(entities, [1, upper(lower.side)[0], upper(lower.side)[1], upper(lower.mid)[0], upper(lower.mid)[1], upper(lower.circle)[0],
                        upper(lower.circle)[1]]);
        }
    }
    return entities;
}
