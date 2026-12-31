FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/connectors.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
KrakenLogo::import(path : "motors/krakenX44Logo.png", version : "");
KrakenLabel::import(path : "motors/krakenX44Label.png", version : "");
TalonFx::import(path : "motors/krakenX44Talon.png", version : "");
PowerpoleBoard::import(path : "motors/krakenX44Board.png", version : "");
Cover::import(path : "motors/krakenX44Cover.png", version : "");

/** The Kraken X44, in millimeters, from WCP-0941.STEP, and its flipped Powerpole board from WCP-1904.STEP. */

const RADIUS = 22;
const BUMP = 25.4;
const CAP_START = -63.5;
const CAP_END = -74.61;
const CAP_STEP = 1.6;
// The face under its cover or board, and its CAN terminals' below it
const CAP_FLOOR = -67.11;
const CAN_FLOOR = -63.94;
const SLOT_FLOOR = -66.87;
const MOUNTING_RADIUS = 17.4625;

const BOARD_BACK = -68.69;
const BOARD_COVER_BACK = -74.44;
const COVER_SCREWS = [[4.81, -16.79], [4.81, 16.79]];

/**
 * Builds the motor as one body, its mounting face on the XY plane and its shaft up, without its properties. One that's
 * `mounted` leaves out what's inside what it's mounted on: its shaft and its holes.
 */
export const buildKrakenX44 = function(context is Context, id is Id, wiring is MotorWiring, mounted is boolean) returns Query
    {
        buildKrakenBody(context, id + "housing", krakenOutline(RADIUS, BUMP), CAP_START, 0.5, mounted ? undefined : MOUNTING_RADIUS);
        buildCap(context, id + "cap");
        if (wiring == MotorWiring.POWERPOLE_BOARD)
        {
            buildBoard(context, id + "board");
        }
        else
        {
            buildCover(context, id + "cover");
        }
        if (!mounted)
        {
            buildKrakenShaft(context, id + "shaft", 4, 37.3625);
        }
        return finishKraken(context, id, mounted ? undefined : MOUNTING_RADIUS);
    };

/** Prints its logos on `body`, which has been moved by `place` since it was built. */
export const printKrakenX44 = function(context is Context, id is Id, body is Query, wiring is MotorWiring, place is Transform)
    {
        const decals = KRAKEN_X44_DECALS;
        printKrakenLogo(context, id + "logo", body, KrakenLogo::BLOB_DATA, decals.logo, RADIUS, place);
        printMotor(context, id + "label", body, [BUMP, 0, CAP_START / 2], KrakenLabel::BLOB_DATA, decals.label, krakenBump(BUMP), place);
        printMotor(context, id + "talonFx", body, [-1, 0, CAP_END], TalonFx::BLOB_DATA, decals.talon, krakenBack(CAP_END), place);
        if (wiring == MotorWiring.POWERPOLE_BOARD)
        {
            printMotor(context, id + "powerpoleBoard", body, [CAP_STEP + 3, 0, BOARD_COVER_BACK], PowerpoleBoard::BLOB_DATA, decals.board, krakenBack(BOARD_COVER_BACK), place);
        }
        else
        {
            printMotor(context, id + "cover", body, [2.4, 0, CAP_END + 0.25], Cover::BLOB_DATA, decals.cover, krakenBack(CAP_END + 0.25), place);
        }
    };

function buildCap(context is Context, id is Id)
{
    const slots = [
            [[-7.54, -8.19], [-7.54, 8.19], [-9.4, 10.1], [-10.5, 9.5], [-10.5, -9.5], [-9.4, -10.1]],
            [[-11.35, -9.3], [-11.35, 9.3], [-14.3, 10.2], [-14.3, -10.2]],
            [[-15.6, -12.2], [-15.6, 12.2], [-18, 8.6], [-18, -8.6]],
            [[-19, -4.6, -20.1, 0], [-19, 4.6]]
        ];
    buildPiece(context, id + "cap", BLACK, [[prism(Z_DIRECTION, CAP_END, CAP_START + 0.1, [krakenOutline(RADIUS - 0.1, BUMP - 0.1)])], [
                    // Its back slants forward, away from its bump
                    prism(Y_DIRECTION, -40, 40, [[[CAP_END, -15.39], [CAP_END - 1.4, -14.39], [CAP_END - 1.4, -40], [CAP_END + 34.5, -40]]]),
                    prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR, [rectangle([CAP_STEP, -40], [50, 40])]),
                    prism(Z_DIRECTION, CAP_END - 1, SLOT_FLOOR, slots),
                    // Around its CAN terminals, out to its bump's sides
                    prism(Z_DIRECTION, CAP_FLOOR - 1, CAN_FLOOR, [
                                [[13, 6.3], [14.4, 3.7], [17.8, 3.6], [20, 2.5], [26, 2.5], [26, 5.2], [18, 13], [15.4, 9.4]],
                                [[13, -6.3], [15.4, -9.4], [18, -13], [26, -5.2], [26, -2.5], [20, -2.5], [17.8, -3.6], [14.4, -3.7]]
                            ]),
                    prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR, mapArray(COVER_SCREWS, center => circle(center, 7)))
                ]], millimeter);
    buildKrakenLights(context, id + "lights", RADIUS - 0.1, [0.6, 2.5], 16.7, CAP_END - 0.02, CAP_START + 0.05, mapArray(COVER_SCREWS, center => circle(center, 7.2)));
}

/** The cover over its terminals, open to them on both sides. */
function buildCover(context is Context, id is Id)
{
    buildPiece(context, id + "cover", BLACK, [[prism(Z_DIRECTION, CAP_END, CAP_FLOOR + 0.05, [krakenOutline(RADIUS - 0.4, BUMP - 0.6)])], [
                    prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR + 1, [rectangle([-40, -40], [CAP_STEP + 0.07, 40])]),
                    // Around its terminals, under its top
                    prism(Z_DIRECTION, CAP_END + 2, CAP_FLOOR + 1, [
                                [[6.4, 8.2], [6.4, 40], [45, 40], [45, 6], [23.5, 5], [19.5, 1.8], [10, 1.8]],
                                [[6.4, -8.2], [10, -1.8], [19.5, -1.8], [23.5, -5], [45, -6], [45, -40], [6.4, -40]]
                            ]),
                    prism(Z_DIRECTION, CAP_END - 1, CAP_END + 2.2, mapArray(COVER_SCREWS, center => circle(center, 6.8))),
                    // Where its logo's printed, then its ridges
                    prism(Z_DIRECTION, CAP_END - 1, CAP_END + 0.25, concatenateArrays([
                                    [roundedLoop([[1, -12.2], [12, -12.2], [12, 12.2], [1, 12.2]], [0, 2.5, 2.5, 0])],
                                    mapArray([[13.3, 15.2], [17.3, 11.2], [21.3, 7.2]], ridge => [[ridge[0], -ridge[1]], [ridge[0] + 2.8, 2.4 - ridge[1]], [ridge[0] + 2.8, ridge[1] - 2.4], ridge])
                                ]))
                ], [
                    // What its screws go through
                    prism(Z_DIRECTION, CAP_END + 2.1, CAP_FLOOR + 0.05, mapArray(COVER_SCREWS, center => circle(center, 5.6)))
                ]], millimeter);
    buildKrakenScrews(context, id + "screws", COVER_SCREWS, CAP_END + 2.2);
    buildKrakenTerminals(context, id + "terminals", [10.19, 11.89, CAP_FLOOR + 0.4], [16.23, 6.3, CAN_FLOOR + 0.3]);
    buildKrakenRings(context, id + "rings", [10.19, 11.89, CAP_FLOOR + 0.4], [16.23, 6.3, CAN_FLOOR + 0.25], 3, X44_RING_ANGLE);
}

/** The board and its cover, flipped so its connectors are beside the motor: Powerpoles for power, and Molex SLs for CAN. */
function buildBoard(context is Context, id is Id)
{
    const edge = roundTrip([[2.8, 21.7], [17.86, 21.03], [28.91, 9.98], [35.5, 8]]);
    buildPiece(context, id + "pcb", BLACK, [[prism(Z_DIRECTION, BOARD_BACK - 0.05, CAP_FLOOR + 0.05, [edge])]], millimeter);
    const inset = roundTrip([[2.85, 21.5], [17.7, 20.8], [28.85, 9.7], [35.3, 7.75]]);
    buildPiece(context, id + "cover", BLACK, [[prism(Z_DIRECTION, BOARD_COVER_BACK, BOARD_BACK, [inset])], [
                    prism(Z_DIRECTION, BOARD_COVER_BACK - 1, BOARD_COVER_BACK + 1.9, mapArray(COVER_SCREWS, center => circle(center, 6.8))),
                    // Where a tool pushes its Powerpoles' pin out
                    prism(Z_DIRECTION, BOARD_COVER_BACK - 1, BOARD_COVER_BACK + 0.26, [rectangle([26, -2.6], [40, 2.6])])
                ]], millimeter);
    buildKrakenScrews(context, id + "screws", COVER_SCREWS, BOARD_COVER_BACK + 1.9);

    const inside = function(x is number, y is number, xAxis is Vector) returns CoordSystem
        {
            return coordSystem(vector(x, y, CAP_FLOOR) * millimeter, xAxis, Z_DIRECTION);
        };
    buildPowerpolePair(context, id + "powerpoles", inside(31.52, 0.15, -Y_DIRECTION), true);
    // Along the bump's sides, their latches outward
    const latch = side => vector(1, side, 0) / sqrt(2);
    buildSlHeader(context, id + "can1", inside(18.75, 16.72, cross(-latch(1), Z_DIRECTION)), 2);
    buildSlHeader(context, id + "can2", inside(24.59, 10.87, cross(-latch(1), Z_DIRECTION)), 2);
    buildSlHeader(context, id + "canOut", inside(21.58, -13.7, cross(-latch(-1), Z_DIRECTION)), 4);
}
