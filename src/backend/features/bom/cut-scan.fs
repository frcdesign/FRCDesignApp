/**
 * What each part of a Part Studio is cut from: its size, along its own axes rather than the Part Studio's, and what tells
 * tube, bar and sheet apart. It's the lambda Onshape's FeatureScript evaluation takes, which `cut-scan.ts` sends as it
 * is and whose result it parses.
 *
 * Lengths, areas and volumes are unitless, of meters, and angles are in degrees.
 *
 * @returns {{
 *      @field parts {array} : Each solid part, but Auto Assembly's stand-ins: its `partId`, its `size` along its three
 *              axes, its `volume`, the largest flat face across each axis (`areas`, 0 where it has none), the thickness
 *              of its wall seen along each axis (`walls`, `undefined` where it's solid), and whether it's round about
 *              each (`round`). A frame's third axis is along its length, and it has its `frame`: its profile's
 *              `description` and `standard`, and its ends' angles from square (`startAngle` and `endAngle`,
 *              `undefined` for an end that isn't flat). `stock` is what the feature that made it tagged it with, if it
 *              did (see `featurescripts/core/stockTags.fs`).
 * }}
 */
function(context is Context, queries)
{
    const flatFaces = function(body is Query) returns array
        {
            return mapArray(evaluateQuery(context, qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE)), function(face)
                {
                    return {
                            "face" : face,
                            "normal" : evPlane(context, { "face" : face }).normal,
                            "area" : evArea(context, { "entities" : face }) / meter ^ 2
                        };
                });
        };
    const largest = function(faces is array)
        {
            var found = undefined;
            for (var each in faces)
            {
                if (found == undefined || each.area > found.area)
                {
                    found = each;
                }
            }
            return found;
        };
    // std's frame attributes, whose types common.fs doesn't have
    const isTopology = function(entity is Query, topologyType is string) returns boolean
        {
            const attribute = getAttribute(context, { "entity" : entity, "name" : "frameTopology" });
            return attribute is map && toString(attribute.topologyType) == topologyType;
        };
    // Along a frame, or undefined for a bent one
    const frameDirection = function(body is Query)
        {
            for (var edge in evaluateQuery(context, qOwnedByBody(body, EntityType.EDGE)->qGeometry(GeometryType.LINE)))
            {
                // An end's own edges can be tagged as swept too
                const endFaces = filter(evaluateQuery(context, qAdjacent(edge, AdjacencyType.EDGE, EntityType.FACE)), function(face)
                    {
                        return isTopology(face, "CAP_FACE");
                    });
                if (isTopology(edge, "SWEPT_EDGE") && endFaces == [])
                {
                    return evEdgeTangentLine(context, { "edge" : edge, "parameter" : 0 }).direction;
                }
            }
            for (var face in evaluateQuery(context, qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)))
            {
                if (isTopology(face, "SWEPT_FACE"))
                {
                    return evSurfaceDefinition(context, { "face" : face }).coordSystem.zAxis;
                }
            }
            return undefined;
        };
    const endAngle = function(faces is array, direction is Vector, isStart is boolean)
        {
            const caps = filter(faces, function(each)
                {
                    const attribute = getAttribute(context, { "entity" : each.face, "name" : "frameTopology" });
                    return attribute is map && toString(attribute.topologyType) == "CAP_FACE" && attribute.isStart == isStart;
                });
            const cap = largest(caps);
            if (cap == undefined)
            {
                return undefined;
            }
            const angle = angleBetween(cap.normal, direction) / degree;
            return angle > 90 ? 180 - angle : angle;
        };
    const stockTag = function(body is Query)
        {
            const tag = getAttribute(context, { "entity" : body, "name" : "frcStock" });
            if (!(tag is map))
            {
                return undefined;
            }
            var stock = { "version" : tag.version, "form" : toString(tag.form), "name" : tag.name, "material" : tag.material };
            for (var size in ["thickness", "width", "height", "wall"])
            {
                stock[size] = tag[size] == undefined ? undefined : tag[size] / meter;
            }
            stock.lengths = mapArray(tag.lengths ?? [], function(length)
                {
                    return length / meter;
                });
            return stock;
        };
    // Its flattest side, and that side's longest edge, are how someone would measure it
    const partAxes = function(faces is array) returns CoordSystem
        {
            const side = largest(faces);
            if (side == undefined)
            {
                return WORLD_COORD_SYSTEM;
            }
            var along = undefined;
            var longest = 0 * meter;
            for (var edge in evaluateQuery(context, qAdjacent(side.face, AdjacencyType.EDGE, EntityType.EDGE)->qGeometry(GeometryType.LINE)))
            {
                const length = evLength(context, { "entities" : edge });
                if (length > longest)
                {
                    longest = length;
                    along = evEdgeTangentLine(context, { "edge" : edge, "parameter" : 0 }).direction;
                }
            }
            return coordSystem(WORLD_ORIGIN, along ?? perpendicularVector(side.normal), side.normal);
        };
    // The smallest gap from either side of a face to the next edge along it: its wall
    const flatWall = function(face is Query, across is Vector, low is ValueWithUnits, high is ValueWithUnits)
        {
            const tolerance = TOLERANCE.zeroLength * meter * 100;
            var wall = undefined;
            for (var edge in evaluateQuery(context, qAdjacent(face, AdjacencyType.EDGE, EntityType.EDGE)->qGeometry(GeometryType.LINE)))
            {
                const edgeLine = evEdgeTangentLine(context, { "edge" : edge, "parameter" : 0 });
                if (!perpendicularVectors(edgeLine.direction, across))
                {
                    continue;
                }
                const position = dot(edgeLine.origin, across);
                const gap = min(position - low, high - position);
                if (gap > tolerance && (wall == undefined || gap < wall))
                {
                    wall = gap;
                }
            }
            return wall;
        };

    var parts = [];
    for (var body in evaluateQuery(context, qAllSolidBodies()))
    {
        if (getAttribute(context, { "entity" : body, "name" : "frcAutoAssembly" }) != undefined)
        {
            continue;
        }
        const faces = flatFaces(body);
        const profile = getAttribute(context, { "entity" : body, "name" : "frameProfile" });
        const direction = profile is map ? frameDirection(body) : undefined;
        var axes = partAxes(faces);
        var frame = undefined;
        if (direction != undefined)
        {
            const side = largest(filter(faces, function(each)
                {
                    return perpendicularVectors(each.normal, direction);
                }));
            axes = coordSystem(WORLD_ORIGIN, side == undefined ? perpendicularVector(direction) : side.normal, direction);
            frame = {
                    "description" : profile["Description"],
                    "standard" : profile["Standard"],
                    "startAngle" : endAngle(faces, direction, true),
                    "endAngle" : endAngle(faces, direction, false)
                };
        }
        const directions = [axes.xAxis, yAxis(axes), axes.zAxis];
        const bounds = evBox3d(context, { "topology" : body, "cSys" : axes, "tight" : true });
        const size = bounds.maxCorner - bounds.minCorner;

        var areas = [];
        var walls = [];
        var round = [];
        for (var i = 0; i < 3; i += 1)
        {
            const cap = largest(filter(faces, function(each)
                {
                    return parallelVectors(each.normal, directions[i]);
                }));
            areas = append(areas, cap == undefined ? 0 : cap.area);

            const u = (i + 1) % 3;
            const v = (i + 2) % 3;
            // Round where a cylinder fills it; a hole through the middle of that leaves a wall
            const radius = size[u] / 2;
            var isRound = false;
            var bore = undefined;
            if (tolerantEquals(size[u], size[v]))
            {
                const center = (bounds.minCorner + bounds.maxCorner) / 2;
                for (var face in evaluateQuery(context, qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)))
                {
                    const cylinder = evSurfaceDefinition(context, { "face" : face });
                    const offset = fromWorld(axes, cylinder.coordSystem.origin) - center;
                    if (!parallelVectors(cylinder.coordSystem.zAxis, directions[i]) || !tolerantEquals(offset[u], 0 * meter) ||
                        !tolerantEquals(offset[v], 0 * meter))
                    {
                        continue;
                    }
                    if (tolerantEquals(cylinder.radius, radius))
                    {
                        isRound = true;
                        continue;
                    }
                    const reach = evBox3d(context, { "topology" : face, "cSys" : axes, "tight" : true });
                    if (reach.maxCorner[i] - reach.minCorner[i] > 0.9 * size[i] && (bore == undefined || cylinder.radius > bore))
                    {
                        bore = cylinder.radius;
                    }
                }
            }
            round = append(round, isRound);
            var wall = undefined;
            if (isRound)
            {
                wall = bore == undefined ? undefined : radius - bore;
            }
            else if (cap != undefined)
            {
                for (var side in [u, v])
                {
                    const found = flatWall(cap.face, directions[side], bounds.minCorner[side], bounds.maxCorner[side]);
                    if (found != undefined && (wall == undefined || found < wall))
                    {
                        wall = found;
                    }
                }
            }
            walls = append(walls, wall == undefined ? undefined : wall / meter);
        }
        parts = append(parts, {
                    "partId" : transientQueriesToStrings(body),
                    "size" : [size[0] / meter, size[1] / meter, size[2] / meter],
                    "volume" : evVolume(context, { "entities" : body }) / meter ^ 3,
                    "areas" : areas,
                    "walls" : walls,
                    "round" : round,
                    "frame" : frame,
                    "stock" : stockTag(body)
                });
    }
    return { "parts" : parts };
}
