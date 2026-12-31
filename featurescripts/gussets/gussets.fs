FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "gussets/gussetTables.gen.fs", version : "");
PillowBlock::import(path : "gussets/pillowBlock.png", version : "");

/**
 * Gussets, motor plates and corner brackets, generated for FRCDesignApp, each in a Part Studio whose configuration sets every parameter
 * and offers only what's sold (see gussetTables.ts).
 *
 * A gusset lies on its tubes' faces at the origin, up along Z, the hole at its corner on the origin. A motor plate lies the
 * same way, its motor's axis on Z and its rows of holes toward -Y. A bracket's outer
 * corner is at the origin, one leg along X and the other up Z.
 */
annotation { "Feature Type Name" : "Gusset",
        "Feature Type Description" : "A flat plate that joins box tubes." ~ CREDIT }
export const libraryGusset = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;

        annotation { "Name" : "Shape", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.shape is GussetShape;

        annotation { "Name" : "Screw", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.screw is GussetScrew;
    }
    {
        const gusset = chosenPart(GUSSETS, definition, ["vendor", "shape", "screw"]);
        const holes = mapArray(gusset.holes, point => clearanceHole(gusset, Z_DIRECTION, point, gusset.thickness, 0));
        var cuts = through(holes);
        if (gusset.slot != undefined)
        {
            cuts = append(cuts, prism(Z_DIRECTION, -OVERRUN, gusset.thickness + OVERRUN, [arcSlot(gusset.slot, gusset.hole)]));
        }
        buildPiece(context, id + "piece", LIGHT_GRAY, [[prism(Z_DIRECTION, 0, gusset.thickness, [roundedLoop(gusset.corners, gusset.radii)])], cuts]);
        finishPart(context, id, gusset, holes);
    });

annotation { "Feature Type Name" : "Motor plate",
        "Feature Type Description" : "A flat plate that mounts a motor or a bearing on box tube." ~ CREDIT }
export const libraryMotorPlate = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.plateType is PlateType;
    }
    {
        const motorPlate = chosenPart(MOTOR_PLATES, definition, ["vendor", "plateType"]);
        var holes = mapArray(motorPlate.holes, point => clearanceHole(motorPlate, Z_DIRECTION, point, motorPlate.thickness, 0));
        for (var each in motorPlate.metricHoles)
        {
            holes = concatenateArrays([holes, mapArray(each.at, point => clearanceHole(each, Z_DIRECTION, point, motorPlate.thickness, 0))]);
        }
        const open = mapArray(motorPlate.openHoles.at, point => cylinder(Z_DIRECTION, point, motorPlate.openHoles.hole, 0, motorPlate.thickness));
        const centers = mapArray(motorPlate.second == undefined ? [[0, 0]] : [[0, 0], motorPlate.second], point =>
                cylinder(Z_DIRECTION, point, motorPlate.center, -OVERRUN, motorPlate.thickness + OVERRUN));
        buildPiece(context, id + "piece", finish(motorPlate), [
                    [prism(Z_DIRECTION, 0, motorPlate.thickness, [roundedLoop(motorPlate.corners, motorPlate.radii)])],
                    concatenateArrays([through(concatenateArrays([holes, open])), centers])
                ]);
        finishPart(context, id, motorPlate, holes);
    });

annotation { "Feature Type Name" : "MAX Pattern plate",
        "Feature Type Description" : "A flat plate with a row of MAXSpline cutouts." ~ CREDIT }
export const libraryMaxPatternPlate = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;

        annotation { "Name" : "Positions", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.positions is MaxPatternPositions;
    }
    {
        const made = chosenPart(MAX_PATTERN_PLATES, definition, ["vendor", "positions"]);
        finishPart(context, id, made, buildSplinePlate(context, id + "piece", made));
    });

annotation { "Feature Type Name" : "MAXSpline bracket",
        "Feature Type Description" : "A bracket that holds a MAXSpline shaft, gearbox or motor." ~ CREDIT }
export const librarySplineBracket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bracketType is SplineBracketType;
    }
    {
        const bracket = chosenPart(SPLINE_BRACKETS, definition, ["vendor", "bracketType"]);
        const pieceId = id + "piece";
        var holes;
        if (bracket.kind == "MOTOR_BENT")
        {
            holes = buildBentMotorMount(context, pieceId, bracket);
        }
        else if (bracket.kind == "OFFSET")
        {
            holes = buildOffsetMount(context, pieceId, bracket);
        }
        else if (bracket.kind == "PARALLEL")
        {
            holes = buildParallelMount(context, pieceId, bracket);
        }
        else if (bracket.kind == "PILLOW_BLOCK")
        {
            holes = buildPillowBlock(context, pieceId, bracket);
        }
        else
        {
            holes = buildSplinePlate(context, pieceId, bracket);
        }
        finishPart(context, id, bracket, holes);
    });

annotation { "Feature Type Name" : "Corner bracket",
        "Feature Type Description" : "A bracket that joins two parts at a right angle." ~ CREDIT }
export const libraryBracket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bracketType is BracketType;

        annotation { "Name" : "Screw", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.screw is GussetScrew;
    }
    {
        const bracket = chosenPart(BRACKETS, definition, ["vendor", "bracketType", "screw"]);
        var holes;
        if (bracket.kind == "LIGHT_DUTY")
        {
            holes = buildBent(context, id + "piece", bracket);
        }
        else if (bracket.kind == "INSIDE_CORNER")
        {
            holes = buildInsideCorner(context, id + "piece", bracket);
        }
        else
        {
            holes = buildConeMount(context, id + "piece", bracket);
        }
        finishPart(context, id, bracket, holes);
    });

/** What `parameters` pick from `sold` (see `resolveChoices`). */
function chosenPart(sold is map, definition is map, parameters is array) returns map
{
    const choices = resolveChoices(sold, definition, parameters);
    if (choices.unmade != undefined)
    {
        throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
    }
    return choices.made;
}

function finishPart(context is Context, id is Id, part is map, holes is array)
{
    const body = qCreatedBy(id + "piece", EntityType.BODY)->qBodyType(BodyType.SOLID);
    markHoles(context, id + "mark", body, holes);
    opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const material = switch (part.material) {
                "ALUMINUM" : ALUMINUM,
                "ALUMINUM_5052" : ALUMINUM_5052,
                "ALUMINUM_6063" : ALUMINUM_6063
            };
    setPartProperties(context, body, part, material, finish(part));
}

function finish(part is map) returns Color
{
    return (part.black ?? false) ? BLACK : LIGHT_GRAY;
}

/** One of `part`'s holes, its screw's head at `from`. */
function clearanceHole(part is map, axis is Vector, center is array, from is number, to is number) returns map
{
    return mergeMaps(mountingHole(axis, center, part.hole, from, to, undefined), { "spec" : { "holeDiameter" : part.hole * inch, "size" : part.size } });
}

/** Holes cut a little past what they go through, as mounting holes give only their own ends. */
function through(holes is array) returns array
{
    return mapArray(holes, function(hole is map) returns map
        {
            hole.from -= OVERRUN;
            hole.to += OVERRUN;
            return hole;
        });
}

/** The MAXSpline cutouts through a plate from `from` to `to`. */
function splineCuts(part is map, from is number, to is number) returns array
{
    return mapArray(part.splines, function(spline is map) returns map
        {
            const x = cos(spline.turn * degree);
            const y = sin(spline.turn * degree);
            return prism(Z_DIRECTION, from - OVERRUN, to + OVERRUN, [mapArray(MAX_SPLINE, function(point is array) returns array
                            {
                                var turned = [];
                                for (var i = 0; i < size(point); i += 2)
                                {
                                    turned = concatenateArrays([turned, [
                                                    spline.at[0] + point[i] * x - point[i + 1] * y,
                                                    spline.at[1] + point[i] * y + point[i + 1] * x
                                                ]]);
                                }
                                return turned;
                            })]);
        });
}

function buildSplinePlate(context is Context, id is Id, part is map) returns array
{
    const top = part.thickness;
    const seat = top / 2;
    const holes = concatenateArrays([
                mapArray(part.holes, point => clearanceHole(part, Z_DIRECTION, point, top, 0)),
                mapArray(part.counterbored, point => clearanceHole(part, Z_DIRECTION, point, seat, 0)),
                mapArray(part.tappedHoles, point => tappedHole(Z_DIRECTION, point, top, 0))
            ]);
    const heads = mapArray(part.counterbored, point => cylinder(Z_DIRECTION, point, 0.375, seat, top + OVERRUN));
    buildPiece(context, id, finish(part), [
                [prism(Z_DIRECTION, 0, top, [roundedLoop(part.corners, part.radii)])],
                concatenateArrays([through(holes), heads, splineCuts(part, 0, top)])
            ]);
    return holes;
}

/** A sheet's section bent up Z at each end of its width, `half` out from the middle. */
function channel(half is number, thickness is number, height is number) returns array
{
    // Across Y, a point is [z, x]
    return roundedLoop([
                [0, -half],
                [height, -half],
                [height, thickness - half],
                [thickness, thickness - half],
                [thickness, half - thickness],
                [height, half - thickness],
                [height, half],
                [0, half]
            ], [thickness + BEND, 0, 0, BEND, BEND, 0, 0, thickness + BEND]);
}

/** REV-21-2361: its face lies on the origin, and its feet turn up Z from its bottom edge. */
function buildBentMotorMount(context is Context, id is Id, part is map) returns array
{
    const thickness = part.thickness;
    const bend = 0.0394;
    const bottom = -1;
    const reach = 1;
    const holes = concatenateArrays([
                mapArray(part.holes, point => clearanceHole(part, Z_DIRECTION, point, thickness, 0)),
                // Across Y, a point is [z, x]
                mapArray([-1.5, -1, 1, 1.5], x => clearanceHole(part, Y_DIRECTION, [0.5, x], bottom + thickness, bottom))
            ]);
    // Across X, a point is [y, z]
    const section = roundedLoop([
                    [bottom, 0],
                    [1.24, 0],
                    [1.24, thickness],
                    [bottom + thickness, thickness],
                    [bottom + thickness, reach],
                    [bottom, reach]
                ], [thickness + bend, 0, 0, bend, 0, 0]);
    // Between the feet, and a relief beside each one's bend
    const between = [
            [-0.8055, bottom - OVERRUN],
            [0.8055, bottom - OVERRUN],
            [0.8055, -0.7071],
            [0.6219, -0.6579, 0.7326, -0.612],
            [0.4812, -0.9016],
            [-0.4812, -0.9016],
            [-0.6219, -0.6579],
            [-0.8055, -0.7071, -0.7326, -0.612]
        ];
    const corners = mapArray([-1, 1], side => [
                    [reach + OVERRUN, side * (1.74 + OVERRUN)],
                    [0.75 - OVERRUN, side * (1.74 + OVERRUN)],
                    [reach + OVERRUN, side * (1.49 - OVERRUN)]
                ]);
    const inner = mapArray([-1, 1], side => [
                    [0.75, side * 0.8055],
                    [reach, side * 1.0555],
                    [reach + OVERRUN, side * 1.0555],
                    [reach + OVERRUN, side * (0.8055 - OVERRUN)],
                    [0.75, side * (0.8055 - OVERRUN)]
                ]);
    buildPiece(context, id, finish(part), [
                [prism(X_DIRECTION, -1.74, 1.74, [section])],
                concatenateArrays([
                            through(holes),
                            splineCuts(part, 0, thickness),
                            [
                                prism(Z_DIRECTION, -OVERRUN, reach + OVERRUN, outside(roundedLoop(part.corners, part.radii), 4)),
                                prism(Z_DIRECTION, -OVERRUN, reach + OVERRUN, [between]),
                                prism(Z_DIRECTION, thickness, reach + OVERRUN, [rectangle([-0.8055, bottom - OVERRUN], [0.8055, -0.75])])
                            ],
                            mapArray(concatenateArrays([corners, inner]), loop => prism(Y_DIRECTION, bottom - OVERRUN, bottom + thickness + OVERRUN, [loop]))
                        ])
            ]);
    return holes;
}

/** REV-21-2351: a channel, its cutout's face on the origin and its legs up Z, reaching past it toward -Y. */
function buildOffsetMount(context is Context, id is Id, part is map) returns array
{
    const thickness = part.thickness;
    const half = 1 + thickness;
    const height = 2.8581;
    const first = 0.6181;
    // Across X, a point is [y, z]
    var legHoles = [];
    for (var i, top in [1, 0, -1, -1.5, -2])
    {
        for (var y = top; y >= -2; y -= 0.5)
        {
            legHoles = append(legHoles, [y, first + i * 0.5]);
        }
    }
    const holes = concatenateArrays([
                mapArray(part.holes, point => clearanceHole(part, Z_DIRECTION, point, thickness, 0)),
                bothLegs(part, legHoles, half)
            ]);
    const leg = roundedLoop([
                    [-1.5, 0],
                    [1.24, 0],
                    [1.24, 0.8687],
                    [-1.748, height],
                    [-2.25, height],
                    [-2.5, height - 0.25],
                    [-2.5, 0.51],
                    [-2.25, 0.26],
                    [-1.5, 0.26]
                ], [0, 0, 0, 0, 0, 0, 0, 0, 0.0625]);
    buildPiece(context, id, finish(part), [
                [prism(Y_DIRECTION, -2.5 - OVERRUN, 1.24 + OVERRUN, [channel(half, thickness, height)])],
                concatenateArrays([
                            through(holes),
                            splineCuts(part, 0, thickness),
                            [prism(X_DIRECTION, -half - OVERRUN, half + OVERRUN, outside(leg, 5))]
                        ])
            ]);
    return holes;
}

/** REV-21-2352: a channel, its cutout's face on the origin and its legs up Z, each with a foot turned in under it at -Y. */
function buildParallelMount(context is Context, id is Id, part is map) returns array
{
    const thickness = part.thickness;
    const height = 1.74;
    // Above the face's bends, where the feet start
    const foot = thickness + BEND;
    const inside = 0.0138;
    const holes = concatenateArrays([
                bothLegs(part, [[-0.5, 0.5], [0, 0.5], [0.5, 0.5], [-0.5, 1], [0, 1], [-0.5, 1.5]], 1),
                // Across Y, a point is [z, x]
                concatenateArrays(mapArray([-0.5, 0.5], x => mapArray([0.5, 1, 1.5], z => clearanceHole(part, Y_DIRECTION, [z, x], thickness - 1, -1))))
            ]);
    const leg = [[-1, 0], [1, 0], [1, 0.75], [-0.25, height], [-1, height]];
    const feet = mapArray([-1, 1], side => prism(Z_DIRECTION, foot, height, [roundedLoop(side < 0 ?
                            [[-1, -1], [-0.0625, -1], [-0.0625, thickness - 1], [thickness - 1, thickness - 1], [thickness - 1, -0.5], [-1, -0.5]] :
                            [[1, -0.5], [1 - thickness, -0.5], [1 - thickness, thickness - 1], [0.0625, thickness - 1], [0.0625, -1], [1, -1]],
                        side < 0 ? [thickness + inside, 0, 0, inside, 0, 0] : [0, 0, inside, 0, 0, thickness + inside])]));
    const corners = concatenateArrays(mapArray([-1, 1], side => concatenateArrays([
                            // The feet's
                            mapArray([[foot, 0.4271, -1], [height, height - 0.25, 1]], function(end is array) returns map
                                {
                                    const past = end[0] + end[2] * OVERRUN;
                                    const slant = 0.0625 + abs(end[0] - end[1]);
                                    return prism(Y_DIRECTION, -1 - OVERRUN, thickness - 1 + OVERRUN, [[
                                                    [end[1], side * 0.0625],
                                                    [end[1], 0],
                                                    [past, 0],
                                                    [past, side * slant],
                                                    [end[0], side * slant]
                                                ]]);
                                }),
                            // Where the bends would meet
                            [prism(Z_DIRECTION, -OVERRUN, foot, [[
                                                [side * (1 + OVERRUN), -1 - OVERRUN],
                                                [side * (1 + OVERRUN), OVERRUN - 0.691],
                                                [side * (0.691 - OVERRUN), -1 - OVERRUN]
                                            ]]),
                                prism(Z_DIRECTION, foot, height + OVERRUN, [roundingCut([side * (1 - thickness - inside), thickness + inside - 1], [side, -1], thickness + inside)])]
                        ])));
    buildPiece(context, id, finish(part), [
                concatenateArrays([[prism(Y_DIRECTION, -1, 1, [channel(1, thickness, height)])], feet]),
                concatenateArrays([
                            through(holes),
                            splineCuts(part, 0, thickness),
                            corners,
                            [prism(X_DIRECTION, -1 - OVERRUN, 1 + OVERRUN, outside(leg, 4))]
                        ])
            ]);
    return holes;
}

/** The same holes, each [y, z], through both legs of a channel `half` out, their screws' heads outside. */
function bothLegs(part is map, points is array, half is number) returns array
{
    return concatenateArrays(mapArray([-1, 1], side => mapArray(points, point => clearanceHole(part, X_DIRECTION, point, side * half, side * (half - part.thickness)))));
}

/** REV-21-2750: its cutout is on the origin, half its thickness either side, and its feet's holes run along Y. */
function buildPillowBlock(context is Context, id is Id, part is map) returns array
{
    const half = part.thickness / 2;
    const radius = 0.8125;
    // Across Y, a point is [z, x]
    const holes = mapArray([-1, 1], x => clearanceHole(part, Y_DIRECTION, [0, x], -0.75, -1));
    const outline = concatenateArrays([
                roundedLoop([[-1.1875, -1], [-0.5, -1], [-0.5, -0.75], [0.5, -0.75], [0.5, -1], [1.1875, -1], [1.1875, -0.75], [radius, -0.75]],
                    [0, 0.125, 0.125, 0.125, 0.125, 0, 0, 0]),
                [
                    [radius, 0],
                    [0.3381, 0.7388, 0.6842, 0.4382],
                    // Rounded into its flat top
                    [0.2864, 0.75, 0.3128, 0.7472],
                    [-0.2864, 0.75],
                    [-0.3381, 0.7388, -0.3128, 0.7472],
                    [-radius, 0, -0.6842, 0.4382],
                    [-radius, -0.75],
                    [-1.1875, -0.75]
                ]
            ]);
    const corners = concatenateArrays(mapArray([-1, 1], x => mapArray([-1, 1], z => prism(Y_DIRECTION, -1 - OVERRUN, -0.75 + OVERRUN, [[
                                [z * (half + OVERRUN), x * (1.0625 - OVERRUN)],
                                [z * (half + OVERRUN), x * (1.1875 + OVERRUN)],
                                [z * (half - 0.125 - OVERRUN), x * (1.1875 + OVERRUN)]
                            ]]))));
    buildPiece(context, id, finish(part), [
                [prism(Z_DIRECTION, -half, half, [outline])],
                concatenateArrays([through(holes), splineCuts(part, -half, half), corners])
            ]);
    const face = coordSystem(vector(0, 0, half) * inch, X_DIRECTION, Z_DIRECTION);
    const beside = vector(-0.7, -0.7, half) * inch;
    printFlat(context, id + "label", qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), beside, PillowBlock::BLOB_DATA, PILLOW_BLOCK_LABEL, face);
    return holes;
}

/** A slot `width` across along an arc about the origin, its ends round. */
function arcSlot(slot is map, width is number) returns array
{
    const at = function(radius is number, angle is ValueWithUnits) returns array
        {
            return [radius * cos(angle), radius * sin(angle)];
        };
    const from = slot.from * degree;
    const to = slot.to * degree;
    const middle = (from + to) / 2;
    const inner = slot.radius - width / 2;
    const outer = slot.radius + width / 2;
    // Past an end's center, along the arc's tangent
    const end = function(angle is ValueWithUnits, side is number) returns array
        {
            const center = at(slot.radius, angle);
            return [center[0] - side * sin(angle) * width / 2, center[1] + side * cos(angle) * width / 2];
        };
    return [
            concatenateArrays([at(outer, from), end(from, -1)]),
            concatenateArrays([at(outer, to), at(outer, middle)]),
            concatenateArrays([at(inner, to), end(to, 1)]),
            concatenateArrays([at(inner, from), at(inner, middle)])
        ];
}

/** A strip bent square, each leg's end round about its hole. */
function buildBent(context is Context, id is Id, bracket is map) returns array
{
    const bent = bracket.bent;
    const half = bent.width / 2;
    const reach = bent.holeAt + half;
    const holes = [
            clearanceHole(bracket, Z_DIRECTION, [bent.holeAt, 0], bent.thickness, 0),
            // Across X, a point is [y, z]
            clearanceHole(bracket, X_DIRECTION, [0, bent.holeAt], bent.thickness, 0)
        ];
    const section = roundedLoop([
                    [0, 0],
                    // Across Y, a point is [z, x]
                    [reach, 0],
                    [reach, bent.thickness],
                    [bent.thickness, bent.thickness],
                    [bent.thickness, reach],
                    [0, reach]
                ], [bent.bend, 0, 0, bent.bend - bent.thickness, 0, 0]);
    // Past each leg's round end, a corner on either side
    const ends = function(axis is Vector, x is function) returns array
        {
            return mapArray([-1, 1], function(side is number) returns map
                {
                    return prism(axis, -OVERRUN, bent.thickness + OVERRUN, [mapArray([
                                        [bent.holeAt, side * half],
                                        [reach + OVERRUN, side * half],
                                        [reach + OVERRUN, 0],
                                        [reach, 0],
                                        [bent.holeAt, side * half, bent.holeAt + half * sqrt(0.5), side * half * sqrt(0.5)]
                                    ], x)]);
                });
        };
    buildPiece(context, id, LIGHT_GRAY, [
                [prism(Y_DIRECTION, -half, half, [section])],
                concatenateArrays([
                            through(holes),
                            ends(Z_DIRECTION, point => point),
                            ends(X_DIRECTION, point => size(point) == 4 ? [point[1], point[0], point[3], point[2]] : [point[1], point[0]])
                        ])
            ]);
    return holes;
}

/** WCP-1576: a long angle, one leg taking a row of #10 screws and the other its bumpers' pegs. */
function buildConeMount(context is Context, id is Id, bracket is map) returns array
{
    const half = 3;
    const thickness = 0.0984;
    const inside = 0.03;
    // The screws' leg, up Z, and the pegs', along X
    const up = 1.25;
    const along = 1.125;
    // Across X, a point is [y, z], and across Y, [z, x]
    const holes = mapArray(range(-5, 5), i => clearanceHole(bracket, X_DIRECTION, [i * 0.5, up - 0.5], thickness, 0));
    const pegs = mapArray([-2, 0, 2], y => cylinder(Z_DIRECTION, [along - 0.5, y], 0.56, -OVERRUN, thickness + OVERRUN));
    const section = roundedLoop([
                    [0, 0],
                    [up, 0],
                    [up, thickness],
                    [thickness, thickness],
                    [thickness, along],
                    [0, along]
                ], [inside + thickness, 0, 0, inside, 0, 0]);
    const radius = 0.25;
    const corners = concatenateArrays(mapArray([-1, 1], side => [
                        prism(X_DIRECTION, -OVERRUN, thickness + OVERRUN, [roundingCut([side * (half - radius), up - radius], [side, 1], radius)]),
                        prism(Z_DIRECTION, -OVERRUN, thickness + OVERRUN, [roundingCut([along - radius, side * (half - radius)], [1, side], radius)])
                    ]));
    buildPiece(context, id, LIGHT_GRAY, [[prism(Y_DIRECTION, -half, half, [section])], concatenateArrays([through(holes), pegs, corners])]);
    return holes;
}

/** REV-21-1203: extruded, its web hollow, with room for the screws' heads through it. */
function buildInsideCorner(context is Context, id is Id, bracket is map) returns array
{
    const half = 0.5;
    const thickness = 0.25;
    const holes = concatenateArrays(mapArray([0.5, 1.5], function(from is number) returns array
                {
                    // Under the web, its legs are thinner
                    const top = from < 1 ? 0.1875 : thickness;
                    return [clearanceHole(bracket, Z_DIRECTION, [from, 0], top, 0), clearanceHole(bracket, X_DIRECTION, [0, from], top, 0)];
                }));
    const outline = roundedLoop([
                    [0, 0],
                    [2, 0],
                    [2, 0.1838],
                    [1.9338, thickness],
                    [1.125, thickness],
                    [thickness, 1.125],
                    [thickness, 1.9338],
                    [0.1838, 2],
                    [0, 2]
                ], [0.125, 0, 0.0313, 0.0313, 0.0625, 0.0625, 0.0313, 0.0313, 0]);
    const hollow = roundedLoop([[0.1875, 0.1875], [1.0107, 0.1875], [0.1875, 1.0107]], [0.125, 0.0625, 0.0625]);
    buildPiece(context, id, LIGHT_GRAY, [[prism(Y_DIRECTION, -half, half, [outline, hollow])], through(holes)]);
    cutHeadRoom(context, id);
    return holes;
}

/** Cuts a slot square through the web, which its own two crossing round cuts nearly fill: one reaches each inner screw. */
function cutHeadRoom(context is Context, id is Id)
{
    const across = normalize(vector(1, 0, 1));
    const sketch = newSketchOnPlane(context, id + "headSketch", { "sketchPlane" : plane(vector(0.595, 0, 0.595) * inch, across, Y_DIRECTION) });
    const radius = 0.25;
    const center = 0.3015;
    for (var side in [-1, 1])
    {
        skArc(sketch, "end" ~ side, {
                    "start" : vector(-radius, side * center) * inch,
                    "mid" : vector(0, side * (center + radius)) * inch,
                    "end" : vector(radius, side * center) * inch
                });
        skLineSegment(sketch, "side" ~ side, { "start" : vector(side * radius, -center) * inch, "end" : vector(side * radius, center) * inch });
    }
    skSolve(sketch);
    const bracket = qUnion(evaluateQuery(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID)));
    opExtrude(context, id + "headRoom", {
                "entities" : qSketchRegion(id + "headSketch"),
                "direction" : across,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 0.2 * inch
            });
    subtract(context, id + "headCut", bracket, qCreatedBy(id + "headRoom", EntityType.BODY));
}

// How far a cut runs past what it cuts, in inches
const OVERRUN = 0.05;

// A sheet's inside bend radius on REV's MAXSpline brackets, in inches
const BEND = 0.0591;
