FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The battery and the main breaker, in millimeters, from their datasheets and their makers' pictures. */

const RED = STANDARD_COLORS[StandardColor.RED];

/** MK's ES17-12, from its datasheet. What it gives no number for is scaled off its drawing. Its terminals are toward -Y. */
export const buildBattery = function(context is Context, id is Id)
    {
        buildPiece(context, id + "case", LIGHT_GRAY, [[
                    prism(Z_DIRECTION, 0, 145.3, [roundedRectangle([-90.5, -38], [90.5, 38], 2)]),
                    prism(Z_DIRECTION, 144, 167, [roundedRectangle([-88.5, -36], [88.5, 36], 2)])
                ], [
                    prism(Z_DIRECTION, 152.3, 168, [rectangle([-92, -40], [-46.8, -10]), rectangle([46.8, -40], [92, -10])]),
                    prism(Z_DIRECTION, 155, 168, [
                                rectangle([-44.5, -40], [-16.5, -26]), rectangle([-14, -40], [14, -26]), rectangle([16.5, -40], [44.5, -26])
                            ])
                ], [
                    // Its vents' caps
                    prism(Z_DIRECTION, 154, 161, mapArray([-39, -8, 8, 39], x => slot([x, -31], [x, -24], 7)))
                ]], millimeter);
        buildPiece(context, id + "negative", BLACK, [[prism(Z_DIRECTION, 151, 152.8, [rectangle([-85.5, -33.7], [-67, -15.5])])]], millimeter);
        buildPiece(context, id + "positive", RED, [[prism(Z_DIRECTION, 151, 152.8, [rectangle([67, -33.7], [85.5, -15.5])])]], millimeter);
        // F3 terminals: 12 by 11 by 2 mm tabs, their holes 5 mm down
        buildPiece(context, id + "terminals", MEDIUM_GRAY, [[
                    prism(X_DIRECTION, -71, -69, [rectangle([-30.6, 151], [-18.6, 163.3])]),
                    prism(X_DIRECTION, 69, 71, [rectangle([-30.6, 151], [-18.6, 163.3])])
                ], [cylinder(X_DIRECTION, [-24.6, 158.3], 5.5, -80, 80)]], millimeter);
    };

/**
 * Eaton Bussmann's CB285-120, from the Series 185 sheet, whose surface mount housing it shares, and AndyMark's STEP file of
 * the 185.
 */
export const buildMainBreaker = function(context is Context, id is Id)
    {
        // Its studs are at two corners, 1.05 by 2.23 in apart, and its screws at the others
        const studs = [[13.34, 28.32], [-13.34, -28.32]];
        const rivets = [[-20.3, -15.7], [-20.3, 15.7], [20.3, -15.7], [20.3, 15.7]];
        const eachStud = (from, to, loop) => prism(Z_DIRECTION, from, to, mapArray(studs, loop));
        const rib = [[-36, 9], [-36, 10.5], [-24, 18.4], [-15, 18.4], [-15, 9]];

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 10, [roundedRectangle([-24.13, -36.71], [24.13, 36.71], 3.05)]),
                    prism(Z_DIRECTION, 9, 27.69, [roundedRectangle([-24.13, -19.43], [24.13, 19.43], 1.5)]),
                    prism(X_DIRECTION, -2.2, 2.2, [rib, mapArray(rib, point => [-point[0], point[1]])])
                ], [
                    prism(Z_DIRECTION, 26.9, 28, mapArray(rivets, at => circle(at, 6.4))),
                    prism(Z_DIRECTION, -1, 11, [circle([-13.34, 28.32], 6.86), circle([13.34, -28.32], 6.86)]),
                    // Its feet are at its ends
                    prism(Z_DIRECTION, -1, 4.83, [rectangle([-25, -21.6], [25, 21.6])])
                ]], millimeter);
        buildPiece(context, id + "ridge", BLACK, [[prism(Z_DIRECTION, 27, 36.58, [slot([-15.9, 0], [15.9, 0], 12.7)])]], millimeter);
        opChamfer(context, id + "ridgeEdges", {
                    "entities" : qCreatedBy(id + "ridge", EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, 36.58) * millimeter, Z_DIRECTION))
                        ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                    "chamferType" : ChamferType.EQUAL_OFFSETS,
                    "width" : 2.3 * millimeter
                });
        buildPiece(context, id + "rivets", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[
                    prism(Z_DIRECTION, 26, 27.5, mapArray(rivets, at => circle(at, 4.8))),
                    prism(Z_DIRECTION, 27, 27.8, mapArray(rivets, at => circle(at, 3.4)))
                ]], millimeter);
        buildPiece(context, id + "studs", MEDIUM_GRAY, [[
                    eachStud(9, 11.2, at => rectangle([at[0] - 8, at[1] - 7.8], [at[0] + 8, at[1] + 7.8])),
                    eachStud(11, 12.4, at => circle(at, 12.6)),
                    eachStud(12.2, 17.2, at => hexagon(at, 10)),
                    // M6
                    eachStud(17, 21.2, at => circle(at, 6))
                ], concatenateArrays(mapArray(studs, at => mapArray([18, 19, 20], z => tube([at[0], at[1], z], Z_DIRECTION, 5.2, 7, 0.5))))], millimeter);
        buildPiece(context, id + "trip", RED, [[prism(Z_DIRECTION, 35, 41.5, [slot([9.8, 0], [14.4, 0], 4.3)])]], millimeter);
        // Pulling it out trips the breaker, and pushing it back resets it
        buildPiece(context, id + "reset", STANDARD_COLORS[StandardColor.CAN_HIGH], [[
                    prism(Z_DIRECTION, 27, 31.5, [[[-15.4, -5], [-14.6, -8.2], [-10.5, -8.9], [2.6, -13.2], [4.3, -8.1], [-6, -4.6], [-6, -4]]]),
                    prism(Z_DIRECTION, 31, 33, [[[-10.5, -8.9], [2.6, -13.2], [4.3, -8.1], [-8.8, -3.7]]])
                ]], millimeter);
    };
