FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "pulleys/pulleys.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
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
    const points = flangeProfile(PULLEYS[PulleyVendor.WCP][PulleyBore.SPLINE_XS][PulleyTeeth.T24][PulleyWidth.MM_9]);
    expectEqual(measured(points[1][0]), 19.083);
    expectEqual(measured(points[2][1]), 5.465);
    expectEqual(measured(points[3][1]), 6.478);
    expectTolerantEquals(points[0], points[size(points) - 1]);
}

export function testWidthsMatchDrawings()
{
    // Web-5mm HTD Pulleys.PDF: 0.405 in. and 0.563 in. (9/16 in.), 0.718 in. and 0.875 in.
    const narrow = PULLEYS[PulleyVendor.WCP][PulleyBore.HEX_1_2][PulleyTeeth.T24][PulleyWidth.MM_9];
    const wide = PULLEYS[PulleyVendor.WCP][PulleyBore.HEX_1_2][PulleyTeeth.T24][PulleyWidth.MM_15];
    expectEqual(roundToPrecision(2 * narrow.teethHalfWidth / inch, 3), 0.405);
    expectTolerantEquals(2 * narrow.halfWidth, 9 / 16 * inch);
    expectEqual(roundToPrecision(2 * wide.teethHalfWidth / inch, 3), 0.718);
    expectTolerantEquals(2 * wide.halfWidth, 7 / 8 * inch);
}

export function testEveryPulleyFits()
{
    for (var vendor, bores in PULLEYS)
    {
        for (var bore, teeth in bores)
        {
            for (var count, widths in teeth)
            {
                for (var width, pulley in widths)
                {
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

export function testHexHasNoSmallPulleys()
{
    // WCP sells no 1/2 in. hex pulley under 15T
    const choices = resolveChoices(PULLEYS, { "vendor" : PulleyVendor.WCP, "bore" : PulleyBore.HEX_1_2, "teeth" : PulleyTeeth.T12, "width" : PulleyWidth.MM_9 },
        ["vendor", "bore", "teeth", "width"]);
    expectEqual(choices.unmade, "teeth");
}
