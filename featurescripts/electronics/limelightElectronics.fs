FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** Limelight's electronics, in millimeters, from its STEP files. */

/** The SystemCore, from SYSTEMCORE_SIMPLIFIED_STEP.step: its connectors face up, its USB ports toward -Y. */
export const buildSystemCore = function(context is Context, id is Id)
    {
        // Each a connector's opening, inside its raised rim
        const canPorts = mapArray([-8.2, 5.49, 19.2, 32.89, 46.6], x => [[x, 24.85], [x + 6.6, 32.24]]);
        const smartPorts = mapArray([-49.97, -42.8, -35.63, -28.46, -21.29, -14.12], x => [[x, -32.54], [x + 6.6, -22.46]]);
        const i2cPorts = [[[48.98, -25.25], [55.58, -12.63]], [[56.15, -25.25], [62.75, -12.63]]];
        const ports = concatenateArrays([canPorts, smartPorts, i2cPorts, [[[-63.05, -25.41], [-56.45, -18.03]], [[-41.6, 20.4], [-34.75, 31.65]]]]);
        const usbPorts = mapArray([4.99, 16.16, 27.33, 38.49], x => [[x, -30.72], [x + 6.94, -16.4]]);
        const jackOpening = [[53.96, 0.38], [60.6, 0.38], [60.6, 3.1], [63.36, 3.1], [63.36, 9.5], [60.6, 9.5], [60.6, 12.22], [53.96, 12.22]];

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 22.68, [roundedRectangle([-67.75, -35.75], [67.75, 35.75], 3)]),
                    // The housing's sides lean in 0.5 mm toward its top
                    prism(Z_DIRECTION, 22, 23.18, [roundedRectangle([-67.2, -35.2], [67.2, 35.2], 3)]),
                    prism(Z_DIRECTION, 22, 28.13, [
                                roundedRectangle([3.5, -32.21], [46.92, -14.91], 1.5),
                                roundedRectangle([41.32, -4.9], [66.18, 17.5], 1.5)
                            ]),
                    prism(Z_DIRECTION, 22, 24.18, concatenateArrays([
                                    mapArray(canPorts, port => rectangle([port[0][0] - 1.25, 23.61], [port[1][0] + 1.24, 33.48])),
                                    [
                                        rectangle([-64.24, -26.61], [-55.25, -16.84]),
                                        rectangle([-43.8, 18.59], [-32.55, 33.85]),
                                        roundedRectangle([-29.24, 22.84], [-13.24, 33.84], 2.5),
                                        circle([-50, 28.34], 5.8)
                                    ]
                                ])),
                    prism(Z_DIRECTION, 22, 24.68, [rectangle([-51.17, -33.74], [-6.33, -21.26]), rectangle([47.78, -26.43], [63.94, -11.41])])
                ], [
                    prism(Z_DIRECTION, -1, 30, [circle([-64, -32], 4.5), circle([64, -32], 4.5), circle([-64, 32], 4.5), circle([64, 32], 4.5)]),
                    prism(Z_DIRECTION, 14, 30, mapArray(ports, port => rectangle(port[0], port[1]))),
                    prism(Z_DIRECTION, 11.29, 30, mapArray(usbPorts, port => roundedRectangle(port[0], port[1], 1.5))),
                    // LINK, its display and CONF
                    prism(Z_DIRECTION, 17.83, 30, [roundedRectangle([-28.5, 23.58], [-13.98, 33.1], 1.75)]),
                    prism(Z_DIRECTION, 22.6, 30, [roundedRectangle([-32.21, -2.41], [2.35, 14.49], 1.5)]),
                    cylinder(Z_DIRECTION, [-50, 28.34], 3.56, 20, 30),
                    prism(Z_DIRECTION, 20.68, 30, [rectangle([-42.93, 19.45], [-33.41, 32.99])]),
                    // Under its Ethernet jack and inserts
                    prism(Z_DIRECTION, 18.5, 30, [rectangle([44.5, -1.7], [63.6, 14.3]), circle([-0.29, -30.56], 3.4), circle([50.71, -30.56], 3.4)])
                ]], millimeter);

        buildPiece(context, id + "jack", MEDIUM_GRAY,
            [[prism(Z_DIRECTION, 17.5, 28.62, [rectangle([43.43, -2.8], [64.08, 15.39])])],
            [prism(Z_DIRECTION, 18.5, 30, [jackOpening])]], millimeter);
        buildPiece(context, id + "usb", MEDIUM_GRAY,
            [[prism(Z_DIRECTION, 10, 26.48, mapArray(usbPorts, port => rectangle([port[0][0] + 0.61, -30.11], [port[1][0] - 0.61, -17.01])))],
            [prism(Z_DIRECTION, 14, 30, mapArray(usbPorts, port => rectangle([port[0][0] + 1, -29.7], [port[1][0] - 1, -17.4])))]], millimeter);
        buildPiece(context, id + "tongues", STANDARD_COLORS[StandardColor.BLUE_NITRILE],
            [[prism(Z_DIRECTION, 12, 25, mapArray(usbPorts, port => rectangle([port[0][0] + 1.4, -29.2], [port[0][0] + 3.3, -17.9])))]], millimeter);
        buildPiece(context, id + "link", MEDIUM_GRAY,
            [[prism(Z_DIRECTION, 16, 21, [slot([-24.13, 28.34], [-18.35, 28.34], 3.16)])],
            [prism(Z_DIRECTION, 18, 22, [slot([-24.13, 28.34], [-18.35, 28.34], 2.4)])]], millimeter);
        buildPiece(context, id + "display", STANDARD_COLORS[StandardColor.DARK_BLACK],
            [[prism(Z_DIRECTION, 21, 23.13, [rectangle([-23.03, -0.11], [0.05, 12.19])])]], millimeter);
        buildPiece(context, id + "lights", WHITE,
            [[prism(Z_DIRECTION, 21, 23.13, mapArray([-0.11, 4.49, 9.09], y => rectangle([-29.91, y], [-24.53, y + 3.1])))]], millimeter);
        buildPiece(context, id + "inserts", BRASS_YELLOW,
            [[prism(Z_DIRECTION, 18.4, 23.3, [circle([-0.29, -30.56], 4.34), circle([50.71, -30.56], 4.34)])],
            [prism(Z_DIRECTION, 18.45, 24, [circle([-0.29, -30.56], 2.5), circle([50.71, -30.56], 2.5)])]], millimeter);
    };
