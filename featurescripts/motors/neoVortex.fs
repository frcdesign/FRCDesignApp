FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/motorShapes.fs", version : "");
import(path : "motors/neoShapes.fs", version : "");
Side::import(path : "motors/neoVortexSide.png", version : "");

/** The NEO Vortex on its SPARK Flex, with an 8 mm shaft, in millimeters, from REV's model of the three together. */

const RADIUS = 25;
const FLAT = 25.4;
const LENGTH = 79.7;
const FLEX = 28.2;
const GUARD_END = 37.5;
const HOLES = around(25.4, mapArray([0, 45, 135, 180, 225, 315], angle => angle * degree));
const HOLE_DEPTH = 6.3;
const GUARD_GRAY = color(0.22, 0.22, 0.23);

/** Builds the motor as `buildKrakenX60` (krakenX60.fs) does its own: it has no choice of `wiring`. */
export const buildNeoVortex = function(context is Context, id is Id, wiring, mounted is boolean) returns Query
    {
        const x = sqrt(30 ^ 2 - FLAT ^ 2);
        const outline = [[x, -FLAT], [x, FLAT, 30, 0], [-x, FLAT], [-x, -FLAT, -30, 0]];
        const screws = [[13.4, 21.6], [-13.4, 21.6], [-13.4, -21.6], [13.4, -21.6]];
        var cuts = [turned([0, 0, 0], Z_DIRECTION, [[0, 1], [16.25, 1], [16.25, -1.2], [12, -7], [9.5, -17.65], [0, -17.65]])];
        if (mounted)
        {
            cuts = [];
        }
        buildPiece(context, id + "flex", BLACK, [[prism(Z_DIRECTION, -FLEX, 0, [outline])], append(cuts, prism(Z_DIRECTION, -3, 1, mapArray(screws, center => circle(center, 8))))], millimeter);
        buildPiece(context, id + "screws", STEEL_GRAY, [
                    mapArray(screws, center => cylinder(Z_DIRECTION, center, 5.5, -3.1, -0.3)),
                    mapArray(screws, center => hexSocket([center[0], center[1], -3.1], Z_DIRECTION, 2.5, 2.8, 1.5))
                ], millimeter);
        if (!mounted)
        {
            cutNeoHoles(context, id + "holes", qCreatedBy(id + "flex", EntityType.BODY)->qBodyType(BodyType.SOLID), HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
            buildPiece(context, id + "hub", STEEL_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [[0, -17.75], [7.3, -17.75], [7.3, -14], [5, -14], [5, -3], [0, -3]])]], millimeter);
            buildKeyedShaft(context, id + "shaft", -4, 35.4, 0 * degree);
        }
        buildPiece(context, id + "guard", GUARD_GRAY, [[prism(Z_DIRECTION, -GUARD_END, 0.1 - FLEX, [outline])], [
                        turned([0, 0, 0], Z_DIRECTION, [[30.1, -FLEX - 1.5], [33, -FLEX - 1.5], [33, -GUARD_END - 1], [25.4, -GUARD_END - 1], [25.6, -GUARD_END]])
                    ]], millimeter);
        const motorScrews = around(14, mapArray(range(0, 5), i => (30 + 60 * i) * degree));
        buildPiece(context, id + "can", BLACK, [[
                        turned([0, 0, 0], Z_DIRECTION, [[0, 0.1 - GUARD_END], [RADIUS, 0.1 - GUARD_END], [RADIUS, 1 - LENGTH], [RADIUS - 1, -LENGTH], [0, -LENGTH]])
                    ], [
                        prism(Z_DIRECTION, -LENGTH - 1, 0.5 - LENGTH, mapArray(motorScrews, center => circle(center, 8.8))),
                        turned([0, 0, 0], Z_DIRECTION, [[0, -LENGTH - 1], [9.5, -LENGTH - 1], [9.5, -LENGTH], [5, 5 - LENGTH], [0, 5 - LENGTH]])
                    ]], millimeter);
        buildPiece(context, id + "canScrews", STEEL_GRAY, [
                    mapArray(motorScrews, center => cylinder(Z_DIRECTION, center, 6.2, 0.1 - LENGTH, 0.6 - LENGTH)),
                    mapArray(motorScrews, center => prism(Z_DIRECTION, -LENGTH, 0.4 - LENGTH, [hexagon(center, 2.5)]))
                ], millimeter);
        buildPiece(context, id + "hubScrew", STEEL_GRAY, [
                    [cylinder(Z_DIRECTION, [0, 0], 8, 3.5 - LENGTH, 5.1 - LENGTH)],
                    [prism(Z_DIRECTION, 3 - LENGTH, 4.8 - LENGTH, [hexagon([0, 0], 4)])]
                ], millimeter);
        buildPorts(context, id + "ports");
        return finishNeo(context, id, mounted ? [] : HOLES, TAPPED_HOLE_10_32, HOLE_DEPTH);
    };

/** Prints its lettering on `body`, which has been moved by `place` since it was built. */
export const printNeoVortex = function(context is Context, id is Id, body is Query, wiring, place is Transform)
    {
        printSide(context, id + "side", body, Side::BLOB_DATA, NEO_VORTEX_DECALS.side, RADIUS, 90 * degree, true, place);
    };

/** The SPARK Flex's wires, its USB port and its data port. */
function buildPorts(context is Context, id is Id)
{
    // Its window over its lights and USB port
    buildPiece(context, id + "window", WHITE, [
                [prism(Z_DIRECTION, -FLEX, -13, [[[27, -10.9], [28.3, -10.9], [28.3, 10.9, 30.3, 0], [27, 10.9]]])],
                [prism(X_DIRECTION, 28.5, 32, [roundedRectangle([-4.6, -21], [4.6, -17.6], 1.6)])]
            ], millimeter);
    buildPiece(context, id + "boot", BLACK, [[prism(X_DIRECTION, 27, 35.9, [roundedRectangle([-5, -15.8], [5, -11], 1)])]], millimeter);
    buildLeads(context, id + "can", mapArray(range(0, 3), i => { "center" : [2.45 - 1.63 * i, -13.4], "diameter" : 1.6, "color" : i % 2 == 0 ? WIRE_GREEN : WIRE_YELLOW }), 35, 44);
    buildLeads(context, id + "power", [
                { "center" : [9, -9.1], "diameter" : 4.6, "color" : STANDARD_COLORS[StandardColor.RED] },
                { "center" : [-9, -9.1], "diameter" : 4.6, "color" : BLACK }
            ], 26, 44);
    const out = 36 * degree;
    const at = (along, across) => [along * cos(out) - across * sin(out), along * sin(out) + across * cos(out)];
    const opening = (from, to, half) => [at(from, -half), at(to, -half), at(to, half), at(from, half)];
    buildPiece(context, id + "data", MEDIUM_GRAY, [
                [prism(Z_DIRECTION, -23.9, -17.5, [opening(27, 35, 6.5)])],
                [prism(Z_DIRECTION, -22.6, -18.8, [opening(31, 36, 5.6)])]
            ], millimeter);
}
