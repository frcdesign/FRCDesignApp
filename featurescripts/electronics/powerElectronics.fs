FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The battery and the main breaker, in millimeters, from their datasheets. */

const RED = STANDARD_COLORS[StandardColor.RED];

/** MK's ES17-12, from its datasheet. What it gives no number for is scaled off its drawing. Its terminals are toward -Y. */
export const buildBattery = function(context is Context, id is Id)
    {
        buildPiece(context, id + "case", LIGHT_GRAY, [
                    prism(Z_DIRECTION, 0, 145.3, [roundedRectangle([-90.5, -38], [90.5, 38], 2)]),
                    prism(Z_DIRECTION, 144, 167, [roundedRectangle([-88.5, -36], [88.5, 36], 2)])
                ], [
                    prism(Z_DIRECTION, 152.3, 168, [rectangle([-92, -40], [-46.8, -10]), rectangle([46.8, -40], [92, -10])])
                ], millimeter);
        buildPiece(context, id + "negative", BLACK, [prism(Z_DIRECTION, 151, 152.8, [rectangle([-85.5, -33.7], [-67, -15.5])])], [], millimeter);
        buildPiece(context, id + "positive", RED, [prism(Z_DIRECTION, 151, 152.8, [rectangle([67, -33.7], [85.5, -15.5])])], [], millimeter);
        // F3 terminals: 12 by 11 by 2 mm tabs, their holes 5 mm down
        buildPiece(context, id + "terminals", MEDIUM_GRAY, [
                    prism(X_DIRECTION, -71, -69, [rectangle([-30.6, 151], [-18.6, 163.3])]),
                    prism(X_DIRECTION, 69, 71, [rectangle([-30.6, 151], [-18.6, 163.3])])
                ], [cylinder(X_DIRECTION, [-24.6, 158.3], 5.5, -80, 80)], millimeter);
    };

/** Eaton Bussmann's CB285-120, from the Series 185 sheet, whose surface mount housing it shares. */
export const buildMainBreaker = function(context is Context, id is Id)
    {
        // Its studs are at two corners, 1.05 by 2.23 in apart
        const studs = [[13.34, 28.32], [-13.34, -28.32]];

        buildPiece(context, id + "housing", BLACK, [
                    prism(Z_DIRECTION, 0, 10.16, [roundedRectangle([-24.13, -36.71], [24.13, 36.71], 4.3)]),
                    prism(Z_DIRECTION, 9, 27.69, [roundedRectangle([-24.13, -19.56], [24.13, 19.56], 2.5)]),
                    prism(Z_DIRECTION, 9, 20, [rectangle([-2.2, -35], [2.2, 35])]),
                    prism(Z_DIRECTION, 27, 36.58, [slot([-15.9, 0], [15.9, 0], 14.3)])
                ], [
                    // TODO: scaled off the sheet's drawing, which only gives the studs' spacing: measure a breaker's
                    prism(Z_DIRECTION, -1, 11, [circle([-13.34, 28.32], 6.6), circle([15.4, -28.32], 6.6)])
                ], millimeter);
        buildPiece(context, id + "studs", MEDIUM_GRAY, [
                    prism(Z_DIRECTION, 9, 11.2, mapArray(studs, at => rectangle([at[0] - 8, at[1] - 7.8], [at[0] + 8, at[1] + 7.8]))),
                    prism(Z_DIRECTION, 10, 16.5, mapArray(studs, at => circle(at, 11.5))),
                    // M6
                    prism(Z_DIRECTION, 10, 21.2, mapArray(studs, at => circle(at, 6)))
                ], [], millimeter);
        buildPiece(context, id + "trip", RED, [prism(Z_DIRECTION, 35, 41.5, [slot([9.8, 0], [14.4, 0], 6)])], [], millimeter);
        buildPiece(context, id + "reset", STANDARD_COLORS[StandardColor.CAN_HIGH],
            [prism(Z_DIRECTION, 27, 32, [rectangle([-15, -10.5], [4, -5])])], [], millimeter);
    };
