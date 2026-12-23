FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "pulleys/pulleys.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
import(path : "testing.fs", version : "");

/** Rounded to the thousandth of a millimeter the STEP files were measured to. */
function measured(value is ValueWithUnits) returns number
{
    return roundToPrecision(value / millimeter, 3);
}

export function testFlangeMatchesWcpModel()
{
    // WCP-2255's STEP file: its inner face bends at 19.083 mm, and its rim spans 5.465 to 6.478 mm from the center
    const points = flangeProfile(PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.SPLINE_XS][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_9]);
    expectEqual(measured(points[1][0]), 19.083);
    expectEqual(measured(points[2][1]), 5.465);
    expectEqual(measured(points[3][1]), 6.478);
    expectTolerantEquals(points[0], points[size(points) - 1]);
}

export function testWidthsMatchDrawings()
{
    // Web-5mm HTD Pulleys.PDF: 0.405 in. and 0.563 in. (9/16 in.), 0.718 in. and 0.875 in.
    const narrow = PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.HEX_1_2][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_9];
    const wide = PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.HEX_1_2][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_15];
    expectEqual(roundToPrecision(2 * narrow.teethHalfWidth / inch, 3), 0.405);
    expectTolerantEquals(2 * narrow.halfWidth, 9 / 16 * inch);
    expectEqual(roundToPrecision(2 * wide.teethHalfWidth / inch, 3), 0.718);
    expectTolerantEquals(2 * wide.halfWidth, 7 / 8 * inch);
}

export function testEveryPulleyFits()
{
    for (var vendor, belts in PULLEYS)
    {
        for (var belt, bores in belts)
        {
            for (var bore, teeth in bores)
            {
                for (var count, widths in teeth)
                {
                    for (var width, pulley in widths)
                    {
                        if (pulley.kind != undefined)
                        {
                            expectKindPulleyFits(pulley);
                            continue;
                        }
                        const hub = hubProfile(pulley);
                        expectTolerantEquals(hub[0], hub[size(hub) - 1]);
                        // The flanges' flare stays inside the pulley's ends
                        const flange = flangeProfile(pulley);
                        expectTrue(flange[3][1] < pulley.hubHalfWidth || tolerantEquals(flange[3][1], pulley.hubHalfWidth), "Flange past the hub: " ~ pulley.partNumber);
                        expectTrue(pulley.hubHalfWidth <= pulley.halfWidth, "Hub past the end: " ~ pulley.partNumber);
                        // The engraving is on the flanges' flat, between the hub and the bend
                        expectTrue(pulley.textDiameter / 2 + pulley.textHeight / 2 <= pulley.flatDiameter / 2, "Text past the flat: " ~ pulley.partNumber);
                        expectTrue(pulley.textDiameter / 2 - pulley.textHeight / 2 >= pulley.hubDiameter / 2, "Text on the hub: " ~ pulley.partNumber);
                        // The flanges reach past the teeth, and the hub is inside them
                        const pitch = getPulleyDiameter(5 * millimeter, pulley.teeth);
                        expectTrue(pulley.flangeDiameter > pitch, "Flange inside the teeth: " ~ pulley.partNumber);
                        if (pulley.bossDiameter != undefined)
                        {
                            expectTrue(pulley.bossDiameter < pulley.hubDiameter, "Boss past the hub: " ~ pulley.partNumber);
                        }
                        if (pulley.pocketDiameter != undefined)
                        {
                            expectTrue(pulley.bossDiameter / 2 + 2 * pulley.pocketFillet < pulley.pocketDiameter / 2, "Pocket too narrow: " ~ pulley.partNumber);
                            expectTrue(pulley.pocketDiameter < pulley.hubDiameter, "Pocket past the hub: " ~ pulley.partNumber);
                        }
                    }
                }
            }
        }
    }
}

/**
 * A kind's pulley's core is inside its teeth's roots, each side's flange reaches past its teeth and its rings are inside
 * it, and a molded one's engraving is on its flanges.
 */
function expectKindPulleyFits(pulley is map)
{
    const beltType = pulley.belt == PulleyBelt.GT2_3MM ? BeltType._3_MM_GT2 : BeltType._5_MM_HTD;
    const belt = getBeltModelInfo(beltType);
    const pitch = getPulleyRadius(getBeltPitch(beltType), pulley.teeth);
    const root = pitch - belt.toothOffset - belt.toothRadius;
    expectTrue(pulley.teethBottom < pulley.teethTop, "No teeth: " ~ pulley.partNumber);
    expectTrue(pulley.coreRadius < root, "Core past the teeth's roots: " ~ pulley.partNumber);
    expectEqual(size(pulley.sides), 2);
    for (var side in pulley.sides)
    {
        if (side.flange != undefined)
        {
            expectTrue(side.flange.diameter / 2 > pitch - belt.toothOffset, "Flange inside the teeth: " ~ pulley.partNumber);
            for (var ring in side.rings)
            {
                expectTrue(ring.diameter < side.flange.diameter, "Ring past the flange: " ~ pulley.partNumber);
            }
        }
        for (var ring in side.rings)
        {
            expectTrue(ring.end <= pulley.halfWidth + 0.001 * millimeter, "Ring past the end: " ~ pulley.partNumber);
        }
        if (pulley.textDiameter != undefined)
        {
            expectTrue(pulley.textDiameter / 2 - pulley.textHeight / 2 >= pulley.coreRadius, "Text on the core: " ~ pulley.partNumber);
            expectTrue(pulley.textDiameter / 2 + pulley.textHeight / 2 <= side.flange.diameter / 2 - side.flange.chamfer, "Text past the flange: " ~ pulley.partNumber);
        }
    }
}

export function testHexHasNoSmallPulleys()
{
    // WCP sells no 1/2 in. hex pulley under 15T
    const choices = resolveChoices(PULLEYS, { "vendor" : PulleyVendor.WCP, "belt" : PulleyBelt.HTD_5MM, "bore" : PulleyBore.HEX_1_2,
                "teeth" : PulleyTeeth.T12_ALUMINUM, "width" : PulleyWidth.MM_9 }, ["vendor", "belt", "bore", "teeth", "width"]);
    expectEqual(choices.unmade, "teeth");
}
