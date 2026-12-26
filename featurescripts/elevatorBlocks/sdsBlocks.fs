FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockBearings.fs", version : "");
import(path : "elevatorBlocks/blockFasteners.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * Swerve Drive Specialties' elevator block. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns its open tapped holes and its mounting holes, to be marked. Numbers are in inches (see blockShapes.fs).
 */

/** SDS's billet block, in the corner of an outer tube: it rides on a tube's 2 in face, below it, on two bearings on a
 * pin, between cam followers on the tube's sides.
 */
export const buildSdsBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const front = 0.25;
        const back = 1.25;
        const floor = 1;
        // The pin and the cam followers are off center, over the tube's
        const axisX = 0.0938;
        const pinZ = 0.375;
        const camY = 1.315;

        // The pocket's fillet from its floor to its end wall, and the spacer the pin's bearing runs against
        const endAdds = [
                prism(X_DIRECTION, -0.35, 0.5, [[[1.06, 0.8], [1.06, 1.02], [0.835, 1.02], [0.835, floor], [1.035, 0.8, 0.9764, 0.9414]]]),
                prism(Y_DIRECTION, 0.995 - JOIN, 1.06, [[[front, -0.173], [0.6, -0.173], [0.6, 0.36], [front, 0.36]]])
            ];
        const endHoles = [
                prism(Y_DIRECTION, 0.835, 1.7, [[[0.2, 0.3337], [1.015, 0.5], [1.015, 0.7], [0.2, 0.7]]]),
                // The pin drops into a slot, and the cam follower's stud into its hole, tapped at its end
                prism(Y_DIRECTION, 0.99, 1.19, [slot([0.2, axisX], [pinZ, axisX], 0.25)]),
                cylinder(Z_DIRECTION, [axisX, 1.19], 0.25, front, 0.5),
                cylinder(Z_DIRECTION, [axisX, camY], 0.25, front, 0.5875),
                cylinder(Z_DIRECTION, [axisX, camY], 0.213, 0.5875, 0.8125),
                // The ear's pocket, from the back
                prism(Z_DIRECTION, 0.8125, 1.3, [roundedLoop([[-0.4004, 1.075], [0.3876, 1.075], [0.1417, 1.5715]], [0.1, 0.1, 0.156])])
            ];
        // Three counterbored #10 holes through the floor, and three through the -X wall
        var holes = [];
        for (var y in [-0.5, 0, 0.5])
        {
            holes = concatenateArrays([holes, [
                            cylinder(Z_DIRECTION, [0, y], 0.191, 0.9, 1.3),
                            cylinder(Z_DIRECTION, [0, y], 0.3225, 0.9, 1.125),
                            cylinder(X_DIRECTION, [y, 0.75], 0.191, -0.6, -0.3),
                            cylinder(X_DIRECTION, [y, 0.75], 0.3225, -0.375, -0.3)
                        ]]);
        }
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    // Each end rounds off the back, at R 0.425, into a slope
                    [prism(X_DIRECTION, -0.6, 0.6, [[
                                        [1, back],
                                        [1.393, 0.987, 1.2365, 1.1782],
                                        [1.6955, front],
                                        [-1.6955, front],
                                        [-1.393, 0.987],
                                        [-1, back, -1.2365, 1.1782]
                                    ]])],
                    [
                        prism(Z_DIRECTION, 0, 1.5, outside(hull([
                                            [0.25, -1, 0.25],
                                            [0.25, 1, 0.25],
                                            [axisX, camY, 0.25],
                                            [-0.25, 1, 0.25],
                                            [-0.25, -1, 0.25],
                                            [axisX, -camY, 0.25]
                                        ]), 2)),
                        prism(Z_DIRECTION, 0.2, floor, [roundedLoop(rectangle([-0.3125, -1.035], [0.6, 1.035]), [0.1, 0, 0, 0.1])])
                    ],
                    bothSides(endAdds, Y_DIRECTION),
                    concatenateArrays([bothSides(endHoles, Y_DIRECTION), holes])
                ]);

        // The pin, with a collar inside each bearing
        const shaft = 0.125 + JOIN;
        const half = [[shaft, 0.561], [0.1525, 0.589], [0.1525, 0.711], [shaft, 0.711], [shaft, 1.17], [0.1095, 1.185], [0, 1.185]];
        const otherHalf = mapArray(reverse(half), function(point is array) returns array
            {
                return [point[0], -point[1]];
            });
        buildPiece(context, id + "pin", STEEL_GRAY, [[turned([axisX, 0, pinZ], Y_DIRECTION, concatenateArrays([otherHalf, half]))]]);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            buildBearing(context, sideId + "bearing", BEARING_1_4_X_3_4, [axisX, side * 0.995, pinZ], side * Y_DIRECTION);
            const cam = [axisX, side * camY, front];
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [[tube([cam[0], cam[1], front + JOIN], -Z_DIRECTION, 0.25, 0.498, block.spacerLength + JOIN)]]);
            buildCamFollower(context, sideId + "cam", {
                        "studDiameter" : 0.25,
                        "stud" : 0.75 - block.spacerLength,
                        "shoulder" : block.spacerLength,
                        "flangeDiameter" : 0.492,
                        "flange" : 0.031,
                        "height" : 0.464
                    }, [axisX, side * camY, front - block.spacerLength], -Z_DIRECTION);
        }
        return concatenateArrays([
                    mapArray([-0.5, 0, 0.5], y => mountingHole(Z_DIRECTION, [0, y], 0.191, 1.125, back, undefined)),
                    mapArray([-0.5, 0, 0.5], y => mountingHole(X_DIRECTION, [y, 0.75], 0.191, -0.375, -0.5, "sideHoles"))
                ]);
    };
