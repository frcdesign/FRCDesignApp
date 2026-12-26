FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** The radio and the signal light, in millimeters, from their drawings. */

/** Vivid-Hosting's VH-109, from its drawing: its lights up, and its power connector toward +X. */
export const buildRadio = function(context is Context, id is Id)
    {
        // 4.525 by 2.126 by 1.181 in
        const x = 57.47;
        const y = 27;
        const top = 30;
        const mounts = [-38.5, 38.5];
        // An Ethernet port `from` its low edge, across (y, z)
        const port = from => [
                        [from, 7.8], [from + 11.8, 7.8], [from + 11.8, 14.6], [from + 8.9, 14.6], [from + 8.9, 18.5],
                        [from + 2.9, 18.5], [from + 2.9, 14.6], [from, 14.6]
                    ];

        buildPiece(context, id + "housing", BLACK, [prism(Z_DIRECTION, 0, top, [roundedRectangle([-x, -y], [x, y], 3.9)])], [
                    // What holds it down hooks into these
                    prism(Z_DIRECTION, top - 3.75, top + 1, concatenateArrays([
                                    mapArray(mounts, at => rectangle([at - 3.5, -y - 1], [at + 3.5, -y + 3.6])),
                                    mapArray(mounts, at => rectangle([at - 3.5, y - 3.6], [at + 3.5, y + 1]))
                                ])),
                    prism(X_DIRECTION, -x - 1, -x + 12, [port(1.3), port(-13.4)]),
                    prism(X_DIRECTION, x - 12, x + 1, [port(-4.9), port(-19.4)])
                ], millimeter);
        buildPiece(context, id + "power", WHITE, [prism(X_DIRECTION, x - 1, x + 2.2, [rectangle([10.5, 10.6], [13.2, 13.6]), rectangle([14.2, 10.6], [16.9, 13.6])])], [], millimeter);
        buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.PRINTED_GREEN],
            [prism(Z_DIRECTION, top - 1, top + 0.05, [rectangle([-18.4, -24.1], [13.6, -18.8])])], [], millimeter);
    };

/** Werma's 206 300 00, from its data sheet: its panel's top face on the XY plane, and its stem through the panel. */
export const buildSignalLight = function(context is Context, id is Id)
    {
        buildPiece(context, id + "stem", BLACK, [
                    cylinder(Z_DIRECTION, [0, 0], 40, 0, 1.5),
                    cylinder(Z_DIRECTION, [0, 0], 55.5, 1, 2.5),
                    // M22, for a 22.5 mm hole with a 3.2 mm key
                    cylinder(Z_DIRECTION, [0, 0], 22, -17, 0.5),
                    prism(Z_DIRECTION, -1.5, 0.5, [rectangle([0, -1.5], [13.3, 1.5])]),
                    cylinder(Z_DIRECTION, [0, 0], 20.2, -29, -16)
                ], [], millimeter);
        buildPiece(context, id + "tabs", BRASS_YELLOW,
            [prism(Z_DIRECTION, -34, -28, [rectangle([-4.5, -3.15], [-3.7, 3.15]), rectangle([3.7, -3.15], [4.5, 3.15])])], [], millimeter);

        const sketch = newSketchOnPlane(context, id + "domeSketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
        skLineSegment(sketch, "bottom", { "start" : vector(0, 1.5) * millimeter, "end" : vector(28.5, 1.5) * millimeter });
        skLineSegment(sketch, "ring", { "start" : vector(28.5, 1.5) * millimeter, "end" : vector(28.5, 12) * millimeter });
        skLineSegment(sketch, "ledge", { "start" : vector(28.5, 12) * millimeter, "end" : vector(26.7, 12) * millimeter });
        skLineSegment(sketch, "side", { "start" : vector(26.7, 12) * millimeter, "end" : vector(25.5, 27.5) * millimeter });
        skArc(sketch, "top", {
                    "start" : vector(25.5, 27.5) * millimeter,
                    "mid" : vector(25.5 * cos(45 * degree), 27.5 + 25.5 * sin(45 * degree)) * millimeter,
                    "end" : vector(0, 53) * millimeter
                });
        skLineSegment(sketch, "axis", { "start" : vector(0, 53) * millimeter, "end" : vector(0, 1.5) * millimeter });
        skSolve(sketch);
        opRevolve(context, id + "dome", {
                    "entities" : qSketchRegion(id + "domeSketch"),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 360 * degree
                });
        setProperty(context, {
                    "entities" : qCreatedBy(id + "dome", EntityType.FACE),
                    "propertyType" : PropertyType.APPEARANCE,
                    "value" : STANDARD_COLORS[StandardColor.STATUS_LIGHT]
                });
    };
