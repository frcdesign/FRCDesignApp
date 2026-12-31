FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * Coprocessors, network switches and the regulators that power them, in millimeters, from FRCDesignLib's CAD of them.
 * Each has its board or its base down.
 */

const DARK = STANDARD_COLORS[StandardColor.DARK_BLACK];
const CHIP = color(0.3, 0.3, 0.3);
const BOARD_BLUE = color(0.23, 0.38, 0.71);
const TERMINAL_GREEN = color(0.51, 0.74, 0.41);

/** An Ethernet jack opening `out` from its middle, `at`, its latch up. */
function buildJack(context is Context, id is Id, at is array, out is Vector, width is number, height is number, shell is Color)
{
    buildRj45(context, id, portAt(at, cross(Z_DIRECTION, out) * -1, out), width, height, shell, 0);
}

/** The Orange Pi 5: its USB and Ethernet ports toward +X, and its HDMI port toward -Y. */
export const buildOrangePi5 = function(context is Context, id is Id)
    {
        const TOP = 1.2;
        buildPiece(context, id + "board", BOARD_BLUE, [[prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-50, -30.9], [50, 30.9], 1.27)])]], millimeter);
        // Its processor and memory, and its M.2 slot below
        buildPiece(context, id + "chips", CHIP, [[
                    prism(Z_DIRECTION, 0.8, 2.2, [
                                rectangle([-13, -9.4], [4, 7.6]), rectangle([-11, 9.6], [4, 19.6]), rectangle([-25, -7.4], [-15, 7.6]),
                                rectangle([-43.2, -5.4], [-36.2, 1.6]), rectangle([11.5, -2.4], [16.5, 3.6]), rectangle([16.5, -16.4], [25.5, -13.4]),
                                rectangle([20, -4.4], [25, 0.6]), rectangle([34, -29.9], [43, -26.9])
                            ]),
                    prism(Z_DIRECTION, 0.7, 2.7, [rectangle([-25, 11.9], [-22, 16.4]), rectangle([-21.5, -14.9], [-18.5, -10.4])]),
                    prism(Z_DIRECTION, -3.2, 0.4, [rectangle([9.5, -17.1], [31.5, -9.1])]),
                    prism(Z_DIRECTION, -1, 0.5, [rectangle([33.4, -29.9], [42.4, -26.9])])
                ]], millimeter);
        buildPiece(context, id + "sockets", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[
                    prism(Z_DIRECTION, 0.6, 3.4, [rectangle([12, -30.8], [31.4, -24.9])]),
                    prism(Z_DIRECTION, -2.2, 0.6, [rectangle([12.5, -30.7], [32, -24.9])])
                ]], millimeter);
        buildPiece(context, id + "card", MEDIUM_GRAY, [[prism(Z_DIRECTION, 0.5, 3.2, [rectangle([-49.9, 8.4], [-35, 23.4])])]], millimeter);
        buildPiece(context, id + "button", MEDIUM_GRAY, [[prism(Z_DIRECTION, 0.5, 3.7, [circle([-46.25, -21.65], 5.5)])]], millimeter);
        buildPiece(context, id + "switch", LIGHT_GRAY, [[prism(Z_DIRECTION, 0.5, 5.7, [rectangle([-49, -17.9], [-46, -13.4])])]], millimeter);

        buildPiece(context, id + "headers", DARK, [[prism(Z_DIRECTION, 0.5, 3.7, [rectangle([-40, 25.4], [-7, 30.4]), rectangle([-1.8, 27.9], [5.5, 30.4])])]], millimeter);
        buildPins(context, id + "pins", 3, 9.7, concatenateArrays([
                        grid(spread(-23.5, 13, HEADER_PITCH), spread(27.9, 2, HEADER_PITCH)),
                        grid(spread(1.85, 3, HEADER_PITCH), [29.15])
                    ]));

        buildJack(context, id + "ethernet", [52, 16.1, 8.9], X_DIRECTION, 13, 16.2, MEDIUM_GRAY);
        const usb = (y, z, across) => portAt([52, y, z], across, X_DIRECTION);
        buildUsbA(context, id + "usb1", usb(-3.4, 4.5, Y_DIRECTION), 16, 7.2, WHITE);
        buildUsbA(context, id + "usb2", usb(-3.4, 11.4, Y_DIRECTION), 15.9, 7.2, BOARD_BLUE);
        buildUsbA(context, id + "usb3", usb(-19.9, 7.9, Z_DIRECTION), 14.2, 6, WHITE);
        buildUsbC(context, id + "usbC1", portAt([-38.5, -32.05, 2.75], X_DIRECTION, -Y_DIRECTION));
        buildUsbC(context, id + "usbC2", portAt([5, -32.05, 2.75], X_DIRECTION, -Y_DIRECTION));
        buildPiece(context, id + "hdmi", MEDIUM_GRAY, [[prism(Y_DIRECTION, -33.9, -21.9, [rectangle([0.6, -20], [7.4, -5])])],
                    [prism(Y_DIRECTION, -35, -27, [[[2.4, -18], [2.4, -7], [4, -5.7], [6.6, -5.7], [6.6, -19.3], [4, -19.3]]])]], millimeter);
        buildPiece(context, id + "hdmiTongue", DARK, [[prism(Y_DIRECTION, -33, -26.5, [rectangle([4.4, -18], [5.4, -7])])]], millimeter);
        buildPiece(context, id + "audio", DARK, [[
                    prism(Z_DIRECTION, 0.7, 6.4, [rectangle([-31, -30.7], [-25, -18.7])]),
                    cylinder(Y_DIRECTION, [3.85, -28], 5, -33.2, -29)
                ], [cylinder(Y_DIRECTION, [3.85, -28], 3.5, -34, -22)]], millimeter);
    };

/** Redux's Zinc-V: its input's terminals toward -X, and its USB-C port toward +X. */
export const buildZincV = function(context is Context, id is Id)
    {
        const TOP = 1.66;
        buildPiece(context, id + "board", BLACK, [[prism(Z_DIRECTION, 0, TOP, [rectangle([-32.4, -9], [32.4, 9])])],
                    // Its USB-C port hangs over its edge
                    [prism(Z_DIRECTION, -1, 3, [rectangle([29, -3.6], [34, 3.6])])]], millimeter);
        buildPiece(context, id + "terminals", DARK, [[prism(Z_DIRECTION, 1.2, 9.4, [rectangle([-31, -7.35], [-22.1, 7.35])])]], millimeter);
        buildPushTerminals(context, id + "input", portAt([-35.9, 0, 5.9], -Y_DIRECTION, -X_DIRECTION), 4, 3.5, 8.5, DARK);
        buildPiece(context, id + "legs", MEDIUM_GRAY, [[prism(Z_DIRECTION, -1.85, 1.4, mapArray(grid([-30.8, -23.8], spread(0, 4, 3.5)), at => circle(at, 0.8)))]], millimeter);
        buildUsbC(context, id + "output", portAt([33.3, 0, 3.2], Y_DIRECTION, X_DIRECTION));
    };

/** Brainboxes' SW-005: its power terminals and two of its ports toward -X, and the other three toward +X. */
export const buildBrainboxesSwitch = function(context is Context, id is Id)
    {
        const TOP = 26.9;
        const ports = concatenateArrays([
                    mapArray([-17.25, 0, 17.25], y => { "at" : [48.3, y, 13.6], "out" : X_DIRECTION }),
                    mapArray([-23.54, -6.29], y => { "at" : [-48, y, 13.6], "out" : -X_DIRECTION })
                ]);
        const keyhole = y => [circle([2, y], 8), slot([-3.8, y], [2, y], 4)];
        buildPiece(context, id + "housing", BLACK, [[
                    prism(X_DIRECTION, -47.9, 48.2, [[[-38.7, 0], [38.7, 0], [38.7, 23.9], [35.7, TOP], [-35.7, TOP], [-38.7, 23.9]]]),
                    prism(Z_DIRECTION, 0, 2.5, [roundedRectangle([-21.7, -50.5], [21.7, 50.5], 6.2)])
                ], concatenateArrays([
                        [prism(Z_DIRECTION, TOP - 0.5, 30, [rectangle([-44.7, -33.25], [44.7, 33.25])])],
                        mapArray(concatenateArrays([keyhole(-44.5), keyhole(44.5)]), loop => prism(Z_DIRECTION, -1, 4, [loop])),
                        // Its power terminals' opening
                        [prism(X_DIRECTION, -50, -38, [rectangle([19.1, 8], [33.7, 21.8])])]
                    ])], millimeter);
        cutPorts(context, id + "pockets", qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID), mapArray(ports, port => {
                            "at" : portAt(port.at, cross(Z_DIRECTION, port.out) * -1, port.out),
                            "solid" : portPocket(RJ45_WIDTH, RJ45_HEIGHT, RJ45_DEPTH)
                        }));
        for (var i, port in ports)
        {
            buildJack(context, id + ("port" ~ i), port.at, port.out, RJ45_WIDTH, RJ45_HEIGHT, MEDIUM_GRAY);
        }
        const wires = [21.3, 26.38, 31.46];
        buildPiece(context, id + "power", TERMINAL_GREEN, [[
                    prism(X_DIRECTION, -49.5, -37.5, [rectangle([18.76, 7.4], [34, 22.4])]),
                    prism(X_DIRECTION, -58.8, -48, [rectangle([18.8, 7.5], [33.96, 21])])
                ], [
                    prism(X_DIRECTION, -60, -54, mapArray(wires, y => rectangle([y - 1.3, 10.5], [y + 1.3, 13.5]))),
                    prism(Z_DIRECTION, 19, 24, mapArray(wires, y => circle([-53.26, y], 4)))
                ]], millimeter);
        buildPiece(context, id + "screws", MEDIUM_GRAY, [[prism(Z_DIRECTION, 18, 20.2, mapArray(wires, y => circle([-53.26, y], 4.1)))],
                    [prism(Z_DIRECTION, 19.6, 21, mapArray(wires, y => rectangle([-55, y - 0.35], [-51.5, y + 0.35])))]], millimeter);
    };

/** TP-Link's TL-SF1005D: its Ethernet ports toward -Y, and its power jack toward +X. */
export const buildTpLinkSwitch = function(context is Context, id is Id)
    {
        const ports = mapArray([-29.5, -13.7, 0.8, 15.3, 29.8], x => portAt([x, -34.7, 12.4], -X_DIRECTION, -Y_DIRECTION));
        buildPiece(context, id + "housing", LIGHT_GRAY, [[prism(Z_DIRECTION, 0, 22, [roundedRectangle([-51.75, -34.74], [51.75, 34.74], 11.5)])],
                    [prism(X_DIRECTION, 44, 54, [rectangle([-0.4, 6], [8.1, 16.5])])]], millimeter);
        cutPorts(context, id + "pockets", qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID),
            mapArray(ports, at => { "at" : at, "solid" : portPocket(14, 12.9, RJ45_DEPTH) }));
        for (var i, at in ports)
        {
            buildRj45(context, id + ("port" ~ i), at, 14, 12.9, MEDIUM_GRAY, 0);
        }
        buildPiece(context, id + "power", DARK, [[prism(X_DIRECTION, 43, 51.4, [rectangle([-0.7, 5.7], [8.4, 16.8])])],
                    [cylinder(X_DIRECTION, [3.85, 11.25], 6.4, 44, 53)]], millimeter);
        buildPiece(context, id + "pin", MEDIUM_GRAY, [[cylinder(X_DIRECTION, [3.85, 11.25], 2, 43.5, 50.8)]], millimeter);
    };

/** Grapple's MitoCANdria: its power terminals toward -X, and its CAN and output terminals toward +X. */
export const buildMitoCandria = function(context is Context, id is Id)
    {
        const TOP = 15.17;
        const RAISED = 18.6;
        const small = [{ "y" : 6.65, "wires" : 2 }, { "y" : -7.22, "wires" : 4 }];
        const zipTies = [[27.25, -15.53], [38.38, -15.53]];
        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-65.73, -29.9], [65.73, 29.9], 7)]),
                    // Its lights' windows
                    prism(Z_DIRECTION, 14, RAISED, [circle([-29.52, 17.98], 13.5), hull([[13.41, 5.69, 7], [32.82, 5.69, 7], [39.53, 17.77, 7], [20.11, 17.77, 7]])])
                ], [
                    prism(Z_DIRECTION, 6.5, 20, [rectangle([-70, -3.05], [-43.5, 14.6]), rectangle([-70, -18.8], [-60, -3]), rectangle([49.5, -15.4], [70, 11.4])]),
                    prism(Z_DIRECTION, -1, 20, mapArray(zipTies, at => slot([at[0], at[1] - 2.9], [at[0], at[1] + 2.9], 4.4))),
                    prism(Z_DIRECTION, -1, 20, [slot([-57.2, -21.39], [-51.1, -21.39], 4)]),
                    prism(Z_DIRECTION, -1, 20, [
                                circle([20.45, -15.53], 1.6), circle([45.18, -15.53], 1.6), circle([27.25, -23.03], 1.6), circle([38.38, -23.03], 1.6),
                                circle([27.25, -8.03], 1.6), circle([38.38, -8.03], 1.6)
                            ])
                ]], millimeter);
        // Its power input's two levers, then its output's and its CAN buses'
        buildPiece(context, id + "input", LIGHT_GRAY, [[prism(X_DIRECTION, -64.75, -43.7, [rectangle([-2.78, 6], [14.3, 26.76])])],
                    [prism(X_DIRECTION, -66, -61.7, [rectangle([-0.67, 9.06], [5.42, 17.86]), rectangle([6.83, 9.06], [12.92, 17.86])])]], millimeter);
        buildPiece(context, id + "inputLevers", REV_ORANGE, [[prism(Y_DIRECTION, 5.63, 12.72, [[[29.7, -67.6], [31, -67.6], [31, -54], [26, -50], [26, -58]]]),
                        prism(Y_DIRECTION, -1.87, 5.22, [[[29.7, -67.6], [31, -67.6], [31, -54], [26, -50], [26, -58]]])]], millimeter);
        for (var i, block in small)
        {
            const half = block.wires * 1.75 + 0.9;
            const across = spread(block.y, block.wires, 3.5);
            const blockId = id + ("block" ~ i);
            buildPiece(context, blockId + "body", LIGHT_GRAY, [[prism(Y_DIRECTION, block.y - half, block.y + half, [[
                                        [6, 49.98], [21.36, 49.98], [21.36, 59.5], [17.84, 62.5], [6, 62.5]
                                    ]])], [
                            prism(X_DIRECTION, 61.5, 64, mapArray(across, y => rectangle([y - 1.3, 9], [y + 1.3, 13]))),
                            prism(Z_DIRECTION, 19.46, 22, mapArray(across, y => rectangle([51.5, y - 1.2], [56.6, y + 1.2])))
                        ]], millimeter);
            buildPiece(context, blockId + "levers", REV_ORANGE, [mapArray(across, y => prism(Y_DIRECTION, y - 1.54, y + 1.54, [[
                                            [14.2, 60.2], [14.2, 62.65], [23.24, 62.65], [23.24, 61.1], [19.5, 58]
                                        ]]))], millimeter);
        }
        // Its two 2-wire sockets
        buildPiece(context, id + "sockets", DARK, [[prism(X_DIRECTION, -64.5, -60.2, [rectangle([-18.5, 6], [-11.13, 13.92]), rectangle([-10.88, 6], [-3.51, 13.92])])],
                    [prism(X_DIRECTION, -66, -61.2, [rectangle([-17.6, 7.9], [-11.8, 13.3]), rectangle([-10.3, 7.9], [-4.1, 13.3])])]], millimeter);
        buildPiece(context, id + "contacts", MEDIUM_GRAY, [[prism(X_DIRECTION, -63.5, -60.8, mapArray([-16.08, -13.55, -8.47, -5.93], y => rectangle([y - 0.32, 9.5], [y + 0.32, 10.2])))]], millimeter);
    };

/** Redux's printed case for the Orange Pi 5, with one in it, from its CAD: the board's network and USB ports toward +X. */
export const buildOrangePiCase = function(context is Context, id is Id)
    {
        const TOP = 29.2;
        const ears = grid([-63.5, 63.5], [-25.4, 25.4]);
        buildPiece(context, id + "case", CHIP, [
                    [
                        prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-52.3, -34.75], [52.3, 34.75], 2)]),
                        prism(Z_DIRECTION, 0, 6, mapArray(ears, at => slot([at[0] * 0.75, at[1]], at, 12.3)))
                    ],
                    [
                        prism(Z_DIRECTION, 2, 27.2, [rectangle([-50.3, -32.75], [50.3, 32.75])]),
                        prism(Z_DIRECTION, 4, 7, mapArray(ears, at => circle(at, 10.04))),
                        prism(Z_DIRECTION, -1, 5, mapArray(ears, at => circle(at, 5.33))),
                        prism(X_DIRECTION, 49, 53, [rectangle([-24.74, 7.6], [-17.96, 22]), rectangle([-13.24, 7.6], [3.34, 22]), rectangle([7.74, 7.6], [21.64, 24])]),
                        prism(Y_DIRECTION, -36, -32, [
                                    rectangle([7.6, -43.4], [11.8, -33.8]), rectangle([7.6, -31.4], [13.7, -24.7]), rectangle([7.6, -20.4], [14.8, -4.7]),
                                    rectangle([7.6, 0], [11.8, 9.7])
                                ]),
                        prism(Z_DIRECTION, 27, 30, mapArray([[-18, 17], [-14, 13], [18, 13], [22, 17], [-18, -23], [-14, -19], [18, -19], [22, -23]], at => circle(at, 3)))
                    ]
                ], millimeter);
        const BOARD = [-0.1, -1.6];
        const mounts = mapArray(grid([-47, 47], [-27.9, 27.9]), at => [at[0] + BOARD[0], at[1] + BOARD[1]]);
        buildPiece(context, id + "standoffs", CHIP, [[prism(Z_DIRECTION, 1, 7.3, mapArray(mounts, at => circle(at, 5)))]], millimeter);
        buildPiece(context, id + "screws", MEDIUM_GRAY, [[prism(Z_DIRECTION, 28, 31.1, mapArray([mounts[2], mounts[3]], at => circle(at, 5.5)))],
                    [prism(Z_DIRECTION, 30, 32, mapArray([mounts[2], mounts[3]], at => hexagon(at, 2.5)))]], millimeter);
        buildOrangePi5(context, id + "board");
        movePort(context, id + "board", coordSystem(vector(BOARD[0], BOARD[1], 7) * millimeter, X_DIRECTION, Z_DIRECTION));
    };
