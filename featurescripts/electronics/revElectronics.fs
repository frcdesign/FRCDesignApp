FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** REV's electronics, in millimeters, from its STEP files. */

const RED = STANDARD_COLORS[StandardColor.RED];
const DARK_BLOCK = STANDARD_COLORS[StandardColor.DARK_BLACK];
const CAN_YELLOW = STANDARD_COLORS[StandardColor.CAN_HIGH];
const CAN_GREEN = STANDARD_COLORS[StandardColor.CAN_LOW];
const LEVER_ORANGE = color(1, 0.53, 0.1);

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

/** The Pneumatic Hub, from REV-11-1852.STEP: its solenoids' terminals toward ±Y, and its power's toward -X. */
export const buildPneumaticHub = function(context is Context, id is Id)
    {
        const LOW = 12;
        const TOP = 17;
        // Its terminals, along each side: what's under each, each wire's middle, and how far apart they are
        const rows = [
                { "side" : -1, "from" : -24.1, "to" : 17.39, "levers" : row(-21.76, 2.5, 16, x => x), "holes" : row(-21.4, 2.5, 16, x => x), "width" : 1.7 },
                { "side" : 1, "from" : -24.11, "to" : 17.39, "levers" : row(-22.46, 2.5, 16, x => x), "holes" : row(-22.8, 2.5, 16, x => x), "width" : 1.7 },
                { "side" : -1, "from" : 36.5, "to" : 43, "levers" : [38.85, 41.35], "holes" : [39.2, 41.7], "width" : 1.7 },
                { "side" : 1, "from" : 34.5, "to" : 43, "levers" : [36.7, 40.2], "holes" : [36.2, 39.7], "width" : 2.7 }
            ];
        const across = (terminal, near, far) => terminal.side > 0 ? [near, far] : [-far, -near];
        const strip = (terminal, left, right, near, far) => rectangle([left, across(terminal, near, far)[0]], [right, across(terminal, near, far)[1]]);

        buildPiece(context, id + "housing", BLACK, [[
                    prism(Z_DIRECTION, 0, 6.35, [chamferedRectangle(55.56, 23.81, 3.38)]),
                    prism(Z_DIRECTION, 5, LOW, [notchedRectangle(55.56, 23.81, 10, 9.4, 4)]),
                    prism(Z_DIRECTION, LOW - 1, TOP, [rectangle([-25.86, -23.81], [45.4, 23.81]), rectangle([45, -14.3], [55.56, 14.3])]),
                    prism(Z_DIRECTION, LOW - 1, TOP, [rectangle([-51.9, -11.8], [-37.9, 11.8])])
                ], [
                    prism(Z_DIRECTION, -1, 18, [circle([-50.8, -19.05], 5), circle([50.8, -19.05], 5), circle([-50.8, 19.05], 5), circle([50.8, 19.05], 5)]),
                    // Its sides slope up to its top
                    prism(X_DIRECTION, -56, 56, [
                                [[-24, 10.1], [-23.5, 10.1], [-16.6, TOP], [-16.6, 18], [-24, 18]],
                                [[24, 10.1], [24, 18], [16.6, 18], [16.6, TOP], [23.5, 10.1]]
                            ]),
                    prism(Y_DIRECTION, -12.5, 12.5, [[[11.5, -53], [18, -53], [18, -46], [TOP, -46]]]),
                    prism(Z_DIRECTION, 7, 18, mapArray(rows, terminal => strip(terminal, terminal.from - 0.6, terminal.to + 0.6, 8.8, 24))),
                    prism(Z_DIRECTION, 7, 18, [rectangle([-56, -11.6], [-38, 11.6])]),
                    // Its data ports, sensors' pins, and switch
                    prism(Z_DIRECTION, 6, 13, [rectangle([-37.4, -21.7], [-26.8, -12.9])]),
                    prism(Z_DIRECTION, 7, 13, [slot([-32.94 - 2.9, 18.06], [-32.94 + 2.9, 18.06], USB_C_HEIGHT - 2 * PORT_WALL)]),
                    prism(Z_DIRECTION, 9, 18, [rectangle([19.4, 9.3], [27, 21.2])]),
                    prism(Z_DIRECTION, 9, 18, [rectangle([26.8, -21.3], [29.4, -13.7]), rectangle([31.8, -21.3], [34.4, -13.7])])
                ]], millimeter);

        for (var i, terminal in rows)
        {
            const blockId = id + ("terminals" ~ i);
            const s = terminal.side;
            const profile = [[6, 9], [6, 21.6], [LOW, 21.6], [16.96, 16.5], [16.96, 9]];
            buildPiece(context, blockId + "block", DARK_BLOCK, [[prism(X_DIRECTION, terminal.from, terminal.to, [
                                    mapArray(s > 0 ? profile : reverse(profile), point => [s * point[1], point[0]])
                                ])],
                    [prism(Z_DIRECTION, 10, 18, mapArray(terminal.holes, x => slot([x, s * 15.5], [x, s * 17.6], terminal.width)))]], millimeter);
            buildPiece(context, blockId + "levers", REV_ORANGE, [[prism(Z_DIRECTION, 15, 18.6, mapArray(terminal.levers, x => strip(terminal, x - terminal.width / 2, x + terminal.width / 2, 11.3, 14.05)))]], millimeter);
        }
        // Its CAN buses' terminals, then its power's
        const wires = [8, 4.5, 1, -2.5, -6, -9.5];
        const inputs = [
                { "name" : "canHigh", "at" : [wires[0], wires[2]], "color" : CAN_YELLOW },
                { "name" : "canLow", "at" : [wires[1], wires[3]], "color" : CAN_GREEN },
                { "name" : "positive", "at" : [wires[4]], "color" : RED },
                { "name" : "negative", "at" : [wires[5]], "color" : DARK_BLOCK }
            ];
        buildPiece(context, id + "wall", DARK_BLOCK, [[prism(Z_DIRECTION, 6, 13, [rectangle([-50, -11.2], [-38.6, 11.2])])]], millimeter);
        for (var input in inputs)
        {
            buildPiece(context, id + input.name, input.color, [[prism(Y_DIRECTION, -1.7, 1.7, [[[8, -50.51], [LOW + 0.05, -50.51], [16.9, -45.6], [16.9, -38.3], [8, -38.3]]])], [
                            prism(Z_DIRECTION, 11, 18, [slot([-46.6, 0.3], [-45.1, 0.3], 2.4)])
                        ]]->mapArray(stage => concatenateArrays(mapArray(input.at, y => moved(stage, Y_DIRECTION, y)))), millimeter);
        }
        buildPiece(context, id + "inputLevers", REV_ORANGE, [[prism(Z_DIRECTION, 15, 18.6, mapArray(wires, y => rectangle([-42.8, y - 0.95], [-40.1, y + 1.7])))]], millimeter);

        buildUsbC(context, id + "usbC", portAt([-32.94, 18.06, LOW], X_DIRECTION, Z_DIRECTION));
        buildPiece(context, id + "rs485", WHITE, [[prism(Z_DIRECTION, 5.8, LOW - 0.2, [rectangle([-36.95, -21.3], [-27.25, -13.3])])],
                    [prism(Z_DIRECTION, 7.3, 13, [rectangle([-36.2, -20.6], [-32.9, -14]), rectangle([-31.2, -20.6], [-27.9, -14])])]], millimeter);
        const pins = concatenateArrays(mapArray([28.1, 33.1], x => row(-20.04, 2.54, 3, y => [x, y])));
        buildPiece(context, id + "sensors", DARK_BLOCK, [[prism(Z_DIRECTION, 7, 10.5, [rectangle([26.7, -21.4], [29.5, -13.6]), rectangle([31.7, -21.4], [34.5, -13.6])])]], millimeter);
        buildPins(context, id + "pins", 10, 16.5, pins);
        buildPiece(context, id + "switch", DARK_BLOCK, [[prism(Z_DIRECTION, 8, LOW, [rectangle([19.2, 9.1], [27.2, 21.4])])],
                    [prism(Z_DIRECTION, 10, 13, [rectangle([21.7, 12], [24.7, 18.6])])]], millimeter);
        buildPiece(context, id + "slider", MEDIUM_GRAY, [[prism(Z_DIRECTION, 9, 11.8, [rectangle([22.4, 15.5], [24, 17])])]], millimeter);
        buildPiece(context, id + "lights", LIGHT_GRAY, [[
                    prism(Z_DIRECTION, 15.5, 17.02, concatenateArrays([
                                    row(-20.11, 5, 8, x => circle([x, -6.81], 1.5)),
                                    row(-21.61, 5, 8, x => circle([x, 6.81], 1.5))
                                ])),
                    prism(Z_DIRECTION, 10.5, LOW + 0.02, [circle([-29.86, -3.88], 1.5)])
                ]], millimeter);
        buildPiece(context, id + "mode", MEDIUM_GRAY, [[prism(Z_DIRECTION, 10.5, LOW + 0.1, [circle([-34.61, -3.88], 2)])]], millimeter);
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

/** What docks to a NEO Vortex, seen from above, `scale` its size. */
function vortexOutline(scale is number) returns array
{
    const outline = [
            [12.76, -25.4], [20.16, -22.14, 16.9, -24.65], [27.4, -11.94], [27.4, 11.94, 30, 0], [20.16, 22.14], [12.76, 25.4, 16.9, 24.65],
            [-12.76, 25.4], [-20.16, 22.14, -16.9, 24.65], [-27.4, 11.94], [-27.4, -11.94, -30, 0], [-20.16, -22.14], [-12.76, -25.4, -16.9, -24.65]
        ];
    return mapArray(outline, point => mapArray(point, value => value * scale));
}

/** The NEO Vortex Solo Adapter, from REV-11-2828's CAD: the side the motor docks to up, its wires toward +X. */
export const buildVortexSoloAdapter = function(context is Context, id is Id)
    {
        const inner = vortexOutline(0.945);
        const posts = grid([-13.25, 13.25], [-22.3, 22.3]);
        buildPiece(context, id + "housing", BLACK, [
                    [prism(Z_DIRECTION, 0, 28.2, [vortexOutline(1)])],
                    [
                        prism(Z_DIRECTION, 17.76, 29, [inner]),
                        prism(Z_DIRECTION, -1, 29, [circle([0, 0], 16.51)]),
                        prism(Z_DIRECTION, -1, 1.6, [circle([0, 0], 31.5)]),
                        prism(Z_DIRECTION, -1, 2.2, mapArray(posts, at => circle(at, 5.5))),
                        prism(Z_DIRECTION, 22.2, 29, [rectangle([-16, -26], [-10.4, 26]), rectangle([10.4, -26], [16, 26])]),
                        prism(Z_DIRECTION, 17.3, 29, [rectangle([22, -12.5], [31, 12.5])])
                    ]
                ], millimeter);
        // Its hub, and the rim round the motor's sensor
        buildPiece(context, id + "rims", BLACK, [[
                    prism(Z_DIRECTION, 17, 24.2, [circle([0, 0], 38.6), circle([0, 0], 36.2)]),
                    prism(Z_DIRECTION, 17, 18.9, [circle([0, 0], 21), circle([0, 0], 17.2)]),
                    prism(Z_DIRECTION, 17, 28.26, mapArray(posts, at => circle(at, 2.9)))
                ]], millimeter);
        buildPiece(context, id + "sockets", BRASS_YELLOW, [
                    [prism(Z_DIRECTION, 14, 20.96, [circle([-23.5, 0], 5.5), circle([-19.67, -11.43], 5.5), circle([-19.67, 11.43], 5.5)])],
                    [prism(Z_DIRECTION, 18, 22, [circle([-23.5, 0], 4.5), circle([-19.67, -11.43], 4.5), circle([-19.67, 11.43], 4.5)])]
                ], millimeter);
        buildPiece(context, id + "dataPort", WHITE, [
                    [prism(X_DIRECTION, 24, 29.9, [rectangle([-7, 17], [7, 22.54])])],
                    [prism(X_DIRECTION, 25.2, 31, [rectangle([-6.3, 18.44], [6.3, 21.8])])]
                ], millimeter);
        buildPiece(context, id + "pins", BRASS_YELLOW, [[prism(X_DIRECTION, 24.5, 29, mapArray(spread(0, 6, 2), y => rectangle([y - 0.25, 19.9], [y + 0.25, 20.4])))]], millimeter);
        const wires = { "red" : [[6.5, 9.7], RED], "black" : [[0, 11.95], DARK_BLOCK], "white" : [[-6.5, 9.7], WHITE] };
        for (var name, wire in wires)
        {
            buildPiece(context, id + name, wire[1], [[cylinder(X_DIRECTION, wire[0], 4.5, 26, 41.56)]], millimeter);
        }
    };

/** The SPARK Flex, from REV's model of it on a NEO Vortex: the side the motor docks to up, its wires toward +X. */
export const buildSparkFlex = function(context is Context, id is Id)
    {
        const posts = grid([-13.24, 13.24], [-22.38, 22.38]);
        // The Vortex's screws go through it, and its shaft
        const through = prism(Z_DIRECTION, -1, 29, append(mapArray(posts, at => circle(at, 3.44)), circle([0, 0], 16.5)));
        const phases = [[-23.5, 0], [-19.67, -11.43], [-19.67, 11.43]];
        const inner = vortexOutline(0.945);
        buildPiece(context, id + "housing", BLACK, [
                    [prism(Z_DIRECTION, 0, 28.2, [vortexOutline(1)])],
                    [
                        prism(Z_DIRECTION, 17.66, 29, [inner]),
                        prism(Z_DIRECTION, 12.96, 18, [[[-10.5, -24], [-18.6, -20.4], [-25.9, -11.3], [-25.9, 11.3, -28.3, 0], [-18.6, 20.4], [-10.5, 24]]]),
                        // Its wall is lower but where the motor's is cut away round it
                        prism(Z_DIRECTION, 25.2, 29, [rectangle([-16, -31], [31, 7]), rectangle([10.4, 16], [16, 31]), rectangle([-16, 16], [-6, 31])]),
                        prism(X_DIRECTION, 24, 31, [rectangle([-11, 17.7], [7, 29])]),
                        cylinder(Z_DIRECTION, [0, 0], 31.48, -1, 1.6),
                        through
                    ]
                ], millimeter);
        buildPiece(context, id + "posts", BLACK, [
                    [prism(Z_DIRECTION, 10, 25.15, mapArray(posts, at => circle(at, 5.9))), prism(Z_DIRECTION, 10, 24.9, [rectangle([-7.1, 16.1], [10.3, 24.8])]), cylinder(Z_DIRECTION, [0, 0], 18.48, 10, 19.54)],
                    [prism(Z_DIRECTION, 18, 26, [rectangle([-5.7, 17.4], [9, 23.3])]), through]
                ], millimeter);
        buildPiece(context, id + "cover", WHITE, [
                    [
                        cylinder(Z_DIRECTION, [0, 0], 38, 16.2, 21.7),
                        prism(Z_DIRECTION, 16.2, 25.1, [[[-12.7, -24.5], [12.3, -24.5], [19.4, -21.4], [26.4, -11.5], [28.9, -6, 28, -8.8], [28.9, 6], [26.4, 11.5, 28, 8.8], [19.4, 21.4], [12.3, 24.5], [-12.7, 24.5]]])
                    ],
                    [
                        cylinder(Z_DIRECTION, [0, 0], 36.8, 21.7, 26),
                        turned([0, 0, 0], Z_DIRECTION, [[0, 18.74], [10, 18.74], [10.3, 20.5], [11.9, 21.75], [11.9, 23], [0, 23]]),
                        prism(Z_DIRECTION, 15, 26, [rectangle([-6.6, 16.6], [9.8, 25]), circle([0, 0], 17.5)]),
                        through
                    ]
                ], millimeter);
        buildPiece(context, id + "sockets", BRASS_YELLOW, [
                    [prism(Z_DIRECTION, 12, 20.96, mapArray(phases, at => circle(at, 5.5)))],
                    [prism(Z_DIRECTION, 14, 22, mapArray(phases, at => circle(at, 4.5)))]
                ], millimeter);
        buildPiece(context, id + "motorPort", MEDIUM_GRAY, [
                    [prism(Z_DIRECTION, 17, 24.4, [rectangle([-5.3, 17.7], [8.6, 23])])],
                    [prism(Z_DIRECTION, 20, 25, [rectangle([-4, 18.3], [7.4, 22.4])])],
                    [prism(Z_DIRECTION, 19, 23.5, [rectangle([-2.8, 19.6], [6.3, 20.8])])]
                ], millimeter);

        // The window over its USB port and lights, its two ears screwed down
        buildPiece(context, id + "window", WHITE, [
                    [prism(X_DIRECTION, 27, 30.25, [[[-10.9, 10.8], [-7, 10.8], [-7, 15], [7, 15], [7, 10.8], [10.9, 10.8], [10.9, 17.6], [6.9, 17.6], [6.9, 25.15], [-10.9, 25.15]]])],
                    [prism(X_DIRECTION, 28.6, 32, [slot([-3, 19.4], [3, 19.4], 3.4)])]
                ], millimeter);
        buildPiece(context, id + "usb", STEEL_GRAY, [
                    [prism(X_DIRECTION, 27, 29.5, [slot([-2.9, 19.4], [2.9, 19.4], 3.5)])],
                    [prism(X_DIRECTION, 28.7, 31, [slot([-2.9, 19.4], [2.9, 19.4], 2.5)])]
                ], millimeter);
        buildPiece(context, id + "windowScrews", STEEL_GRAY, [mapArray([-8.84, 8.84], y => turned([0, y, 15.2], X_DIRECTION, [[0, 28], [1.7, 28], [1.7, 30.6], [1, 31.36], [0, 31.36]]))], millimeter);

        const out = -36 * degree;
        const at = (along, across) => [along * cos(out) - (across + 0.35) * sin(out), along * sin(out) + (across + 0.35) * cos(out)];
        const opening = (from, to, half) => [at(from, -half), at(to, -half), at(to, half), at(from, half)];
        buildPiece(context, id + "dataPort", MEDIUM_GRAY, [
                    [prism(Z_DIRECTION, 17.5, 23.9, [opening(25.5, 36.1, 4.5)])],
                    [prism(Z_DIRECTION, 18.8, 22.6, [opening(27.5, 37, 3.7)])]
                ], millimeter);
        buildPiece(context, id + "dataPins", BRASS_YELLOW, [
                    concatenateArrays(mapArray([19.95, 21.45], z => mapArray(range(0, 4), i => prism(Z_DIRECTION, z - 0.2, z + 0.2, [[at(27, 1.27 * (i - 2) - 0.2), at(33, 1.27 * (i - 2) - 0.2), at(33, 1.27 * (i - 2) + 0.2), at(27, 1.27 * (i - 2) + 0.2)]]))))
                ], millimeter);

        // Its wires, cut short: they come 300 mm long
        buildPiece(context, id + "boot", BLACK, [[prism(X_DIRECTION, 27, 35.9, [roundedRectangle([-5, 11.05], [5, 15.75], 1.5)])]], millimeter);
        const wires = {
                "positive" : { "at" : [-5, 9.1], "diameter" : 4.5, "color" : RED },
                "negative" : { "at" : [5, 9.1], "diameter" : 4.5, "color" : DARK_BLOCK },
                "canLow1" : { "at" : [-2.45, 13.35], "diameter" : 1.5, "color" : CAN_GREEN },
                "canHigh1" : { "at" : [-0.82, 13.35], "diameter" : 1.5, "color" : CAN_YELLOW },
                "canLow2" : { "at" : [0.82, 13.35], "diameter" : 1.5, "color" : CAN_GREEN },
                "canHigh2" : { "at" : [2.45, 13.35], "diameter" : 1.5, "color" : CAN_YELLOW }
            };
        for (var name, wire in wires)
        {
            buildPiece(context, id + name, wire.color, [[cylinder(X_DIRECTION, wire.at, wire.diameter, 27, 41.5)]], millimeter);
        }
    };

/** The Servo Hub, from REV-11-1855.STEP: its label up, its power and CAN terminals toward -Y. */
export const buildServoHub = function(context is Context, id is Id)
    {
        const TOP = 14.5;
        // Lower where its terminals are
        const STEP = 12;
        const servos = [-3.12, 9.7, 22.48];
        const servoPorts = concatenateArrays(mapArray(servos, y => [rectangle([-22.3, y - 1.6], [-12.9, y + 1.6]), rectangle([12.9, y - 1.6], [22.3, y + 1.6])]));
        buildPiece(context, id + "base", BLACK, [
                    [prism(Z_DIRECTION, 0, 6.35, [chamferedRectangle(23.8, 42.85, 3.1)])],
                    [prism(Z_DIRECTION, -1, 7, mapArray(grid([-19.05, 19.05], [-38.1, 38.1]), at => circle(at, 5)))]
                ], millimeter);
        buildPiece(context, id + "body", BLACK, [
                    [prism(Z_DIRECTION, 5, TOP, [notchedRectangle(23.65, 42.7, 11, 9.6, 4.8)])],
                    [
                        prism(Y_DIRECTION, -44, 44, [[[9.85, 24], [15, 18.5], [15, 24]], [[9.85, -24], [15, -24], [15, -18.5]]]),
                        prism(Z_DIRECTION, STEP, TOP + 1, [rectangle([-24, -44], [24, -14])]),
                        prism(Z_DIRECTION, 7, TOP + 1, servoPorts),
                        prism(Z_DIRECTION, 5.5, TOP + 1, [rectangle([-11.5, -44], [11.5, -28.2])]),
                        prism(Z_DIRECTION, 5.5, TOP + 1, [rectangle([13.45, -25.6], [21.3, -15.1])]),
                        prism(Z_DIRECTION, 8, TOP + 1, [roundedRectangle([-20, -25.3], [-16.2, -15.7], 1.85)])
                    ]
                ], millimeter);
        buildPiece(context, id + "label", DARK_BLOCK, [[prism(Z_DIRECTION, 13, TOP + 0.05, [rectangle([-12.5, -6.5], [12.5, 35])]), prism(Z_DIRECTION, 11, STEP + 0.05, [rectangle([-15.5, -27.6], [12.4, -15.05])])],
                    [prism(Z_DIRECTION, 11.5, 13, [circle([3.9, -22.1], 1.4)])]], millimeter);
        buildPiece(context, id + "lights", WHITE, [[prism(Z_DIRECTION, 13, TOP + 0.1, mapArray(grid([-11, 11], servos), at => circle(at, 1.5))), prism(Z_DIRECTION, 11, STEP + 0.1, [circle([3.9, -17.36], 1.3)])]], millimeter);
        buildPiece(context, id + "servoPins", BRASS_YELLOW, [[
                    prism(Z_DIRECTION, 6, 12.5, concatenateArrays(mapArray(servos, y => mapArray([-20.14, -17.6, -15.06, 15.06, 17.6, 20.14], x => rectangle([x - 0.32, y - 0.32], [x + 0.32, y + 0.32])))))
                ]], millimeter);

        // Its RS-485 ports
        const buses = [-22.95, -17.75];
        buildPiece(context, id + "buses", WHITE, [
                    [prism(Z_DIRECTION, 5, 12.3, mapArray(buses, y => rectangle([13.6, y - 2.4], [21.15, y + 2.4])))],
                    [prism(Z_DIRECTION, 7, 13, mapArray(buses, y => rectangle([14.3, y - 1.75], [20.45, y + 1.75])))]
                ], millimeter);
        buildPiece(context, id + "busPins", BRASS_YELLOW, [[
                    prism(Z_DIRECTION, 6, 11, concatenateArrays(mapArray(buses, y => mapArray([15.4, 17.4, 19.4], x => rectangle([x - 0.25, y - 0.25], [x + 0.25, y + 0.25])))))
                ]], millimeter);
        buildPiece(context, id + "usb", STEEL_GRAY, [
                    [prism(Z_DIRECTION, 7, 11.8, [roundedRectangle([-19.75, -25.05], [-16.45, -15.95], 1.6)])],
                    [prism(Z_DIRECTION, 8.5, 13, [roundedRectangle([-19.45, -24.75], [-16.75, -16.25], 1.3)])]
                ], millimeter);
        buildPiece(context, id + "usbTongue", DARK_BLOCK, [[prism(Z_DIRECTION, 8, 11.3, [rectangle([-18.45, -23.8], [-17.75, -17.2])])]], millimeter);

        // CAN in and out, then power
        const wires = [CAN_YELLOW, CAN_GREEN, CAN_YELLOW, CAN_GREEN, RED, DARK_BLOCK];
        for (var i, wire in wires)
        {
            const x = -9.3 + 3.5 * i;
            buildPiece(context, id + ("terminal" ~ i), wire, [
                        [
                            prism(Z_DIRECTION, 5, 16.6 - 0.03 * i, [rectangle([x - 1.78, -42.95 - 0.02 * i], [x + 1.78, -28.3])]),
                            prism(Z_DIRECTION, 15, 18.2 - 0.03 * i, [rectangle([x - 1.78, -32.1], [x + 1.78, -28.35 - 0.02 * i])])
                        ],
                        [prism(Y_DIRECTION, -44, -36, [rectangle([7.2, x - 1.25], [12, x + 1.25])])]
                    ], millimeter);
        }
        buildPiece(context, id + "terminalEnd", BLACK, [[prism(X_DIRECTION, 9.85, 11.3, [[[-42.5, 5], [-28.4, 5], [-28.4, 17.9], [-42.5, 16]]])]], millimeter);
        buildPiece(context, id + "levers", LEVER_ORANGE, [[
                    prism(X_DIRECTION, -11, 9.9, [[[-31.9, 16], [-31.9, 17.9], [-36, 17.3], [-40.5, 17.3], [-45.07, 18.22], [-45.07, 17.2], [-40.5, 15.9]]])
                ], [
                    prism(Z_DIRECTION, 10, 20, mapArray(range(0, 4), i => rectangle([-7.9 + 3.5 * i, -46], [-7.2 + 3.5 * i, -31])))
                ]], millimeter);
    };
