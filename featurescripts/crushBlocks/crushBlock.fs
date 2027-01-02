FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// parseColor, which reads the Color text
import(path : "color/colors.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "crushBlocks/crushBlockTables.gen.fs", version : "");

/**
 * Custom crush blocks, generated for FRCDesignApp, in a Part Studio whose configuration sets every parameter (see
 * crushBlockTables.ts), so this dialog is a flat list, with no conditions.
 *
 * Each is one part, from the origin up along Z, its tube's width along X.
 */
const BLOCK_WALL_BOUNDS = { (meter) : [1e-5, 0.003175, 1], (inch) : 0.125, (millimeter) : 3 } as LengthBoundSpec;
const BLOCK_LENGTH_BOUNDS = { (meter) : [1e-4, 0.0254, 10], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const FIRST_HOLE_BOUNDS = { (meter) : [0, 0.0127, 10], (inch) : 0.5, (millimeter) : 12.5 } as LengthBoundSpec;
const CLEARANCE_BOUNDS = { (meter) : [0, 0.000508, 0.01], (inch) : 0.02, (millimeter) : 0.5 } as LengthBoundSpec;

const BLOCK_MATERIALS = {
        CrushBlockMaterial.PLA : material("PLA", 1.24 * gram / centimeter ^ 3),
        CrushBlockMaterial.PETG : material("PETG", 1.27 * gram / centimeter ^ 3),
        CrushBlockMaterial.ABS : ABS,
        CrushBlockMaterial.ONYX : PLASTIC,
        CrushBlockMaterial.ACETAL : ACETAL,
        CrushBlockMaterial.ALUMINUM : ALUMINUM
    };

// How far apart box tube's holes are along it and across it
const HOLE_PITCH = 0.5 * inch;
const SCREW_DIAMETER = 0.19 * inch;
// Loose for a #10 screw: the tube's own holes place it, and a printed hole comes out small
const HOLE_DIAMETER = 0.25 * inch;
// The holes that lie flat as it prints come to this point at the top, so they print without support
const TEARDROP_ANGLE = 89 * degree;
// How far from the axis of a hole it crosses each part of a crossing hole stops
const CROSSING_GAP = 0.005 * inch;
// MAXTube's hollow corners' arcs, each centered on the middle of its 1 in square
const MAXTUBE_ARC_RADIUS = 0.4375 * inch;

annotation { "Feature Type Name" : "Crush block",
        "Feature Type Description" : "A block that fills box tube, so bolts through it don't crush it." ~ CREDIT }
export const crushBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Tube", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.tube is CrushBlockTube;

        annotation { "Name" : "Wall", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wall is CrushBlockWall;

        annotation { "Name" : "Wall thickness", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.wallThickness, BLOCK_WALL_BOUNDS);

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.length, BLOCK_LENGTH_BOUNDS);

        annotation { "Name" : "First hole", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "From the block's end to its first hole." }
        isLength(definition.firstHole, FIRST_HOLE_BOUNDS);

        annotation { "Name" : "Slot", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "Opens the first holes to the block's end, to slide onto a screw in the tube." }
        definition.slot is CrushBlockSlot;

        annotation { "Name" : "Clearance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "How much narrower than the tube's inside it is." }
        isLength(definition.clearance, CLEARANCE_BOUNDS);

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is CrushBlockMaterial;

        // An expression, so the configuration's Color text sets it (`#color`)
        annotation { "Name" : "Color", "Default" : "\"4DD188\"", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAnything(definition.color);
    }
    {
        const tube = CRUSH_BLOCK_TUBES[definition.tube];
        const body = buildBlock(context, id + "block", definition, tube);
        cutHoles(context, id + "holes", body, definition, tube);
        addEndConnectors(context, id, body, 0 * meter, 0 * meter, definition.length);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        const appearance = definition.color is string ? parseColor(definition.color) : undefined;
        if (appearance == undefined)
        {
            addDebugEntities(context, body, DebugColor.BLUE);
            throw regenError("Unknown color, enter a hex code like 4DD188.", ["color"]);
        }
        const name = CRUSH_BLOCK_MATERIAL_NAMES[definition.material] ~ " Crush Block, " ~ CRUSH_BLOCK_TUBE_NAMES[definition.tube] ~ " (" ~ CRUSH_BLOCK_VENDOR ~ ")";
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : CRUSH_BLOCK_VENDOR });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : BLOCK_MATERIALS[definition.material] });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
    });

/** The tube's inside, less the clearance, extruded. */
function buildBlock(context is Context, id is Id, definition is map, tube is map) returns Query
{
    const gap = definition.clearance / 2;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    if (tube.inside == undefined)
    {
        const wall = CRUSH_BLOCK_WALLS[definition.wall] ?? definition.wallThickness;
        const corner = vector(tube.width, tube.height) / 2 - (wall + gap) * vector(1, 1);
        if (min(corner[0], corner[1]) < TOLERANCE.zeroLength * meter)
        {
            throw regenError("Wall fills the tube, make it thinner.", ["wallThickness"]);
        }
        skRectangle(sketch, "rectangle", { "firstCorner" : -corner, "secondCorner" : corner });
    }
    else
    {
        skMaxTubeInside(sketch, tube, gap);
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : definition.length
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/** Draws MAXTube's inside `gap` smaller all round: a rectangle, less each hollow corner, whose side to it is an arc. */
function skMaxTubeInside(sketch is Sketch, tube is map, gap is ValueWithUnits)
{
    const radius = MAXTUBE_ARC_RADIUS - gap;
    const half = tube.inside - gap * vector(1, 1);
    const center = (vector(tube.width, tube.height) - 1 * inch * vector(1, 1)) / 2;
    // How far from its center an arc reaches along each axis: to the wall, or to the channel along the wall's middle
    const reach = tube.channel == undefined ? radius : sqrt(radius ^ 2 - (tube.channel - gap) ^ 2);
    const spans = mapArray([0, 1], axis => min(half[axis] - center[axis], reach));
    const start = vector(spans[0], sqrt(radius ^ 2 - spans[0] ^ 2));
    const end = vector(sqrt(radius ^ 2 - spans[1] ^ 2), spans[1]);
    // The top right corner, counterclockwise: down the arc's two ends to the walls they step out to
    const corner = [
            vector(half[0], center[1] + start[1]),
            center + start,
            center + radius * normalize(start + end),
            center + end,
            vector(center[0] + end[0], half[1])
        ];
    const flip = (point, x, y) => vector(point[0] * x, point[1] * y);
    var previous;
    var first;
    for (var i, side in [[1, 1], [-1, 1], [-1, -1], [1, -1]])
    {
        var points = mapArray(corner, point => flip(point, side[0], side[1]));
        if (side[0] != side[1])
        {
            points = reverse(points);
        }
        skArc(sketch, "arc" ~ i, { "start" : points[1], "mid" : points[2], "end" : points[3] });
        for (var j in [0, 3])
        {
            if (!tolerantEquals(points[j], points[j + 1]))
            {
                skLineSegment(sketch, "step" ~ i ~ "_" ~ j, { "start" : points[j], "end" : points[j + 1] });
            }
        }
        if (previous != undefined)
        {
            skLineSegment(sketch, "wall" ~ i, { "start" : previous, "end" : points[0] });
        }
        first = first ?? points[0];
        previous = points[4];
    }
    skLineSegment(sketch, "wall0", { "start" : previous, "end" : first });
}

/**
 * Cuts the tube's holes both ways across it, every half inch, but those that would break through an end. With a slot, the
 * first holes one way are open to the block's end, and it prints with those upright. None cross them, where no screw could
 * pass the one in the slot.
 */
function cutHoles(context is Context, id is Id, body is Query, definition is map, tube is map)
{
    const radius = HOLE_DIAMETER / 2;
    var stations = [];
    for (var z = definition.firstHole; z < definition.length - radius; z += HOLE_PITCH)
    {
        if (z > radius)
        {
            stations = append(stations, z);
        }
    }
    if (stations == [])
    {
        return;
    }
    const hasSlot = definition.slot != CrushBlockSlot.NONE;
    const isAcross = definition.slot == CrushBlockSlot.WIDTH;
    // Upright holes go through along the first of these, and flat ones along the second
    const axes = isAcross ? [X_DIRECTION, Y_DIRECTION] : [Y_DIRECTION, X_DIRECTION];
    const sizes = isAcross ? [tube.width, tube.height] : [tube.height, tube.width];
    // Which way along Z each sketch's Y is
    const up = isAcross ? 1 : -1;
    const upright = newSketchOnPlane(context, id + "upright", { "sketchPlane" : plane(-sizes[0] * axes[0], axes[0], axes[1]) });
    const flat = newSketchOnPlane(context, id + "flat", { "sketchPlane" : plane(-sizes[1] * axes[1], axes[1], axes[0]) });
    for (var i, z in stations)
    {
        for (var j, across in holeRows(sizes[1]))
        {
            const center = vector(across, up * z);
            if (hasSlot && i == 0)
            {
                // Its end rests on the screw, which is then in the middle of a hole
                const drop = vector(0 * meter, -up * (radius - SCREW_DIAMETER / 2));
                skSlot(upright, "slot" ~ j, center + drop, radius, -up * (z + radius));
            }
            else
            {
                skCircle(upright, "hole" ~ i ~ "_" ~ j, { "center" : center, "radius" : radius });
            }
        }
        if (hasSlot && i == 0)
        {
            continue;
        }
        for (var j, across in holeRows(sizes[0]))
        {
            skTeardrop(flat, "hole" ~ i ~ "_" ~ j, vector(across, -up * z), radius);
        }
    }
    skSolve(upright);
    skSolve(flat);
    opExtrude(context, id + "uprightExtrude", {
                "entities" : qSketchRegion(id + "upright"),
                "direction" : axes[0],
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * sizes[0]
            });
    subtract(context, id + "uprightCut", body, qCreatedBy(id + "uprightExtrude", EntityType.BODY));
    if (hasSlot && size(stations) == 1)
    {
        return;
    }

    // Flat holes stop inside each hole they cross: brepkit, which `fs render` builds with, can't cross two of one size
    const stops = concatenateArrays([[-sizes[1]], holeRows(sizes[1]), [sizes[1]]]);
    var tools = [];
    for (var i = 0; i < size(stops) - 1; i += 1)
    {
        const toolId = id + ("flat" ~ i);
        opExtrude(context, toolId, {
                    "entities" : qSketchRegion(id + "flat"),
                    "direction" : axes[1],
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : -(stops[i] + CROSSING_GAP + sizes[1]),
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : stops[i + 1] - CROSSING_GAP + sizes[1]
                });
        tools = append(tools, qCreatedBy(toolId, EntityType.BODY));
    }
    subtract(context, id + "flatCut", body, qUnion(tools));
}

/** Where the holes across a side `width` wide are from its middle. */
function holeRows(width is ValueWithUnits) returns array
{
    return width > 1.5 * inch ? [-HOLE_PITCH, 0 * meter, HOLE_PITCH] : [0 * meter];
}

/** A half circle whose sides run `reach` along the sketch's Y, to be open there. */
function skSlot(sketch is Sketch, name is string, center is Vector, radius is ValueWithUnits, reach is ValueWithUnits)
{
    const side = vector(radius, 0 * meter);
    const out = vector(0 * meter, reach);
    const bottom = vector(0 * meter, reach > 0 * meter ? -radius : radius);
    skArc(sketch, name ~ "arc", { "start" : center - side, "mid" : center + bottom, "end" : center + side });
    skLineSegment(sketch, name ~ "right", { "start" : center + side, "end" : center + side + out });
    skLineSegment(sketch, name ~ "end", { "start" : center + side + out, "end" : center - side + out });
    skLineSegment(sketch, name ~ "left", { "start" : center - side + out, "end" : center - side });
}

/** A circle which comes to a point along the sketch's X. */
function skTeardrop(sketch is Sketch, name is string, center is Vector, radius is ValueWithUnits)
{
    const angle = 90 * degree - TEARDROP_ANGLE / 2;
    const upper = center + radius * vector(cos(angle), sin(angle));
    const lower = center + radius * vector(cos(angle), -sin(angle));
    const point = center + vector(radius / cos(angle), 0 * meter);
    skArc(sketch, name ~ "arc", { "start" : upper, "mid" : center - vector(radius, 0 * meter), "end" : lower });
    skLineSegment(sketch, name ~ "lower", { "start" : lower, "end" : point });
    skLineSegment(sketch, name ~ "upper", { "start" : point, "end" : upper });
}
