FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// Also exports BlockElectronicDevice, which buildBlockElectronic takes
export import(path : "blockElectronics/blockElectronicTables.gen.fs", version : "");

// How far a hole's cut goes past the device's ends
const PAST = 0.1 * inch;

/**
 * Builds a block electronic device: one solid body, with no properties, and nothing else left behind.
 *
 * @param device {BlockElectronicDevice}
 * @param location {CoordSystem} : Where its top's center goes. The device is below, along -Z, its length along X or Y as
 *      `BLOCK_ELECTRONICS` has it.
 */
export function buildBlockElectronic(context is Context, id is Id, device is BlockElectronicDevice, location is CoordSystem) returns Query
{
    const dimensions = BLOCK_ELECTRONICS[device].size;
    const holes = BLOCK_ELECTRONICS[device].holes;
    const bottom = bottomPlane(location, dimensions, BLOCK_ELECTRONICS[device].standing ?? false);

    var added = [];
    var cuts = [];
    for (var i, step in BLOCK_ELECTRONICS[device].steps)
    {
        const stepId = id + ("step" ~ i);
        extrudeStep(context, stepId, bottom, step.from, step.to, step.shapes);
        const bodies = qCreatedBy(stepId + "extrude", EntityType.BODY);
        if (step.cut)
        {
            cuts = append(cuts, bodies);
        }
        else
        {
            added = append(added, bodies);
        }
    }
    if (holes != undefined)
    {
        // Past the device's ends, so the cut shares no face with them
        extrudeStep(context, id + "holes", bottom, -PAST, holes.tappedDepth ?? dimensions[2] + PAST,
            mapArray(holes.at, center => { "center" : center, "diameter" : holes.diameter }));
        cuts = append(cuts, qCreatedBy(id + "holes" + "extrude", EntityType.BODY));
    }

    const body = qUnion(added);
    if (size(evaluateQuery(context, body)) > 1)
    {
        opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    }
    if (cuts != [])
    {
        opBoolean(context, id + "cut", {
                    "tools" : qUnion(cuts),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    opDeleteBodies(context, id + "deleteSketches", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
    return body;
}

/** The plane a device's steps are drawn on, facing the way they're extruded. */
function bottomPlane(location is CoordSystem, dimensions is Vector, standing is boolean) returns Plane
{
    const bottom = location.origin - location.zAxis * dimensions[2];
    if (!standing)
    {
        return plane(bottom, location.zAxis, location.xAxis);
    }
    const up = yAxis(location);
    return plane(bottom + location.zAxis * dimensions[2] / 2 - up * dimensions[1] / 2, up, location.zAxis);
}

/** Extrudes `shapes`, drawn on `bottom`, between two heights above it, as new bodies. */
function extrudeStep(context is Context, id is Id, bottom is Plane, from is ValueWithUnits, to is ValueWithUnits, shapes is array)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(bottom.origin + bottom.normal * from, bottom.normal, bottom.x) });
    for (var i, shape in shapes)
    {
        sketchShape(sketch, "shape" ~ i, shape);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : bottom.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : to - from
            });
}

/** Draws a circle, a polygon, or a rectangle, its corners rounded where it has a radius. */
function sketchShape(sketch is Sketch, name is string, shape is map)
{
    if (shape.center != undefined)
    {
        skCircle(sketch, name, { "center" : shape.center, "radius" : shape.diameter / 2 });
    }
    else if (shape.points != undefined)
    {
        for (var i, point in shape.points)
        {
            skLineSegment(sketch, name ~ "_" ~ i, { "start" : point, "end" : shape.points[(i + 1) % size(shape.points)] });
        }
    }
    else if (shape.radius == 0 * inch)
    {
        skRectangle(sketch, name, { "firstCorner" : shape.low, "secondCorner" : shape.high });
    }
    else
    {
        sketchRounded(sketch, name, shape);
    }
}

function sketchRounded(sketch is Sketch, name is string, shape is map)
{
    const middle = (shape.low + shape.high) / 2;
    const inner = (shape.high - shape.low) / 2 - vector(1, 1) * shape.radius;
    const corners = mapArray([vector(1, 1), vector(-1, 1), vector(-1, -1), vector(1, -1)],
        side => middle + vector(side[0] * inner[0], side[1] * inner[1]));
    for (var i, center in corners)
    {
        // Each corner's arc, a quarter turn on from the last's, then the side to the next
        const onArc = angle => vector(cos(angle), sin(angle)) * shape.radius;
        const start = i * 90 * degree;
        const end = start + 90 * degree;
        skArc(sketch, name ~ "_arc" ~ i, { "start" : center + onArc(start), "mid" : center + onArc(start + 45 * degree), "end" : center + onArc(end) });
        skLineSegment(sketch, name ~ "_side" ~ i, { "start" : center + onArc(end), "end" : corners[(i + 1) % 4] + onArc(end) });
    }
}
