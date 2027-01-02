FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The battery and its connector, the main breaker, AndyMark's power distribution and the terminal block, in millimeters, from their datasheets, CAD and pictures. */

const RED = STANDARD_COLORS[StandardColor.RED];
const LABEL = STANDARD_COLORS[StandardColor.DARK_BLACK];
const BREAKER_YELLOW = color(1, 0.76, 0.06);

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
 * Anderson's SB50, from its datasheet, lying on its labeled side, its nose toward -Y. What it gives no number for is scaled
 * off its drawing and picture. It plugs into one turned over about X.
 */
export const buildBatteryConnector = function(context is Context, id is Id)
    {
        const HALF = 7.95;
        const NOSE = -24;
        const SHOULDER = -9.3;
        const wires = [-9.5, 9.5];
        // Two barrels, flat below, joined by a web the holes go through. Loops across Y are [z, x].
        const barrel = roundedLoop([[0, 3], [2 * HALF, 3], [2 * HALF, 17.55], [0, 17.55]], [0, 3, 6.5, 1]);
        // Their ends and the nose's sides cross the barrel's round at an angle, as a face that fades into it may not unite
        const rib = [[1.5, 8], [13.5, 8], [13.5, 17.15], [9.4, 18.4, 11.63, 18.05], [1.5, 18.4]];

        buildPiece(context, id + "housing", RED, [
                    concatenateArrays([
                            bothSides([prism(Y_DIRECTION, SHOULDER, 24, [barrel])], X_DIRECTION),
                            mapArray([0.96, 7.3, 13.7, 20], y => bothSides([prism(Y_DIRECTION, y - 0.7, y + 0.7, [rib])], X_DIRECTION))->concatenateArrays(),
                            [
                                prism(Y_DIRECTION, SHOULDER, 24, [rectangle([0, -3.5], [11, 3.5])]),
                                prism(Y_DIRECTION, NOSE, SHOULDER + 1, [roundedRectangle([HALF, -17.05], [2 * HALF - 0.4, 17.05], 0.8)])
                            ]
                        ]),
                    // Its nose is open below and in front, where the other's contacts slide in
                    concatenateArrays([
                            bothSides([prism(Y_DIRECTION, NOSE - 1, SHOULDER, [rectangle([HALF - 1, 3.2], [14.3, 16])])], X_DIRECTION),
                            mapArray(wires, x => cylinder(Y_DIRECTION, [HALF, x], 11.4, 5, 25))
                        ])
                ], millimeter);
        for (var x in wires)
        {
            buildPiece(context, id + (x < 0 ? "positiveContact" : "negativeContact"), LIGHT_GRAY, [[
                            cylinder(Y_DIRECTION, [HALF, x], 7.2, -6, 11),
                            prism(X_DIRECTION, x - 3.55, x + 3.55, [[[-5, 8.6], [-5, 11], [-20.5, 11], [-22, 9.6], [-22, HALF + 0.1], [-19.5, HALF + 0.1], [-17.5, 8.6]]])
                        ]], millimeter);
            buildPiece(context, id + (x < 0 ? "positiveWire" : "negativeWire"), x < 0 ? RED : BLACK, [[cylinder(Y_DIRECTION, [HALF, x], 8, 10, 28)]], millimeter);
        }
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
                    // Their nuts, up by a lug's thickness
                    eachStud(13.2, 14.6, at => circle(at, 12.6)),
                    eachStud(14.4, 19.4, at => hexagon(at, 10)),
                    // M6
                    eachStud(10, 21.2, at => circle(at, 6))
                ], concatenateArrays(mapArray(studs, at => mapArray([18, 19, 20], z => tube([at[0], at[1], z], Z_DIRECTION, 5.2, 7, 0.5))))], millimeter);
        buildPiece(context, id + "trip", RED, [[prism(Z_DIRECTION, 35, 41.5, [slot([9.8, 0], [14.4, 0], 4.3)])]], millimeter);
        // Pulling it out trips the breaker, and pushing it back resets it
        buildPiece(context, id + "reset", STANDARD_COLORS[StandardColor.CAN_HIGH], [[
                    prism(Z_DIRECTION, 27, 31.5, [[[-15.4, -5], [-14.6, -8.2], [-10.5, -8.9], [2.6, -13.2], [4.3, -8.1], [-6, -4.6], [-6, -4]]]),
                    prism(Z_DIRECTION, 31, 33, [[[-10.5, -8.9], [2.6, -13.2], [4.3, -8.1], [-8.8, -3.7]]])
                ]], millimeter);
    };

/**
 * CZH-LABS' 2x12 position module, the one with push-in terminals, its board and terminals sized as in Citrus Circuits' 2022
 * CAD. TODO: assumed: its terminals' insides and its colors.
 */
export const buildTerminalBlock = function(context is Context, id is Id)
    {
        const top = 1.6;
        const green = color(0.24, 0.6, 0.36);
        buildPiece(context, id + "board", STANDARD_COLORS[StandardColor.PCB_GREEN], [[prism(Z_DIRECTION, 0, top, [roundedRectangle([-34, -18], [34, 18], 1)])]], millimeter);

        // Its ends' screw terminals, for 12 AWG
        for (var side in [-1, 1])
        {
            const end = id + ("end" ~ (side + 1));
            const wires = [-3.75, 3.75];
            buildPiece(context, end + "block", green, [
                        [prism(Y_DIRECTION, -7.99, 7.99, [mapArray([[21.8, 1.3], [33, 1.3], [33, 11.5], [31.2, 18.87], [23.4, 18.87], [21.8, 13]], point => [point[1], side * point[0]])])],
                        [
                            prism(X_DIRECTION, min(side * 26, side * 34), max(side * 26, side * 34), mapArray(wires, y => rectangle([y - 2.5, 4.6], [y + 2.5, 10.6]))),
                            prism(Z_DIRECTION, 16.5, 20, mapArray(wires, y => circle([side * 27.3, y], 4.6)))
                        ]
                    ], millimeter);
            // Each wire's cage, and the screw that closes it
            buildPiece(context, end + "cages", MEDIUM_GRAY, [
                        [
                            prism(X_DIRECTION, min(side * 25, side * 32.4), max(side * 25, side * 32.4), mapArray(wires, y => rectangle([y - 2.7, 4.4], [y + 2.7, 10.8]))),
                            prism(Z_DIRECTION, 10.5, 17.6, mapArray(wires, y => circle([side * 27.3, y], 4))),
                            prism(Z_DIRECTION, -1.9, 5, mapArray(wires, y => circle([side * 27.3, y], 1.2)))
                        ],
                        [
                            prism(X_DIRECTION, min(side * 26.5, side * 34), max(side * 26.5, side * 34), mapArray(wires, y => rectangle([y - 1.9, 5.2], [y + 1.9, 10]))),
                            prism(Z_DIRECTION, 16.8, 20, mapArray(wires, y => rectangle([side * 27.3 - 2.5, y - 0.35], [side * 27.3 + 2.5, y + 0.35])))
                        ]
                    ], millimeter);
        }

        // Its 24 outputs, 3.5 mm apart in two rows
        const height = 16.51;
        for (var side in [-1, 1])
        {
            const row = id + ("row" ~ (side + 1));
            const at = portAt([0, side * 17.15, top - 0.1 + height / 2], vector(-side, 0, 0), vector(0, side, 0));
            buildPushTerminals(context, row, at, 12, 3.5, height, green);
            buildLevers(context, id + ("reach" ~ (side + 1)), at, 12, 3.5, height, 1.4);
            buildPiece(context, row + "back", green, [[prism(Y_DIRECTION, min(side * 4.6, side * 11), max(side * 4.6, side * 11), [rectangle([top - 0.1, -21.4], [top - 0.1 + height, 21.4])])]], millimeter);
            buildPins(context, row + "pins", -1.9, 2, grid(spread(0, 12, 3.5), [side * 7.9]));
        }
    };

/** AndyMark's power distribution, from its STEP file, centered on its holes: its battery's wires toward -X. */
export const buildAndyMarkPowerDistribution = function(context is Context, id is Id)
    {
        const TOP = 17.72;
        const PITCH = 7.5;
        const outline = [
                [-122.06, -51.04], [108, -51.04], [110.7, -48.36], [110.7, 48.36], [108, 51.04], [-122.06, 51.04], [-124.76, 48.36], [-124.76, -48.36]
            ];
        const mounts = [[-101.6, -44.45], [101.6, -44.45], [-101.6, 44.45], [101.6, 44.45]];
        buildPiece(context, id + "housing", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[
                        prism(Z_DIRECTION, 0, TOP, [outline]),
                        prism(Z_DIRECTION, 16, 23.56, [rectangle([-105.4, -15.5], [-94.5, 18.8])])
                    ], [
                        prism(Z_DIRECTION, 7.7, 20, [rectangle([-89.7, -60], [93.4, -23]), rectangle([-90.7, 23.6], [92.4, 60])]),
                        prism(Z_DIRECTION, 7.2, 25, [rectangle([-130, -10.3], [-95.9, 13.7])]),
                        prism(Z_DIRECTION, 11.38, 20, mapArray(mounts, at =>
                                    [[at[0] - 4.75, at[1] < 0 ? -60 : 60], [at[0] + 4.75, at[1] < 0 ? -60 : 60], [at[0] + 4.75, at[1] < 0 ? -41.7 : 41.7], [at[0], at[1] < 0 ? -38.95 : 38.95], [at[0] - 4.75, at[1] < 0 ? -41.7 : 41.7]]))
                    ]], millimeter);

        // An output's outline, its lever's, and its wire's opening, on the side of `side`
        const across = (side, loop) => side > 0 ? loop : mirroredLoop(loop, 0);
        const block = [[24.24, 7], [24.24, 25.7], [27.3, 28.4], [36.2, 32.4], [42, 30.7], [49.24, 20.55], [49.24, 7]];
        const lever = [[35, 31], [37.1, 33.04], [43.5, 35.92], [43.9, 35.1], [41, 30]];
        const opening = [[52, 25.9], [42.7, 20.94], [46.06, 13.06], [52, 15.8]];
        for (var side in [1, -1])
        {
            const start = side > 0 ? -88.96 : -88.32;
            const centers = isRed => mapArray(filter(range(0, 23), i => ((i % 2 == 0) == (side > 0)) == isRed), i => start + (i + 0.5) * PITCH);
            const name = side > 0 ? "Far" : "Near";
            const cap = side > 0 ? [-90.01, -88.5] : [91.2, 92.73];
            buildPiece(context, id + ("negative" ~ name), LABEL, [
                        concatenateArrays([
                                [prism(X_DIRECTION, start, start + 24 * PITCH, [across(side, block)]), prism(X_DIRECTION, cap[0], cap[1], [across(side, block)])],
                                mapArray(centers(false), x => prism(X_DIRECTION, x - 3.6, x + 3.6, [across(side, lever)]))
                            ]),
                        mapArray(concatenateArrays([centers(false), centers(true)]), x => prism(X_DIRECTION, x - 3.1, x + 3.1, [across(side, opening)]))
                    ], millimeter);
            buildPiece(context, id + ("positive" ~ name), RED, [
                        concatenateArrays(mapArray(centers(true), x => [
                                        prism(X_DIRECTION, x - PITCH / 2, x + PITCH / 2, [across(side, [[24.19, 7], [24.19, 25.72], [27.28, 28.45], [36.2, 32.46], [42.03, 30.75], [49.29, 20.57], [49.29, 7]])]),
                                        prism(X_DIRECTION, x - 3.6, x + 3.6, [across(side, lever)])
                                    ])),
                        mapArray(centers(true), x => prism(X_DIRECTION, x - 3, x + 3, [across(side, opening)]))
                    ], millimeter);
        }

        // Its battery's terminals: their outline and lever across Y, their wires' openings toward -X
        const battery = { "negativeBattery" : [-9.62, 1.43, LABEL], "positiveBattery" : [1.4, 12, RED] };
        for (var name, terminal in battery)
        {
            const middle = (terminal[0] + terminal[1]) / 2 - 0.2;
            buildPiece(context, id + name, terminal[2], [[
                            prism(Y_DIRECTION, terminal[0], terminal[1], [[[6.7, -96.7], [6.7, -124.5], [34.9, -124.5], [37, -121.6], [37, -100], [39.3, -99.2], [39.3, -96.7]]]),
                            prism(Y_DIRECTION, middle - 4.4, middle + 4.4, [[[39.88, -100.2], [39.88, -128.3], [39.18, -128.7], [36.3, -126.44], [35.6, -125.2], [35.78, -124.02], [37.28, -121.72], [36.6, -120], [36.6, -100.2]]])
                        ], [prism(X_DIRECTION, -126, -112, [roundedRectangle([middle - 4.2, 12.6], [middle + 4.2, 23.5], 2)])]], millimeter);
        }

        // A breaker in each of its slots
        const breakers = concatenateArrays([
                    mapArray(range(0, 11), i => rectangle([-91.42 + 15 * i, 1.18], [-81.12 + 15 * i, 22.52])),
                    mapArray(range(0, 11), i => rectangle([-81.18 + 15 * i, -22.3], [-70.88 + 15 * i, -0.96]))
                ]);
        buildPiece(context, id + "breakers", BREAKER_YELLOW, [[prism(Z_DIRECTION, 17.5, 35.25, breakers)]], millimeter);
    };
