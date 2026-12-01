FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "chain/robotChain.fs", version : "");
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
