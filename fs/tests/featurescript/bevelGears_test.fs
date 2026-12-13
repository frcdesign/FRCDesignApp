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

/** How far its bore reaches out from its axis: a hex's corners, a circle, both or, if rounded, what both enclose, and a key. */
function boreReach(bore is map) returns ValueWithUnits
{
    var reach = 0 * inch;
    if (bore.rounded == true)
    {
        reach = min(bore.across / sqrt(3), bore.diameter / 2);
    }
    else
    {
        if (bore.across != undefined)
        {
            reach = max(reach, bore.across / sqrt(3));
        }
        if (bore.diameter != undefined)
        {
            reach = max(reach, bore.diameter / 2);
        }
    }
    if (bore.key != undefined)
    {
        reach = max(reach, bore.key.reach);
    }
    return reach;
}

export function testTeethStandOnTheirBacksBelowTheirApex()
{
    for (var each in eachGear())
    {
        expectTrue(each.back >= 0 * inch && each.back < each.top && each.top < each.apex, each.partNumber ~ "'s back, top and apex are in order");
        // Its tips' cone is through its apex, or WCP's, a little below it and steeper
        expectTrue(each.tipApex > each.apex - 0.05 * inch && each.tipApex < each.apex + 1e-3 * inch, each.partNumber ~ "'s tips' apex");
        expectTrue(abs(each.tipConeAngle - each.tipAngle) < 1.1 * degree, each.partNumber ~ "'s tips' cone");
        expectTrue(each.heel > 0 * inch && (each.toe == undefined || (each.toe > 0 * inch && each.toe < each.heel)),
            each.partNumber ~ "'s teeth run from its toe to its heel");
        for (var chamfer in [each.heelChamfer, each.toeChamfer])
        {
            if (chamfer != undefined)
            {
                expectTrue(chamfer[0] > 0 * inch && chamfer[1] > 0 * inch && chamfer[0] < 0.05 * inch && chamfer[1] < 0.05 * inch,
                    each.partNumber ~ "'s teeth's ends are chamfered");
            }
        }
    }
}

export function testHubsBoresAndHolesAreInsideTheGear()
{
    for (var each in eachGear())
    {
        const bore = boreReach(each.bore);
        expectTrue(bore > 0 * inch, each.partNumber ~ " has a bore");
        for (var hub in each.hubs)
        {
            expectTrue(hub.bottom >= 0 * inch && hub.bottom < hub.top && hub.top <= each.top, each.partNumber ~ "'s hubs are inside it");
            expectTrue(hub.radius > bore, each.partNumber ~ "'s hubs are round its bore");
        }
        for (var recess in each.recesses)
        {
            expectTrue(recess.bottom > each.back && recess.bottom < each.top && recess.radius > bore, each.partNumber ~ "'s recesses are inside it");
        }
        for (var counterbore in each.counterbores)
        {
            expectTrue(counterbore.bottom > 0 * inch && counterbore.bottom < each.top && counterbore.diameter / 2 > bore,
                each.partNumber ~ "'s counterbores are round its bore");
        }
        if (each.holes != undefined)
        {
            expectTrue(each.holes.bottom >= 0 * inch && each.holes.bottom < each.top, each.partNumber ~ "'s holes are inside it");
            for (var circle in each.holes.circles)
            {
                expectTrue(circle.count > 0 && circle.radius - circle.diameter / 2 > bore, each.partNumber ~ "'s holes are clear of its bore");
            }
        }
    }
}

export function testChamfersAreConesAboutTheBore()
{
    var found = 0;
    for (var each in eachGear())
    {
        const top = each.top / inch;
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
