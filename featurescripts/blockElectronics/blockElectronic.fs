FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

// Also exports BlockElectronicDevice, which buildBlockElectronic takes
export import(path : "blockElectronics/blockElectronicTables.gen.fs", version : "");

/**
 * Builds a block electronic device: one solid body, with no properties, and nothing else left behind.
 *
 * @param device {BlockElectronicDevice}
 * @param location {CoordSystem} : Where its top's center goes. The device is below, along -Z, its length along X or Y as
 *      `BLOCK_ELECTRONICS` has it.
 */
export function buildBlockElectronic(context is Context, id is Id, device is BlockElectronicDevice, location is CoordSystem) returns Query
{
    const size = BLOCK_ELECTRONICS[device].size;
    const holes = BLOCK_ELECTRONICS[device].holes;
    const tapped = holes != undefined && holes.tappedDepth != undefined;

    extrudeDown(context, id + "housing", location, 0 * inch, size[2], function(sketch)
        {
            const corner = vector(size[0], size[1]) / 2;
            skRectangle(sketch, "outline", { "firstCorner" : -corner, "secondCorner" : corner });
            if (holes != undefined && !tapped)
            {
                sketchHoles(sketch, holes);
            }
        });
    const body = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);
    if (tapped)
    {
        // Past the bottom, so the cut shares no face with it
        extrudeDown(context, id + "tools", location, size[2] - holes.tappedDepth, 2 * holes.tappedDepth, sketch => sketchHoles(sketch, holes));
        opBoolean(context, id + "cut", {
                    "tools" : qCreatedBy(id + "tools", EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    opDeleteBodies(context, id + "deleteSketches", { "entities" : qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES) });
    return body;
}

function sketchHoles(sketch is Sketch, holes is map)
{
    for (var i, center in holes.at)
    {
        skCircle(sketch, "hole" ~ i, { "center" : center, "radius" : holes.diameter / 2 });
    }
}

// Extrudes what `draw` sketches, less any circles inside it, down from `start` below `location`, as new bodies
function extrudeDown(context is Context, id is Id, location is CoordSystem, start is ValueWithUnits, depth is ValueWithUnits, draw is function)
{
    const top = plane(location.origin - location.zAxis * start, location.zAxis, location.xAxis);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : top });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : -top.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
}
