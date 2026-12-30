FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");
Side::import(path : "motors/neoSide.png", version : "");
Back::import(path : "motors/neoBack.png", version : "");

/** The NEO V1.1, in millimeters, from REV-21-1650.STEP and its V1.1's. */

const RADIUS = 30;
const LENGTH = 58.25;
// None where its wires leave
const HOLES = around(25.4, mapArray(range(1, 7), i => i * 45 * degree));
const HOLE_DEPTH = 5.5;
const WIRE_HEIGHT = -5.4;
const WIRE = 3.8;

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildNeo = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        buildPiece(context, id + "body", BLACK, [[
                        turned([0, 0, 0], Z_DIRECTION, [[0, 0], [RADIUS - 0.5, 0], [RADIUS, -0.5], [RADIUS, 1 - LENGTH], [RADIUS - 1, -LENGTH], [0, -LENGTH]])
                    ]], millimeter);
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID), HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
            buildNeoBoss(context, id + "nose", 19.05, 3.5, 13);
            buildKeyedShaft(context, id + "shaft", 0, 35, -45 * degree);
        }
        buildPiece(context, id + "sleeve", BLACK, [[
                        prism(X_DIRECTION, 28, 35, [roundedRectangle([-9.4, WIRE_HEIGHT - 2.75], [9.4, WIRE_HEIGHT + 2.75], 2.7)])
                    ]], millimeter);
        buildLeads(context, id + "leads", [
                    { "center" : [6.7, WIRE_HEIGHT], "diameter" : WIRE, "color" : BLACK },
                    { "center" : [2.3, WIRE_HEIGHT], "diameter" : WIRE, "color" : STANDARD_COLORS[StandardColor.RED] },
                    { "center" : [-2.1, WIRE_HEIGHT], "diameter" : WIRE, "color" : WHITE },
                    { "center" : [-6.6, WIRE_HEIGHT], "diameter" : WIRE, "color" : BLACK }
                ], 34, 46);
        return finishNeo(context, id, mounted ? [] : HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
    };

/** Prints its lettering on `body`, which has been moved by `place` since it was built. */
export const printNeo = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        printSide(context, id + "side", body, Side::BLOB_DATA, NEO_DECALS.side, RADIUS, 180 * degree, true, place);
        // Read with its wires up
        printMotor(context, id + "back", body, [0, 0, -LENGTH], Back::BLOB_DATA, NEO_DECALS.back, coordSystem(vector(0, 0, -LENGTH) * millimeter, Y_DIRECTION, -Z_DIRECTION), place);
    };
