FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "tubePlugs/tubePlugTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library tube plugs, generated for FRCDesignApp: each vendor's plugs for the end of box tube, in a Part
 * Studio whose configuration sets every parameter and offers only what's made (see tubePlugTables.ts), so this dialog is
 * a flat list of enums.
 *
 * Each plug is modeled from its vendor's published dimensions, not its model: a block flush with the tube's end, with
 * holes down its end face and across it, through the tube's walls. A plug sold with a sleeve for thinner walls is one
 * part, filling the thinner tube.
 *
 * The tube runs along Z below the origin, its width along X. A mate connector at the origin points up out of the tube,
 * and one on the block's bottom points down into it.
 */
annotation { "Feature Type Name" : "Tube plug",
        "Feature Type Description" : "A tube plug from FRCDesign's library, flush with the tube's end at the origin." ~ CREDIT }
export const libraryTubePlug = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is TubePlugVendor;

        annotation { "Name" : "Dimensions", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.dimensions is TubePlugDimensions;

        annotation { "Name" : "Wall", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wall is TubePlugWall;
    }
    {
        const choices = resolveChoices(TUBE_PLUGS, definition, ["vendor", "dimensions", "wall"]);
        if (choices.unmade == "dimensions")
        {
            throw regenError("Selected vendor does not make this tube plug in these dimensions, change the dimensions.", ["dimensions"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this tube plug for this wall, change the wall.", ["wall"]);
        }
        const plug = choices.made;

        // 1. Its block, below the tube's end
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRoundedRectangle(sketch, plug.width, plug.height, plug.cornerRadius);
        skSolve(sketch);
        opExtrude(context, id + "block", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : -Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : plug.length
                });
        const body = qCreatedBy(id + "block", EntityType.BODY);

        // 2. Its holes down the end face, and across it through the tube's walls
        for (var i, hole in plug.endHoles)
        {
            const origin = vector(hole[0], hole[1], 0 * meter);
            cutHole(context, id + ("endHole" ~ i), body, coordSystem(origin, X_DIRECTION, -Z_DIRECTION), plug.length, hole[2]);
        }
        for (var i, hole in plug.sideHoles)
        {
            const alongX = hole[0] == "X";
            const direction = alongX ? X_DIRECTION : Y_DIRECTION;
            const across = alongX ? Y_DIRECTION : X_DIRECTION;
            const reach = (alongX ? plug.width : plug.height) / 2;
            const origin = across * hole[1] - Z_DIRECTION * plug.sideHoleDepth - direction * reach;
            cutHole(context, id + ("sideHole" ~ i), body, coordSystem(origin, across, direction), 2 * reach, true);
        }

        // 3. Seat it on the tube's end, and mark its bottom
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -plug.length), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setTubePlugProperties(context, body, plug);
    });

// Every plug's tapped holes
const THREAD = { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch, "tapDrillDiameter" : 0.159 * inch };
// A #10 screw's free clearance
const CLEARANCE_DIAMETER = 0.201 * inch;

/**
 * A `width` by `height` rectangle centered on the origin, its corners rounded to `radius`.
 */
function skRoundedRectangle(sketch is Sketch, width is ValueWithUnits, height is ValueWithUnits, radius is ValueWithUnits)
{
    const x = width / 2;
    const y = height / 2;
    // Each corner's center, going round counterclockwise from the top right
    const corners = [vector(x - radius, y - radius), vector(radius - x, y - radius), vector(radius - x, radius - y), vector(x - radius, radius - y)];
    const point = function(center is Vector, angle is ValueWithUnits) returns Vector
        {
            return center + radius * vector(cos(angle), sin(angle));
        };
    for (var i, center in corners)
    {
        const start = i * 90 * degree;
        const end = start + 90 * degree;
        skArc(sketch, "arc" ~ i, { "start" : point(center, start), "mid" : point(center, start + 45 * degree), "end" : point(center, end) });
        skLineSegment(sketch, "line" ~ i, { "start" : point(center, end), "end" : point(corners[(i + 1) % 4], end) });
    }
}

/**
 * A hole into `body` from `start` along its Z axis, `depth` deep: tapped #10-32, or a #10 clearance hole.
 */
function cutHole(context is Context, id is Id, body is Query, start is CoordSystem, depth is ValueWithUnits, tapped is boolean)
{
    const diameter = tapped ? THREAD.tapDrillDiameter : CLEARANCE_DIAMETER;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(start) });
    skCircle(sketch, "circle", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : start.zAxis,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    const holes = [{ "faces" : qCreatedBy(id + "cut", EntityType.FACE)->qGeometry(GeometryType.CYLINDER), "coordSystem" : start }];
    if (tapped)
    {
        setTappedThroughHoles(context, id, holes, THREAD);
    }
    else
    {
        setHoleAttributes(context, id, holes, { "holeDiameter" : diameter, "size" : THREAD.size });
    }
}

function setTubePlugProperties(context is Context, body is Query, plug is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : plug.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : plug.vendor });
    if (plug.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : plug.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : plug.appearance });
}
