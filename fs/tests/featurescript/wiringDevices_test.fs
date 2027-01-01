FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/fit.fs", version : "");
import(path : "wiring/electronicsDevices.fs", version : "");
import(path : "testing.fs", version : "");

function portNamed(device is ElectronicDevice, name is string)
{
    const named = filter(deviceSpec(device).ports, port => port.name == name);
    expectEqual(size(named), 1);
    return named[0];
}

export function testEveryDeviceIsDefined()
{
    for (var device in values(ElectronicDevice))
    {
        const spec = deviceSpec(device);
        if (spec.holes != [] && spec.screw != undefined)
        {
            fastenerHoleDiameter({ "fit" : Fit.FREE }, spec.screw);
        }
        // A wire finds its port by name
        var names = {};
        for (var port in spec.ports)
        {
            expectEqual(names[port.name], undefined);
            names[port.name] = true;
        }
    }
}

export function testPowerDistributionPorts()
{
    const hub = deviceSpec(ElectronicDevice.POWER_DISTRIBUTION_HUB);
    const panel = deviceSpec(ElectronicDevice.POWER_DISTRIBUTION_PANEL_2);
    for (var channel = 0; channel < 24; channel += 1)
    {
        portNamed(ElectronicDevice.POWER_DISTRIBUTION_HUB, "Channel " ~ channel);
        expectEqual(size(portNamed(ElectronicDevice.POWER_DISTRIBUTION_PANEL_2, "Channel " ~ channel).terminals), 2);
    }
    expectEqual(size(hub.holes), 4);
    expectEqual(size(panel.holes), 4);
    expectEqual(portNamed(ElectronicDevice.POWER_DISTRIBUTION_HUB, "Battery").wireType, WireType.BATTERY);
}

export function testSystemCorePortsAreListedOnce()
{
    const names = mapArray(deviceSpec(ElectronicDevice.SYSTEM_CORE).ports, port => port.name);
    expectEqual(names, ["Power", "CAN 0", "CAN 1", "CAN 2", "CAN 3", "CAN 4", "Ethernet"]);
}

export function testSensorWiresCarryPowerAndCan()
{
    expectEqual(portNamed(ElectronicDevice.PIGEON, "CAN").wireType, WireType.CAN);
    expectEqual(portNamed(ElectronicDevice.PIGEON, "Power").wireType, WireType.POWER);
}
