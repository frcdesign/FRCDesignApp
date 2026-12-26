FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * WCP's elevator blocks. Each builder takes its entry in ELEVATOR_BLOCKS, builds the block's pieces under `id`, and
 * returns what it cut, for its tapped holes to be marked. Numbers are in inches (see blockShapes.fs).
 */

// The belt in tube block (WCP-2113), plugging into a 2x1 tube's end: up out of the tube along +Z, the belt's open face -Y

// The pulley's axis, along X, in (y, z)
const PULLEY_AXIS = [-0.184, 0.5512];
const HARDSTOP_THICKNESS = 0.25;

export const buildWcpBeltInTube = function(context is Context, id is Id, block is map) returns array
    {
        const cuts = concatenateArrays([
                    [
                        // The pulley's cavity, open through -Y, and through +Y above the lip
                        prism(Y_DIRECTION, -0.5, 0.375, [rectangle([0, -0.7088], [1.25, 0.7088])]),
                        prism(Y_DIRECTION, 0.3, 0.5, [rectangle([0.25, -0.65], [1.2, 0.65])]),
                        // The sides' windows, and the plug's front and back
                        prism(X_DIRECTION, -1, 1, [roundedRectangle([-0.375, 0.832], [0.219, 1.2], 0.1)]),
                        prism(Y_DIRECTION, -0.4325, 0.4325, [roundedRectangle([-1, -0.6825], [-0.1562, 0.6825], 0.1)])
                    ],
                    mapArray([[0, 0], [0.5, 0], [-0.5, 0], [0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]], function(center is array) returns map
                        {
                            return tappedHole(Z_DIRECTION, center, 1.5, 1.25);
                        }),
                    plugTappedHoles(X_DIRECTION, [[0, -0.25], [0, -0.5], [0, -0.75], [0, -1]], 0.7088, 0.9325)
                ]);
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    prism(Z_DIRECTION, 0, 1.5, [roundedRectangle([-1, -0.5], [1, 0.5], 0.031)]),
                    prism(Z_DIRECTION, -1.25, 0.1, [
                                roundedRectangle([-0.9325, -0.4325], [0.9325, 0.4325], 0.098),
                                roundedRectangle([-0.7088, -0.375], [0.7088, 0.375], 0.125)
                            ])
                ], cuts);

        if (block.pulleyDiameter == undefined)
        {
            buildPiece(context, id + "axle", LIGHT_GRAY, [cylinder(X_DIRECTION, PULLEY_AXIS, 0.3115, -0.8, 0.8)], []);
        }
        else
        {
            // The pulley, as wide as its belt and flanges, between spacers reaching the block's sides
            buildPiece(context, id + "pulley", BLACK, [
                        cylinder(X_DIRECTION, PULLEY_AXIS, 0.5625, -0.8, 0.8),
                        cylinder(X_DIRECTION, PULLEY_AXIS, block.pulleyDiameter, -0.4, 0.4),
                        cylinder(X_DIRECTION, PULLEY_AXIS, block.flangeDiameter, -0.4375, -0.375),
                        cylinder(X_DIRECTION, PULLEY_AXIS, block.flangeDiameter, 0.375, 0.4375)
                    ], []);
        }
        if (block.hardstops)
        {
            for (var side in [-1, 1])
            {
                buildPiece(context, id + ("hardstop" ~ side), BLACK, [prism(X_DIRECTION, side == 1 ? 1 : -1 - HARDSTOP_THICKNESS, side == 1 ? 1 + HARDSTOP_THICKNESS : -1, [
                                        hardstopOutline(),
                                        circle([0, -1], CLEARANCE_10),
                                        circle([0, -0.75], CLEARANCE_10),
                                        circle([0, -0.5], CLEARANCE_10),
                                        circle([0, -0.25], CLEARANCE_10)
                                    ])], []);
            }
        }
        if (block.fasteners)
        {
            // The bolt's head and nut, clamping the hardstops or else the block's sides
            const clamp = block.hardstops ? 1 + HARDSTOP_THICKNESS : 1;
            buildPiece(context, id + "bolt", BLACK, [cylinder(X_DIRECTION, PULLEY_AXIS, 0.375, 0.9, clamp + 0.102)], []);
            buildPiece(context, id + "nut", ZINC_COATED_STEEL, [cylinder(X_DIRECTION, PULLEY_AXIS, 0.375, -clamp - 0.171875, -0.9)], []);
            // The bolt's end past the nut: longer without hardstops, for the team's own to go under it
            const boltEnd = block.hardstops ? -1.5 : -1.75;
            buildPiece(context, id + "boltEnd", BLACK, [cylinder(X_DIRECTION, PULLEY_AXIS, 0.19, boltEnd, -clamp - 0.1)], []);
        }
        else
        {
            uniteAndCut(context, id + "bore", qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), [cylinder(X_DIRECTION, PULLEY_AXIS, CLEARANCE_10, -1, 1)]);
        }
        return cuts;
    };

// WCP-2169's outline, in (y, z): a strap down the tube's side, and an arm out over the belt's open face
function hardstopOutline() returns array
{
    return [
            [0.1875, -1, 0, -1.1875],
            [0.1875, -0.25],
            [0.063, 0.588],
            [-0.419, 0.636, -0.225, 0.798],
            [-0.74, -0.25],
            [-0.74, -0.75],
            [-0.4375, -0.75],
            [-0.1875, -1, -0.2607, -0.8232]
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
        buildPiece(context, id + "pin", BLACK, [
                    cylinder(Z_DIRECTION, [0, 0], 0.172, -0.166, 0.1),
                    cylinder(Z_DIRECTION, [0, 0], 0.194, 0, 0.178)
                ], []);
        return [];
    };

/**
 * WCP-1458, rolling on a 1/4 in plate's edge: the edge at the origin, the plate below it across Y. Two halves clamp a
 * bearing between them, and each holds one against the plate's side.
 */
export const buildWcpPlate = function(context is Context, id is Id, block is map) returns array
    {
        const outline = hull([
                    [0.125, -0.194, 0.125],
                    [0.5625, -0.5, 0.1875],
                    [0.6875, -0.625, 0.0625],
                    [0.6875, 0.625, 0.0625],
                    [0.5625, 0.5, 0.1875],
                    [0.125, 0.194, 0.125]
                ]);
        var cuts = [];
        for (var side in [-1, 1])
        {
            const holes = [
                    tappedHole(Y_DIRECTION, [0.3125, 0.25], side * 0.6563, side * 0.125),
                    tappedHole(Y_DIRECTION, [0.3125, -0.25], side * 0.6563, side * 0.125)
                ];
            const sideId = id + ("side" ~ side);
            buildPiece(context, sideId + "half", LIGHT_GRAY, [
                        prism(Y_DIRECTION, min(side * 0.125, side * 0.6563), max(side * 0.125, side * 0.6563), [outline])
                    ], holes);
            // The outer bearing, on its shoulder bolt with a shim behind it
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [
                        cylinder(Z_DIRECTION, [0, side * 0.375], 0.375, -0.2865, 0.1),
                        cylinder(Z_DIRECTION, [0, side * 0.375], 0.5, -0.2195, -0.0315)
                    ], []);
            cuts = concatenateArrays([cuts, holes]);
        }
        buildPiece(context, id + "bearing", STEEL_GRAY, [
                    cylinder(Y_DIRECTION, [0.3125, 0], 0.25, -0.2, 0.2),
                    cylinder(Y_DIRECTION, [0.3125, 0], 0.625, -0.098, 0.098)
                ], []);
        return cuts;
    };

// The inline block (WCP-0199), plugging into a 2x1 tube's end: up out of the tube along +Z, the next tube on +X

// The dowel bearings' axis, in (z, x), and the side bearings', out along Y
const INLINE_PIN = [0.5, 0.374];
const INLINE_BOLT = 1.375;

export const buildWcpInline = function(context is Context, id is Id, block is map) returns array
    {
        var cuts = plugTappedHoles(Y_DIRECTION, [[-0.25, 0], [-0.5, 0], [-0.75, 0]], 0.775, 0.9325);
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            cylinder(X_DIRECTION, [y, 0.5], CLEARANCE_10, -0.5, 0),
                            cylinder(X_DIRECTION, [y, 0.5], 0.38, -0.0625, 0.5)
                        ]]);
        }
        for (var side in [-1, 1])
        {
            cuts = append(cuts, prism(X_DIRECTION, -0.0625, 0.5, [
                                roundedRectangle([side * 0.8495 - 0.1562, 0.05], [side * 0.8495 + 0.1562, 0.95], 0.07)
                            ]));
        }
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    prism(X_DIRECTION, -0.5, 0.5, [inlineOutline()]),
                    // The plug, inside a 1/16 in wall
                    prism(Z_DIRECTION, -1, 0.1, [
                                roundedRectangle([-0.4325, -0.9325], [0.4325, 0.9325], 0.125),
                                roundedRectangle([-0.3538, -0.775], [0.3538, 0.775], 0.1)
                            ])
                ], cuts);

        const spacerEnd = 0.5 + block.spacerLength;
        const bearingEnd = spacerEnd + 0.281;
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const bolt = [side * INLINE_BOLT, 0.5];
            // The dowel's bearing, in its slot
            const middle = side * 0.8495;
            buildPiece(context, sideId + "dowel", STEEL_GRAY, [
                        cylinder(Y_DIRECTION, INLINE_PIN, 0.25, middle - 0.18, middle + 0.18),
                        cylinder(Y_DIRECTION, INLINE_PIN, block.bearingDiameter, middle - block.bearingWidth / 2, middle + block.bearingWidth / 2)
                    ], []);
            // The side bearing on its shoulder bolt. Its 1/2 in spacer is drawn smaller than the lobe it's on, which is as wide
            buildPiece(context, sideId + "spacer", BLACK, [cylinder(X_DIRECTION, bolt, 0.48, 0.4, spacerEnd + 0.1)], []);
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [
                        cylinder(X_DIRECTION, bolt, 0.75, spacerEnd, bearingEnd),
                        cylinder(X_DIRECTION, bolt, 0.375, spacerEnd + 0.15, bearingEnd + 0.0625)
                    ], []);
        }
        return cuts;
    };

// The inline block's outline, in (y, z): a round lobe about each side bearing, necked by scallops above and below
function inlineOutline() returns array
{
    const scallop = vector(1.4961, -0.0493);
    const lobe = vector(INLINE_BOLT, 0.5);
    const scallopRadius = 0.3125;
    const toLobe = normalize(lobe - scallop);
    const neck = scallop + toLobe * scallopRadius;
    const foot = scallop[0] - sqrt(scallopRadius ^ 2 - scallop[1] ^ 2);
    const middle = scallop + normalize(toLobe + vector(foot, 0) / scallopRadius - scallop / scallopRadius) * scallopRadius;
    return [
            [-foot, 0],
            [foot, 0],
            [neck[0], neck[1], middle[0], middle[1]],
            [neck[0], 1 - neck[1], INLINE_BOLT + 0.25, 0.5],
            [foot, 1, middle[0], 1 - middle[1]],
            [-foot, 1],
            [-neck[0], 1 - neck[1], -middle[0], 1 - middle[1]],
            [-neck[0], neck[1], -INLINE_BOLT - 0.25, 0.5],
            [-foot, 0, -middle[0], middle[1]]
        ];
}

/** WCP-0897: a plate on its tube's face, out along +Z, rolling on the next tube's face and sides. */
export const buildWcpInlineClamping = function(context is Context, id is Id, block is map) returns array
    {
        const thickness = 0.3819;
        const outline = hull([
                    [-0.25, -1.0025, 0.25],
                    [0, -1.375, 0.25],
                    [0.375, -1.0025, 0.25],
                    [0.375, 1.0025, 0.25],
                    [0, 1.375, 0.25],
                    [-0.25, 1.0025, 0.25]
                ]);
        var add = [prism(Z_DIRECTION, 0, thickness, [outline])];
        var cuts = [];
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, 0, 0.2),
                            cylinder(Z_DIRECTION, [0, y], 0.33, 0.1875, thickness)
                        ]]);
        }
        for (var side in [-1, 1])
        {
            // The lip on the tube's side, the bolt's boss and the face bearings' slot
            add = concatenateArrays([add, [
                            prism(Z_DIRECTION, -0.125, 0.1, [rectangle([-0.45, side * 1.065 - 0.0625], [0.57, side * 1.065 + 0.0625])]),
                            cylinder(Z_DIRECTION, [0, side * 1.375], 0.375, 0.1, 0.5)
                        ]]);
            cuts = concatenateArrays([cuts, [
                            tappedHole(Z_DIRECTION, [-0.25, side * 0.25], 0, thickness),
                            prism(Z_DIRECTION, 0, thickness, [roundedRectangle([-0.0134, side * 0.8235 - 0.169], [0.5804, side * 0.8235 + 0.169], 0.094)])
                        ]]);
        }
        buildPiece(context, id + "body", LIGHT_GRAY, add, cuts);
        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const middle = side * 0.8285;
            // Two 12 mm bearings side by side on the dowel
            buildPiece(context, sideId + "dowel", STEEL_GRAY, [
                        cylinder(Y_DIRECTION, [0.2628, 0.2835], 0.2362, middle - 0.2, middle + 0.2),
                        cylinder(Y_DIRECTION, [0.2628, 0.2835], 0.4724, middle - 0.1575, middle + 0.1575)
                    ], []);
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [cylinder(Z_DIRECTION, [0, side * 1.375], 0.75, 0.4713, 0.7523)], []);
            buildPiece(context, sideId + "bolt", BLACK, [cylinder(Z_DIRECTION, [0, side * 1.375], 0.375, 0.6, 0.8196)], []);
        }
        return cuts;
    };

/** WCP-0323: clamps a tube's 1 in side, out along +Z, and rolls on the next tube, on -Y. */
export const buildWcpClamping = function(context is Context, id is Id, block is map) returns array
    {
        const cuts = [
                // Round the face bearings
                cylinder(Z_DIRECTION, [0, -0.7663], 0.5512, -0.1775, 0.0394),
                // The bolts' holes through the web, open behind it
                cylinder(Z_DIRECTION, [0.25, 0], CLEARANCE_10, 0, 0.2),
                tappedHole(Z_DIRECTION, [-0.25, 0], 0, 0.1875),
                cylinder(Z_DIRECTION, [0.25, 0], 0.4, 0.1875, 0.7),
                cylinder(Z_DIRECTION, [-0.25, 0], 0.4, 0.1875, 0.7)
            ];
        buildPiece(context, id + "body", LIGHT_GRAY, [
                    // The web, hooked round the tube at both ends
                    prism(X_DIRECTION, -0.5, 0.5, [[
                                        [-0.9413, 0.0394],
                                        [-0.69, 0.0394],
                                        [-0.69, -0.1775],
                                        [-0.5025, -0.1775],
                                        [-0.5025, 0],
                                        [0.5025, 0],
                                        [0.5025, -0.1775],
                                        [0.6225, -0.1775],
                                        [0.6225, 0.1875],
                                        [-0.9413, 0.1875]
                                    ]]),
                    // The rib round the side bearing's bolt, flared into the web
                    prism(Y_DIRECTION, -0.93, 0.61, [[
                                        [0.1, -0.4027],
                                        [0.22, -0.4027],
                                        [0.4288, -0.2441, 0.2992, -0.3051],
                                        [0.4288, 0.2441, 0.625, 0],
                                        [0.22, 0.4027, 0.2992, 0.3051],
                                        [0.1, 0.4027]
                                    ]]),
                    cylinder(Y_DIRECTION, [0.375, 0], 0.375, -0.99, -0.8)
                ], cuts);
        // Two 12 mm bearings on the tube's face, and one on its side
        buildPiece(context, id + "faceBearings", STEEL_GRAY, [
                    cylinder(Z_DIRECTION, [0, -0.7663], 0.2362, -0.2, 0.1),
                    cylinder(Z_DIRECTION, [0, -0.7663], 0.4724, -0.325, -0.01)
                ], []);
        buildPiece(context, id + "faceBolt", BLACK, [cylinder(Z_DIRECTION, [0, -0.7663], 0.3125, -0.3975, -0.2)], []);
        buildPiece(context, id + "sideBearing", STEEL_GRAY, [cylinder(Y_DIRECTION, [0.375, 0], 0.75, -1.2525, -0.9715)], []);
        buildPiece(context, id + "sideBolt", BLACK, [cylinder(Y_DIRECTION, [0.375, 0], 0.375, -1.3198, -1.1)], []);
        return cuts;
    };

/**
 * The corner block, with a tube plug (WCP-1810) or without (WCP-2072): it rides on a tube's 2 in face, at the origin
 * below it, between cam followers on the tube's sides. The plug goes into the outer tube's end along -X.
 */
export const buildWcpCorner = function(context is Context, id is Id, block is map) returns array
    {
        const bottom = 0.25;
        const top = 1.25;
        const camY = 1.3125;
        var add = [prism(Z_DIRECTION, bottom, top, [[
                                [-0.5, -1.0994],
                                [-0.2441, -1.3663, -0.3262, -1.2148],
                                [0.2441, -1.3663, 0, -1.5625],
                                [0.5, -1.0994, 0.3262, -1.2148],
                                [0.5, 1.0994],
                                [0.2441, 1.3663, 0.3262, 1.2148],
                                [-0.2441, 1.3663, 0, 1.5625],
                                [-0.5, 1.0994, -0.3262, 1.2148]
                            ]])];
        // The pocket between the bearings', and #10 holes through the top, the middle ones from pockets under it
        var cuts = [prism(Z_DIRECTION, bottom, 0.5, [roundedRectangle([-0.45, -0.634], [0.45, 0.634], 0.1)])];
        for (var side in [-1, 1])
        {
            cuts = concatenateArrays([cuts, [
                            // The ears stop short of the top
                            prism(Z_DIRECTION, 0.78, top, [rectangle([-0.6, side * 1.4 - 0.4], [0.6, side * 1.4 + 0.4])]),
                            prism(Z_DIRECTION, bottom, 0.8, [roundedRectangle([-0.45, side * 0.8506 - 0.1669], [0.45, side * 0.8506 + 0.1669], 0.1)]),
                            cylinder(Z_DIRECTION, [-0.25, side * 0.25], CLEARANCE_10, 0.4, top),
                            cylinder(Z_DIRECTION, [0.25, side * 0.25], CLEARANCE_10, 0.4, top)
                        ]]);
        }
        for (var y in [-0.5, 0, 0.5])
        {
            cuts = concatenateArrays([cuts, [
                            prism(Z_DIRECTION, 0.4, 1.15, [roundedRectangle([-0.2, y - 0.15], [0.2, y + 0.15], 0.08)]),
                            cylinder(Z_DIRECTION, [0, y], CLEARANCE_10, 1.1, top),
                            block.tubePlug ? blindTappedHole(X_DIRECTION, [y, 0.75], 0.5, 0.211) : cylinder(X_DIRECTION, [y, 0.75], CLEARANCE_10, -0.5, 0.5)
                        ]]);
        }
        for (var center in [[-0.25, 1], [0.25, 1], [-0.25, 0.5], [0.25, 0.5]])
        {
            cuts = append(cuts, cylinder(X_DIRECTION, center, CLEARANCE_10, 0.365, 0.5));
            if (!block.tubePlug)
            {
                cuts = append(cuts, cylinder(X_DIRECTION, center, CLEARANCE_10, -0.5, -0.365));
            }
        }
        if (block.tubePlug)
        {
            add = append(add, prism(X_DIRECTION, -1.5, -0.48, [
                                roundedRectangle([-0.9325, 0.3175], [0.9325, 1.1825], 0.098),
                                roundedRectangle([-0.785, 0.396], [0.785, 1.104], 0.125)
                            ]));
            cuts = append(cuts, prism(Z_DIRECTION, 0.3175, 1.1825, [roundedLoop(rectangle([-1.5, -0.6825], [-0.75, 0.6825]), [0, 0.1, 0.1, 0])]));
            cuts = concatenateArrays([cuts, plugTappedHoles(Y_DIRECTION, [[0.75, -0.75], [0.75, -1], [0.75, -1.25]], 0.785, 0.9325)]);
        }
        buildPiece(context, id + "body", LIGHT_GRAY, add, cuts);

        for (var side in [-1, 1])
        {
            const sideId = id + ("side" ~ side);
            const camTop = bottom - block.spacerLength;
            buildPiece(context, sideId + "bearing", STEEL_GRAY, [
                        cylinder(Y_DIRECTION, [0.375, 0], 0.25, side * 0.8506 - 0.21, side * 0.8506 + 0.21),
                        cylinder(Y_DIRECTION, [0.375, 0], 0.75, side * 0.852 - 0.1405, side * 0.852 + 0.1405)
                    ], []);
            // The 1/2 in spacer is drawn smaller than the ear it's on, which is as wide
            buildPiece(context, sideId + "spacer", LIGHT_GRAY, [cylinder(Z_DIRECTION, [0, side * camY], 0.48, camTop - 0.1, bottom + 0.1)], []);
            buildPiece(context, sideId + "cam", BLACK, [cylinder(Z_DIRECTION, [0, side * camY], 0.625, camTop - 0.4687, camTop)], []);
        }
        return cuts;
    };
