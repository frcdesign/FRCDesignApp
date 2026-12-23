FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockPlanetaries/blockPlanetaries.fs", version : "");
import(path : "testing.fs", version : "");

export function testInsetPolygonMovesEverySideIn()
{
    const square = [vector(1, -1) * inch, vector(1, 1) * inch, vector(-1, 1) * inch, vector(-1, -1) * inch];
    for (var i, point in insetPolygon(square, 0.25 * inch))
    {
        expectTolerantEquals(point, square[i] * 0.75);
    }
}

export function testMaxOutlineIsTheSameTurnedHalfWayRound()
{
    const outline = maxOutline();
    expectEqual(size(outline), 12);
    for (var i = 0; i < 6; i += 1)
    {
        expectTolerantEquals(outline[i + 6], -outline[i]);
    }
}

export function testHexagonIsItsSizeAcrossFlats()
{
    const corners = hexagon(0.5 * inch);
    expectEqual(size(corners), 6);
    expectTolerantEquals(corners[1][1] - corners[4][1], 0.5 * inch);
}

export function testAdapterPlates()
{
    const square = MAX_INPUT_KITS[MaxPlanetaryInput.MOTOR_775_550].adapter;
    expectEqual(size(adapterOutline(square)), 4);
    const x44 = adapterOutline(MAX_INPUT_KITS[MaxPlanetaryInput.X44_MINION].adapter);
    expectEqual(size(x44), 8);
    expectTolerantEquals(x44[1], vector(1.0784, 0.47) * inch);
    expectTolerantEquals(x44[2], vector(0.7073, 1) * inch);
}
