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
 * @param location {CoordSystem} : Where the middle of its top goes. The device is below, along -Z.
 */
export function buildBlockElectronic(context is Context, id is Id, device is BlockElectronicDevice, location is CoordSystem) returns Query
{
    const steps = BLOCK_ELECTRONICS[device].steps;
    const holes = BLOCK_ELECTRONICS[device].holes;
    const base = toWorld(location, BLOCK_ELECTRONICS[device].bottom);
    const frame = (BLOCK_ELECTRONICS[device].standing ?? false) ? coordSystem(base, location.zAxis, yAxis(location)) : coordSystem(base, location.xAxis, location.zAxis);

    // Steps in a row that all add, or all cut, are joined or cut at once
    var body = qNothing();
    var bodies = [];
    for (var i, step in steps)
    {
        bodies = append(bodies, extrudeStep(context, stepId(id, i), frame, step));
        const last = i == size(steps) - 1;
        if (last && step.cut || !last && steps[i + 1].cut == step.cut)
        {
            continue;
        }
        if (step.cut)
        {
            cutFrom(context, id + ("cut" ~ i), body, bodies);
        }
        else
        {
            body = join(context, id + ("join" ~ i), append([body], qUnion(bodies)));
        }
        bodies = [];
    }
    if (holes != undefined)
    {
        // Past the device's ends, so the cut shares no face with them
        bodies = append(bodies, extrudeStep(context, id + "holes", frame, {
                            "from" : -PAST,
                            "to" : holes.tappedDepth ?? holes.wall + PAST,
                            "shapes" : mapArray(holes.at, center => { "center" : center, "diameter" : holes.diameter })
                        }));
    }
    if (bodies != [])
    {
        cutFrom(context, id + "cut", body, bodies);
    }
    opDeleteBodies(context, id + "deleteSketches", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
    return body;
}

/** Colors the device `buildBlockElectronic` has just built at the same `id`: its body, then the faces of another color. */
export function colorBlockElectronic(context is Context, id is Id, device is BlockElectronicDevice)
{
    setAppearance(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), BLOCK_ELECTRONICS[device].color);
    for (var i, step in BLOCK_ELECTRONICS[device].steps)
    {
        if (step.color != undefined)
        {
            setAppearance(context, qCreatedBy(stepId(id, i), EntityType.FACE), step.color);
        }
    }
}

function setAppearance(context is Context, entities is Query, appearance is Color)
{
    setProperty(context, { "entities" : entities, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
}

function stepId(id is Id, index is number) returns Id
{
    return id + ("step" ~ index);
}

function join(context is Context, id is Id, parts is array) returns Query
{
    const tools = qUnion(parts);
    if (size(evaluateQuery(context, tools)) > 1)
    {
        opBoolean(context, id, { "tools" : tools, "operationType" : BooleanOperationType.UNION });
    }
    return tools;
}

function cutFrom(context is Context, id is Id, body is Query, tools is array)
{
    opBoolean(context, id, { "tools" : qUnion(tools), "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
}

/** Extrudes a step's shapes along its axis of `frame`, and copies them along it, as new bodies. */
function extrudeStep(context is Context, id is Id, frame is CoordSystem, step is map) returns Query
{
    var normal = frame.zAxis;
    var across = frame.xAxis;
    if (step.along == "X")
    {
        normal = frame.xAxis;
        across = yAxis(frame);
    }
    else if (step.along == "Y")
    {
        normal = yAxis(frame);
        across = frame.zAxis;
    }

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(frame.origin + normal * step.from, normal, across) });
    for (var i, shape in step.shapes)
    {
        sketchShape(sketch, "shape" ~ i, shape);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : step.to - step.from
            });
    const bodies = qCreatedBy(id + "extrude", EntityType.BODY);
    if (step.repeats == undefined)
    {
        return bodies;
    }
    // The first is the extrude itself
    const copies = subArray(step.repeats, 1);
    opPattern(context, id + "repeat", {
                "entities" : bodies,
                "transforms" : mapArray(copies, distance => transform(normal * distance)),
                "instanceNames" : mapArray(range(1, size(copies)), i => "copy" ~ i)
            });
    return qUnion([bodies, qCreatedBy(id + "repeat", EntityType.BODY)]);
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
