FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "chain/chainCommon.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "smallParts/smallPartShapes.fs", version : "");
import(path : "sprockets/sprockets.fs", version : "");

/** Idlers, and what holds an open belt's ends, in millimeters, from FRCDesignLib's CAD of them. */

const BEARING_WIDTH = 4.7625;
const BEARING_SEAT = 12.6874;
const IDLER_BORE = 9.525;

/** Pressed flush in each end of an idler, 1/4 in bearings with their shields. */
function buildIdlerBearings(context is Context, id is Id, halfWidth is number)
{
    const bearing = turned([0, 0, halfWidth - BEARING_WIDTH], Z_DIRECTION, [
                [3.175, 0], [6.35, 0], [6.35, BEARING_WIDTH], [5.5563, BEARING_WIDTH], [5.5563, BEARING_WIDTH - 0.8],
                [3.9688, BEARING_WIDTH - 0.8], [3.9688, BEARING_WIDTH], [3.175, BEARING_WIDTH]
            ]);
    const shield = tube([0, 0, halfWidth - 1], Z_DIRECTION, 7.8, 11.2, 0.619);
    for (var i, solid in bothSides([bearing], Z_DIRECTION))
    {
        buildPiece(context, id + ("bearing" ~ i), STEEL_GRAY, [[solid]], millimeter);
    }
    for (var i, solid in bothSides([shield], Z_DIRECTION))
    {
        buildPiece(context, id + ("shield" ~ i), LIGHT_GRAY, [[solid]], millimeter);
    }
}

/** What to cut from an idler for its bearings and its screw. */
function idlerBore(halfWidth is number) returns array
{
    return [
            cylinder(Z_DIRECTION, [0, 0], IDLER_BORE, -halfWidth - 1, halfWidth + 1),
            cylinder(Z_DIRECTION, [0, 0], BEARING_SEAT, halfWidth - BEARING_WIDTH, halfWidth + 1),
            cylinder(Z_DIRECTION, [0, 0], BEARING_SEAT, -halfWidth - 1, BEARING_WIDTH - halfWidth)
        ];
}

const IDLER_HALF_WIDTH = 11.625;
const IDLER_FACE = 9.125;

/** Centered, turning about Z. */
export const buildSmoothBeltIdler = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildBeltIdler(context, id, appearance, cylinder(Z_DIRECTION, [0, 0], 22, -IDLER_FACE - 1, IDLER_FACE + 1));
    };

/** Centered, turning about Z, a gap between its teeth on X. */
export const buildToothedBeltIdler = function(context is Context, id is Id, appearance is Color) returns map
    {
        const TEETH = 14;
        const gap = [
                [-10.145, 0.568], [-10.568, 0.143, -10.443, 0.441], [-10.568, -0.143, -10.569, 0], [-10.145, -0.568, -10.443, -0.441], [-10.076, -0.569],
                [-8.433, -1.535, -9.126, -0.835], [-8.264, -2.275, -8.356, -1.907], [-9.325, -3.859, -8.585, -3.207]
            ];
        const teeth = concatenateArrays(mapArray(range(0, TEETH - 1), i => mapArray(gap, point => turnedPoint(point, i * 360 / TEETH * degree))));
        return buildBeltIdler(context, id, appearance, prism(Z_DIRECTION, -IDLER_FACE - 1, IDLER_FACE + 1, [teeth]));
    };

/** A loop's point, and any point its arc runs through, turned about its plane's origin. */
function turnedPoint(point is array, angle is ValueWithUnits) returns array
{
    const turn = (x, y) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];
    return size(point) == 2 ? turn(point[0], point[1]) : concatenateArrays([turn(point[0], point[1]), turn(point[2], point[3])]);
}

/** Two flanges, and the `core` its belt runs on between them. */
function buildBeltIdler(context is Context, id is Id, appearance is Color, core is map) returns map
{
    const flange = cylinder(Z_DIRECTION, [0, 0], 30, IDLER_FACE, IDLER_HALF_WIDTH);
    buildPiece(context, id + "body", appearance, [append(bothSides([flange], Z_DIRECTION), core), idlerBore(IDLER_HALF_WIDTH)], millimeter);
    buildIdlerBearings(context, id, IDLER_HALF_WIDTH);
    return { "connectors" : { "end" : { "at" : [0, 0, IDLER_HALF_WIDTH], "zAxis" : Z_DIRECTION } } };
}

/** Centered, turning about Z. */
export const buildChainIdler = function(context is Context, id is Id, appearance is Color) returns map
    {
        const HALF_WIDTH = 6.35;
        const HALF_THICKNESS = 1.397;
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, -HALF_THICKNESS) * millimeter, Z_DIRECTION) });
        skAnsiSprocketProfile(sketch, ChainType.ANSI_25, 12, 0 * degree);
        skSolve(sketch);
        opExtrude(context, id + "teeth", {
                    "entities" : qSketchRegion(id + "sketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : 2 * HALF_THICKNESS * millimeter
                });
        const teeth = qCreatedBy(id + "teeth", EntityType.BODY);
        // Its teeth narrow toward their tips
        const bevel = turned([0, 0, 0], Z_DIRECTION, [[10.5793, HALF_THICKNESS], [15, 0.2917], [15, 2], [10.5793, 2]]);
        buildPiece(context, id + "bevels", appearance, [bothSides([bevel], Z_DIRECTION)], millimeter);
        opBoolean(context, id + "bevel", {
                    "tools" : qCreatedBy(id + "bevels", EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "targets" : teeth,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
        colorFaces(context, teeth, appearance);
        const hub = [[0, -HALF_WIDTH], [8.2312, -HALF_WIDTH], [8.7312, -5.85], [8.7312, 5.85], [8.2312, HALF_WIDTH], [0, HALF_WIDTH]];
        buildPiece(context, id + "hub", appearance, [[turned([0, 0, 0], Z_DIRECTION, hub)]], millimeter);
        opBoolean(context, id + "join", { "tools" : qUnion([teeth, qCreatedBy(id + "hub", EntityType.BODY)->qBodyType(BodyType.SOLID)]), "operationType" : BooleanOperationType.UNION });
        buildPiece(context, id + "bore", appearance, [idlerBore(HALF_WIDTH)], millimeter);
        opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "bore", EntityType.BODY)->qBodyType(BodyType.SOLID), "targets" : teeth, "operationType" : BooleanOperationType.SUBTRACTION });
        buildIdlerBearings(context, id, HALF_WIDTH);
        return { "connectors" : { "end" : { "at" : [0, 0, HALF_WIDTH], "zAxis" : Z_DIRECTION } } };
    };

const PITCH = 5;

/**
 * What a belt's width changes, by it: how far its teeth and its slot reach either side, how far `past` the
 * 9 mm part its holes and sides are, and where the tensioner's clamps' screws are.
 */
const BELTS = {
        9 : { "teeth" : 5.125, "slot" : 5.625, "past" : 0, "clamps" : 9.525 },
        18 : { "teeth" : 9.125, "slot" : 9.625, "past" : 3.175, "clamps" : 14.2875 }
    };

/** The teeth, about `middles` along Y, `half` either side, that grip an HTD 5 mm belt lying on `bottom`. */
function beltTeeth(half is number, bottom is number, middles is array) returns map
{
    return prism(X_DIRECTION, -half, half, mapArray(middles, y => [
                        [y - 2, bottom - 0.2], [y + 2, bottom - 0.2], [y + 1.4, bottom + 0.7], [y + 0.976, bottom + 1.6], [y + 0.546, bottom + 2.06],
                        [y - 0.546, bottom + 2.06], [y - 0.976, bottom + 1.6], [y - 1.4, bottom + 0.7]
                    ]));
}

/** Its bolted face on the XY plane, its lid up, its belt along Y. */
export const buildBeltClampingBlock9 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildBeltClampingBlock(context, id, appearance, 9);
    };

export const buildBeltClampingBlock18 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildBeltClampingBlock(context, id, appearance, 18);
    };

/** The clamping blocks' lids' pockets between their screws, (x, y): toward +X, and toward +Y. */
const LID_POCKETS = {
        9 : {
            "side" : [
                [3.47, 1.981], [3.47, -1.981, 2.81, 0], [6.756, -6.363], [9.398, -7.684, 7.921, -7.335], [12.7, -4.381, 11.733, -6.716],
                [12.7, 4.381], [9.398, 7.684, 11.733, 6.716], [6.756, 6.363, 7.921, 7.335]
            ],
            "over" : [
                [-2.642, 6.168], [2.642, 6.168, 0, 4.847], [4.889, 9.164], [5.476, 11.835, 5.472, 10.436], [5.465, 13.512], [2.228, 17.4625, 4.781, 16.254],
                [-2.228, 17.4625], [-5.465, 13.512, -4.781, 16.254], [-5.476, 11.835], [-4.889, 9.164, -5.472, 10.436]
            ]
        },
        18 : {
            "side" : [
                [4.58, 2.335], [4.58, -2.335, 3.613, 0], [9.855, -7.61], [12.416, -8.57, 11.032, -8.367], [12.629, -8.56], [15.875, -5.259, 14.928, -7.574],
                [15.875, 5.259], [12.629, 8.56, 14.928, 7.574], [12.416, 8.57], [9.855, 7.61, 11.032, 8.367]
            ],
            "over" : [
                [-2.335, 4.58], [2.335, 4.58, 0, 3.613], [7.61, 9.855], [8.57, 12.416, 8.367, 11.032], [8.64, 13.512], [5.403, 17.4625, 7.956, 16.254],
                [-5.403, 17.4625], [-8.64, 13.512, -7.956, 16.254], [-8.57, 12.416], [-7.61, 9.855, -8.367, 11.032]
            ]
        }
    };

function buildBeltClampingBlock(context is Context, id is Id, appearance is Color, belt is number) returns map
{
    const HALF_LENGTH = 19.05;
    const SPLIT = 16.2;
    const SEAT = 19.375;
    const TOP = 22.55;
    const DEPTH = 9.525;
    const TAPPED = TAPPED_10_32 * 25.4;
    const half = 14.2875 + BELTS[belt].past;
    const slotHalf = BELTS[belt].slot;
    const mounts = [[0, -12.7], [0, 0], [0, 12.7]];
    const screws = grid4(half - 4.7625, 12.7);
    // Its slot's ends flare out
    const flare = 1.651;
    const turn = flare * (1 - sqrt(0.5));
    const end = [
            [slotHalf, HALF_LENGTH - flare],
            [slotHalf + flare, HALF_LENGTH, slotHalf + turn, HALF_LENGTH - turn],
            [slotHalf + flare, HALF_LENGTH + 1],
            [-slotHalf - flare, HALF_LENGTH + 1],
            [-slotHalf - flare, HALF_LENGTH],
            [-slotHalf, HALF_LENGTH - flare, -slotHalf - turn, HALF_LENGTH - turn]
        ];
    const side = LID_POCKETS[belt].side;
    const over = LID_POCKETS[belt].over;
    buildPiece(context, id, appearance, [
                [prism(Z_DIRECTION, 0, TOP, [chamferedRectangle(half, HALF_LENGTH, 0.5)])],
                concatenateArrays([
                        [
                            prism(Z_DIRECTION, 12.7, SPLIT, [roundTrip(end)]),
                            prism(Z_DIRECTION, -1, SPLIT, circles(screws, TAPPED)),
                            prism(Z_DIRECTION, SPLIT - 1, TOP + 1, circles(screws, 5.1054)),
                            prism(Z_DIRECTION, SEAT, TOP + 1, circles(screws, 8.2804)),
                            prism(Z_DIRECTION, SEAT, TOP + 1, [side, mirroredLoop(side, 0), over, mirroredLoop(over, 1)]),
                            prism(X_DIRECTION, -half - 1, half + 1, circles([[-6.35, 6.35], [6.35, 6.35]], TAPPED))
                        ],
                        mapArray(mounts, center => turned([center[0], center[1], 0], Z_DIRECTION, [[0, -1], [TAPPED / 2, -1], [TAPPED / 2, DEPTH], [0, DEPTH + 1.2]])),
                        belt == 18 ? [prism(Z_DIRECTION, -1, 9.53, [BLOCK_POCKET, mirroredLoop(BLOCK_POCKET, 0)])] : []
                    ]),
                // Down from its lid
                mapArray([beltTeeth(BELTS[belt].teeth, 0, mapArray(range(-3, 3), i => i * PITCH))], solid => fromLid(solid, SPLIT))
            ], millimeter);
    return {
            "holes" : [
                { "at" : at(mounts, 0), "direction" : Z_DIRECTION, "length" : DEPTH, "blind" : true, "spec" : TAPPED_HOLE_10_32 },
                { "at" : at(screws, SEAT), "direction" : -Z_DIRECTION, "length" : SEAT - SPLIT, "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 5.1054 * millimeter }), "set" : "clamp" },
                { "at" : [[-half, -6.35, 6.35], [-half, 6.35, 6.35]], "direction" : X_DIRECTION, "length" : 2 * half, "spec" : TAPPED_HOLE_10_32, "set" : "side" }
            ],
            "connectors" : { "belt" : { "at" : [0, 0, SPLIT], "zAxis" : Z_DIRECTION } }
        };
}

/** What lightens the 18 mm block from below, clear of the holes it's mounted by. */
const BLOCK_POCKET = [
        [7.938, -14.224], [7.938, 14.224], [6.287, 15.875, 7.454, 15.391], [6.23, 15.875], [4.626, 13.832, 4.931, 15.243], [2.405, 8.589, 4.385, 10.842],
        [1.588, 7.164, 1.806, 7.986], [1.588, 5.536], [2.405, 4.111, 1.806, 4.714], [2.405, -4.111, 4.763, 0], [1.588, -5.536, 1.806, -4.714],
        [1.588, -7.164], [2.405, -8.589, 1.806, -7.986], [4.626, -13.832, 4.385, -10.842], [6.23, -15.875, 4.931, -15.243], [6.287, -15.875],
        [7.938, -14.224, 7.454, -15.391]
    ];

/** Belt teeth built on 0, turned to hang from `lid`. */
function fromLid(teeth is map, lid is number) returns map
{
    return moved(mirrored([teeth], Z_DIRECTION), Z_DIRECTION, lid)[0];
}

function grid4(x is number, y is number) returns array
{
    return [[-x, -y], [x, -y], [x, y], [-x, y]];
}

function chamferedRectangle(x is number, y is number, chamfer is number) returns array
{
    return [[x, chamfer - y], [x, y - chamfer], [x - chamfer, y], [chamfer - x, y], [-x, y - chamfer], [-x, chamfer - y], [chamfer - x, -y], [x - chamfer, -y]];
}

/** Its two halves' bases on the XY plane, their belt along Y, their screws' heads out. */
export const buildOpenLoopTensioner9 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildOpenLoopTensioner(context, id, appearance, 9);
    };

export const buildOpenLoopTensioner18 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildOpenLoopTensioner(context, id, appearance, 18);
    };

// Between the middles of its halves, drawn half closed
const HALVES_APART = 31.75;

function buildOpenLoopTensioner(context is Context, id is Id, appearance is Color, belt is number) returns map
{
    const TOP = 14.275;
    const SPLIT = 6.35;
    const SCREW_HEIGHT = 8.1;
    const past = BELTS[belt].past;
    const half = 15.875 + past;
    const screw = 22.225 + past;
    const clamps = [[-BELTS[belt].clamps, 0], [BELTS[belt].clamps, 0]];
    const slotHalf = BELTS[belt].slot;
    for (var i, sign in [1, -1])
    {
        const halfId = id + ("half" ~ i);
        const rail = screw + 4.788;
        const corner = 3.302;
        buildPiece(context, halfId, appearance, [
                    [
                        prism(Z_DIRECTION, 0, TOP, [roundedRectangle([-half, -9.525], [half, 9.525], corner)]),
                        // Its ears, (z, x) across Y
                        prism(Y_DIRECTION, -9.525, -3.175, [
                                    hull([[SCREW_HEIGHT, screw, 4.788], [SCREW_HEIGHT, -screw, 4.788]]),
                                    roundedLoop([[SCREW_HEIGHT, -rail], [TOP, -rail], [TOP, rail], [SCREW_HEIGHT, rail]], [0, corner, corner, 0])
                                ])
                    ],
                    [
                        prism(Y_DIRECTION, -10, 10, [rectangle([SPLIT, -slotHalf], [9.85, slotHalf])]),
                        prism(Z_DIRECTION, -1, SPLIT + 0.1, circles(clamps, 3.4544)),
                        prism(Z_DIRECTION, SPLIT, TOP + 1, circles(clamps, 4.4958)),
                        cylinder(Y_DIRECTION, [SCREW_HEIGHT, -screw], 5.105, -10, -3),
                        cylinder(Y_DIRECTION, [SCREW_HEIGHT, screw], TAPPED_10_32 * 25.4, -10, -3)
                    ],
                    [beltTeeth(BELTS[belt].teeth, SPLIT, [-7.5, -2.5, 2.5, 7.5])]
                ], millimeter);
        // A screw through each half into the other
        buildPiece(context, id + ("screw" ~ i), BLACK, [
                    [
                        cylinder(Y_DIRECTION, [SCREW_HEIGHT, -screw], 7.92, -3.2, 1.651),
                        cylinder(Y_DIRECTION, [SCREW_HEIGHT, -screw], 4.826, -28.575, -3)
                    ],
                    [prism(Y_DIRECTION, -0.635, 2, [hexagon([SCREW_HEIGHT, -screw], 3.97)])]
                ], millimeter);
        if (sign < 0)
        {
            opTransform(context, id + ("turn" ~ i), {
                        "bodies" : qUnion([qCreatedBy(halfId, EntityType.BODY), qCreatedBy(id + ("screw" ~ i), EntityType.BODY)])->qBodyType(BodyType.SOLID),
                        "transform" : rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), 180 * degree)
                    });
        }
        opTransform(context, id + ("place" ~ i), {
                    "bodies" : qUnion([qCreatedBy(halfId, EntityType.BODY), qCreatedBy(id + ("screw" ~ i), EntityType.BODY)])->qBodyType(BodyType.SOLID),
                    "transform" : transform(vector(0, sign * HALVES_APART / 2, 0) * millimeter)
                });
    }
    return { "connectors" : { "belt" : { "at" : [0, 0, SPLIT], "zAxis" : Z_DIRECTION } } };
}

/** Centered on its shaft: two slices, screwed together through their middles. */
export const buildRopePulley1625 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildRopePulley(context, id, appearance, 38.1);
    };

export const buildRopePulley2 = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildRopePulley(context, id, appearance, 47.625);
    };

function buildRopePulley(context is Context, id is Id, appearance is Color, diameter is number) returns map
{
    const FACE = 5.531;
    const HUB = 6.325;
    const radius = diameter / 2;
    // Its groove's round's middle, and how far out its sides leave it
    const center = radius - 1.31;
    const groove = 3.459;
    const screws = around(9.525, 3, 30);
    buildPiece(context, id, appearance, [
                [turned([0, 0, 0], Z_DIRECTION, [
                                [0, -HUB], [8.89, -HUB], [8.89, -FACE], [radius, -FACE], [radius, -3.854], [center, -groove],
                                [center, groove, center - groove, 0], [radius, 3.854], [radius, FACE], [8.89, FACE], [8.89, HUB], [0, HUB]
                            ])],
                [
                    prism(Z_DIRECTION, -HUB - 1, HUB + 1, [hexagon([0, 0], 12.776)]),
                    prism(Z_DIRECTION, 3, HUB + 1, circles(screws, 4.763))
                ]
            ], millimeter);
    buildPiece(context, id + "screws", BLACK, [[prism(Z_DIRECTION, 2.8, 4.9, circles(screws, 4.3))], [prism(Z_DIRECTION, 3.6, 6, mapArray(screws, screw => hexagon(screw, 2)))]], millimeter);
    return {};
}
