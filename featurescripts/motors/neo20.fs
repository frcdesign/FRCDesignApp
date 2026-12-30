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
Side::import(path : "motors/neo20Side.png", version : "");
Plate::import(path : "motors/neo20Plate.png", version : "");

/** The NEO 2.0, in millimeters, from REV-21-1653.STEP. */

const RADIUS = 24.65;
const PLATE = 11.85;
const LENGTH = 48;
const FLAT = 25.4;
const HOLES = around(25.4, mapArray([0, 45, 135, 180, 225, 315], angle => angle * degree));
const HOLE_DEPTH = 9.5;
const WIRE_HEIGHT = -7.8;
const SENSOR_ANGLE = 22.5 * degree;

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildNeo20 = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        // What's left of its round plate between its flats, which slope away to its sides
        const flats = [[31, -15], [31, 15], [12.76, FLAT], [-12.76, FLAT], [-31, 15], [-31, -15], [-12.76, -FLAT], [12.76, -FLAT]];
        const toSensor = (along, across) => [along * cos(SENSOR_ANGLE) - across * sin(SENSOR_ANGLE), along * sin(SENSOR_ANGLE) + across * cos(SENSOR_ANGLE)];
        const sensorBox = (from, to, half) => [toSensor(from, -half), toSensor(to, -half), toSensor(to, half), toSensor(from, half)];
        buildPiece(context, id + "plate", BLACK, [
                    [turned([0, 0, 0], Z_DIRECTION, [[0, 0], [30, 0], [30, -6.85], [25, -PLATE], [0, -PLATE]])],
                    [
                        prism(Z_DIRECTION, -PLATE - 1, 1, outside(flats, 40)),
                        // Where its sensor's cable plugs in
                        prism(Z_DIRECTION, -PLATE - 1, 1, [sensorBox(21, 34, 4.6)])
                    ]
                ], millimeter);
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", qCreatedBy(id + "plate", EntityType.BODY)->qBodyType(BodyType.SOLID), HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
            buildNeoBoss(context, id + "nose", 19.05, 3.5, 16);
            buildKrakenShaft(context, id + "shaft", 2, 35);
        }
        buildPiece(context, id + "can", BLACK, [[
                        turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0.1 - PLATE], [RADIUS, 0.1 - PLATE], [RADIUS, 4.6 - LENGTH], [RADIUS - 0.4, 4.6 - LENGTH], [RADIUS - 0.4, 4 - LENGTH],
                                    [RADIUS, 4 - LENGTH], [RADIUS, 3 - LENGTH], [RADIUS - 3, -LENGTH], [0, -LENGTH]
                                ])
                    ], [
                        prism(Z_DIRECTION, -LENGTH - 1, 4 - LENGTH, [rectangle([7.9, -5], [30, 5]), rectangle([-30, -5], [-7.9, 5])])
                    ]], millimeter);
        buildPiece(context, id + "rearShaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 8, -LENGTH - 0.1, 1 - LENGTH)]], millimeter);
        buildPiece(context, id + "sensorPort", WHITE, [
                    [prism(Z_DIRECTION, -11, -2, [sensorBox(20, 25.5, 4.2)])],
                    [prism(Z_DIRECTION, -10, -3, [sensorBox(22.5, 27, 3.4)])]
                ], millimeter);
        buildPiece(context, id + "sleeve", BLACK, [[prism(X_DIRECTION, 23.3, 36, [roundedRectangle([-16.15, WIRE_HEIGHT - 2.9], [-1.8, WIRE_HEIGHT + 2.9], 2.8)])]], millimeter);
        buildLeads(context, id + "leads", [
                    { "center" : [-4.5, WIRE_HEIGHT], "diameter" : 4.5, "color" : WHITE },
                    { "center" : [-9, WIRE_HEIGHT], "diameter" : 4.4, "color" : STANDARD_COLORS[StandardColor.RED] },
                    { "center" : [-13.5, WIRE_HEIGHT], "diameter" : 4.5, "color" : BLACK }
                ], 35, 48);
        return finishNeo(context, id, mounted ? [] : HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
    };

/** Prints its lettering on `body`, which has been moved by `place` since it was built. */
export const printNeo20 = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        const decals = NEO_2_0_DECALS;
        printSide(context, id + "side", body, Side::BLOB_DATA, decals.side, RADIUS, 90 * degree, true, place);
        printMotor(context, id + "plate", body, [0, FLAT, -PLATE / 2], Plate::BLOB_DATA, decals.plate, coordSystem(vector(0, FLAT, 0) * millimeter, X_DIRECTION, Y_DIRECTION), place);
    };
