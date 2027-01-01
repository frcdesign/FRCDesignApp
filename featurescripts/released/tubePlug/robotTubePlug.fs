FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
RobotTubePlugIcon::import(path : "released/tubePlug/robotTubePlugIcon.svg", version : "");

import(path : "core/robotFeature.fs", version : "");
import(path : "tubePlugs/tubePlugs.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "core/fit.fs", version : "");
export import(path : "tubePlugs/tubePlugTables.gen.fs", version : "");

/** Which of a tube's sides are drilled into its plug. */
export enum TubePlugSides
{
    annotation { "Name" : "All sides" }
    ALL,
    annotation { "Name" : "Wide sides" }
    WIDE,
    annotation { "Name" : "Narrow sides" }
    NARROW
}

/** Which of a plug's end holes are drilled through what the tube ends at. */
export enum TubePlugEndHoles
{
    annotation { "Name" : "Center row" }
    CENTER,
    annotation { "Name" : "All" }
    ALL
}

/**
 * Puts a vendor's plug in each tube end picked: the one that fits is found from the end's own section, so a vendor is all
 * that's asked.
 */
annotation { "Feature Type Name" : "Robot tube plug",
        "Feature Type Description" : "Add plugs to the ends of box tube, with holes for their screws." ~ CREDIT,
        "Editing Logic Function" : "robotTubePlugEditLogic",
        "Icon" : RobotTubePlugIcon::BLOB_DATA
    }
export const robotTubePlug = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
        definition.vendor is TubePlugVendor;

        annotation { "Name" : "Tubes or tube ends",
                    "Filter" : ((EntityType.FACE && GeometryType.PLANE) || (EntityType.BODY && BodyType.SOLID)) && ModifiableEntityOnly.YES && ConstructionObject.NO }
        definition.tubeEnds is Query;

        annotation { "Name" : "Drill tubes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drillTubes is boolean;

        if (definition.drillTubes)
        {
            annotation { "Group Name" : "Drill tubes", "Collapsed By Default" : false, "Driving Parameter" : "drillTubes" }
            {
                annotation { "Name" : "Sides", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
                definition.sides is TubePlugSides;
            }
        }

        annotation { "Name" : "Drill parts at ends", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drillParts is boolean;

        if (definition.drillParts)
        {
            annotation { "Group Name" : "Drill parts at ends", "Collapsed By Default" : false, "Driving Parameter" : "drillParts" }
            {
                // Set by editing logic to what touches the ends
                annotation { "Name" : "Parts to drill", "Filter" : EntityType.BODY && BodyType.SOLID && ModifiableEntityOnly.YES }
                definition.parts is Query;

                annotation { "Name" : "End holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE", "SHOW_LABEL"] }
                definition.endHoles is TubePlugEndHoles;
            }
        }

        if (definition.drillTubes || definition.drillParts)
        {
            fitPredicate(definition);
        }
    }
    {
        if (isQueryEmpty(context, definition.tubeEnds))
        {
            throw regenError("Select tubes or tube ends.", ["tubeEnds"]);
        }
        const ends = findTubeEnds(context, definition.tubeEnds);
        // Found before any is built, so the first that has none is an error before the rest take time
        const plugs = mapArray(ends, end => choosePlug(definition.vendor, end));

        for (var i, end in ends)
        {
            const plugId = id + ("plug" ~ i);
            buildTubePlug(context, plugId, plugs[i]);
            opTransform(context, id + ("place" ~ i), {
                        "bodies" : qCreatedBy(plugId, EntityType.BODY),
                        "transform" : toWorld(end.coordSystem)
                    });
        }

        const diameter = definition.drillTubes || definition.drillParts ? fastenerHoleDiameter(definition, "#10") : undefined;
        if (definition.drillTubes)
        {
            for (var i, end in ends)
            {
                drill(context, id + ("tube" ~ i), end.tube, sideHoles(end, plugs[i], definition.sides), diameter);
            }
        }
        if (definition.drillParts)
        {
            drillPartsAtEnds(context, id, definition, ends, plugs, diameter);
        }
    });

/**
 * A tube's end, from `measureTubeEnd`: its `faces`, its `tube`, its `coordSystem` (centered on the end, Z out of the tube, and
 * X along its width), and its `outside` and `inside`, each its width and height.
 */
type TubeEnd typecheck canBeTubeEnd;

predicate canBeTubeEnd(value)
{
    value is map;
    value.faces is Query;
    value.tube is Query;
    value.coordSystem is CoordSystem;
    value.outside is array;
    value.inside is array;
}

/** Each end in `selected`: a face, or both ends of a tube. An end picked twice is there once. */
function findTubeEnds(context is Context, selected is Query) returns array
{
    var ends = [];
    for (var face in evaluateQuery(context, selected->qEntityFilter(EntityType.FACE)))
    {
        if (isIn(context, face, ends))
        {
            continue;
        }
        const end = measureTubeEnd(context, face);
        if (end == undefined)
        {
            throw regenError("This face isn't the square cut end of a box tube.", ["tubeEnds"], face);
        }
        ends = append(ends, end);
    }
    for (var tube in evaluateQuery(context, selected->qEntityFilter(EntityType.BODY)))
    {
        for (var face in evaluateQuery(context, squareToLength(context, tube)))
        {
            const end = isIn(context, face, ends) ? undefined : measureTubeEnd(context, face);
            if (end != undefined)
            {
                ends = append(ends, end);
            }
        }
        if (isQueryEmpty(context, qIntersection(tube, qUnion(mapArray(ends, end => end.tube)))))
        {
            throw regenError("This part has no square cut box tube ends.", ["tubeEnds"], tube);
        }
    }
    return ends;
}

/** A tube's faces square to its longest edge. */
function squareToLength(context is Context, tube is Query) returns Query
{
    const edges = evaluateQuery(context, qOwnedByBody(tube, EntityType.EDGE)->qGeometry(GeometryType.LINE));
    if (edges == [])
    {
        return qNothing();
    }
    const lengths = mapArray(edges, edge => evLength(context, { "entities" : edge }));
    const along = evLine(context, { "edge" : edges[indexOf(lengths, max(lengths))] }).direction;
    return qOwnedByBody(tube, EntityType.FACE)->qParallelPlanes(along, true);
}

function isIn(context is Context, face is Query, ends is array) returns boolean
{
    return !isQueryEmpty(context, qIntersection(face, qUnion(mapArray(ends, end => end.faces))));
}

/** Measures a tube's end, or gives `undefined` for a face that isn't on one. */
function measureTubeEnd(context is Context, face is Query)
{
    const facePlane = evPlane(context, { "face" : face });
    // Cut through a row of holes, an end is several faces
    return measureFaces(context, face, facePlane) ??
        measureFaces(context, qOwnedByBody(qOwnerBody(face), EntityType.FACE)->qCoincidesWithPlane(facePlane), facePlane);
}

/**
 * The end `faces` are all of, or `undefined`. Its inside is where most of each inner wall is, so corners and grooves inside
 * it, as MAXTube has, don't count.
 */
function measureFaces(context is Context, faces is Query, facePlane is Plane)
{
    var sides = [];
    for (var edge in evaluateQuery(context, qAdjacent(faces, AdjacencyType.EDGE, EntityType.EDGE)->qGeometry(GeometryType.LINE)))
    {
        const ends = mapArray(evEdgeTangentLines(context, { "edge" : edge, "parameters" : [0, 1] }), tangent => tangent.origin);
        sides = append(sides, { "ends" : ends, "length" : norm(ends[1] - ends[0]) });
    }
    if (sides == [])
    {
        return undefined;
    }
    const longest = max(mapArray(sides, side => side.length));
    const along = filter(sides, side => tolerantEquals(side.length, longest))[0];
    var axes = coordSystem(facePlane.origin, normalize(along.ends[1] - along.ends[0]), facePlane.normal);
    var size = evSize(context, faces, axes);
    if (tolerantLessThan(size.across[0], size.across[1]))
    {
        axes = coordSystem(facePlane.origin, yAxis(axes), facePlane.normal);
        size = evSize(context, faces, axes);
    }
    const center = coordSystem(size.center, axes.xAxis, axes.zAxis);
    const inside = mapArray([0, 1], axis => insideAcross(center, sides, axis, size.across[axis]));
    if (inside[0] == undefined || inside[1] == undefined)
    {
        return undefined;
    }
    return {
            "faces" : faces,
            "tube" : qOwnerBody(faces),
            "coordSystem" : center,
            "outside" : size.across,
            "inside" : inside
        } as TubeEnd;
}

/** How far `faces` reach `across` X and Y, and their `center`. */
function evSize(context is Context, faces is Query, axes is CoordSystem) returns map
{
    const bounds = evBox3d(context, { "topology" : faces, "cSys" : axes, "tight" : true });
    const across = bounds.maxCorner - bounds.minCorner;
    return { "across" : [across[0], across[1]], "center" : toWorld(axes, (bounds.minCorner + bounds.maxCorner) / 2) };
}

/** How far apart the inner walls square to `axis` (0 is X, 1 is Y) are, or `undefined` without one on each side. */
function insideAcross(center is CoordSystem, sides is array, axis is number, outside is ValueWithUnits)
{
    var walls = [];
    for (var side in sides)
    {
        const ends = mapArray(side.ends, end => fromWorld(center, end)[axis]);
        const across = 2 * abs(ends[0]);
        if (!tolerantEquals(ends[0], ends[1]) || !tolerantLessThan(across, outside))
        {
            continue;
        }
        var i = indexOf(mapArray(walls, wall => tolerantEquals(wall.across, across)), true);
        if (i == -1)
        {
            i = size(walls);
            walls = append(walls, { "across" : across, "lengths" : [0 * meter, 0 * meter] });
        }
        walls[i].lengths[ends[0] < 0 * meter ? 0 : 1] += side.length;
    }
    const facing = filter(walls, wall => tolerantGreaterThan(min(wall.lengths), 0 * meter));
    if (facing == [])
    {
        return undefined;
    }
    const most = max(mapArray(facing, wall => sum(wall.lengths)));
    return filter(facing, wall => tolerantEquals(sum(wall.lengths), most))[0].across;
}

// How much smaller than the tube's inside a plug can be, across: vendors leave up to 0.015 in
const LOOSEST_FIT = 0.018 * inch;

/** The vendor's plug that fits an end closest. Throws without one, naming the vendors that have one. */
function choosePlug(vendor is TubePlugVendor, end is TubeEnd) returns map
{
    const plug = fittingPlug(vendor, end);
    if (plug != undefined)
    {
        return plug;
    }
    var others = [];
    for (var other in values(TubePlugVendor))
    {
        const made = fittingPlug(other, end);
        if (made != undefined)
        {
            others = append(others, made.vendor);
        }
    }
    throw regenError(others == [] ?
            "No vendor has a plug that fits this tube." :
            "This vendor has no plug that fits this tube. These do: " ~ join(others, ", ") ~ ".", others == [] ? ["tubeEnds"] : ["vendor"], end.faces);
}

function fittingPlug(vendor is TubePlugVendor, end is TubeEnd)
{
    var closest;
    var closestGap;
    for (var _, walls in TUBE_PLUGS[vendor])
    {
        for (var _, plug in walls)
        {
            const gaps = [end.inside[0] - plug.width, end.inside[1] - plug.height];
            const gap = max(gaps);
            const fits = tolerantGreaterThanOrEqual(min(gaps), 0 * meter) && tolerantLessThanOrEqual(gap, LOOSEST_FIT);
            if (fits && (closestGap == undefined || gap < closestGap))
            {
                closest = plug;
                closestGap = gap;
            }
        }
    }
    return closest;
}

/** A hole to drill: where it `start`s, its `direction`, and its `length`. */
function sideHoles(end is TubeEnd, plug is map, sides is TubePlugSides) returns array
{
    var holes = [];
    for (var hole in plug.sideHoles)
    {
        // Across Y, it goes through the walls as wide as the tube
        const isWide = hole[0] == "Y";
        if (sides != TubePlugSides.ALL && isWide != (sides == TubePlugSides.WIDE))
        {
            continue;
        }
        const half = end.outside[isWide ? 1 : 0] / 2;
        const plugHalf = (isWide ? plug.height : plug.width) / 2;
        for (var side in [-1, 1])
        {
            const start = isWide ? vector(hole[1], side * half, -SIDE_HOLE_DEPTH) : vector(side * half, hole[1], -SIDE_HOLE_DEPTH);
            const inward = -side * (isWide ? end.coordSystem->yAxis() : end.coordSystem.xAxis);
            holes = append(holes, { "start" : toWorld(end.coordSystem, start), "direction" : inward, "length" : half - plugHalf });
        }
    }
    return holes;
}

/** Drills `holes` in `body`, each a #10 screw's, but for those with a hole there already. */
function drill(context is Context, id is Id, body is Query, holes is array, diameter is ValueWithUnits)
{
    // Halfway into what it goes through first
    const needed = filter(holes, hole => !isQueryEmpty(context, body->qContainsPoint(hole.start + hole.direction * INTO_WALL)));
    if (needed == [])
    {
        return;
    }
    for (var i, hole in needed)
    {
        fCylinder(context, id + ("hole" ~ i), {
                    "bottomCenter" : hole.start,
                    "topCenter" : hole.start + hole.direction * hole.length,
                    "radius" : diameter / 2
                });
    }
    opBoolean(context, id + "drill", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

// Inside the thinnest tube's wall, from its outside
const INTO_WALL = 0.01 * inch;

/** Drills each plug's end holes through the parts touching its end. */
function drillPartsAtEnds(context is Context, id is Id, definition is map, ends is array, plugs is array, diameter is ValueWithUnits)
{
    var touched = [];
    for (var i, end in ends)
    {
        const holes = endHolePoints(end, plugs[i], definition.endHoles);
        const parts = evaluateQuery(context, touchingParts(definition.parts, end, holes));
        touched = concatenateArrays([touched, parts]);
        for (var j, part in parts)
        {
            const reach = evBox3d(context, { "topology" : part, "cSys" : end.coordSystem, "tight" : true }).maxCorner[2];
            drill(context, id + ("end" ~ i) + ("part" ~ j), part, mapArray(holes, function(point)
                    {
                        return { "start" : point, "direction" : end.coordSystem.zAxis, "length" : reach };
                    }), diameter);
        }
    }
    const missed = qSubtraction(definition.parts, qUnion(touched));
    if (!isQueryEmpty(context, missed))
    {
        setErrorEntities(context, id, { "entities" : missed });
        reportFeatureWarning(context, id, "Some parts to drill don't touch a tube end.", ["parts"]);
    }
}

/** Where a plug's tapped end holes start. */
function endHolePoints(end is TubeEnd, plug is map, endHoles is TubePlugEndHoles) returns array
{
    const chosen = filter(plug.endHoles, hole => hole[2] && (endHoles == TubePlugEndHoles.ALL || tolerantEqualsZero(hole[1])));
    return mapArray(chosen, hole => toWorld(end.coordSystem, vector(hole[0], hole[1], 0 * meter)));
}

/** Which of `parts` a screw at one of `points` would go through first. */
function touchingParts(parts is Query, end is TubeEnd, points is array) returns Query
{
    return qSubtraction(qUnion(mapArray(points, point => parts->qContainsPoint(point + end.coordSystem.zAxis * INTO_WALL))), end.tube);
}

/**
 * @internal
 * The editing logic function for robot tube plug. When the ends change, sets Parts to drill to what touches them, unless
 * it's been set.
 */
export function robotTubePlugEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,
    specifiedParameters is map, hiddenBodies is Query) returns map
{
    if (specifiedParameters.parts || (oldDefinition.tubeEnds == definition.tubeEnds && oldDefinition.vendor == definition.vendor))
    {
        return definition;
    }
    // A face that isn't an end is the feature's own error
    const ends = try silent(findTubeEnds(context, definition.tubeEnds)) ?? [];
    const bodies = qAllModifiableSolidBodies()->qSubtraction(hiddenBodies);
    definition.parts = qUnion(evaluateQuery(context, qUnion(mapArray(ends, function(end)
                        {
                            const plug = fittingPlug(definition.vendor, end);
                            return plug == undefined ? qNothing() : touchingParts(bodies, end, endHolePoints(end, plug, TubePlugEndHoles.ALL));
                        }))));
    return definition;
}
