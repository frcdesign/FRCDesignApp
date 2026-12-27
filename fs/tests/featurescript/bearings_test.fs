FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "bearings/bearings.fs", version : "");
import(path : "testing.fs", version : "");

export function testRoundedHexBoreReachesItsRound()
{
    // 1/2 in hex's corners are 0.2887 in out, past its 13.75 mm round
    expectTolerantEquals(boreRadius(BEARING_BORES[BearingBore.HEX][BearingSize.IN_1_2]), 0.5 * inch / sqrt(3));
    expectTolerantEquals(boreRadius(BEARING_BORES[BearingBore.ROUNDED_HEX][BearingSize.IN_1_2]), 13.75 / 2 * millimeter);
    expectTolerantEquals(boreRadius(BEARING_BORES[BearingBore.ROUND][BearingSize.MM_8]), 4 * millimeter);
    // goBILDA's 8 mm REX bearing is a 7 mm hex, its corners unrounded
    expectTolerantEquals(boreRadius(BEARING_BORES[BearingBore.REX][BearingSize.MM_8]), 7 * millimeter / sqrt(3));
}

export function testEveryBearingsProfileFitsAroundItsBore()
{
    for (var vendor, types in BEARINGS)
    {
        for (var type, bores in types)
        {
            if (isThrustBearing(type))
            {
                continue;
            }
            for (var bore, sizes in bores)
            {
                for (var sizeId, dimensions in sizes)
                {
                    const radius = boreRadius(BEARING_BORES[bore][sizeId]);
                    for (var dimension, seals in dimensions)
                    {
                        for (var seal, bearing in seals)
                        {
                            if (bearing.section != undefined)
                            {
                                continue;
                            }
                            const isFlanged = type == BearingType.FLANGED;
                            const points = bearingProfile(bearing, radius, type);
                            // Closed, on the axis
                            expectTolerantEquals(points[0], points[size(points) - 1]);
                            // Its inner race clears the bore, and its outer race is inside its outer diameter
                            expectTrue(points[1][0] > radius, "Inner race inside the bore");
                            expectTrue(points[3][0] < bearing.outerDiameter / 2, "Outer race past the outer diameter");
                            expectTrue(points[1][0] < points[3][0], "Races overlap");
                            expectTolerantEquals(points[size(points) - 3][1] - points[0][1], bearing.width);
                            if (isFlanged)
                            {
                                expectTrue(bearing.flangeDiameter > bearing.outerDiameter, "Flange inside the outer diameter");
                                expectTolerantEquals(points[size(points) - 3][1], bearing.flangeThickness);
                            }
                        }
                    }
                }
            }
        }
    }
}

export function testSectionsFillTheirBearings()
{
    var checked = 0;
    for (var _, types in BEARINGS)
    {
        for (var type in [BearingType.NEEDLE_ROLLER, BearingType.V_GROOVE, BearingType.LINEAR])
        {
            for (var sizeId, dimensions in (types[type] == undefined ? {} : types[type][BearingBore.ROUND]))
            {
                const radius = boreRadius(BEARING_BORES[BearingBore.ROUND][sizeId]);
                for (var _, seals in dimensions)
                {
                    for (var _, bearing in seals)
                    {
                        const points = sectionProfile(bearing);
                        expectTolerantEquals(points[0], points[size(points) - 1]);
                        const radii = mapArray(points, function(point is Vector) { return point[0]; });
                        const heights = mapArray(points, function(point is Vector) { return point[1]; });
                        expectTolerantEquals(min(radii), radius);
                        expectTolerantEquals(max(radii), bearing.outerDiameter / 2);
                        expectTolerantEquals(min(heights), -bearing.width);
                        expectTolerantEquals(max(heights), 0 * meter);
                        checked += 1;
                    }
                }
            }
        }
    }
    expectTrue(checked > 0, "No bearing has a section");
}

export function testThrustBearingsLieOnTheOrigin()
{
    for (var _, types in BEARINGS)
    {
        for (var type in [BearingType.THRUST_BALL, BearingType.THRUST_NEEDLE])
        {
            for (var sizeId, dimensions in (types[type] == undefined ? {} : types[type][BearingBore.ROUND]))
            {
                const radius = boreRadius(BEARING_BORES[BearingBore.ROUND][sizeId]);
                for (var _, seals in dimensions)
                {
                    const bearing = seals[BearingSeal.OPEN];
                    const points = thrustProfile(bearing, radius, type);
                    expectTolerantEquals(points[0], points[size(points) - 1]);
                    const radii = mapArray(points, function(point is Vector) { return point[0]; });
                    const heights = mapArray(points, function(point is Vector) { return point[1]; });
                    expectTolerantEquals(min(radii), radius);
                    expectTolerantEquals(max(radii), bearing.outerDiameter / 2);
                    expectTolerantEquals(min(heights), 0 * meter);
                    expectTolerantEquals(max(heights), bearing.width);
                }
            }
        }
    }
}

export function testFlangedBearingSeatsOnItsFlange()
{
    const bearing = BEARINGS[BearingVendor.GENERIC][BearingType.FLANGED][BearingBore.ROUNDED_HEX][BearingSize.IN_1_2][BearingDimensions.OD_1_125_X_0_313][BearingSeal.SHIELDED];
    const points = bearingProfile(bearing, boreRadius(BEARING_BORES[BearingBore.ROUNDED_HEX][BearingSize.IN_1_2]), BearingType.FLANGED);
    // Its flange's underside at the origin, the rest of it below
    expectTolerantEquals(points[0], vector(0 * meter, (0.063 - 0.313) * inch));
    expectTolerantEquals(points[7], vector(1.225 / 2 * inch, 0 * meter));
}

export function testExtendedInnerRaceStandsOutOfTheOuterRace()
{
    const bearing = BEARINGS[BearingVendor.GENERIC][BearingType.RADIAL][BearingBore.ROUND][BearingSize.NO_10][BearingDimensions.OD_0_375_X_0_156_EXTENDED][BearingSeal.SHIELDED];
    const points = bearingProfile(bearing, boreRadius(BEARING_BORES[BearingBore.ROUND][BearingSize.NO_10]), BearingType.RADIAL);
    // The outer race, 0.125 in wide, centered on the inner race's 0.156 in
    expectTolerantEquals(points[5], vector(0.375 / 2 * inch, -0.1405 * inch));
    expectTolerantEquals(points[6], vector(0.375 / 2 * inch, -0.0155 * inch));
    expectTolerantEquals(points[size(points) - 3], vector(points[1][0], 0 * meter));
}

export function testHiddenChoicesResolveToTheOneMade()
{
    // WCP makes one 3/8 in rounded hex flanged bearing: a hidden Dimensions holding another stands for it
    var definition = {
            "vendor" : BearingVendor.WCP,
            "bearingType" : BearingType.FLANGED,
            "bore" : BearingBore.ROUNDED_HEX,
            "size" : BearingSize.IN_3_8,
            "dimensions" : BearingDimensions.OD_1_125_X_0_313,
            "seal" : BearingSeal.SEALED
        };
    const choices = resolveChoices(catalogBearings(BEARINGS, BearingCatalog.FRC), definition, ["vendor", "bearingType", "bore", "size", "dimensions", "seal"]);
    expectEqual(choices.definition.dimensions, BearingDimensions.OD_0_875_X_0_281);
    expectEqual(choices.definition.seal, BearingSeal.SHIELDED);
    expectEqual(choices.made.partNumber, "WCP-0784");
    // Where several are made, one that isn't is an error
    definition.size = BearingSize.IN_1_2;
    definition.dimensions = BearingDimensions.OD_1_375_X_0_438;
    expectEqual(resolveChoices(catalogBearings(BEARINGS, BearingCatalog.FRC), definition, ["vendor", "bearingType", "bore", "size", "dimensions", "seal"]).unmade, "dimensions");
}
