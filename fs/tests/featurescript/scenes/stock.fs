FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/frameTags.fs", version : "");
import(path : "core/stockTags.fs", version : "");

/** Turned out of line with the Part Studio's axes, as parts often are. */
const TURNED = plane(vector(3, 1, 2) * inch, normalize(vector(1, 2, 3)));

/** Extrudes what `draw` sketches by `length`. */
function extruded(context is Context, id is Id, length is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : TURNED });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : TURNED.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length
            });
    opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

function rectangle(sketch is Sketch, name is string, width is number, height is number)
{
    skRectangle(sketch, name, { "firstCorner" : vector(-width, -height) / 2 * inch, "secondCorner" : vector(width, height) / 2 * inch });
}

function circle(sketch is Sketch, name is string, diameter is number)
{
    skCircle(sketch, name, { "center" : vector(0, 0) * inch, "radius" : diameter / 2 * inch });
}

/** 2x1 tube with a 1/8 in. wall, 10 in. long. */
export function boxTube(context is Context, id is Id) returns Query
{
    return extruded(context, id, 10 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 2, 1);
            rectangle(sketch, "inner", 1.75, 0.75);
        });
}

/** 1x1 angle, 1/8 in. thick and 8 in. long. */
export function angle(context is Context, id is Id) returns Query
{
    return extruded(context, id, 8 * inch, function(sketch)
        {
            skPolyline(sketch, "angle", { "points" : [vector(0, 0) * inch, vector(1, 0) * inch, vector(1, 0.125) * inch,
                                vector(0.125, 0.125) * inch, vector(0.125, 1) * inch, vector(0, 1) * inch, vector(0, 0) * inch] });
        });
}

/** 1/2 in. hex shaft, 6 in. long. */
export function hexShaft(context is Context, id is Id) returns Query
{
    return extruded(context, id, 6 * inch, function(sketch)
        {
            const corner = 0.25 / cos(30 * degree);
            var points = [];
            for (var i = 0; i <= 6; i += 1)
            {
                points = append(points, vector(cos(i * 60 * degree), sin(i * 60 * degree)) * corner * inch);
            }
            skPolyline(sketch, "hex", { "points" : points });
        });
}

/** A 3/8 in. long spacer, of 1/2 in. tube with a 1/8 in. wall. */
export function spacer(context is Context, id is Id) returns Query
{
    return extruded(context, id, 0.375 * inch, function(sketch)
        {
            circle(sketch, "outer", 0.5);
            circle(sketch, "inner", 0.25);
        });
}

/** A 6 x 4 in. plate of 1/4 in. sheet, with a 3 x 2 in. pocket through it. */
export function plateWithPocket(context is Context, id is Id) returns Query
{
    return extruded(context, id, 0.25 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 6, 4);
            rectangle(sketch, "inner", 3, 2);
        });
}

/** A 6 x 4 in. plate of 1/4 in. sheet, tagged then lightened to a 1/4 in. wall around it, which is less than half of it. */
export function lightenedPlate(context is Context, id is Id) returns Query
{
    const plate = extruded(context, id + "plate", 0.25 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 6, 4);
        });
    tagIfPlate(context, qCapEntity(id + "plate" + "extrude", CapType.START, EntityType.FACE));
    const pocket = extruded(context, id + "pocket", 0.25 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 5.5, 3.5);
        });
    opBoolean(context, id + "cut", { "tools" : pocket, "targets" : plate, "operationType" : BooleanOperationType.SUBTRACTION });
    return plate;
}

/** The box tube, asked whether it's a plate, as lightening one of its walls does. */
export function lightenedTube(context is Context, id is Id) returns Query
{
    const tube = boxTube(context, id);
    tagIfPlate(context, qOwnedByBody(tube, EntityType.FACE)->qLargest());
    return tube;
}

/** Tagged as 1/8 in. plate, but 1/4 in. thick: as one made thicker since. */
export function thickenedPlate(context is Context, id is Id) returns Query
{
    const plate = plateWithPocket(context, id);
    tagStock(context, plate, { "form" : StockForm.PLATE, "thickness" : 0.125 * inch });
    return plate;
}

/** Tagged as 1x1 tube, but 2x1. */
export function mistaggedTube(context is Context, id is Id) returns Query
{
    const tube = boxTube(context, id);
    tagStock(context, tube, { "form" : StockForm.TUBE, "width" : 1 * inch, "height" : 1 * inch, "wall" : 0.0625 * inch });
    return tube;
}

/** A block stepped along its length, which no stock is shaped as. */
export function steppedBlock(context is Context, id is Id) returns Query
{
    const base = extruded(context, id + "base", 1 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 3, 3);
        });
    const post = extruded(context, id + "post", 4 * inch, function(sketch)
        {
            rectangle(sketch, "outer", 1, 1);
        });
    opBoolean(context, id + "join", { "tools" : qUnion(base, post), "operationType" : BooleanOperationType.UNION });
    return qUnion(base, post);
}

/** A solid 1 in. square frame, 12 in. long at its longest, one end square and the other cut at 45 degrees. */
export function miteredFrame(context is Context, id is Id) returns Query
{
    const body = extruded(context, id, 1 * inch, function(sketch)
        {
            skPolyline(sketch, "side", { "points" : [vector(0, 0) * inch, vector(12, 0) * inch, vector(11, 1) * inch, vector(0, 1) * inch, vector(0, 0) * inch] });
        });
    const faces = qOwnedByBody(body, EntityType.FACE);
    const along = yAxis(TURNED);
    setFrameTopologyAttribute(context, qOwnedByBody(body, EntityType.EDGE)->qParallelEdges(TURNED.x),
        frameTopologyAttributeForSwept(FrameTopologyType.SWEPT_EDGE));
    tagFrameCaps(context, qParallelPlanes(faces, TURNED.x, true), true);
    tagFrameCaps(context, qParallelPlanes(faces, normalize(TURNED.x + along), true), false);
    tagFrameProfile(context, body, "1x1 Bar", "WCP");
    return body;
}

export function allStock(context is Context, id is Id)
{
    boxTube(context, id + "boxTube");
    angle(context, id + "angle");
    hexShaft(context, id + "hexShaft");
    spacer(context, id + "spacer");
    plateWithPocket(context, id + "plate");
    steppedBlock(context, id + "block");
    miteredFrame(context, id + "frame");
}
