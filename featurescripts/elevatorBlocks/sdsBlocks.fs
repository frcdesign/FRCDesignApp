FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * Swerve Drive Specialties' elevator block. Its builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces
 * under `id`, and returns what it cut, for its tapped holes to be marked. Numbers are in inches (see blockShapes.fs).
 */

/**
 * SDS's billet block, in the corner of an outer tube: it rides on a tube's 2 in face, below it, on two bearings on a
 * pin, between cam followers on the tube's sides.
 */
export const buildSdsBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const front = 0.25;
        const back = 1.25;
        const pocketTop = 1;
        // The pin and the cam followers are off the block's middle
        const axisX = 0.0938;
        const camY = 1.315;
        const holesY = [-0.5, 0, 0.5];
        var cuts = [
            // The bearings' pocket, open to the tube and +X
            prism(Z_DIRECTION, front, pocketTop, [rectangle([-0.3125, -1.035], [0.6, 1.035])]),
            // #10 holes to the outer tube's plugs, through its back and its -X wall
            prism(Z_DIRECTION, pocketTop - 0.1, back, mapArray(holesY, y => circle([0, y], CLEARANCE_10))),
            prism(X_DIRECTION, -0.5, -0.2, mapArray(holesY, y => circle([y, 0.75], CLEARANCE_10)))
        ];
        for (var side in [-1, 1])
        {
            // The ears slope back from the cam followers
            cuts = append(cuts, prism(X_DIRECTION, -0.6, 0.6, [[
                                    [side * 1.05, 1.3],
                                    [side * 1.05, back],
                                    [side * 1.393, 0.987],
                                    [side * 1.7, 0.239],
                                    [side * 1.8, 1.3]
                                ]]));
        }
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    prism(Z_DIRECTION, front, back, [hull([
                                        [0.25, -1, 0.25],
                                        [0.25, 1, 0.25],
                                        [axisX, camY, 0.25],
                                        [-0.25, 1, 0.25],
                                        [-0.25, -1, 0.25],
                                        [axisX, -camY, 0.25]
                                    ])])
                ], cuts);
        buildPiece(context, id + "pin", LIGHT_GRAY, [cylinder(Y_DIRECTION, [0.375, axisX], 0.24, -1.1, 1.1)], []);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const camTop = front - block.spacerLength;
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [
                        cylinder(Y_DIRECTION, [0.375, axisX], 0.75, side * 0.8545 - 0.1405, side * 0.8545 + 0.1405)
                    ], []);
            // Its 1/2 in spacer is drawn smaller than the ear it's on, which is as wide
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [cylinder(Z_DIRECTION, [axisX, side * camY], 0.48, camTop - 0.1, front + 0.1)], []);
            buildPiece(context, sideId + "cam", BLACK, [cylinder(Z_DIRECTION, [axisX, side * camY], 0.625, camTop - 0.464, camTop)], []);
        }
        return cuts;
    };
