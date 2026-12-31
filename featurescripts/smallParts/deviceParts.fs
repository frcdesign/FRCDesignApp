FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "smallParts/smallPartShapes.fs", version : "");

/** A latch, a breaker's shroud, a servo shaft and a servo actuator, in millimeters, from FRCDesignLib's CAD of them. */

/** Its base plate's back on the XY plane, the button it hooks at the origin, its tab toward +Y. */
export const buildSnapLatch = function(context is Context, id is Id, appearance is Color) returns map
    {
        const SHEET = 0.762;
        const SLIDER_TOP = 2.032;
        const mounts = [[0, -25.4], [0, -12.7], [0, 25.4]];
        const base = [
                [12.7, -19.05], [12.7, 10.48], [11.43, 11.75, 12.33, 11.38], [9.2, 11.75], [9.2, 14.29, 8.26, 13.02], [9.7, 14.29], [9.7, 36.51],
                [9.2, 36.51], [9.2, 39.05, 8.26, 37.78], [11.43, 39.05], [12.7, 40.32, 12.33, 39.42], [12.7, 54.29], [11.43, 55.56, 12.33, 55.19],
                [-11.43, 55.56], [-12.7, 54.29, -12.33, 55.19], [-12.7, 40.32], [-11.43, 39.05, -12.33, 39.42], [-9.2, 39.05], [-9.2, 36.51, -8.26, 37.78],
                [-9.7, 36.51], [-9.7, 14.29], [-9.2, 14.29], [-9.2, 11.75, -8.26, 13.02], [-11.43, 11.75], [-12.7, 10.48, -12.33, 11.38],
                [-12.7, -19.05], [12.7, -19.05, 0, -31.75]
            ];
        // Its edges curl up round the slider, (z, x) across Y
        const curl = [
                [0.1, 9.72], [1.524, 11.184, 0.5, 10.76], [3.048, 9.687, 2.592, 10.747], [3.048, 1.291], [2.286, 1.291], [2.286, 9.674],
                [1.524, 10.422, 2.058, 10.204], [0.66, 9.6, 0.985, 10.199], [0.66, 9.2], [0.1, 9.2]
            ];
        const slider = [
                [9.45, 49], [9.45, 7.54], [10.67, 7.54], [7.8, 0.26, 9.93, 3.62], [5.68, 0.69, 6.62, -0.12], [4.11, 4.98], [4.13, 5.89, 4.04, 5.44],
                [1.14, 11.83, 3.52, 10.24], [1.14, 12.43], [1.95, 13.62, 1.36, 13.15], [5.4, 18.65, 4.45, 15.6], [5.4, 35.32], [-5.4, 35.32, 0, 40.71],
                [-5.4, 18.65], [-1.95, 13.62, -4.45, 15.6], [-1.14, 12.43, -1.36, 13.15], [-1.14, 11.83], [-4.13, 5.89, -3.52, 10.24], [-4.11, 4.98, -4.04, 5.44],
                [-5.68, 0.69], [-7.8, 0.26, -6.62, -0.12], [-10.67, 7.54, -9.93, 3.62], [-9.45, 7.54], [-9.45, 49]
            ];
        const tab = [[0.9, -9.525], [5.312, -9.525], [5.312, 9.525, 14.837, 0], [0.9, 9.525]];
        buildPiece(context, id, appearance, [
                    concatenateArrays([
                            [prism(Z_DIRECTION, 0, SHEET, [base])],
                            bothSides([prism(Y_DIRECTION, 14.2875, 36.5125, [curl])], X_DIRECTION)
                        ]),
                    [
                        prism(Z_DIRECTION, -1, SHEET + 0.1, append(circles(mounts, 5.105), circle([0, 0], 14.287))),
                        cylinder(Z_DIRECTION, [0, 25.4], 10.477, 2, 4)
                    ],
                    [
                        prism(Y_DIRECTION, 48.493, 49.763, [tab]),
                        prism(Z_DIRECTION, SHEET - 0.01, SLIDER_TOP, [slider]),
                        
                        // The button: two washers and the spacer between them
                        tube([0, 0, 0], Z_DIRECTION, 5.156, 12.649, 1.016),
                        tube([0, 0, 1.015], Z_DIRECTION, 4.877, 9.525, 3.178),
                        tube([0, 0, 4.191], Z_DIRECTION, 5.156, 12.649, 1.016)
                    ]
                ], millimeter);
        return { "holes" : [{ "at" : at(mounts, SHEET), "direction" : -Z_DIRECTION, "length" : SHEET, "spec" : clearanceHole("#10", 5.105) }] };
    };

const SHROUD_MOUNTS = [[28.575, 0.891], [-28.575, -27.049]];

/** Screwed down from below into its plastic. */
export const buildBreakerShroud = function(context is Context, id is Id, appearance is Color) returns map
    {
        const DEPTH = 30.216;
        buildShroud(context, id, appearance, mapArray(SHROUD_MOUNTS, center => turned([center[0], center[1], 0], Z_DIRECTION, [
                                [0, -1], [2.5525, -1], [2.5525, DEPTH], [0, DEPTH + 1.53]
                            ])));
        return {
                "holes" : [
                    { "at" : at(SHROUD_MOUNTS, 0), "direction" : Z_DIRECTION, "length" : DEPTH, "blind" : true, "spec" : clearanceHole("#10", 5.105) }
                ]
            };
    };

export const buildBreakerShroudInserts10 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildInsertShroud(context, id, appearance, 3.39, 3.61, 3.18);
    };

export const buildBreakerShroudInserts14 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildInsertShroud(context, id, appearance, 4.43, 4.7, 3.81);
    };

/** Its holes, for heat set inserts, narrow from `mouth` to `radius` over their first `lead`. */
function buildInsertShroud(context is Context, id is Id, appearance is Color, radius is number, mouth is number, lead is number) returns map
{
    const TOP = 19.05;
    buildShroud(context, id, appearance, mapArray(SHROUD_MOUNTS, center => turned([center[0], center[1], 0], Z_DIRECTION, [
                            [0, -1], [mouth, -1], [mouth, 0], [radius, lead], [radius, TOP], [0, TOP]
                        ])));
    return {};
}

/** A slot for a zip tie runs right through each foot. */
export const buildBreakerShroudZipTie = function(context is Context, id is Id, appearance is Color) returns map
    {
        const slots = [
                [[28.575, -1.661], [31.381, -1.661], [31.381, 3.439], [28.575, 3.439], [28.575, -1.661, 26.025, 0.889]],
                [[-28.575, -24.499], [-31.381, -24.499], [-31.381, -29.599], [-28.575, -29.599], [-28.575, -24.499, -26.025, -27.049]]
            ];
        buildShroud(context, id, appearance, [prism(Z_DIRECTION, -1, 50, slots)]);
        return {};
    };

/** A 120 A breaker's shroud, its feet on the XY plane, its button's axis Z, and its feet's holes `cuts`. */
function buildShroud(context is Context, id is Id, appearance is Color, cuts is array)
{
    const TOP = 41.13;
    const SKIRT = 19.54;
    const ROUND = 5.08;
    const outline = [
            [31.86, 11.05], [14.54, 11.05], [11.14, 12.36, 12.72, 11.39], [-16.63, 0, -6.76, 15.2], [-16.63, -10.03], [-21.71, -15.11, -18.12, -13.62],
            [-31.75, -15.11], [-36.83, -20.19, -35.342, -16.598], [-36.83, -32.13], [-31.75, -37.21, -35.342, -35.722], [-11.94, -37.21],
            [-6.86, -32.13, -8.348, -35.722], [-6.86, -21.71], [-1.78, -16.63, -5.372, -18.118], [0, -16.63], [11.46, -12.06, 6.17, -15.45],
            [14.95, -10.67, 13.07, -11.03], [31.86, -10.67], [36.94, -5.59, 35.452, -9.182], [36.94, 5.97], [31.86, 11.05, 35.452, 9.562]
        ];
    const feet = [
            roundedLoop([[19.91, -10.67], [36.94, -10.67], [36.94, 11.05], [19.91, 11.05]], [0, ROUND, ROUND, 0]),
            roundedLoop([[-36.83, -37.21], [-19.94, -37.21], [-19.94, -15.11], [-36.83, -15.11]], [ROUND, 0, 0, ROUND])
        ];
    // From its top down to each foot, (z, x) across Y
    const slopes = [
            [[TOP + 1, 20.74], [TOP + 1, 50], [25, 50], [25, 37.88]],
            [[TOP + 1, -20.64], [25, -37.78], [25, -50], [TOP + 1, -50]]
        ];
    buildPiece(context, id, appearance, [
                [
                    prism(Z_DIRECTION, SKIRT, TOP, [outline]),
                    prism(Z_DIRECTION, 0, SKIRT + 1, feet),
                    // Round the breaker's far side, its skirt goes on down
                    prism(Z_DIRECTION, 11.92, SKIRT + 1, [[[11.8, 11.73], [-11.8, 11.73, 0, 16.63], [-11.5, 11.05], [11.5, 11.05]]])
                ],
                concatenateArrays([
                        [
                            // Clear of the button, opening out at its top
                            turned([0, 0, 0], Z_DIRECTION, [[0, 5], [11.19, 5], [11.19, 38.99], [13.19, 40.99], [13.54, TOP], [13.54, TOP + 1], [0, TOP + 1]]),
                            prism(Z_DIRECTION, SKIRT - 1, 28.94, [rectangle([-6.9, -20], [6.96, -8.77])]),
                            prism(Y_DIRECTION, -50, 50, slopes)
                        ],
                        cuts
                    ])
            ], millimeter);
}

/** Its servo's end at the origin, its shaft up along Z. */
export const buildRoundedHexServoShaft = function(context is Context, id is Id, appearance is Color) returns map
    {
        const LENGTH = 66.675;
        const hex = [
                [6.35, -2.63], [6.35, 2.63], [5.45, 4.18, 5.95, 3.43], [0.89, 6.81], [-0.89, 6.81, 0, 6.87], [-5.45, 4.18], [-6.35, 2.63, -5.95, 3.43],
                [-6.35, -2.63], [-5.45, -4.18, -5.95, -3.43], [-0.89, -6.81], [0.89, -6.81, 0, -6.87], [5.45, -4.18], [6.35, -2.63, 5.95, -3.43]
            ];
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, LENGTH, [hex])],
                    [turned([0, 0, 0], Z_DIRECTION, [[0, -1], [2.7, -1], [2.7, 3.5], [2.02, 3.5], [2.02, 33], [5, 33], [5, LENGTH + 1], [0, LENGTH + 1]])]
                ], millimeter);
        return { "connectors" : { "shaft" : { "at" : [0, 0, LENGTH], "zAxis" : Z_DIRECTION } } };
    };

export const buildLinearActuator50 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildLinearActuator(context, id, appearance, 50);
    };

export const buildLinearActuator100 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildLinearActuator(context, id, appearance, 100);
    };

export const buildLinearActuator140 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildLinearActuator(context, id, appearance, 140);
    };

/** Pulled in, its base's hole at the origin along Y, pushing up along Z. */
function buildLinearActuator(context is Context, id is Id, appearance is Color, stroke is number) returns map
{
    const HOLE = 4.25;
    const tubeEnd = 61.9 + stroke;
    const eye = 67.9 + stroke;
    buildPiece(context, id + "case", appearance, [
                [
                    prism(Z_DIRECTION, 4.5, 57.5, [roundedRectangle([-8.5, -9], [11.5, 9], 1)]),
                    prism(Y_DIRECTION, -4, 4, [roundedLoop([[-4.5, -5], [6, -5], [6, 5], [-4.5, 5]], [4, 0, 0, 4])])
                ],
                [prism(Y_DIRECTION, -10, 10, [rectangle([48.5, 8.5], [58, 12])]), cylinder(Y_DIRECTION, [0, 0], HOLE, -5, 5)]
            ], millimeter);
    buildPiece(context, id + "tube", LIGHT_GRAY, [
                [prism(Z_DIRECTION, 57.4, tubeEnd - 2.9, [roundedRectangle([-6, -6], [6, 6], 1)])],
                bothSides([cylinder(Y_DIRECTION, [tubeEnd - 4, 0], 3.5, 5.5, 7)], Y_DIRECTION)
            ], millimeter);
    buildPiece(context, id + "plugs", appearance, [[cylinder(Y_DIRECTION, [tubeEnd - 4, 0], 3.6, -5.7, 5.7)]], millimeter);
    buildPiece(context, id + "cap", appearance, [
                [prism(Z_DIRECTION, tubeEnd - 3, tubeEnd + 1, [roundedRectangle([-6.05, -6.05], [6.05, 6.05], 1)])],
                [cylinder(Z_DIRECTION, [0, 0], 9.3, tubeEnd, tubeEnd + 2)]
            ], millimeter);
    buildPiece(context, id + "rod", LIGHT_GRAY, [[cylinder(Z_DIRECTION, [0, 0], 8.95, tubeEnd - 0.1, tubeEnd + 2)]], millimeter);
    buildPiece(context, id + "eye", appearance, [
                [prism(Y_DIRECTION, -3, 3, [roundedLoop([[tubeEnd + 1.9, -4.5], [eye + 4, -4.5], [eye + 4, 4.5], [tubeEnd + 1.9, 4.5]], [0, 3.6, 3.6, 0])])],
                [cylinder(Y_DIRECTION, [eye, 0], HOLE, -5, 5)]
            ], millimeter);
    buildPiece(context, id + "screws", ZINC_COATED_STEEL, [[prism(Y_DIRECTION, -9.1, -8, circles([[6, -7], [48, -7], [6, 10], [47, 10]], 2.4))]], millimeter);
    return {
            "holes" : [
                { "at" : [[0, -4, 0]], "direction" : Y_DIRECTION, "length" : 8, "spec" : clearanceHole("M4", HOLE), "set" : "base" },
                { "at" : [[0, -3, eye]], "direction" : Y_DIRECTION, "length" : 6, "spec" : clearanceHole("M4", HOLE), "set" : "rod" }
            ],
            "connectors" : { "rod" : { "at" : [0, 0, eye], "zAxis" : Z_DIRECTION } }
        };
}
