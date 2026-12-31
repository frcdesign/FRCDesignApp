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
