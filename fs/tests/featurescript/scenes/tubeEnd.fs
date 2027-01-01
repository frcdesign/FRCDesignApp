FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "operations/robotOperations.fs", version : "");
import(path : "tubePlugs/tubePlugTables.gen.fs", version : "");

/** A 6 in. long 2x1 tube with a 1/16 in. wall along Y, ending at a 1/4 in. plate at Y 0. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
    skRectangle(sketch, "outside", { "firstCorner" : vector(-1, -0.5) * inch, "secondCorner" : vector(1, 0.5) * inch });
    skRectangle(sketch, "inside", { "firstCorner" : vector(-0.9375, -0.4375) * inch, "secondCorner" : vector(0.9375, 0.4375) * inch });
    skSolve(sketch);
    opExtrude(context, id + "tube", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : -Y_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 6 * inch
            });
    opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    fCuboid(context, id + "plate", { "corner1" : vector(-2, 0, -1) * inch, "corner2" : vector(2, 0.25, 1) * inch });
    return { "tubeEnds" : qCapEntity(id + "tube", CapType.START, EntityType.FACE) };
}

/** 3 in. of each of these tubes, as sold: REV's with hollow corners and grooves inside, and The Thrifty Bot's with a 0.080 in. wall. */
export function sold(context is Context, id is Id) returns map
{
    const rev = (size, pattern, wall) => ({ "vendor" : "REV", "profile" : "Tube", "size" : size, "pattern" : pattern, "wall" : wall });
    const tubes = [
            rev("1x1", "", "Standard"),
            rev("2x1", "Grid", "Light"),
            rev("2x1", "MAX Pattern", "Standard"),
            { "vendor" : "ThriftyBot", "wall" : "0.080 in." }
        ];
    for (var i, tube in tubes)
    {
        opRobotFrame(context, id + ("tube" ~ i), {
                    "location" : coordSystem(vector(i * 4, 0, 0) * inch, X_DIRECTION, Z_DIRECTION),
                    "frame" : tube as LookupTablePath,
                    "length" : 3 * inch
                });
    }
    return { "tubeEnds" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), "vendor" : TubePlugVendor.THRIFTYBOT };
}

/** A tube cut through a row of its holes, which leaves each end in pieces, and one of them. */
export function cutThroughHoles(context is Context, id is Id) returns map
{
    opRobotFrame(context, id + "tube", {
                "location" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                "frame" : { "vendor" : "WCP", "profile" : "Tube", "size" : "2x1", "pattern" : "Full", "wall" : "1/8 in." } as LookupTablePath,
                "length" : 2.05 * inch
            });
    return { "tubeEnds" : qCreatedBy(id + "tube", EntityType.FACE)->qParallelPlanes(XY_PLANE, false)->qFarthestAlong(Z_DIRECTION)->qNthElement(0) };
}
