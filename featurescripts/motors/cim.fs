FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");

/** The CIM, in millimeters, from FRCDesignLib's CAD of it. */

const RADIUS = 31.88;
const LENGTH = 109.6;
const HOLES = [[25.4, 0], [-25.4, 0]];
const HOLE_DEPTH = 13.62;

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildCim = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        buildPiece(context, id + "body", LIGHT_GRAY, [[
                        turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0], [RADIUS - 0.88, 0], [RADIUS, -0.88], [RADIUS, 0.88 - LENGTH], [RADIUS - 0.88, -LENGTH], [15.04, -LENGTH], [15.04, -113.58],
                                    [14.02, -114.6], [0, -114.6]
                                ])
                    ]], millimeter);
        const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
        buildPiece(context, id + "can", BLACK, [[tube([0, 0, -101.38], Z_DIRECTION, 60, 64.01, 93.16)]], millimeter);
        for (var name, wire in { "positive" : [[11.21, 18.61], STANDARD_COLORS[StandardColor.RED]], "negative" : [[18.61, 11.21], BLACK] })
        {
            const center = append(wire[0], 0);
            buildPiece(context, id + (name ~ "Grommet"), BLACK, [[
                            turned(center, Z_DIRECTION, [[0, 1 - LENGTH], [4.318, 1 - LENGTH], [4.318, -LENGTH - 0.1], [2.3, -111.85], [0, -111.85]])
                        ]], millimeter);
            buildPiece(context, id + (name ~ "Lead"), wire[1], [[cylinder(Z_DIRECTION, wire[0], 4.236, -121.37, -110)]], millimeter);
        }
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", body, HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
            buildPiece(context, id + "boss", LIGHT_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [[0, -1], [9.525, -1], [9.525, 3], [8.525, 4], [0, 4]])]], millimeter);
            buildPiece(context, id + "shaft", STEEL_GRAY, [
                        [turned([0, 0, 0], Z_DIRECTION, [[0, 2], [4, 2], [4, 35.1], [3.5, 35.6], [0, 35.6]])],
                        [prism(X_DIRECTION, 2.8, 6, [slot([0, 7.1], [0, 26.6], 2)])]
                    ], millimeter);
        }
        return finishMotor(context, id, mounted ? [] : [{ "centers" : HOLES, "thread" : TAPPED_HOLE_10_32 }], HOLE_DEPTH);
    };
