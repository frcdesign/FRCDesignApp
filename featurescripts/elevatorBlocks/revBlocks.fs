FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * REV's elevator blocks. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns what it cut, for its tapped holes to be marked. Numbers are in inches (see blockShapes.fs).
 */

/** REV-20-2051: a round bar flatted onto its tube's 1 in face, out along +Z, reaching over the next tube on +Y. */
export const buildRevBearingBlock = function(context is Context, id is Id, block is map) returns array
    {
        const axisZ = 0.25;
        const barRadius = 0.3375;
        const boltY = 1;
        const back = 0.375;
        // The bar's section in (z, x), its lips either side of the tube down to `front`
        const front = -0.06;
        const frontX = sqrt(barRadius ^ 2 - (front - axisZ) ^ 2);
        const backX = sqrt(barRadius ^ 2 - (back - axisZ) ^ 2);
        const cuts = concatenateArrays([
                    [
                        prism(Y_DIRECTION, -0.5025, 0.5025, [rectangle([-0.2, -0.4], [0, 0.4])]),
                        prism(Y_DIRECTION, 0.5625, 1.2, [rectangle([-0.2, -0.4], [0.0325, 0.4])])
                    ],
                    mapArray([-0.25, 0, 0.25], function(y is number) returns map
                        {
                            return cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, 0, back);
                        })
                ]);
        buildPiece(context, id + "body", BLACK, [
                    prism(Y_DIRECTION, -0.5625, 1.1775, [[
                                        [front, -frontX],
                                        [back, -backX, axisZ, -barRadius],
                                        [back, backX],
                                        [front, frontX, axisZ, barRadius]
                                    ]])
                ], cuts);
        // A 1/2 in bearing on the next tube's face, on the bar's stud, and one on its side
        buildPiece(context, id + "studs", BLACK, [cylinder(Y_DIRECTION, [axisZ, 0], 0.249, 1.1, 1.35)], []);
        buildPiece(context, id + "faceBearing", STEEL_GRAY, [cylinder(Y_DIRECTION, [axisZ, 0], 0.5, 1.2795, 1.4675)], []);
        buildPiece(context, id + "faceScrew", BLACK, [cylinder(Y_DIRECTION, [axisZ, 0], 0.312, 1.4, 1.5565)], []);
        buildPiece(context, id + "standoff", BLACK, [cylinder(Z_DIRECTION, [0, boltY], 0.375, -0.1, 0.1)], []);
        buildPiece(context, id + "sideBearing", STEEL_GRAY, [cylinder(Z_DIRECTION, [0, boltY], 0.5, -0.213, -0.025)], []);
        buildPiece(context, id + "sideBolt", BLACK, [cylinder(Z_DIRECTION, [0, boltY], 0.37, -0.4054, -0.15)], []);
        return cuts;
    };

/** REV-21-2636: clamps its tube's 1 in face, out along +Z, and rolls on the next tube's face and side, on +Y. */
export const buildRevClamping = function(context is Context, id is Id, block is map) returns array
    {
        const thickness = 0.571;
        const postY = 0.7638;
        const axle = [0.374, 0];
        const cuts = [
                // Its roof, sloped at 45 degrees over each side and the far end
                prism(Y_DIRECTION, -0.6, 1, [[[0.1, 0.5524], [0.6, 0.0524], [0.6, 0.6]]]),
                prism(Y_DIRECTION, -0.6, 1, [[[0.1, -0.5524], [0.6, -0.6], [0.6, -0.0524]]]),
                prism(X_DIRECTION, -0.6, 0.6, [[[-0.5624, 0.1], [-0.0624, 0.6], [-0.6, 0.6]]]),
                // Clear of the face bearings
                cylinder(Z_DIRECTION, [0, postY], 0.56, -0.0625, 0.0197),
                // The bolts' holes, each under a pocket for its nut
                cylinder(Z_DIRECTION, [0.25, 0], CLEARANCE_10, 0, 0.2),
                tappedHole(Z_DIRECTION, [-0.25, 0], 0, 0.1875),
                cylinder(Z_DIRECTION, [0.25, 0], 0.4364, 0.1875, 0.6),
                cylinder(Z_DIRECTION, [-0.25, 0], 0.4364, 0.1875, 0.6)
            ];
        buildPiece(context, id + "body", BLACK, [
                    prism(Z_DIRECTION, 0, thickness, [[
                                        [-0.49, -0.5],
                                        [0.49, -0.5],
                                        [0.49, 0.667],
                                        [0.197, 0.961],
                                        [-0.197, 0.961],
                                        [-0.49, 0.667]
                                    ]]),
                    // The lips over the tube's side
                    prism(Z_DIRECTION, -0.0625, 0.1, [rectangle([-0.48, 0.5], [-0.17, 0.625])]),
                    prism(Z_DIRECTION, -0.0625, 0.1, [rectangle([0.17, 0.5], [0.48, 0.625])]),
                    cylinder(Y_DIRECTION, axle, 0.394, 0.8, 1.1)
                ], cuts);
        buildPiece(context, id + "sideBearing", STEEL_GRAY, [cylinder(Y_DIRECTION, axle, 0.748, 1, 1.2362)], []);
        buildPiece(context, id + "sideScrew", BLACK, [cylinder(Y_DIRECTION, axle, 0.375, 1.15, 1.3382)], []);
        // A 126ZZ and a 604ZZ, both 12 mm across
        buildPiece(context, id + "faceBearings", STEEL_GRAY, [
                    cylinder(Z_DIRECTION, [0, postY], 0.2348, -0.1, 0.1),
                    cylinder(Z_DIRECTION, [0, postY], 0.4724, -0.315, 0)
                ], []);
        buildPiece(context, id + "faceScrew", MEDIUM_GRAY, [cylinder(Z_DIRECTION, [0, postY], 0.22, -0.375, -0.2)], []);
        return cuts;
    };

/**
 * REV-21-2634: bolts to a 2x1 tube's 2 in face, out along +Z, filling the gap to the tube it rides on: a pin rolls on
 * that tube's face, and a bearing on each of its sides.
 */
export const buildRevMaxLiftFace = function(context is Context, id is Id, block is map) returns array
    {
        const thickness = 0.2;
        const axleY = 1.374;
        const pin = [0.1516, 0.6299];
        const screwX = pin[1];
        var cuts = [
            // The heads reach down past the plate, over the tube's sides
            prism(Z_DIRECTION, -0.25, 0, [rectangle([-0.3, -1.004], [1.1, 1.004])]),
            // The pin's slot
            prism(Z_DIRECTION, 0, thickness, [rectangle([0.512, -1.05], [0.748, 1.05])])
        ];
        for (var side in [-1, 1])
        {
            cuts = concatenateArrays([cuts, [
                            // Each head's underside, sloped 30 degrees at its end, and its pocket for the pin's bearing
                            prism(X_DIRECTION, -0.4, 1.1, [[
                                                [side * 1.16, -0.2736],
                                                [side * 1.8, 0.0958],
                                                [side * 1.8, -0.2736]
                                            ]]),
                            prism(Z_DIRECTION, -0.104, thickness, [rectangle([0.374, side * 1.11 - 0.13], [0.886, side * 1.11 + 0.13])]),
                            prism(Z_DIRECTION, -0.039, thickness, [rectangle([0.453, side * 1.34 - 0.14], [0.826, side * 1.34 + 0.14])])
                        ]]);
        }
        const mountingHoles = [[0, -0.5], [0, 0], [0, 0.5]];
        if (!block.mountingHardware)
        {
            cuts = concatenateArrays([cuts, mapArray(mountingHoles, function(center is array) returns map
                            {
                                return cylinder(Z_DIRECTION, center, 0.201, 0, thickness);
                            })]);
        }
        buildPiece(context, id + "body", BLACK, [
                    prism(Z_DIRECTION, -0.25, thickness, [[
                                        [-0.256, -axleY],
                                        [0.066, -1.621, -0.1558, -1.5771],
                                        [0.394, -1.534],
                                        [0.994, -1.391],
                                        [0.994, 1.391],
                                        [0.394, 1.534],
                                        [0.066, 1.621],
                                        [-0.256, axleY, -0.1558, 1.5771]
                                    ]])
                ], cuts);
        buildPiece(context, id + "pin", STEEL_GRAY, [
                    cylinder(Y_DIRECTION, pin, 0.197, -1.1, 1.1),
                    cylinder(Y_DIRECTION, pin, 0.157, -1.313, 1.313),
                    cylinder(Y_DIRECTION, pin, 0.5118, -1.235, -1.0433),
                    cylinder(Y_DIRECTION, pin, 0.5118, 1.0433, 1.235)
                ], []);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const axle = [0, side * axleY];
            buildPiece(context, sideId + "boss", BLACK, [cylinder(Z_DIRECTION, axle, 0.5, 0.1, 0.35)], []);
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [cylinder(Z_DIRECTION, axle, 0.748, 0.25, 0.4862)], []);
            buildPiece(context, sideId + "screw", BLACK, [cylinder(Z_DIRECTION, axle, 0.375, 0.4, 0.5882)], []);
            // The screw past the pin's end, holding its bearing in, stands above the plate
            buildPiece(context, sideId + "pinScrew", BLACK, [cylinder(Z_DIRECTION, [screwX, side * 1.313], 0.224, -0.1, 0.4724)], []);
        }
        if (block.mountingHardware)
        {
            // Through the tube it mounts to, nuts on the far face
            for (var i, center in mountingHoles)
            {
                buildPiece(context, id + ("mountingScrew" ~ i), BLACK, [cylinder(Z_DIRECTION, center, 0.19, -1.3, 0.1)], []);
                buildPiece(context, id + ("mountingNut" ~ i), ZINC_COATED_STEEL, [cylinder(Z_DIRECTION, center, 0.375, -1.171875, -1)], []);
            }
        }
        return cuts;
    };

/** REV-21-2618: mounts on a 2x1 tube's end, up out of it along +Z, and rolls on the tube beside it on +Y. */
export const buildRevMaxLiftEnd = function(context is Context, id is Id, block is map) returns array
    {
        const middle = 0.5;
        const axleX = 1.374;
        const pinY = 0.4348;
        // A channel open toward the next tube, and #10 holes in its two flanges and its back
        var cuts = [prism(X_DIRECTION, -0.688, 0.688, [rectangle([-0.375, 0.125], [0.5, 0.875])])];
        for (var x in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            cylinder(Z_DIRECTION, [x, 0], CLEARANCE_10, 0, 0.2),
                            cylinder(Z_DIRECTION, [x, 0], 0.375, 0.8, 1),
                            cylinder(Y_DIRECTION, [middle, x], CLEARANCE_10, -0.5, -0.3)
                        ]]);
        }
        for (var side in [-1, 1])
        {
            cuts = concatenateArrays([cuts, [
                            // Each end's underside, tapered to its tip, the pocket in it, and the face bearing's slot
                            prism(Z_DIRECTION, 0, 1, [[[side * 1.14, -0.5], [side * 1.7, 0], [side * 1.7, -0.5]]]),
                            prism(X_DIRECTION, side * 1.129 - 0.377, side * 1.129 + 0.377, [rectangle([-0.5, 0.22], [-0.105, 0.78])]),
                            prism(X_DIRECTION, side * 0.9016 - 0.1024, side * 0.9016 + 0.1024, [rectangle([0.125, 0.146], [0.5, 0.854])])
                        ]]);
        }
        buildPiece(context, id + "body", BLACK, [
                    prism(Y_DIRECTION, -0.5, 0.5, [hull([
                                        [0.128, -0.968, 0.128],
                                        [0.5, -axleX, 0.256],
                                        [0.872, -0.968, 0.128],
                                        [0.872, 0.968, 0.128],
                                        [0.5, axleX, 0.256],
                                        [0.128, 0.968, 0.128]
                                    ])])
                ], cuts);
        buildPiece(context, id + "pin", STEEL_GRAY, [
                    cylinder(X_DIRECTION, [pinY, middle], 0.197, -1.05, 1.05),
                    cylinder(X_DIRECTION, [pinY, middle], 0.63, -0.9961, -0.7992),
                    cylinder(X_DIRECTION, [pinY, middle], 0.63, 0.7992, 0.9961)
                ], []);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const axle = [middle, side * axleX];
            // The side bearing, on a collar as thick as the gap between the tubes
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [
                        cylinder(Y_DIRECTION, axle, 0.5, 0.4, 0.8),
                        cylinder(Y_DIRECTION, axle, 0.748, 0.75, 0.9862)
                    ], []);
            buildPiece(context, sideId + "screw", BLACK, [cylinder(Y_DIRECTION, axle, 0.375, 0.9, 1.0882)], []);
        }
        return cuts;
    };
