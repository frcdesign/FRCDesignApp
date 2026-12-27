FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockBearings.fs", version : "");
import(path : "elevatorBlocks/blockFasteners.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * REV's elevator blocks. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns its open tapped holes and its mounting holes, to be marked. Numbers are in inches (see blockShapes.fs).
 */

/** REV-20-2051: a round bar flatted onto its tube's 1 in face, out along +Z, reaching over the next tube on +Y. */
export const buildRevBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const axisZ = 0.25;
        const boltY = 1;
        const back = 0.375;
        const standoffZ = -0.025;
        // Three #10 holes through the bar
        const holes = mapArray([-0.25, 0, 0.25], function(y is number) returns map
            {
                return cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, -0.1, back);
            });
        buildPiece(context, id + "body", BLACK, [
                    // A bar coned down to the face bearing's stud
                    [turned([0, -0.5625, axisZ], Y_DIRECTION, [
                                    [0, 0],
                                    [0.3375, 0],
                                    [0.3375, 1.74],
                                    [0.16, 1.832],
                                    [0.16, 1.842],
                                    [0.125 + JOIN / 2, 1.842],
                                    [0.125 + JOIN / 2, 2.032],
                                    [0, 2.032]
                                ])],
                    // Its back, the face on its tube between two lips, and clear of the next tube
                    [
                        prism(Y_DIRECTION, -0.6, 1.2795, [rectangle([back, -0.4], [0.7, 0.4])]),
                        prism(Y_DIRECTION, -0.5025, 0.5025, [rectangle([-0.2, -0.4], [0, 0.4])]),
                        prism(Y_DIRECTION, 0.5625, 1.2795, [rectangle([-0.2, -0.4], [0.0325, 0.4])])
                    ],
                    // The side bearing's standoff
                    [cylinder(Z_DIRECTION, [0, boltY], 0.375, standoffZ, 0.0425)],
                    concatenateArrays([holes, [
                                    cylinder(Z_DIRECTION, [0, boltY], 0.26, -0.05, 0.0325),
                                    cylinder(Z_DIRECTION, [0, boltY], 0.145, -0.05, back + 0.1),
                                    cylinder(Y_DIRECTION, [axisZ, 0], 0.13, 1.032, 1.5)
                                ]])
                ]);
        // One bearing on the next tube's face, and one on its side
        const studEnd = 1.4695;
        buildBearing(context, id + "faceBearing", BEARING_1_4_X_1_2, [0, studEnd - 0.002, axisZ], Y_DIRECTION);
        buildScrew(context, id + "faceScrew", BUTTON_8_32_X_3_8, [0, studEnd, axisZ], Y_DIRECTION);
        buildBearing(context, id + "sideBearing", BEARING_1_4_X_1_2, [0, boltY, standoffZ + JOIN], Z_DIRECTION);
        buildShoulderBolt(context, id + "sideBolt", SHOULDER_BOLT_1_4, [0, boltY, -0.2174], -Z_DIRECTION);
        return mapArray([-0.25, 0, 0.25], y => mountingHole(Z_DIRECTION, [0, y], CLEARANCE_10, back, 0, undefined));
    };

/** REV-21-2636: clamps its tube's 1 in face, out along +Z, and rolls on the next tube's face and side, on +Y. */
export const buildRevClamping = function(context is Context, id is Id, block is map) returns array
    {
        const post = [0, 0.7638];
        const axle = [0.374, 0];
        const axleEnd = 1.2362;
        const postEnd = -0.31;
        const past = 0.7;
        const web = 0.1875;
        const holes = [
                cylinder(Z_DIRECTION, [0.25, 0], CLEARANCE_10, 0, 0.2),
                tappedHole(Z_DIRECTION, [-0.25, 0], 0, web)
            ];
        const roofSide = prism(Y_DIRECTION, -0.6, 1, [[[0.162, 0.4904], [past, -0.0476], [past, past], [0.162, past]]]);
        // The nuts' pockets, their corners along Y
        const pocketRadius = 0.2182;
        const pocketPoints = mapArray(range(0, 5), function(i is number) returns array
            {
                return [0.25 + pocketRadius * sin(i * 60 * degree), pocketRadius * cos(i * 60 * degree)];
            });
        const nutPocket = prism(Z_DIRECTION, web, past, [roundedLoop(pocketPoints, makeArray(6, 0.0512))]);
        const lip = prism(Z_DIRECTION, -0.0625, 0.05, [rectangle([0.17, 0.5], [0.49, 0.625])]);
        buildPiece(context, id + "body", BLACK, [
                    concatenateArrays([[
                                    prism(Z_DIRECTION, 0, 0.571, [[
                                                        [-0.49, -0.5],
                                                        [0.49, -0.5],
                                                        [0.49, 0.667],
                                                        [0.197, 0.961],
                                                        [-0.197, 0.961],
                                                        [-0.49, 0.667]
                                                    ]])
                                ], bothSides([lip], X_DIRECTION)]),
                    // Its roof, sloped at 45 degrees over each side and its far end, its underside past the lips, and
                    // round the post
                    concatenateArrays([bothSides([roofSide], X_DIRECTION), [
                                    prism(X_DIRECTION, -0.6, 0.6, [[[-0.5004, 0.162], [0.0376, past], [-past, past], [-past, 0.162]]]),
                                    prism(Z_DIRECTION, -0.1, 0.0197, [rectangle([-0.17, 0.5], [0.17, 1])]),
                                    prism(Z_DIRECTION, -0.1, 0.0197, [rectangle([-0.6, 0.625], [0.6, 1])]),
                                    cylinder(Z_DIRECTION, post, 0.56, -0.1, 0.0197)
                                ]]),
                    // The post, stepped for a 6 mm and a 4 mm bearing, and the axle
                    [
                        turned([post[0], post[1], 0], -Z_DIRECTION, [
                                    [0, -0.05],
                                    [0.1575, -0.05],
                                    [0.1575, 0],
                                    [3 / 25.4 + JOIN / 2, 0],
                                    [3 / 25.4 + JOIN / 2, 0.1526],
                                    [2 / 25.4 + JOIN / 2, 0.1526],
                                    [2 / 25.4 + JOIN / 2, -postEnd],
                                    [0, -postEnd]
                                ]),
                        turned([axle[1], 0.9, axle[0]], Y_DIRECTION, [
                                    [0, 0],
                                    [0.197, 0],
                                    [0.197, 0.1],
                                    [4 / 25.4 + JOIN / 2, 0.1],
                                    [4 / 25.4 + JOIN / 2, axleEnd - 0.9],
                                    [0, axleEnd - 0.9]
                                ])
                    ],
                    concatenateArrays([holes, bothSides([nutPocket], X_DIRECTION), [
                                    cylinder(Z_DIRECTION, post, 0.0984, postEnd, 0.2215),
                                    cylinder(Y_DIRECTION, axle, TAPPED_10_32, 0.643, axleEnd)
                                ]])
                ]);
        buildBearing(context, id + "sideBearing", BEARING_698, [axle[1], axleEnd, axle[0]], Y_DIRECTION);
        buildScrew(context, id + "sideScrew", BUTTON_10_32_X_3_8, [axle[1], axleEnd, axle[0]], Y_DIRECTION);
        buildBearing(context, id + "faceBearing", BEARING_126, [post[0], post[1], -4 / 25.4], -Z_DIRECTION);
        buildBearing(context, id + "outerFaceBearing", BEARING_604, [post[0], post[1], -8 / 25.4], -Z_DIRECTION);
        buildScrew(context, id + "faceScrew", BUTTON_M3_X_10, [post[0], post[1], postEnd], -Z_DIRECTION);
        return append(holes, mountingHole(Z_DIRECTION, [0.25, 0], CLEARANCE_10, web, 0, undefined));
    };

/** REV-21-2634: bolts to a 2x1 tube's 2 in face, out along +Z, filling the gap to the tube it rides on: a pin rolls on
 * that tube's face, and a bearing on each of its sides. */
export const buildRevMaxLiftFace = function(context is Context, id is Id, block is map) returns array
    {
        const thickness = 0.2;
        const past = 0.21;
        const axleY = 1.374;
        const axleEnd = 0.484;
        const pin = [0.1516, 0.6299];
        const pinScrewY = 1.313;
        // One end's, at +Y. Its head reaches down past the plate, over the tube's side
        const head = prism(Z_DIRECTION, -0.25, thickness, [[
                        [0.994, 1.004],
                        [0.994, 1.391],
                        [0.394, 1.534],
                        [0.066, 1.621],
                        [-0.256, axleY, -0.1558, 1.5771],
                        [-0.256, 1.004]
                    ]]);
        const headCuts = [
                // Its underside, rounded, then sloped at 30 degrees
                prism(X_DIRECTION, -0.4, 1.1, [[[1.1375, -0.25], [1.3737, -0.0138, 1.3045, -0.1808], [1.8, -0.0138], [1.8, -0.3], [1.1375, -0.3]]]),
                prism(X_DIRECTION, -0.4, 1.1, [[[1.2008, -0.25], [1.8, 0.0958], [1.8, -0.3], [1.1142, -0.3]]])
            ];
        const axle = turned([0, axleY, thickness - 0.05], Z_DIRECTION, [
                    [0, 0],
                    [0.2559, 0],
                    [0.2559, 0.1],
                    [4 / 25.4 + JOIN / 2, 0.1],
                    [4 / 25.4 + JOIN / 2, axleEnd - thickness + 0.05],
                    [0, axleEnd - thickness + 0.05]
                ]);
        const headHoles = [
                cylinder(Z_DIRECTION, [0, axleY], TAPPED_10_32, -0.196, axleEnd),
                // The pocket the pin's bearing seats in, and room for the head of the screw holding it in
                prism(Z_DIRECTION, -0.0993, past, [rectangle([0.373, 1.005], [0.887, 1.245])]),
                prism(Z_DIRECTION, -0.039, past, [rectangle([0.453, 1.2], [0.826, 1.472])]),
                cylinder(Z_DIRECTION, [pin[1], pinScrewY], 0.0984, -0.214, 0)
            ];
        const mountingY = [-0.5, 0, 0.5];
        var holes = [];
        for (var y in mountingY)
        {
            // Countersunk for #10 flat heads
            holes = concatenateArrays([holes, [
                            cylinder(Z_DIRECTION, [0, y], 0.201, 0, past),
                            turned([0, y, past], -Z_DIRECTION, [[0, 0], [0.2, 0], [0.1005, 0.1145], [0, 0.1145]])
                        ]]);
        }
        buildPiece(context, id + "body", BLACK, [
                    append(bothSides([head], Y_DIRECTION), prism(Z_DIRECTION, 0, thickness, [rectangle([-0.256, -1.1], [0.994, 1.1])])),
                    bothSides(headCuts, Y_DIRECTION),
                    bothSides([axle], Y_DIRECTION),
                    concatenateArrays([[
                                    // The pin's slot
                                    prism(Z_DIRECTION, -0.01, past, [rectangle([0.512, -1.1], [0.748, 1.1])])
                                ], bothSides(headHoles, Y_DIRECTION), holes])
                ]);

        const journal = 2 / 25.4 + JOIN / 2;
        buildPiece(context, id + "pin", STEEL_GRAY, [[turned([pin[1], -1.2254, pin[0]], Y_DIRECTION, [
                                    [0, 0],
                                    [journal, 0],
                                    [journal, 0.187],
                                    [0.0984, 0.187],
                                    [0.0984, 0.4099],
                                    [0.0886, 0.4099],
                                    [0.0886, 2.0409],
                                    [0.0984, 2.0409],
                                    [0.0984, 2.2638],
                                    [journal, 2.2638],
                                    [journal, 2.4508],
                                    [0, 2.4508]
                                ])]]);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            buildBearing(context, sideId + "pinBearing", BEARING_624, [pin[1], side * 1.241, pin[0]], side * Y_DIRECTION);
            buildScrew(context, sideId + "pinScrew", BUTTON_M3_X_12, [pin[1], side * pinScrewY, 0.4074], Z_DIRECTION);
            buildBearing(context, sideId + "bearing", BEARING_698, [0, side * axleY, axleEnd + 0.0022], Z_DIRECTION);
            buildScrew(context, sideId + "screw", BUTTON_10_32_X_1_2, [0, side * axleY, axleEnd + 0.0022], Z_DIRECTION);
        }
        if (block.mountingHardware)
        {
            // Through the tube it mounts to, nuts on the far face
            for (var i, y in mountingY)
            {
                buildScrew(context, id + ("mountingScrew" ~ i), FLAT_10_32_X_1_5, [0, y, thickness], Z_DIRECTION);
                buildNut(context, id + ("mountingNut" ~ i), THIN_NYLOCK_10_32, [0, y, -1], -Z_DIRECTION);
            }
        }
        // Its own screws are in them
        return block.mountingHardware ? [] : mapArray(mountingY, y => mountingHole(Z_DIRECTION, [0, y], 0.201, thickness, 0, undefined));
    };

/** REV-21-2618: mounts on a 2x1 tube's end, up out of it along +Z, and rolls on the tube beside it on +Y. */
export const buildRevMaxLiftEnd = function(context is Context, id is Id, block is map) returns array
    {
        const middle = 0.5;
        const axleX = 1.374;
        const pinY = 0.4348;
        // Across Y: 1 in square, each end tapering to a round about its bearing
        const outline = [
                [0, 0.968],
                [0.016, 1.028, 0.0039, 0.9991],
                [0.276, 1.498],
                [0.724, 1.498, 0.5, 1.63],
                [0.984, 1.028],
                [1, 0.968, 0.9961, 0.9991],
                [1, -0.968],
                [0.984, -1.028, 0.9961, -0.9991],
                [0.724, -1.498],
                [0.276, -1.498, 0.5, -1.63],
                [0.016, -1.028],
                [0, -0.968, 0.0039, -0.9991]
            ];
        // One end's, at +X
        const endCuts = [
                // Its underside, sloped up to its tip, and the pocket in it
                prism(Z_DIRECTION, -0.1, 1.1, [[[1.14, -0.5], [1.63, -0.062], [1.7, -0.062], [1.7, -0.6], [1.14, -0.6]]]),
                prism(X_DIRECTION, 0.752, 1.506, [rectangle([-0.6, 0.22], [-0.105, 0.78])]),
                // The face bearing's slot, a hole across it, and the slot the pin drops into
                prism(X_DIRECTION, 0.79, 1.0039, [rectangle([0.125, 0.146], [0.6, 0.854])]),
                cylinder(Z_DIRECTION, [0.9016, 0.1722], 0.315, 0.246, 1.01),
                prism(X_DIRECTION, 0.6, 1.25, [rectangle([0.337, 0.402], [0.6, 0.598])]),
                // The side bearing's spacer's bore, tapped below
                cylinder(Y_DIRECTION, [middle, axleX], 0.317, 0.264, 0.5),
                cylinder(Y_DIRECTION, [middle, axleX], TAPPED_10_32, -0.2, 0.3)
            ];
        // A channel open toward the next tube, and #10 holes in its walls and its back, with a driver's opposite
        var holes = [prism(X_DIRECTION, -0.688, 0.688, [rectangle([-0.375, 0.125], [0.6, 0.875])])];
        for (var x in [-0.5, 0, 0.5])
        {
            holes = concatenateArrays([holes, [
                            cylinder(Z_DIRECTION, [x, 0], CLEARANCE_10, -0.01, 0.2),
                            cylinder(Z_DIRECTION, [x, 0], 0.375, 0.8, 1.01),
                            cylinder(Y_DIRECTION, [middle, x], CLEARANCE_10, -0.51, -0.3)
                        ]]);
        }
        const pinRadius = 2.5 / 25.4 + JOIN / 2;
        const pinEnd = 0.065;
        buildPiece(context, id + "pin", STEEL_GRAY, [[turned([-1.17, pinY, middle], X_DIRECTION, [
                                    [0, 0],
                                    [pinEnd, 0],
                                    [pinEnd, 0.0617],
                                    [pinRadius, 0.0617],
                                    [pinRadius, 2.2783],
                                    [pinEnd, 2.2783],
                                    [pinEnd, 2.34],
                                    [0, 2.34]
                                ])]]);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const x = side * axleX;
            // REV-21-2622: a spigot in the block, a collar across the gap, and the bearing's journal
            const journal = 4 / 25.4 + JOIN / 2;
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [[turned([x, 0.2657, middle], Y_DIRECTION, [
                                        [0.0984, 0],
                                        [0.159, 0],
                                        [0.159, 0.2333],
                                        [0.2559, 0.2333],
                                        [0.2559, 0.4843],
                                        [journal, 0.4843],
                                        [journal, 0.7186],
                                        [0.0984, 0.7186]
                                    ])]]);
            buildBearing(context, sideId + "bearing", BEARING_698, [x, 0.9862, middle], Y_DIRECTION);
            buildScrew(context, sideId + "screw", BUTTON_10_32_X_1, [x, 0.9843, middle], Y_DIRECTION);
            buildBearing(context, sideId + "pinBearing", BEARING_625, [side * 0.9951, pinY, middle], side * X_DIRECTION);
        }
        // Last, as its slots only just hold the pin
        buildPiece(context, id + "body", BLACK, [
                    [prism(Y_DIRECTION, -0.5, 0.5, [outline])],
                    concatenateArrays([bothSides(endCuts, X_DIRECTION), holes])
                ]);
        return concatenateArrays([
                    mapArray([-0.5, 0, 0.5], x => mountingHole(Z_DIRECTION, [x, 0], CLEARANCE_10, 0.125, 0, undefined)),
                    mapArray([-0.5, 0, 0.5], x => mountingHole(Y_DIRECTION, [middle, x], CLEARANCE_10, -0.375, -0.5, "backHoles"))
                ]);
    };
