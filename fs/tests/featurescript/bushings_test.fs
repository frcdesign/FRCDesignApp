FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "bushings/bushings.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
import(path : "released/bearing/robotBearingTables.gen.fs", version : "");
import(path : "testing.fs", version : "");

// Every bushing the set makes, through every level
function made(level is map) returns array
{
    var found = [];
    for (var _, entry in level)
    {
        found = append(found, entry.outerDiameter == undefined ? made(entry) : [entry]);
    }
    return concatenateArrays(found);
}

function leaves(level is map) returns array
{
    var found = [];
    for (var _, entry in level.entries)
    {
        found = append(found, entry.entries == undefined ? [entry] : leaves(entry));
    }
    return concatenateArrays(found);
}

export function testEveryBushingsProfileCloses()
{
    for (var _, types in BUSHINGS)
    {
        for (var bushingType, bores in types)
        {
            for (var bushing in made(bores))
            {
                const points = bushingProfile(bushing, bushingType);
                expectEqual(points[0], points[size(points) - 1]);
                // One with a hex outside is revolved as its flange alone
                // and one with a hex flange as its body alone
                const isHexFlanged = bushing.hexFlange != undefined;
                const revolved = isHexFlanged ? bushing.width - bushing.flangeThickness : (bushing.hexOutside == undefined ? bushing.width : bushing.flangeThickness);
                expectTolerantEquals(points[size(points) - 2][1] - points[0][1], revolved);
                // A flange or a thrust bushing is above the origin, the rest below it
                const above = { BushingType.THRUST : bushing.width, BushingType.SLEEVE : 0 * meter };
                const top = above[bushingType] == undefined ? bushing.flangeThickness : above[bushingType];
                expectTolerantEquals(bushingTop(bushing, bushingType), top);
                expectTolerantEquals(points[size(points) - 2][1], isHexFlanged ? 0 * meter : top);
                expectEqual(bushing.flangeDiameter == undefined, bushingType == BushingType.SLEEVE || bushingType == BushingType.THRUST);
                expectTrue(bushing.flangeDiameter == undefined || bushing.flangeDiameter > bushing.outerDiameter, bushing.name ~ "'s flange isn't wider than it");
            }
        }
    }
}

export function testEveryBushingIsWiderThanItsBore()
{
    for (var _, types in BUSHINGS)
    {
        for (var _, bores in types)
        {
            for (var bore, sizes in bores)
            {
                for (var sizeId, materials in sizes)
                {
                    for (var bushing in made(materials))
                    {
                        expectTrue(bushing.outerDiameter / 2 > boreRadius(BUSHING_BORES[bore][sizeId]), bushing.name ~ " is inside its bore");
                    }
                }
            }
        }
    }
}

export function testASteppedBushingsStepIsUnderItsFlange()
{
    const stepped = BUSHINGS[BushingVendor.REV][BushingType.FLANGED][BushingBore.ROUND][BushingSize.IN_3_4][BushingMaterial.BRONZE][BushingDimensions.OD_1_X_0_563_STEPPED];
    const points = bushingProfile(stepped, BushingType.FLANGED);
    expectTolerantEquals(points[2], vector(0.5, -0.125) * inch);
    expectTolerantEquals(points[4], vector(0.5625, 0) * inch);
}

export function testEveryRobotBushingIsOneTheSetMakes()
{
    for (var entry in leaves(bushingTable))
    {
        expectTrue(BUSHINGS[entry.vendor][entry.bushingType][entry.bore][entry.size][entry.material][entry.dimensions] != undefined, entry.product.name);
        expectEqual(entry.product.configuration.vendor, toString(entry.vendor));
    }
}
