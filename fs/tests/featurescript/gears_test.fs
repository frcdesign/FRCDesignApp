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
                    gears = append(gears, gear);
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

export function testStandardGearsOutsideDiametersAreTheirDrawings()
{
    // WCP's drawings: a standard 20 DP gear's outside diameter is (N + 2) / 20 in., to 3 places
    for (var each in eachGear())
    {
        if (each.layers != undefined || match(each.name, ".*(Center Distance|CD).*").hasMatch)
        {
            continue;
        }
        expectTolerantEquals(roundToPrecision(2 * each.tipRadius / inch, 3), (each.teeth + 2) / 20);
    }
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
        // Its roots, and the fillets in them, fit between its teeth
        gearRoot(form);
        expectTrue(form.rootRadius < form.pitchRadius && form.pitchRadius < form.tipRadius, each.partNumber ~ "'s pitch circle");
    }
}

export function testHubsAndBoresFitInsideTheGear()
{
    for (var each in eachGear())
    {
        expectTrue(each.faceWidth > 0 * inch, each.partNumber);
        if (each.layers != undefined)
        {
            continue;
        }
        if (each.hubLength != undefined)
        {
            expectTrue(each.hubLength > each.faceWidth, each.partNumber ~ "'s hub is past its teeth");
            expectTrue(each.hubDiameter < 2 * each.tipRadius, each.partNumber ~ "'s hub is inside its teeth");
        }
        if (each.bore.across != undefined)
        {
            // A hex's corners are inside the hub, or the teeth's roots
            const corner = each.bore.roundedDiameter ?? each.bore.across / cos(30 * degree);
            expectTrue(corner < (each.hubDiameter ?? 2 * each.rootRadius), each.partNumber ~ "'s bore is inside it");
        }
    }
}

export function testPocketsAreWCPsRimAndWeb()
{
    for (var each in eachGear())
    {
        if (each.pocket == undefined)
        {
            continue;
        }
        // Web-Pocketed Gears.PDF: a 0.188 in. (3/16 in.) rim inside the outside diameter, a 0.090 in. web, 0.125 in. fillets
        expectTolerantEquals(roundToPrecision((each.tipRadius - each.pocket.outerDiameter / 2) / inch, 4), 0.1875);
        expectTolerantEquals(roundToPrecision(each.pocket.web / inch, 3), 0.09);
        // WCP's HXL gears' fillets are 0.1 in.
        expectTrue(each.pocket.fillet == 0.125 * inch || each.pocket.fillet == 0.1 * inch, each.partNumber ~ "'s fillets");
        for (var section in pocketSections(each))
        {
            // Each fillet meets its wall and the floor: its ends are the fillet's radius from its center
            for (var corner in [section.inner, section.outer])
            {
                expectTolerantEquals(abs(corner.start[0] - corner.end[0]), each.pocket.fillet);
                expectTolerantEquals(abs(corner.start[1] - corner.end[1]), each.pocket.fillet);
            }
            expectTolerantEquals(section.inner.start[0], each.pocket.innerDiameter / 2);
            expectTolerantEquals(section.outer.start[0], each.pocket.outerDiameter / 2);
            // The floor leaves the web
            const floor = section.inner.end[1];
            expectTolerantEquals(each.pocket.sides == 2 ? abs(floor) * 2 : each.faceWidth / 2 - abs(floor), each.pocket.web);
        }
    }
}

export function testOneSidedPocketsOpenUp()
{
    const pocketed = gear(GearBore.HEX_1_2, GearTeeth.T30_STEEL_POCKETED);
    const sections = pocketSections(pocketed);
    expectEqual(size(sections), 1);
    expectTrue(sections[0].open > 0 * inch, "Opens up");
    expectTolerantEquals(sections[0].inner.end[1], -0.1875 * inch + 0.09 * inch);
}

export function testMotionXHolesAreBetweenTheBoreAndTheTeeth()
{
    for (var each in eachGear())
    {
        if (each.motionX == undefined)
        {
            continue;
        }
        // Clear of the bore, and the hub or pocket's inner wall around it
        const inside = max(each.bore.across / cos(30 * degree), each.pocket == undefined ? 0 * inch : each.pocket.innerDiameter) / 2;
        for (var entity in MOTION_X_HOLES[each.motionX])
        {
            for (var point in [entity.start, entity.mid, entity.end])
            {
                if (point != undefined)
                {
                    expectTrue(norm(point) > inside, each.partNumber ~ "'s hole cuts its bore or hub");
                    expectTrue(norm(point) < each.rootRadius, each.partNumber ~ "'s hole cuts its teeth");
                }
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
        expectEqual(steel.pocket != undefined, steel.teeth >= 46);
        expectEqual(steel.motionX != undefined, steel.teeth >= 52);
    }
}

export function testEngravingsAreReadFromTheirFaces()
{
    for (var each in eachGear())
    {
        for (var engraving in each.text)
        {
            // Read from outside the face it's on
            expectTolerantEquals(engravingNormal(engraving), engraving.z > 0 * inch ? Z_DIRECTION : -Z_DIRECTION);
        }
    }
}

export function testEngravingsAreOnTheirFaces()
{
    for (var each in eachGear())
    {
        for (var engraving in each.text)
        {
            // Just inside an end of its teeth or its hub
            const ends = gearEnds(each);
            const depth = min(mapArray([each.faceWidth / 2, -each.faceWidth / 2, ends.top, ends.bottom], function(end)
                    {
                        return abs(engraving.z - end);
                    }));
            expectTrue(depth < 0.004 * inch, each.partNumber ~ "'s " ~ engraving.text);
            expectTrue(engraving.radius < each.tipRadius, each.partNumber ~ "'s " ~ engraving.text);
        }
    }
}

export function testEngravingsSayWhatWCPsDo()
{
    // WCP-1717, a 14T gear meshing at a 16T's center distance
    const texts = mapArray(gear(GearBore.HEX_3_8, GearTeeth.T14_STEEL_CD16).text, function(engraving)
        {
            return engraving.text;
        });
    expectEqual(sort(texts, function(a, b)
            {
                return a < b ? -1 : 1;
            }), ["14T", "16T-CD", "20DP", "WCP"]);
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

export function testSectionedGearsAreTheirPitchsStandardSize()
{
    // A standard gear's outside diameter is (N + 2) / P; one thickened to mesh at another's center distance is larger
    for (var each in eachGear())
    {
        // REV's brass 550 pinion has a long addendum: 0.0035 in. over
        if (each.layers == undefined || match(each.name, ".*(Center Distance|C-C).*").hasMatch || each.partNumber == "REV-41-1660")
        {
            continue;
        }
        // Within 0.002 in.: REV's 12T NEO pinion is 0.0016 in. over
        expectTrue(abs(2 * each.tipRadius / inch - (each.teeth + 2) / each.diametralPitch) < 0.002, each.partNumber ~ "'s outside diameter");
    }
}

export function testGearsAreCutAtAStandardPressureAngle()
{
    for (var each in eachGear())
    {
        expectTrue(each.pressureAngle == 14.5 * degree || each.pressureAngle == 20 * degree, each.partNumber ~ "'s pressure angle");
    }
}

export function testSectionedGearsLayersStackFromEndToEnd()
{
    for (var each in eachGear())
    {
        if (each.layers == undefined)
        {
            continue;
        }
        // Each layer starts where the one below ends, from the gear's bottom to its top
        var at = each.bottom;
        for (var layer in each.layers)
        {
            expectTrue(abs(layer.bottom - at) < 0.01 * millimeter, each.partNumber ~ "'s layer at " ~ toString(layer.bottom));
            expectTrue(layer.top > layer.bottom, each.partNumber);
            expectTrue(LAYERS[layer.profile] != undefined, each.partNumber ~ "'s layer " ~ layer.profile);
            at = layer.top;
        }
        expectTrue(abs(at - each.top) < 0.01 * millimeter, each.partNumber ~ "'s top layer");
        // Its core is inside its roots, and its teeth inside its ends
        expectTrue(each.coreRadius < each.rootRadius, each.partNumber ~ "'s core");
        // To the 0.0001 in. they're measured to
        expectTrue(each.bottom <= -each.faceWidth / 2 + 1e-4 * inch && each.top >= each.faceWidth / 2 - 1e-4 * inch, each.partNumber ~ "'s teeth");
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
    expectEqual(wcp.appearance, color(222 / 255, 211 / 255, 181 / 255));
    const am = GEARS[GearVendor.AM][GearPitch.DP_20][GearBore.HEX_1_2];
    expectEqual(gearMaterial(am[GearTeeth.T40_ALUMINUM_POCKETED], GearVendor.AM).material, ALUMINUM);
    expectEqual(gearMaterial(am[GearTeeth.T40_STEEL], GearVendor.AM).appearance, ZINC_COATED_STEEL);
    const brass = GEARS[GearVendor.REV][GearPitch.DP_32][GearBore.RS550][GearTeeth.T12_BRASS];
    expectEqual(gearMaterial(brass, GearVendor.REV).appearance, BRASS_YELLOW);
}

export function testConesAreCutFromTheirFullerEnds()
{
    for (var each in eachGear())
    {
        for (var cone in each.cones ?? [])
        {
            // To the 0.0001 in. its ends are measured to
            expectTrue(cone.bottom < cone.top && cone.bottom >= each.bottom - 1e-4 * inch && cone.top <= each.top + 1e-4 * inch, each.partNumber ~ "'s cone is inside it");
            const section = coneSection(cone);
            // From the fuller end along the cone, and back across at the other end: to the fuller end's radius for a
            // hole, past it for a chamfer
            expectTolerantEquals(section[1][1], section[2][1]);
            expectTrue(cone.hole ? tolerantEquals(section[0][0], section[2][0]) : section[2][0] > section[0][0], each.partNumber ~ "'s cone");
            expectTrue(abs(section[1][0] - section[0][0]) > 0 * meter, each.partNumber ~ "'s cone is a cone");
            // A hole widens out from its fuller end, and a chamfer narrows in from its
            expectEqual(section[1][0] > section[0][0], cone.hole);
        }
    }
}

export function testAndyMarksHexBoresAreCountersunk()
{
    const gear = GEARS[GearVendor.AM][GearPitch.DP_20][GearBore.HEX_3_8][GearTeeth.T14_STEEL];
    const holes = filter(gear.cones, function(cone)
        {
            return cone.hole;
        });
    // Both ends, from 0.376 in. to 0.45 in. across
    expectEqual(size(holes), 2);
    for (var hole in holes)
    {
        expectTolerantEquals(roundToPrecision(2 * min(hole.bottomRadius, hole.topRadius) / inch, 3), 0.376);
        expectTolerantEquals(roundToPrecision(2 * max(hole.bottomRadius, hole.topRadius) / inch, 3), 0.45);
    }
}
