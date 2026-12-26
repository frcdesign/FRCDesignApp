FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "pulleys/pulleyBody.fs", version : "");
import(path : "pulleys/pulleyTables.gen.fs", version : "");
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
    // WCP-2255's STEP file: its flange bends at 19.083 mm, and its rim starts 5.465 mm from the center
    const pulley = PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.SPLINE_XS][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_9];
    expectEqual(measured(pulley.flange.flatDiameter / 2), 19.083);
    expectEqual(measured(pulley.teethHalfWidth + pulley.flange.rise), 5.465);
}

export function testWidthsMatchDrawings()
{
    // Web-5mm HTD Pulleys.PDF: 0.405 in. and 0.563 in. (9/16 in.), 0.718 in. and 0.875 in.
    const narrow = PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.HEX_1_2][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_9];
    const wide = PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.HEX_1_2][PulleyTeeth.T24_ALUMINUM][PulleyWidth.MM_15];
    expectEqual(roundToPrecision(2 * narrow.teethHalfWidth / inch, 3), 0.405);
    expectEqual(roundToPrecision(2 * narrow.halfWidth / inch, 4), 0.5625);
    expectEqual(roundToPrecision(2 * wide.teethHalfWidth / inch, 3), 0.718);
    expectEqual(roundToPrecision(2 * wide.halfWidth / inch, 3), 0.875);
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
                        expectPulleyFits(pulley);
                    }
                }
            }
        }
    }
}

/**
 * A pulley's teeth's roots are where its grooves (`getPulleyGroove`) bottom out, its faces step outward inside its flange, its flange
 * reaches past its teeth, and its profile goes no further than its ends.
 */
function expectPulleyFits(pulley is map)
{
    const beltType = pulley.belt == PulleyBelt.GT2_3MM ? BeltType._3_MM_GT2 : BeltType._5_MM_HTD;
    const belt = getBeltModelInfo(beltType);
    const pitch = getPulleyRadius(getBeltPitch(beltType), pulley.teeth);
    const groove = getPulleyGroove(beltType);
    const root = sqrt((pitch - belt.insideThickness - groove.tipDepth) ^ 2 - groove.tipSpread ^ 2) - groove.tipRadius;
    expectTrue(abs(pulley.rootDiameter / 2 - root) < 0.001 * millimeter, "Roots off: " ~ pulley.partNumber);
    if (pulley.flange != undefined)
    {
        expectTrue(pulley.flange.diameter / 2 > pitch - belt.insideThickness, "Flange inside the teeth: " ~ pulley.partNumber);
    }
    var diameter = 0 * meter;
    for (var face in pulley.faces)
    {
        expectTrue(face.diameter > diameter, "Faces out of order: " ~ pulley.partNumber);
        diameter = face.diameter;
    }
    for (var point in hubProfile(pulley))
    {
        expectTrue(abs(point[1]) < pulley.halfWidth + 0.001 * millimeter, "Profile past the ends: " ~ pulley.partNumber);
    }
}

export function testFalconOutlineCloses()
{
    // Each entity starts where the last ended, all the way round
    const outline = falconOutline();
    expectEqual(size(outline), 56);
    for (var i, entity in outline)
    {
        const last = outline[(i + 55) % 56];
        expectTolerantEquals(vector(entity[1], entity[2]), vector(last[size(last) - 2], last[size(last) - 1]));
    }
}

export function testHexHasNoSmallPulleys()
{
    // WCP sells no 1/2 in. hex pulley under 15T
    const choices = resolveChoices(PULLEYS, { "vendor" : PulleyVendor.WCP, "belt" : PulleyBelt.HTD_5MM, "bore" : PulleyBore.HEX_1_2,
                "teeth" : PulleyTeeth.T12_ALUMINUM, "width" : PulleyWidth.MM_9 }, ["vendor", "belt", "bore", "teeth", "width"]);
    expectEqual(choices.unmade, "teeth");
}
