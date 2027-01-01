FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

// How far a grooved tread reaches into its rim
const TREAD_OVERLAP = 2 * millimeter;

/**
 * AndyMark's molded HiGrip, SmoothGrip and Plaction wheels (`lib/molded.ts`): a profile revolved, with its pockets,
 * windows and holes cut from it, and its bore through it. Both its faces are alike.
 *
 * Its profile has a bearing seat each side of the bore, a hub as wide as the wheel, faces `faceWidth` apart out to
 * `faceDiameter`, thinning to its `waist` if it has one, and a rim `rimWidth` wide from `rimInnerDiameter` to
 * `rimDiameter`, crowned down to `edgeDiameter`, its corners chamfered by `chamfer`. A `band` runs round the rim: a
 * groove for a tread, or a tread standing proud. A tread with `grooves` across it is added last (`addGroovedTread`).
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
    if (model.grooves != undefined)
    {
        addGroovedTread(context, id + "tread", body, model);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            moldedBody(context, errorId, model);
        });
    markCutScrews(context, id + "screws", body, model.cuts, -model.halfWidth, model.halfWidth);
    return body;
}

/** Marks those of a wheel's `cuts` that are screws' holes, their walls between the heights `bottom` and `top`. */
export function markCutScrews(context is Context, id is Id, body is Query, cuts is array, bottom is ValueWithUnits, top is ValueWithUnits)
{
    for (var i, cut in cuts)
    {
        if (cut.screw != undefined)
        {
            markScrewHoles(context, id + ("cut" ~ i), body, pointsRound(cut.count, cut.radius, cut.angle), cut.screw, cut.diameter, bottom, top);
        }
    }
}

function moldedBody(context is Context, id is Id, model is map) returns Query
{
    const outer = model.rimDiameter / 2;
    const edge = model.edgeDiameter / 2;
    const rimHalf = model.rimWidth / 2;
    const seat = model.halfWidth - model.bearingDepth;
    // Each with its edge's name, the one running to it
    var points = [
        [vector(0 * meter, seat), "Axis"],
        [vector(model.bearingDiameter / 2, seat), "Seat"],
        [vector(model.bearingDiameter / 2, model.halfWidth), "SeatWall"],
        [vector(model.hubDiameter / 2, model.halfWidth), "Hub"],
        [vector(model.hubDiameter / 2, model.faceWidth / 2), "HubWall"],
        [vector(model.faceDiameter / 2, model.faceWidth / 2), "Face"]
    ];
    if (model.waist != undefined)
    {
        points = append(points, [vector(model.waist.diameter / 2, model.waist.width / 2), "Waist"]);
    }
    points = concatenateArrays([points, [
                    [vector(model.rimInnerDiameter / 2, rimHalf), "RimInside"],
                    [vector(edge - model.chamfer, rimHalf), "Rim"],
                    [vector(edge, rimHalf - model.chamfer), "Chamfer"]
                ]]);
    if (model.band == undefined || model.grooves != undefined)
    {
        points = append(points, [vector(outer, 0 * meter), "Crown"]);
    }
    else
    {
        points = concatenateArrays([points, [
                        [vector(outer, model.band.width / 2), "Crown"],
                        [vector(model.band.diameter / 2, model.band.width / 2), "BandWall"]
                    ]]);
    }

    // The upper half, then the lower mirrored, each point once
    var loop = [];
    var names = [];
    for (var point in points)
    {
        if (size(loop) == 0 || !tolerantEquals(point[0], loop[size(loop) - 1]))
        {
            loop = append(loop, point[0]);
            names = append(names, "top" ~ point[1]);
        }
    }
    const last = size(loop) - 1;
    const upper = names;
    for (var i = last; i >= 0; i -= 1)
    {
        const mirrored = vector(loop[i][0], -loop[i][1]);
        if (!tolerantEquals(mirrored, loop[size(loop) - 1]))
        {
            loop = append(loop, mirrored);
            names = append(names, i == last ? "band" : "bottom" ~ upper[i + 1]);
        }
    }

    return revolveOutline(context, id, loop, names);
}

/**
 * Revolves a closed outline round the axis. Each of its `steps` is a point a line runs to, or an arc's `{ "mid", "end" }`,
 * as distances from the axis and heights; the first is a point. `names` has each one's edge's, by what it is, so a mate to
 * its face lasts when another configuration adds or drops an edge.
 */
export function revolveOutline(context is Context, id is Id, steps is array, names is array) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    var from = steps[0];
    for (var i = 1; i <= size(steps); i += 1)
    {
        const step = steps[i % size(steps)];
        const name = names[i % size(steps)];
        if (step is Vector)
        {
            skLineSegment(sketch, name, { "start" : from, "end" : step });
            from = step;
        }
        else
        {
            skArc(sketch, name, { "start" : from, "mid" : step.mid, "end" : step.end });
            from = step.end;
        }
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
export function cutPattern(context is Context, id is Id, body is Query, cut is map, halfWidth is ValueWithUnits)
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

/**
 * Unites `body` with a tread `model.band` across and wide, cut by straight grooves. Its toothed ring is drawn whole and
 * reaches into the rim, so that it only crosses the rim's plain sides.
 */
function addGroovedTread(context is Context, id is Id, body is Query, model is map)
{
    const grooves = model.grooves;
    const outer = model.band.diameter / 2;
    const floor = grooves.floorDiameter / 2;
    const side = grooves.width / 2;
    const pitch = 360 * degree / grooves.count;
    const at = function(radius is ValueWithUnits, angle is ValueWithUnits) returns Vector
        {
            return radius * vector(cos(angle), sin(angle));
        };

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skCircle(sketch, "inside", { "center" : vector(0, 0) * meter, "radius" : model.rimDiameter / 2 - TREAD_OVERLAP });
    for (var k = 0; k < grooves.count; k += 1)
    {
        const middle = grooves.angle + k * pitch;
        const atFloor = asin(side / floor);
        const atOuter = asin(side / outer);
        skArc(sketch, "floor" ~ k, { "start" : at(floor, middle - atFloor), "mid" : at(floor, middle), "end" : at(floor, middle + atFloor) });
        skLineSegment(sketch, "start" ~ k, { "start" : at(outer, middle - atOuter), "end" : at(floor, middle - atFloor) });
        skLineSegment(sketch, "end" ~ k, { "start" : at(floor, middle + atFloor), "end" : at(outer, middle + atOuter) });
        skArc(sketch, "land" ~ k, {
                    "start" : at(outer, middle + atOuter),
                    "mid" : at(outer, middle + pitch / 2),
                    "end" : at(outer, middle + pitch - atOuter)
                });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "startBound" : BoundingType.BLIND,
                "startDepth" : model.band.width / 2,
                "endBound" : BoundingType.BLIND,
                "endDepth" : model.band.width / 2
            });
    opBoolean(context, id + "unite", {
                "tools" : qUnion([body, qCreatedBy(id + "extrude", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });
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
