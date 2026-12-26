FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * WCP's Colson Performa wheels (`lib/colson.ts`), both faces alike. The hub is `width` wide, `hubDiameter` across at
 * its ends, in a core `coreWidth` wide out to `coreDiameter`. The tread's sides close from `treadInnerWidth` there to
 * `treadOuterWidth` at `faceDiameter`, and round into a crown from `edgeDiameter`, `edgeWidth` apart, to `diameter`.
 *
 * `recess` is sunk round the hub down to `recess.floor` from the wheel's middle, between its drafted `hub` and `rim`
 * walls, each a diameter at the `face` and the `floor`. `ribs` cross it, the first along X, `ribs.height` up from the middle.
 */
export function buildColsonWheel(context is Context, id is Id, model is map) returns Query
{
    const body = colsonBody(context, id + "body", model);
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            colsonBody(context, errorId, model);
        });
    return body;
}

function colsonBody(context is Context, id is Id, model is map) returns Query
{
    const recess = model.recess;
    const corner = vector(model.faceDiameter, model.edgeWidth) / 2;
    const turn = vector(model.edgeDiameter - model.faceDiameter, model.treadOuterWidth - model.edgeWidth) / 2;
    // The upper half, from the axis out
    const points = [
            vector(0 * meter, model.width / 2),
            vector(model.hubDiameter / 2, model.width / 2),
            vector(recess.hub.face / 2, model.coreWidth / 2),
            vector(recess.hub.floor / 2, recess.floor),
            vector(recess.rim.floor / 2, recess.floor),
            vector(recess.rim.face / 2, model.coreWidth / 2),
            vector(model.coreDiameter / 2, model.coreWidth / 2),
            vector(model.coreDiameter / 2, model.treadInnerWidth / 2),
            vector(model.faceDiameter / 2, model.treadOuterWidth / 2)
        ];
    const edge = vector(model.edgeDiameter, model.edgeWidth) / 2;
    const middle = corner + turn * cos(45 * degree);
    const crown = vector(model.diameter / 2, 0 * meter);

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    for (var side in [-1, 1])
    {
        const prefix = side == 1 ? "top" : "bottom";
        const onSide = function(point is Vector) returns Vector
            {
                return vector(point[0], side * point[1]);
            };
        for (var i = 1; i < size(points); i += 1)
        {
            skLineSegment(sketch, prefix ~ i, { "start" : onSide(points[i - 1]), "end" : onSide(points[i]) });
        }
        skArc(sketch, prefix ~ "Round", { "start" : onSide(points[size(points) - 1]), "mid" : onSide(middle), "end" : onSide(edge) });
        skLineSegment(sketch, prefix ~ "Crown", { "start" : onSide(edge), "end" : crown });
    }
    skLineSegment(sketch, "axis", { "start" : vector(0 * meter, -model.width / 2), "end" : points[0] });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    const body = qCreatedBy(id + "revolve", EntityType.BODY);
    if (model.ribs != undefined)
    {
        addRibs(context, id + "ribs", body, model);
    }
    return body;
}

function addRibs(context is Context, id is Id, body is Query, model is map)
{
    const ribs = model.ribs;
    const half = ribs.width / 2;
    // Their ends are inside the hub and the rim
    const inner = model.recess.hub.face / 2 - millimeter;
    const outer = model.recess.rim.face / 2 + millimeter;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var k = 0; k < ribs.count; k += 1)
    {
        const along = vector(cos(k * 360 * degree / ribs.count), sin(k * 360 * degree / ribs.count));
        const across = vector(-along[1], along[0]) * half;
        const corners = [along * inner - across, along * outer - across, along * outer + across, along * inner + across];
        for (var i = 0; i < 4; i += 1)
        {
            skLineSegment(sketch, "rib" ~ k ~ "_" ~ i, { "start" : corners[i], "end" : corners[(i + 1) % 4] });
        }
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "startBound" : BoundingType.BLIND,
                "startDepth" : ribs.height,
                "endBound" : BoundingType.BLIND,
                "endDepth" : ribs.height
            });
    opBoolean(context, id + "join", {
                "tools" : qUnion([body, qCreatedBy(id + "extrude", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
}
