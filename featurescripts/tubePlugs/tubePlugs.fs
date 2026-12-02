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
        cutHoles(context, id + "holes", body, plug);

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
 * A `width` by `height` rectangle centered on the origin, its corners rounded to `radius`. The elevator blocks'
 * `roundedRect` draws the same: one shared builder should replace both.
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
 * Every hole of `plug`, each where it starts (`coordSystem`, its Z axis along the hole), whether it's tapped, and which
 * way it's drilled: `"END"` down the end face, or `"X"` or `"Y"` across the block along that axis. Each goes through.
 */
function plugHoles(plug is map) returns array
{
    var holes = [];
    for (var hole in plug.endHoles)
    {
        const origin = vector(hole[0], hole[1], 0 * meter);
        holes = append(holes, { "coordSystem" : coordSystem(origin, X_DIRECTION, -Z_DIRECTION), "tapped" : hole[2], "drill" : "END" });
    }
    for (var hole in plug.sideHoles)
    {
        const alongX = hole[0] == "X";
        const direction = alongX ? X_DIRECTION : Y_DIRECTION;
        const across = alongX ? Y_DIRECTION : X_DIRECTION;
        const reach = (alongX ? plug.width : plug.height) / 2;
        const origin = across * hole[1] - Z_DIRECTION * plug.sideHoleDepth - direction * reach;
        holes = append(holes, { "coordSystem" : coordSystem(origin, across, direction), "tapped" : true, "drill" : hole[0] });
    }
    return holes;
}

/**
 * Cuts every hole of `plug` into `body`, one sketch for each way they're drilled and one subtraction, and marks them as
 * the std Hole feature would: tapped #10-32, or a #10 clearance hole.
 */
function cutHoles(context is Context, id is Id, body is Query, plug is map)
{
    const holes = plugHoles(plug);
    const depths = { "END" : plug.length, "X" : plug.width, "Y" : plug.height };
    for (var drill, depth in depths)
    {
        const drilled = filter(holes, function(hole) { return hole.drill == drill; });
        if (drilled == [])
        {
            continue;
        }
        const sketchPlane = plane(drilled[0].coordSystem);
        const sketch = newSketchOnPlane(context, id + ("sketch" ~ drill), { "sketchPlane" : sketchPlane });
        for (var i, hole in drilled)
        {
            skCircle(sketch, "circle" ~ i, {
                        "center" : worldToPlane(sketchPlane, hole.coordSystem.origin),
                        "radius" : holeDiameter(hole) / 2
                    });
        }
        skSolve(sketch);
        opExtrude(context, id + ("tool" ~ drill), {
                    "entities" : qSketchRegion(id + ("sketch" ~ drill)),
                    "direction" : sketchPlane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : depth
                });
    }
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });

    // The tool or the cut may be credited with a hole's faces, and a hole crossing another is split, so they're found
    // by their axes
    const faces = evaluateQuery(context, qCreatedBy(id, EntityType.FACE)->qOwnedByBody(body)->qGeometry(GeometryType.CYLINDER));
    const cylinders = mapArray(faces, function(face) { return evSurfaceDefinition(context, { "face" : face }); });
    var tapped = [];
    var clearance = [];
    for (var hole in holes)
    {
        var found = [];
        for (var i, cylinder in cylinders)
        {
            if (isHoleSurface(cylinder, hole))
            {
                found = append(found, faces[i]);
            }
        }
        const marked = { "faces" : qUnion(found), "coordSystem" : hole.coordSystem };
        if (hole.tapped)
        {
            tapped = append(tapped, marked);
        }
        else
        {
            clearance = append(clearance, marked);
        }
    }
    setTappedThroughHoles(context, id + "tapped", tapped, THREAD);
    setHoleAttributes(context, id + "clearance", clearance, { "holeDiameter" : CLEARANCE_DIAMETER, "size" : THREAD.size });
}

function holeDiameter(hole is map) returns ValueWithUnits
{
    return hole.tapped ? THREAD.tapDrillDiameter : CLEARANCE_DIAMETER;
}

/** Whether `cylinder` is the wall of `hole`: its diameter, on its axis. */
predicate isHoleSurface(cylinder is Cylinder, hole is map)
{
    tolerantEquals(2 * cylinder.radius, holeDiameter(hole));
    parallelVectors(cylinder.coordSystem.zAxis, hole.coordSystem.zAxis);
    const offset = hole.coordSystem.origin - cylinder.coordSystem.origin;
    const along = dot(offset, hole.coordSystem.zAxis);
    tolerantEquals(norm(offset - along * hole.coordSystem.zAxis), 0 * meter);
}

function setTubePlugProperties(context is Context, body is Query, plug is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : plug.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : plug.vendor });
    if (plug.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : plug.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : plugMaterial(context, body, plug) });
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : color(plug.color[0], plug.color[1], plug.color[2])
            });
}

/** What a sleeve is printed in. */
const PLA = material("PLA", 1.24 * gram / centimeter ^ 3);

/**
 * Aluminum, at the density giving the vendor's published weight where it has one, as the block leaves out its pockets.
 * A sleeved plug is an aluminum plug in a PLA sleeve, at their combined density.
 */
function plugMaterial(context is Context, body is Query, plug is map) returns Material
{
    const volume = evVolume(context, { "entities" : body });
    if (plug.mass != undefined)
    {
        return material(ALUMINUM.name, plug.mass / volume);
    }
    if (plug.core != undefined)
    {
        // Their corners are rounded alike, so the sleeve's section is the difference of the rectangles'
        const sleeve = (plug.width * plug.height - plug.core[0] * plug.core[1]) * plug.length;
        return material("Aluminum - 6061 and PLA", (ALUMINUM.density * (volume - sleeve) + PLA.density * sleeve) / volume);
    }
    return ALUMINUM;
}
