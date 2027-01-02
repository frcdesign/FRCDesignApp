FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/connectors.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
KrakenLogo::import(path : "motors/krakenX60Logo.png", version : "");
KrakenLabel::import(path : "motors/krakenX60Label.png", version : "");
TalonFx::import(path : "motors/krakenX60Talon.png", version : "");
PowerpoleBoard::import(path : "motors/krakenX60Board.png", version : "");
Cover::import(path : "motors/krakenX60Cover.png", version : "");

/** The Kraken X60, in millimeters, from WCP-0940.STEP, and its Powerpole board from WCP-1380.step. */

const RADIUS = 30;
const BUMP = 33.3375;
const CAP_START = -63.19;
const CAP_END = -74.62;
// The face under its board, and under the slots that cool its cap
const CAP_FLOOR = -66.4;
const CAP_STEP = 7.9;
const MOUNTING_RADIUS = 25.4;

// The board's own axes, turned to the motor's: its middle is 26.2 from the shaft
const BOARD_CENTER = 26.2;
const BOARD_BACK = -68.2;
const BOARD_COVER_BACK = -74.3;
const COVER_SCREWS = [[12, -20.8], [12, 20.8]];

/**
 * Builds the motor as one body, its mounting face on the XY plane and its shaft up, without its properties. One that's
 * `mounted` leaves out what's inside what it's mounted on: its shaft and its holes.
 */
export const buildKrakenX60 = function(context is Context, id is Id, wiring is MotorWiring, mounted is boolean) returns Query
    {
        buildKrakenBody(context, id + "housing", krakenOutline(RADIUS, BUMP), CAP_START, 1.5, mounted ? undefined : MOUNTING_RADIUS);
        // The seals of its vents, opposite its bump: over a swerve's plate, they would run into it
        if (!mounted)
        {
            const vents = mapArray([-21.55, -47.15], z => [-29, 0, z]);
            buildPiece(context, id + "vents", STEEL_GRAY, [
                        mapArray(vents, base => turned(base, -X_DIRECTION, [[0, 0], [4.5, 0], [4.5, 1.1], [4.2, 2], [2.3, 3.4], [0, 3.4]])),
                        mapArray(vents, base => hexSocket(base, -X_DIRECTION, 3, 3.4, 2))
                    ], millimeter);
        }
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
export const printKrakenX60 = function(context is Context, id is Id, body is Query, wiring is MotorWiring, place is Transform)
    {
        const decals = KRAKEN_X60_DECALS;
        printKrakenLogo(context, id + "logo", body, KrakenLogo::BLOB_DATA, decals.logo, RADIUS, place);
        printMotor(context, id + "label", body, [BUMP, 0, CAP_START / 2], KrakenLabel::BLOB_DATA, decals.label, krakenBump(BUMP), place);
        printMotor(context, id + "talonFx", body, [0, 0, CAP_END], TalonFx::BLOB_DATA, decals.talon, krakenBack(CAP_END), place);
        if (wiring == MotorWiring.POWERPOLE_BOARD)
        {
            printMotor(context, id + "powerpoleBoard", body, [CAP_STEP + 2, 0, BOARD_COVER_BACK], PowerpoleBoard::BLOB_DATA, decals.board,
                coordSystem(vector(BOARD_CENTER, 0, BOARD_COVER_BACK) * millimeter, -Y_DIRECTION, -Z_DIRECTION), place);
        }
        else
        {
            printMotor(context, id + "cover", body, [9, 0, CAP_END + 0.25], Cover::BLOB_DATA, decals.cover, krakenBack(CAP_END + 0.25), place);
        }
    };

function buildCap(context is Context, id is Id)
{
    // Each slot's width at its two edges, its far edge in the shape of the cap
    const slots = [[7, 18.7, 9.7, 17], [11, 16.5, 13.6, 16.5], [15.1, 17.5, 17.3, 21.2], [19, 19, 21.2, 17], [23, 13.6, 24.9, 10.2]];
    const screws = [[-12, -20.8], [-12, 20.8]];
    buildPiece(context, id, BLACK, [[
                prism(Z_DIRECTION, CAP_END, CAP_START + 0.1, [krakenOutline(RADIUS - 1, BUMP - 1)])
            ], [
                // Its back slants forward, away from its bump
                prism(Y_DIRECTION, -40, 40, [[[CAP_END, -7.33], [CAP_END - 1, -7.33 + 2.2], [CAP_END - 1, -40], [CAP_END + 14.79, -40]]]),
                // Room for the board
                prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR, [rectangle([CAP_STEP - 0.2, -40], [50, 40])]),
                prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR,
                    concatenateArrays([
                                mapArray(slots, slot => [[-slot[0], -slot[1]], [-slot[0], slot[1]], [-slot[2], slot[3]], [-slot[2], -slot[3]]]),
                                mapArray(screws, center => circle(center, 7.2))
                            ]))
            ]], millimeter);
    buildKrakenScrews(context, id + "screws", screws, CAP_FLOOR);
    buildKrakenLights(context, id + "lights", RADIUS - 1, [5.85, 7.6], 22.2, CAP_END - 0.02, CAP_START, []);
}

/** The cover over its terminals, open to them on both sides. */
function buildCover(context is Context, id is Id)
{
    buildPiece(context, id + "cover", BLACK, [[prism(Z_DIRECTION, CAP_END, CAP_FLOOR + 0.05, [krakenOutline(RADIUS - 1.2, BUMP - 1.3)])], [
                    prism(Z_DIRECTION, CAP_END - 1, CAP_FLOOR + 1, [rectangle([-40, -40], [CAP_STEP + 0.1, 40])]),
                    // Around its terminals, under its top
                    prism(Z_DIRECTION, CAP_END + 2, CAP_FLOOR + 1, [
                                [[9, 10], [9, 40], [45, 40], [45, 8], [30.5, 6.5], [21, 3], [14, 3]],
                                [[9, -10], [14, -3], [21, -3], [30.5, -6.5], [45, -8], [45, -40], [9, -40]]
                            ]),
                    prism(Z_DIRECTION, CAP_END - 1, CAP_END + 2.3, mapArray(COVER_SCREWS, center => circle(center, 6.8))),
                    // Where its logo's printed, then its ridges
                    prism(Z_DIRECTION, CAP_END - 1, CAP_END + 0.25, concatenateArrays([
                                    [roundedLoop([[7, -13.5], [18.4, -13.5], [18.4, 11.8], [7, 11.8]], [0, 2.5, 2.5, 0])],
                                    mapArray([[19.9, 18.3], [23.4, 14.5], [26.9, 10.7]], ridge => [[ridge[0], -ridge[1]], [ridge[0] + 2.4, 2 - ridge[1]], [ridge[0] + 2.4, ridge[1] - 2], ridge])
                                ]))
                ], [
                    // What its screws go through
                    prism(Z_DIRECTION, CAP_END + 2.2, CAP_FLOOR + 0.05, mapArray(COVER_SCREWS, center => circle(center, 6)))
                ]], millimeter);
    buildKrakenScrews(context, id + "screws", COVER_SCREWS, CAP_END + 2.3);
    // Its CAN terminals are in a deeper step than its phases' are
    buildPiece(context, id + "seats", BLACK, [[prism(Z_DIRECTION, CAP_FLOOR - 0.6, CAP_FLOOR + 0.05, [circle([18, 6.5], 6.4), circle([18, -6.5], 6.4)])]], millimeter);
    buildKrakenTerminals(context, id + "terminals", [12.7, 14.25, CAP_FLOOR], [18, 6.5, CAP_FLOOR - 0.6]);
    buildKrakenRings(context, id + "rings", [12.7, 14.25, CAP_FLOOR], [18, 6.5, CAP_FLOOR - 0.6], 0, X60_RING_ANGLE);
}

/** The board and its cover over the back of the bump, with its connectors: Powerpoles for power, and Molex SLs for CAN. */
function buildBoard(context is Context, id is Id)
{
    // From its straight edge, beside the cap, out to its Powerpoles
    const end = [[18.3, 27.7], [0.7, 23.1], [-5.2, 16.6], [-10.3, 11], [-18, 7.8]];
    const corners = mapArray(end, corner => [BOARD_CENTER - corner[0], corner[1]]);
    const edge = concatenateArrays([reverse(corners), mapArray(corners, corner => [corner[0], -corner[1]])]);
    // Around its connectors, narrower beside their latch
    const openingEnd = [[-5.6, 7.8], [8.9, 7.8], [8.9, 4.3], [10.6, 4.3]];
    const openingCorners = mapArray(openingEnd, corner => [BOARD_CENTER + corner[0], corner[1]]);
    const opening = concatenateArrays([openingCorners, reverse(mapArray(openingCorners, corner => [corner[0], -corner[1]]))]);
    const screws = [[BOARD_CENTER - 14.2, -20.8], [BOARD_CENTER - 14.2, 20.8]];

    buildPiece(context, id + "pcb", BLACK, [[prism(Z_DIRECTION, BOARD_BACK, CAP_FLOOR + 0.05, [edge])]], millimeter);
    buildPiece(context, id + "cover", BLACK, [[
                    prism(Z_DIRECTION, BOARD_COVER_BACK, BOARD_BACK + 0.05, [edge])
                ], [
                    prism(Z_DIRECTION, BOARD_COVER_BACK - 1, BOARD_BACK, [opening]),
                    prism(Z_DIRECTION, BOARD_COVER_BACK - 1, BOARD_BACK - 1.5, mapArray(screws, center => circle(center, 7.2)))
                ]], millimeter);
    buildKrakenScrews(context, id + "screws", screws, BOARD_BACK - 1.5);

    const inside = function(x is number, y is number, xAxis is Vector) returns CoordSystem
        {
            return coordSystem(vector(x, y, CAP_FLOOR) * millimeter, xAxis, Z_DIRECTION);
        };
    buildPowerpolePair(context, id + "powerpoles", inside(BOARD_CENTER + 14.15, 0.1, Y_DIRECTION), false);
    // Along the bump's sides, their latches outward
    for (var side in [-1, 1])
    {
        const latch = vector(sin(46.5 * degree), side * cos(46.5 * degree), 0);
        buildSlHeader(context, id + ("can" ~ side), inside(BOARD_CENTER + 6, side * 12.15, cross(-latch, Z_DIRECTION)), 2);
    }

    const outside = function(x is number) returns CoordSystem
        {
            return coordSystem(vector(x, 0, BOARD_BACK) * millimeter, -Y_DIRECTION, -Z_DIRECTION);
        };
    buildSlHeader(context, id + "canOut", outside(BOARD_CENTER + 5.95), 4);
    buildLeverTerminal(context, id + "terminal", outside(BOARD_CENTER - 1), 4);
}

