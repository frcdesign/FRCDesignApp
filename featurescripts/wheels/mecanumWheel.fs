FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/sketchData.fs", version : "");

/**
 * Mecanum and vectored intake wheels (`lib/mecanum.ts`): every solid of the vendor's model, each a revolve or an extrude
 * of its exact section, less its cuts, placed by its frame and copied round the axis. The solids are united into one part.
 *
 * A shape is `"revolve"` (its `section` in its frame's XZ plane, X across its axis, turned about Z, all the way or
 * `angle` degrees from X towards Y) or `"extrude"` (its `section` in its frame's XY plane, from `bottom` to `top` along
 * Z), in its frame (`origin`, `x`, `z`, in the wheel's), with `copies` spaced round the wheel's axis. Each of
 * `model.solids` is one, less its `cuts`, cut down to its optional `common`. A `roller` is built under `id + "rollers"`
 * and a `molded` hub's solid under `id + "molded"`, for `libraryWheel` to color. A cut or common without a frame of its own is in its solid's, and is one copy.
 */
export function buildMecanumWheel(context is Context, id is Id, model is map) returns Query
{
    for (var i, solid in model.solids)
    {
        mecanumSolid(context, (solid.roller ? id + "rollers" : solid.molded ? id + "molded" : id + "hub") + ("solid" ~ i), solid);
    }
    const solids = qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID);
    // One union: united in groups, a solid that only reaches another group's through a third is lost
    if (size(evaluateQuery(context, solids)) > 1)
    {
        opBoolean(context, id + "join", { "tools" : solids, "operationType" : BooleanOperationType.UNION });
    }
    // Copies a vendor placed a few hundredths off their pattern leave slivers where faces nearly meet
    var slivers = [];
    for (var body in evaluateQuery(context, solids))
    {
        if (evVolume(context, { "entities" : body }) < 0.01 * millimeter ^ 3)
        {
            slivers = append(slivers, body);
        }
    }
    cleanup(context, id + "deleteSlivers", qUnion(slivers));
    return solids;
}

function mecanumSolid(context is Context, id is Id, solid is map) returns Query
{
    const frame = frameOf(solid);
    var body = mecanumShape(context, id + "shape", frame, solid);
    for (var i, cut in solid.cuts)
    {
        const tool = placedShape(context, id + ("cut" ~ i), frame, cut);
        opBoolean(context, id + ("subtract" ~ i), { "tools" : tool, "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
    }
    if (solid.common != undefined)
    {
        const tool = placedShape(context, id + "common", frame, solid.common);
        opBoolean(context, id + "intersect", { "tools" : qUnion([body, tool]), "operationType" : BooleanOperationType.INTERSECTION });
        // Onshape keeps the target's identity; the offline evaluator makes the result a body of its own
        body = qUnion([body, qCreatedBy(id + "intersect", EntityType.BODY)]);
    }
    return copied(context, id + "copies", body, solid.copies);
}

/** A shape's frame. Measured axes are rounded: squared up here. */
function frameOf(shape is map) returns CoordSystem
{
    const z = normalize(shape.z);
    return coordSystem(shape.origin * millimeter, normalize(shape.x - z * dot(shape.x, z)), z);
}

/** A cut or common: in its own frame and copied round the axis where it has one, otherwise in `frame`. */
function placedShape(context is Context, id is Id, frame is CoordSystem, shape is map) returns Query
{
    if (shape.origin == undefined)
    {
        return mecanumShape(context, id + "shape", frame, shape);
    }
    return copied(context, id + "copies", mecanumShape(context, id + "shape", frameOf(shape), shape), shape.copies);
}

/** `body` and `copies - 1` more, spaced round the wheel's axis. */
function copied(context is Context, id is Id, body is Query, copies) returns Query
{
    if (copies == undefined || copies <= 1)
    {
        return body;
    }
    var transforms = [];
    var names = [];
    for (var k = 1; k < copies; k += 1)
    {
        transforms = append(transforms, rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), k * 360 * degree / copies));
        names = append(names, "copy" ~ k);
    }
    opPattern(context, id, { "entities" : body, "transforms" : transforms, "instanceNames" : names });
    return qUnion([body, qCreatedBy(id, EntityType.BODY)]);
}

/** A revolve or an extrude of `shape.section`, in `frame`. */
function mecanumShape(context is Context, id is Id, frame is CoordSystem, shape is map) returns Query
{
    const x = frame.xAxis;
    const z = frame.zAxis;
    if (shape.shape == "revolve")
    {
        // X across the axis, Y along it
        const sketchPlane = plane(frame.origin, cross(x, z), x);
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
        skSection(sketch, "section", shape.section);
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "axis" : line(frame.origin, z),
                    "angleForward" : shape.angle == undefined ? 2 * PI * radian : shape.angle * degree
                });
        cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
        return qCreatedBy(id + "revolve", EntityType.BODY);
    }
    const sketchPlane = plane(frame.origin + z * shape.bottom * millimeter, z, x);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    skSection(sketch, "section", shape.section);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : z,
                "endBound" : BoundingType.BLIND,
                "endDepth" : (shape.top - shape.bottom) * millimeter
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "extrude", EntityType.BODY);
}
