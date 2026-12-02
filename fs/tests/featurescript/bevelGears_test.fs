FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "bevelGears/bevelGears.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
import(path : "testing.fs", version : "");

function eachGear() returns array
{
    var gears = [];
    for (var vendor, bores in BEVEL_GEARS)
    {
        for (var bore, teeth in bores)
        {
            for (var option, gear in teeth)
            {
                gears = append(gears, gear);
            }
        }
    }
    return gears;
}

function pitchAngle(gear is map) returns ValueWithUnits
{
    return bevelCones(gear.module, gear.teeth, gear.mateTeeth, 90 * degree).pitchAngle;
}

export function testPairsTeethAddUpToTheCircularPitch()
{
    // Each pair's teeth, as thick as their gaps on their pitch cone but for a little backlash (to within what's measured)
    var pairs = 0;
    for (var each in eachGear())
    {
        for (var mate in eachGear())
        {
            if (mate.vendor != each.vendor || mate.teeth != each.mateTeeth || mate.mateTeeth != each.teeth ||
                !tolerantEquals(mate.module, each.module))
            {
                continue;
            }
            const backlash = PI * each.module - each.thickness - mate.thickness;
            expectTrue(backlash > -0.002 * inch && backlash < 0.01 * inch, each.partNumber ~ " and " ~ mate.partNumber ~ "'s backlash");
            pairs += 1;
        }
    }
    expectTrue(pairs > 0, "Found no pairs");
}

export function testRootsPitchConesAndTipsAreInOrder()
{
    for (var each in eachGear())
    {
        expectTrue(each.rootAngle < pitchAngle(each), each.partNumber ~ "'s roots are below its pitch cone");
        expectTrue(pitchAngle(each) < each.tipAngle, each.partNumber ~ "'s tips are above its pitch cone");
    }
}

export function testPairsShareAPressureAngle()
{
    // Most are drawn at 20 degrees; The Thrifty Bot's flanks fit 16.25 best, and AndyMark's miters 18.75. A pair's agree
    for (var each in eachGear())
    {
        expectTrue(each.pressureAngle > 15 * degree && each.pressureAngle < 22 * degree, each.partNumber ~ "'s pressure angle");
        for (var mate in eachGear())
        {
            if (mate.vendor == each.vendor && mate.teeth == each.mateTeeth && mate.mateTeeth == each.teeth && tolerantEquals(mate.module, each.module))
            {
                expectTrue(abs(mate.pressureAngle - each.pressureAngle) < 1 * degree, each.partNumber ~ " and " ~ mate.partNumber ~ "'s pressure angles");
            }
        }
    }
}

export function testEveryGearsTeethFitBetweenTheirRootsAndTips()
{
    for (var each in eachGear())
    {
        const form = bevelGearForm(each);
        // Each tooth is thicker at its base than its tip, and its tip isn't a point
        const tip = toothHalfAngle(form, form.tipRadius);
        expectTrue(tip > 0 * degree, each.partNumber ~ "'s teeth come to a point");
        expectTrue(toothHalfAngle(form, max(form.baseRadius, form.rootRadius)) > tip, each.partNumber ~ "'s teeth widen out");
        // Its roots, and the fillets in them, fit between its teeth
        gearRoot(form);
        expectTrue(form.rootRadius < form.pitchRadius && form.pitchRadius < form.tipRadius, each.partNumber ~ "'s pitch circle");
    }
}

export function testGapsRunFromBehindTheirBacksToInFrontOfTheirApexes()
{
    for (var each in eachGear())
    {
        expectTrue(each.gapReach[0] > 0 && each.gapReach[0] < 1, each.partNumber ~ "'s gaps end before its apex");
        expectTrue(each.gapReach[1] > 0.95 && each.gapReach[1] < 1.1, each.partNumber ~ "'s gaps end at its back cone");
    }
}

export function testOutlinesStandOnTheirBacksAroundTheAxis()
{
    for (var each in eachGear())
    {
        for (var outline in [each.outline, each.gapOutline])
        {
            const rs = mapArray(outline, point => point[0]);
            const zs = mapArray(outline, point => point[1]);
            expectTolerantEquals(min(zs), 0);
            expectTolerantEquals(min(rs), 0);
            // Its apex is above it
            expectTrue(max(zs) * inch < each.apex, each.partNumber ~ "'s apex is above it");
        }
        // Its gaps are cut into it: through a gap, it's no wider than through a tooth
        expectTrue(max(mapArray(each.gapOutline, point => point[0])) <= max(mapArray(each.outline, point => point[0])) + 1e-4,
            each.partNumber ~ "'s gaps are inside its teeth");
    }
}

export function testLayersAreInsideTheGear()
{
    for (var each in eachGear())
    {
        const top = max(mapArray(each.outline, point => point[1])) * inch;
        var below = 0 * inch;
        for (var layer in each.layers)
        {
            expectTrue(layer.bottom >= below - 1e-5 * inch && layer.top > layer.bottom, each.partNumber ~ "'s layers are in order");
            expectTrue(layer.top <= top + 1e-5 * inch, each.partNumber ~ "'s layers are inside it");
            expectTrue(size(layer.loops) > 0, each.partNumber ~ "'s layers cut something");
            below = layer.top;
        }
        // Everything has a bore
        expectTrue(size(each.layers) > 0, each.partNumber ~ " has a bore");
    }
}

export function testChamfersAreConesAboutTheBore()
{
    var found = 0;
    for (var each in eachGear())
    {
        const top = max(mapArray(each.outline, point => point[1]));
        for (var ends in each.chamfers)
        {
            expectTrue(ends[0][1] < ends[1][1] && ends[0][1] > -1e-4 && ends[1][1] < top + 1e-4, each.partNumber ~ "'s chamfers run up it");
            expectTrue(ends[0][0] > 0 && ends[1][0] > 0 && abs(ends[1][0] - ends[0][0]) > 1e-3, each.partNumber ~ "'s chamfers are cones");
            found += 1;
        }
    }
    // AndyMark's miter gear's hex bore is countersunk
    expectTrue(found > 0, "Found no chamfers");
}
