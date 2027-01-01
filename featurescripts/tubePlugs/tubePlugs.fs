FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "tubePlugs/tubePlugTables.gen.fs", version : "");

/**
 * FRCDesign's library tube plugs, generated for FRCDesignApp: each vendor's plugs for the end of box tube, in a Part
 * Studio whose configuration sets every parameter and offers only what's made (see tubePlugTables.ts), so this dialog is
 * a flat list of enums.
 *
 * Each plug is modeled from its vendor's published dimensions, not its model: a block flush with the tube's end, with
 * holes down its end face and across it. A plug sold with a sleeve for thinner walls is one part, filling the thinner
 * tube.
 *
 * The tube runs along Z below the origin, its width along X. A mate connector at the origin points up out of the tube,
 * and one on the block's bottom points down into it.
 */
annotation { "Feature Type Name" : "Tube plug",
        "Feature Type Description" : "A tube plug." ~ CREDIT }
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

        const body = buildTubePlug(context, id, plug);
        const length = plugLength(plug);

        // Seat it on the tube's end, and mark its bottom
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -length), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

    });

/**
 * @internal
 * Builds one of `TUBE_PLUGS`, its properties set: the tube runs along Z below the origin, its width along X.
 */
export function buildTubePlug(context is Context, id is Id, plug is map) returns Query
{
    // 1. Its block, below the tube's end
    const length = plugLength(plug);
    if (plug.pocket == undefined)
    {
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRoundedRectangle(sketch, plug.width, plug.height, CORNER_RADIUS);
        skSolve(sketch);
        opExtrude(context, id + "block", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : -Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : length
                });
    }
    else
    {
        buildPiece(context, id + "block", BLACK, [
                    [prism(Z_DIRECTION, -length / inch, 0, [machinedOutline(plug)])],
                    [prism(Z_DIRECTION, -length / inch - PAST, -POCKET_START, [pocketOutline(plug.pocket)])]
                ]);
    }
    const body = qCreatedBy(id + "block", EntityType.BODY)->qBodyType(BodyType.SOLID);

    // 2. Its holes, down the end face and across it
    cutHoles(context, id + "holes", body, plug);

    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    setTubePlugProperties(context, body, plug);
    return body;
}

annotation { "Feature Type Name" : "Tube plug sleeve",
        "Feature Type Description" : "A sleeve that fits a tube plug to thinner tube." ~ CREDIT }
export const libraryTubePlugSleeve = defineFeature(function(context is Context, id is Id, definition is map)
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
        const choices = resolveChoices(TUBE_PLUG_SLEEVES, definition, ["vendor", "dimensions", "wall"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const sleeve = choices.made;
        const plugLength = LENGTH / inch;
        const holeHeight = -SIDE_HOLE_DEPTH / inch;
        const rounded = half => roundedRectangle([-half[0], -half[1]], half, SLEEVE_CORNER_RADIUS);
        // Each only through its own wall: brepkit can't cut round holes crossing in the middle
        var cuts = [];
        for (var side in [-1, 1])
        {
            const from = function(axis is number) returns array
                {
                    return sort([side * (sleeve.cavity[axis] - PAST), side * (sleeve.outside[axis] + PAST)], (a, b) => a - b);
                };
            // Across X, a point is [y, z], and across Y, [z, x]
            cuts = concatenateArrays([
                        cuts,
                        mapArray(sleeve.up, y => cylinder(X_DIRECTION, [y, holeHeight], SLEEVE_HOLE, from(0)[0], from(0)[1])),
                        mapArray(sleeve.across, x => cylinder(Y_DIRECTION, [holeHeight, x], SLEEVE_HOLE, from(1)[0], from(1)[1]))
                    ]);
        }
        buildPiece(context, id + "piece", BLACK, [
                    [prism(Z_DIRECTION, -plugLength - SLEEVE_LIP, 0, [rounded(sleeve.outside)])],
                    concatenateArrays([[
                                    prism(Z_DIRECTION, -plugLength, PAST, [rounded(sleeve.cavity)]),
                                    prism(Z_DIRECTION, -plugLength - SLEEVE_LIP - PAST, -plugLength + PAST, [rounded(sleeve.opening)])
                                ], cuts])
                ]);
        const body = qCreatedBy(id + "piece", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(-LENGTH * Z_DIRECTION, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setTubePlugProperties(context, body, mergeMaps(sleeve, { "appearance" : "BLACK", "material" : ABS }));
    });

/**
 * A support goes inside a tube, where screws cross it: its middle is at the origin, the tube along Z and its width along
 * X. It's cored from both sides, every other hole's from the other.
 */
annotation { "Feature Type Name" : "Tube internal support",
        "Feature Type Description" : "A support that keeps screws from crushing a tube." ~ CREDIT }
export const libraryTubeSupport = defineFeature(function(context is Context, id is Id, definition is map)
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
        const choices = resolveChoices(TUBE_SUPPORTS, definition, ["vendor", "dimensions", "wall"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const support = choices.made;
        const color = switch (support.appearance) {
                    "BLACK" : BLACK,
                    "MEDIUM_GRAY" : MEDIUM_GRAY,
                    "LIGHT_GRAY" : LIGHT_GRAY
                };
        const half = support.outside;
        const outline = support.outline == [] ? roundedRectangle([-half[0], -half[1]], half, SUPPORT_CORNER_RADIUS) : support.outline;
        if (support.pockets == undefined)
        {
            // Across X, a point is [y, z]: thinner toward its faces
            const section = bothWays([[half[1], SUPPORT_HALF_LENGTH - SUPPORT_TAPER * half[1]], [0, SUPPORT_HALF_LENGTH], [-half[1], SUPPORT_HALF_LENGTH - SUPPORT_TAPER * half[1]]]);
            buildPiece(context, id + "piece", color, [
                        [prism(X_DIRECTION, -half[0], half[0], [section])],
                        concatenateArrays([
                                    [prism(Z_DIRECTION, -SUPPORT_HALF_LENGTH - PAST, SUPPORT_HALF_LENGTH + PAST, outside(outline, 2))],
                                    // Only through the walls between the other holes: brepkit can't cut it crossing them
                                    mapArray([[-half[0] - PAST, -0.52], [-0.48, -0.02], [0.02, 0.48], [0.52, half[0] + PAST]], ends => cylinder(X_DIRECTION, [0, 0], SUPPORT_HOLE, ends[0], ends[1])),
                                    rowCores(support, 1),
                                    rowCores(support, -1)
                                ])
                    ]);
        }
        else
        {
            buildPiece(context, id + "piece", color, [
                        [prism(Z_DIRECTION, -SUPPORT_HALF_LENGTH, SUPPORT_HALF_LENGTH, [outline])],
                        concatenateArrays([squareCores(support), crossHoles(support)])
                    ]);
        }
        const body = qCreatedBy(id + "piece", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setTubePlugProperties(context, body, mergeMaps(support, { "material" : GLASS_FILLED_NYLON }));
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : color });
    });

/** A section's top, from the right, and its reflection. */
function bothWays(top is array) returns array
{
    return concatenateArrays([top, turnedBack(mirroredLoop(top, 1))]);
}

/** Along Y from one side: each hole, and the pocket beside it toward `side`, that lighten a 2 in wide support. */
function rowCores(support is map, side is number) returns array
{
    // The sides' a little apart, since brepkit can't cut two holes with one wall
    const half = SUPPORT_CORE / 2 + side * JOIN / 2;
    const end = support.outside[0];
    // Past the hole along X, so neither side's end is in the other's
    const reach = [-PAST, support.outside[1] + PAST];
    const from = side > 0 ? reach[0] : -reach[1];
    const to = side > 0 ? reach[1] : -reach[0];
    // Across Y, a point is [z, x]
    var cores = mapArray(support.across, function(x is number) returns map
        {
            const past = x + side * (x * side > 0.4 ? 0.265 : 0.285);
            return prism(Y_DIRECTION, from, to, [[
                                [half, x],
                                [half, past],
                                [-half, past],
                                [-half, x],
                                [half, x, 0, x - side * half]
                            ]]);
        });
    const last = -side * 0.69;
    return append(cores, prism(Y_DIRECTION, from, to, [rectangle([-half, min(last, -side * (end + PAST))], [half, max(last, -side * (end + PAST))])]));
}

/** From each end, a 1 x 1 in support's middle pocket and the two beside it, one end's turned from the other's. */
function squareCores(support is map) returns array
{
    const half = SUPPORT_CORE / 2;
    const middle = support.pockets[0];
    const beside = support.pockets[1];
    const edge = support.outside[0] + PAST;
    return concatenateArrays(mapArray([1, -1], function(side is number) returns array
                {
                    const loops = [
                            rectangle([-middle, -half], [middle, half]),
                            rectangle([-half, beside], [half, edge]),
                            rectangle([-half, -edge], [half, -beside])
                        ];
                    return mapArray(loops, function(loop is array) returns map
                        {
                            const turned = side > 0 ? loop : mapArray(loop, point => [-point[1], point[0]]);
                            return side > 0 ? prism(Z_DIRECTION, 0, SUPPORT_HALF_LENGTH + PAST, [turned]) : prism(Z_DIRECTION, -SUPPORT_HALF_LENGTH - PAST, 0, [turned]);
                        });
                }));
}

/** A 1 x 1 in support's holes, in from each side to its pockets: brepkit can't cut them crossing. */
function crossHoles(support is map) returns array
{
    const edge = support.outside[0] + PAST;
    const start = SUPPORT_HOLE / 2 + 0.002;
    return concatenateArrays(mapArray([X_DIRECTION, Y_DIRECTION], axis => [
                        cylinder(axis, [0, 0], SUPPORT_HOLE, start, edge),
                        cylinder(axis, [0, 0], SUPPORT_HOLE, -edge, -start)
                    ]));
}

// A support's sizes, in inches: half its length along the tube, and how much that loses toward its faces, its holes, and
// the width of what lightens it
const SUPPORT_HALF_LENGTH = 0.24;
const SUPPORT_TAPER = 0.0875;
const SUPPORT_HOLE = 5 / 25.4;
const SUPPORT_CORE = 0.213;
const SUPPORT_CORNER_RADIUS = 0.04;
/** REV gives no grade: 30% glass's usual density. */
const GLASS_FILLED_NYLON = material("Glass-Filled Nylon", 1.36 * gram / centimeter ^ 3);

// A sleeve's sizes, in inches: the lip its plug stops on, its side holes, and its corners
const SLEEVE_LIP = 0.0625;
const SLEEVE_HOLE = 0.25;
const SLEEVE_CORNER_RADIUS = 0.1;
// How far a cut runs past what it cuts, in inches
const PAST = 0.01;

// Every plug's length, and how far into the tube its side holes are
const LENGTH = 0.75 * inch;
export const SIDE_HOLE_DEPTH = 0.5 * inch;
// The block's corners, rounded to clear the tube's inside corners
const CORNER_RADIUS = 0.06 * inch;
// Every plug's tapped holes
const THREAD = { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch, "tapDrillDiameter" : 0.159 * inch };
// A #10 screw's free clearance
const CLEARANCE_DIAMETER = 0.201 * inch;
// REV's plugs are a little shorter, their pockets from here down
const MACHINED_LENGTH = 0.74 * inch;
const POCKET_START = 0.2;
// Half a notched plug's height, but for the 2 x 1's
const NOTCHED_HALF = 0.455;
// From the axis of a hole along Y to where the holes along X stop: its radius and a little more
const CROSSING_CLEARANCE = 0.1 * inch;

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

function plugLength(plug is map) returns ValueWithUnits
{
    return plug.pocket == undefined ? LENGTH : MACHINED_LENGTH;
}

/** A pocketed plug's section, in inches: a rounded rectangle, or notched to clear the screw channels in a MAXTube's corners. */
function machinedOutline(plug is map) returns array
{
    const x = plug.width / inch / 2;
    const y = plug.height / inch / 2;
    if (!plug.notched)
    {
        return roundedRectangle([-x, -y], [x, y], CORNER_RADIUS / inch);
    }
    // From its right side round its top right corner, as if it were `NOTCHED_HALF` high: a thinner one is cut off past its first slot
    const corner = (across, down) => [x - across, NOTCHED_HALF - down];
    const arc = (end, mid) => concatenateArrays([corner(end[0], end[1]), corner(mid[0], mid[1])]);
    const first = [corner(0, 0.268), corner(0.067, 0.268), arc([0.122, 0.181], [0.117, 0.239])];
    const rest = y < NOTCHED_HALF - 0.01 ? [arc([0.231, NOTCHED_HALF - y], [0.156, 0.142])] : [corner(0.181, 0.122), arc([0.268, 0.067], [0.239, 0.117]), corner(0.268, 0)];
    const quarter = concatenateArrays([first, rest]);
    return roundTrip(concatenateArrays([quarter, mirroredLoop(turnedBack(quarter), 0)]));
}

/** Its pocket's: half its width and height, its ends round. */
function pocketOutline(half is array)
{
    const straight = half[0] - half[1];
    return straight > 0 ? slot([-straight, 0], [straight, 0], 2 * half[1]) : circle([0, 0], 2 * half[1]);
}

/**
 * The holes of `plug`, grouped by the way they're drilled: down the end face, across along Y, and along X from each side.
 * Each group has where its holes start (`plane`, facing the way they're drilled), how deep they go (`depth`), whether
 * they stop inside the block (`blind`), and its `holes`: each a center in the block and whether it's `tapped`.
 *
 * The holes along X stop short of the ones along Y: brepkit, which `fs render` builds with, can't cut three holes
 * crossing at one point.
 */
function holeGroups(plug is map) returns array
{
    const end = mapArray(plug.endHoles, function(hole)
        {
            return { "center" : vector(hole[0], hole[1], 0 * meter), "tapped" : hole[2] };
        });
    var groups = [{ "plane" : plane(WORLD_ORIGIN, -Z_DIRECTION, X_DIRECTION), "depth" : plugLength(plug), "blind" : false, "holes" : end }];

    const alongY = filter(plug.sideHoles, hole => hole[0] == "Y");
    const yStart = -Y_DIRECTION * plug.height / 2 - Z_DIRECTION * SIDE_HOLE_DEPTH;
    groups = append(groups, {
                "plane" : plane(yStart, Y_DIRECTION, X_DIRECTION),
                "depth" : plug.height,
                "blind" : false,
                "holes" : mapArray(alongY, function(hole)
                    {
                        return { "center" : yStart + X_DIRECTION * hole[1], "tapped" : true };
                    })
            });

    const alongX = filter(plug.sideHoles, hole => hole[0] == "X");
    if (alongX == [])
    {
        return groups;
    }
    const outermost = max(mapArray(alongY, hole => abs(hole[1])));
    for (var side in [-1, 1])
    {
        const xStart = X_DIRECTION * side * plug.width / 2 - Z_DIRECTION * SIDE_HOLE_DEPTH;
        groups = append(groups, {
                    "plane" : plane(xStart, -side * X_DIRECTION, Y_DIRECTION),
                    // Into its pocket, whose end is round, where it has one
                    "depth" : plug.pocket == undefined ? plug.width / 2 - outermost - CROSSING_CLEARANCE : plug.width / 2 - plug.pocket[0] * inch + 0.05 * inch,
                    "blind" : true,
                    "holes" : mapArray(alongX, function(hole)
                        {
                            return { "center" : xStart + Y_DIRECTION * hole[1], "tapped" : true };
                        })
                });
    }
    return groups;
}

/**
 * Cuts every hole of `plug` into `body`, one sketch for each group and one subtraction, and marks them as the std Hole
 * feature would: tapped #10-32, or a #10 clearance hole.
 */
function cutHoles(context is Context, id is Id, body is Query, plug is map)
{
    const groups = holeGroups(plug);
    for (var i, group in groups)
    {
        const sketchId = id + ("sketch" ~ i);
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : group.plane });
        for (var j, hole in group.holes)
        {
            skCircle(sketch, "circle" ~ j, { "center" : worldToPlane(group.plane, hole.center), "radius" : holeDiameter(hole) / 2 });
        }
        skSolve(sketch);
        opExtrude(context, id + ("tool" ~ i), {
                    "entities" : qSketchRegion(sketchId),
                    "direction" : group.plane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : group.depth
                });
    }
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });

    // The tool or the cut may be credited with a hole's faces, and a hole crossing another is split, so they're found
    // by their axes: but a blind hole, which shares its axis with the one opposite and is never split, by its start
    const walls = qCreatedBy(id, EntityType.FACE)->qOwnedByBody(body)->qGeometry(GeometryType.CYLINDER);
    const faces = evaluateQuery(context, walls);
    const cylinders = mapArray(faces, function(face) { return evSurfaceDefinition(context, { "face" : face }); });
    var tapped = [];
    var clearance = [];
    for (var group in groups)
    {
        for (var hole in group.holes)
        {
            const axis = coordSystem(hole.center, group.plane.x, group.plane.normal);
            var marked = { "coordSystem" : axis };
            if (group.blind)
            {
                marked.faces = walls->qContainsPoint(toWorld(axis, vector(holeDiameter(hole) / 2, 0 * meter, group.depth / 2)));
                marked.depth = group.depth;
            }
            else
            {
                const found = filter(range(0, size(faces) - 1), i => isHoleSurface(cylinders[i], axis, holeDiameter(hole)));
                marked.faces = qUnion(mapArray(found, i => faces[i]));
            }
            if (hole.tapped)
            {
                tapped = append(tapped, marked);
            }
            else
            {
                clearance = append(clearance, marked);
            }
        }
    }
    setHoleAttributes(context, id + "tapped", tapped, { "holeDiameter" : THREAD.tapDrillDiameter, "size" : THREAD.size, "thread" : THREAD });
    setHoleAttributes(context, id + "clearance", clearance, { "holeDiameter" : CLEARANCE_DIAMETER, "size" : THREAD.size });
}

function holeDiameter(hole is map) returns ValueWithUnits
{
    return hole.tapped ? THREAD.tapDrillDiameter : CLEARANCE_DIAMETER;
}

/** Whether `cylinder` is the wall of a hole along `axis`'s Z axis, `diameter` across. */
predicate isHoleSurface(cylinder is Cylinder, axis is CoordSystem, diameter is ValueWithUnits)
{
    tolerantEquals(2 * cylinder.radius, diameter);
    parallelVectors(cylinder.coordSystem.zAxis, axis.zAxis);
    const offset = axis.origin - cylinder.coordSystem.origin;
    const along = dot(offset, axis.zAxis);
    tolerantEquals(norm(offset - along * axis.zAxis), 0 * meter);
}

function setTubePlugProperties(context is Context, body is Query, plug is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : plug.name });
    setDescription(context, body, plug);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : plug.vendor });
    if (plug.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : plug.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : plug.material ?? plugMaterial(plug) });
    if (plug.mass != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : plug.mass });
    }
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : plug.appearance == "BLACK" ? BLACK : LIGHT_GRAY
            });
}

/** What a sleeve is printed in. */
const PLA = material("PLA", 1.24 * gram / centimeter ^ 3);

/** Aluminum. A sleeved plug is an aluminum plug in a PLA sleeve, at the density of their sections together. */
function plugMaterial(plug is map) returns Material
{
    if (plug.core == undefined)
    {
        return ALUMINUM;
    }
    const aluminum = plug.core[0] * plug.core[1] / (plug.width * plug.height);
    return material("Aluminum - 6061 and PLA", ALUMINUM.density * aluminum + PLA.density * (1 - aluminum));
}
