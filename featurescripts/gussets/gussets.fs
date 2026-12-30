FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "gussets/gussetTables.gen.fs", version : "");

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
        "Feature Type Description" : "A flat plate that mounts a motor on box tube." ~ CREDIT }
export const libraryMotorPlate = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GussetVendor;
    }
    {
        const motorPlate = chosenPart(MOTOR_PLATES, definition, ["vendor"]);
        var holes = mapArray(motorPlate.holes, point => clearanceHole(motorPlate, Z_DIRECTION, point, motorPlate.thickness, 0));
        for (var each in motorPlate.metricHoles)
        {
            holes = concatenateArrays([holes, mapArray(each.at, point => clearanceHole(each, Z_DIRECTION, point, motorPlate.thickness, 0))]);
        }
        const open = mapArray(motorPlate.openHoles.at, point => cylinder(Z_DIRECTION, point, motorPlate.openHoles.hole, 0, motorPlate.thickness));
        const center = cylinder(Z_DIRECTION, [0, 0], motorPlate.center, -OVERRUN, motorPlate.thickness + OVERRUN);
        buildPiece(context, id + "piece", LIGHT_GRAY, [
                    [prism(Z_DIRECTION, 0, motorPlate.thickness, [roundedLoop(motorPlate.corners, motorPlate.radii)])],
                    append(through(concatenateArrays([holes, open])), center)
                ]);
        finishPart(context, id, motorPlate, holes);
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
    setPartProperties(context, body, part, material, LIGHT_GRAY);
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
