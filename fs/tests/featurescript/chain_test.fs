FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "chain/robotChain.fs", version : "");
import(path : "core/loop.fs", version : "");
import(path : "testing.fs", version : "");

export function testSprocketPitchDiameters()
{
    // Published #25 pitch diameters, to 4 places
    expectTolerantEquals(roundToPrecision(2 * getSprocketRadius(0.25 * inch, 16) / inch, 4), 1.2815);
    expectTolerantEquals(roundToPrecision(2 * getSprocketRadius(0.25 * inch, 22) / inch, 4), 1.7567);
    // and #35's, published as 1.8036: 1.80365 rounded down
    expectTolerantEquals(roundToPrecision(2 * getSprocketRadius(0.375 * inch, 15) / inch, 4), 1.8037);
}

export function testChainInfo()
{
    expectEqual(getChainInfo(ChainType.ANSI_25).pitch, 0.25 * inch);
    expectEqual(getChainInfo(ChainType.ANSI_35).pitch, 0.375 * inch);
    expectEqual(getChainTypeName(ChainType.ANSI_35), "#35");
    expectEqual(getChainInfo(ChainType.ISO_05B).pitch, 8 * millimeter);
    expectEqual(getChainTypeName(ChainType.ANSI_25H), "#25H");
    // #25H is wider than #25, over its thicker plates
    expectTrue(getChainInfo(ChainType.ANSI_25H).width > getChainInfo(ChainType.ANSI_25).width, "#25H should be wider than #25");
}

export function testSameSprockets()
{
    // #25H runs on #25's sprockets
    expectTrue(sameSprockets(ChainType.ANSI_25, ChainType.ANSI_25H), "#25 sprockets should fit #25H chain");
    expectTrue(sameSprockets(ChainType.ANSI_35, ChainType.ANSI_35), "a chain's sprockets should fit it");
    expectTrue(!sameSprockets(ChainType.ANSI_25, ChainType.ANSI_35), "#25 sprockets shouldn't fit #35 chain");
}

export function testFlipManipulatorSwapsSide()
{
    const definition = {
            "sprockets" : [{ "chainSide" : ChainSide.INSIDE }, { "chainSide" : ChainSide.INSIDE }],
            "startOffset" : false
        };
    const flipped = robotChainManipulatorChange(newContext(), definition, { "chainSideFlipManipulator.1" : { "flipped" : true } });
    expectEqual(flipped.sprockets[0].chainSide, ChainSide.INSIDE);
    expectEqual(flipped.sprockets[1].chainSide, ChainSide.OUTSIDE);
}

export function testPitchCircleTeeth()
{
    expectTolerantEquals(pitchCircleTeeth(0.25 * inch, getSprocketRadius(0.25 * inch, 22)), 22);
    expectEqual(pitchCircleTeeth(0.25 * inch, 0.1 * inch), undefined);
}

// Two 1 in circles 10 in apart, counter clockwise: the path runs along y = -1 in from the first to the second
function twoCircles() returns array
{
    return [
            { "location" : vector(0, 0) * inch, "radius" : 1 * inch, "flipped" : false } as BoundaryCircle,
            { "location" : vector(10, 0) * inch, "radius" : 1 * inch, "flipped" : false } as BoundaryCircle
        ];
}

export function testTensionerSpanFromStart()
{
    const span = tensionerSpan(twoCircles(), true, 0, false, 2 * inch);
    expectTolerantEquals(norm(span.base - vector(0, -1) * inch), 0 * inch);
    expectTolerantEquals(norm(span.along - vector(1, 0)), 0);
    expectTolerantEquals(span.spanLength, 10 * inch);
    expectTolerantEquals(span.travel, 8 * inch);
}

export function testTensionerSpanFromEnd()
{
    // From the second span's end: it runs back along y = 1 in, from the second circle to the first
    const span = tensionerSpan(twoCircles(), true, 1, true, 2 * inch);
    expectTolerantEquals(norm(span.base - vector(0, 1) * inch), 0 * inch);
    expectTolerantEquals(norm(span.along - vector(1, 0)), 0);
    expectTolerantEquals(span.travel, 8 * inch);
}

export function testTensionerLongerThanSpan()
{
    expectTolerantEquals(tensionerSpan(twoCircles(), true, 0, false, 12 * inch).travel, -2 * inch);
}

export function testTensionerTurnDirection()
{
    const circles = twoCircles();
    // The bottom of the loop moving toward +x turns both circles counter clockwise
    expectEqual(tensionerTurnDirection(circles[0], true, false), 1);
    expectEqual(tensionerTurnDirection(circles[0], true, true), -1);
    expectEqual(tensionerTurnDirection(circles[0], false, false), -1);
    var outside = circles[1];
    outside.flipped = true;
    expectEqual(tensionerTurnDirection(outside, true, false), -1);
}

export function testChainTravelAngle()
{
    // Its circumference turns it once
    const circle = { "location" : vector(0, 0) * inch, "radius" : 2 * inch, "flipped" : false } as BoundaryCircle;
    expectTolerantEquals(chainTravelAngle(circle, 4 * PI * inch), 360 * degree);
    expectTolerantEquals(chainTravelAngle(circle, 1 * inch), 0.5 * radian);
}

export function testTensionerEndManipulator()
{
    const definition = { "tensionerOppositeEnd" : false, "startOffset" : false };
    expectEqual(robotChainManipulatorChange(newContext(), definition, { "tensionerEndManipulator" : { "flipped" : true } }).tensionerOppositeEnd, true);
    expectEqual(robotChainManipulatorChange(newContext(), { "tensionerOppositeEnd" : true, "startOffset" : false },
                { "tensionerEndManipulator" : { "flipped" : false } }).tensionerOppositeEnd, false);
}
