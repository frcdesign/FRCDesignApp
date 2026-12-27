FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockBearings.fs", version : "");
import(path : "elevatorBlocks/blockFasteners.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "pulleys/pulleyBody.fs", version : "");
import(path : "pulleys/pulleyTables.gen.fs", version : "");

/**
 * WCP's elevator blocks. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns its open tapped holes and its mounting holes, to be marked. Numbers are in inches (see blockShapes.fs).
 */

// The belt in tube block (WCP-2113), plugging into a 2x1 tube's end: up out of the tube along +Z, the belt's open face -Y

// The pulley's axis, along X, in (y, z)
const PULLEY_AXIS = [-0.184, 0.5512];
const AXLE_DIAMETER = 0.3125;
const HARDSTOP_THICKNESS = 0.25;

export const buildWcpBeltInTube = function(context is Context, id is Id, block is map) returns array
    {
        const wall = 0.7088;
        // The axle's slot in one side's inner face, open to -Y
        const axleSlot = prism(X_DIRECTION, wall - 0.05, 0.8775, [rectangle([-0.6, 0.3944], [-0.0272, 0.7079])]);
        var cuts = concatenateArrays([
                    [
                        // The pulley's cavity, open through -Y, and through +Y above the lip
                        prism(Y_DIRECTION, -0.6, 0.375, [roundedLoop(rectangle([-0.1, -wall], [1.25, wall]), [0, 0.1, 0.1, 0])]),
                        prism(Y_DIRECTION, 0.3, 0.6, [roundedRectangle([0.25, -wall], [1.25, wall], 0.1)]),
                        // The sides' windows, and the plug's front and back
                        prism(X_DIRECTION, -1.1, 1.1, [roundedRectangle([-0.375, 0.832], [0.219, 1.25], 0.1)]),
                        prism(Y_DIRECTION, -0.5, 0.5, [roundedRectangle([-1, -0.6825], [-0.1562, 0.6825], 0.1)]),
                        cylinder(X_DIRECTION, PULLEY_AXIS, CLEARANCE_10, -1.1, 1.1)
                    ],
                    bothSides([axleSlot], X_DIRECTION),
                    plugTappedHoles(X_DIRECTION, [[0, -0.25], [0, -0.5], [0, -0.75], [0, -1]], wall - 0.05, 0.9325)
                ]);
        // Seven #10-32 holes in the top, counterbored for alignment pins
        for (var center in [[0, 0], [0.5, 0], [-0.5, 0], [0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]])
        {
            cuts = concatenateArrays([cuts, [
                            tappedHole(Z_DIRECTION, center, 1.4375, 1.2),
                            cylinder(Z_DIRECTION, center, CLEARANCE_10, 1.4375, 1.6)
                        ]]);
        }
        const axis = [0, PULLEY_AXIS[0], PULLEY_AXIS[1]];
        buildPiece(context, id + "axle", LIGHT_GRAY, [[tube([-0.875, axis[1], axis[2]], X_DIRECTION, 0.19 + JOIN, AXLE_DIAMETER + 2 * JOIN, 1.75)]]);
        if (block.pulley != undefined)
        {
            // The pulley, on a needle bearing in each end, between spacers against the block's sides
            const halfWidth = 0.4375;
            if (block.pulley == "SMOOTH")
            {
                const flange = 0.53125;
                const crown = 0.366;
                const thickness = 0.0625;
                buildPiece(context, id + "pulley", BLACK, [[turned(axis, X_DIRECTION, [
                                            [0, -halfWidth],
                                            [flange, -halfWidth],
                                            [flange, thickness - halfWidth],
                                            [crown, thickness - halfWidth],
                                            [crown, halfWidth - thickness],
                                            [flange, halfWidth - thickness],
                                            [flange, halfWidth],
                                            [0, halfWidth]
                                        ])], [prism(X_DIRECTION, -0.5, 0.5, [hexagon(PULLEY_AXIS, 0.5)])]]);
            }
            else
            {
                buildPulley(context, id + "pulley", PULLEYS[PulleyVendor.WCP][PulleyBelt.HTD_5MM][PulleyBore.HEX_1_2][PulleyTeeth.T15_ALUMINUM][PulleyWidth.MM_15]);
                const pulley = qCreatedBy(id + "pulley", EntityType.BODY)->qBodyType(BodyType.SOLID);
                opTransform(context, id + "seatPulley", {
                            "bodies" : pulley,
                            "transform" : toWorld(coordSystem(vector(axis) * inch, Y_DIRECTION, X_DIRECTION))
                        });
                colorFaces(context, pulley, BLACK);
            }
            for (var side in [-1, 1])
            {
                const sideId = id + ("side" ~ side);
                const out = side * X_DIRECTION;
                // Over the hexagon's flats, to join either pulley
                buildPiece(context, sideId + "needleBearing", STEEL_GRAY, [[tube([side * 0.01, axis[1], axis[2]], out, AXLE_DIAMETER, 0.503, halfWidth - 0.015)]]);
                buildPiece(context, sideId + "spacer", BLACK, [[tube([side * (halfWidth + 0.005), axis[1], axis[2]], out, AXLE_DIAMETER, 0.5625, 0.2663 + JOIN)]]);
            }
        }
        // The hardstops go on the block's sides, and the bolt and nut clamp them, or else the sides
        const clamp = block.hardstops ? 1 + HARDSTOP_THICKNESS : 1;
        if (block.hardstops)
        {
            for (var side in [-1, 1])
            {
                const near = 1 - JOIN;
                buildPiece(context, id + ("hardstop" ~ side), BLACK, [[prism(X_DIRECTION, side == 1 ? near : -clamp, side == 1 ? clamp : -near, hardstopLoops())]]);
            }
        }
        if (block.fasteners)
        {
            buildScrew(context, id + "bolt", BUTTON_10_32_X_2_75, [clamp - JOIN, axis[1], axis[2]], X_DIRECTION);
            buildNut(context, id + "nut", THIN_NYLOCK_10_32, [JOIN - clamp, axis[1], axis[2]], -X_DIRECTION);
        }
        // Last, for the hardware to join first
        buildPiece(context, id + "body", LIGHT_GRAY, [[
                        prism(Z_DIRECTION, 0, 1.5, [roundedRectangle([-1, -0.5], [1, 0.5], 0.031)]),
                        prism(Z_DIRECTION, -1.25, 0.05, [
                                    roundedRectangle([-0.9325, -0.4325], [0.9325, 0.4325], 0.098),
                                    roundedRectangle([-wall, -0.375], [wall, 0.375], 0.125)
                                ])
                    ], cuts]);
        return cuts;
    };

// WCP-2169, in (y, z): a strap down the tube's side, and an arm out over the belt's open face, with two pockets
function hardstopLoops() returns array
{
    return [
            [
                [0.1875, -1, 0, -1.1875],
                [0.1875, -0.25],
                [0.185, -0.222, 0.187, -0.2359],
                [0.063, 0.588],
                [-0.419, 0.636, -0.1593, 0.7997],
                [-0.733, -0.229],
                [-0.74, -0.272, -0.7387, -0.2502],
                [-0.74, -0.75],
                [-0.4375, -0.75],
                [-0.1875, -1, -0.2607, -0.8232]
            ],
            [
                [-0.438, -0.625],
                [-0.52, -0.625],
                [-0.615, -0.53, -0.5872, -0.5972],
                [-0.615, -0.408],
                [-0.52, -0.313, -0.5872, -0.3408],
                [-0.267, -0.313],
                [-0.177, -0.439, -0.1894, -0.3539],
                [-0.183, -0.539, -0.1884, -0.4889],
                [-0.309, -0.648, -0.2192, -0.6291]
            ],
            [
                [-0.235, -0.187],
                [-0.449, -0.187],
                [-0.538, -0.06, -0.5267, -0.1466],
                [-0.419, 0.271],
                [-0.289, 0.324, -0.3656, 0.3266],
                [-0.125, 0.308, -0.2084, 0.3021],
                [-0.009, 0.23, -0.05, 0.2944],
                [0.02, 0.037],
                [-0.049, -0.069, 0.0056, -0.029],
                [-0.156, -0.145, -0.1092, -0.0975]
            ],
            circle([0, -1], CLEARANCE_10),
            circle([0, -0.75], CLEARANCE_10),
            circle([0, -0.5], CLEARANCE_10),
            circle([0, -0.25], CLEARANCE_10),
            circle(PULLEY_AXIS, CLEARANCE_10)
        ];
}

// Tapped holes through both walls of a tube plug, `inner` to `outer` out along `axis`, at each of `centers` across it
function plugTappedHoles(axis is Vector, centers is array, inner is number, outer is number) returns array
{
    var holes = [];
    for (var center in centers)
    {
        holes = concatenateArrays([holes, [tappedHole(axis, center, outer, inner), tappedHole(axis, center, -outer, -inner)]]);
    }
    return holes;
}

/** WCP-2115: a pin whose #10-32 thread screws into a block, its shoulder on XY. */
export const buildWcpAlignmentPin = function(context is Context, id is Id, block is map) returns array
    {
        const thread = 0.166;
        const height = 0.178;
        const origin = [0, 0, 0];
        // Its thread is drawn at its pitch diameter
        buildPiece(context, id + "pin", BLACK, [[turned(origin, Z_DIRECTION, [
                                    [0, -thread],
                                    [0.072, -thread],
                                    [0.086, 0.014 - thread],
                                    [0.086, 0],
                                    [0.097, 0],
                                    [0.097, height],
                                    [0, height]
                                ])], [hexSocket(origin, Z_DIRECTION, 0.094, height, 0.099)]]);
        return [];
    };

/**
 * WCP-1458, rolling on a 1/4 in plate's edge: the edge at the origin, the plate below it across Y. Two halves clamp a
 * bearing between them, and each holds one against the plate's side.
 */
export const buildWcpPlate = function(context is Context, id is Id, block is map) returns array
    {
        const inner = 0.125;
        const outer = 0.6563;
        const pinZ = 0.3125;
        const screwZ = 0.5625;
        const boltY = 0.375;
        // In (z, x)
        const outline = [
                [0.75, 0.625],
                [0.6875, 0.6875, 0.7317, 0.6692],
                [0.5625, 0.6875],
                [0.4375, 0.64, 0.4957, 0.6752],
                [0.0415, 0.287],
                [0, 0.194, 0.0109, 0.2449],
                [0, -0.194],
                [0.0415, -0.287, 0.0108, -0.2449],
                [0.4375, -0.64],
                [0.5625, -0.6875, 0.4956, -0.6754],
                [0.6875, -0.6875],
                [0.75, -0.625, 0.7317, -0.6692]
            ];
        // Cut down round the clamping screw's head
        const notch = [
                [0.8125, 0.2955],
                [0.7488, 0.2955],
                [0.6565, 0.338, 0.7139, 0.3402],
                [0.3785, 0.462, 0.4685, 0.338],
                [0.2765, 0.496, 0.3175, 0.512],
                [0.1125, 0.65],
                [0.1125, 0.8],
                [0.8125, 0.8]
            ];
        // The +Y half; the other is the same part, turned about Z
        const openHoles = [
                tappedHole(Y_DIRECTION, [pinZ, 0.25], outer, 0.1),
                tappedHole(Y_DIRECTION, [pinZ, -0.25], outer, 0.1)
            ];
        const add = [
                prism(Y_DIRECTION, inner, outer, [outline]),
                // The inner bearing's standoff
                cylinder(Y_DIRECTION, [pinZ, 0], 0.3, 0.107, inner + 0.01)
            ];
        const cuts = concatenateArrays([[
                        prism(Y_DIRECTION, 0.5, 0.75, [notch]),
                        cylinder(Y_DIRECTION, [pinZ, 0], 0.25, 0.05, 0.2008),
                        // Clearance for this half's screw, tapped for the other's
                        cylinder(Y_DIRECTION, [screwZ, 0.5], CLEARANCE_10, 0.1, 0.55),
                        cylinder(Y_DIRECTION, [screwZ, -0.5], TAPPED_10_32, 0.1, 0.7),
                        cylinder(Z_DIRECTION, [0, boltY], 0.25, -0.05, 0.1512),
                        cylinder(Z_DIRECTION, [0, boltY], TAPPED_10_32, 0.1, 0.8)
                    ], openHoles]);
        const turn = function(solids is array) returns array
            {
                return mirrored(mirrored(solids, X_DIRECTION), Y_DIRECTION);
            };
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const isTurned = side == -1;
            buildPiece(context, sideId + "half", LIGHT_GRAY, [isTurned ? turn(add) : add, isTurned ? turn(cuts) : cuts]);
            buildScrew(context, sideId + "screw", BUTTON_10_32_X_1, [side * 0.5, side * (0.5 - JOIN), screwZ], side * Y_DIRECTION);
            // The outer bearing, on its shoulder bolt with a shim behind it
            const shim = 0.0315;
            const underHead = -shim - 0.188;
            buildPiece(context, sideId + "shim", STEEL_GRAY, [[tube([0, side * boltY, JOIN], -Z_DIRECTION, 0.25, 0.375, shim + JOIN)]]);
            buildBearing(context, sideId + "bearing", BEARING_1_4_X_1_2, [0, side * boltY, underHead], -Z_DIRECTION);
            buildShoulderBolt(context, sideId + "bolt", SHOULDER_BOLT_3_8, [0, side * boltY, underHead], -Z_DIRECTION);
        }
        buildPiece(context, id + "pin", STEEL_GRAY, [[cylinder(Y_DIRECTION, [pinZ, 0], 0.25 + JOIN, -0.1875, 0.1875)]]);
        buildBearing(context, id + "bearing", BEARING_1_4_X_5_8, [0, 0.098, pinZ], Y_DIRECTION);
        return concatenateArrays([openHoles, turn(openHoles)]);
    };

// The inline block (WCP-0199), plugging into a 2x1 tube's end: up out of the tube along +Z, the next tube on +X

// The dowel's axis, in (z, x), and the side bearings', out along Y
const INLINE_PIN = [0.5, 0.377];
const INLINE_BOLT = 1.375;

export const buildWcpInline = function(context is Context, id is Id, block is map) returns array
    {
        const openHoles = plugTappedHoles(Y_DIRECTION, [[-0.25, 0], [-0.5, 0], [-0.75, 0]], 0.75, 0.9325);
        // One quarter's, at +Y below the middle: pockets in the back, leaving ribs round each hole's boss
        const pocket = function(loop is array) returns map
            {
                return prism(X_DIRECTION, -0.6, -0.125, [loop]);
            };
        const quarter = [
                pocket([
                            [0.375, 0.05],
                            [0.475, 0.15, 0.4457, 0.0793],
                            [0.475, 0.2273],
                            [0.4167, 0.3182, 0.4592, 0.2813],
                            [0.3333, 0.3894, 0.37, 0.348],
                            [0.1667, 0.3894, 0.25, 0.4342],
                            [0.0833, 0.3182, 0.13, 0.348],
                            [0.025, 0.2273, 0.0408, 0.2813],
                            [0.025, 0.15],
                            [0.125, 0.05, 0.0543, 0.0793]
                        ]),
                pocket([
                            [0.85, 0.05],
                            [0.95, 0.15, 0.9207, 0.0793],
                            [0.95, 0.375],
                            [0.85, 0.475, 0.9207, 0.4457],
                            [0.7727, 0.475],
                            [0.6818, 0.4167, 0.7187, 0.4592],
                            [0.5833, 0.3182, 0.6414, 0.3586],
                            [0.525, 0.2273, 0.5408, 0.2813],
                            [0.525, 0.15],
                            [0.625, 0.05, 0.5543, 0.0793]
                        ]),
                pocket([
                            [1, 0.375],
                            [1.1, 0.475, 1.0293, 0.4457],
                            [1.1023, 0.475],
                            [1.1932, 0.4167, 1.1563, 0.4592],
                            [1.2391, 0.3532, 1.213, 0.3827],
                            [1.2414, 0.2087, 1.2712, 0.2815],
                            [1.1856, 0.1378, 1.2113, 0.175],
                            [1, 0.1895, 1.0732, 0.0931]
                        ]),
                cylinder(X_DIRECTION, [1.1451, 0.2352], 0.1574, -0.0625, 0.6)
            ];
        const half = concatenateArrays([quarter, mirroredAbout(quarter, Z_DIRECTION, 0.5), [
                        // The dowel bearing's slot, and the shoulder bolt's bore, tapped below
                        prism(X_DIRECTION, -0.0625, 0.6, [roundedRectangle([0.6933, 0.05], [1.0058, 0.95], 0.07)]),
                        cylinder(X_DIRECTION, [INLINE_BOLT, 0.5], 0.249, 0.036, 0.6),
                        cylinder(X_DIRECTION, [INLINE_BOLT, 0.5], TAPPED_10_32, -0.6, 0.1)
                    ]]);
        var cuts = [
            // The dowel's channel, and the slots either side of the mounting holes
            prism(X_DIRECTION, 0.25, 0.6, [slot([-INLINE_BOLT, 0.5], [INLINE_BOLT, 0.5], 0.252)]),
            prism(X_DIRECTION, -0.0625, 0.6, [slot([-0.5534, 0.1702], [0.5534, 0.1702], 0.2404), slot([-0.5534, 0.8298], [0.5534, 0.8298], 0.2404)])
        ];
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            cylinder(X_DIRECTION, [y, 0.5], CLEARANCE_10, -0.6, 0),
                            cylinder(X_DIRECTION, [y, 0.5], 0.38, -0.0625, 0.6)
                        ]]);
        }
        // Clear of its channel, and held at its ends by the shoulder bolts
        buildPiece(context, id + "dowel", STEEL_GRAY, [[cylinder(Y_DIRECTION, INLINE_PIN, 0.25, -1.253, 1.253)]]);
        const washer = 0.01;
        const bearing = { "bore" : 0.25 * inch, "outerDiameter" : block.bearingDiameter * inch, "width" : block.bearingWidth * inch };
        const underHead = 0.5 + block.spacerLength + 0.281;
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            // The dowel's bearing, between stacks of washers filling its slot
            const middle = side * 0.8495;
            const innerFace = [INLINE_PIN[1], middle - side * (block.bearingWidth / 2 - JOIN), INLINE_PIN[0]];
            const outerFace = [INLINE_PIN[1], middle + side * (block.bearingWidth / 2 - JOIN), INLINE_PIN[0]];
            buildPiece(context, sideId + "innerWashers", STEEL_GRAY, [[tube(innerFace, -side * Y_DIRECTION, 0.25, 0.375, block.innerWashers * washer)]]);
            buildPiece(context, sideId + "outerWashers", STEEL_GRAY, [[tube(outerFace, side * Y_DIRECTION, 0.25, 0.375, block.outerWashers * washer)]]);
            buildBearing(context, sideId + "dowelBearing", bearing, [INLINE_PIN[1], middle + side * block.bearingWidth / 2, INLINE_PIN[0]], side * Y_DIRECTION);
            // The side bearing on its shoulder bolt, a printed spacer under it, and one under the shoulder
            const bolt = [0, side * INLINE_BOLT, 0.5];
            buildPiece(context, sideId + "spacer", WHITE, [[tube([0.5 - JOIN, bolt[1], bolt[2]], X_DIRECTION, 0.28, 0.49, block.spacerLength + JOIN)]]);
            if (block.underSpacer > 0)
            {
                buildPiece(context, sideId + "underSpacer", LIGHT_GRAY, [[tube([0.036 - JOIN, bolt[1], bolt[2]], X_DIRECTION, 0.196, 0.248, block.underSpacer + JOIN)]]);
            }
            buildBearing(context, sideId + "bearing", BEARING_1_4_X_3_4, [underHead, bolt[1], bolt[2]], X_DIRECTION);
            buildShoulderBolt(context, sideId + "bolt", SHOULDER_BOLT_7_8, [underHead, bolt[1], bolt[2]], X_DIRECTION);
        }
        // Last, for the hardware to join first
        buildPiece(context, id + "body", BLACK, [[
                        prism(X_DIRECTION, -0.5, 0.5, [inlineOutline()]),
                        // The plug, inside a 1/16 in wall
                        prism(Z_DIRECTION, -1, 0.02, [
                                    roundedRectangle([-0.4325, -0.9325], [0.4325, 0.9325], 0.125),
                                    roundedRectangle([-0.3538, -0.775], [0.3538, 0.775], 0.125)
                                ])
                    ], concatenateArrays([cuts, bothSides(half, Y_DIRECTION), openHoles])]);
        return concatenateArrays([openHoles, mapArray([-0.5, 0, 0.5], y => mountingHole(X_DIRECTION, [y, 0.5], CLEARANCE_10, -0.0625, -0.5, undefined))]);
    };

// The inline block's outline, in (y, z): a round lobe about each side bearing, necked by scallops above and below
function inlineOutline() returns array
{
    return [
            [1.1407, 0],
            [1.1972, 0.0419, 1.1758, 0.0116],
            [1.4288, 0.2559, 1.284, 0.1802],
            [1.4288, 0.7441, 1.625, 0.5],
            [1.1972, 0.9581, 1.284, 0.8198],
            [1.1407, 1, 1.1758, 0.9884],
            [-1.1407, 1],
            [-1.1972, 0.9581, -1.1758, 0.9884],
            [-1.4288, 0.7441, -1.284, 0.8198],
            [-1.4288, 0.2559, -1.625, 0.5],
            [-1.1972, 0.0419, -1.284, 0.1802],
            [-1.1407, 0, -1.1758, 0.0116]
        ];
}

/** WCP-0897: a plate on its tube's face, out along +Z, rolling on the next tube's face and sides. */
export const buildWcpInlineClamping = function(context is Context, id is Id, block is map) returns array
    {
        const thickness = 0.3819;
        const past = 0.6;
        const boltY = 1.375;
        const boss = 0.471;
        const axis = [0.2638, 0.2835];
        const outline = [
                [0.625, 1.0025],
                [0.5512, 1.1799, 0.6058, 1.0986],
                [0.1762, 1.5524],
                [-0.2076, 1.5143, -0.0248, 1.6238],
                [-0.4576, 1.1418],
                [-0.5, 1.0025, -0.4892, 1.0753]
            ];
        // One end's, at +Y: the lip on the tube's side, and the bolt's boss, standing out of a pocket
        const lip = prism(Z_DIRECTION, -0.125, 0.05, [[
                        [0.625, 1.0025],
                        [0.5915, 1.1275, 0.6167, 1.0672],
                        [-0.4665, 1.1275],
                        [-0.5, 1.0025, -0.4915, 1.0672]
                    ]]);
        const pocket = prism(Z_DIRECTION, 0.1, past, [[
                        [-0.0708, 1.2014, -0.0137, 1.1307],
                        [-0.1381, 1.2482, -0.107, 1.2211],
                        [-0.2854, 1.2369, -0.2145, 1.2783],
                        [-0.3829, 1.0917],
                        [-0.41, 1.0025, -0.4031, 1.0491],
                        [-0.41, 0.6481],
                        [-0.316, 0.5541, -0.3825, 0.5816],
                        [-0.2309, 0.6082, -0.2656, 0.5688],
                        [-0.1442, 0.7103, -0.1944, 0.665],
                        [-0.1034, 0.7878, -0.1142, 0.744],
                        [-0.1034, 0.9085],
                        [-0.0431, 1.0447, -0.0877, 0.983]
                    ]]);
        const openHoles = bothSides([tappedHole(Z_DIRECTION, [-0.25, 0.25], 0, thickness)], Y_DIRECTION);
        const endCuts = [
                cylinder(Z_DIRECTION, [0, boltY], 0.25, 0.377, past),
                cylinder(Z_DIRECTION, [0, boltY], TAPPED_10_32, -0.2, past),
                // The bearings' slot, narrower through the bottom
                prism(Z_DIRECTION, 0.0625, past, [roundedRectangle([-0.0134, 0.6545], [0.5804, 1.0025], 0.094)]),
                prism(Z_DIRECTION, -0.05, 0.1, [roundedRectangle([0.0803, 0.6545], [0.4867, 1.0025], 0.0938)])
            ];
        var cuts = concatenateArrays([bothSides(endCuts, Y_DIRECTION), openHoles, [
                        // The dowel's channel, open at the top, and a slot under the plate, out through its +X edge
                        prism(Y_DIRECTION, -1.1746, 1.1746, [roundedLoop([[0.1457, 0.165], [0.1457, 0.402], [past, 0.402], [past, 0.165]], [0.0625, 0.0625, 0, 0])]),
                        prism(Z_DIRECTION, -0.05, 0.087, [roundedLoop(rectangle([-0.3295, -0.3295], [0.7, 0.3295]), [0.0795, 0, 0, 0.0795])])
                    ]]);
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, -0.05, 0.2),
                            cylinder(Z_DIRECTION, [0, y], 0.33, 0.1875, past)
                        ]]);
        }
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    append(bothSides([lip], Y_DIRECTION), prism(Z_DIRECTION, 0, thickness, [roundTrip(outline)])),
                    bothSides([pocket], Y_DIRECTION),
                    bothSides([cylinder(Z_DIRECTION, [0, boltY], 0.374, 0.05, boss)], Y_DIRECTION),
                    cuts
                ]);
        buildPiece(context, id + "dowel", STEEL_GRAY, [[cylinder(Y_DIRECTION, axis, 6 / 25.4 + JOIN, -1.125, 1.125)]]);
        const width = 4 / 25.4;
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const out = side * Y_DIRECTION;
            // Two 12 mm bearings side by side on the dowel
            buildBearing(context, sideId + "innerBearing", BEARING_126, [axis[1], side * 0.8285, axis[0]], out);
            buildBearing(context, sideId + "outerBearing", BEARING_126, [axis[1], side * (0.8285 + width), axis[0]], out);
            const underHead = [0, side * boltY, boss + 0.281];
            buildBearing(context, sideId + "bearing", BEARING_1_4_X_3_4, underHead, Z_DIRECTION);
            buildShoulderBolt(context, sideId + "bolt", SHOULDER_BOLT_3_8, underHead, Z_DIRECTION);
        }
        return concatenateArrays([openHoles, mapArray([-0.5, 0, 0.5], y => mountingHole(Z_DIRECTION, [0, y], CLEARANCE_10, 0.1875, 0.087, undefined))]);
    };

/** WCP-0323: clamps a tube's 1 in side, out along +Z, and rolls on the next tube, on -Y. */
export const buildWcpClamping = function(context is Context, id is Id, block is map) returns array
    {
        const near = -0.9413;
        const far = 0.6225;
        const web = 0.1875;
        const axle = [0, -0.7663];
        const boltZ = 0.375;
        const openHole = tappedHole(Z_DIRECTION, [-0.25, 0], 0, web);
        // The web, flared behind into a lobe round the side bearing's bolt, in (z, x)
        const profile = [
                [0, 0.5],
                [web, 0.5],
                [0.4288, 0.2441, 0.2687, 0.3349],
                [0.4288, -0.2441, 0.625, 0],
                [web, -0.5, 0.2687, -0.3349],
                [0, -0.5]
            ];
        const rounding = function(center is array, side is array) returns map
            {
                return prism(Z_DIRECTION, -0.25, 0.7, [roundingCut(center, side, 0.0937)]);
            };
        const stub = 3 / 25.4 + JOIN / 2;
        buildPiece(context, id + "body", BLACK, [
                    [
                        prism(Y_DIRECTION, near, far, [profile]),
                        // The lip hooked under the tube, and the shelf over it
                        prism(X_DIRECTION, -0.5, 0.5, [rectangle([0.5025, -0.1775], [far, 0.05])]),
                        prism(X_DIRECTION, -0.5, 0.5, [rectangle([-0.69, -0.1775], [-0.5025, 0.05])])
                    ],
                    // Its face recessed past the shelf, and pocketed round the face bearings
                    [
                        prism(Y_DIRECTION, -1.1, -0.69, [rectangle([-0.2, -0.6], [0.0394, 0.6])]),
                        cylinder(Z_DIRECTION, axle, 0.5512, -0.2, 0.0394)
                    ],
                    // The face bearings' stub, and the side bearing's bolt's boss
                    [
                        turned([axle[0], axle[1], 0.05], -Z_DIRECTION, [[0, 0], [0.15, 0], [0.15, 0.06], [stub, 0.06], [stub, 0.2275], [0, 0.2275]]),
                        cylinder(Y_DIRECTION, [boltZ, 0], 0.375, -0.9713, near + 0.01)
                    ],
                    [
                        openHole,
                        cylinder(Z_DIRECTION, axle, 0.136, -0.2, 0.2225),
                        cylinder(Y_DIRECTION, [boltZ, 0], 0.25, -1.1, -0.8773),
                        cylinder(Y_DIRECTION, [boltZ, 0], TAPPED_10_32, -0.9, -0.4372),
                        // The bolts' holes through the web, open behind it
                        cylinder(Z_DIRECTION, [0.25, 0], CLEARANCE_10, -0.05, 0.2),
                        cylinder(Z_DIRECTION, [0.25, 0], 0.4, web, 0.7),
                        cylinder(Z_DIRECTION, [-0.25, 0], 0.4, web, 0.7),
                        rounding([0.4063, -0.8475], [1, -1]),
                        rounding([-0.4063, -0.8475], [-1, -1]),
                        rounding([0.4063, 0.5287], [1, 1]),
                        rounding([-0.4063, 0.5287], [-1, 1])
                    ]
                ]);
        // Two 12 mm bearings on the tube's face, one on the stub and one on its bolt, and one on its side
        const faceBearing = -0.01 - 4 / 25.4;
        buildBearing(context, id + "innerFaceBearing", BEARING_126, [axle[0], axle[1], faceBearing], -Z_DIRECTION);
        buildBearing(context, id + "outerFaceBearing", BEARING_126, [axle[0], axle[1], faceBearing - 4 / 25.4], -Z_DIRECTION);
        buildShoulderBolt(context, id + "faceBolt", SHOULDER_BOLT_6_MM, [axle[0], axle[1], faceBearing - 4 / 25.4], -Z_DIRECTION);
        const underHead = [0, -0.9713 - 0.281, boltZ];
        buildBearing(context, id + "sideBearing", BEARING_1_4_X_3_4, underHead, -Y_DIRECTION);
        buildShoulderBolt(context, id + "sideBolt", SHOULDER_BOLT_3_8, underHead, -Y_DIRECTION);
        return [openHole, mountingHole(Z_DIRECTION, [0.25, 0], CLEARANCE_10, web, 0, undefined)];
    };

/**
 * The corner block, with a tube plug (WCP-1810) or without (WCP-2072): it rides on a tube's 2 in face, at the origin
 * below it, on two bearings on an axle, between cam followers on the tube's sides. The plug goes into the outer tube's
 * end along -X.
 */
export const buildWcpCorner = function(context is Context, id is Id, block is map) returns array
    {
        const bottom = 0.25;
        const top = 1.25;
        const camY = 1.3125;
        const axleZ = 0.375;
        // Tools start below the block, whose bottom is trimmed flat last
        const below = 0.05;
        const above = 1.4;

        // Its corners past the ears, whose sides are rounder
        const corner = prism(Z_DIRECTION, 0.9375, above, [[[0.44, 1.05], [0.55, 1.05], [0.55, 0.94]]]);
        const corners = block.tubePlug ? [corner] : [corner, mirrored([corner], X_DIRECTION)[0]];
        const slotLoops = [roundedRectangle([-0.45, 0.6837], [0.45, 1.0175], 0.1)];
        // One end's, at +Y: an ear's well, round the cam follower's stud, and the bearing's slot
        const endCuts = concatenateArrays([corners, [
                        prism(Z_DIRECTION, 0.75, above, [[
                                        [0.0945, 1.1113],
                                        [0.1843, 1.2552, 0.1793, 1.1583],
                                        [0.1526, 1.3461, 0.1658, 1.2997],
                                        [-0.1526, 1.3461, 0, 1.4688],
                                        [-0.1843, 1.2552, -0.1658, 1.2997],
                                        [-0.0945, 1.1113, -0.1793, 1.1583]
                                    ]]),
                        prism(Z_DIRECTION, below, 0.535, slotLoops)
                    ]]);
        // Bosses round the axle on both faces of the bearing's slot, flaring into them
        const endAdds = [
                turned([0, 0, axleZ], Y_DIRECTION, bossProfile(1.0175, -1)),
                turned([0, 0, axleZ], Y_DIRECTION, bossProfile(0.6837, 1))
            ];
        const endHoles = [
                // The rest of the slot, above them
                prism(Z_DIRECTION, 0.535, 0.7812, slotLoops),
                prism(Z_DIRECTION, 0.75, 1.15, [cornerSlot(block.tubePlug ? 0.92 : 0.9265)]),
                // The ear's pocket, round the cam follower's stud, and its bore, tapped at its end
                prism(Z_DIRECTION, below, 0.5, [[
                                [-0.1, 1],
                                [0.1, 1],
                                [0.125, 1.0389],
                                [0.1715, 1.0503, 0.1489, 1.0418],
                                [0.2013, 1.0621, 0.1861, 1.057],
                                [0.2366, 1.1743, 0.2495, 1.1086],
                                [0.2196, 1.1963],
                                [0.1124, 1.204, 0.1678, 1.2252],
                                [-0.1124, 1.204, 0, 1.1563],
                                [-0.2196, 1.1963, -0.1678, 1.2252],
                                [-0.2366, 1.1743],
                                [-0.2013, 1.0621, -0.2495, 1.1086],
                                [-0.1715, 1.0503, -0.1861, 1.057],
                                [-0.125, 1.0389, -0.1489, 1.0418]
                            ]]),
                cylinder(Z_DIRECTION, [0, camY], 0.25, below, 0.4995),
                cylinder(Z_DIRECTION, [0, camY], TAPPED_10_32, below, 0.8),
                // From the middle pocket, and the center one over it, into the bearing's slot
                prism(Z_DIRECTION, below, 0.5, [[
                                [0.2142, 0.6],
                                [0.2142, 0.6337],
                                [0.189, 0.6465, 0.2, 0.6371],
                                [0.125, 0.6861, 0.1608, 0.6726],
                                [0.11, 0.72],
                                [-0.11, 0.72],
                                [-0.125, 0.6861],
                                [-0.189, 0.6465, -0.1608, 0.6726],
                                [-0.2142, 0.6337, -0.2, 0.6371],
                                [-0.2142, 0.6]
                            ]]),
                prism(Z_DIRECTION, 0.45, 0.535, [[
                                [0.2055, 0.6062],
                                [0.125, 0.6861, 0.1783, 0.6589],
                                [0.11, 0.72],
                                [-0.11, 0.72],
                                [-0.125, 0.6861],
                                [-0.2055, 0.6062, -0.1783, 0.6589],
                                [-0.19, 0.58],
                                [0.19, 0.58]
                            ]]),
                prism(Z_DIRECTION, 0.52, 0.78, [[
                                [0.2065, 0.6062],
                                [0.1703, 0.6659, 0.1938, 0.6393],
                                [0.1765, 0.6837, 0.1671, 0.677],
                                [0.165, 0.7],
                                [-0.165, 0.7],
                                [-0.1765, 0.6837],
                                [-0.1703, 0.6659, -0.1671, 0.677],
                                [-0.2065, 0.6062, -0.1938, 0.6393],
                                [-0.19, 0.58],
                                [0.19, 0.58]
                            ]])
            ];

        const openHoles = block.tubePlug ? concatenateArrays([
                        mapArray([-0.5, 0, 0.5], function(y is number) returns map
                            {
                                return blindTappedHole(X_DIRECTION, [y, 0.75], 0.5, 0.15);
                            }),
                        plugTappedHoles(Y_DIRECTION, [[0.75, -0.75], [0.75, -1], [0.75, -1.25]], 0.75, 0.9325)
                    ]) : [];
        // The middle: three pockets under the top, #10 holes through it, and one end wall's pockets and holes
        var cuts = [];
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            prism(Z_DIRECTION, 0.45, 1.15, [cornerCenterPocket(y)]),
                            cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, 1.1, above)
                        ]]);
            if (!block.tubePlug)
            {
                cuts = concatenateArrays([cuts, [
                                cylinder(X_DIRECTION, [y, 0.75], CLEARANCE_10, -0.6, 0.6),
                                cylinder(X_DIRECTION, [y, 0.75], 0.33, 0.295, 0.6),
                                cylinder(X_DIRECTION, [y, 0.75], 0.33, -0.6, -0.295)
                            ]]);
            }
        }
        for (var y in [-0.25, 0.25])
        {
            for (var x in [-0.25, 0.25])
            {
                cuts = concatenateArrays([cuts, [
                                cylinder(Z_DIRECTION, [x, y], 0.125, 0.45, 1.2),
                                cylinder(Z_DIRECTION, [x, y], CLEARANCE_10, 1.115, above)
                            ]]);
            }
        }
        var wall = [
            prism(Z_DIRECTION, 0.45, block.tubePlug ? 0.5937 : 0.5307, cornerLowerPockets()),
            prism(Z_DIRECTION, block.tubePlug ? 0.9375 : 0.965, above, cornerUpperPockets())
        ];
        for (var center in [[-0.25, 1], [0.25, 1], [-0.25, 0.5], [0.25, 0.5]])
        {
            wall = append(wall, cylinder(X_DIRECTION, center, CLEARANCE_10, 0.365, 0.6));
        }
        cuts = concatenateArrays([cuts, block.tubePlug ? concatenateArrays([wall, cornerPlugPockets(above)]) : bothSides(wall, X_DIRECTION)]);
        // Under the bosses inside the end walls, just short of the pocket's side
        const underBosses = [prism(Z_DIRECTION, below - 0.01, 0.3437, [rectangle([0.25, 0.01], [0.4495, 0.52])])];

        var adds = bothSides(endAdds, Y_DIRECTION);
        if (block.tubePlug)
        {
            // The plug, inside a 1/16 in wall, open front and back below its top strap
            adds = append(adds, prism(X_DIRECTION, -1.5, -0.48, [roundedRectangle([-0.9325, 0.3175], [0.9325, 1.1825], 0.098), cornerPlugBore()]));
            cuts = append(cuts, prism(Z_DIRECTION, 0.3, 1.3, [roundedLoop(rectangle([-1.6, -0.6825], [-0.75, 0.6825]), [0, 0.1, 0.1, 0])]));
        }

        buildPiece(context, id + "axle", STEEL_GRAY, [[cylinder(Y_DIRECTION, [axleZ, 0], 0.25 + JOIN, -1.1513, 1.1513)]]);
        const spacerEnd = bottom - block.spacerLength;
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            buildBearing(context, sideId + "bearing", BEARING_1_4_X_3_4, [0, side * 0.9925, axleZ], side * Y_DIRECTION);
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [[tube([0, side * camY, bottom + JOIN], -Z_DIRECTION, 0.25, 0.498, block.spacerLength + JOIN)]]);
            // WCP-2073
            buildCamFollower(context, sideId + "cam", {
                        "studDiameter" : 0.19,
                        "stud" : 0.3939,
                        "shoulder" : 0.3027,
                        "flangeDiameter" : 0.5312,
                        "flange" : 0.0312,
                        "height" : 0.4687
                    }, [0, side * camY, spacerEnd], -Z_DIRECTION);
        }
        // Last, for the hardware to join first
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    // Its ears slope down from the middle, off a fillet
                    [prism(X_DIRECTION, -0.6, 0.6, [[
                                        [1, top],
                                        [1, 0.9375],
                                        [1.0775, 0.8401, 1.0217, 0.8753],
                                        [1.6, 0.7194],
                                        [1.6, 0.15],
                                        [-1.6, 0.15],
                                        [-1.6, 0.7194],
                                        [-1.0775, 0.8401],
                                        [-1, 0.9375, -1.0217, 0.8753],
                                        [-1, top]
                                    ]])],
                    concatenateArrays([bothSides(endCuts, Y_DIRECTION), [
                                    prism(Z_DIRECTION, 0, above, outside(cornerOutline(), 2)),
                                    // The pocket between the bearings'
                                    prism(Z_DIRECTION, below, 0.5, [cornerMiddlePocket(!block.tubePlug)])
                                ], bothSides(block.tubePlug ? underBosses : bothSides(underBosses, X_DIRECTION), Y_DIRECTION)]),
                    adds,
                    concatenateArrays([bothSides(endHoles, Y_DIRECTION), cuts, openHoles, [
                                    prism(Z_DIRECTION, below, 0.5, [rectangle([-0.125, -1.04], [0.125, 1.04])]),
                                    prism(Z_DIRECTION, 0, bottom, [rectangle([-0.7, -2], [0.7, 2])])
                                ]])
                ]);
        return concatenateArrays([openHoles, mapArray([-0.5, 0, 0.5], y => mountingHole(Z_DIRECTION, [0, y], CLEARANCE_10, 1.15, top, undefined))]);
    };

// The corner block's outline: an ear at each end, about a cam follower
function cornerOutline() returns array
{
    return [
            [0.5, 1.0994],
            [0.4761, 1.1298, 0.4933, 1.1187],
            [0.2441, 1.3663, 0.3262, 1.2148],
            [-0.2441, 1.3663, 0, 1.5625],
            [-0.4761, 1.1298, -0.3262, 1.2148],
            [-0.5, 1.0994, -0.4933, 1.1187],
            [-0.5, -1.0994],
            [-0.4761, -1.1298, -0.4933, -1.1187],
            [-0.2441, -1.3663, -0.3262, -1.2148],
            [0.2441, -1.3663, 0, -1.5625],
            [0.4761, -1.1298, 0.3262, -1.2148],
            [0.5, -1.0994, 0.4933, -1.1187]
        ];
}

// Between the bearings' slots, round two bosses inside the +X end wall, or both
function cornerMiddlePocket(bothWalls is boolean) returns array
{
    // Down the +X wall from its middle
    const half = [
            [0.45, -0.0238],
            [0.38, -0.0937, 0.4295, -0.0732],
            [0.3463, -0.0937],
            [0.315, -0.125, 0.3242, -0.1029],
            [0.315, -0.375],
            [0.3463, -0.4062, 0.3242, -0.3971],
            [0.35, -0.4062],
            [0.45, -0.5063, 0.4207, -0.4355]
        ];
    const plain = [[0.45, -0.5337], [0.35, -0.6337, 0.4207, -0.6044]];
    const quarter = concatenateArrays([half, plain]);
    const other = mapArray(bothWalls ? quarter : plain, function(point is array) returns array
        {
            return size(point) == 4 ? [-point[0], point[1], -point[2], point[3]] : [-point[0], point[1]];
        });
    const bottom = concatenateArrays([quarter, turnedBack(other)]);
    return concatenateArrays([bottom, mirroredLoop(turnedBack(bottom), 1)]);
}

// A boss's section about the axle, out `toward` the bearing from its slot's face at `y`
function bossProfile(y is number, toward is number) returns array
{
    const base = y - toward * 0.015;
    return [
            [0, base],
            [0.2411, base],
            [0.2411, y],
            [0.1824, y + toward * 0.019, 0.2103, y + toward * 0.0049],
            [0.1641, y + toward * 0.025, 0.1737, y + toward * 0.0235],
            [0, y + toward * 0.025]
        ];
}

// Over the bearing, to `end`: its inner side steps in round the center pocket
function cornerSlot(end is number) returns array
{
    return [
            [0.1604, 0.7247],
            [0.2411, 0.6837, 0.1959, 0.6946],
            [0.35, 0.6837],
            [0.45, 0.7837, 0.4207, 0.713],
            [0.45, end - 0.1],
            [0.35, end, 0.4207, end - 0.0293],
            [-0.35, end],
            [-0.45, end - 0.1, -0.4207, end - 0.0293],
            [-0.45, 0.7837],
            [-0.35, 0.6837, -0.4207, 0.713],
            [-0.2411, 0.6837],
            [-0.1604, 0.7247, -0.1959, 0.6946],
            [-0.1352, 0.7375, -0.1494, 0.7341],
            [0.1352, 0.7375],
            [0.1604, 0.7247, 0.1494, 0.7341]
        ];
}

function cornerCenterPocket(y is number) returns array
{
    return [
            [0.2065, y + 0.1062, 0.2165, y],
            [0.1083, y + 0.1875, 0.172, y + 0.1645],
            [-0.1083, y + 0.1875],
            [-0.2065, y + 0.1062, -0.172, y + 0.1645],
            [-0.2065, y - 0.1062, -0.2165, y],
            [-0.1083, y - 0.1875, -0.172, y - 0.1645],
            [0.1083, y - 0.1875],
            [0.2065, y - 0.1062, 0.172, y - 0.1645]
        ];
}

// The three pockets inside the +X end wall, under the wall's holes and over them, just inside the middle pocket's sides
function cornerLowerPockets() returns array
{
    return cornerWallPockets([
                [0.35, 0.4067],
                [0.4495, 0.5062, 0.4207, 0.4355],
                [0.4495, 0.5337],
                [0.35, 0.6332, 0.4207, 0.6044]
            ]);
}

function cornerUpperPockets() returns array
{
    return cornerWallPockets([
                [0.38, 0.4067],
                [0.4495, 0.4762, 0.4295, 0.4267],
                [0.4495, 0.5637],
                [0.38, 0.6332, 0.4295, 0.6132]
            ]);
}

function cornerWallPockets(outer is array) returns array
{
    const end = concatenateArrays([outer, [
                    [0.3335, 0.6332],
                    [0.2638, 0.5573, 0.2818, 0.6109],
                    [0.2661, 0.4787, 0.2662, 0.518],
                    [0.3361, 0.4067, 0.2858, 0.4276]
                ]]);
    const middle = [
            [0.38, -0.0932],
            [0.4495, -0.0237, 0.4295, -0.0732],
            [0.4495, 0.0237],
            [0.38, 0.0932, 0.4295, 0.0732],
            [0.3361, 0.0932],
            [0.2661, 0.0213, 0.2858, 0.0724],
            [0.2661, -0.0213, 0.2665, 0],
            [0.3361, -0.0932, 0.2858, -0.0724]
        ];
    return [end, middle, mirroredLoop(end, 1)];
}

// WCP-1810's pockets beside its plug: one below, round the holes through the top, and three above
function cornerPlugPockets(above is number) returns array
{
    const end = [
            [-0.45, 0.4352],
            [-0.38, 0.3652, -0.4295, 0.3857],
            [-0.3398, 0.3779, -0.3589, 0.3684],
            [-0.3089, 0.3947, -0.3248, 0.3872],
            [-0.2654, 0.4637, -0.2761, 0.4222],
            [-0.2638, 0.5573, -0.2664, 0.5105],
            [-0.3335, 0.6337, -0.2818, 0.6109],
            [-0.38, 0.6337],
            [-0.45, 0.5637, -0.4295, 0.6132]
        ];
    return [
            prism(Z_DIRECTION, 0.45, 0.7031, [[
                            [-0.4495, 0.3488, -0.4207, 0.4195],
                            [-0.4495, -0.3488],
                            [-0.35, -0.4488, -0.4207, -0.4195],
                            [-0.2533, -0.3743, -0.289, -0.428],
                            [-0.2222, -0.315, -0.2411, -0.3429],
                            [-0.2222, -0.185],
                            [-0.2556, -0.1155, -0.2435, -0.1525],
                            [-0.2556, 0.1155, -0.2665, 0],
                            [-0.2222, 0.185, -0.2435, 0.1525],
                            [-0.2222, 0.315],
                            [-0.2533, 0.3743, -0.2411, 0.3429],
                            [-0.35, 0.4488, -0.289, 0.428]
                        ]]),
            prism(Z_DIRECTION, 0.7969, above, [end, mirroredLoop(end, 1), [
                            [-0.38, 0.1348],
                            [-0.45, 0.0648, -0.4295, 0.1143],
                            [-0.45, -0.0648],
                            [-0.38, -0.1348, -0.4295, -0.1143],
                            [-0.3398, -0.1221, -0.3589, -0.1316],
                            [-0.3089, -0.1053, -0.3248, -0.1128],
                            [-0.2654, -0.0363, -0.2761, -0.0778],
                            [-0.2654, 0.0363, -0.2665, 0],
                            [-0.3089, 0.1053, -0.2761, 0.0778],
                            [-0.3398, 0.1221, -0.3248, 0.1128]
                        ]])
        ];
}

// In (y, z): necked between its corners, which are rounded
function cornerPlugBore() returns array
{
    return [
            [0.689, 0.396],
            [0.783, 0.604, 0.814, 0.521],
            [0.775, 0.625, 0.777, 0.614],
            [0.775, 0.875],
            [0.783, 0.896, 0.777, 0.886],
            [0.689, 1.104, 0.814, 0.979],
            [-0.689, 1.104],
            [-0.783, 0.896, -0.814, 0.979],
            [-0.775, 0.875, -0.777, 0.886],
            [-0.775, 0.625],
            [-0.783, 0.604, -0.777, 0.614],
            [-0.689, 0.396, -0.814, 0.521]
        ];
}
