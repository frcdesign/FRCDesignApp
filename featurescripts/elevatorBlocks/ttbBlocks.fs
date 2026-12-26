FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockBearings.fs", version : "");
import(path : "elevatorBlocks/blockFasteners.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * The Thrifty Bot's elevator block. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns its open tapped holes and its mounting holes, to be marked. Numbers are in inches (see blockShapes.fs).
 */

/** TTB's sliding block: a plate in an outer tube's open face, riding on a tube's 2 in face and sides, below it. */
export const buildTtbBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const front = 0.255;
        const back = 0.505;
        const axleY = 1.375;
        const dowelZ = 0.25;
        // One end's, at +Y: the shoulder bolt's or screw's hole, two #10 slots, and the face bearing's pocket, relieved at its corners
        const endCuts = [
                cylinder(Z_DIRECTION, [0, axleY], block.nuts ? 0.201 : TAPPED_10_32, front, back),
                prism(Z_DIRECTION, front, back, [slot([-0.325, 0.4], [-0.325, 0.502], CLEARANCE_10)]),
                prism(Z_DIRECTION, front, back, [slot([0.325, 0.273], [0.325, 0.4], CLEARANCE_10)]),
                prism(Z_DIRECTION, front, back, [rectangle([-0.26, 0.685], [0.26, 0.885])]),
                cylinder(Z_DIRECTION, [0.2275, 0.7175], 0.065, front, back),
                cylinder(Z_DIRECTION, [0.2275, 0.8525], 0.065, front, back),
                cylinder(Z_DIRECTION, [-0.2275, 0.7175], 0.065, front, back),
                cylinder(Z_DIRECTION, [-0.2275, 0.8525], 0.065, front, back)
            ];
        const middleCuts = [
                // The dowel's groove, and the holes for the zip tie round it, with a channel for it across the back
                cylinder(Y_DIRECTION, [dowelZ, 0], 0.25, -0.7, 0.7),
                cylinder(Z_DIRECTION, [-0.313, 0], 0.24, front, 0.45),
                cylinder(Z_DIRECTION, [-0.313, 0], 0.115, front, back),
                cylinder(Z_DIRECTION, [0.313, 0], 0.115, front, back),
                prism(Z_DIRECTION, 0.425, back, [rectangle([-0.313, -0.0575], [0.313, 0.0575])])
            ];
        buildPiece(context, id + "plate", BLACK, [
                    [
                        prism(Z_DIRECTION, front, back, [roundedLoop([
                                        [0.5, -1],
                                        [0.5, 1],
                                        [0.25, 1.6],
                                        [-0.25, 1.6],
                                        [-0.5, 1],
                                        [-0.5, -1],
                                        [-0.25, -1.6],
                                        [0.25, -1.6]
                                    ], [0.125, 0.125, 0.25, 0.25, 0.125, 0.125, 0.25, 0.25])]),
                        // The ribs locating it on the outer tube
                        prism(Z_DIRECTION, back - 0.05, 0.63, [rectangle([-0.463, 1.003], [0.463, 1.09])]),
                        prism(Z_DIRECTION, back - 0.05, 0.63, [rectangle([-0.463, -1.09], [0.463, -1.003])])
                    ],
                    concatenateArrays([bothSides(endCuts, Y_DIRECTION), middleCuts])
                ]);
        buildPiece(context, id + "dowel", STEEL_GRAY, [[turned([0, -0.875, dowelZ], Y_DIRECTION, [
                                    [0, 0],
                                    [0.11, 0],
                                    [0.125 + JOIN, 0.015],
                                    [0.125 + JOIN, 1.735],
                                    [0.11, 1.75],
                                    [0, 1.75]
                                ])]]);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const spacerZ = 0.036;
            const axle = side * axleY;
            buildBearing(context, sideId + "faceBearing", BEARING_1_4_X_1_2, [0, side * 0.879, dowelZ], side * Y_DIRECTION);
            buildBearing(context, sideId + "sideBearing", BEARING_1_4_X_3_4, [0, axle, spacerZ], Z_DIRECTION);
            buildPiece(context, sideId + "spacer", BLACK, [[tube([0, axle, spacerZ - JOIN], Z_DIRECTION, 0.262, 0.422, front - spacerZ + 2 * JOIN)]]);
            const underHead = [0, axle, spacerZ - 0.281];
            if (block.nuts)
            {
                buildScrew(context, sideId + "screw", BUTTON_1_4_20_X_1, underHead, -Z_DIRECTION);
                buildNut(context, sideId + "nut", THIN_NYLOCK_1_4_20, [0, axle, back], Z_DIRECTION);
            }
            else
            {
                buildShoulderBolt(context, sideId + "bolt", SHOULDER_BOLT_1_2, underHead, -Z_DIRECTION);
            }
        }
        // Where a tube's 1/2 in grid leaves room: one row on it, and the other drilled clear of it
        return bothSides([
                    mountingHole(Z_DIRECTION, [-0.325, 0.502], CLEARANCE_10, front, back, undefined),
                    mountingHole(Z_DIRECTION, [0.325, 0.273], CLEARANCE_10, front, back, undefined)
                ], Y_DIRECTION);
    };
