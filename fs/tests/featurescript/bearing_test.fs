FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/bearing/robotBearing.fs", version : "");
import(path : "released/bearing/robotBearingRetention.fs", version : "");
import(path : "bearings/bearingTables.gen.fs", version : "");
import(path : "bearingHats/bearingHats.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
import(path : "testing.fs", version : "");

// Every option's values, through every level
function leaves(level is map) returns array
{
    var found = [];
    for (var _, entry in level.entries)
    {
        found = append(found, entry.entries == undefined ? [entry] : leaves(entry));
    }
    return concatenateArrays(found);
}

export function testEveryBearingIsOneTheBearingSetMakes()
{
    for (var entry in leaves(robotBearingTable))
    {
        const made = BEARINGS[entry.vendor][entry.bearingType][entry.bore][entry.size][entry.dimensions][entry.seal];
        expectTrue(made != undefined, entry.product.name ~ " isn't one the bearings set makes");
        expectTrue(canBeProduct(entry.product), entry.product.name ~ " has no product");
        // Its studio's configuration names the set's inputs
        expectEqual(entry.product.configuration.vendor, toString(entry.vendor));
    }
}

export function testWcpMakesHatsForItsTwoBores()
{
    for (var bore in ["0.875 in", "1.125 in"])
    {
        expectTrue(canBeProduct(leaves(hatTable.entries["WCP"].entries[bore])[0].product), bore);
    }
}

export function testScrewHolesClearTheBore()
{
    for (var count in [ScrewCount.TWO, ScrewCount.THREE])
    {
        const definition = { "retentionScrewCount" : count, "overrideHoleCircle" : false, "holeDiameter" : 0.201 * inch };
        const positions = screwPositions(definition, 1.125 * inch);
        expectEqual(size(positions), count == ScrewCount.TWO ? 2 : 3);
        for (var position in positions)
        {
            // Each hole's edge clears the bore by a wall
            expectTolerantEquals(norm(position) - 0.201 * inch / 2, 1.125 * inch / 2 + 0.03 * inch);
        }
    }
    const overridden = screwPositions({ "retentionScrewCount" : ScrewCount.THREE, "overrideHoleCircle" : true, "holeCircleDiameter" : 2 * inch }, 1.125 * inch);
    expectTolerantEquals(norm(overridden[1]), 1 * inch);
}

export function testEveryCotsHatIsOneTheHatSetMakes()
{
    for (var entry in leaves(hatTable))
    {
        // As the feature reads its configuration, whose hidden inputs are left out
        const configuration = entry.product.configuration;
        const definition = {
                "vendor" : configuration.vendor == undefined ? undefined : BearingHatVendor[configuration.vendor],
                "plateType" : configuration.plateType == undefined ? undefined : BearingHatType[configuration.plateType],
                "style" : configuration.style == undefined ? undefined : BearingHatStyle[configuration.style],
                "size" : configuration.size == undefined ? undefined : BearingHatSize[configuration.size],
                "centers" : configuration.centers == undefined ? undefined : BearingHatCenters[configuration.centers]
            };
        const choices = resolveChoices(BEARING_HATS, definition, ["vendor", "plateType", "style", "size", "centers"]);
        const made = choices.made;
        expectTrue(made != undefined, entry.product.name);
        expectEqual(choices.definition.plateType, BearingHatType.RETENTION);
        const screws = filter(made.holes, hole => hole.screw);
        expectEqual(size(screws), 2);
        expectEqual(entry.thickness, made.thickness);
        expectEqual(entry.holeNear, screws[0].x);
        expectEqual(entry.holeFar, screws[1].x);
        expectEqual(entry.outerDiameter, made.outerDiameter);
        expectEqual(entry.holeDiameter, made.holeDiameter);
    }
}

export function testEveryVendorsRetentionPlatesAreCotsHats()
{
    expectEqual(hatTable.entries["ThriftyBot"].entries["Center"].product.name, "1.125\" OD Bearing Retention Hat (2\" C-C)");
    expectEqual(hatTable.entries["ThriftyBot"].entries["End"].product.name, "1.125\" OD Inline Bearing Hat");
    expectEqual(hatTable.entries["AndyMark"].entries["1.125 in"].entries["End"].product.name, "1.125\" OD Bearing Inline Retention Plate");
    expectEqual(hatTable.entries["REV"].product.name, "Bearing Retaining Plate");
    // WCP's roller plates are mounts, which a bore's edge can't take
    for (var entry in leaves(hatTable.entries["WCP"]))
    {
        expectTrue(indexOf(entry.product.name, "Roller") == -1, entry.product.name);
    }
}

export function testEveryHatHoldsItsBearingAndHasItsHolesAtItsCenters()
{
    for (var _, byType in BEARING_HATS)
    {
        for (var plateType, byStyle in byType)
        {
            for (var style, bySize in byStyle)
            {
                for (var _, byCenters in bySize)
                {
                    for (var _, hat in byCenters)
                    {
                        // The bearing passes through its bore, or presses into it
                        expectTrue(abs(hat.boreDiameter - hat.outerDiameter) < 0.002 * inch, hat.name);
                        if (hat.counterboreDiameter != undefined)
                        {
                            // Its flange sits in a pocket, under a lip
                            expectTrue(hat.boreDiameter < hat.counterboreDiameter, hat.name);
                            expectTrue(hat.counterboreDepth < hat.thickness, hat.name);
                        }
                        else
                        {
                            // Only a mount goes without: the flange sits on its face
                            expectEqual(plateType, BearingHatType.MOUNT);
                        }
                        const screws = mapArray(filter(hat.holes, hole => hole.screw), hole => vector(hole.x, 0 * meter));
                        expectTolerantEquals(norm(screws[1] - screws[0]), hat.centers);
                        if (style == BearingHatStyle.CENTER)
                        {
                            expectTolerantEquals(screws[0] + screws[1], vector(0, 0) * meter);
                        }
                        else
                        {
                            // Both to one side, the far one lobed
                            expectTrue(screws[0][0] > 0 * meter && screws[1][0] > screws[0][0], hat.name);
                            expectTrue(hat.holes[1].lobe, hat.name);
                        }
                        // Each hole clears the bearing
                        for (var hole in hatHoles(hat))
                        {
                            expectTrue(norm(hole) - hat.holeDiameter / 2 > hat.outerDiameter / 2, hat.name);
                        }
                    }
                }
            }
        }
    }
}

export function testACotsHatIsTheOneForTheNearestBearing()
{
    expectEqual(cotsHatBore(0.875 * inch), "0.875 in");
    // A bore cut with a free fit's clearance
    expectEqual(cotsHatBore(1.125 * inch + 1 / 32 * inch), "1.125 in");
    expectEqual(cotsHatBore(0.9 * inch), "0.875 in");
}

export function testEveryScrewIsANumber10WithItsLengthOrAutomatic()
{
    for (var _, byVendor in screwTable.entries)
    {
        for (var entry in leaves(byVendor))
        {
            expectTrue(canBeProduct(entry.product), entry.product.name);
            // Every input, for Auto Assembly to read
            const configuration = entry.product.configuration;
            expectEqual(configuration.size, "NO_10_32");
            expectTrue(configuration.vendor != undefined && configuration.head != undefined && configuration.finish != undefined, entry.product.name);
        }
    }
    // Every head's lengths start with Automatic, which leaves the length to Auto Assembly
    const socket = screwTable.entries["Generic"].entries["Socket head"].entries["Black"].entries;
    expectEqual(socket["Automatic"].product.configuration.length, undefined);
    expectEqual(socket["1/2 in"].product.configuration.length, "IN_0_5");
}

export function testEveryNutIsANumber10()
{
    for (var entry in leaves(nutTable))
    {
        expectTrue(canBeProduct(entry.product), entry.product.name);
        expectEqual(entry.product.configuration.size, "NO_10_32");
    }
}

// Every option's path and its values, through every level
function paths(level is map, path is map) returns array
{
    var found = [];
    for (var key, entry in level.entries)
    {
        var next = path;
        next[level.name] = key;
        found = append(found, entry.entries == undefined ? [{ "path" : lookupTablePath(next), "entry" : entry }] : paths(entry, next));
    }
    return concatenateArrays(found);
}

export function testAFlangedBearingsCounterboreHoldsItsFlangeFlush()
{
    var flanged = 0;
    for (var option in paths(robotBearingTable, {}))
    {
        const definition = { "bearing" : option.path, "boreFit" : Fit.FREE, "boreFitClearance" : 0 * inch };
        const isFlanged = option.entry.bearingType != BearingType.RADIAL;
        expectEqual(isFlangedBearing(definition), isFlanged);
        if (isFlanged)
        {
            flanged += 1;
            const entry = option.entry;
            const made = BEARINGS[entry.vendor][entry.bearingType][entry.bore][entry.size][entry.dimensions][entry.seal];
            const counterbore = flangeCounterbore(definition);
            expectEqual(counterbore.depth, made.flangeThickness);
            expectTrue(counterbore.diameter > made.flangeDiameter, entry.product.name);
        }
    }
    expectTrue(flanged > 0, "no flanged bearings");
    // A path that's no whole entry isn't flanged
    expectTrue(!isFlangedBearing({ "bearing" : lookupTablePath({}) }), "an empty path is flanged");
}

export function testAHoleHasTheConnectorsOfThePartInIt()
{
    const seat = plane(vector(0, 0, 0) * inch, vector(0, 0, 1), vector(1, 0, 0));
    const product = { "documentId" : "d", "elementId" : "e", "configuration" : {}, "name" : "Bearing" };
    const flanged = bearingConnectors(seat, { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "innerDiameter" : 0.5 * inch,
                "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.063 * inch, "product" : product } as BearingPart);
    expectTolerantEquals(flanged.mateConnector.origin, vector(0, 0, 0) * inch);
    // The flange's top, up, and the bottom face, down, as the bearings set's
    expectTolerantEquals(flanged.topMateConnector.origin, vector(0, 0, 0.063) * inch);
    expectTolerantEquals(flanged.bottomMateConnector.origin, vector(0, 0, -0.25) * inch);
    expectTrue(tolerantEquals(flanged.bottomMateConnector.zAxis, vector(0, 0, -1)), "the bottom doesn't point down");
    const radial = bearingConnectors(seat, { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "innerDiameter" : 0.5 * inch,
                "product" : product } as BearingPart);
    // A radial bearing's top is its seat
    expectEqual(radial.topMateConnector, undefined);
    expectTolerantEquals(radial.bottomMateConnector.origin, vector(0, 0, -0.313) * inch);
}
