FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "wheels/wheelGeometry.fs", version : "");
import(path : "testing.fs", version : "");

// WCP's 3 in, 6 spoke flex wheel's windows (WCP-1073)
const WINDOW = { "count" : 6, "inner" : 15.9 * millimeter, "outer" : 33.1 * millimeter, "spoke" : 5 * millimeter, "innerFillet" : 6.35 * millimeter,
        "outerFillet" : 3.18 * millimeter };

function radius(x is number, y is number) returns number
{
    return sqrt(x ^ 2 + y ^ 2);
}

// How far a point is from the line through the origin at `angle`
function offset(x is number, y is number, angle is ValueWithUnits) returns number
{
    return abs(y * cos(angle) - x * sin(angle));
}

export function testWindowArcsLieOnTheHubAndRim()
{
    const section = windowSection(WINDOW);
    expectEqual(size(section), 8);
    for (var arc in [[section[0], 15.9], [section[2], 33.1]])
    {
        for (var k in [1, 3, 5])
        {
            expectTolerantEquals(radius(arc[0][k], arc[0][k + 1]), arc[1]);
        }
    }
}

export function testWindowSidesAreHalfASpokeFromTheSpokes()
{
    const section = windowSection(WINDOW);
    for (var k in [1, 3])
    {
        expectTolerantEquals(offset(section[1][k], section[1][k + 1], 30 * degree), 2.5);
        expectTolerantEquals(offset(section[3][k], section[3][k + 1], -30 * degree), 2.5);
    }
}

export function testUnfilletedWindowsHaveSharpCorners()
{
    const section = windowSection(mergeMaps(WINDOW, { "innerFillet" : 0 * meter, "outerFillet" : 0 * meter }));
    expectEqual(size(section), 4);
    // The hub's arc ends where the side starts
    expectTolerantEquals(vector(section[0][5], section[0][6]), vector(section[1][1], section[1][2]));
}

export function testWindowsTooNarrowForTheirFilletsAreRefused()
{
    expectContains(expectThrows(function()
            {
                windowSection(mergeMaps(WINDOW, { "spoke" : 20 * millimeter }));
            }), "too narrow");
}

export function testHexSectionIsAcrossItsFlats()
{
    const section = hexSection(23 * millimeter, 10 * millimeter, 30 * degree);
    expectEqual(size(section), 6);
    // Turned 30 degrees, a flat faces the axis
    expectTolerantEquals(section[2][1], 18);
    expectTolerantEquals(section[2][3], 18);
}
