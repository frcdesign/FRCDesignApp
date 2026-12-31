FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");
Side::import(path : "motors/minionSide.png", version : "");
Back::import(path : "motors/minionBack.png", version : "");

/** The Minion, in millimeters, from FRCDesignLib's CAD of it. */

const RADIUS = 19;
const LENGTH = 49.5;
const HOLE_DEPTH = 5.5;
const HOLES = [
        { "centers" : around(12.7, mapArray(range(1, 5), i => i * 60 * degree)), "thread" : TAPPED_HOLE_10_32 },
        { "centers" : [[0, 12.5], [0, -12.5]], "thread" : TAPPED_HOLE_M3 },
        { "centers" : around(14.5, [143.5 * degree, 323.5 * degree]), "thread" : TAPPED_HOLE_M4 }
    ];
// Which motor these are for isn't known
const OTHER_HOLES = around(16, [34.2 * degree, 214.2 * degree]);
const SIDE_ANGLE = 91.6 * degree;

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildMinion = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        buildPiece(context, id + "body", BLACK, [
                    [turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0], [RADIUS - 0.5, 0], [RADIUS, -0.5], [RADIUS, -10.8], [RADIUS - 0.2, -10.8], [RADIUS - 0.2, 0.75 - LENGTH],
                                    [RADIUS - 0.95, -LENGTH], [0, -LENGTH]
                                ])],
                    mounted ? [] : [prism(Z_DIRECTION, -HOLE_DEPTH, 1, mapArray(OTHER_HOLES, center => circle(center, 3.3)))]
                ], millimeter);
        buildPiece(context, id + "rearShaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 7.94, -LENGTH - 0.05, 1 - LENGTH)]], millimeter);
        if (!mounted)
        {
            const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
            for (var i, group in HOLES)
            {
                cutNeoHoles(context, id + ("holes" ~ i), body, group.centers, group.thread, HOLE_DEPTH);
            }
            buildNeoBoss(context, id + "nose", 18.8, 2, 16);
            buildKrakenShaft(context, id + "shaft", -1, 23);
        }
        const red = STANDARD_COLORS[StandardColor.RED];
        buildLeads(context, id + "power", [
                    { "center" : [4.1, -3.5], "diameter" : 3.52, "color" : red },
                    { "center" : [0, -3.5], "diameter" : 3.52, "color" : BLACK },
                    { "center" : [-4.1, -3.5], "diameter" : 3.52, "color" : WHITE }
                ], 16, 23.35);
        const sensor = [red, WHITE, WIRE_BLUE, WIRE_YELLOW, WIRE_GREEN, BLACK];
        buildLeads(context, id + "sensor", mapArray(range(0, 5), i => { "center" : [2.65 - 1.1 * i, -6.9], "diameter" : 1, "color" : sensor[i] }), 16, 25.16);
        return finishMotor(context, id, mounted ? [] : HOLES, HOLE_DEPTH);
    };

/** Prints its logo on `body`, which has been moved by `place` since it was built. */
export const printMinion = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        const decals = MINION_DECALS;
        printSide(context, id + "front", body, Side::BLOB_DATA, decals.side, RADIUS, -SIDE_ANGLE, true, place);
        printSide(context, id + "behind", body, Side::BLOB_DATA, decals.side, RADIUS, SIDE_ANGLE, true, place);
        const system = coordSystem(vector(0, 0, -LENGTH) * millimeter, -X_DIRECTION, -Z_DIRECTION);
        printMotor(context, id + "back", body, [0, 17.5, -LENGTH], Back::BLOB_DATA, decals.back, system, place);
    };
