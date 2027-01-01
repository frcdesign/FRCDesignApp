FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** CTR Electronics' devices, in millimeters, from its STEP files. */

const CLEAR = STANDARD_COLORS[StandardColor.CLEAR_POLYCARBONATE];
const LABEL = STANDARD_COLORS[StandardColor.DARK_BLACK];
const RED = STANDARD_COLORS[StandardColor.RED];
const YELLOW = STANDARD_COLORS[StandardColor.CAN_HIGH];
const GREEN = STANDARD_COLORS[StandardColor.CAN_LOW];
const BLUE = STANDARD_COLORS[StandardColor.BLUE_NITRILE];
const ORANGE = STANDARD_COLORS[StandardColor.REV_ORANGE];
const BREAKER_YELLOW = color(1, 0.76, 0.06);
const SLATE = color(0.25, 0.25, 0.25);

/** A clear housing `reach` from its middle to its sides, its edges rounded. */
function buildHousing(context is Context, id is Id, reach is array, radius is number, height is number) returns Query
{
    buildPiece(context, id + "body", CLEAR, [[prism(Z_DIRECTION, 0, height, [roundedRectangle([-reach[0], -reach[1]], reach, radius)])]], millimeter);
    const body = qCreatedBy(id + "body", EntityType.BODY)->qBodyType(BodyType.SOLID);
    for (var end in [0, height])
    {
        opFillet(context, id + ("fillet" ~ end), {
                    "entities" : qOwnedByBody(body, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, end) * millimeter, Z_DIRECTION))
                        ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                    "radius" : 2.5 * millimeter
                });
    }
    return body;
}

/** The CANivore, from CANivore.STEP: its label up, its terminals toward -Y and its USB-C port toward +Y. */
export const buildCanivore = function(context is Context, id is Id)
    {
        const HEIGHT = 19.3;
        // Notched at the two corners its screws go through
        const label = roundedLoop([
                    [-16.5, -16.4], [-7.3, -16.4], [-7.3, -24.38], [16.5, -24.38], [16.5, 16.4], [7.3, 16.4], [7.3, 24.38], [-16.5, 24.38]
                ], [2.5, 3, 2.5, 4, 2.5, 3, 2.5, 4]);

        const housing = buildHousing(context, id + "housing", [19.69, 27.56], 7, HEIGHT);
        const terminals = portAt([0, -27.56, 11.98], X_DIRECTION, -Y_DIRECTION);
        const usbC = portAt([0, 26.6, 9.39], -X_DIRECTION, Y_DIRECTION);
        cutPorts(context, id + "ports", housing, [
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 1.02, HEIGHT + 1, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, -1, 1.02, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, -1, 4.31, [circle([-11.43, -20.32], 5.08), circle([11.43, 20.32], 5.08)]) },
                    { "at" : terminals, "solid" : portPocket(14.8, 8.7, 7) },
                    { "at" : usbC, "solid" : prism(Z_DIRECTION, 0, 2, [slot([-2.8, 0], [2.8, 0], 3.9)]) },
                    { "at" : usbC, "solid" : usbCPocket() }
                ]);
        buildPiece(context, id + "label", LABEL, [[
                    prism(Z_DIRECTION, HEIGHT - 1.2, HEIGHT - 0.5, [mapArray(label, point => size(point) == 4 ?
                                    [point[0] * 0.997, point[1] * 0.998, point[2] * 0.997, point[3] * 0.998] : [point[0] * 0.997, point[1] * 0.998])])
                ]], millimeter);
        buildPushTerminals(context, id + "terminals", terminals, 4, 3.5, 8.7, STANDARD_COLORS[StandardColor.LIGHTER_BLACK]);
        buildUsbC(context, id + "usbC", usbC);
        buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.CAN_LOW],
            [[prism(Z_DIRECTION, HEIGHT - 1, HEIGHT - 0.45, mapArray([-7.62, -2.54, 2.54, 7.62], x => circle([x, 15.24], 2.03)))]], millimeter);
    };

/** The Pigeon 2.0, from Pigeon 2.STEP: its label up, and its wires toward +Y. */
export const buildPigeon = function(context is Context, id is Id)
    {
        const HEIGHT = 12.954;
        const LABEL_HEIGHT = HEIGHT - 0.12;
        const housing = buildHousing(context, id + "housing", [22.479, 22.479], 7.5, HEIGHT);
        // Notched at the two corners its screws go through
        const label = roundedLoop([
                    [-19.3, -19.3], [10.6, -19.3], [10.6, -10.6], [19.3, -10.6], [19.3, 19.3], [-10.6, 19.3], [-10.6, 10.6], [-19.3, 10.6]
                ], [3.5, 2, 4, 2, 3.5, 2, 4, 2]);
        cutPorts(context, id + "labels", housing, [
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 1, HEIGHT + 1, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, -1, 1, [label]) },
                    // Its screws' heads
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, 9.398, HEIGHT + 1, [circle([-14.478, 14.478], 4.826), circle([14.478, -14.478], 4.826)]) }
                ]);
        buildPiece(context, id + "label", LABEL, [[prism(Z_DIRECTION, HEIGHT - 1.2, LABEL_HEIGHT, [label])]], millimeter);
        buildPiece(context, id + "lights", CLEAR, [[
                    prism(Z_DIRECTION, HEIGHT - 1.2, HEIGHT - 0.05, [slot([-18.4, 0], [-16.5, 0], 2.1), slot([16.5, 0], [18.4, 0], 2.1)])
                ]], millimeter);
        // Its two cables leave through these, one's wires in each
        const middle = 5.8;
        buildPiece(context, id + "bushings", CLEAR, [[cylinder(Y_DIRECTION, [middle, -5.1], 7.4, 20, 23.9), cylinder(Y_DIRECTION, [middle, 5.15], 6, 20, 23.9)]], millimeter);
        const wire = (x, z) => cylinder(Y_DIRECTION, [middle + z, x], 1.7, 21, 24.6);
        const wires = { "red" : [wire(-6.1, 1), RED], "black" : [wire(-4.1, 1), LABEL], "yellow" : [wire(4.2, 0), YELLOW], "green" : [wire(6.1, 0), GREEN] };
        for (var color, cable in wires)
        {
            buildPiece(context, id + color, cable[1], [[cable[0]]], millimeter);
        }
        buildPiece(context, id + "canOut", YELLOW, [[wire(-6.1, -1)]], millimeter);
        buildPiece(context, id + "canOutLow", GREEN, [[wire(-4.1, -1)]], millimeter);
    };

/** The CANrange, from CANrange CAD.STEP: its window up, and its terminals toward -Y. */
export const buildCanRange = function(context is Context, id is Id)
    {
        const HEIGHT = 18.034;
        const SIDE = 17.272;
        const housing = buildHousing(context, id + "housing", [SIDE, SIDE], 4.5, HEIGHT);
        const label = roundedLoop([
                    [-14.2, -14.2], [14.2, -14.2], [14.2, -3.7], [8.7, -3.7], [8.7, 3.7], [14.2, 3.7], [14.2, 14.2], [-14.2, 14.2],
                    [-14.2, 3.7], [-8.7, 3.7], [-8.7, -3.7], [-14.2, -3.7]
                ], [1.6, 1.6, 1, 3.6, 3.6, 1, 1.6, 1.6, 1, 3.6, 3.6, 1]);
        const window = roundedRectangle([-4.9, -3.65], [4.9, 3.65], 0.9);
        const screws = [circle([-12.7, 0], 5.08), circle([12.7, 0], 5.08)];
        const terminals = portAt([0, -SIDE, 7.18], X_DIRECTION, -Y_DIRECTION);
        cutPorts(context, id + "ports", housing, [
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 1.02, HEIGHT + 1, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, -1, 1.02, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, -1, 3.302, screws) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 2.794, HEIGHT + 1, screws) },
                    { "at" : terminals, "solid" : portPocket(14.8, 8.45, 7) }
                ]);
        buildPiece(context, id + "label", LABEL, [[prism(Z_DIRECTION, HEIGHT - 1.2, HEIGHT - 0.25, [label])]], millimeter);
        cutPorts(context, id + "window", qUnion([housing, qCreatedBy(id + "label", EntityType.BODY)->qBodyType(BodyType.SOLID)]),
            [{ "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 3, HEIGHT + 1, [window]) }]);
        buildPiece(context, id + "frame", CLEAR, [[prism(Z_DIRECTION, HEIGHT - 3.2, HEIGHT, [roundedRectangle([-4.95, -3.7], [4.95, 3.7], 1)])],
                    [prism(Z_DIRECTION, HEIGHT - 2.5, HEIGHT + 1, [rectangle([-3.7, -2.4], [3.7, 2.4])])]], millimeter);
        buildPiece(context, id + "sensor", STANDARD_COLORS[StandardColor.LIMELIGHT_LENS], [[prism(Z_DIRECTION, HEIGHT - 2.6, HEIGHT - 1.4, [rectangle([-3.8, -2.5], [3.8, 2.5])])]], millimeter);
        buildPushTerminals(context, id + "terminals", terminals, 4, 3.5, 8.45, STANDARD_COLORS[StandardColor.LIGHTER_BLACK]);
        buildLevers(context, id + "levers", terminals, 4, 3.5, 8.45, 2.286);
    };

/**
 * WCP's Through Bore Encoder, from WCP-1655.step and its drawing: its shaft up through the origin, its plug toward +X, and
 * a hex pocket on each side of its mounting hole for a #10 screw's nut.
 */
export const buildWcpThroughBoreEncoder = function(context is Context, id is Id)
    {
        const HEIGHT = 15.875;
        const END = 46.03;
        const SIDE = 12.7;
        const past = HEIGHT + 1;
        const outline = [
                [0, -SIDE], [END - 1.8, -SIDE], [END, 1.8 - SIDE, END - 0.53, 0.53 - SIDE], [END, SIDE - 1.8], [END - 1.8, SIDE, END - 0.53, SIDE - 0.53],
                [0, SIDE], [0, -SIDE, -SIDE, 0]
            ];
        // Corners along Y
        const hex = function(x is number, across is number) returns array
            {
                return mapArray(range(0, 5), i => [x + across / sqrt(3) * sin(60 * degree * i), across / sqrt(3) * cos(60 * degree * i)]);
            };
        const screws = mapArray([[14.25, -8.46], [14.25, 8.46], [28.75, -8.46], [28.75, 8.46]], center => circle(center, 5));
        buildPiece(context, id + "housing", BLACK, [
                    [prism(Z_DIRECTION, 0, HEIGHT, [outline])],
                    [
                        prism(Z_DIRECTION, -1, past, [circle([0, 0], 18.6)]),
                        prism(Z_DIRECTION, -1, 0.9, [circle([0, 0], 21)]),
                        prism(Z_DIRECTION, HEIGHT - 0.9, past, [circle([0, 0], 21)]),
                        prism(Z_DIRECTION, -1, 4.763, [hex(25.4, 9.652)]),
                        prism(Z_DIRECTION, HEIGHT - 6.35, past, [hex(25.4, 9.652)]),
                        prism(Z_DIRECTION, HEIGHT - 1.1, past, screws),
                        // Its plug's pocket, and the notch over its latch
                        prism(X_DIRECTION, 38, END + 1, [rectangle([-9.5, 7.3], [9.5, 13.6])]),
                        prism(Z_DIRECTION, 12, past, [rectangle([36.6, -4.4], [END + 1, 4.4])])
                    ]
                ], millimeter);
        // Its hub, which turns with its shaft
        buildPiece(context, id + "hub", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [
                    [prism(Z_DIRECTION, 0.27, HEIGHT - 0.27, [circle([0, 0], 17)]), prism(Z_DIRECTION, 3, HEIGHT - 3, [circle([0, 0], 19)])],
                    [prism(Z_DIRECTION, -1, past, [hex(0, 12.8)])]
                ], millimeter);
        buildPiece(context, id + "screws", STANDARD_COLORS[StandardColor.DARK_BLACK], [[prism(Z_DIRECTION, HEIGHT - 2, HEIGHT - 0.6, mapArray([[14.25, -8.46], [14.25, 8.46], [28.75, -8.46], [28.75, 8.46]], center => circle(center, 4.2)))]], millimeter);
        buildPiece(context, id + "plug", WHITE, [
                    [prism(X_DIRECTION, 37.5, 45.6, [rectangle([-9.1, 7.2], [9.1, 12.9])])],
                    [prism(X_DIRECTION, 39.5, 47, [rectangle([-8, 8], [8, 12.1])])]
                ], millimeter);
    };

/** The CANcoder, from WCP-1484.step: over its magnet's axis, its housing's mounting face down, and its wires toward -Y. */
export const buildCanCoder = function(context is Context, id is Id)
    {
        const HEIGHT = 12.87;
        // The housing `inset` from its outside, which its cover's edges round in to
        const outline = function(from is number, to is number, inset is number) returns array
            {
                return [
                        prism(Z_DIRECTION, from, to, [circle([0, 0], 2 * (10.27 - inset))]),
                        prism(Z_DIRECTION, from, to, [hull([[-6.452, -3.713, 4.42 - inset], [6.452, 3.713, 4.42 - inset]])]),
                        prism(Z_DIRECTION, from, to, [roundedLoop(rectangle([inset - 8.38, inset - 16.64], [8.38 - inset, 0]), [1.4, 1.4, 0, 0])])
                    ];
            };
        const wirePorts = [rectangle([-5.4, 3.2], [-0.45, 6.9]), rectangle([0.45, 3.2], [5.4, 6.9])];
        buildPiece(context, id + "housing", CLEAR, [
                    concatenateArrays([outline(0, 11.6, 0), outline(11, 12.3, 0.45), outline(12, HEIGHT, 1.05), [prism(Z_DIRECTION, 11, 13.54, [rectangle([-1.35, 5], [1.35, 9.1])])]]),
                    [
                        // Over its magnet, then its screw's
                        prism(Z_DIRECTION, -1, 0.72, [circle([0, 0], 6.73)]),
                        prism(Z_DIRECTION, 11.4, HEIGHT + 1, [circle([0, -5.715], 4.06)]),
                        prism(Y_DIRECTION, -17, -13, mapArray(wirePorts, port => mapArray(port, point => [point[1], point[0]])))
                    ]
                ], millimeter);
        buildPiece(context, id + "screw", STEEL_GRAY, [[prism(Z_DIRECTION, 11, 12.4, [circle([0, -5.715], 3.4)])]], millimeter);
        // CTRE's pictures show two of each CAN wire, twisted together. TODO: assumed: their order
        const wires = { "black" : [[-4.6], LABEL], "green" : [[-3.05, 3.05], GREEN], "yellow" : [[-1.5, 1.5], YELLOW], "red" : [[4.6], RED] };
        for (var color, cable in wires)
        {
            buildPiece(context, id + color, cable[1], [mapArray(cable[0], x => cylinder(Y_DIRECTION, [4.9, x], 1.3, -18.6, -12.5))], millimeter);
        }
    };

/**
 * The Talon FXS on its mounting plate, from WCP-1692.step and its drawing, in inches: its label up, its data port toward +X
 * and its power terminals toward -X.
 */
export const buildTalonFxs = function(context is Context, id is Id)
    {
        const LABEL_HEIGHT = 0.976;
        const stud = (at, diameter, top) => prism(Z_DIRECTION, 0.8, top, [circle(at, diameter), circle(at, 0.1)]);
        buildPiece(context, id + "plate", LABEL, [[prism(Z_DIRECTION, 0, 0.126, [hull([[-2, 0, 0.25], [-1.53, -0.465, 0.25], [1.53, -0.465, 0.25], [2, 0, 0.25], [1.53, 0.465, 0.25], [-1.53, 0.465, 0.25]])])]]);
        buildPiece(context, id + "housing", BLACK, [
                    [prism(Z_DIRECTION, 0.1, 0.705, [roundedRectangle([-1.531, -0.711], [1.531, 0.711], 0.265)])],
                    // TODO: assumed: where its motor's sensor port is, from CTRE's picture
                    [prism(X_DIRECTION, 1.3, 1.6, [rectangle([-0.33, 0.36], [0.33, 0.63])])]
                ]);
        buildPiece(context, id + "sensorPort", WHITE, [
                    [prism(X_DIRECTION, 1.25, 1.5, [rectangle([-0.34, 0.35], [0.34, 0.64])])],
                    [prism(X_DIRECTION, 1.3, 1.6, [rectangle([-0.29, 0.4], [0.29, 0.59])])]
                ]);
        const labelLoop = roundedRectangle([-0.742, -0.635], [1.447, 0.635], 0.14);
        buildPiece(context, id + "cover", CLEAR, [
                    [prism(Z_DIRECTION, 0.69, 0.985, [roundedRectangle([-1.527, -0.708], [1.527, 0.708], 0.262)])],
                    [
                        prism(Z_DIRECTION, 0.86, 1.1, [roundedLoop([[-2, -0.52], [-1.45, -0.5], [-1.122, -0.3], [-1.122, 0.3], [-1.45, 0.5], [-2, 0.52]], [0, 0.1, 0.1, 0.1, 0.1, 0])]),
                        prism(Z_DIRECTION, 0.95, 1.1, [labelLoop])
                    ]
                ]);
        buildPiece(context, id + "label", LABEL, [[prism(Z_DIRECTION, 0.9, LABEL_HEIGHT, [roundedRectangle([-0.745, -0.638], [1.45, 0.638], 0.143)])]]);
        // Its data port's, its two screws' and its lights' windows
        buildPiece(context, id + "portCover", CLEAR, [[
                    prism(Z_DIRECTION, 0.9, 1.045, [roundedRectangle([0.786, -0.304], [1.096, 0.304], 0.05)]),
                    prism(Z_DIRECTION, 0.9, 1.025, [slot([0.735, -0.184], [0.9, -0.184], 0.22)]),
                    prism(Z_DIRECTION, 0.9, 1.025, [slot([0.98, 0.184], [1.19, 0.184], 0.22)]),
                    prism(Z_DIRECTION, 0.9, 0.995, [slot([0.75, -0.58], [0.75, -0.49], 0.055)]),
                    prism(Z_DIRECTION, 0.9, 0.995, [slot([0.75, 0.49], [0.75, 0.58], 0.055)])
                ]]);
        buildPiece(context, id + "screws", STANDARD_COLORS[StandardColor.LIGHTER_BLACK], [[prism(Z_DIRECTION, 1, 1.06, [circle([0.735, -0.184], 0.15), circle([1.19, 0.184], 0.15)])]]);
        buildPiece(context, id + "terminals", ZINC_COATED_STEEL, [[
                    stud([0.14, 0.4], 0.262, 1.0687), stud([0.14, 0], 0.262, 1.0687), stud([0.14, -0.4], 0.262, 1.0687),
                    stud([-0.96, 0.4], 0.262, 1.0687), stud([-0.96, -0.4], 0.262, 1.0687),
                    stud([-1.26, 0.15], 0.213, 0.928), stud([-1.26, -0.15], 0.213, 0.928)
                ]]);
        buildPiece(context, id + "inserts", BRASS_YELLOW, [[
                    stud([-0.2, 0], 0.2, 1), stud([-0.93, 0], 0.2, 1), stud([-1.27, 0.46], 0.17, 0.995), stud([-1.27, -0.46], 0.17, 0.995)
                ]]);
    };

/** The Voltage Regulator Module, from CTRE's guide and pictures, and FRCDesignLib's sketch of it: its label up, its input toward +Y. */
export const buildVoltageRegulatorModule = function(context is Context, id is Id)
    {
        const TOP = 18.6;
        const TERMINALS = 19.31;
        const wires = STANDARD_COLORS[StandardColor.DARK_BLACK];
        const side = [28.194, 25.781];
        // Notched at its corners, over the ears its screws go through
        const notch = [20.63, 18.33];
        const quarter = [[side[0], notch[1]], notch, [notch[0], side[1]]];
        const outline = concatenateArrays([
                    quarter,
                    reverse(mapArray(quarter, point => [-point[0], point[1]])),
                    mapArray(quarter, point => [-point[0], -point[1]]),
                    reverse(mapArray(quarter, point => [point[0], -point[1]]))
                ]);

        buildPiece(context, id + "housing", BLACK, [[
                        prism(Z_DIRECTION, 0, TOP, [roundedLoop(outline, concatenateArrays(makeArray(4, [1.5, 2, 1.5])))]),
                        prism(Z_DIRECTION, 0, 10, [roundedRectangle([-28, -25.6], [28, 25.6], 4.5)])
                    ]], millimeter);
        const housing = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);

        const terminals = [
                { "id" : "twelve", "at" : portAt([-21.2, 0, TERMINALS], Y_DIRECTION, Z_DIRECTION), "wires" : 8 },
                { "id" : "five", "at" : portAt([21.2, 0, TERMINALS], -Y_DIRECTION, Z_DIRECTION), "wires" : 8 },
                { "id" : "input", "at" : portAt([0, 18, TERMINALS], X_DIRECTION, Z_DIRECTION), "wires" : 2 }
            ];
        cutPorts(context, id + "ports", housing, append(
                    mapArray(terminals, block => { "at" : block.at, "solid" : portPocket(block.wires * 3.5 + 0.8, 9, 7) }),
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, TOP - 1, TOP + 1, [circle([-6.9, -18.7], 5), circle([6.9, -18.7], 5)]) }));
        for (var block in terminals)
        {
            buildPushTerminals(context, id + block.id, block.at, block.wires, 3.5, 9, wires);
        }
        buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.LIGHTER_BLACK],
            [[prism(Z_DIRECTION, TOP - 1.5, TOP + 0.15, [circle([-6.9, -18.7], 5.2), circle([6.9, -18.7], 5.2)])]], millimeter);
    };

/** The Power Distribution Panel 2.0, from its STEP file: its label up, its battery terminals toward -X, its breakers in. */
export const buildPowerDistributionPanel = function(context is Context, id is Id)
    {
        const TOP = 19.06;
        const PITCH = 7.5;
        // Where its two rows of twelve terminals start
        const STARTS = [-83.3, 8.3];
        // Its corners are lower, for its screws
        const quarter = [[116.4, 37.84], [103.03, 37.84], [103.03, 51.9]];
        const upper = concatenateArrays([
                    quarter,
                    reverse(mapArray(quarter, point => [-point[0], point[1]])),
                    mapArray(quarter, point => [-point[0], -point[1]]),
                    reverse(mapArray(quarter, point => [point[0], -point[1]]))
                ]);
        const mounts = [[-111.125, -45.97], [111.125, -45.97], [-111.125, 45.97], [111.125, 45.97]];
        buildPiece(context, id + "housing", SLATE, [[
                        prism(Z_DIRECTION, 0, 8.12, [roundedRectangle([-117.4, -52.3], [117.4, 52.3], 4.5)]),
                        prism(Z_DIRECTION, 6, TOP, [roundedLoop(upper, concatenateArrays(makeArray(4, [1.5, 5, 1.5])))])
                    ], concatenateArrays([
                        mapArray(mounts, at => cylinder(Z_DIRECTION, at, 5.004, -1, 9)),
                        [
                            prism(Z_DIRECTION, 8.64, 20, [rectangle([-83.5, 23.6], [100, 60]), rectangle([-85, -60], [98.4, -23.6])])
                        ]
                    ])], millimeter);

        const holes = concatenateArrays(mapArray(STARTS, start => mapArray(range(0, 11), i => start + (i + 0.5) * PITCH)));
        // A terminal block's outline, grown by `past`, on the side of `side`
        const block = (side, past) => {
                const loop = [
                        [24.12 - past, 8], [24.12 - past, 31.5 + past], [43.1 + 0.4 * past, 31.5 + past], [53.28 + past, 22.4 + 0.4 * past],
                        [53.28 + past, 17.5 - 0.4 * past], [49.78 + past, 13.4 - 0.4 * past], [49.78 + past, 8]
                    ];
                return side > 0 ? loop : mirroredLoop(loop, 0);
            };
        // Each wire's hole, and the slot that lets it go
        const openings = (side, each, past) => {
                const along = side > 0 ? [42 - past, 56] : [-56, past - 42];
                const slots = side > 0 ? [40.24 - past, 50] : [-50, past - 40.24];
                return [
                        prism(Y_DIRECTION, along[0], along[1], mapArray(each, x => circle([24.5, x], 5.4 + 2 * past))),
                        prism(Z_DIRECTION, 29.3 - past, 33, mapArray(each, x => rectangle([x - 2.9 - past, slots[0]], [x + 2.9 + past, slots[1]])))
                    ];
            };
        for (var side in [1, -1])
        {
            const isRed = i => (i % 2 == 0) == (side > 0);
            const red = mapArray(filter(range(0, 23), isRed), i => holes[i]);
            const black = mapArray(filter(range(0, 23), i => !isRed(i)), i => holes[i]);
            const name = side > 0 ? "Far" : "Near";
            buildPiece(context, id + ("negative" ~ name), LABEL, [
                        mapArray(STARTS, start => prism(X_DIRECTION, start, start + 12 * PITCH, [block(side, 0)])),
                        concatenateArrays([openings(side, black, 0), openings(side, red, 0.2)])
                    ], millimeter);
            buildPiece(context, id + ("positive" ~ name), RED, [
                        mapArray(red, x => prism(X_DIRECTION, x - PITCH / 2, x + PITCH / 2, [block(side, 0.05)])),
                        openings(side, red, 0)
                    ], millimeter);
            buildPiece(context, id + ("dividers" ~ name), LIGHT_GRAY, [
                        mapArray(side > 0 ? [6.6, 98.2] : [-84.9, 6.6], x => prism(X_DIRECTION, x, x + 1.8, [block(side, 0.1)]))
                    ], millimeter);
        }

        const breakers = concatenateArrays([
                    mapArray([-84.38, -69.36, -54.36, -39.34, -24.34, -9.32, 7.24, 22.26, 37.26, 52.28, 67.28, 82.3], x => rectangle([x, 1.26], [x + 10.3, 22.6])),
                    mapArray([-77.52, -62.5, -47.5, -32.48, -18.62, -2.46, 14.02, 29.04, 44.04, 59.06, 74.06, 89.08], x => rectangle([x, -22.6], [x + 10.3, -1.26]))
                ]);
        buildPiece(context, id + "breakers", BREAKER_YELLOW, [[prism(Z_DIRECTION, 20.4, 36.58, breakers)]], millimeter);
        buildPiece(context, id + "blades", LABEL, [[prism(Z_DIRECTION, 18, 21, mapArray(breakers, loop => rectangle([loop[0][0] + 3.5, loop[0][1] + 3], [loop[0][0] + 6.8, loop[0][1] + 18.3])))]], millimeter);

        // The covers over its battery's cables
        const covers = { "positiveCover" : [[-118, -100.1], -35.6, -2.52], "negativeCover" : [[-104.92, -87.04], 17.58, 50.66] };
        for (var name, cover in covers)
        {
            const middle = (cover[0][0] + cover[0][1]) / 2;
            const open = cover[2];
            buildPiece(context, id + name, SLATE, [
                        [prism(Z_DIRECTION, 18.5, 35.64, [roundedLoop([[cover[0][0], cover[1]], [cover[0][1], cover[1]], [cover[0][1], open], [cover[0][0], open]], [8, 8, 0, 0])])]
                    ], millimeter);
            const body = qCreatedBy(id + name, EntityType.BODY)->qBodyType(BodyType.SOLID);
            opFillet(context, id + (name ~ "Fillet"), {
                        "entities" : qOwnedByBody(body, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, 35.64) * millimeter, Z_DIRECTION))
                            ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE)
                            ->qSubtraction(qCreatedBy(id + name, EntityType.EDGE)->qCoincidesWithPlane(plane(vector(0, open, 0) * millimeter, Y_DIRECTION))),
                        "radius" : 6.8 * millimeter
                    });
            cutPorts(context, id + (name ~ "Opening"), body, [{ "at" : WORLD_COORD_SYSTEM, "solid" : prism(Y_DIRECTION, open - 8, open + 1, [circle([26.5, middle], 13)]) }]);
            colorFaces(context, body, SLATE);
        }
    };

/** The CANdle on its two spacers, from its STEP file: its lights up, its wires down. */
export const buildCandle = function(context is Context, id is Id)
    {
        const half = [
                [34.29, 10.16], [31.75, 12.7, 33.55, 11.96], [-31.75, 12.7], [-34.29, 10.16, -33.55, 11.96], [-34.29, 3.18], [-33.66, 2.54, -34.1, 2.73], [-31.75, 2.54]
            ];
        const base = concatenateArrays([
                    half,
                    [
                        [-31.75, -2.54, -29.21, 0], [-33.66, -2.54], [-34.29, -3.18, -34.1, -2.73], [-34.29, -10.16], [-31.75, -12.7, -33.55, -11.96],
                        [31.75, -12.7], [34.29, -10.16, 33.55, -11.96], [34.29, -3.18], [33.66, -2.54, 34.1, -2.73], [31.75, -2.54],
                        [31.75, 2.54, 29.21, 0], [33.66, 2.54], [34.29, 3.18, 34.1, 2.73]
                    ]
                ]);
        buildPiece(context, id + "base", WHITE, [[prism(Z_DIRECTION, 0, 3.175, [base])]], millimeter);
        buildPiece(context, id + "dome", WHITE, [[prism(Z_DIRECTION, 2, 11.56, [roundedRectangle([-27.18, -12.7], [27.18, 12.7], 2.54)])]], millimeter);
        const dome = qCreatedBy(id + "dome", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opFillet(context, id + "domeFillet", {
                    "entities" : qOwnedByBody(dome, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, 11.56) * millimeter, Z_DIRECTION))
                        ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                    "radius" : 2.5 * millimeter
                });
        buildPiece(context, id + "lights", CLEAR, [[prism(Z_DIRECTION, 11, 11.7, mapArray(grid(spread(0, 4, 7), [-3.5, 3.5]), at => circle(at, 5)))]], millimeter);
        buildPiece(context, id + "spacers", LIGHT_GRAY, [
                    [prism(Z_DIRECTION, -9.53, 0.2, [circle([-31.75, 0], 12.7), circle([31.75, 0], 12.7)])],
                    [prism(Z_DIRECTION, -10, 1, [circle([-31.75, 0], 4.88), circle([31.75, 0], 4.88)])]
                ], millimeter);
        buildPiece(context, id + "grommets", WHITE, [[prism(Z_DIRECTION, -1.28, 1, mapArray(grid([-21.59, 21.59], [-5.72, 5.72]), at => slot([at[0], at[1] - 1.55], [at[0], at[1] + 1.55], 6.1)))]], millimeter);
        const wires = {
                "red" : [[-21.59, -7.62], RED],
                "black" : [[-21.59, -3.81], LABEL],
                "green" : [[-21.59, 3.81], GREEN],
                "yellow" : [[-21.59, 7.62], YELLOW],
                "blue" : [[21.59, -7.62], BLUE],
                "orange" : [[21.59, -3.81], ORANGE],
                "white" : [[21.59, 3.81], WHITE],
                "gray" : [[21.59, 7.62], MEDIUM_GRAY]
            };
        for (var name, wire in wires)
        {
            buildPiece(context, id + name, wire[1], [[cylinder(Z_DIRECTION, wire[0], 2.64, -10.8, 0.5)]], millimeter);
        }
    };

/** The CANdi, from CTRE's guide and its CAD: its label up, its CAN and power terminals toward -X and its sensors' toward +X. */
export const buildCandi = function(context is Context, id is Id)
    {
        const HEIGHT = 18.3;
        const housing = buildHousing(context, id + "housing", [28.84, 13.38], 3, HEIGHT);
        const label = [
                [-27, -11.3], [-1.45, -11.3], [-1.45, -11], [1.45, -11, 0, -9.55], [1.45, -11.3], [27, -11.3],
                [27, 11.3], [1.45, 11.3], [1.45, 11], [-1.45, 11, 0, 9.55], [-1.45, 11.3], [-27, 11.3]
            ];
        const screws = [circle([-12.7, 0], 8), circle([12.7, 0], 8)];
        const input = portAt([-28.84, 0, 9.3], -Y_DIRECTION, -X_DIRECTION);
        const output = portAt([28.84, 0, 9.3], Y_DIRECTION, X_DIRECTION);
        cutPorts(context, id + "ports", housing, [
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 1.02, HEIGHT + 1, [label]) },
                    { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, HEIGHT - 3.302, HEIGHT + 1, mapArray([-12.7, 12.7], x => circle([x, 0], 5.08))) },
                    { "at" : input, "solid" : portPocket(21.8, 8.45, 7) },
                    { "at" : output, "solid" : portPocket(21.8, 8.45, 7) }
                ]);
        buildPiece(context, id + "label", LABEL, [[prism(Z_DIRECTION, HEIGHT - 1.2, HEIGHT - 0.25, [label])], [prism(Z_DIRECTION, HEIGHT - 2, HEIGHT, screws)]], millimeter);
        for (var name, at in { "input" : input, "sensor" : output })
        {
            buildPushTerminals(context, id + (name ~ "Terminals"), at, 6, 3.5, 8.45, STANDARD_COLORS[StandardColor.LIGHTER_BLACK]);
            buildLevers(context, id + (name ~ "Levers"), at, 6, 3.5, 8.45, 2);
        }
    };
