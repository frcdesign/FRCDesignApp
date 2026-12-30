FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The radio and the signal light, in millimeters, from their drawings, their STEP files and their makers' pictures. */

const DARK = STANDARD_COLORS[StandardColor.DARK_BLACK];

/** Vivid-Hosting's VH-109, from its drawing: its lights up, and its power connector toward +X. */
export const buildRadio = function(context is Context, id is Id)
    {
        // 4.525 by 2.126 by 1.181 in
        const x = 57.47;
        const y = 27;
        const top = 30;
        const mounts = [-38.5, 38.5];
        buildPiece(context, id + "housing", BLACK, [[prism(Z_DIRECTION, 0, top, [roundedRectangle([-x, -y], [x, y], 3.9)])]], millimeter);
        const housing = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opFillet(context, id + "edges", {
                    "entities" : qOwnedByBody(housing, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, top) * millimeter, Z_DIRECTION))
                        ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                    "radius" : 1 * millimeter
                });
        // Each latch is up
        const jacks = mapArray([[1, -13.5], [1, 1], [-1, 7.2], [-1, -7.5]], port => portAt([port[0] * x, port[1], 13.3], -port[0] * Y_DIRECTION, port[0] * X_DIRECTION));
        const power = portAt([x, 13.7, 12.1], Y_DIRECTION, X_DIRECTION);
        const lights = [-18.4, -24.1];
        cutPorts(context, id + "ports", housing, concatenateArrays([
                        mapArray(jacks, at => { "at" : at, "solid" : portPocket(14.3, RJ45_HEIGHT, RJ45_DEPTH) }),
                        [
                            { "at" : power, "solid" : portPocket(8.2, 7, 7) },
                            { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, top - 0.3, top + 1, [roundedRectangle(lights, [13.6, -18.8], 0.8)]) },
                            // What holds it down hooks into these
                            { "at" : WORLD_COORD_SYSTEM, "solid" : prism(Z_DIRECTION, top - 3.75, top + 1, concatenateArrays([
                                                mapArray(mounts, at => rectangle([at - 3.5, -y - 1], [at + 3.5, -y + 3.6])),
                                                mapArray(mounts, at => rectangle([at - 3.5, y - 3.6], [at + 3.5, y + 1]))
                                            ])) }
                        ]
                    ]));
        for (var i, at in jacks)
        {
            buildRj45(context, id + ("jack" ~ i), at, 14.3, RJ45_HEIGHT, DARK, false);
        }
        buildPushTerminals(context, id + "power", power, 2, 3.7, 7, DARK);
        buildLevers(context, id + "levers", power, 2, 3.7, 7, 2.2);
        buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.LIGHTER_BLACK],
            [[prism(Z_DIRECTION, top - 1, top - 0.1, [roundedRectangle([lights[0] + 0.15, lights[1] + 0.15], [13.45, -18.95], 0.7)])]], millimeter);
    };

/** Werma's 206 300 00, from its data sheet: its panel's top face on the XY plane, and its stem through the panel. */
export const buildSignalLight = function(context is Context, id is Id)
    {
        // The nut's grip: a rib every 15 degrees
        const grip = concatenateArrays(mapArray(range(0, 23), i => mapArray([[12.9, 0], [12.9, 3], [13.6, 4], [13.6, 14]],
                            corner => [corner[0] * cos((15 * i + corner[1]) * degree), corner[0] * sin((15 * i + corner[1]) * degree)])));
        buildPiece(context, id + "stem", BLACK, [[
                    cylinder(Z_DIRECTION, [0, 0], 40, 0, 1.5),
                    cylinder(Z_DIRECTION, [0, 0], 55.5, 1, 2.5),
                    cylinder(Z_DIRECTION, [0, 0], 56.5, 1.5, 3.5),
                    // M22, for a 22.5 mm hole with a 3.2 mm key
                    cylinder(Z_DIRECTION, [0, 0], 22, -17, 0.5),
                    prism(Z_DIRECTION, -1.5, 0.5, [rectangle([0, -1.5], [13.3, 1.5])]),
                    cylinder(Z_DIRECTION, [0, 0], 20.2, -29, -16)
                ], mapArray(range(1, 10), i => tube([0, 0, -1.5 * i - 0.8], Z_DIRECTION, 20.8, 24, 0.6))], millimeter);
        // Where its maker draws its nut, 6.7 mm below the panel's face, with its washer on it
        buildPiece(context, id + "nut", STANDARD_COLORS[StandardColor.LIGHTER_BLACK],
            [[cylinder(Z_DIRECTION, [0, 0], 27.4, -9.2, -6.7), prism(Z_DIRECTION, -15, -9, [grip])]], millimeter);
        buildPiece(context, id + "washer", DARK, [[cylinder(Z_DIRECTION, [0, 0], 40, -6.7, -5.5)]], millimeter);

        buildPiece(context, id + "tabs", BRASS_YELLOW,
            [[prism(Z_DIRECTION, -34, -28, [rectangle([-4.5, -3.15], [-3.7, 3.15]), rectangle([3.7, -3.15], [4.5, 3.15])])]], millimeter);

        const amber = STANDARD_COLORS[StandardColor.STATUS_LIGHT];
        buildPiece(context, id + "band", amber, [[cylinder(Z_DIRECTION, [0, 0], 57, 3, 11.5)]], millimeter);
        const sketch = newSketchOnPlane(context, id + "domeSketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
        skLineSegment(sketch, "bottom", { "start" : vector(0, 11) * millimeter, "end" : vector(26.78, 11) * millimeter });
        skLineSegment(sketch, "side", { "start" : vector(26.78, 11) * millimeter, "end" : vector(25.5, 27.5) * millimeter });
        skArc(sketch, "top", {
                    "start" : vector(25.5, 27.5) * millimeter,
                    "mid" : vector(25.5 * cos(45 * degree), 27.5 + 25.5 * sin(45 * degree)) * millimeter,
                    "end" : vector(0, 53) * millimeter
                });
        skLineSegment(sketch, "axis", { "start" : vector(0, 53) * millimeter, "end" : vector(0, 11) * millimeter });
        skSolve(sketch);
        opRevolve(context, id + "dome", {
                    "entities" : qSketchRegion(id + "domeSketch"),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 360 * degree
                });
        setProperty(context, {
                    "entities" : qCreatedBy(id + "dome", EntityType.FACE),
                    "propertyType" : PropertyType.APPEARANCE,
                    "value" : amber
                });
    };
