FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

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
    // With a tread, each face has an edge where the tread meets the hub
    const faceEdge = model.treadDiameter == undefined ? edge : model.treadDiameter / 2;
    skLineSegment(sketch, "bottom", { "start" : vector(0 * meter, -half), "end" : vector(faceEdge, -half) });
    if (model.treadDiameter != undefined)
    {
        skLineSegment(sketch, "bottomTread", { "start" : vector(faceEdge, -half), "end" : vector(edge, -half) });
        skLineSegment(sketch, "topTread", { "start" : vector(edge, half), "end" : vector(faceEdge, half) });
    }
    if (model.edgeDiameter < model.diameter)
    {
        skArc(sketch, "crown", { "start" : vector(edge, -half), "mid" : vector(model.diameter / 2, 0 * meter), "end" : vector(edge, half) });
    }
    else
    {
        skLineSegment(sketch, "crown", { "start" : vector(edge, -half), "end" : vector(edge, half) });
    }
    skLineSegment(sketch, "top", { "start" : vector(faceEdge, half), "end" : vector(0 * meter, half) });
    skLineSegment(sketch, "axis", { "start" : vector(0 * meter, half), "end" : vector(0 * meter, -half) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "revolve", EntityType.BODY);
}
