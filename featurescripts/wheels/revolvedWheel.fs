FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

// How far a hub's faces are sunk below its tread's: flush, they'd merge into one face, of one color
const HUB_STEP = 0.02 * millimeter;

/**
 * A solid wheel or roller with no hub or spokes (`lib/revolved.ts`): a disc `width` wide and `diameter` across,
 * crowned down to `edgeDiameter` at its faces, with its bore through it.
 */
export function buildRevolvedWheel(context is Context, id is Id, model is map) returns Query
{
    const body = revolvedBody(context, id + "body", model);
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            revolvedBody(context, errorId, model);
        });
    return body;
}

function revolvedBody(context is Context, id is Id, model is map) returns Query
{
    const half = model.width / 2;
    const edge = model.edgeDiameter / 2;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    var hubEdge = edge;
    var hubHalf = half;
    if (model.treadDiameter != undefined)
    {
        hubEdge = model.treadDiameter / 2;
        hubHalf = half - HUB_STEP;
        skLineSegment(sketch, "bottomStep", { "start" : vector(hubEdge, -hubHalf), "end" : vector(hubEdge, -half) });
        skLineSegment(sketch, "bottomTread", { "start" : vector(hubEdge, -half), "end" : vector(edge, -half) });
        skLineSegment(sketch, "topTread", { "start" : vector(edge, half), "end" : vector(hubEdge, half) });
        skLineSegment(sketch, "topStep", { "start" : vector(hubEdge, half), "end" : vector(hubEdge, hubHalf) });
    }
    skLineSegment(sketch, "bottom", { "start" : vector(0 * meter, -hubHalf), "end" : vector(hubEdge, -hubHalf) });
    if (model.edgeDiameter < model.diameter)
    {
        skArc(sketch, "crown", { "start" : vector(edge, -half), "mid" : vector(model.diameter / 2, 0 * meter), "end" : vector(edge, half) });
    }
    else
    {
        skLineSegment(sketch, "crown", { "start" : vector(edge, -half), "end" : vector(edge, half) });
    }
    skLineSegment(sketch, "top", { "start" : vector(hubEdge, hubHalf), "end" : vector(0 * meter, hubHalf) });
    skLineSegment(sketch, "axis", { "start" : vector(0 * meter, hubHalf), "end" : vector(0 * meter, -hubHalf) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}
