FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * The connectors wires join by, in millimeters. Each is one half, its body up +Z from where the two meet, its wires
 * leaving the end. Measured from the Kraken X60's powerpole board (WCP-1380) in FRCDesignLib, whose blocks
 * blockMotor.fs builds.
 */

const RED = STANDARD_COLORS[StandardColor.RED];

/** A red and a black Powerpole PP45 housing, side by side. Each one's tongue goes in the other half's hood. */
export const buildPowerpolePair = function(context is Context, id is Id)
    {
        buildPowerpole(context, id + "red", RED, 3.96, 3.95);
        buildPowerpole(context, id + "black", BLACK, -3.96, 3.9);
    };

// `side` is half its height, a little different in each, as faces that line up would unite and share a color
function buildPowerpole(context is Context, id is Id, color is Color, x is number, side is number)
{
    buildPiece(context, id, color, [[
                    prism(Z_DIRECTION, 3.96, 16.65 + side, [rectangle([x - 4, -side], [x + 4, side])]),
                    prism(Z_DIRECTION, -3.9, 4, [rectangle([x - 2.9, -2.7], [x + 2.9, -0.05])]),
                    prism(Z_DIRECTION, -3.9, 4, [rectangle([x - 3.95, 0.05], [x + 3.95, side])])
                ], [
                    prism(Z_DIRECTION, -4, 3.96, [rectangle([x - 2.95, 0], [x + 2.95, 3.1])])
                ]], millimeter);
}

/** A 2-pin Molex SL, as big as the board's. */
export const buildMolexSl = function(context is Context, id is Id)
    {
        buildPiece(context, id + "housing", BLACK, [[prism(Z_DIRECTION, 0, 11.7, [rectangle([-3.7, -2.65], [3.7, 2.65])])]], millimeter);
    };

/** Ferrules Direct's LBF410. */
export const buildLug10 = function(context is Context, id is Id)
    {
        buildLug(context, id, 5.6, 6.4);
    };

/** Ferrules Direct's LBF414. */
export const buildLug14 = function(context is Context, id is Id)
    {
        buildLug(context, id, 7.1, 8.4);
    };

/**
 * A 90 degree lug for 4 AWG, from its page and drawing: its tongue on the XY plane with its `hole` at the origin, `end`
 * from its end, and its barrel up +Z. TODO: the tongue's 2 mm, its length and the bend's 6 mm are scaled off.
 */
function buildLug(context is Context, id is Id, hole is number, end is number)
{
    const barrel = [14, 0];
    buildPiece(context, id + "lug", MEDIUM_GRAY, [[
                    prism(Z_DIRECTION, 0, 2, [rectangle([-end, -6.85], [11, 6.85])]),
                    prism(Z_DIRECTION, 0, 28.9, [circle(barrel, 9.1)])
                ], [
                    prism(Z_DIRECTION, -1, 3, [circle([0, 0], hole)]),
                    prism(Z_DIRECTION, 8, 30, [circle(barrel, 7.1)])
                ]], millimeter);
}

/** Ferrules Direct's LB410. */
export const buildStraightLug10 = function(context is Context, id is Id)
    {
        buildStraightLug(context, id, 5.5, 6.4, 41.9);
    };

/** Ferrules Direct's LB414. */
export const buildStraightLug14 = function(context is Context, id is Id)
    {
        buildStraightLug(context, id, 7.1, 8.4, 45.1);
    };

/**
 * A straight lug for 4 AWG, from its page: its tongue on the XY plane with its `hole` at the origin, `end` from its end
 * as on the 90 degree lugs, and its barrel along +X. `length` is all of it. TODO: the neck between them is assumed.
 */
function buildStraightLug(context is Context, id is Id, hole is number, end is number, length is number)
{
    const tip = length - end;
    buildPiece(context, id + "lug", MEDIUM_GRAY, [[
                    prism(Z_DIRECTION, 0, 1.8, [rectangle([-end, -6.85], [tip - 26.7, 6.85])]),
                    prism(Z_DIRECTION, 0, 4.55, [rectangle([tip - 27.7, -4.5], [tip - 21.8, 4.5])]),
                    prism(X_DIRECTION, tip - 22.8, tip, [circle([0, 4.55], 9.1)])
                ], [
                    prism(Z_DIRECTION, -1, 3, [circle([0, 0], hole)]),
                    prism(X_DIRECTION, tip - 20.8, tip + 1, [circle([0, 4.55], 7.1)])
                ]], millimeter);
}
