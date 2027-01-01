FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
export import(path : "wiring/wireParts.fs", version : "");

/**
 * A device as the wiring features see it: its mounting holes, its ports, and where it's placed. Coordinates are the
 * device's own: the origin is the center of its mounting face, z points out of the part into the device.
 */

/**
 * A device: where its mounting holes are, and its ports.
 *
 * @param value {{
 *      @field name {string} : What its ports and mate connectors are named with.
 *      @field holes {array} : Each mounting hole's center on the face, a 2D length vector.
 *      @field screw {string} : @optional The holes' screw, as std's hole tables name it (`"#10"`, `"M3"`).
 *      @field holeDiameter {ValueWithUnits} : @requiredif {`screw` isn't given.} The device's own holes' diameter.
 *      @field pilotDiameter {ValueWithUnits} : @optional A hole at the center, for a pilot or boss.
 *      @field passThroughs {array} : @optional Holes for connectors to pass through the part: `{ "position", "diameter" }`.
 *      @field ports {array} : Its `DevicePort`s.
 * }}
 */
export type DeviceSpec typecheck canBeDeviceSpec;

export predicate canBeDeviceSpec(value)
{
    value is map;
    value.name is string;
    value.holes is array;
    for (var hole in value.holes)
    {
        is2dPoint(hole);
    }
    value.screw == undefined || value.screw is string;
    value.holeDiameter == undefined || isLength(value.holeDiameter);
    value.pilotDiameter == undefined || isLength(value.pilotDiameter);
    if (value.passThroughs != undefined)
    {
        value.passThroughs is array;
        for (var passThrough in value.passThroughs)
        {
            is2dPoint(passThrough.position);
            isLength(passThrough.diameter);
        }
    }
    value.ports is array;
    for (var port in value.ports)
    {
        canBeDevicePort(port);
    }
}

/**
 * A device's connector.
 *
 * @param value {{
 *      @field name {string} : Like `"CAN"`, `"Power"`, or `"Channel 1"`.
 *      @field wireType {WireType}
 *      @field position {Vector} : Where the wire leaves the connector, a 3D length vector.
 *      @field direction {Vector} : Which way the wire leaves it, a unit vector.
 *      @field leadLength {ValueWithUnits} : How far the wire runs straight to its first tie-down.
 *      @field extraLength {ValueWithUnits} : Wire to add for the crimp or connector.
 *      @field deviceLead {ValueWithUnits} : How much of the wire is the device's own lead, which isn't cut.
 *      @field terminals {array} : @optional For a pair whose conductors end apart, like a PDP channel's + and -: where
 *          each conductor ends, the first (red, yellow) then the second (black, green), 3D length vectors. The pair
 *          runs together from `position` and splits to them.
 *      @field ties {array} : @optional Tie points built into the device, like a strain relief, that the wire always
 *          passes through, in order out from the port: each a `CoordSystem` at the wire's center, its x axis along the
 *          wire (either way) and its z axis the side a pair lies flat against.
 * }}
 */
export type DevicePort typecheck canBeDevicePort;

export predicate canBeDevicePort(value)
{
    value is map;
    value.name is string;
    value.wireType is WireType;
    is3dLengthVector(value.position);
    is3dDirection(value.direction);
    isLength(value.leadLength);
    isLength(value.extraLength);
    isLength(value.deviceLead);
    value.terminals == undefined || (value.terminals is array && size(value.terminals) == 2 && all(value.terminals, terminal => is3dLengthVector(terminal)));
    value.ties == undefined || (value.ties is array && all(value.ties, tie => tie is CoordSystem));
}

/**
 * `frame` moved by `transform`.
 */
export function transformFrame(transform is Transform, frame is CoordSystem) returns CoordSystem
{
    return coordSystem(transform * frame.origin, transform.linear * frame.xAxis, transform.linear * frame.zAxis);
}

export function port(name is string, wireType is WireType, position is Vector, direction is Vector, leadLength is ValueWithUnits, extraLength is ValueWithUnits) returns DevicePort
{
    return port(name, wireType, position, direction, leadLength, extraLength, 0 * meter);
}

/**
 * A port on a device's own lead: `deviceLead` of the wire comes with the device.
 */
export function port(name is string, wireType is WireType, position is Vector, direction is Vector, leadLength is ValueWithUnits, extraLength is ValueWithUnits,
    deviceLead is ValueWithUnits) returns DevicePort
{
    return {
            "name" : name,
            "wireType" : wireType,
            "position" : position,
            "direction" : normalize(direction),
            "leadLength" : leadLength,
            "extraLength" : extraLength,
            "deviceLead" : deviceLead
        } as DevicePort;
}

/**
 * A device's spec read back from an attribute, its ports tagged again.
 */
export function asDeviceSpec(value is map) returns DeviceSpec
{
    var spec = value;
    spec.ports = mapArray(value.ports, function(devicePort)
        {
            var retagged = devicePort;
            retagged.wireType = asWireType(devicePort.wireType);
            return retagged as DevicePort;
        });
    return spec as DeviceSpec;
}

/**
 * This module's wire type of the same name: a library Part Studio, built at a version, tags its wire types with that
 * version's own enum.
 */
export function asWireType(value) returns WireType
{
    for (var wireType, _ in WIRE_TYPES)
    {
        if (toString(wireType) == toString(value))
        {
            return wireType;
        }
    }
    throw regenError("Unknown wire type " ~ toString(value));
}

/**
 * A placed device read back from an attribute, tagged again.
 */
export function asWiringDevice(value is map) returns WiringDevice
{
    var device = value;
    device.spec = asDeviceSpec(value.spec);
    return device as WiringDevice;
}

/**
 * A port's end read back from an attribute, tagged again.
 */
export function asPortEnd(value is map) returns PortEnd
{
    var end = value;
    end.port = value.port as WiringPort;
    return end as PortEnd;
}

/**
 * A bulkhead: connectors in a row along x, `spacing` apart, each through a hole in the part. Each connector has a
 * front port, where its wire leaves along z, and a back port, `thickness` behind it on the part's far side, where its
 * wire leaves against z. A bulkhead with the same connectors in another document joins its wires to these.
 *
 * @param connectors {array} : Each connector's `{ "name", "wireType" }`.
 */
export function bulkheadSpec(connectors is array, spacing is ValueWithUnits, holeDiameter is ValueWithUnits, leadLength is ValueWithUnits,
    extraLength is ValueWithUnits, thickness is ValueWithUnits) returns DeviceSpec
{
    var passThroughs = [];
    var ports = [];
    for (var i, connector in connectors)
    {
        const x = (i - (size(connectors) - 1) / 2) * spacing;
        passThroughs = append(passThroughs, { "position" : vector(x, 0 * meter), "diameter" : holeDiameter });
        ports = append(ports, port(connector.name ~ " front", connector.wireType, vector(x, 0 * meter, 0 * meter), vector(0, 0, 1), leadLength, extraLength));
        ports = append(ports, port(connector.name ~ " back", connector.wireType, vector(x, 0 * meter, -thickness), vector(0, 0, -1), leadLength, extraLength));
    }
    return { "name" : "Bulkhead", "holes" : [], "passThroughs" : passThroughs, "ports" : ports } as DeviceSpec;
}

/** On a placed device's mate connector and its model's parts: a `WiringDevice`. */
export const DEVICE_ATTRIBUTE = "wiringDevice";

/**
 * A device as placed, for Robot wire to pick its ports from.
 *
 * @param value {{
 *      @field key {string} : Which feature placed it, unique in the Part Studio.
 *      @field name {string} : Its name, with the feature's label if it has one.
 *      @field spec {DeviceSpec}
 *      @field frame {CoordSystem} : Where it's placed.
 * }}
 */
export type WiringDevice typecheck canBeWiringDevice;

export predicate canBeWiringDevice(value)
{
    value is map;
    value.key is string;
    value.name is string;
    canBeDeviceSpec(value.spec);
    value.frame is CoordSystem;
}

/**
 * A port's mate connector, in the world: at the port, its z axis the way the wire leaves.
 */
export function portFrame(deviceFrame is CoordSystem, devicePort is DevicePort) returns CoordSystem
{
    const origin = toWorld(deviceFrame, devicePort.position);
    const zAxis = toWorld(deviceFrame).linear * devicePort.direction;
    // Any x perpendicular to the wire: the device's z, unless the wire leaves along it
    const reference = parallelVectors(zAxis, deviceFrame.zAxis) ? deviceFrame.xAxis : deviceFrame.zAxis;
    return coordSystem(origin, normalize(reference - zAxis * dot(reference, zAxis)), zAxis);
}

/**
 * What a port's mate connector records of it.
 */
export function wiringPort(device is WiringDevice, devicePort is DevicePort) returns WiringPort
{
    return {
            "deviceKey" : device.key,
            "device" : device.name,
            "port" : devicePort.name,
            "wireType" : devicePort.wireType,
            "leadLength" : devicePort.leadLength,
            "extraLength" : devicePort.extraLength,
            "deviceLead" : devicePort.deviceLead
        } as WiringPort;
}

/**
 * Where a wire can end: a frame, its z axis the way the wire leaves, and the port there, if it's a device's, with
 * where each of a pair's conductors ends, if apart, and the device's own ties (`DevicePort`'s `terminals` and `ties`, in
 * world coordinates).
 */
export type PortEnd typecheck canBePortEnd;

export predicate canBePortEnd(value)
{
    value is map;
    value.frame is CoordSystem;
    value.port == undefined || value.port is WiringPort;
    value.terminals == undefined || value.terminals is array;
    value.ties == undefined || value.ties is array;
}

/**
 * A device's port, placed: where its wire can end.
 */
export function portEnd(device is WiringDevice, devicePort is DevicePort) returns PortEnd
{
    var end = { "frame" : portFrame(device.frame, devicePort), "port" : wiringPort(device, devicePort) };
    if (devicePort.terminals != undefined)
    {
        end.terminals = mapArray(devicePort.terminals, terminal => toWorld(device.frame, terminal));
    }
    if (devicePort.ties != undefined)
    {
        end.ties = mapArray(devicePort.ties, tie => transformFrame(toWorld(device.frame), tie));
    }
    return end as PortEnd;
}

/**
 * A device's ports for `wireType`, but those in `used` (by `portKey`).
 */
export function freePorts(device is WiringDevice, wireType is WireType, used is array) returns array
{
    var ends = [];
    for (var devicePort in device.spec.ports)
    {
        const end = portEnd(device, devicePort as DevicePort);
        if (end.port.wireType == wireType && !isIn(portKey(end.port), used))
        {
            ends = append(ends, end);
        }
    }
    return ends;
}

/**
 * The closest pair of ends, one from each array, never the same port twice.
 */
export function closestEnds(fromEnds is array, toEnds is array)
{
    var best;
    for (var from in fromEnds)
    {
        for (var to in toEnds)
        {
            if (from.port != undefined && to.port != undefined && portKey(from.port) == portKey(to.port))
            {
                continue;
            }
            const distance = norm(to.frame.origin - from.frame.origin);
            if (best == undefined || distance < best.distance)
            {
                best = { "from" : from, "to" : to, "distance" : distance };
            }
        }
    }
    return best;
}
