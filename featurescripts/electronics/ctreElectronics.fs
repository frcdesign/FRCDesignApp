FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** CTR Electronics' devices, in millimeters, from its STEP files. */

const CLEAR = STANDARD_COLORS[StandardColor.CLEAR_POLYCARBONATE];
const LABEL = STANDARD_COLORS[StandardColor.DARK_BLACK];

/** The CANivore, from CANivore.STEP: its label up, its terminals toward -Y and its USB-C port toward +Y. */
export const buildCanivore = function(context is Context, id is Id)
    {
        const HEIGHT = 19.3;
        // Notched at the two corners its screws go through
        const label = roundedLoop([
                    [-16.5, -16.4], [-7.3, -16.4], [-7.3, -24.38], [16.5, -24.38], [16.5, 16.4], [7.3, 16.4], [7.3, 24.38], [-16.5, 24.38]
                ], [2.5, 3, 2.5, 4, 2.5, 3, 2.5, 4]);

        buildPiece(context, id + "housing", CLEAR, [[prism(Z_DIRECTION, 0, HEIGHT, [roundedRectangle([-19.69, -27.56], [19.69, 27.56], 7)])]], millimeter);
        const housing = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);
        for (var end in [0, HEIGHT])
        {
            opFillet(context, id + ("fillet" ~ end), {
                        "entities" : qOwnedByBody(housing, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, end) * millimeter, Z_DIRECTION))
                            ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                        "radius" : 2.5 * millimeter
                    });
        }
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
