FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** SWYFT's CANnect V2, in millimeters, from its STEP files and photographs. */

const DARK = STANDARD_COLORS[StandardColor.DARK_BLACK];
const BOARD_BLUE = color(0.06, 0.24, 0.36);
const LEVER_ORANGE = color(1, 0.42, 0.05);

// Its board's face, and its jacks' and terminals' tops
const BOARD = 6.05;
const JACK_TOP = 18.9;
const TERMINAL_HEIGHT = 10.65;
const TERMINAL_PITCH = 3.81;
// What a block of terminals has past its last wire
const TERMINAL_END = 1.3;

/** Its housing, `x` by 32.5, with its board in it and the screws that hold it at `screws`. */
function buildBoard(context is Context, id is Id, x is number, screws is array)
{
    buildPiece(context, id + "housing", WHITE, [[prism(Z_DIRECTION, 0, BOARD - 0.05, [roundedRectangle([-x / 2, -16.25], [x / 2, 16.25], 5)])]], millimeter);
    buildPiece(context, id + "board", BOARD_BLUE, [[prism(Z_DIRECTION, BOARD - 1, BOARD, [roundedRectangle([1 - x / 2, -15.25], [x / 2 - 1, 15.25], 4)])]], millimeter);
    const crossed = mapArray(screws, at => mapArray([
                        [-1.1, -0.25], [-0.25, -0.25], [-0.25, -1.1], [0.25, -1.1], [0.25, -0.25], [1.1, -0.25],
                        [1.1, 0.25], [0.25, 0.25], [0.25, 1.1], [-0.25, 1.1], [-0.25, 0.25], [-1.1, 0.25]
                    ], point => [at[0] + point[0], at[1] + point[1]]));
    buildPiece(context, id + "screws", DARK, [[prism(Z_DIRECTION, BOARD - 0.5, BOARD + 1.6, mapArray(screws, at => circle(at, 3.9)))],
                [prism(Z_DIRECTION, BOARD + 0.6, BOARD + 3, crossed)]], millimeter);
}

/** Its shielded cable's jack, opening `out` from `at`, its latch up. */
function buildJack(context is Context, id is Id, at is array, out is Vector)
{
    const bottom = BOARD - 0.1;
    buildRj45(context, id, portAt([at[0], at[1], (bottom + JACK_TOP) / 2], cross(Z_DIRECTION, out) * -1, out), RJ45_WIDTH, JACK_TOP - bottom, DARK, 0);
}

/** A block of lever terminals for `wires` wires, the middle of its face at `at`, its wires leaving `out`. */
function buildLeverTerminals(context is Context, id is Id, at is array, out is Vector, wires is number)
{
    const half = (wires * TERMINAL_PITCH + TERMINAL_END) / 2;
    const across = mapArray(range(0, wires - 1), i => (i + 0.5) * TERMINAL_PITCH - half);
    buildPiece(context, id + "block", STANDARD_COLORS[StandardColor.DARK_GREY], [
                [prism(X_DIRECTION, -half, half, [[[-0.1, -12.5], [-0.1, 0], [7.8, 0], [TERMINAL_HEIGHT - 0.3, -3.3], [TERMINAL_HEIGHT - 0.3, -12.5]]])],
                [prism(Z_DIRECTION, -3, 1, mapArray(across, x => rectangle([x - 1.1, 4], [x + 1.1, 6.8])))]
            ], millimeter);
    buildPiece(context, id + "holes", DARK, [[prism(Z_DIRECTION, -4, -2.6, mapArray(across, x => rectangle([x - 1.3, 3.8], [x + 1.3, 7])))]], millimeter);
    buildPiece(context, id + "levers", LEVER_ORANGE, [mapArray(across, x => prism(X_DIRECTION, x - 1.35, x + 1.35, [[
                                [9, -9.1], [TERMINAL_HEIGHT, -9.1], [TERMINAL_HEIGHT, -3.2], [10.2, -0.4], [9, -0.4], [8.6, -3.5]
                            ]]))], millimeter);
    movePort(context, id, portAt([at[0], at[1], BOARD], cross(Z_DIRECTION, out), out));
}

/** What's soldered to its board flat, each [x, y, width, height]. */
function buildChips(context is Context, id is Id, chips is array)
{
    buildPiece(context, id, LIGHT_GRAY, [[prism(Z_DIRECTION, BOARD - 0.2, BOARD + 0.5, mapArray(chips, chip => rectangle([chip[0] - chip[2] / 2, chip[1] - chip[3] / 2], [chip[0] + chip[2] / 2, chip[1] + chip[3] / 2])))]], millimeter);
}

/** The Direct: a jack at each end, and its termination switch beside its power terminals, at +Y. */
export const buildCannectDirect = function(context is Context, id is Id)
    {
        buildBoard(context, id, 70.5, grid([-31.75, 31.75], [-10.75, 10.75]));
        buildJack(context, id + "in", [-33.9, 0], -X_DIRECTION);
        buildJack(context, id + "out", [33.9, 0], X_DIRECTION);
        buildLeverTerminals(context, id + "front1", [-8.4, -12.85], -Y_DIRECTION, 4);
        buildLeverTerminals(context, id + "front2", [8.6, -12.85], -Y_DIRECTION, 4);
        buildLeverTerminals(context, id + "back1", [-8.4, 12.85], Y_DIRECTION, 4);
        buildLeverTerminals(context, id + "power", [4.77, 12.85], Y_DIRECTION, 2);
        buildPiece(context, id + "switch", DARK, [[
                    prism(Z_DIRECTION, BOARD - 0.2, BOARD + 3, [rectangle([13.1, 3.4], [16.5, 12.1])]),
                    prism(Z_DIRECTION, BOARD + 2, BOARD + 7.4, [rectangle([14.1, 7.5], [15.5, 9.3])])
                ]], millimeter);
        buildChips(context, id + "chips", [[15.7, 1.25, 2, 1.2], [11.7, 1.25, 2, 1.2], [10.75, 6.7, 1.2, 2], [11.5, 13.75, 2, 1.2]]);
    };

/** The Inject: a jack toward -X, and its terminals toward +X. */
export const buildCannectInject = function(context is Context, id is Id)
    {
        buildBoard(context, id, 36.5, grid([-13.75, 13.75], [-12.25, 12.25]));
        buildJack(context, id + "jack", [-17, -0.25], -X_DIRECTION);
        buildLeverTerminals(context, id + "terminals", [15.3, -0.15], X_DIRECTION, 4);
        buildChips(context, id + "chips", [[0.65, -3.95, 1.2, 2], [0.65, 0.35, 1.25, 2]]);
    };
