FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** REV's electronics, in millimeters, from its STEP files. */

const RED = STANDARD_COLORS[StandardColor.RED];

/** `at` for each step of `count`, `pitch` apart from `from`. */
function row(from is number, pitch is number, count is number, at is function) returns array
{
    return mapArray(range(0, count - 1), i => at(from + pitch * i));
}

/** Outlines, seen from above, of the levers along a side at ±`side`, each `width` wide from each of `lows`: rounded at their free ends, which are at `free`. */
function leverRow(free is number, neck is number, root is number, width is number, lows is array) returns array
{
    const low = min(free, neck);
    const high = max(free, neck);
    return concatenateArrays(mapArray(lows, y => [
                    roundedRectangle([low, y], [high, y + width], width * 0.22),
                    rectangle([min(root, free < root ? neck - 1 : root), y + width * 0.12], [max(root, free < root ? root : neck + 1), y + width * 0.88])
                ]));
}

/** The Power Distribution Hub, from REV-11-1850.STEP: its battery terminals toward -Y. */
export const buildPowerDistributionHub = function(context is Context, id is Id)
    {
        // Its breakers' slots, and its fuses'
        const breakerSlots = concatenateArrays([
                    mapArray([93.5, 78.5, 63.5, 48.5, 33.5, 15.5, 0.5, -14.5, -29.5, -44.5], y => rectangle([-23.06, y - 1.29], [-7.07, y + 1.29])),
                    mapArray([89.4, 74.4, 59.4, 44.4, 29.4, 11.4, -3.6, -18.6, -33.6, -48.6], y => rectangle([7.07, y - 1.29], [23.06, y + 1.29]))
                ]);
        const fuseSlots = [
                rectangle([-28.89, -64.7], [-16.69, -59.9]),
                rectangle([-34.31, -71.7], [-22.11, -66.9]),
                rectangle([-28.89, -78.7], [-16.69, -73.9]),
                rectangle([-34.31, -85.7], [-22.11, -80.9])
            ];

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 6.35, [roundedRectangle([-55.56, -112.71], [55.56, 112.71], 1.5)]),
                    prism(Z_DIRECTION, 5, 17.96, [notchedRectangle(55.56, 112.71, 9.06, 12, 4)]),
                    // Its voltage display, and what surrounds its battery terminals
                    prism(Z_DIRECTION, 16, 39.69, [[
                                    [-13.3, -55.31], [-13.3, -80], [9, -82], [9, -112.71], [46.5, -112.71], [46.5, -100.71], [54.71, -100.71], [54.71, -55.31]
                                ]])
                ], [
                    prism(Z_DIRECTION, -1, 41, [circle([-50.8, -107.95], 5), circle([50.8, -107.95], 5), circle([-50.8, 107.95], 5), circle([50.8, 107.95], 5)]),
                    prism(Z_DIRECTION, 8, 19, concatenateArrays([breakerSlots, fuseSlots])),
                    prism(Z_DIRECTION, 12, 41, [rectangle([13.2, -120], [40.3, -81])]),
                    // Its sides slope down to its edges
                    prism(Y_DIRECTION, -113, -55, [
                                [[33.6, 54.71], [39.69, 46.2], [41, 46.2], [41, 57], [33.6, 57]],
                                [[11.1, -55.56], [11.1, -57], [19, -57], [19, -48.4], [17.96, -48.4]]
                            ]),
                    prism(Z_DIRECTION, 37.69, 41, [rectangle([-6.54, -76.24], [16.46, -61.24])]),
                    // USB-C
                    prism(Z_DIRECTION, 11, 19, [slot([-38.5, -105.05], [-38.5, -99.25], USB_C_HEIGHT - 2 * PORT_WALL)])
                ]], millimeter);

        buildPiece(context, id + "terminals", BLACK, [[
                    prism(Z_DIRECTION, 10, 27, [
                                rectangle([-53.06, 23], [-32.26, 99.85]),
                                rectangle([-53.06, -54.8], [-32.26, 21]),
                                rectangle([32.26, 23], [53.06, 99.85]),
                                rectangle([32.26, -54.8], [53.06, 21])
                            ]),
                    prism(Z_DIRECTION, 10, 36, [rectangle([26, -110.22], [40, -81.5])])
                ]], millimeter);
        // Every other output is a positive one
        const positive = function(left is number, right is number, offset is number) returns array
            {
                return concatenateArrays([
                            row(26.1 + offset, 15, 5, y => rectangle([left, y], [right, y + 7.3])),
                            row(-50 + offset, 15, 5, y => rectangle([left, y], [right, y + 7.3]))
                        ]);
            };
        buildPiece(context, id + "positive", RED, [[
                    prism(Z_DIRECTION, 11, 27.2, concatenateArrays([positive(-53.2, -32.1, 5.4), positive(32.1, 53.2, 4.7)])),
                    prism(Z_DIRECTION, 11, 36.2, [rectangle([13.4, -110.3], [26.5, -81.4])]),
                    prism(Z_DIRECTION, 11, 18.8, [rectangle([-53.23, -87.31], [-41.06, -56.61])])
                ]], millimeter);

        const lows = offset => concatenateArrays([row(23.79 + offset, 7.5, 10, y => y), row(-54.21 + offset, 7.5, 10, y => y)]);
        const leftLevers = lows(0.7);
        const rightLevers = lows(0);
        buildPiece(context, id + "levers", REV_ORANGE, [concatenateArrays([
                        mapArray(leverRow(-55.96, -40, -36, 7.1, leftLevers), loop => prism(Z_DIRECTION, 26, 30.49, [loop])),
                        mapArray(leverRow(55.96, 40, 36, 7.1, rightLevers), loop => prism(Z_DIRECTION, 26, 30.49, [loop]))
                    ])], millimeter);
        // Each lever's test hole
        buildPiece(context, id + "testPoints", STANDARD_COLORS[StandardColor.DARK_BLACK], [[
                    prism(Z_DIRECTION, 30, 30.52, concatenateArrays([
                                    mapArray(leftLevers, y => circle([-48.5, y + 3.55], 2)),
                                    mapArray(rightLevers, y => circle([48.5, y + 3.55], 2))
                                ])),
                    prism(Z_DIRECTION, 39, 39.75, [circle([18.95, -104.5], 2.2), circle([33.95, -104.5], 2.2)])
                ]], millimeter);
        // The contacts a breaker's or fuse's blades go between
        const contacts = (slots, across) => concatenateArrays(mapArray(slots, loop => {
                        const middle = [(loop[0][0] + loop[2][0]) / 2, (loop[0][1] + loop[2][1]) / 2];
                        return mapArray([-1, 1], side => rectangle([middle[0] + side * across - 1.9, middle[1] - 0.45], [middle[0] + side * across + 1.9, middle[1] + 0.45]));
                    }));
        buildPiece(context, id + "contacts", MEDIUM_GRAY, [[prism(Z_DIRECTION, 7.5, 15.5, concatenateArrays([contacts(breakerSlots, 4.2), contacts(fuseSlots, 3.2)]))]], millimeter);
        buildPiece(context, id + "smallLevers", REV_ORANGE, [[
                    prism(Z_DIRECTION, 34, 39.72, [
                                roundedRectangle([14.4, -114.41], [23.5, -82.8], 2),
                                roundedRectangle([29.4, -114.41], [38.5, -82.8], 2)
                            ]),
                    prism(Z_DIRECTION, 17, 19.59, row(-86.4, 3.5, 8, y => rectangle([-53.6, y], [-45.5, y + 2.9]))),
                    prism(Z_DIRECTION, 23, 24.5, row(-28.9, 3.5, 4, x => rectangle([x, -108.5], [x + 2.6, -101])))
                ]], millimeter);
        buildPiece(context, id + "display", STANDARD_COLORS[StandardColor.DARK_BLACK],
            [[prism(Z_DIRECTION, 37, 37.8, [rectangle([-6.4, -76.1], [16.3, -61.4])])]], millimeter);
        buildUsbC(context, id + "usbC", portAt([-38.5, -102.15, 17.9], Y_DIRECTION, Z_DIRECTION));
        buildPiece(context, id + "termination", STANDARD_COLORS[StandardColor.DARK_BLACK],
            [[prism(Z_DIRECTION, 17.5, 18.4, [rectangle([-11.3, -104.9], [-8.1, -98.8])]), prism(Z_DIRECTION, 18, 19.6, [rectangle([-10.6, -101.7], [-8.8, -99.5])])]], millimeter);
        buildPiece(context, id + "canHigh", STANDARD_COLORS[StandardColor.CAN_HIGH],
            [[prism(Z_DIRECTION, 16, 23.5, [rectangle([-30.04, -108.16], [-14.54, -95.1])])]], millimeter);
        buildPiece(context, id + "canLow", STANDARD_COLORS[StandardColor.CAN_LOW],
            [[prism(Z_DIRECTION, 16.5, 23.7, [rectangle([-25.6, -108.3], [-22.2, -95]), rectangle([-18.6, -108.3], [-15.2, -95])])]], millimeter);
        buildPiece(context, id + "rs485", WHITE,
            [[prism(Z_DIRECTION, 16, 18.1, [rectangle([-3.21, -108.46], [7.6, -99.06])])],
            [prism(Z_DIRECTION, 13, 19, [rectangle([-2.4, -107.6], [1.7, -99.9]), rectangle([2.7, -107.6], [6.8, -99.9])])]], millimeter);
    };

/** The Mini Power Module, from REV-11-1956.STEP: its battery terminals toward -Y. */
export const buildMiniPowerModule = function(context is Context, id is Id)
    {
        // Turned half a turn from its STEP file's, to face as the Power Distribution Hub does
        const fuseSlots = concatenateArrays([
                    mapArray([26.48, 12.48, -1.53], y => rectangle([-10.15, y - 2.4], [2.05, y + 2.4])),
                    mapArray([19.48, 5.48, -8.52], y => rectangle([-15.06, y - 2.4], [-2.86, y + 2.4]))
                ]);

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 6.35, [chamferedRectangle(23.81, 42.86, 3.38)]),
                    prism(Y_DIRECTION, -33.3, 33.3, [[[0, -23.6], [10.1, -23.5], [17, -16.6], [17, 16.6], [10.1, 23.5], [0, 23.6]]]),
                    prism(Z_DIRECTION, 5, 17, [rectangle([-14.1, -42.86], [14.1, 42.86])])
                ], [
                    prism(Z_DIRECTION, -1, 18, [circle([-19.05, -38.1], 5), circle([19.05, -38.1], 5), circle([-19.05, 38.1], 5), circle([19.05, 38.1], 5)]),
                    prism(Z_DIRECTION, 7, 18, fuseSlots),
                    prism(Z_DIRECTION, 7, 18, [rectangle([-8.6, -45], [8.6, -19])])
                ]], millimeter);

        buildPiece(context, id + "terminals", BLACK, [[prism(Z_DIRECTION, 6, 25.8, [rectangle([-1, -40.36], [8.25, -19.2])])]], millimeter);
        buildPiece(context, id + "positive", RED, [[
                    prism(Z_DIRECTION, 6, 26, [rectangle([-8.25, -40.5], [-0.3, -18.8])]),
                    prism(Z_DIRECTION, 6.5, 17.8, [rectangle([8.7, -13.2], [22, 30.3])])
                ]], millimeter);
        buildPiece(context, id + "levers", REV_ORANGE, [[
                    prism(Z_DIRECTION, 24, 29.5, [
                                roundedRectangle([-7.65, -43.26], [-0.55, -21.6], 1.5),
                                roundedRectangle([-0.15, -43.26], [6.95, -21.6], 1.5)
                            ]),
                    prism(Z_DIRECTION, 16, 18.6, row(-11.9, 3.5, 12, y => roundedRectangle([13.5, y], [22.3, y + 2.9], 0.6)))
                ]], millimeter);
        buildPiece(context, id + "dividers", BLACK, [[prism(Z_DIRECTION, 12, 17.9, row(-9.4, 7, 6, y => rectangle([8.65, y], [22.05, y + 3.4])))]], millimeter);
        buildPiece(context, id + "contacts", MEDIUM_GRAY, [[prism(Z_DIRECTION, 6.5, 14.4, concatenateArrays(mapArray(fuseSlots, loop => {
                                        const middle = [(loop[0][0] + loop[2][0]) / 2, (loop[0][1] + loop[2][1]) / 2];
                                        return mapArray([-1, 1], side => rectangle([middle[0] + side * 3.4 - 1.7, middle[1] - 0.5], [middle[0] + side * 3.4 + 1.7, middle[1] + 0.5]));
                                    })))]], millimeter);
        buildPiece(context, id + "testPoints", STANDARD_COLORS[StandardColor.DARK_BLACK],
            [[prism(Z_DIRECTION, 29, 29.52, [circle([-4.1, -34], 2), circle([3.4, -34], 2)])]], millimeter);
    };

/** The SPARK MAX, from REV-11-2158.STEP, its data port open: its label up and its motor wires toward +X. */
export const buildSparkMax = function(context is Context, id is Id)
    {
        // Notched at its ends, where its wires leave it
        const outline = [
                [-32.63, -17.25], [32.63, -17.25], [34.63, -15.25], [34.63, -10], [31.07, -7.5], [31.07, 7.5], [34.63, 10], [34.63, 15.25],
                [32.63, 17.25], [-32.63, 17.25], [-34.63, 15.25], [-34.63, 10], [-31.07, 7.5], [-31.07, -7.5], [-34.63, -10], [-34.63, -15.25]
            ];
        // It leans in toward its label, so its sides stay apart from the base's in the union
        const cover = mapArray(outline, point => [point[0] * 0.99, point[1] * 0.98]);
        // Zip ties' notches, across (y, z)
        const notches = [[[-11.37, 24.95], [-17.5, 21.41], [-17.5, 26], [-11.37, 26]], [[11.37, 24.95], [11.37, 26], [17.5, 26], [17.5, 21.41]]];

        buildPiece(context, id + "base", BLACK, [[prism(Z_DIRECTION, 0, 10.5, [outline])]], millimeter);
        buildPiece(context, id + "cover", WHITE, [[prism(Z_DIRECTION, 10.45, 24.95, [cover])], [
                    prism(X_DIRECTION, -25, -19, notches),
                    prism(X_DIRECTION, 19, 25, notches),
                    // Its data port and lights, then its USB and encoder ports' recesses
                    prism(Z_DIRECTION, 16, 26, [rectangle([12.1, -6.5], [17.6, 6.5]), circle([-16, 9.4], 1.5), circle([-16, -6.9], 2.5)]),
                    prism(Z_DIRECTION, 14.25, 26, [rectangle([-36, -11.6], [-30.07, 12.1])]),
                    prism(Z_DIRECTION, 18.2, 26, [rectangle([29.1, -7], [36, 7])]),
                    prism(X_DIRECTION, -31, -24, [slot([2.35, 18.3], [8.35, 18.3], 3.5)])
                ]], millimeter);
        buildPiece(context, id + "label", BLACK, [[prism(Z_DIRECTION, 24, 25, [rectangle([-13, -10.5], [8, 10.5])])]], millimeter);
        buildPiece(context, id + "encoder", WHITE, [[
                    prism(X_DIRECTION, -31, -29.9, [rectangle([-11.3, 14.6], [-1.4, 18.35])])
                ]], millimeter);

        // Its wires, cut short: they come 150 mm long
        buildPiece(context, id + "positive", RED, [[
                    cylinder(X_DIRECTION, [4.9, 7.62], 4.4, -40.62, -28),
                    cylinder(X_DIRECTION, [8.35, 7.62], 4.4, 28, 40.62)
                ]], millimeter);
        buildPiece(context, id + "negative", STANDARD_COLORS[StandardColor.DARK_BLACK], [[
                    cylinder(X_DIRECTION, [-4.9, 7.62], 4.4, -40.62, -28),
                    cylinder(X_DIRECTION, [0, 7.62], 4.4, 28, 40.62)
                ]], millimeter);
        buildPiece(context, id + "phase", WHITE, [[cylinder(X_DIRECTION, [-8.35, 7.62], 4.4, 28, 40.62)]], millimeter);
    };

/** A rectangle to ±`x` and ±`y`, less a rounded notch `across` by `along` at each corner. */
function notchedRectangle(x is number, y is number, across is number, along is number, radius is number) returns array
{
    const inX = x - across;
    const inY = y - along;
    return roundedLoop([
                [-inX, -y], [inX, -y], [inX, -inY], [x, -inY], [x, inY], [inX, inY],
                [inX, y], [-inX, y], [-inX, inY], [-x, inY], [-x, -inY], [-inX, -inY]
            ], [0, 0, radius, 0, 0, radius, 0, 0, radius, 0, 0, radius]);
}

function chamferedRectangle(x is number, y is number, chamfer is number) returns array
{
    return [
            [chamfer - x, -y], [x - chamfer, -y], [x, chamfer - y], [x, y - chamfer],
            [x - chamfer, y], [chamfer - x, y], [-x, y - chamfer], [-x, chamfer - y]
        ];
}

/** The Through Bore Encoder, from REV-11-1271.STEP and its drawing: its ears down, its shaft up, and its plug toward -Y. */
export const buildThroughBoreEncoder = function(context is Context, id is Id)
    {
        const side = 13.9;
        const top = 15.3;
        // Along its ears, from its shaft
        const ear = at => [19.73 / 25.4 * at, 16 / 25.4 * at];
        const ears = mapArray([1, -1], way => hull([append(ear(way * 25.4), 5.15), append(ear(way * 8), 5.15)]));
        const slots = mapArray([1, -1], way => slot(ear(way * 22.9), ear(way * 25.4), 5));
        const hex = mapArray(range(0, 5), i => [6.4 / cos(30 * degree) * sin(60 * degree * i), 6.4 / cos(30 * degree) * cos(60 * degree * i)]);

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 5, ears),
                    prism(Z_DIRECTION, 2, top, [circle([0, 0], 2 * side)]),
                    prism(Z_DIRECTION, 2, top, [[[-side, 0], [-side, -30.6], [-8.4, -36.1], [8.4, -36.1], [side, -30.6], [side, 0]]])
                ], [
                    prism(Z_DIRECTION, -1, 6, slots),
                    prism(Z_DIRECTION, -1, top + 1, [hex])
                ]], millimeter);
        buildPiece(context, id + "plug", WHITE, [[prism(Y_DIRECTION, -36.15, -31, [[[6, -7], [11, -7], [11, 7], [6, 7]]])]], millimeter);
    };
