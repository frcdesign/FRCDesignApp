FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "wiring/wireRoute.fs", version : "");
export import(path : "wiring/wiring.fs", version : "");

/**
 * What the wiring features share: the attributes that link devices, mounts and wires, zip ties, and the shape of a
 * wire's conductors along its route.
 */

/**
 * A mate connector's definition, owned by `owner` when there's a part to own it.
 */
export function connectorDefinition(frame is CoordSystem, owner) returns map
{
    return owner == undefined ? { "coordSystem" : frame } : { "coordSystem" : frame, "owner" : owner };
}

/** On a device's port point: a `PortEnd` (`electronicsDevices.fs`). */
export const PORT_ATTRIBUTE = "wiringPort";
/** On a wire mount's mate connector: a `WiringMount`. */
export const MOUNT_ATTRIBUTE = "wiringMount";
/** On a wire mount's mate connector: an array of `MountedWire`s, one per wire through it, added to by each wire. */
export const MOUNTED_WIRES_ATTRIBUTE = "wiringMountedWires";
/** On the part a wire mount is on: `true`, so the mount holes feature can find it by history. */
export const MOUNT_PART_ATTRIBUTE = "wiringMountPart";
/** On a wire's part: a `WireRecord`. */
export const WIRE_ATTRIBUTE = "wiringWire";

/**
 * A device's connector, as Robot electronics records it on the port's mate connector.
 *
 * @param value {{
 *      @field deviceKey {string} : Which feature placed the device, unique in the Part Studio.
 *      @field device {string} : The device's name, with the feature's label if it has one.
 *      @field port {string} : The port's name, like `"CAN"` or `"Power"`.
 *      @field wireType {WireType} : The wire that plugs into it.
 *      @field leadLength {ValueWithUnits} : How far the wire runs straight out of the connector to its first tie-down.
 *      @field extraLength {ValueWithUnits} : Wire to add to the routed length for the crimp or connector.
 *      @field deviceLead {ValueWithUnits} : How much of the wire is the device's own lead, which isn't cut.
 * }}
 */
export type WiringPort typecheck canBeWiringPort;

export predicate canBeWiringPort(value)
{
    value is map;
    value.deviceKey is string;
    value.device is string;
    value.port is string;
    value.wireType is WireType;
    isLength(value.leadLength);
    isLength(value.extraLength);
    isLength(value.deviceLead);
}

/**
 * A port's key among every port in the Part Studio.
 */
export function portKey(port is WiringPort) returns string
{
    return port.deviceKey ~ "/" ~ port.port;
}

/**
 * A wire's length to cut: its whole length less the devices' own leads at each end, or 0 where the leads reach.
 */
export function cutLength(length is ValueWithUnits, fromLead is ValueWithUnits, toLead is ValueWithUnits) returns ValueWithUnits
{
    return max(0 * meter, length - fromLead - toLead);
}

/**
 * A wire, as Robot wire records it on its part, for the wire table.
 *
 * @param value {{
 *      @field name {string} : The part's name.
 *      @field wireType {WireType}
 *      @field gauge {string} : Its gauge's name, or `""` for a cable sold whole.
 *      @field from {string} : Its start's device and port.
 *      @field to {string} : Its end's.
 *      @field length {ValueWithUnits} : Along its path, plus both ports' extra lengths.
 *      @field cutLength {ValueWithUnits} : What's cut: its length less the devices' own leads.
 *      @field mass {ValueWithUnits}
 *      @field ports {array} : The `portKey` of each device port it ends at, so later wires leave them for others.
 * }}
 */
export type WireRecord typecheck canBeWireRecord;

export predicate canBeWireRecord(value)
{
    value is map;
    value.name is string;
    value.wireType is WireType;
    value.gauge is string;
    value.from is string;
    value.to is string;
    isLength(value.length);
    isLength(value.cutLength);
    value.mass is ValueWithUnits;
    value.ports is array;
}

/**
 * A wire mount, as Robot wire mount records it on its mate connector, whose z axis points out of the part and whose
 * x axis runs along the wire.
 *
 * @param value {{
 *      @field kind {string} : `"zipTie"`, the only kind so far.
 *      @field key {string} : Which mount it is, unique in the Part Studio; its zip tie's `ZipTie` has the same.
 * }}
 */
export type WiringMount typecheck canBeWiringMount;

export predicate canBeWiringMount(value)
{
    value is map;
    value.kind is string;
    value.key is string;
}

/**
 * A wire through a mount: where it lies across the mount (along the mount's y axis), and how wide and high it is.
 */
export type MountedWire typecheck canBeMountedWire;

export predicate canBeMountedWire(value)
{
    value is map;
    value.wire is string;
    isLength(value.offset);
    isLength(value.width);
    isLength(value.height);
}

/**
 * Where the next wire through a mount goes: beside the ones already there, along the mount's y axis.
 */
export function nextMountOffset(mounted is array, width is ValueWithUnits) returns ValueWithUnits
{
    if (mounted == [])
    {
        return 0 * meter;
    }
    var far = -inf * meter;
    for (var wire in mounted)
    {
        far = max(far, wire.offset + wire.width / 2);
    }
    return far + width / 2;
}

/**
 * The span the wires through a mount cover across it, along its y axis: `{ "low", "high" }`, or `undefined` for none.
 */
export function mountedSpan(mounted is array)
{
    if (mounted == [])
    {
        return undefined;
    }
    var low = inf * meter;
    var high = -inf * meter;
    for (var wire in mounted)
    {
        low = min(low, wire.offset - wire.width / 2);
        high = max(high, wire.offset + wire.width / 2);
    }
    return { "low" : low, "high" : high };
}

/**
 * Where a zip tie's two holes go across a mount, along its y axis: either side of the span the wires cover, each
 * hole's edge at the span's edge. A mount with no wires is spanned as if it held `emptyWidth`, centered.
 */
export function zipTieHoleOffsets(mounted is array, holeDiameter is ValueWithUnits, emptyWidth is ValueWithUnits) returns array
{
    const span = mountedSpan(mounted) ?? { "low" : -emptyWidth / 2, "high" : emptyWidth / 2 };
    return [span.low - holeDiameter / 2, span.high + holeDiameter / 2];
}

/** On a zip tie: a `ZipTie`. */
export const ZIP_TIE_ATTRIBUTE = "wiringZipTie";

/**
 * A zip tie, drawn at a mount, which picks the mount in Robot wire.
 *
 * @param value {{
 *      @field mount {string} : Its mount's `WiringMount` key.
 * }}
 */
export type ZipTie typecheck canBeZipTie;

export predicate canBeZipTie(value)
{
    value is map;
    value.mount is string;
}

/** A small zip tie's band: 2.5 mm wide (along the wire) and 1 mm thick. */
export const ZIP_TIE_WIDTH = 2.5 * millimeter;
export const ZIP_TIE_THICKNESS = 1 * millimeter;

/**
 * Where a zip tie's band runs, at its center, in the mount's y-z plane: through each hole (`zipTieHoleOffsets`), over
 * the highest wire, and under the wall, `depth` below the mount.
 */
export function zipTieLoop(mounted is array, holeDiameter is ValueWithUnits, emptyWidth is ValueWithUnits, depth is ValueWithUnits) returns map
{
    const holes = zipTieHoleOffsets(mounted, holeDiameter, emptyWidth);
    var top = 0 * meter;
    for (var wire in mounted)
    {
        top = max(top, wire.height);
    }
    return { "low" : holes[0], "high" : holes[1], "top" : top + ZIP_TIE_THICKNESS / 2, "bottom" : -depth - ZIP_TIE_THICKNESS / 2 };
}

/**
 * Builds a zip tie at a mount, around `loop` (`zipTieLoop`), named and tagged with its mount's key.
 */
export function buildZipTie(context is Context, id is Id, mount is CoordSystem, loop is map, key is string)
{
    const yAxis = cross(mount.zAxis, mount.xAxis);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(mount.origin, mount.xAxis, yAxis) });
    const half = ZIP_TIE_THICKNESS / 2;
    skRectangle(sketch, "outer", { "firstCorner" : vector(loop.low - half, loop.bottom - half), "secondCorner" : vector(loop.high + half, loop.top + half) });
    skRectangle(sketch, "inner", { "firstCorner" : vector(loop.low + half, loop.bottom + half), "secondCorner" : vector(loop.high - half, loop.top - half) });
    skSolve(sketch);
    opExtrude(context, id + "band", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : mount.xAxis,
                "endBound" : BoundingType.BLIND,
                "endDepth" : ZIP_TIE_WIDTH / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : ZIP_TIE_WIDTH / 2
            });
    const band = qCreatedBy(id + "band", EntityType.BODY);
    setProperty(context, { "entities" : band, "propertyType" : PropertyType.NAME, "value" : "Zip tie" });
    setProperty(context, { "entities" : band, "propertyType" : PropertyType.APPEARANCE, "value" : WIRE_BLACK });
    setAttribute(context, { "entities" : band, "name" : ZIP_TIE_ATTRIBUTE, "attribute" : { "mount" : key } as ZipTie });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
}

/**
 * How deep the wall under a mount is: to where a ray down from it leaves the part, so a tube's far wall isn't cut;
 * `undefined` with nothing under it.
 */
export function wallDepth(context is Context, part is Query, frame is CoordSystem)
{
    const start = 1 * millimeter;
    const hits = filter(evRaycast(context, {
                        "entities" : part,
                        "ray" : line(frame.origin + frame.zAxis * start, -frame.zAxis),
                        "closest" : false
                    }), hit => hit.entityType == EntityType.FACE);
    if (size(hits) < 2)
    {
        return undefined;
    }
    return hits[1].distance - start;
}

/**
 * One end of a wire: a port's position and the direction its wire leaves in, and how far the wire runs straight
 * before it may bend.
 */
export type WireEnd typecheck canBeWireEnd;

export predicate canBeWireEnd(value)
{
    value is map;
    is3dLengthVector(value.position);
    is3dDirection(value.direction);
    isLength(value.leadLength);
}

/**
 * A wire's path: the corners of a polyline whose interior corners are each bent to `bendRadius`.
 *
 * @param value {{
 *      @field points {array} : The polyline's corners, from the start's port to the end's.
 *      @field bendRadius {ValueWithUnits}
 *      @field length {ValueWithUnits} : The path's length, along its bends.
 *      @field error {map} : @optional Where it doesn't fit: `{ "point" }`, the index of the corner which can't bend
 *              (it turns back on itself), or `{ "segment" }`, the index of the segment too short for its bends.
 * }}
 */
export type WirePath typecheck canBeWirePath;

export predicate canBeWirePath(value)
{
    value is map;
    value.points is array;
    isLength(value.bendRadius);
    isLength(value.length);
}

/**
 * The angle a polyline turns through at `points[i]`, an interior corner.
 */
export function turnAngle(points is array, i is number) returns ValueWithUnits
{
    return angleBetween(points[i] - points[i - 1], points[i + 1] - points[i]);
}

/**
 * A polyline's length with every interior corner bent to `radius`, or where the bends don't fit.
 */
export function bentPath(points is array, radius is ValueWithUnits) returns WirePath
{
    var reaches = makeArray(size(points), 0 * meter);
    var length = 0 * meter;
    for (var i = 1; i < size(points) - 1; i += 1)
    {
        const turn = turnAngle(points, i);
        if (tolerantEquals(turn, PI * radian))
        {
            return { "points" : points, "bendRadius" : radius, "length" : 0 * meter, "error" : { "point" : i } } as WirePath;
        }
        reaches[i] = radius * tan(turn / 2);
        length += radius * turn / radian - 2 * reaches[i];
    }
    for (var i = 0; i < size(points) - 1; i += 1)
    {
        const segment = norm(points[i + 1] - points[i]);
        if (tolerantLessThan(segment, reaches[i] + reaches[i + 1]))
        {
            return { "points" : points, "bendRadius" : radius, "length" : 0 * meter, "error" : { "segment" : i } } as WirePath;
        }
        length += segment;
    }
    return { "points" : points, "bendRadius" : radius, "length" : length } as WirePath;
}

/**
 * Where a pair's conductors must lie flat: at `position` on the wire's centerline, side by side along `across`.
 */
export type FlatKey typecheck canBeFlatKey;

export predicate canBeFlatKey(value)
{
    value is map;
    is3dLengthVector(value.position);
    is3dDirection(value.across);
}

/**
 * Points along a bent path's centerline, at most `step` apart (and every 10° around a bend), each with its tangent,
 * its distance along the path, and `lateral` carried along without twisting (rotated with each bend). Each key's
 * position on a straight segment is a point of its own: `keyIndices` holds each key's point, in order.
 */
export function centerlineSamples(path is WirePath, lateral is Vector, keys is array, step is ValueWithUnits) returns map
{
    const points = path.points;
    var samples = [];
    var keyIndices = [];
    var current = points[0];
    var along = 0 * meter;
    for (var i = 1; i < size(points); i += 1)
    {
        const isLast = i == size(points) - 1;
        const incoming = normalize(points[i] - points[i - 1]);
        var lineEnd = points[i];
        var outgoing;
        var turn = 0 * radian;
        if (!isLast)
        {
            outgoing = normalize(points[i + 1] - points[i]);
            turn = turnAngle(points, i);
            lineEnd = points[i] - incoming * path.bendRadius * tan(turn / 2);
        }

        // The straight segment, with any key on it
        const lineLength = norm(lineEnd - current);
        const count = max(1, ceil(lineLength / step));
        // A bend split in parts leaves no straight between them: the bend's first sample is this point
        var parameters = tolerantEqualsZero(lineLength) ? [] : mapArray(range(0, count - 1), k => k / count);
        while (size(keyIndices) < size(keys))
        {
            const key = keys[size(keyIndices)];
            const t = tolerantEqualsZero(lineLength) ? 0 : dot(key.position - current, incoming) / lineLength;
            if (t < 0 || t > 1 || !tolerantEquals(current + incoming * lineLength * t, key.position))
            {
                break;
            }
            if (tolerantEqualsZero(lineLength))
            {
                keyIndices = append(keyIndices, size(samples));
                continue;
            }
            parameters = append(filter(parameters, p => !tolerantEquals(p * lineLength, t * lineLength)), t);
            parameters = sort(parameters, function(a, b)
                {
                    return a - b;
                });
            keyIndices = append(keyIndices, size(samples) + indexOf(parameters, t));
        }
        for (var t in parameters)
        {
            samples = append(samples, { "position" : current + incoming * lineLength * t, "tangent" : incoming, "lateral" : lateral, "along" : along + lineLength * t });
        }
        along += lineLength;
        current = lineEnd;
        if (isLast)
        {
            samples = append(samples, { "position" : current, "tangent" : incoming, "lateral" : lateral, "along" : along });
            break;
        }

        // The bend, around its center
        if (tolerantEqualsZero(turn))
        {
            continue;
        }
        const axis = normalize(cross(incoming, outgoing));
        const center = points[i] + normalize(outgoing - incoming) * path.bendRadius / cos(turn / 2);
        const arcCount = max(1, ceil(turn / (10 * degree)));
        for (var k = 0; k < arcCount; k += 1)
        {
            const rotation = rotationMatrix3d(axis, turn * k / arcCount);
            samples = append(samples, {
                        "position" : center + rotation * (current - center),
                        "tangent" : rotation * incoming,
                        "lateral" : rotation * lateral,
                        "along" : along + path.bendRadius * turn * k / arcCount / radian
                    });
        }
        const rotation = rotationMatrix3d(axis, turn);
        current = center + rotation * (current - center);
        lateral = rotation * lateral;
        along += path.bendRadius * turn / radian;
    }
    return { "samples" : samples, "keyIndices" : keyIndices };
}

/**
 * The angle from `from` to `to` about `axis`, counterclockwise looking against it.
 */
export function signedAngle(from is Vector, to is Vector, axis is Vector) returns ValueWithUnits
{
    return atan2(dot(cross(from, to), axis), dot(from, to));
}

/**
 * How far along the wire a conductor takes to move `offset` sideways onto its terminal, curving no tighter than
 * `bendRadius`.
 */
export function fanLength(bendRadius is ValueWithUnits, offset is ValueWithUnits) returns ValueWithUnits
{
    return PI * sqrt(bendRadius * offset / 2);
}

/**
 * A conductor's path moved onto `terminal` at its start, easing back onto the path over `length`.
 */
export function fanToTerminal(points is array, terminal is Vector, length is ValueWithUnits) returns array
{
    const shift = terminal - points[0];
    var fanned = [];
    var along = 0 * meter;
    for (var i, point in points)
    {
        if (i > 0)
        {
            along += norm(point - points[i - 1]);
        }
        const weight = along >= length ? 0 : (1 + cos(PI * radian * along / length)) / 2;
        fanned = append(fanned, point + shift * weight);
    }
    return fanned;
}

/**
 * The paths of a pair's two conductors, `spacing` apart either side of the centerline: side by side along `lateral`
 * at the start, and along each key's `across` at its key, twisting evenly in between, the least way round (either
 * side may come first). After the last key, they keep its twist.
 *
 * @returns {array} : Two arrays of points, the first conductor's on the side `lateral` points to.
 */
export function pairConductorPaths(path is WirePath, lateral is Vector, keys is array, spacing is ValueWithUnits, step is ValueWithUnits) returns array
{
    const centerline = centerlineSamples(path, lateral, keys, step);
    const samples = centerline.samples;
    if (size(centerline.keyIndices) != size(keys))
    {
        throw regenError("A mount isn't on the wire's path.");
    }

    // The twist at each key: none at the start, then the least from the twist before it
    var twistIndices = [0];
    var twists = [0 * radian];
    for (var k, key in keys)
    {
        const sample = samples[centerline.keyIndices[k]];
        const previous = twists[size(twists) - 1];
        var twist = signedAngle(sample.lateral, key.across, sample.tangent);
        // Either side first is flat, so any half turn
        twist += round((previous - twist) / (PI * radian)) * PI * radian;
        twistIndices = append(twistIndices, centerline.keyIndices[k]);
        twists = append(twists, twist);
    }

    var first = [];
    var second = [];
    var segment = 0;
    for (var i, sample in samples)
    {
        while (segment < size(twistIndices) - 1 && i > twistIndices[segment + 1])
        {
            segment += 1;
        }
        var twist = twists[segment];
        if (segment < size(twistIndices) - 1)
        {
            const start = samples[twistIndices[segment]].along;
            const span = samples[twistIndices[segment + 1]].along - start;
            const fraction = tolerantEqualsZero(span) ? 1 : (sample.along - start) / span;
            twist = twists[segment] + (twists[segment + 1] - twists[segment]) * fraction;
        }
        const side = rotationMatrix3d(sample.tangent, twist) * sample.lateral * spacing / 2;
        first = append(first, sample.position + side);
        second = append(second, sample.position - side);
    }
    return [first, second];
}

/**
 * The direction a piece is going at its start and at its end.
 */
export function pieceDirections(piece is RoutePiece) returns array
{
    if (!isBend(piece))
    {
        const along = normalize(piece.end - piece.start);
        return [along, along];
    }
    const outward = normalize(piece.start - piece.center);
    const startDirection = cross(piece.axis, outward);
    return [startDirection, rotationMatrix3d(piece.axis, piece.angle) * startDirection];
}

/**
 * A route as the corners of a polyline whose corners are each bent to the route's radius (a `WirePath`'s points): each
 * bend's two tangents meet at its corner. A bend of more than a third of a turn is split into equal parts, as a corner
 * can't bend half a turn or more.
 */
export function routeCorners(route is WireRoute) returns array
{
    var corners = [route.pieces[0].start];
    for (var piece in route.pieces)
    {
        if (!isBend(piece) || tolerantEqualsZero(piece.angle))
        {
            continue;
        }
        const radius = norm(piece.start - piece.center);
        const parts = ceil(piece.angle / (120 * degree));
        const part = piece.angle / parts;
        for (var k = 0; k < parts; k += 1)
        {
            const turned = rotationMatrix3d(piece.axis, part * k);
            const start = piece.center + turned * (piece.start - piece.center);
            const direction = turned * pieceDirections(piece)[0];
            corners = append(corners, start + direction * radius * tan(part / 2));
        }
    }
    const last = route.pieces[size(route.pieces) - 1].end;
    return tolerantEquals(corners[size(corners) - 1], last) ? corners : append(corners, last);
}
