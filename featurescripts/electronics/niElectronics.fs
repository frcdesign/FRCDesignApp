FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

const SLATE = STANDARD_COLORS[StandardColor.DARK_GREY];
const DARK = STANDARD_COLORS[StandardColor.DARK_BLACK];

/** National Instruments' roboRIO 2.0, in millimeters, from its STEP file: its label up, its USB and Ethernet ports toward +Y. */
export const buildRoboRio = function(context is Context, id is Id)
    {
        const TOP = 20.91;
        const BOARD = 9.65;
        const HEADER = 12.2;
        const PIN_TOP = 18.6;

        const headers = [
                // DIO and PWM, then RS-232 and I2C, then RSL, RELAY and ANALOG IN
                [[-68.9, -56.3], [-60.2, 20.75]], [[60.3, -55.25], [69, 21.9]], [[-68.9, 23.7], [-60.2, 32.1]], [[-68.9, 35.2], [-57.7, 43.5]],
                [[-55, -67.4], [-46.5, -58.9]], [[-32.2, -67.5], [-0.7, -58.9]], [[0.8, -67.5], [32.3, -58.9]]
            ];
        // SPI and MXP, each with a key's gap in a wall
        const boxes = [[[39, 47.3], [48.5, 68]], [[-25.5, -33.9], [26.1, -24.1]]];
        const pocket = (bay, inset) => rectangle([bay[0][0] + inset, bay[0][1] + inset], [bay[1][0] - inset, bay[1][1] - inset]);
        const status = [57, 52, 44.5, 39.4, 34.4, 27];
        const buttons = [44.8, 54.9];

        buildPiece(context, id + "housing", SLATE, [[prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-73.08, -71.59], [73.08, 71.59], 8)])]], millimeter);
        const housing = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);
        for (var end in [0, TOP])
        {
            opChamfer(context, id + ("chamfer" ~ end), {
                        "entities" : qOwnedByBody(housing, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, end) * millimeter, Z_DIRECTION))
                            ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                        "chamferType" : ChamferType.EQUAL_OFFSETS,
                        "width" : 2.4 * millimeter
                    });
        }
        // Its ports stand on a block of their own, each section its own height
        buildPiece(context, id + "tower", SLATE, [[
                    prism(Z_DIRECTION, TOP - 1, 27.34, [rectangle([-32.4, 46.9], [-15, 69.5])]),
                    prism(Z_DIRECTION, TOP - 1, 34.71, [rectangle([-16, 46.9], [-8.3, 69.5])]),
                    prism(Z_DIRECTION, TOP - 1, 30.51, [rectangle([-9, 46.9], [11, 69.5])]),
                    prism(Z_DIRECTION, TOP - 1, 28.61, [rectangle([10, 46.9], [32.4, 69.5])]),
                    prism(Z_DIRECTION, TOP - 1, 22.76, mapArray([-24.8, 24.8], x => slot([x, 40.3], [x, 48], 8.7)))
                ]], millimeter);
        opBoolean(context, id + "joinTower", { "tools" : qUnion([housing, qCreatedBy(id + "tower", EntityType.BODY)->qBodyType(BodyType.SOLID)]),
                    "operationType" : BooleanOperationType.UNION });

        const usbB = portAt([-23.6, 61.05, 27.34], X_DIRECTION, Z_DIRECTION);
        const ethernet = portAt([21.65, 58.3, 28.61], X_DIRECTION, Z_DIRECTION);
        const usbA = mapArray([63.85, 55.3], y => portAt([1.5, y, 30.51], X_DIRECTION, Z_DIRECTION));
        const up = solid => { "at" : WORLD_COORD_SYSTEM, "solid" : solid };
        cutPorts(context, id + "pockets", housing, [
                    up(prism(Z_DIRECTION, BOARD, 40, concatenateArrays([
                                        mapArray(headers, bay => pocket(bay, 0)),
                                        mapArray(boxes, bay => pocket(bay, PORT_WALL)),
                                        // CAN and power
                                        [rectangle([-68.6, 47.8], [-59.7, 55.8]), rectangle([-47.3, 50.2], [-39.6, 67.9])]
                                    ]))),
                    // The groove between its halves, and its feet's
                    up(prism(Z_DIRECTION, 10.34, 11.02, outside(roundedRectangle([-71.5, -70.02], [71.5, 70.02], 6.5), 80))),
                    up(prism(Z_DIRECTION, TOP - 0.3, 30, [roundedRectangle([39.9, -68.9], [60.2, -58.2], 2)])),
                    up(prism(Z_DIRECTION, TOP - 1.2, 30, mapArray(buttons, x => circle([x, -63.4], 7.4)))),
                    // Its lights' windows, in its edge
                    up(prism(Z_DIRECTION, 17, 30, mapArray(status, y => rectangle([67.6, y - 1.4], [80, y + 1.4])))),
                    // Its SD card's slot
                    up(prism(Z_DIRECTION, 25, 40, [rectangle([-13.5, 52], [-11.8, 64])])),
                    up(prism(Z_DIRECTION, 34, 40, [rectangle([-14.3, 51.2], [-11, 64.8])])),
                    { "at" : usbB, "solid" : portPocket(12.4, 11.9, 10) },
                    { "at" : ethernet, "solid" : portPocket(16.7, 17.4, RJ45_DEPTH) },
                    { "at" : usbA[0], "solid" : portPocket(13, 6.1, 12) },
                    { "at" : usbA[1], "solid" : portPocket(13, 6.1, 12) }
                ]);

        // The circuit board, and the headers' bases on it
        buildPiece(context, id + "board", STANDARD_COLORS[StandardColor.BLUE_NITRILE], [[
                    prism(Z_DIRECTION, BOARD - 0.5, BOARD + 0.1, mapArray(headers, bay => pocket(bay, -PORT_WALL)))
                ]], millimeter);
        const bases = mapArray(headers, bay => pocket(bay, 0.7));
        buildPiece(context, id + "headers", DARK, [[prism(Z_DIRECTION, BOARD, HEADER, bases)]], millimeter);
        const TRIPLE = 3 * HEADER_PITCH;
        buildPins(context, id + "pins", HEADER - 0.1, PIN_TOP, concatenateArrays([
                        grid(spread(-64.55, 3, HEADER_PITCH), spread(-17.75, 10, TRIPLE)),
                        grid(spread(64.65, 3, HEADER_PITCH), spread(-16.7, 10, TRIPLE)),
                        grid(spread(-64.55, 3, HEADER_PITCH), [28]),
                        grid(spread(-63.3, 4, HEADER_PITCH), [39.4]),
                        grid([-50.75], [-63.2, -65.7]),
                        grid(spread(-16.45, 4, TRIPLE), spread(-63.2, 3, HEADER_PITCH)),
                        grid(spread(16.55, 4, TRIPLE), spread(-63.2, 3, HEADER_PITCH))
                    ]));

        buildPiece(context, id + "boxes", DARK, [[prism(Z_DIRECTION, BOARD - 0.5, TOP - 0.4, mapArray(boxes, bay => pocket(bay, 0)))],
                    [prism(Z_DIRECTION, BOARD + 1.5, TOP + 1, mapArray(boxes, bay => pocket(bay, 1.1)))]], millimeter);
        buildPins(context, id + "boxPins", BOARD + 1.4, PIN_TOP, concatenateArrays([
                        grid(spread(43.75, 2, HEADER_PITCH), spread(57.7, 5, HEADER_PITCH)),
                        grid(spread(0.3, 17, HEADER_PITCH), spread(-29, 2, HEADER_PITCH))
                    ]));

        // CAN's push-in terminals, then the power plug and its two screws
        buildPiece(context, id + "canBlock", DARK, [[prism(Z_DIRECTION, BOARD - 0.5, 22.6, [rectangle([-68.9, 47.5], [-59.4, 56.1])])],
                    [prism(Z_DIRECTION, 18, 30, [circle([-66.4, 53.6], 2.9), circle([-66.4, 50.1], 2.9)])]], millimeter);
        buildPiece(context, id + "canLevers", WHITE, [[
                    prism(Z_DIRECTION, 22, 24.6, [rectangle([-64.9, 52.1], [-61.7, 55.1]), rectangle([-64.9, 48.6], [-61.7, 51.6])])
                ]], millimeter);
        buildPiece(context, id + "power", DARK, [[
                    prism(Z_DIRECTION, BOARD - 0.5, 23.8, [rectangle([-46.8, 49.9], [-40, 68.2])]),
                    prism(Z_DIRECTION, 20, 29.85, [rectangle([-47.6, 55.7], [-36.5, 62.6])])
                ], [
                    prism(Z_DIRECTION, 22, 31, [rectangle([-42, 59.7], [-37.3, 62]), rectangle([-42, 56.3], [-37.3, 58.6])]),
                    prism(Z_DIRECTION, 18, 31, [circle([-42.9, 65.1], 3.8), circle([-42.9, 53.1], 3.8)])
                ]], millimeter);
        buildPiece(context, id + "powerScrews", MEDIUM_GRAY, [[
                    prism(Z_DIRECTION, 17.5, 20.5, [circle([-42.9, 65.1], 3.9), circle([-42.9, 53.1], 3.9)])
                ], [prism(Z_DIRECTION, 19.8, 21, [rectangle([-44.6, 64.8], [-41.2, 65.4]), rectangle([-44.6, 52.8], [-41.2, 53.4])])]], millimeter);

        buildUsbB(context, id + "usbB", usbB, 12.4, 11.9);
        buildUsbA(context, id + "usbA0", usbA[0], 13, 6.1, STANDARD_COLORS[StandardColor.STATUS_LIGHT]);
        buildUsbA(context, id + "usbA1", usbA[1], 13, 6.1, STANDARD_COLORS[StandardColor.STATUS_LIGHT]);
        buildRj45(context, id + "ethernet", ethernet, 16.7, 17.4, LIGHT_GRAY, true);

        buildPiece(context, id + "lights", LIGHT_GRAY, [[
                    prism(Y_DIRECTION, 20, 60, [[[16.8, 67.4], [20.5, 67.4], [20.5, 71], [18.2, 72.7], [16.8, 72.7]]])
                ], [
                    prism(Z_DIRECTION, 10, 30, mapArray([[58.35, 65], [53.35, 55.65], [45.85, 50.65], [40.75, 43.15], [35.75, 38.05], [28.35, 33.05], [15, 25.65]],
                            gap => rectangle([60, gap[0]], [80, gap[1]])))
                ]], millimeter);
        buildPiece(context, id + "buttons", STANDARD_COLORS[StandardColor.BLUE_NITRILE], [[prism(Z_DIRECTION, TOP - 1.5, TOP + 0.6, mapArray(buttons, x => circle([x, -63.4], 5.4)))]], millimeter);
        buildPiece(context, id + "inserts", STEEL_GRAY, [[prism(Z_DIRECTION, 20, 22.9, mapArray([-24.8, 24.8], x => circle([x, 40.3], 4.2)))],
                    [prism(Z_DIRECTION, 20.5, 24, mapArray([-24.8, 24.8], x => circle([x, 40.3], 2.4)))]], millimeter);
    };
