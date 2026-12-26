FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "gears/gears.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "testing.fs", version : "");

function eachGear() returns array
{
    var gears = [];
    for (var vendor, pitches in GEARS)
    {
        for (var pitch, bores in pitches)
        {
            for (var bore, teeth in bores)
            {
                for (var option, gear in teeth)
                {
                    gears = append(gears, mergeMaps(gear, { "diametralPitch" : { (GearPitch.DP_10) : 10, (GearPitch.DP_20) : 20, (GearPitch.DP_32) : 32 }[pitch], "bored" : bore }));
                }
            }
        }
    }
    return gears;
}

function gear(bore is GearBore, teeth is GearTeeth) returns map
{
    return GEARS[GearVendor.WCP][GearPitch.DP_20][bore][teeth];
}

export function testCenterDistanceGearsOutsideDiametersAreTheirDrawings()
{
    // Web-Steel SplineXS Pinions.pdf and Web-20DP Pitch Shifted Gears.pdf
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.SPLINE_XS, GearTeeth.T8_STEEL_CD10).tipRadius / inch, 3), 0.578);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.SPLINE_XS, GearTeeth.T10_STEEL_CD12).tipRadius / inch, 3), 0.687);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.HEX_3_8, GearTeeth.T14_STEEL_CD16).tipRadius / inch, 3), 0.902);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.HEX_3_8, GearTeeth.T16_ALUMINUM_CD18).tipRadius / inch, 3), 1.0);
}

export function testEveryGearsTeethFitBetweenTheirRootsAndTips()
{
    for (var each in eachGear())
    {
        const form = libraryGearForm(each);
        // Each tooth is thicker at its base than its tip, and its tip isn't a point
        const tip = toothHalfAngle(form, form.tipRadius);
        expectTrue(tip > 0 * degree, each.partNumber ~ "'s teeth come to a point");
        expectTrue(toothHalfAngle(form, max(form.baseRadius, form.rootRadius)) > tip, each.partNumber ~ "'s teeth widen out");
        expectTrue(form.rootRadius < form.pitchRadius && form.pitchRadius < form.tipRadius, each.partNumber ~ "'s pitch circle");
    }
}

export function testSplineXSBoreIsCoresCloseFit()
{
    const bore = gearBore(GearBore.SPLINE_XS, gear(GearBore.SPLINE_XS, GearTeeth.T12_STEEL));
    expectEqual(bore.shape, BoreShape.SPLINE);
    expectEqual(bore.fit, Fit.CLOSE);
    const rounded = gearBore(GearBore.HEX_1_2, gear(GearBore.HEX_1_2, GearTeeth.T16_STEEL_ROUNDED));
    expectTolerantEquals(rounded.across, 0.502 * inch);
    expectTolerantEquals(rounded.roundedDiameter, 0.543 * inch);
}

export function testGearsAreCutAtAStandardPressureAngle()
{
    for (var each in eachGear())
    {
        expectTrue(each.pressureAngle == 14.5 * degree || each.pressureAngle == 20 * degree, each.partNumber ~ "'s pressure angle");
    }
}

export function testEveryVendorsGearsAreOffered()
{
    expectTrue(GEARS[GearVendor.AM][GearPitch.DP_32][GearBore.HEX_1_2][GearTeeth.T85_STEEL_POCKETED] != undefined, "AM DP_32 HEX_1_2 T85_STEEL_POCKETED");
    expectTrue(GEARS[GearVendor.REV][GearPitch.DP_20][GearBore.KEY_8MM][GearTeeth.T10_STEEL_CD12] != undefined, "REV DP_20 KEY_8MM T10_STEEL_CD12");
    expectTrue(GEARS[GearVendor.WCP][GearPitch.DP_20][GearBore.SPLINE_XL][GearTeeth.T84_ALUMINUM] != undefined, "WCP DP_20 SPLINE_XL T84_ALUMINUM");
    expectTrue(GEARS[GearVendor.WCP][GearPitch.DP_10][GearBore.HEX_1_2][GearTeeth.T10_STEEL] != undefined, "WCP DP_10 HEX_1_2 T10_STEEL");
}

export function testGearsAreTheirVendorsMaterialAndColor()
{
    const wcp = gearMaterial(gear(GearBore.HEX_1_2, GearTeeth.T40_ALUMINUM), GearVendor.WCP);
    expectEqual(wcp.material, ALUMINUM_7075);
    expectEqual(wcp.appearance, WCP_ALUMINUM_GEAR);
    const am = GEARS[GearVendor.AM][GearPitch.DP_20][GearBore.HEX_1_2];
    expectEqual(gearMaterial(am[GearTeeth.T40_ALUMINUM_POCKETED], GearVendor.AM), { "material" : ALUMINUM, "appearance" : ANDYMARK_ALUMINUM_GEAR });
    expectEqual(gearMaterial(am[GearTeeth.T40_STEEL], GearVendor.AM).appearance, MEDIUM_GRAY);
    const brass = GEARS[GearVendor.REV][GearPitch.DP_32][GearBore.RS550][GearTeeth.T12_BRASS];
    expectEqual(gearMaterial(brass, GearVendor.REV).appearance, BRASS_YELLOW);
}

export function testStandardGearsAreTheirPitchsStandardSize()
{
    // WCP's drawings: a standard gear's outside diameter is (N + 2) / P. One thickened to mesh at another's center distance is larger
    for (var each in eachGear())
    {
        // REV's brass 550 pinion has a long addendum: 0.0035 in. over
        if (match(each.name, ".*(Center Distance|CD|C-C).*").hasMatch || each.partNumber == "REV-41-1660")
        {
            continue;
        }
        // Within 0.002 in.: REV's 12T NEO pinion is 0.0016 in. over
        expectTrue(abs(2 * each.tipRadius / inch - (each.teeth + 2) / each.diametralPitch) < 0.002, each.partNumber ~ "'s outside diameter");
    }
}

export function testToothProfilesCloseAroundTheGear()
{
    for (var each in eachGear())
    {
        const form = libraryGearForm(each);
        const profile = toothProfile(form);
        for (var i = 0; i < 3; i += 1)
        {
            expectTolerantEquals(profile[i][2][0], profile[i + 1][0][0]);
            expectTolerantEquals(profile[i][2][1], profile[i + 1][0][1]);
        }
        // The next tooth starts where this one's root ends, and there's a gap between them
        expectTolerantEquals(profile[3][2][1], profile[0][0][1] + 360 * degree / each.teeth);
        expectTrue(profile[3][2][1] > profile[3][0][1], each.partNumber ~ "'s teeth overlap");
    }
}

export function testHubsFitInsideTheRootsAndPastTheTeeth()
{
    for (var each in eachGear())
    {
        for (var side, hub in each.hubs ?? {})
        {
            expectTrue(hub.end > each.faceWidth / 2, each.partNumber ~ "'s hub is past its teeth");
            expectTrue(hub.diameter / 2 < each.rootRadius, each.partNumber ~ "'s hub is inside its roots");
        }
        if (each.bore?.across != undefined)
        {
            // A hex's corners are inside the roots
            expectTrue((each.bore.roundedDiameter ?? each.bore.across / cos(30 * degree)) < 2 * each.rootRadius, each.partNumber ~ "'s bore is inside it");
        }
    }
}

export function testPocketsLeaveARimAndAWeb()
{
    for (var each in eachGear())
    {
        if (each.pockets == undefined)
        {
            continue;
        }
        const web = (each.pockets.top?.floor ?? each.faceWidth / 2) + (each.pockets.bottom?.floor ?? each.faceWidth / 2);
        expectTrue(web > 0.05 * inch, each.partNumber ~ "'s web");
        for (var side, pocket in each.pockets)
        {
            expectTrue(pocket.floor < each.faceWidth / 2 && pocket.innerDiameter < pocket.outerDiameter, each.partNumber ~ "'s pocket");
            expectTrue(pocket.outerDiameter / 2 < each.rootRadius, each.partNumber ~ "'s rim");
        }
        if (match(each.partNumber, "WCP-.*").hasMatch && each.diametralPitch == 20 && each.bored != GearBore.SPLINE_XL)
        {
            // Web-Pocketed Gears.PDF: a 0.188 in. (3/16 in.) rim inside the outside diameter, and a 0.090 in. web
            const pocket = each.pockets.top ?? each.pockets.bottom;
            expectTolerantEquals(roundToPrecision((each.tipRadius - pocket.outerDiameter / 2) / inch, 4), 0.1875);
            expectTolerantEquals(roundToPrecision(web / inch, 3), 0.09);
        }
    }
}

export function testHolesAreBetweenTheCenterAndTheRim()
{
    for (var each in eachGear())
    {
        if (each.holes == undefined)
        {
            continue;
        }
        const pocket = each.pockets?.top ?? each.pockets?.bottom;
        const inside = (pocket == undefined ? 0 * inch : pocket.innerDiameter) / 2;
        // An unpocketed gear's rim is 0.1 in. deep
        const outside = pocket == undefined ? each.rootRadius - 0.1 * inch : pocket.outerDiameter / 2;
        for (var hole in GEAR_HOLES[each.holes])
        {
            for (var circle in hole)
            {
                const out = norm(vector(circle[0], circle[1]) * inch);
                expectTrue(out - circle[2] * inch > inside, each.partNumber ~ "'s hole cuts its hub");
                expectTrue(out + circle[2] * inch < outside, each.partNumber ~ "'s hole cuts its rim");
            }
        }
    }
}

export function testSteelHXLGearsArePocketedAndHoledAsTheirDrawing()
{
    // Web-Steel HXL Bore Gears.pdf: pocketed from 46T, MotionX from 52T
    for (var option, steel in GEARS[GearVendor.WCP][GearPitch.DP_20][GearBore.HXL])
    {
        if (steel.material != GearMaterial.STEEL)
        {
            continue;
        }
        expectEqual(steel.pockets != undefined, steel.teeth >= 46);
        expectEqual(steel.holes != undefined, steel.teeth >= 52);
    }
}

export function testCentersReachFromEndToEnd()
{
    for (var each in eachGear())
    {
        if (each.hubs == undefined && each.pockets == undefined)
        {
            continue;
        }
        const ends = gearEnds(each);
        const top = centerSide(each, "top");
        const bottom = centerSide(each, "bottom");
        // From the axis, at its hub's end, or inside the teeth where only its other side has a hub
        expectTolerantEquals(top[0][0], 0 * meter);
        expectTolerantEquals(bottom[0][0], 0 * meter);
        expectTrue(top[0][1] == 0 * meter || tolerantEquals(top[0][1], ends.top), each.partNumber ~ "'s top");
        expectTrue(bottom[0][1] == 0 * meter || tolerantEquals(bottom[0][1], ends.bottom), each.partNumber ~ "'s bottom");
    }
}
