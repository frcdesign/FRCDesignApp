FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "sprockets/sprockets.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");
import(path : "core/sketchData.fs", version : "");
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

export function testEverySprocketHasItsPropertiesAndAWayToEngrave()
{
    const sprockets = made(SPROCKETS);
    expectEqual(size(sprockets), 188);
    const vendors = ["West Coast Products", "AndyMark", "REV Robotics", "VEX Robotics", "The Thrifty Bot"];
    for (var sprocket in sprockets)
    {
        expectTrue(isIn(sprocket.vendor, vendors), "Each sprocket's vendor is one of FRCDesignLib's");
        expectTrue(sprocket.name is string && sprocket.partNumber is string, "Each sprocket has a name and part number");
        if (sprocket.text != undefined)
        {
            for (var letter in sprocket.text.letters)
            {
                expectTrue(SPROCKET_GLYPHS[letter[0]] is SketchDataArray, "Each letter has an outline");
            }
        }
    }
}

export function testLettersAreUprightAtTheirAngle()
{
    // A letter centered at the top stays as drawn, but scaled and raised; one on +X is turned a quarter turn clockwise
    const top = letterSketchData("T", 90 * degree, 1 * inch, 0.1 * inch);
    const right = letterSketchData("T", 0 * degree, 1 * inch, 0.1 * inch);
    for (var i, entity in SPROCKET_GLYPHS["T"])
    {
        expectTolerantEquals(top[i].start, vector(entity.start[0] * 0.1, 1 * inch + entity.start[1] * 0.1));
        expectTolerantEquals(right[i].start, vector(top[i].start[1], -top[i].start[0]));
    }
}
