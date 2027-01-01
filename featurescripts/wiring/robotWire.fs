FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
// Exports WireType, a parameter type
export import(path : "wiring/devices.fs", version : "");
import(path : "wiring/wireRoute.fs", version : "");

const LEAD_LENGTH_BOUNDS = { (meter) : [0, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const DIAMETER_BOUNDS = { (meter) : [1e-5, 0.002, 500], (inch) : 0.0625, (millimeter) : 2 } as LengthBoundSpec;
const BEND_RADIUS_BOUNDS = { (meter) : [1e-5, 0.01, 500], (inch) : 0.375, (millimeter) : 10 } as LengthBoundSpec;

// Fine enough that the fitted splines follow the bends and twist closely
const CONDUCTOR_PATH_STEP = 5 * millimeter;

// Every wire type but a cable sold whole (`hasGauge`)
predicate hasGaugeChoice(definition is map)
{
    definition.wireType != WireType.ETHERNET;
}

predicate isCustomSize(definition is map)
{
    definition.customSize;
}

/**
 * Routes a wire between two devices' ports (or any mate connectors), through wire mounts, bent no tighter than its
 * minimum bend radius, as one part. A device picked whole gives its closest free port of the wire's type.
 */
annotation { "Feature Type Name" : "Robot wire",
        "Feature Type Description" : "Route a wire between two devices' ports, through wire mounts." ~ CREDIT,
        "Editing Logic Function" : "robotWireEditLogic",
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotWire = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "From", "Filter" : (EntityType.BODY && (BodyType.SOLID || BodyType.POINT)) || BodyType.MATE_CONNECTOR, "MaxNumberOfPicks" : 1, "UIHint" : UIHint.INITIAL_FOCUS,
                    "Description" : "A device, a port's point, or a mate connector." }
        definition.from is Query;

        annotation { "Name" : "To", "Filter" : (EntityType.BODY && (BodyType.SOLID || BodyType.POINT)) || BodyType.MATE_CONNECTOR, "MaxNumberOfPicks" : 1,
                    "Description" : "A device, a port's point, or a mate connector." }
        definition.to is Query;

        annotation { "Name" : "Wire type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wireType is WireType;

        if (hasGaugeChoice(definition))
        {
            annotation { "Name" : "Gauge", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.gauge is WireGauge;
        }

        annotation { "Name" : "Mounts", "Item name" : "mount", "Item label template" : "#mount" }
        definition.mounts is array;
        for (var mount in definition.mounts)
        {
            annotation { "Name" : "Mount", "Filter" : (EntityType.BODY && BodyType.SOLID) || BodyType.MATE_CONNECTOR, "MaxNumberOfPicks" : 1,
                        "Description" : "A zip tie, or its mount's mate connector." }
            mount.mount is Query;
        }

        annotation { "Group Name" : "Other options", "Collapsed By Default" : true }
        {
            annotation { "Name" : "Lead length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                        "Description" : "How far the wire runs straight out of an end before it bends." }
            isLength(definition.leadLength, LEAD_LENGTH_BOUNDS);

            annotation { "Name" : "Override port leads", "Default" : false,
                        "Description" : "Use Lead length at device ports too, in place of each port's own." }
            definition.overridePortLeads is boolean;

            annotation { "Name" : "Custom size" }
            definition.customSize is boolean;

            if (isCustomSize(definition))
            {
                annotation { "Name" : "Conductor diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.conductorDiameter, DIAMETER_BOUNDS);

                annotation { "Name" : "Minimum bend radius", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.bendRadius, BEND_RADIUS_BOUNDS);
            }
        }
    }
    {
        var spec = wireSpec(definition.wireType, definition.gauge);
        if (isCustomSize(definition))
        {
            // The same materials, at the custom size
            spec.linearDensity *= (definition.conductorDiameter / spec.conductorDiameter) ^ 2;
            spec.conductorDiameter = definition.conductorDiameter;
            spec.bendRadius = definition.bendRadius;
        }
        const width = cableWidth(spec);

        const ends = closestEnds(endsOf(context, definition, "from"), endsOf(context, definition, "to"));
        if (ends == undefined)
        {
            throw regenError("From and To are the same port.", ["from", "to"]);
        }
        const from = wireEndOf(definition, ends.from);
        const to = wireEndOf(definition, ends.to);

        // 1. Where the wire lies at each mount: on the part, beside the wires already through it
        var routeMounts = [];
        var mountedWires = [];
        var flatKeys = [];
        var mounts = [];
        var stopNames = ["From"];
        const fromTies = ends.from.ties ?? [];
        for (var i, tie in fromTies)
        {
            routeMounts = append(routeMounts, routeMount(tie.origin, tie.xAxis, ZIP_TIE_WIDTH / 2));
            flatKeys = append(flatKeys, { "position" : tie.origin, "across" : cross(tie.zAxis, tie.xAxis) } as FlatKey);
            stopNames = append(stopNames, "From's tie " ~ (i + 1));
        }
        for (var i, item in definition.mounts)
        {
            const mount = mountOf(context, item.mount, "mounts[" ~ i ~ "].mount");
            mounts = append(mounts, mount);
            const frame = evMateConnector(context, { "mateConnector" : mount });
            const mounted = getAttribute(context, { "entity" : mount, "name" : MOUNTED_WIRES_ATTRIBUTE }) ?? [];
            const offset = nextMountOffset(mounted, width);
            const across = cross(frame.zAxis, frame.xAxis);
            const position = frame.origin + frame.zAxis * spec.conductorDiameter / 2 + across * offset;
            routeMounts = append(routeMounts, routeMount(position, frame.xAxis, ZIP_TIE_WIDTH / 2));
            flatKeys = append(flatKeys, { "position" : position, "across" : across } as FlatKey);
            mountedWires = append(mountedWires, append(mounted, { "wire" : toString(id), "offset" : offset, "width" : width, "height" : spec.conductorDiameter } as MountedWire));
            stopNames = append(stopNames, "mount " ~ (i + 1));
        }
        const toTies = reverse(ends.to.ties ?? []);
        for (var i, tie in toTies)
        {
            routeMounts = append(routeMounts, routeMount(tie.origin, tie.xAxis, ZIP_TIE_WIDTH / 2));
            flatKeys = append(flatKeys, { "position" : tie.origin, "across" : cross(tie.zAxis, tie.xAxis) } as FlatKey);
            stopNames = append(stopNames, "To's tie " ~ (size(toTies) - i));
        }
        stopNames = append(stopNames, "To");

        // 2. The route: straight out of each port and through each zip tie, bent at the bend radius between
        const route = wireRoute(wirePose(from.end.position, from.end.direction), from.end.leadLength, routeMounts,
            wirePose(to.end.position, -to.end.direction), to.end.leadLength, spec.bendRadius);
        const path = bentPath(routeCorners(route), spec.bendRadius);
        if (path.error != undefined)
        {
            showPath(context, id, path.points);
            throw regenError("Failed to bend the wire along the highlighted path.", ["mounts"]);
        }
        // 3. The conductors along it; a failure shows the path it was building on
        var splitLength = 0 * meter;
        var failedPiece = undefined;
        const conductors = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
        try
        {
            routePath(context, id + "path", route.pieces);

            // A pair's conductors each along its own path, lying flat at every mount
            const startDirection = normalize(path.points[1] - path.points[0]);
            // At the start the pair lies with its first conductor toward its terminal, if apart
            const startSide = ends.from.terminals == undefined ? ends.from.frame.xAxis : ends.from.terminals[0] - ends.from.terminals[1];
            const startAcross = normalize(startSide - startDirection * dot(startSide, startDirection));
            var conductorPaths = size(spec.colors) == 1 ? [path.points] :
                pairConductorPaths(path, startAcross, flatKeys, conductorSpacing(spec), CONDUCTOR_PATH_STEP);
            // Each conductor on to its own terminal
            if (size(spec.colors) == 2)
            {
                for (var end in [ends.from, ends.to])
                {
                    if (end.terminals == undefined)
                    {
                        continue;
                    }
                    const atStart = end == ends.from;
                    const terminals = end.terminals;
                    var longest = 0 * meter;
                    for (var i in [0, 1])
                    {
                        const points = atStart ? conductorPaths[i] : reverse(conductorPaths[i]);
                        longest = max(longest, norm(terminals[i] - points[0]));
                    }
                    const length = min(fanLength(spec.bendRadius, longest), path.length / 2);
                    for (var i in [0, 1])
                    {
                        const fanned = fanToTerminal(atStart ? conductorPaths[i] : reverse(conductorPaths[i]), terminals[i], length);
                        conductorPaths[i] = atStart ? fanned : reverse(fanned);
                    }
                    splitLength += longest;
                }
            }
            if (size(spec.colors) == 1)
            {
                // Swept a piece at a time, so a piece that fails is the one highlighted
                for (var k, piece in route.pieces)
                {
                    const pieceId = id + "path" + ("piece" ~ k);
                    if (isQueryEmpty(context, qCreatedBy(pieceId, EntityType.EDGE)))
                    {
                        continue;
                    }
                    try
                    {
                        sweepConductor(context, id + ("conductor" ~ k), piece.start, pieceDirections(piece)[0],
                            qCreatedBy(pieceId, EntityType.EDGE), spec.conductorDiameter, spec.colors[0]);
                    }
                    catch (error)
                    {
                        failedPiece = piece;
                        throw error;
                    }
                }
            }
            else
            {
                for (var i, conductorColor in spec.colors)
                {
                    const conductorId = id + ("conductor" ~ i);
                    opFitSpline(context, conductorId + "spline", { "points" : conductorPaths[i] });
                    sweepConductor(context, conductorId, conductorPaths[i][0], normalize(conductorPaths[i][1] - conductorPaths[i][0]),
                        qCreatedBy(conductorId + "spline", EntityType.EDGE), spec.conductorDiameter, conductorColor);
                }
            }
            // The wire's only solid: a union may keep any piece's identity
            if (size(evaluateQuery(context, conductors)) > 1)
            {
                opBoolean(context, id + "union", { "tools" : conductors, "operationType" : BooleanOperationType.UNION });
            }
        }
        catch (error)
        {
            showPath(context, id, failedPiece == undefined ? path.points : routePoints([failedPiece], 10 * degree));
            throw regenError("Failed to build the wire along the highlighted path: " ~ toString(error), ["from", "to"]);
        }

        // 4. Its name, lengths, mass, and the mounts it's through
        const length = path.length + splitLength + from.extraLength + to.extraLength;
        const record = {
                "name" : spec.name ~ ": " ~ from.name ~ " to " ~ to.name,
                "wireType" : definition.wireType,
                "gauge" : spec.gauge ?? "",
                "from" : from.name,
                "to" : to.name,
                "length" : length,
                "cutLength" : cutLength(length, from.deviceLead, to.deviceLead),
                "mass" : spec.linearDensity * length,
                "ports" : mapArray(filter([ends.from.port, ends.to.port], port => port != undefined), port => portKey(port))
            } as WireRecord;
        setProperty(context, { "entities" : conductors, "propertyType" : PropertyType.NAME, "value" : record.name });
        setProperty(context, { "entities" : conductors, "propertyType" : PropertyType.APPEARANCE, "value" : spec.colors[0] });
        setProperty(context, {
                    "entities" : conductors,
                    "propertyType" : PropertyType.DESCRIPTION,
                    "value" : "Length " ~ lengthText(record.length) ~ ", cut " ~ lengthText(record.cutLength)
                });
        setProperty(context, { "entities" : conductors, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : record.mass });
        setAttribute(context, { "entities" : conductors, "name" : WIRE_ATTRIBUTE, "attribute" : record });
        for (var i, mount in mounts)
        {
            setAttribute(context, { "entities" : mount, "name" : MOUNTED_WIRES_ATTRIBUTE, "attribute" : mountedWires[i] });
        }
        if (route.problems == [])
        {
            reportFeatureInfo(context, id, "Wire length " ~ lengthText(record.length) ~ ", cut length " ~ lengthText(record.cutLength) ~ ".");
        }
        else
        {
            // Built anyway, with each leg that doesn't fit shown; the display outlasts the lines
            var shown = [];
            for (var i, problem in route.problems)
            {
                const points = routePoints(route.legs[problem.leg].pieces, 10 * degree);
                if (size(points) > 1 && size(distinctPoints(points)) > 1)
                {
                    opPolyline(context, id + ("problem" ~ i), { "points" : distinctPoints(points) });
                    shown = append(shown, qCreatedBy(id + ("problem" ~ i), EntityType.BODY));
                }
            }
            shown = qUnion(shown);
            setErrorEntities(context, id, { "entities" : shown });
            opDeleteBodies(context, id + "deleteProblems", { "entities" : shown });
            const more = size(route.problems) - 1;
            reportFeatureWarning(context, id, problemText(route.problems[0], stopNames) ~
                    (more == 0 ? "" : " " ~ more ~ (more == 1 ? " more place is" : " more places are") ~ " highlighted."), ["mounts"]);
        }

        cleanup(context, id + "delete", qUnion([
                        qCreatedBy(id + "path", EntityType.BODY),
                        qCreatedBy(id + "conductor0" + "spline", EntityType.BODY),
                        qCreatedBy(id + "conductor1" + "spline", EntityType.BODY),
                        qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES)
                    ]));
    });

/**
 * What's wrong with a leg of the route, naming its ends as the dialog does.
 */
function problemText(problem is RouteProblem, stopNames is array) returns string
{
    const pair = stopNames[problem.leg] ~ " and " ~ stopNames[problem.leg + 1];
    const room = problem.neededRoom == undefined ? "" : " About " ~ lengthText(problem.neededRoom) ~ " apart would fit.";
    if (problem.reason == RouteProblemReason.OVERLAP)
    {
        return pair ~ " overlap." ~ room;
    }
    if (problem.reason == RouteProblemReason.LOOPS)
    {
        return "Wire loops round between " ~ pair ~ ": too close for the bend radius, or facing the wrong way." ~ room;
    }
    return "Wire can't bend between " ~ pair ~ " at the bend radius." ~ room;
}

/**
 * A length in inches and millimeters, as parts and info show it.
 */
export function lengthText(length is ValueWithUnits) returns string
{
    return toString(roundToPrecision(length / inch, 2)) ~ " in. (" ~ toString(round(length / millimeter)) ~ " mm)";
}

/**
 * Where the wire can end at `parameter`'s pick: the port of a port's mate connector, a device's free ports
 * of the wire's type, or any other mate connector.
 */
function endsOf(context is Context, definition is map, parameter is string) returns array
{
    const selection = definition[parameter];
    if (isQueryEmpty(context, selection))
    {
        throw regenError("Select a device or port to route from and to.", [parameter]);
    }
    const port = getAttribute(context, { "entity" : selection, "name" : PORT_ATTRIBUTE });
    if (port != undefined)
    {
        if (port.port.wireType != definition.wireType)
        {
            throw regenError("Wire type doesn't match the highlighted port.", [parameter, "wireType"], selection);
        }
        return [asPortEnd(port)];
    }

    const deviceAttribute = getAttribute(context, { "entity" : selection, "name" : DEVICE_ATTRIBUTE });
    const device = deviceAttribute == undefined ? undefined : asWiringDevice(deviceAttribute);
    if (device != undefined)
    {
        const ends = freePorts(device, definition.wireType, usedPorts(context));
        if (ends == [])
        {
            throw regenError("The highlighted " ~ device.name ~ " has no free port for this wire type.", [parameter, "wireType"], selection);
        }
        return ends;
    }

    if (isQueryEmpty(context, selection->qBodyType(BodyType.MATE_CONNECTOR)))
    {
        throw regenError("The highlighted part or point isn't a device or port.", [parameter], selection);
    }
    return [{ "frame" : evMateConnector(context, { "mateConnector" : selection }) } as PortEnd];
}

/**
 * A conductor swept along `pathEdges` from a circle at `start` facing `tangent`, its faces colored.
 */
function sweepConductor(context is Context, id is Id, start is Vector, tangent is Vector, pathEdges is Query, diameter is ValueWithUnits, conductorColor is Color)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(start, tangent) });
    skCircle(sketch, "conductor", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
    skSolve(sketch);
    opSweep(context, id + "sweep", { "profiles" : qSketchRegion(id + "sketch"), "path" : pathEdges });
    setProperty(context, {
                "entities" : qCreatedBy(id + "sweep", EntityType.FACE),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : conductorColor
            });
}

/**
 * The route's centerline as edges: a line for each straight, an arc for each bend.
 */
function routePath(context is Context, id is Id, pieces is array)
{
    for (var i, piece in pieces)
    {
        const pieceId = id + ("piece" ~ i);
        if (!isBend(piece))
        {
            if (!tolerantEquals(piece.start, piece.end))
            {
                opPolyline(context, pieceId, { "points" : [piece.start, piece.end] });
            }
            continue;
        }
        if (tolerantEqualsZero(piece.angle))
        {
            continue;
        }
        const outward = piece.start - piece.center;
        const radius = norm(outward);
        const sketch = newSketchOnPlane(context, pieceId, { "sketchPlane" : plane(piece.center, piece.axis, outward / radius) });
        const at = function(angle)
            {
                return vector(cos(angle), sin(angle)) * radius;
            };
        skArc(sketch, "bend", { "start" : at(0 * radian), "mid" : at(piece.angle / 2), "end" : at(piece.angle) });
        skSolve(sketch);
    }
}

/**
 * Shows the wire's path, unbent, highlighted as the feature's error.
 */
function showPath(context is Context, id is Id, points is array)
{
    const distinct = distinctPoints(points);
    if (size(distinct) > 1)
    {
        opPolyline(context, id + "errorPath", { "points" : distinct });
    }
    setErrorEntities(context, id, { "entities" : qUnion([qCreatedBy(id + "errorPath", EntityType.EDGE), qCreatedBy(id, EntityType.VERTEX)]) });
}

/**
 * `points` without any that repeat the one before.
 */
function distinctPoints(points is array) returns array
{
    var distinct = [points[0]];
    for (var point in points)
    {
        if (!tolerantEquals(point, distinct[size(distinct) - 1]))
        {
            distinct = append(distinct, point);
        }
    }
    return distinct;
}

/**
 * A mount's mate connector, from it or its zip tie.
 */
function mountOf(context is Context, selection is Query, parameter is string) returns Query
{
    if (isQueryEmpty(context, selection))
    {
        throw regenError("Select a mount.", [parameter]);
    }
    const zipTie = getAttribute(context, { "entity" : selection, "name" : ZIP_TIE_ATTRIBUTE });
    if (zipTie != undefined)
    {
        for (var mount in evaluateQuery(context, qHasAttribute(MOUNT_ATTRIBUTE)->qBodyType(BodyType.MATE_CONNECTOR)))
        {
            if (getAttribute(context, { "entity" : mount, "name" : MOUNT_ATTRIBUTE }).key == zipTie.mount)
            {
                return mount;
            }
        }
    }
    if (isQueryEmpty(context, selection->qHasAttribute(MOUNT_ATTRIBUTE)))
    {
        throw regenError("Selected part is not a zip tie or wire mount.", [parameter], selection);
    }
    return selection;
}

/**
 * Every device port an earlier wire ends at, by `portKey`.
 */
function usedPorts(context is Context) returns array
{
    var used = [];
    for (var wire in evaluateQuery(context, qHasAttribute(WIRE_ATTRIBUTE)))
    {
        used = concatenateArrays([used, getAttribute(context, { "entity" : wire, "name" : WIRE_ATTRIBUTE }).ports]);
    }
    return used;
}

/**
 * One end of the wire, with its port's lead, extra length and device lead if it's a device's port.
 */
function wireEndOf(definition is map, end is PortEnd) returns map
{
    const port = end.port;
    return {
            "end" : { "position" : end.frame.origin, "direction" : end.frame.zAxis, "leadLength" : (port == undefined || definition.overridePortLeads) ? definition.leadLength : port.leadLength } as WireEnd,
            "extraLength" : port == undefined ? 0 * meter : port.extraLength,
            "deviceLead" : port == undefined ? 0 * meter : port.deviceLead,
            "name" : port == undefined ? "mate connector" : port.device ~ " " ~ port.port
        };
}

/**
 * Sets Wire type from the port picked as From or To.
 */
export function robotWireEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, isCreating is boolean) returns map
{
    for (var parameter in ["from", "to"])
    {
        if (oldDefinition == {} || oldDefinition[parameter] != definition[parameter])
        {
            // Editing logic mustn't throw while the dialog is filled in
            const port = try silent(getAttribute(context, { "entity" : definition[parameter], "name" : PORT_ATTRIBUTE }));
            if (port != undefined)
            {
                definition.wireType = port.port.wireType;
            }
        }
    }
    return definition;
}
