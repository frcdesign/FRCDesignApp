FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");
Side::import(path : "motors/neo550Side.png", version : "");

/** The NEO 550, in millimeters, from REV-21-1651.STEP. Its wires come out between its mounting holes, 45 degrees from +X. */

const RADIUS = 17.5;
const HOLES = [[12.5, 0], [0, 12.5], [-12.5, 0], [0, -12.5]];
const HOLE_DEPTH = 4;
const WIRE_ANGLE = 45 * degree;
const WIRE_HEIGHT = -5;
const WIRE = 3.3;

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildNeo550 = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        const rearHoles = around(8, mapArray(range(0, 5), i => i * 60 * degree));
        buildPiece(context, id + "body", BLACK, [[
                        turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0], [RADIUS - 0.3, 0], [RADIUS, -0.3], [RADIUS, -7], [RADIUS - 0.6, -7], [RADIUS - 0.6, -7.7], [RADIUS, -7.7],
                                    [RADIUS, -36], [10.8, -44.5], [0, -44.5]
                                ])
                    ], [
                        prism(Z_DIRECTION, -45, -40.5, mapArray(rearHoles, center => circle(center, 2.5))),
                        // Its rear's vents, each side of its shaft
                        prism(Z_DIRECTION, -45, -39.2, mapArray([1, -1], side => [[3.85, side * 16], [3.85, side * 10.75], [-3.85, side * 10.75, 0, side * 7.5], [-3.85, side * 16]]))
                    ]], millimeter);
        buildPiece(context, id + "rearShaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 3.16, -44.6, -40)]], millimeter);
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID), HOLES, TAPPED_HOLE_M3, HOLE_DEPTH);
            buildNeoBoss(context, id + "nose", 13, 4.25, 10);
            buildPiece(context, id + "shaft", STEEL_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 3.16, -1, 11.5)]], millimeter);
        }
        buildPiece(context, id + "wires" + "sleeve", BLACK, [[prism(X_DIRECTION, 15, 18.6, [roundedRectangle([-7.6, WIRE_HEIGHT - 2], [7.6, WIRE_HEIGHT + 2], 1.9)])]], millimeter);
        buildLeads(context, id + "wires", [
                    { "center" : [5.5, WIRE_HEIGHT], "diameter" : WIRE, "color" : BLACK },
                    { "center" : [1.7, WIRE_HEIGHT], "diameter" : WIRE, "color" : STANDARD_COLORS[StandardColor.RED] },
                    { "center" : [-2, WIRE_HEIGHT], "diameter" : WIRE, "color" : WHITE },
                    { "center" : [-5.6, WIRE_HEIGHT], "diameter" : WIRE, "color" : BLACK }
                ], 18, 30);
        opTransform(context, id + "turnWires", {
                    "bodies" : qCreatedBy(id + "wires", EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "transform" : rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), WIRE_ANGLE)
                });
        return finishNeo(context, id, mounted ? [] : HOLES, TAPPED_HOLE_M3, HOLE_DEPTH);
    };

/** Prints its lettering on `body`, which has been moved by `place` since it was built. */
export const printNeo550 = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        printSide(context, id + "side", body, Side::BLOB_DATA, NEO_550_DECALS.side, RADIUS, 180 * degree, false, place);
    };
