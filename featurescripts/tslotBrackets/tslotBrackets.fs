FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "tslotBrackets/tslotBracketTables.gen.fs", version : "");

// 80/20's 10 series brackets, in inches: every one's thickness and holes, and how much narrower it is than its extrusions
const THICKNESS = 0.188;
const HOLE = 0.281;
const NARROWER = 0.125;
const FILLET = 0.125;
// A gusset's opening for the screws' heads: across the bracket, and up its slope, as far as clears its legs. TODO: assumed
const OPENING_WIDTH = 0.5;
const OPENING_LENGTH = 0.75;
// How far a cut runs past what it cuts
const OVERRUN = 0.05;

/**
 * 80/20's corner brackets, generated for FRCDesignApp, in a Part Studio whose configuration sets every parameter and offers
 * only what's sold (see tslotBracketTables.ts).
 *
 * A bracket's outer corner is at the origin, one leg along X and the other up Z.
 */
annotation { "Feature Type Name" : "T-slot bracket",
        "Feature Type Description" : "A bracket that joins T-slot extrusions at a right angle." ~ CREDIT }
export const libraryTSlotBracket = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is TSlotBracketVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bracketType is TSlotBracketType;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is TSlotBracketSize;
    }
    {
        const choices = resolveChoices(TSLOT_BRACKETS, definition, ["vendor", "bracketType", "size"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const bracket = choices.made;
        const isGusset = choices.definition.bracketType == TSlotBracketType.GUSSET;

        const holes = bracketHoles(bracket);
        const half = (bracket.width - NARROWER) / 2;
        const loops = isGusset ? gussetLoops(bracket.legs[0]) : [cornerLoop(bracket.legs)];
        const cuts = mapArray(holes, function(hole)
            {
                hole.from -= OVERRUN;
                hole.to += OVERRUN;
                return hole;
            });
        buildPiece(context, id + "piece", LIGHT_GRAY, [[prism(Y_DIRECTION, -half, half, loops)], cuts]);
        const body = qUnion(evaluateQuery(context, qCreatedBy(id + "piece", EntityType.BODY)->qBodyType(BodyType.SOLID)));
        if (isGusset)
        {
            cutOpenings(context, id + "openings", body, bracket);
        }

        markHoles(context, id + "mark", body, holes);
        opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setPartProperties(context, body, bracket, ALUMINUM_6063, LIGHT_GRAY);
    });

/** `count` places 1 in apart, about 0. */
function columns(count is number) returns array
{
    return mapArray(range(0, count - 1), index => index - (count - 1) / 2);
}

/** A 1/4 in clearance hole through a leg for each inch of it, and of the bracket's width. */
function bracketHoles(bracket is map) returns array
{
    var holes = [];
    for (var leg, length in bracket.legs)
    {
        for (var y in columns(bracket.width))
        {
            for (var i = 0; i < length; i += 1)
            {
                // Across X, a point is [y, z]
                const hole = leg == 0 ? mountingHole(Z_DIRECTION, [i + 0.5, y], HOLE, THICKNESS, 0, undefined) :
                    mountingHole(X_DIRECTION, [y, i + 0.5], HOLE, THICKNESS, 0, undefined);
                holes = append(holes, mergeMaps(hole, { "spec" : { "holeDiameter" : HOLE * inch, "size" : "1/4" } }));
            }
        }
    }
    return holes;
}

/** An L, across Y, where a point is [z, x]: the ends of its legs are round. */
function cornerLoop(legs is array) returns array
{
    const x = legs[0];
    const z = legs[1];
    return roundedLoop([[0, 0], [z, 0], [z, THICKNESS], [THICKNESS, THICKNESS], [THICKNESS, x], [0, x]], [0, 0, THICKNESS, FILLET, THICKNESS, 0]);
}

/** A hollow triangle, across Y, its corners cut short. */
function gussetLoops(leg is number) returns array
{
    const slope = leg - THICKNESS * (sqrt(2) - 1);
    return [
            roundedLoop([[0, 0], [leg, 0], [leg, THICKNESS], [THICKNESS, leg], [0, leg]], [0, 0, THICKNESS, THICKNESS, 0]),
            [[THICKNESS, THICKNESS], [slope - THICKNESS, THICKNESS], [THICKNESS, slope - THICKNESS]]
        ];
}

/** Cuts a slot square through a gusset's slope for each screw along X and the one square to it, its length up the slope. */
function cutOpenings(context is Context, id is Id, body is Query, bracket is map)
{
    const leg = bracket.legs[0];
    const across = normalize(vector(1, 0, 1));
    const up = normalize(vector(1, 0, -1));
    const middle = leg + THICKNESS;
    var openings = [];
    for (var i, y in columns(bracket.width))
    {
        for (var j = 0; j < leg; j += 1)
        {
            const cutId = id + ("opening" ~ i ~ "_" ~ j);
            const offset = j - (leg - 1) / 2;
            // On the slope's outside
            const center = vector(middle / 2 + offset, y, middle / 2 - offset);
            const sketch = newSketchOnPlane(context, cutId + "sketch", { "sketchPlane" : plane((center + across * OVERRUN) * inch, across, up) });
            const end = (OPENING_LENGTH - OPENING_WIDTH) / 2;
            const radius = OPENING_WIDTH / 2;
            for (var side in [-1, 1])
            {
                skArc(sketch, "end" ~ side, {
                            "start" : vector(side * end, -radius) * inch,
                            "mid" : vector(side * (end + radius), 0) * inch,
                            "end" : vector(side * end, radius) * inch
                        });
                skLineSegment(sketch, "side" ~ side, { "start" : vector(-end, side * radius) * inch, "end" : vector(end, side * radius) * inch });
            }
            skSolve(sketch);
            opExtrude(context, cutId + "extrude", {
                        "entities" : qSketchRegion(cutId + "sketch"),
                        "direction" : -across,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : (THICKNESS + OVERRUN + 0.01) * inch
                    });
            openings = append(openings, qCreatedBy(cutId + "extrude", EntityType.BODY));
        }
    }
    subtract(context, id + "cut", body, qUnion(openings));
}
