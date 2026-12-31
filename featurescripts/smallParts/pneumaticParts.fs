FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "smallParts/smallPartShapes.fs", version : "");

/** An air tank, a compressor and air cylinders, in millimeters, from FRCDesignLib's CAD of them. */

/** Its capped end's port at the origin, its axis along Z. */
export const buildAirTank = function(context is Context, id is Id, appearance is Color) returns map
    {
        const LENGTH = 310.25;
        const PORT = 3.4;
        buildPiece(context, id + "tank", appearance, [[turned([0, 0, 0], Z_DIRECTION, [
                                [PORT, 0], [5.04, 0], [5.04, 1.95], [14.74, 1.95], [14.74, 10.47], [35.28, 19.77], [35.28, 34.45], [32.4, 34.45],
                                [32.4, 284.6], [31.18, 289.03], [28.88, 293], [23.74, 297.51], [17.26, 299.71], [14.95, 299.85], [14.95, 308.29],
                                [5.04, 308.29], [5.04, LENGTH], [PORT, LENGTH], [PORT, 295.53], [16.84, 295.41], [20.46, 294.35], [26.1, 289.45],
                                [28.16, 284.2], [28.16, 31.4], [25.62, 23.33], [18.6, 16.29], [14.72, 15.1], [PORT, 15]
                            ])]], millimeter);
        return { "connectors" : { "top" : { "at" : [0, 0, LENGTH], "zAxis" : Z_DIRECTION } } };
    };

/** Its feet on the XY plane, their holes about the origin, its outlet toward +X. */
export const buildCompressor = function(context is Context, id is Id, appearance is Color) returns map
    {
        const AXIS = 42.55;
        const CRANK = -48.27;
        const FEET = [[-69.85, -17.78], [69.85, -17.78], [-69.85, 17.78], [69.85, 17.78]];
        const studs = [[CRANK + 8.29, 14.34], [CRANK + 8.29, -14.34], [CRANK - 16.54, 0]];
        const outlet = [0, AXIS + 69.94];
        buildPiece(context, id + "motor", LIGHT_GRAY, [[cylinder(X_DIRECTION, [0, AXIS], 53.32, -26, 59)]], millimeter);
        buildPiece(context, id + "crankcase", MEDIUM_GRAY, [[
                        prism(X_DIRECTION, -60.95, -25.4, [roundedRectangle([-26.6, AXIS - 26.7], [26.6, AXIS + 26.66], 3)]),
                        prism(X_DIRECTION, -60.95, -25.4, [roundedRectangle([-28.36, AXIS - 26.75], [28.36, AXIS - 17], 4)]),
                        cylinder(Z_DIRECTION, [CRANK, 0], 43.2, AXIS + 26, AXIS + 32.26)
                    ]], millimeter);
        buildPiece(context, id + "endCap", MEDIUM_GRAY, [[
                        cylinder(X_DIRECTION, [0, AXIS], 53.5, 58.57, 61.1),
                        cylinder(X_DIRECTION, [0, AXIS], 25.4, 60, 66.05)
                    ]], millimeter);
        buildPiece(context, id + "barrel", ZINC_COATED_STEEL, [concatenateArrays([
                        [cylinder(Z_DIRECTION, [CRANK, 0], 23.52, AXIS + 32, AXIS + 56)],
                        mapArray(studs, at => cylinder(Z_DIRECTION, at, 4.47, AXIS + 32, AXIS + 56))
                    ])], millimeter);
        buildPiece(context, id + "head", MEDIUM_GRAY, [
                    [
                        cylinder(Z_DIRECTION, [CRANK, 0], 43.2, AXIS + 55.88, AXIS + 77.46),
                        cylinder(Z_DIRECTION, [CRANK, 0], 15.27, AXIS + 77, AXIS + 80.64),
                        cylinder(X_DIRECTION, outlet, 13.96, CRANK + 15, -13),
                        prism(X_DIRECTION, -22.85, -20, [circle(outlet, 17.72)]),
                        prism(X_DIRECTION, -18.55, -16, [circle(outlet, 17.72)])
                    ],
                    [cylinder(Z_DIRECTION, [CRANK, 0], 8.79, AXIS + 70, AXIS + 82)]
                ], millimeter);
        buildPiece(context, id + "headScrews", ZINC_COATED_STEEL, [
                    [prism(Z_DIRECTION, AXIS + 77, AXIS + 81.28, circles(studs, 7.39))],
                    [prism(Z_DIRECTION, AXIS + 79, AXIS + 82, mapArray(studs, at => hexagon(at, 3.52)))]
                ], millimeter);
        buildPiece(context, id + "fitting", ZINC_COATED_STEEL, [[prism(X_DIRECTION, -13.6, 4, [hexagon(outlet, 16.26)])]], millimeter);
        buildPiece(context, id + "nut", LIGHT_GRAY, [
                    [prism(X_DIRECTION, 4.2, 27.4, [hexagon(outlet, 19.05)]), cylinder(X_DIRECTION, outlet, 14, 3, 5)],
                    [cylinder(X_DIRECTION, outlet, 8.49, 14, 28)]
                ], millimeter);

        // Each end's bracket: its plate against the end, and its foot
        buildPiece(context, id + "rearBracket", ZINC_COATED_STEEL, [[
                        prism(X_DIRECTION, -62.87, -60.9, [roundedRectangle([-28.3, 5.09], [28.3, AXIS + 26], 2)]),
                        prism(Z_DIRECTION, 5.09, 6.99, [roundedLoop([[-76.19, -28.36], [-61, -28.36], [-61, 28.36], [-76.19, 28.36]], [5, 0, 0, 5])]),
                        prism(X_DIRECTION, -67.9, -62, circles([[-21.59, AXIS - 21.59], [21.59, AXIS - 21.59], [-21.59, AXIS + 21.59], [21.59, AXIS + 21.59]], 7.64))
                    ]], millimeter);
        buildPiece(context, id + "frontBracket", ZINC_COATED_STEEL, [[
                        prism(X_DIRECTION, 60.97, 62.87, [[
                                        [-26.5, 5.09], [26.5, 5.09], [26.5, AXIS], [15.06, AXIS + 22, 22.88, AXIS + 13.7], [-15.06, AXIS + 22],
                                        [-26.5, AXIS, -22.88, AXIS + 13.7]
                                    ]]),
                        prism(Z_DIRECTION, 5.09, 6.99, [roundedLoop([[61, -26.66], [76.21, -26.66], [76.21, 26.66], [61, 26.66]], [0, 5, 5, 0])]),
                        prism(X_DIRECTION, 62, 67.95, [hexagon([-21.6, AXIS], 5.6), hexagon([21.6, AXIS], 5.6)])
                    ]], millimeter);
        buildPiece(context, id + "feet", BLACK, [[prism(Z_DIRECTION, 0, 12, circles(FEET, 12.5))], [prism(Z_DIRECTION, -1, 13, circles(FEET, 5.6))]], millimeter);
        buildPiece(context, id + "bushings", BRASS_YELLOW, [[prism(Z_DIRECTION, 0.05, 12.07, circles(FEET, 7))]], millimeter);
        const pieces = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : pieces, "operationType" : BooleanOperationType.UNION });
        buildPiece(context, id + "holes", BRASS_YELLOW, [[prism(Z_DIRECTION, -1, 13, circles(FEET, 5))]], millimeter);
        const holes = qCreatedBy(id + "holes", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "cut", { "tools" : holes, "targets" : pieces->qSubtraction(holes), "operationType" : BooleanOperationType.SUBTRACTION });
        return {
                "holes" : [{ "at" : at(FEET, 0.05), "direction" : Z_DIRECTION, "length" : 12, "spec" : clearanceHole("#10", 5) }],
                "connectors" : { "outlet" : { "at" : [27.4, 0, outlet[1]], "xAxis" : Y_DIRECTION, "zAxis" : X_DIRECTION } }
            };
    };

export const buildAirCylinder05 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildAirCylinder(context, id, appearance, 0.5);
    };

export const buildAirCylinder2 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildAirCylinder(context, id, appearance, 2);
    };

export const buildAirCylinder4 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildAirCylinder(context, id, appearance, 4);
    };

export const buildAirCylinder6 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildAirCylinder(context, id, appearance, 6);
    };

export const buildAirCylinder7 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildAirCylinder(context, id, appearance, 7);
    };

/** Pulled in, its rear pivot's hole at the origin along Y, pushing up along Z, `stroke` in inches. */
function buildAirCylinder(context is Context, id is Id, appearance is Color, stroke is number) returns map
{
    const PIVOT = 6.41;
    // How much longer it is than the shortest, whose sizes these are
    const longer = (stroke - 0.5) * 25.4;
    const front = 95.25 + longer;
    const nose = 107.45 + longer;
    const tip = 120.65 + longer;
    const groove = (from) => [[10.92, from], [10.16, from], [10.16, from + 0.76], [10.92, from + 0.76]];
    buildPiece(context, id + "body", appearance, [
                [turned([0, 0, 0], Z_DIRECTION, concatenateArrays([
                                [[0, -7.11], [7.44, -7.11], [7.94, -6.61], [7.94, 5.45], [7, 5.45], [7, 6.35], [7.94, 6.35], [7.94, 8.65], [10.16, 8.65], [10.92, 9.41]],
                                groove(23.41), groove(24.93), groove(73.91 + longer), groove(75.45 + longer),
                                [
                                    [10.92, front - 0.5], [10.42, front], [7.92, front], [7.92, front + 2.3], [7, front + 2.3], [7, front + 5.1],
                                    [7.94, front + 5.1], [7.94, nose - 0.5], [7.44, nose], [0, nose]
                                ]
                            ]))],
                [
                    prism(Z_DIRECTION, -8, 5.45, [rectangle([-9, 4.82], [9, 9]), rectangle([-9, -9], [9, -4.82])]),
                    prism(Z_DIRECTION, front - 12.7, front + 1, [rectangle([9.52, -12], [12, 12]), rectangle([-12, -12], [-9.52, 12])]),
                    cylinder(Y_DIRECTION, [0, 0], PIVOT, -10, 10),
                    prism(Y_DIRECTION, 4.02, 12, [circle([15.75, 0], 8.49), circle([83.73 + longer, 0], 8.49)])
                ]
            ], millimeter);
    buildPiece(context, id + "rod", LIGHT_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [[0, nose - 5], [3.18, nose - 5], [3.18, tip - 0.5], [2.68, tip], [0, tip]])]], millimeter);
    buildPiece(context, id + "nut", ZINC_COATED_STEEL, [[prism(Z_DIRECTION, front + 1.8, front + 11.44, [uprightHexagon(23.88)])]], millimeter);
    return {
            "holes" : [
                { "at" : [[0, -4.82, 0]], "direction" : Y_DIRECTION, "length" : 9.64, "spec" : clearanceHole("1/4", PIVOT), "set" : "base" }
            ],
            "connectors" : {
                "rod" : { "at" : [0, 0, tip], "zAxis" : Z_DIRECTION },
                "nose" : { "at" : [0, 0, front], "zAxis" : Z_DIRECTION }
            }
        };
}
