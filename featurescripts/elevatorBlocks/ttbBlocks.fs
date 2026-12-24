FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * The Thrifty Bot's elevator block. Its builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under
 * `id`, and returns what it cut, for its tapped holes to be marked. Numbers are in inches (see blockShapes.fs).
 */

/** TTB's sliding block: a plate between two tubes, the one it rides on below it, the stage it carries above. */
export const buildTtbBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const front = 0.255;
        const back = 0.505;
        const axleY = 1.375;
        const outline = roundedLoop([
                    [0.5, -1],
                    [0.5, 1],
                    [0.25, 1.6],
                    [-0.25, 1.6],
                    [-0.5, 1],
                    [-0.5, -1],
                    [-0.25, -1.6],
                    [0.25, -1.6]
                ], [0.125, 0.125, 0.25, 0.25, 0.125, 0.125, 0.25, 0.25]);
        buildPiece(context, id + "body", BLACK, [
                    prism(Z_DIRECTION, front, back, [
                                outline,
                                // The stage's screws' slots
                                slot([-0.325, 0.4], [-0.325, 0.502], CLEARANCE_10),
                                slot([-0.325, -0.4], [-0.325, -0.502], CLEARANCE_10),
                                slot([0.325, 0.273], [0.325, 0.4], CLEARANCE_10),
                                slot([0.325, -0.273], [0.325, -0.4], CLEARANCE_10),
                                // The face bearings' pockets
                                rectangle([-0.26, 0.685], [0.26, 0.885]),
                                rectangle([-0.26, -0.885], [0.26, -0.685])
                            ]),
                    // The ribs along the stage's sides
                    prism(Z_DIRECTION, 0.4, 0.63, [rectangle([-0.463, 1.003], [0.463, 1.09])]),
                    prism(Z_DIRECTION, 0.4, 0.63, [rectangle([-0.463, -1.09], [0.463, -1.003])])
                ], []);
        // The dowel, half sunk in the plate, and its bearings
        buildPiece(context, id + "dowel", STEEL_GRAY, [
                    cylinder(Y_DIRECTION, [0.25, 0], 0.25, -0.87, 0.87),
                    cylinder(Y_DIRECTION, [0.25, 0], 0.5, -0.879, -0.691),
                    cylinder(Y_DIRECTION, [0.25, 0], 0.5, 0.691, 0.879)
                ], []);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const axle = [0, side * axleY];
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [cylinder(Z_DIRECTION, axle, 0.422, -0.1, 0.35)], []);
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [cylinder(Z_DIRECTION, axle, 0.75, -0.245, 0.036)], []);
            buildPiece(context, sideId + "screw", BLACK, [cylinder(Z_DIRECTION, axle, block.headDiameter, -0.245 - block.headHeight, -0.15)], []);
            if (block.nuts)
            {
                // As far as its bolt's end
                buildPiece(context, sideId + "nut", ZINC_COATED_STEEL, [cylinder(Z_DIRECTION, axle, 0.4375, 0.42, back + 0.25)], []);
            }
        }
        return [];
    };
