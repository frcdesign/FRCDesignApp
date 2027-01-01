FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The Thrifty Bot's electronics, in millimeters. */

const CONNECTOR = STANDARD_COLORS[StandardColor.YELLOWED_PLASTIC];
const RED = STANDARD_COLORS[StandardColor.RED];
const DARK_BLACK = STANDARD_COLORS[StandardColor.DARK_BLACK];
const LIGHT = color(0.55, 0.9, 0.5);

/** The Thrifty Nova, from TTB-0100's drawing and FRCDesignLib's CAD of it: its label up, its power toward -X and its motor toward +X. */
export const buildThriftyNova = function(context is Context, id is Id)
    {
        const TOP = 19.33;
        const SPLIT = 12.84;
        const outline = [[27.7, -7, 20.15, -20.15], [27.7, 7], [6.5, 27.28, 20.15, 20.15], [-6.5, 27.28], [-27.7, 7, -20.15, 20.15], [-27.7, -7], [-6.5, -27.28, -20.15, -20.15], [6.5, -27.28]];
        // It leans in, so its sides stay apart from the base's in the union
        const lid = mapArray(outline, point => mapArray(point, value => value * 0.996));
        const ears = [[0.73, 24], [0.73, -24]];
        const lights = [[-17.42, 12.5], [17.27, 12.5]];
        const usb = 219 * degree;
        const usbAt = [-21.7, -17.6];
        buildPiece(context, id + "base", BLACK, [
                    [prism(Z_DIRECTION, 0, SPLIT, [outline])],
                    [prism(Z_DIRECTION, -1, SPLIT + 1, mapArray(ears, at => circle(at, 2.72)))]
                ], millimeter);
        buildPiece(context, id + "lid", BLACK, [
                    [prism(Z_DIRECTION, SPLIT - 0.1, TOP, [lid])],
                    [
                        prism(Z_DIRECTION, SPLIT - 1, TOP + 1, mapArray(ears, at => circle(at, 2.72))),
                        prism(Z_DIRECTION, TOP - 1.8, TOP + 1, mapArray(ears, at => circle(at, 4.1))),
                        prism(Z_DIRECTION, 13.5, TOP + 1, [rectangle([18.9, -8.3], [30, 8.2]), rectangle([-30, -6.2], [-20.1, 6.3]), rectangle([10.2, -21.6], [16, -8.1]), rectangle([-14.86, 9.76], [-8.52, 16.26])])
                    ]
                ], millimeter);
        buildPiece(context, id + "lights", LIGHT, [[prism(Z_DIRECTION, TOP - 1, TOP + 0.05, mapArray(lights, at => circle(at, 3.6)))]], millimeter);

        // Its motor's sensor and its CAN connector, open outward, each with its pins
        const connectors = {
                "hall" : { "box" : [[19.28, -7.9], [25.28, 7.9]], "open" : [[20.5, -6.3], [26, 6.3]], "pins" : spread(0, 6, 2), "from" : 20, "to" : 24.5 },
                "can" : { "box" : [[-26.48, -5.9], [-20.48, 5.9]], "open" : [[-27, -4.3], [-21.7, 4.3]], "pins" : spread(0, 4, 2), "from" : -25.7, "to" : -21 }
            };
        for (var name, connector in connectors)
        {
            buildPiece(context, id + name, CONNECTOR, [
                        [prism(Z_DIRECTION, 13.4, 18.9, [rectangle(connector.box[0], connector.box[1])])],
                        [prism(Z_DIRECTION, 14.6, 18, [rectangle(connector.open[0], connector.open[1])])]
                    ], millimeter);
            buildPiece(context, id + (name ~ "Pins"), BRASS_YELLOW, [[prism(X_DIRECTION, connector.from, connector.to, mapArray(connector.pins, y => rectangle([y - 0.25, 15.9], [y + 0.25, 16.4])))]], millimeter);
        }
        buildPiece(context, id + "data", DARK_BLACK, [
                    [prism(Z_DIRECTION, 13.4, 17.6, [rectangle([10.6, -21.2], [15.6, -8.5])])],
                    [prism(Z_DIRECTION, 14.3, 18, [rectangle([11.4, -20.4], [14.8, -9.3])])]
                ], millimeter);
        buildPiece(context, id + "dataPins", BRASS_YELLOW, [[
                    prism(Z_DIRECTION, 14, 17.2, mapArray(grid([12.46, 13.73], spread(-14.87, 5, 1.27)), at => rectangle([at[0] - 0.2, at[1] - 0.2], [at[0] + 0.2, at[1] + 0.2])))
                ]], millimeter);
        buildPiece(context, id + "button", CONNECTOR, [[prism(Z_DIRECTION, 13.4, 17.2, [rectangle([-14.4, 10.2], [-8.9, 15.9])]), prism(Z_DIRECTION, 17, 21.76, [rectangle([-13.28, 11.64], [-9.68, 14.54])])]], millimeter);

        const usbPort = portAt([usbAt[0], usbAt[1], 15.6], vector(-sin(usb), cos(usb), 0), vector(cos(usb), sin(usb), 0));
        const body = qUnion(mapArray(["base", "lid"], name => qCreatedBy(id + name, EntityType.BODY)->qBodyType(BodyType.SOLID)));
        cutPorts(context, id + "ports", body, [{ "at" : usbPort, "solid" : usbCPocket() }]);
        buildUsbC(context, id + "usb", usbPort);

        // Its wires, cut short: they come 150 mm long
        const wires = {
                "negative" : { "y" : 3.2, "color" : DARK_BLACK, "end" : -40.5 },
                "positive" : { "y" : -2.7, "color" : RED, "end" : -40.5 },
                "phaseA" : { "y" : 7.6, "color" : RED, "end" : 40.25 },
                "phaseB" : { "y" : 0, "color" : DARK_BLACK, "end" : 40.25 },
                "phaseC" : { "y" : -7.6, "color" : WHITE, "end" : 40.25 }
            };
        for (var name, wire in wires)
        {
            const inside = wire.end < 0 ? -26 : 26;
            buildPiece(context, id + name, wire.color, [[cylinder(X_DIRECTION, [wire.y, 9.8], 4.2, min(wire.end, inside), max(wire.end, inside))]], millimeter);
        }
    };
