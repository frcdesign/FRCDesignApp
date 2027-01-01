FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * Star and flap wheels (`lib/star.ts`): `count` straight tapered teeth round a hub, as WCP's and AndyMark's stars, REV's
 * flap wheels and the Entrapption star.
 *
 * Seen along the axis, a tooth's flanks run straight, `rootToothWidth` apart at `rootRadius` and `tipToothWidth` apart
 * at `tipRadius`, filleted into the hub's circle at `rootRadius` and round to the tip's at `tipRadius`. Along the axis,
 * the hub is `width` thick out to `hubRadius`, and the teeth taper from `toothThickness` there to `tipThickness` at
 * the tip. Where there's a recess round the bore, it's `recessDepth` deep in each face, out to `recessRadius`. The first
 * tooth is at `angle` from X.
 */
export function buildStarWheel(context is Context, id is Id, model is map) returns Query
{
    const body = starBody(context, id + "body", model);
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            starBody(context, errorId, model);
        });
    return body;
}

function starBody(context is Context, id is Id, model is map) returns Query
{
    // The teeth reach past both faces, and the revolved hub past the tips, so only one of them makes each face
    const half = model.width / 2 + millimeter;
    const sketch = newSketchOnPlane(context, id + "teeth", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, -half), Z_DIRECTION, X_DIRECTION) });
    const section = toothSection(model);
    for (var k = 0; k < model.count; k += 1)
    {
        skTurnedSection(sketch, "tooth" ~ k ~ "_", section, model.angle + k * 360 * degree / model.count);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "teeth"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * half
            });

    const profile = newSketchOnPlane(context, id + "profile", { "sketchPlane" : PROFILE_PLANE });
    const points = thicknessProfile(model);
    const names = thicknessNames(model);
    for (var i = 0; i < size(points); i += 1)
    {
        skLineSegment(profile, names[i], { "start" : points[i], "end" : points[(i + 1) % size(points)] });
    }
    skSolve(profile);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "profile"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });

    opBoolean(context, id + "intersect", {
                "tools" : qUnion([qCreatedBy(id + "extrude", EntityType.BODY), qCreatedBy(id + "revolve", EntityType.BODY)]),
                "operationType" : BooleanOperationType.INTERSECTION
            });
    cleanup(context, id + "deleteSketches", qUnion([qCreatedBy(id + "teeth", EntityType.BODY), qCreatedBy(id + "profile", EntityType.BODY)]));
    return qCreatedBy(id + "intersect", EntityType.BODY);
}

/**
 * The section through the axis the wheel is revolved from, a millimeter past its tips: its recess, the hub's full width,
 * then the teeth's taper. Each point differs from the one before it.
 */
export function thicknessProfile(model is map) returns array
{
    const zero = 0 * meter;
    const face = model.width / 2;
    const end = model.tipRadius + millimeter;
    var top = [vector(zero, face)];
    if (model.recessRadius != undefined)
    {
        top = [vector(zero, face - model.recessDepth), vector(model.recessRadius, face - model.recessDepth), vector(model.recessRadius, face)];
    }
    if (model.hubRadius >= model.tipRadius)
    {
        top = append(top, vector(end, face));
    }
    else
    {
        const outer = model.toothThickness + (model.tipThickness - model.toothThickness) * (end - model.hubRadius) / (model.tipRadius - model.hubRadius);
        top = append(top, vector(model.hubRadius, face));
        if (model.toothThickness < model.width)
        {
            top = append(top, vector(model.hubRadius, model.toothThickness / 2));
        }
        top = append(top, vector(end, outer / 2));
    }
    var points = top;
    for (var i = size(top) - 1; i >= 0; i -= 1)
    {
        points = append(points, vector(top[i][0], -top[i][1]));
    }
    return points;
}

/** What the edge from each of `thicknessProfile`'s points is, which names it, so a mate to its face lasts when others come and go. */
function thicknessNames(model is map) returns array
{
    var upper = model.recessRadius == undefined ? ["Face"] : ["Recess", "RecessWall", "Face"];
    if (model.hubRadius < model.tipRadius)
    {
        upper = concatenateArrays([upper, model.toothThickness < model.width ? ["HubWall", "Tooth"] : ["Tooth"]]);
    }
    return concatenateArrays([mapArray(upper, name => "top" ~ name), ["tip"], mapArray(reverse(upper), name => "bottom" ~ name), ["axis"]]);
}

// A fillet whose center is nearer an axis than this, in mm, is a full round: its arc of the circle beyond would be too short to sketch
const NEARLY_ON_AXIS = 0.05;

/**
 * One tooth, centered on X, as a section from the gap's axis on one side of it to the other's: its root fillets and
 * hub, its flanks, and its tip. A fillet that can't meet its circle beside the gap's or tooth's axis is a full round
 * tangent to the flanks either side of it.
 */
export function toothSection(model is map) returns array
{
    const rootRadius = model.rootRadius / millimeter;
    const tipRadius = model.tipRadius / millimeter;
    const rootFillet = model.rootFillet / millimeter;
    const tipFillet = model.tipFillet / millimeter;
    const gap = vector(cos(180 * degree / model.count), sin(180 * degree / model.count));

    // The upper flank, and its normal into the tooth
    const flankRoot = vector(rootRadius, model.rootToothWidth / millimeter / 2);
    const along = normalize(vector(tipRadius, model.tipToothWidth / millimeter / 2) - flankRoot);
    const inward = vector(along[1], -along[0]);
    // Where the line `offset` into the tooth from the flank meets the circle of `radius`, outermost
    const meet = function(offset is number, radius is number)
        {
            const start = flankRoot + inward * offset;
            const b = dot(start, along);
            const discriminant = b ^ 2 - dot(start, start) + radius ^ 2;
            return discriminant < 0 ? undefined : start + along * (-b + sqrt(discriminant));
        };

    var upper = [];
    const tip = vector(tipRadius, 0);
    var tipCenter = meet(tipFillet, tipRadius - tipFillet);
    var tipStart;
    if (tipCenter == undefined || tipCenter[1] < NEARLY_ON_AXIS)
    {
        // A full round, tangent to both flanks and reaching the tip
        const x = (tipRadius + dot(flankRoot, inward)) / (1 + inward[0]);
        tipCenter = vector(x, 0);
        tipStart = tipCenter - inward * (tipRadius - x);
        upper = append(upper, arcEntity(tip, arcMiddle(tipCenter, tip, tipStart), tipStart));
    }
    else
    {
        tipStart = tipCenter - inward * tipFillet;
        const onTip = tipCenter * tipRadius / norm(tipCenter);
        upper = append(upper, arcEntity(tip, arcMiddle(vector(0, 0), tip, onTip), onTip));
        if (tipFillet > 0)
        {
            upper = append(upper, arcEntity(onTip, arcMiddle(tipCenter, onTip, tipStart), tipStart));
        }
    }

    var rootCenter = meet(-rootFillet, rootRadius + rootFillet);
    var rootStart;
    if (rootCenter == undefined || rootCenter[0] * gap[1] - rootCenter[1] * gap[0] < NEARLY_ON_AXIS)
    {
        // A full round, centered on the gap's axis, tangent to this flank and the next tooth's
        rootCenter = gap * (dot(flankRoot, inward) - rootFillet) / dot(gap, inward);
        rootStart = rootCenter + inward * rootFillet;
        const deepest = rootCenter - gap * rootFillet;
        upper = append(upper, arcEntity(rootStart, arcMiddle(rootCenter, rootStart, deepest), deepest));
    }
    else
    {
        rootStart = rootCenter + inward * rootFillet;
        const onRoot = rootCenter * rootRadius / norm(rootCenter);
        if (rootFillet > 0)
        {
            upper = append(upper, arcEntity(rootStart, arcMiddle(rootCenter, rootStart, onRoot), onRoot));
        }
        upper = append(upper, arcEntity(onRoot, arcMiddle(vector(0, 0), onRoot, gap * rootRadius), gap * rootRadius));
    }
    upper = append(upper, [0, tipStart[0], tipStart[1], rootStart[0], rootStart[1]]);

    var section = upper;
    for (var entity in upper)
    {
        var mirrored = entity;
        for (var k = 2; k < size(entity); k += 2)
        {
            mirrored[k] = -entity[k];
        }
        section = append(section, mirrored);
    }
    return section;
}

/** The middle of the arc about `center` from `start` to `end`, the shorter way round. */
function arcMiddle(center is Vector, start is Vector, end is Vector) returns Vector
{
    return center + normalize((start + end) / 2 - center) * norm(start - center);
}

function arcEntity(start is Vector, middle is Vector, end is Vector) returns array
{
    return [1, start[0], start[1], middle[0], middle[1], end[0], end[1]];
}
