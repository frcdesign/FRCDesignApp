FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "springs/springTables.gen.fs", version : "");

const EXTENSION_BOUNDS = { (inch) : [0.75, 0.75, 48], (millimeter) : 19.05 } as LengthBoundSpec;

/**
 * Constant force springs, generated for FRCDesignApp (see springs.md): coiled about Z from the origin up, the free end
 * pulled out along Y, on the coil's +X side.
 */
annotation { "Feature Type Name" : "Constant force spring",
        "Feature Type Description" : "A coiled strip that pulls back with the same force at any length." ~ CREDIT }
export const libraryConstantForceSpring = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpringVendor;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.width is SpringWidth;

        annotation { "Name" : "Extension", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.extension, EXTENSION_BOUNDS);
    }
    {
        const choices = resolveChoices(SPRINGS, definition, ["vendor", "width"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const spring = choices.made;
        if (definition.extension > spring.extension + SOLD_LENGTH_TOLERANCE)
        {
            throw regenError("This spring only extends " ~ roundToPrecision(spring.extension / inch, 2) ~ " in.", ["extension"]);
        }

        const body = buildStrip(context, id + "strip", spring, definition.extension);
        const hole = vector(spring.coilOutside / 2, definition.extension - spring.holeAt, spring.width / 2);
        trimEnd(context, id + "end", body, spring, definition.extension, hole);
        markHolesAt(context, id + "mark", body, [{ "start" : hole, "direction" : -X_DIRECTION, "length" : spring.thickness }], {
                    "holeDiameter" : spring.hole,
                    "size" : "#10"
                });

        addEndConnectors(context, id, body, 0 * meter, 0 * meter, spring.width);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setPartProperties(context, body, spring, STAINLESS_STEEL, STEEL_GRAY);
    });

/** The coil, less the strip pulled out of it, and that strip. */
function buildStrip(context is Context, id is Id, spring is map, extension is ValueWithUnits) returns Query
{
    const outside = spring.coilOutside / 2;
    // What's pulled out comes off the coil's middle here, where a real one shrinks from the outside
    const inside = sqrt(min((spring.coilInside / 2) ^ 2 + extension * spring.thickness / PI, (outside - spring.thickness * COILS_LEFT) ^ 2));
    const inner = outside - spring.thickness;
    const meets = vector(inner, sqrt(outside ^ 2 - inner ^ 2));
    const center = vector(0, 0) * meter;

    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    const start = vector(outside, 0 * meter);
    skLineSegment(sketch, "outer", { "start" : start, "end" : vector(outside, extension) });
    skLineSegment(sketch, "end", { "start" : vector(outside, extension), "end" : vector(inner, extension) });
    skLineSegment(sketch, "inner", { "start" : vector(inner, extension), "end" : meets });
    skArc(sketch, "coil", { "start" : meets, "mid" : vector(-outside, 0 * meter), "end" : start });
    skCircle(sketch, "middle", { "center" : center, "radius" : inside });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : spring.width
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/** Cuts the free end's hole and rounds its corners. */
function trimEnd(context is Context, id is Id, body is Query, spring is map, extension is ValueWithUnits, hole is Vector)
{
    // Looking back at the strip's outer face: x along Y, y along Z
    const face = plane(hole + OVERRUN * X_DIRECTION, X_DIRECTION, Y_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : face });
    skCircle(sketch, "hole", { "center" : vector(0, 0) * meter, "radius" : spring.hole / 2 });
    const end = spring.holeAt;
    const past = end + OVERRUN;
    for (var side in [-1, 1])
    {
        const edge = side * spring.width / 2;
        const from = vector(end - END_RADIUS, edge);
        const to = vector(end, edge - side * END_RADIUS);
        const center = vector(end - END_RADIUS, edge - side * END_RADIUS);
        skArc(sketch, "round" ~ side, { "start" : from, "mid" : center + END_RADIUS * sqrt(0.5) * vector(1, side), "end" : to });
        skPolyline(sketch, "corner" ~ side, {
                    "points" : [to, vector(past, to[1]), vector(past, edge + side * OVERRUN), vector(from[0], edge + side * OVERRUN), from]
                });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : -X_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * OVERRUN
            });
    subtract(context, id + "cut", body, qCreatedBy(id + "extrude", EntityType.BODY));
}

const END_RADIUS = 0.125 * inch;
// How far a cut runs past what it cuts
const OVERRUN = 0.05 * inch;
// Every vendor says to leave this much of the spring on its shaft
const COILS_LEFT = 1.5;
