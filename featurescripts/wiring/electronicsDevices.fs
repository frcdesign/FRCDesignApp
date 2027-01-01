FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
export import(path : "wiring/devices.fs", version : "");
// Exports ElectronicDevice, a parameter type
export import(path : "electronics/electronicTables.gen.fs", version : "");

/**
 * The library's electronics as wiring devices: their holes and terminals are the library's own (`electronicTables.ts`).
 */

const NUMBER_10 = "#10";

/**
 * The mounting holes of devices whose table has none, from the functions that build them.
 */
const BUILT_IN_HOLES = {
        ElectronicDevice.SYSTEM_CORE : rectangle(128 * millimeter, 64 * millimeter),
        ElectronicDevice.POWER_DISTRIBUTION_HUB : rectangle(101.6 * millimeter, 215.9 * millimeter)
    };

// Two terminals farther apart than this each take a wire of their own
const PAIR_REACH = 20 * millimeter;
// How far a pair runs split to reach two terminals
const SPLIT_LENGTH = 0.5 * inch;

/**
 * Four holes on the corners of a rectangle centered on the face.
 */
function rectangle(width is ValueWithUnits, height is ValueWithUnits) returns array
{
    return [vector(-width, -height) / 2, vector(width, -height) / 2, vector(width, height) / 2, vector(-width, height) / 2];
}

/**
 * A library device's holes and ports.
 */
export function deviceSpec(device is ElectronicDevice) returns DeviceSpec
{
    const entry = ELECTRONIC_DEVICES[device];
    var spec = { "name" : entry.name, "holes" : BUILT_IN_HOLES[device] ?? [], "screw" : NUMBER_10, "ports" : terminalPorts(entry.terminals) };
    if (entry.holes != undefined)
    {
        spec.holes = mapArray(entry.holes.at, center => vector(center) * millimeter);
        spec.screw = entry.holes.spec.size;
        spec.holeDiameter = entry.holes.spec.holeDiameter;
    }
    return spec as DeviceSpec;
}

/**
 * The ports a device's terminals make: one for each terminal whose id says what plugs into it, and one for each pair
 * of terminals named for its two conductors.
 */
export function terminalPorts(terminals is array) returns array
{
    var byId = {};
    for (var terminal in terminals)
    {
        byId[terminal.id] = terminal;
    }

    var ports = [];
    var names = {};
    // Pairs first, as a device can list one connector both ways
    for (var terminal in terminals)
    {
        const pair = pairNamed(terminal.id);
        const second = pair == undefined ? undefined : byId[pair.second];
        if (second == undefined || !parallelVectors(terminal.out, second.out) || dot(terminal.out, second.out) < 0 ||
            norm(terminal.at - second.at) > PAIR_REACH)
        {
            continue;
        }
        const out = normalize(terminal.out);
        var result = devicePort(pair.name, pair.wireType, (terminal.at + second.at) / 2 + out * SPLIT_LENGTH, out);
        result.terminals = [terminal.at, second.at];
        ports = append(ports, result);
        names[pair.name] = true;
    }
    for (var terminal in terminals)
    {
        for (var single in singlesNamed(terminal.id))
        {
            if (names[single.name] == undefined)
            {
                ports = append(ports, devicePort(single.name, single.wireType, terminal.at, terminal.out));
                names[single.name] = true;
            }
        }
    }
    return ports;
}

/**
 * What a pair's first terminal's id (`"channel0Positive"`, `"canHigh"`) says of it: its port's name and wire type, and
 * its second terminal's id. `undefined` for any other id.
 */
function pairNamed(id is string)
{
    if (id == "canHigh")
    {
        return { "name" : "CAN", "wireType" : WireType.CAN, "second" : "canLow" };
    }
    if (id == "positive")
    {
        return { "name" : "Power", "wireType" : WireType.POWER, "second" : "negative" };
    }
    const named = match(id, "(battery|power|channel)([0-9]*)Positive");
    if (!named.hasMatch)
    {
        return undefined;
    }
    const kind = named.captures[1];
    const index = named.captures[2];
    return {
            "name" : portName(kind, index),
            "wireType" : kind == "battery" ? WireType.BATTERY : WireType.POWER,
            "second" : kind ~ index ~ "Negative"
        };
}

/**
 * The ports one terminal's id names: none for what a wire here doesn't plug into (USB, motor phases, a pair's half),
 * and two for a sensor's wires, which carry its power and CAN together.
 */
function singlesNamed(id is string) returns array
{
    if (id == "wires")
    {
        return [{ "name" : "Power", "wireType" : WireType.POWER }, { "name" : "CAN", "wireType" : WireType.CAN }];
    }
    const named = match(id, "(power|channel|input|output|can|ethernet)([0-9]*)");
    if (!named.hasMatch)
    {
        return [];
    }
    const kind = named.captures[1];
    const wireType = { "can" : WireType.CAN, "ethernet" : WireType.ETHERNET }[kind] ?? WireType.POWER;
    return [{ "name" : portName(kind, named.captures[2]), "wireType" : wireType }];
}

function portName(kind is string, index is string) returns string
{
    const name = {
                "battery" : "Battery",
                "power" : "Power",
                "channel" : "Channel",
                "input" : "Input",
                "output" : "Output",
                "can" : "CAN",
                "ethernet" : "Ethernet"
            }[kind];
    return index == "" ? name : name ~ " " ~ index;
}

function devicePort(name is string, wireType is WireType, position is Vector, direction is Vector) returns DevicePort
{
    const isBattery = wireType == WireType.BATTERY;
    return port(name, wireType, position, direction, isBattery ? 1 * inch : 0.5 * inch,
        wireType == WireType.ETHERNET ? 0 * inch : (isBattery ? 1 * inch : 0.5 * inch));
}
