FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
RobotFrameIcon::import(path : "released/frame/robotFrameIcon.svg", version : "");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/cutStock.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "released/frame/frameTables.gen.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "core/linearStock.fs", version : "");

/**
 * Whether a frame is one someone sells, or custom: a common size of tube or angle, with holes as the feature says
 * (see frameTables.ts).
 */
export enum FrameSource
{
    annotation { "Name" : "COTS" }
    COTS,
    annotation { "Name" : "Custom" }
    CUSTOM
}

/**
 * Whether the frame is custom, which only FRC frames can be for now.
 */
export predicate isCustomFrame(definition is map)
{
    definition.program == Program.FRC;
    definition.source == FrameSource.CUSTOM;
}

const CUSTOM_HOLE_DIAMETER = 0.196 * inch;

const WALL_BOUNDS = { (meter) : [1e-5, 0.0015875, 500], (inch) : 0.0625, (millimeter) : 2.5 } as LengthBoundSpec;
const SPACING_BOUNDS = { (meter) : [1e-5, 0.0127, 500], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;
const START_BOUNDS = { (meter) : [0, 0.0127, 500], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;
const HOLE_DIAMETER_BOUNDS = { (meter) : [1e-5, 0.0049784, 500], (inch) : 0.196, (millimeter) : 4 } as LengthBoundSpec;
// A 2x1 standing on a 1 in. face, like every other 2x1
const WIDTH_BOUNDS = { (meter) : [1e-5, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const HEIGHT_BOUNDS = { (meter) : [1e-5, 0.0508, 500], (inch) : 2, (millimeter) : 50 } as LengthBoundSpec;
const ROWS_BOUNDS = { (unitless) : [1, 1, 100] } as IntegerBoundSpec;

/**
 * Places tube, channel, angle, or extrusion along an edge, on a face, or between holes, or extrudes it from a point,
 * tagged as a frame so the std frame features work with it.
 */
annotation { "Feature Type Name" : "Robot frame",
        "Feature Type Description" : "Add tube, channel, angle, or extrusion along an edge, on a face, or between holes, or extrude it from a point." ~ CREDIT,
        "Manipulator Change Function" : "stockManipulatorChange",
        "Editing Logic Function" : "robotFrameEditLogic",
        "Icon" : RobotFrameIcon::BLOB_DATA
    }
export const robotFrame = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        programPredicate(definition);

        annotation { "Name" : "Finished-length frames", "Default" : false, "UIHint" : ["ALWAYS_HIDDEN"] }
        definition.finishedLengthFrames is boolean;

        annotation { "Name" : "Reuse identical members", "Default" : false, "UIHint" : ["ALWAYS_HIDDEN"] }
        definition.reuseIdenticalMembers is boolean;

        if (isFrc(definition))
        {
            annotation { "Name" : "Source", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
            definition.source is FrameSource;
        }

        annotation { "Group Name" : "Frame", "Collapsed By Default" : false }
        {
            if (isCustomFrame(definition))
            {
                annotation { "Name" : "Frame", "Lookup Table" : customFrameTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.customFrame is LookupTablePath;

                // Set by editing logic, as Onshape can't show parameters by a lookup table's value
                annotation { "Name" : "Custom size", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isCustomSizeFrame" }
                definition.customSize is boolean;

                annotation { "Name" : "No top holes", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isNoTopHolesFrame" }
                definition.noTopHoles is boolean;

                annotation { "Name" : "No side holes", "UIHint" : ["ALWAYS_HIDDEN"], "Set By" : "isNoSideHolesFrame" }
                definition.noSideHoles is boolean;

                if (definition.customSize)
                {
                    annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    isLength(definition.width, WIDTH_BOUNDS);

                    annotation { "Name" : "Height", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    isLength(definition.height, HEIGHT_BOUNDS);

                    annotation { "Name" : "Add top holes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.topHoles is boolean;

                    if (definition.topHoles)
                    {
                        annotation { "Group Name" : "Add top holes", "Collapsed By Default" : false, "Driving Parameter" : "topHoles" }
                        {
                            annotation { "Name" : "Top rows", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                            isInteger(definition.topRows, ROWS_BOUNDS);

                            annotation { "Name" : "Top row distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                            isLength(definition.topRowSpacing, SPACING_BOUNDS);
                        }
                    }

                    annotation { "Name" : "Add side holes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    definition.sideHoles is boolean;

                    if (definition.sideHoles)
                    {
                        annotation { "Group Name" : "Add side holes", "Collapsed By Default" : false, "Driving Parameter" : "sideHoles" }
                        {
                            annotation { "Name" : "Side rows", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                            isInteger(definition.sideRows, ROWS_BOUNDS);

                            annotation { "Name" : "Side row distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                            isLength(definition.sideRowSpacing, SPACING_BOUNDS);
                        }
                    }
                }
                else
                {
                    // A size from the table: its rows are the table's
                    if (!definition.noTopHoles)
                    {
                        annotation { "Name" : "Top row distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                        isLength(definition.tableTopRowSpacing, SPACING_BOUNDS);
                    }

                    if (!definition.noSideHoles)
                    {
                        annotation { "Name" : "Side row distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                        isLength(definition.tableSideRowSpacing, SPACING_BOUNDS);
                    }
                }

                annotation { "Name" : "Wall thickness", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.wallThickness, WALL_BOUNDS);

                if (!(definition.noTopHoles && definition.noSideHoles))
                {
                    annotation { "Name" : "Distance between holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                    isLength(definition.holeSpacing, SPACING_BOUNDS);
                }
            }
            else if (isFrc(definition))
            {
                annotation { "Name" : "Frame", "Lookup Table" : frcFrameTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.frcFrame is LookupTablePath;
            }
            else
            {
                annotation { "Name" : "Frame", "Lookup Table" : ftcFrameTable, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.ftcFrame is LookupTablePath;
            }

            if (!(isCustomFrame(definition) && definition.noTopHoles && definition.noSideHoles))
            {
                // Set to the frame's by editing logic. FTC frames' holes are as they're sold
                if (isFrc(definition))
                {
                    annotation { "Name" : "Hole diameter" }
                    isLength(definition.holeDiameter, HOLE_DIAMETER_BOUNDS);
                }

                // Set to a COTS frame's (where its holes start as it's sold) by editing logic
                annotation { "Name" : "Hole start distance", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Description" : "The distance from the start of the frame to its first hole." }
                isLength(definition.holeStart, START_BOUNDS);
            }
        }

        frameLocationPredicate(definition);

        annotation { "Name" : "Simplified geometry", "Default" : false,
            "Description" : "Build the frame without its hole pattern or tied-hole display." }
        definition.simplifiedGeometry is boolean;

        if (definition.simplifiedGeometry)
        {
            annotation { "Name" : "Show hole centers", "Default" : false,
                "Description" : "Create selectable sketch points for the hole pattern on the stock's drilling faces." }
            definition.showHoleCenters is boolean;
        }

        if (!definition.simplifiedGeometry || definition.showHoleCenters)
        {
            tieHolesPredicate(definition);
        }
    }
    {
        verifyFrame(definition);
        var stock = getFrame(definition);
        var holeReference;
        if (definition.simplifiedGeometry && definition.showHoleCenters)
        {
            holeReference = { "stock" : stock, "tie" : getTie(definition, stock.tieStart, stock.tieUnit) };
        }
        if (definition.simplifiedGeometry ?? false)
        {
            stock = withoutFrameHoles(stock);
            definition.tieHoles = false;
        }
        if (!isEdgePlacement(definition))
        {
            placeStock(context, id, definition, stock, "frame", frameChainBuilder(id, 0, holeReference, undefined, undefined));
            return;
        }

        var prototypes;
        if (((definition.finishedLengthFrames ?? false) || (definition.reuseIdenticalMembers ?? false)) && !definition.simplifiedGeometry &&
            ((definition.finishedLengthFrames ?? false) || !(definition.tieHoles && definition.showTiedHoles)) &&
            !definition.trimEnds)
        {
            prototypes = new box([]);
        }

        const edges = verifyNonemptyQuery(context, definition, "edge", "Select edges to place frame.");
        const tangents = frameEdgeTangents(context, edges);
        const chains = frameChains(size(edges), tangents);
        var chainByEdge = {};
        for (var chainIndex, chain in chains)
        {
            const alignment = frameChainAlignment(context, definition, edges, chain);
            const directions = closedFrameDirections(chain, tangents);
            for (var edgeIndex in chain)
            {
                chainByEdge[edgeIndex] = {
                        "chainNumber" : chainIndex, "anchor" : chain[0],
                        "index" : closedFrameAlignment(definition, alignment, directions[edgeIndex]),
                        "reversed" : directions[edgeIndex]
                    };
            }
        }
        const buttEnds = size(edges) > 1 && !definition.trimEnds && !definition.hasStartOffset && !definition.hasEndOffset ?
            frameButtEnds(context, definition, stock, edges, chainByEdge, tangents) : [];
        var memberDefinition = definition;
        for (var index = 0; index < size(edges); index += 1)
        {
            const edge = edges[index];
            // Keep the first member's operation IDs and the shared flip and length offset controls.
            const memberId = index == 0 ? id : id + "members" + unstableIdComponent(index);
            if (index != 0)
            {
                setExternalDisambiguation(context, memberId, edge);
            }
            memberDefinition.edge = edge;
            const chain = chainByEdge[index];
            memberDefinition.index = chain.index;
            const dotChain = index == chain.anchor ? chain.chainNumber : 0;
            var joint;
            if (buttEnds != [])
            {
                const start = buttEnds[index][0] ?? 0 * meter;
                const end = buttEnds[index][1] ?? 0 * meter;
                if (!tolerantEqualsZero(start) || !tolerantEqualsZero(end))
                {
                    joint = new box({ "start" : start, "end" : end });
                }
            }
            placeStock(context, memberId, memberDefinition, stock, "frame",
                frameChainBuilder(id, dotChain, holeReference, prototypes, joint));
            if (joint != undefined)
            {
                setStockProperties(context, joint[].body, memberDefinition, stock, joint[].length);
            }
            if (index != 0)
            {
                processSubfeatureStatus(context, id, { "subfeatureId" : memberId });
            }
        }
    });

// Use the same axes and alignment point as the stock placement helper.
function frameJointSection(context is Context, edge is Query, definition is map, stock is Stock, alignment is number, frame is array) returns map
{
    const axis = frame[0].direction;
    const normal = isQueryEmpty(context, qSketchFilter(edge, SketchObject.YES)) ?
        perpendicularVector(axis) : evOwnerSketchPlane(context, { "entity" : edge }).normal;
    const side = cross(axis, normal);
    var xAxis = normal;
    if (definition.secondaryAxisType == MateConnectorAxisType.PLUS_Y)
    {
        xAxis = side;
    }
    else if (definition.secondaryAxisType == MateConnectorAxisType.MINUS_X)
    {
        xAxis = -normal;
    }
    else if (definition.secondaryAxisType == MateConnectorAxisType.MINUS_Y)
    {
        xAxis = -side;
    }
    const y = cross(axis, xAxis);
    const offset = ninePointOffsets(stock.width, stock.height)[alignment];
    const ends = (definition.flip ?? false) ? [frame[1].origin, frame[0].origin] : [frame[0].origin, frame[1].origin];
    return { "ends" : ends, "axis" : normalize(ends[1] - ends[0]),
             "centerShift" : -offset[0] * xAxis - offset[1] * y,
             "halfX" : stock.width / 2 * xAxis, "halfY" : stock.height / 2 * y };
}

function frameSectionRange(section is map, direction is Vector) returns map
{
    const center = dot(section.centerShift, direction);
    const half = abs(dot(section.halfX, direction)) + abs(dot(section.halfY, direction));
    return { "low" : center - half, "high" : center + half };
}

function frameButtEnds(context is Context, definition is map, stock is Stock, edges is array, chainByEdge is map, tangents is array) returns array
{
    var sections = [];
    var offsets = [];
    for (var i, edge in edges)
    {
        sections = append(sections, frameJointSection(context, edge, definition, stock, chainByEdge[i].index, tangents[i]));
        offsets = append(offsets, [undefined, undefined]);
    }

    // At a shared corner the lower selection index runs through. At a tee the uninterrupted member runs through.
    for (var i, first in sections)
    {
        for (var j = i + 1; j < size(sections); j += 1)
        {
            const second = sections[j];
            if (!tolerantEqualsZero(dot(first.axis, second.axis)))
            {
                continue;
            }
            const commonNormal = cross(first.axis, second.axis);
            const firstHeight = frameSectionRange(first, commonNormal);
            const secondHeight = frameSectionRange(second, commonNormal);
            const shift = dot(second.ends[0] - first.ends[0], commonNormal);
            if (!tolerantEqualsZero(shift) ||
                !tolerantLessThan(max(firstHeight.low, secondHeight.low), min(firstHeight.high, secondHeight.high)))
            {
                continue;
            }
            for (var a in [0, 1])
            {
                for (var b in [0, 1])
                {
                    if (offsets[i][a] != undefined || offsets[j][b] != undefined ||
                        !tolerantEquals(first.ends[a], second.ends[b]))
                    {
                        continue;
                    }
                    const firstIn = a == 0 ? first.axis : -first.axis;
                    const secondIn = b == 0 ? second.axis : -second.axis;
                    const reversed = chainByEdge[i].reversed;
                    const firstThrough = reversed == undefined || a == ((reversed != (definition.flip ?? false)) ? 0 : 1);
                    offsets[i][a] = firstThrough ? frameSectionRange(second, firstIn).low : frameSectionRange(second, firstIn).high;
                    offsets[j][b] = firstThrough ? frameSectionRange(first, secondIn).high : frameSectionRange(first, secondIn).low;
                }
            }
            offsets[i] = frameTeeEnds(first, second, offsets[i]);
            offsets[j] = frameTeeEnds(second, first, offsets[j]);
        }
    }
    return offsets;
}

function frameTeeEnds(stub is map, through is map, offsets is array) returns array
{
    const span = norm(through.ends[1] - through.ends[0]);
    const footprint = frameSectionRange(stub, through.axis);
    for (var end in [0, 1])
    {
        if (offsets[end] != undefined)
        {
            continue;
        }
        const delta = stub.ends[end] - through.ends[0];
        const along = dot(delta, through.axis);
        if (tolerantEquals(delta, along * through.axis) &&
            tolerantLessThan(0 * meter, along) && tolerantLessThan(along, span) &&
            tolerantLessThanOrEqual(0 * meter, along + footprint.low) &&
            tolerantLessThanOrEqual(along + footprint.high, span))
        {
            const inward = end == 0 ? stub.axis : -stub.axis;
            offsets[end] = frameSectionRange(through, inward).high;
        }
    }
    return offsets;
}

function withoutFrameHoles(stock is Stock) returns Stock
{
    stock.xRows = [];
    stock.yRows = [];
    return stock as Stock;
}

// Group selected straight edges that meet at endpoints, including separate sketch edges at the same point.
function frameEdgeTangents(context is Context, edges is array) returns array
{
    const selected = qUnion(edges);
    if (!isQueryEmpty(context, qSubtraction(selected, qGeometry(qEntityFilter(selected, EntityType.EDGE), GeometryType.LINE))))
    {
        throw regenError("Select straight edges to place frame.", ["edge"]);
    }
    if (size(edges) < 2)
    {
        return [];
    }
    return mapArray(edges, function(edge)
        {
            return evEdgeTangentLines(context, {
                        "edge" : edge, "parameters" : [0, 1], "arcLengthParameterization" : false
                    });
        });
}

// Walk a simple closed chain in the direction of its first edge.
function closedFrameDirections(chain is array, tangents is array) returns map
{
    if (size(chain) < 3)
    {
        return {};
    }
    var directions = { (chain[0]) : false };
    const start = tangents[chain[0]][0].origin;
    var tip = tangents[chain[0]][1].origin;
    for (var step = 1; step < size(chain); step += 1)
    {
        var next;
        var backwards = false;
        for (var index in chain)
        {
            if (directions[index] != undefined)
            {
                continue;
            }
            const edge = tangents[index];
            const atStart = tolerantEquals(tip, edge[0].origin);
            const atEnd = tolerantEquals(tip, edge[1].origin);
            if (atStart || atEnd)
            {
                if (next != undefined)
                {
                    return {};
                }
                next = index;
                backwards = atEnd;
            }
        }
        if (next == undefined)
        {
            return {};
        }
        directions[next] = backwards;
        tip = tangents[next][backwards ? 0 : 1].origin;
    }
    return tolerantEquals(tip, start) ? directions : {};
}

function closedFrameAlignment(definition is map, alignment is number, reversed) returns number
{
    if (!(reversed ?? false))
    {
        return alignment;
    }
    const col = alignment % 3;
    const row = floor(alignment / 3);
    if (definition.secondaryAxisType == MateConnectorAxisType.PLUS_Y ||
        definition.secondaryAxisType == MateConnectorAxisType.MINUS_Y)
    {
        return 3 * row + 2 - col;
    }
    return 3 * (2 - row) + col;
}

function frameChains(edgeCount is number, tangents is array) returns array
{
    if (edgeCount == 0)
    {
        return [];
    }
    if (edgeCount == 1)
    {
        return [[0]];
    }
    const endpoints = mapArray(tangents, function(pair)
        {
            return [pair[0].origin, pair[1].origin];
        });

    var chains = [];
    var visited = {};
    for (var first = 0; first < edgeCount; first += 1)
    {
        if (visited[first] ?? false)
        {
            continue;
        }
        var chain = [first];
        visited[first] = true;
        for (var member = 0; member < size(chain); member += 1)
        {
            const ends = endpoints[chain[member]];
            for (var candidate = first + 1; candidate < edgeCount; candidate += 1)
            {
                if (visited[candidate] ?? false)
                {
                    continue;
                }
                const other = endpoints[candidate];
                if (tolerantEquals(ends[0], other[0]) || tolerantEquals(ends[0], other[1]) ||
                    tolerantEquals(ends[1], other[0]) || tolerantEquals(ends[1], other[1]))
                {
                    chain = append(chain, candidate);
                    visited[candidate] = true;
                }
            }
        }
        chains = append(chains, chain);
    }
    return chains;
}

function frameChainQuery(edges is array, chain is array) returns Query
{
    return qUnion(mapArray(chain, function(index)
            {
                return edges[index];
            }));
}

function frameChainAlignment(context is Context, definition is map, edges is array, chain is array) returns number
{
    const members = frameChainQuery(edges, chain);
    for (var alignment in definition.chainAlignments ?? [])
    {
        if (!isQueryEmpty(context, qIntersection([members, alignment.chainReference])))
        {
            return alignment.alignmentPoint;
        }
    }
    return getNinePointIndex(definition);
}

function frameChainManipulatorName(chainNumber is number) returns string
{
    return chainNumber == 0 ? "pointManipulator" : "chainAlignment" ~ chainNumber;
}

// The builder receives the profile's final placement from placeStock.
function frameChainBuilder(featureId is Id, chainNumber is number, holeReference, prototypes, joint) returns function
{
    return function(context is Context, id is Id, definition is map, stock is Stock, center is CoordSystem,
        length is ValueWithUnits, ends is map)
        {
            if (joint != undefined)
            {
                length -= joint[].start + joint[].end;
                if (tolerantLessThanOrEqual(length, 0 * meter))
                {
                    throw regenError("The butt joints leave no length for this frame member.", ["edge"], definition.edge);
                }
                center.origin += joint[].start * center.zAxis;
            }
            if (chainNumber > 0)
            {
                const points = mapArray(ninePointOffsets(stock.width, stock.height), function(offset)
                    {
                        return toWorld(center, vector(acrossSign(definition) * offset[0], offset[1], length / 2));
                    });
                addManipulators(context, featureId, {
                            (frameChainManipulatorName(chainNumber)) : pointsManipulator({
                                    "points" : points,
                                    "index" : getNinePointIndex(definition)
                                })
                        });
            }
            const built = prototypes == undefined ?
                buildFrameStock(context, id, definition, stock, center, length, ends) :
                buildRepeatedFrame(context, id, definition, stock, center, length, ends, prototypes);
            if (joint != undefined)
            {
                joint[].body = built.body;
                joint[].length = length;
            }
            if (holeReference != undefined)
            {
                sketchFrameHoleCenters(context, id, center, length, ends, holeReference, acrossSign(definition));
            }
            return built;
        };
}

// Keep legacy trim IDs on existing features and on new members with an intersecting hole.
function buildFrameStock(context is Context, id is Id, definition is map, stock is Stock,
    center is CoordSystem, length is ValueWithUnits, ends is map) returns map
{
    if (!(definition.finishedLengthFrames ?? false) || ends.startPlane != undefined || ends.endPlane != undefined ||
        ends.cuts != [] || stock.thread != undefined || (stock.xRows == [] && stock.yRows == []))
    {
        return buildCutStock(context, id, definition, stock, center, length, ends);
    }

    const tie = getTie(definition, stock.tieStart, stock.tieUnit);
    if (tolerantEquals(regularLength(length, tie), length))
    {
        return buildCutStock(context, id, definition, stock, center, length, ends);
    }

    const across = acrossSign(definition);
    const groups = finishedFrameHoleGroups(stock, center, length, tie, across);
    if (groups == undefined)
    {
        return buildCutStock(context, id, definition, stock, center, length, ends);
    }

    const profileId = id + "profile";
    const sketch = newSketchOnPlane(context, profileId, { "sketchPlane" : plane(center) });
    sketchProfile(sketch, stock, across);
    skSolve(sketch);
    const stockId = id + "stock";
    opExtrude(context, stockId, {
                "entities" : qSketchRegion(profileId, true),
                "direction" : center.zAxis,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length
            });
    opDeleteBodies(context, id + "deleteProfile", { "entities" : qCreatedBy(profileId, EntityType.BODY) });
    const body = qCreatedBy(stockId, EntityType.BODY);
    RobotFrameTags::tagExtrudeAsFrame(context, stockId, stock.partName, stock.vendor);

    var tiedHoles = [];
    for (var i, group in groups)
    {
        const groupId = id + ("holes" ~ i);
        cutFinishedFrameHoles(context, groupId, group, body, stock.holeDiameter);
        if (group.tied)
        {
            tiedHoles = append(tiedHoles, qCreatedBy(groupId, EntityType.FACE)->qOwnedByBody(body));
        }
    }

    return {
            "body" : body,
            "endFace" : qCapEntity(stockId, CapType.END, EntityType.FACE)->qOwnedByBody(body),
            "tiedHoles" : qUnion(tiedHoles),
            "tie" : tie
        };
}

function finishedFrameHoleGroups(stock is Stock, location is CoordSystem, length is ValueWithUnits, tie is map, across is number)
{
    var groups = [];
    for (var face in stockFaces(stock, location, across))
    {
        for (var row in face.rows)
        {
            const extent = rowExtent(row, stock.holeDiameter);
            const positions = holePositions(row, extent, length, tie);
            if (positions != [] && !tolerantLessThan(positions[size(positions) - 1].position + extent, length))
            {
                return undefined;
            }
            for (var tied in [false, true])
            {
                const holes = filter(positions, function(hole)
                    {
                        return hole.tied == tied;
                    });
                if (holes == [])
                {
                    continue;
                }
                const seed = {
                        "face" : face,
                        "shapes" : row.shapes,
                        "position" : tied ? holes[size(holes) - 1].position : holes[0].position
                    };
                const count = size(holes);
                const step = location.zAxis * (tied ? -row.pitch : row.pitch);
                var found = false;
                for (var i, group in groups)
                {
                    if (group.count == count && group.tied == tied && tolerantEquals(group.step, step))
                    {
                        groups[i].seeds = append(group.seeds, seed);
                        found = true;
                        break;
                    }
                }
                if (!found)
                {
                    groups = append(groups, { "count" : count, "step" : step, "tied" : tied, "seeds" : [seed] });
                }
            }
        }
    }
    return groups;
}

function cutFinishedFrameHoles(context is Context, groupId is Id, group is map, body is Query, holeDiameter is ValueWithUnits)
{
    for (var i, seed in group.seeds)
    {
        sketchFinishedFrameSeed(context, groupId + ("seed" ~ i), seed.face, seed.shapes, seed.position, holeDiameter);
    }
    opBoolean(context, groupId + "cut", {
                "tools" : qCreatedBy(groupId, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    opDeleteBodies(context, groupId + "deleteSketches", {
                "entities" : qCreatedBy(groupId, EntityType.BODY)->qSketchFilter(SketchObject.YES)
            });
    if (group.count > 1)
    {
        const instances = range(1, group.count - 1);
        opPattern(context, groupId + "pattern", {
                    "entities" : qCreatedBy(groupId, EntityType.FACE)->qOwnedByBody(body),
                    "transforms" : mapArray(instances, function(k)
                        {
                            return transform(group.step * k);
                        }),
                    "instanceNames" : mapArray(instances, function(k)
                        {
                            return toString(k);
                        })
                });
    }
}

function sketchFinishedFrameSeed(context is Context, seedId is Id, face is map, shapes is array, position is ValueWithUnits, holeDiameter is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, seedId + "sketch", { "sketchPlane" : face.plane });
    for (var i, shape in shapes)
    {
        sketchShape(sketch, "shape" ~ i, vector(position + shape.along, face.sign * shape.offset), shape, holeDiameter);
    }
    skSolve(sketch);
    opExtrude(context, seedId + "tool", {
                "entities" : qSketchRegion(seedId + "sketch"),
                "direction" : face.plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : face.depth
            });
}

// A prototype's coordinate system maps its geometry from local stock space to the Part Studio.
function buildRepeatedFrame(context is Context, id is Id, definition is map, stock is Stock,
    center is CoordSystem, length is ValueWithUnits, ends is map, prototypes is box) returns map
{
    if (ends.startPlane != undefined || ends.endPlane != undefined || ends.cuts != [] ||
        stock.thread != undefined || (stock.xRows == [] && stock.yRows == []))
    {
        return buildFrameStock(context, id, definition, stock, center, length, ends);
    }

    for (var prototype in prototypes[])
    {
        if (tolerantEquals(prototype.length, length))
        {
            const copyId = id + "repeatStock";
            opPattern(context, copyId, {
                        "entities" : prototype.built.body,
                        "transforms" : [toWorld(center) * fromWorld(prototype.center)],
                        "instanceNames" : ["member"]
                    });
            const body = qCreatedBy(copyId, EntityType.BODY);
            return {
                    "body" : body,
                    "endFace" : qIntersection([qOwnedByBody(body, EntityType.FACE), qHasAttribute("robotFrameTiedDisplay")]),
                    "tiedHoles" : qNothing(),
                    "tie" : prototype.built.tie
                };
        }
    }

    const built = buildFrameStock(context, id, definition, stock, center, length, ends);
    if (definition.tieHoles && definition.showTiedHoles)
    {
        const displayFaces = qUnion([built.endFace, built.tiedHoles]);
        if (!isQueryEmpty(context, displayFaces))
        {
            setAttribute(context, { "entities" : displayFaces, "name" : "robotFrameTiedDisplay", "attribute" : true });
        }
    }
    prototypes[] = append(prototypes[], { "length" : length, "center" : center, "built" : built });
    return built;
}

function sketchFrameHoleCenters(context is Context, id is Id, center is CoordSystem,
    length is ValueWithUnits, ends is map, reference is map, across is number)
{
    var limits = ends.cuts;
    limits = append(limits, { "plane" : ends.startPlane ?? plane(center.origin, -center.zAxis), "away" : -center.zAxis });
    limits = append(limits, {
                "plane" : ends.endPlane ?? plane(center.origin + length * center.zAxis, center.zAxis),
                "away" : center.zAxis
            });

    for (var face in stockFaces(reference.stock, center, across))
    {
        var centers = {};
        for (var rowIndex, row in face.rows)
        {
            const holes = holePositions(row, rowExtent(row, reference.stock.holeDiameter), length, reference.tie);
            for (var holeIndex, hole in holes)
            {
                const holeName = hole.tied ? "end" ~ (size(holes) - 1 - holeIndex) : "start" ~ holeIndex;
                for (var shapeIndex, shape in row.shapes)
                {
                    const position = vector(hole.position + shape.along, face.sign * shape.offset);
                    const world = planeToWorld(face.plane, position);
                    var kept = true;
                    for (var limit in limits)
                    {
                        const outward = dot(limit.plane.normal, limit.away) > 0 ? limit.plane.normal : -limit.plane.normal;
                        if (tolerantGreaterThan(dot(world - limit.plane.origin, outward), 0 * meter))
                        {
                            kept = false;
                            break;
                        }
                    }
                    if (kept)
                    {
                        centers["row" ~ rowIndex ~ holeName ~ "shape" ~ shapeIndex] = position;
                    }
                }
            }
        }
        if (centers != {})
        {
            const sketch = newSketchOnPlane(context, id + ("holeCenters" ~ face.name), { "sketchPlane" : face.plane });
            for (var point in centers)
            {
                skPoint(sketch, point.key, { "position" : point.value });
            }
            skSolve(sketch);
        }
    }
}

export function robotFrameManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    if (!isEdgePlacement(definition))
    {
        return stockManipulatorChange(context, definition, newManipulators);
    }

    const edges = evaluateQuery(context, definition.edge);
    const chains = frameChains(size(edges), frameEdgeTangents(context, edges));
    var alignments = definition.chainAlignments ?? [];
    if (size(chains) <= 1 && alignments == [])
    {
        return stockManipulatorChange(context, definition, newManipulators);
    }

    var sharedManipulators = newManipulators;
    sharedManipulators.pointManipulator = undefined;
    definition = stockManipulatorChange(context, definition, sharedManipulators);
    for (var chainNumber, chain in chains)
    {
        const manipulator = newManipulators[frameChainManipulatorName(chainNumber)];
        if (manipulator == undefined || !(manipulator.index is number))
        {
            continue;
        }

        const members = frameChainQuery(edges, chain);
        var retained = [];
        for (var alignment in alignments)
        {
            if (isQueryEmpty(context, qIntersection([members, alignment.chainReference])))
            {
                retained = append(retained, alignment);
            }
        }
        alignments = append(retained, {
                    "chainReference" : makeRobustQuery(context, edges[chain[0]]),
                    "alignmentPoint" : manipulator.index
                });
    }
    definition.chainAlignments = alignments;
    return definition;
}

// Robot frame's stock controls, less the single edge and with a hidden alignment point per chain.
predicate frameLocationPredicate(definition is map)
{
    annotation { "Group Name" : "Position", "Collapsed By Default" : false }
    {
        annotation { "Name" : "Selection type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
        definition.placement is StockPlacement;

        if (isEdgePlacement(definition))
        {
            annotation { "Name" : "Edges to place frame", "Filter" : EntityType.EDGE && GeometryType.LINE,
                        "UIHint" : ["UNCONFIGURABLE"] }
            definition.edge is Query;

            annotation { "Name" : "Chain alignments", "Item name" : "Chain alignment", "UIHint" : ["ALWAYS_HIDDEN"] }
            definition.chainAlignments is array;
            for (var alignment in definition.chainAlignments ?? [])
            {
                annotation { "Name" : "Chain reference", "Filter" : EntityType.EDGE && GeometryType.LINE }
                alignment.chainReference is Query;
                annotation { "Name" : "Alignment point" }
                isInteger(alignment.alignmentPoint, NINE_POINT_INDEX_BOUNDS);
            }
        }
        else if (isFacePlacement(definition))
        {
            annotation { "Name" : "Face to place frame", "Filter" : EntityType.FACE && GeometryType.PLANE, "MaxNumberOfPicks" : 1,
                        "UIHint" : ["UNCONFIGURABLE"] }
            definition.face is Query;

            annotation { "Name" : "Face at", "Default" : SelectionAt.BOTTOM, "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.faceAt is SelectionAt;
        }
        else if (isHolePlacement(definition))
        {
            annotation { "Name" : "Start hole",
                        "Filter" : (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR,
                        "MaxNumberOfPicks" : 1, "UIHint" : ["UNCONFIGURABLE"] }
            definition.startHole is Query;

            annotation { "Name" : "End hole",
                        "Filter" : (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR,
                        "MaxNumberOfPicks" : 1, "UIHint" : ["UNCONFIGURABLE"] }
            definition.endHole is Query;

            annotation { "Name" : "Holes at", "Default" : SelectionAt.BOTTOM, "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.holesAt is SelectionAt;
        }
        else
        {
            locationPredicate(definition, "frame");

            annotation { "Name" : "End type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.endBound is StockBoundingType;

            // The extrude's opposite direction, on the row with the rotate button
            annotation { "Name" : "Flip primary axis", "UIHint" : ["OPPOSITE_DIRECTION", "FIRST_IN_ROW"] }
            definition.oppositeDirection is boolean;
        }

        // Shared by every placement, since Onshape doesn't allow declaring a parameter twice (even in different branches)
        secondaryAxisPredicate(definition);

        annotation { "Name" : "Flip frame ends" }
        definition.flip is boolean;

        ninePointManipulatorPredicate(definition);

        if (isPointPlacement(definition))
        {
            stockBoundsPredicate(definition);
            extrudeDirectionPredicate(definition);
        }
        // Std's extrude's starting offset, declared once for every placement but an edge's
        if (!isEdgePlacement(definition))
        {
            extrudeOffsetPredicate(definition);
        }
        if (isPointPlacement(definition))
        {
            newExtrudeSecondEndPredicate(definition);
        }
        // Along an edge or between holes, its ends' offsets, in a group of their own
        if (isEdgePlacement(definition) || isHolePlacement(definition))
        {
            annotation { "Group Name" : "Ends", "Collapsed By Default" : false }
            {
                stockOffsetsPredicate(definition);
            }
        }
    }

    if (!isPointPlacement(definition))
    {
        annotation { "Name" : "Trim frame ends" }
        definition.trimEnds is boolean;

        annotation { "Group Name" : "Trim frame ends", "Driving Parameter" : "trimEnds", "Collapsed By Default" : false }
        {
            if (definition.trimEnds)
            {
                annotation { "Name" : "Faces to trim to", "Filter" : (EntityType.FACE && GeometryType.PLANE) || BodyType.MATE_CONNECTOR,
                            "MaxNumberOfPicks" : 2 }
                definition.trimFaces is Query;

                annotation { "Name" : "Parts to trim to", "Filter" : EntityType.BODY && BodyType.SOLID }
                definition.trimBodies is Query;
            }
        }
    }
}

/**
 * The selected frame as stock: its entry in its lookup table (see frameTables.ts), or a custom one, with holes as big
 * as `holeDiameter` (an FTC frame's are as it's sold).
 */
function getFrame(definition is map) returns Stock
{
    if (!isCustomFrame(definition))
    {
        const entry = frameTableEntry(definition);
        // Every row (and the holes counted for tying them to the end) moves along it, so the first hole which counts is
        // Hole start distance from the start
        const shift = definition.holeStart - entry.tieStart;
        return mergeMaps(entry, {
                    "holeDiameter" : isFrc(definition) ? definition.holeDiameter : entry.holeDiameter,
                    "xRows" : holeRows(entry.xRows, shift),
                    "yRows" : holeRows(entry.yRows, shift),
                    "isFrame" : true,
                    "tieStart" : entry.tieStart + shift
                }) as Stock;
    }
    const size = customFrameSize(definition);
    return {
            // e.g. 2x1 Tube (Custom, 0.0625 in. wall)
            "partName" : roundToPrecision(size.width / inch, 3) ~ "x" ~ roundToPrecision(size.height / inch, 3) ~
                (size.angle ? " Angle" : " Tube") ~ " (Custom, " ~ lengthString(definition, definition.wallThickness) ~ " wall)",
            "vendor" : "Custom",
            "url" : "",
            "appearance" : MEDIUM_GRAY,
            "stock" : [],
            "width" : size.width,
            "height" : size.height,
            "wallX" : definition.wallThickness,
            "wallY" : definition.wallThickness,
            "angle" : size.angle,
            "holeDiameter" : definition.holeDiameter,
            // X is up along an edge in a sketch (its sketch's normal), so the walls facing X are the top and bottom
            "xRows" : gridRows(size.topRows, definition.holeStart, definition.holeSpacing, size.topRowSpacing),
            "yRows" : gridRows(size.sideRows, definition.holeStart, definition.holeSpacing, size.sideRowSpacing),
            "isFrame" : true,
            "tieStart" : definition.holeStart,
            "tieUnit" : definition.holeSpacing
        } as Stock;
}

/**
 * A lookup table entry's rows of holes, as `HoleRow`s, their first holes `shift` further along.
 */
export function holeRows(rows is array, shift is ValueWithUnits) returns array
{
    return mapArray(rows, function(row)
        {
            row.start += shift;
            return row as HoleRow;
        });
}

/**
 * The selected frame's entry in its lookup table: a COTS frame, or a custom frame's size and rows of holes.
 */
function frameTableEntry(definition is map) returns map
{
    if (isCustomFrame(definition))
    {
        return getLookupTable(customFrameTable, definition.customFrame);
    }
    return isFrc(definition) ?
        getLookupTable(frcFrameTable, definition.frcFrame) :
        getLookupTable(ftcFrameTable, definition.ftcFrame);
}

/**
 * A custom frame's size and rows of holes: `width`, `height`, `angle`, and how many rows go on its faces facing X
 * (`topRows`, `height` wide; up along an edge in a sketch) and Y (`sideRows`), and how far apart (`topRowSpacing`,
 * `sideRowSpacing`). `width` is along X and `height` along Y, as a stock's are. A size from the table has its size and
 * rows from there, and their distances from the dialog; the custom size has them all from the dialog (its Height up,
 * along X, and its Width across), with no rows on faces it doesn't add holes to.
 */
export function customFrameSize(definition is map) returns map
{
    const entry = frameTableEntry(definition);
    if (entry.customSize)
    {
        return {
                // X is up, so the dialog's Height is the stock's width, and its Width the stock's height
                "width" : definition.height,
                "height" : definition.width,
                "angle" : entry.angle,
                "topRows" : definition.topHoles ? definition.topRows : 0,
                "sideRows" : definition.sideHoles ? definition.sideRows : 0,
                "topRowSpacing" : definition.topRowSpacing,
                "sideRowSpacing" : definition.sideRowSpacing
            };
    }
    return mergeMaps(entry, {
                "topRowSpacing" : definition.tableTopRowSpacing,
                "sideRowSpacing" : definition.tableSideRowSpacing
            });
}

/**
 * The diameter of the selected frame's holes: as sold for a COTS frame, or a custom frame's.
 */
function frameHoleDiameter(definition is map) returns ValueWithUnits
{
    return isCustomFrame(definition) ? CUSTOM_HOLE_DIAMETER : frameTableEntry(definition).holeDiameter;
}

/**
 * A row of holes `pitch` apart, the first `start` from the start, with `count` holes across it `spacing` apart, centered
 * on a face; or none.
 */
function gridRows(count is number, start is ValueWithUnits, pitch is ValueWithUnits, spacing is ValueWithUnits) returns array
{
    if (count == 0)
    {
        return [];
    }
    return [{
                "start" : start,
                "pitch" : pitch,
                "shapes" : mapArray(range(0, count - 1), function(i)
                    {
                        return { "along" : 0 * meter, "offset" : (i - (count - 1) / 2) * spacing };
                    })
            } as HoleRow];
}

/**
 * Throws if an FRC COTS frame's holes are set smaller than they come, or a custom frame's walls don't fit inside it, or
 * its rows of holes don't fit across its faces.
 */
function verifyFrame(definition is map)
{
    if (!isFrc(definition))
    {
        return;
    }
    if (!isCustomFrame(definition))
    {
        const holeDiameter = frameHoleDiameter(definition);
        if (tolerantLessThan(definition.holeDiameter, holeDiameter))
        {
            throw regenError("This frame's holes are " ~ lengthString(definition, holeDiameter) ~ ", so holes can't be smaller.", ["holeDiameter"]);
        }
        return;
    }
    // The sides facing X are as wide as the frame is high, inside the walls facing Y, and the other way around
    const size = customFrameSize(definition);
    const inside = 2 * definition.wallThickness;
    if (!tolerantLessThan(inside, min(size.width, size.height)))
    {
        throw regenError("The walls are too thick for the frame.", ["customFrame", "width", "height", "wallThickness"]);
    }
    if (!rowsFit(size.topRows, size.topRowSpacing, definition.holeDiameter, size.height - inside) ||
        !rowsFit(size.sideRows, size.sideRowSpacing, definition.holeDiameter, size.width - inside))
    {
        throw regenError("The rows of holes don't fit across the frame's faces.",
            ["customFrame", "width", "height", "topRows", "sideRows", "topRowSpacing", "sideRowSpacing", "tableTopRowSpacing",
                    "tableSideRowSpacing", "holeDiameter"]);
    }
}

/**
 * Whether `count` rows of holes `spacing` apart (see `gridRows`) fit across a face `width` wide.
 */
function rowsFit(count is number, spacing is ValueWithUnits, holeDiameter is ValueWithUnits, width is ValueWithUnits) returns boolean
{
    return count == 0 || tolerantLessThanOrEqual((count - 1) * spacing + holeDiameter, width);
}

/**
 * Custom size: whether a custom frame's size is the Custom one (which shows its size, rows, and their distances).
 */
function isCustomSizeFrame(definition is map) returns boolean
{
    return isCustomFrame(definition) && frameTableEntry(definition).customSize;
}

/**
 * No top holes: whether a custom frame has no holes on its top: none from the table, or the custom size without Add top
 * holes (which hides Top row distance, and with No side holes, the hole parameters).
 */
function isNoTopHolesFrame(definition is map) returns boolean
{
    return isCustomFrame(definition) && noRows(definition, "topRows", "topHoles");
}

/**
 * No side holes: whether a custom frame has no holes on its sides (see `isNoTopHolesFrame`).
 */
function isNoSideHolesFrame(definition is map) returns boolean
{
    return isCustomFrame(definition) && noRows(definition, "sideRows", "sideHoles");
}

/**
 * Whether a custom frame has no rows of holes on the faces whose rows its entry has under `rowsKey`: a size from the
 * table with none, or the custom size without the dialog's `addKey` (like Add top holes).
 */
function noRows(definition is map, rowsKey is string, addKey is string) returns boolean
{
    const entry = frameTableEntry(definition);
    return entry.customSize ? !definition[addKey] : entry[rowsKey] == 0;
}

/**
 * @internal
 * The editing logic function for robot frame. Sets Custom size (`isCustomSizeFrame`), No top holes
 * (`isNoTopHolesFrame`), and No side holes (`isNoSideHolesFrame`), and when the frame changes
 * (or the feature is created), its hole diameter to the frame's, unless it's been set larger. Then linear stock's
 * (`stockEditLogic`): between holes, an end's offset turned on extends it by the frame's pattern of holes.
 */
export function robotFrameEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean,
    specifiedParameters is map, hiddenBodies is Query) returns map
{
    if (isCreating)
    {
        definition.program = Program.FRC;
        definition.finishedLengthFrames = true;
    }
    definition.customSize = isCustomSizeFrame(definition);
    definition.noTopHoles = isNoTopHolesFrame(definition);
    definition.noSideHoles = isNoSideHolesFrame(definition);
    definition = frameChangeEditLogic(oldDefinition, definition, specifiedParameters);
    return stockEditLogic(context, id, oldDefinition, definition, specifiedParameters, hiddenBodies, getFrame(definition), undefined, false);
}

/**
 * When the frame changes: a COTS frame's Hole start distance (where its holes
 * start as it's sold, unless it's been set), and Hole diameter (the frame's, unless it's been set bigger).
 */
export function frameChangeEditLogic(oldDefinition is map, definition is map, specifiedParameters is map) returns map
{
    var changed = false;
    for (var parameter in ["program", "source", "customFrame", "frcFrame", "ftcFrame"])
    {
        changed = changed || oldDefinition[parameter] != definition[parameter];
    }
    if (!changed)
    {
        return definition;
    }
    if (!isCustomFrame(definition) && !(specifiedParameters.holeStart ?? false))
    {
        definition.holeStart = frameTableEntry(definition).tieStart;
    }
    const holeDiameter = frameHoleDiameter(definition);
    if (!(specifiedParameters.holeDiameter ?? false) || tolerantLessThan(definition.holeDiameter, holeDiameter))
    {
        definition.holeDiameter = holeDiameter;
    }
    return definition;
}
