FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "gears/gears.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
import(path : "core/bore.fs", version : "");
import(path : "testing.fs", version : "");

function eachGear() returns array
{
    var gears = [];
    for (var vendor, bores in GEARS)
    {
        for (var bore, teeth in bores)
        {
            for (var option, materials in teeth)
            {
                for (var material, gear in materials)
                {
                    gears = append(gears, gear);
                }
            }
        }
    }
    return gears;
}

function gear(bore is GearBore, teeth is GearTeeth, material is GearMaterial) returns map
{
    return GEARS[GearVendor.WCP][bore][teeth][material];
}

export function testStandardGearsOutsideDiametersAreTheirDrawings()
{
    // WCP's drawings: a standard 20 DP gear's outside diameter is (N + 2) / 20 in., to 3 places
    for (var each in eachGear())
    {
        if (match(each.name, ".*(Center Distance|CD).*").hasMatch)
        {
            continue;
        }
        expectTolerantEquals(roundToPrecision(2 * each.tipRadius / inch, 3), (each.teeth + 2) / 20);
    }
}

export function testCenterDistanceGearsOutsideDiametersAreTheirDrawings()
{
    // Web-Steel SplineXS Pinions.pdf and Web-20DP Pitch Shifted Gears.pdf
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.SPLINE_XS, GearTeeth.T8_CD10, GearMaterial.STEEL).tipRadius / inch, 3), 0.578);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.SPLINE_XS, GearTeeth.T10_CD12, GearMaterial.STEEL).tipRadius / inch, 3), 0.687);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.HEX_3_8, GearTeeth.T14_CD16, GearMaterial.STEEL).tipRadius / inch, 3), 0.902);
    expectTolerantEquals(roundToPrecision(2 * gear(GearBore.HEX_3_8, GearTeeth.T16_CD18, GearMaterial.ALUMINUM).tipRadius / inch, 3), 1.0);
}

export function testEveryGearsTeethFitBetweenTheirRootsAndTips()
{
    for (var each in eachGear())
    {
        const form = wcpGearForm(each);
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
    const pocketed = gear(GearBore.HEX_1_2, GearTeeth.T30_POCKETED, GearMaterial.STEEL);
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
    for (var option, materials in GEARS[GearVendor.WCP][GearBore.HXL])
    {
        const steel = materials[GearMaterial.STEEL];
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
            const ends = [each.faceWidth / 2, (each.hubLength ?? each.faceWidth) / 2];
            const depth = min(mapArray(ends, function(end)
                    {
                        return abs(abs(engraving.z) - end);
                    }));
            expectTrue(depth < 0.004 * inch, each.partNumber ~ "'s " ~ engraving.text);
            expectTrue(engraving.radius < each.tipRadius, each.partNumber ~ "'s " ~ engraving.text);
        }
    }
}

export function testEngravingsSayWhatWCPsDo()
{
    // WCP-1717, a 14T gear meshing at a 16T's center distance
    const texts = mapArray(gear(GearBore.HEX_3_8, GearTeeth.T14_CD16, GearMaterial.STEEL).text, function(engraving)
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
    const bore = gearBore(GearBore.SPLINE_XS, gear(GearBore.SPLINE_XS, GearTeeth.T12, GearMaterial.STEEL));
    expectEqual(bore.shape, BoreShape.SPLINE);
    expectEqual(bore.fit, Fit.CLOSE);
    const rounded = gearBore(GearBore.HEX_1_2, gear(GearBore.HEX_1_2, GearTeeth.T16_ROUNDED, GearMaterial.STEEL));
    expectTolerantEquals(rounded.across, 0.502 * inch);
    expectTolerantEquals(rounded.roundedDiameter, 0.543 * inch);
}
