FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "sprockets/sprockets.fs", version : "");
import(path : "sprockets/sprocketCutouts.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");
import(path : "testing.fs", version : "");

// Every sprocket the set makes, through every level
function made(level is map) returns array
{
    var found = [];
    for (var _, entry in level)
    {
        found = append(found, entry.partNumber == undefined ? made(entry) : [entry]);
    }
    return concatenateArrays(found);
}

export function testOutsideDiametersAreWcpDrawings()
{
    // Web-#25 Plate Sprockets (HXL Bore).pdf and Web-#35 Plate Sprockets (HXL Bore).pdf, to 3 places
    expectTolerantEquals(roundToPrecision(ansiOutsideDiameter(ChainType.ANSI_25, 24) / inch, 3), 2.049);
    expectTolerantEquals(roundToPrecision(ansiOutsideDiameter(ChainType.ANSI_25, 84) / inch, 3), 6.831);
    expectTolerantEquals(roundToPrecision(ansiOutsideDiameter(ChainType.ANSI_35, 18) / inch, 3), 2.352);
    expectTolerantEquals(roundToPrecision(ansiOutsideDiameter(ChainType.ANSI_35, 84) / inch, 3), 10.247);
}

export function testToothFormMeasuresWcpModels()
{
    // WCP-1990's STEP file (24 teeth, #25): its seating curves' radius, and its topping curves' centers' radius and
    // angle from their rollers
    const form = ansiToothForm(ChainType.ANSI_25, 24);
    expectMatchesModel(form.seatRadius, 0.06682 * inch);
    expectTolerantEquals(roundToPrecision(norm(form.topping.center) / inch, 3), 0.951);
    expectTolerantEquals(roundToPrecision(atan2(form.topping.center[1], form.topping.center[0]) / degree, 1), 10.9);
    // WCP-2000's (18 teeth, #35): its seating curves' radius
    expectMatchesModel(ansiToothForm(ChainType.ANSI_35, 18).seatRadius, 0.102 * inch);
}

export function testToothFormIsTangentThroughEachSide()
{
    for (var chainType in [ChainType.ANSI_25, ChainType.ANSI_35])
    {
        for (var teeth in [9, 16, 84])
        {
            const form = ansiToothForm(chainType, teeth);
            // The working curve meets the seating curve, and the line meets both curves, at a right angle to their radii
            expectTolerantEquals(norm(form.seatEnd - form.center), form.seatRadius);
            expectTolerantEquals(norm(form.seatEnd - form.working.center), form.working.radius);
            const line = form.topping.start - form.working.end;
            expectTolerantEquals(dot(line, form.working.end - form.working.center) / meter ^ 2, 0);
            expectTolerantEquals(dot(line, form.topping.start - form.topping.center) / meter ^ 2, 0);
            expectTolerantEquals(norm(form.topping.end - form.topping.center), form.topping.radius);
            expectTrue(form.tipRadius <= ansiOutsideDiameter(chainType, teeth) / 2 + TOLERANCE.zeroLength * meter, "The tips are inside the outside diameter");
        }
    }
}

export function testEverySprocketHasItsProperties()
{
    const sprockets = made(SPROCKETS);
    expectEqual(size(sprockets), 160);
    const vendors = ["West Coast Products", "AndyMark", "REV Robotics", "The Thrifty Bot"];
    for (var sprocket in sprockets)
    {
        expectTrue(isIn(sprocket.vendor, vendors), "Each sprocket's vendor is one of FRCDesignLib's");
        expectTrue(sprocket.name is string && sprocket.partNumber is string, "Each sprocket has a name and part number");
    }
}

export function testHubsAreInsideTheTeethsRoots()
{
    for (var sprocket in made(SPROCKETS))
    {
        const form = ansiToothForm(sprocket.chainType, sprocket.teeth);
        for (var hub in sprocket.hubs == undefined ? [] : sprocket.hubs)
        {
            expectTrue(hub.diameter / 2 < norm(form.seat), sprocket.partNumber ~ "'s hub is inside its teeth's roots");
        }
    }
}

export function testWindowIsBetweenItsCirclesAndSpokes()
{
    const section = windowSection({
                "inner" : 1.25 * inch,
                "outer" : 2.0602 * inch,
                "spoke" : 0.8 * inch,
                "innerFillet" : 0.1875 * inch,
                "outerFillet" : 0.1875 * inch
            });
    const spoke = vector(-sin(30 * degree), cos(30 * degree));
    for (var segment in section)
    {
        for (var point in [segment.start, segment.end])
        {
            expectTrue(norm(point) > 1.2499 * inch && norm(point) < 2.0603 * inch, "The window is between its circles");
            expectTrue(dot(vector(point[0], abs(point[1])), spoke) < -0.3999 * inch, "The window is clear of its spokes");
        }
    }
}
