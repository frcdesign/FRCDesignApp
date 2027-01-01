FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "spacers/spacerTables.gen.fs", version : "");

/**
 * Spacers, standoffs and motor spacers, generated for FRCDesignApp, each in a Part Studio whose configuration sets every parameter and
 * offers only what's sold (see spacerTables.ts).
 *
 * Each is one part, from the origin up along Z.
 */
annotation { "Feature Type Name" : "Spacer",
        "Feature Type Description" : "A round spacer for a screw." ~ CREDIT }
export const librarySpacer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpacerVendor;

        annotation { "Name" : "Screw", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.screw is SpacerScrew;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is SpacerMaterial;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is ScrewSpacerOutside;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is ScrewSpacerLength;
    }
    {
        const chosen = chosenPart(SPACERS, definition, ["vendor", "screw", "material", "outside", "length"]);
        const spacer = chosen.made;
        // A shoulder spacer's flange is at its bottom
        const flange = spacer.flange == undefined ? [] : [
                vector(spacer.flange.diameter / 2, 0 * meter),
                vector(spacer.flange.diameter / 2, spacer.flange.thickness)
            ];
        const body = revolvePolygon(context, id + "spacer", concatenateArrays([
                        [vector(spacer.bore / 2, 0 * meter)],
                        flange,
                        [vector(spacer.outside / 2, spacer.flange == undefined ? 0 * meter : spacer.flange.thickness),
                        vector(spacer.outside / 2, spacer.length),
                        vector(spacer.bore / 2, spacer.length)]
                    ]), concatenateArrays([["bottom"], spacer.flange == undefined ? [] : ["flange", "flangeTop"], ["outside", "top", "bore"]]));
        markHolesAt(context, id + "mark", body, [{ "start" : WORLD_ORIGIN, "direction" : Z_DIRECTION, "length" : spacer.length }], {
                    "holeDiameter" : spacer.bore,
                    "size" : { SpacerScrew.NO_10 : "#10", SpacerScrew.QUARTER : "1/4", SpacerScrew.THREE_EIGHTHS : "3/8", SpacerScrew.HALF : "1/2" }[chosen.definition.screw]
                });
        finishPart(context, id, body, spacer);
    });

annotation { "Feature Type Name" : "Standoff",
        "Feature Type Description" : "A standoff with a #10-32 thread in each end." ~ CREDIT }
export const libraryStandoff = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpacerVendor;

        annotation { "Name" : "Shape", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.shape is StandoffShape;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is StandoffOutside;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is StandoffLength;
    }
    {
        const chosen = chosenPart(STANDOFFS, definition, ["vendor", "shape", "outside", "length"]);
        const standoff = chosen.made;
        const body = buildOutside(context, id + "standoff", standoff, chosen.definition.shape);
        const bottom = { "start" : WORLD_ORIGIN, "direction" : Z_DIRECTION };
        const holes = standoff.threadDepth == undefined ?
            [mergeMaps(bottom, { "length" : standoff.length })] :
            [
                mergeMaps(bottom, { "length" : standoff.threadDepth, "blind" : true }),
                { "start" : standoff.length * Z_DIRECTION, "direction" : -Z_DIRECTION, "length" : standoff.threadDepth, "blind" : true }
            ];
        subtract(context, id + "cut", body, revolvePolygons(context, id + "holes", holeProfiles(standoff)));
        markHolesAt(context, id + "mark", body, holes, TAPPED_HOLE_10_32);
        finishPart(context, id, body, standoff);
    });

annotation { "Feature Type Name" : "Motor spacer",
        "Feature Type Description" : "A spacer that holds a motor off what it's screwed to." ~ CREDIT }
export const libraryMotorSpacer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpacerVendor;

        annotation { "Name" : "Bolt circle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.boltCircle is MotorSpacerPattern;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is MotorSpacerLength;
    }
    {
        const spacer = chosenPart(MOTOR_SPACERS, definition, ["vendor", "boltCircle", "length"]).made;
        if (spacer.shape != undefined)
        {
            buildRoundMotorSpacer(context, id, spacer, spacer.shape);
            return;
        }
        // The posts are at each end of the half ring and its middle, as wide as it is
        const at = degrees => spacer.boltRadius * vector(cos(degrees * degree), sin(degrees * degree));
        const postRadius = spacer.outside / 2 - spacer.boltRadius;
        const innerRadius = spacer.boltRadius - postRadius;

        const plateSketch = newSketchOnPlane(context, id + "plateSketch", { "sketchPlane" : XY_PLANE });
        const arc = function(name is string, center is Vector, radius is ValueWithUnits, start is ValueWithUnits, turn is ValueWithUnits)
            {
                const point = angle => center + radius * vector(cos(angle), sin(angle));
                skArc(plateSketch, name, { "start" : point(start), "mid" : point(start + turn / 2), "end" : point(start + turn) });
            };
        const center = vector(0, 0) * meter;
        arc("outside", center, spacer.outside / 2, 180 * degree, 180 * degree);
        arc("inside", center, innerRadius, 180 * degree, 180 * degree);
        arc("rightEnd", at(0), postRadius, 0 * degree, 180 * degree);
        arc("leftEnd", at(180), postRadius, 0 * degree, 180 * degree);
        skSolve(plateSketch);
        opExtrude(context, id + "plate", {
                    "entities" : qSketchRegion(id + "plateSketch"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : MOTOR_SPACER_PLATE
                });
        const body = qCreatedBy(id + "plate", EntityType.BODY);

        const posts = [180, 270, 360];
        extrudeCircles(context, id + "posts", mapArray(posts, at), postRadius - POST_INSET, MOTOR_SPACER_PLATE / 2, spacer.length);
        opBoolean(context, id + "union", {
                    "tools" : qUnion(body, qCreatedBy(id + "posts", EntityType.BODY)->qBodyType(BodyType.SOLID)),
                    "operationType" : BooleanOperationType.UNION
                });
        const angles = definition.boltCircle == MotorSpacerPattern.KRAKEN_X44 ? [180, 210, 240, 270, 300, 330, 360] : [180, 210, 225, 240, 270, 300, 315, 330, 360];
        extrudeCircles(context, id + "holes", mapArray(angles, at), spacer.bore / 2, -OVERRUN, spacer.length + OVERRUN);
        subtract(context, id + "cut", body, qCreatedBy(id + "holes", EntityType.BODY)->qBodyType(BodyType.SOLID));

        const marks = mapArray(angles, function(angle is number) returns map
            {
                const point = at(angle);
                return { "start" : vector(point[0], point[1], 0 * meter), "direction" : Z_DIRECTION, "length" : isIn(angle, posts) ? spacer.length : MOTOR_SPACER_PLATE };
            });
        markHolesAt(context, id + "mark", body, marks, { "holeDiameter" : spacer.bore, "size" : "#10" });
        finishPart(context, id, body, spacer);
    });

const MOTOR_SPACER_PLATE = 0.125 * inch;
// fs check: ignore small-constant: keeps a post's side off the plate's edges, which it would only just touch
const POST_INSET = 0.001 * inch;

/** A motor spacer turned or cut to an outline, with its pockets and holes cut from it. */
function buildRoundMotorSpacer(context is Context, id is Id, spacer is map, shape is map)
{
    const overrun = OVERRUN / inch;
    const top = spacer.length / inch;
    const holeDiameter = spacer.bore / inch;
    var solids = [turned([0, 0, 0], Z_DIRECTION, shape.profile)];
    var cuts = [];
    if (shape.outline != undefined)
    {
        solids = append(solids, prism(Z_DIRECTION, 0, top, [shape.outline.loop]));
        cuts = [cylinder(Z_DIRECTION, [0, 0], shape.outline.bore, -1, 1)];
    }
    for (var pocket in shape.pockets)
    {
        for (var turn in pocket.turns)
        {
            cuts = append(cuts, prism(Z_DIRECTION, pocket.from, pocket.to, [turnLoop(pocket.loop, turn)]));
        }
    }
    const holes = mapArray(shape.holes, center => cylinder(Z_DIRECTION, [center[0], center[1]], holeDiameter, -overrun, top + overrun));
    buildPiece(context, id + "piece", BLACK, [solids, concatenateArrays([cuts, holes])]);
    const body = qCreatedBy(id + "piece", EntityType.BODY)->qBodyType(BodyType.SOLID);
    markHolesAt(context, id + "mark", body, mapArray(shape.holes, function(center is array) returns map
                {
                    return { "start" : vector(center[0], center[1], 0) * inch, "direction" : Z_DIRECTION, "length" : (size(center) == 3 ? center[2] : top) * inch };
                }), { "holeDiameter" : spacer.bore, "size" : "#10" });
    finishPart(context, id, body, spacer);
}

/** A loop turned `degrees` about the origin, each of its points one or two pairs. */
function turnLoop(loop is array, degrees is number) returns array
{
    const x = cos(degrees * degree);
    const y = sin(degrees * degree);
    return mapArray(loop, function(point is array) returns array
        {
            const ends = [point[0] * x - point[1] * y, point[0] * y + point[1] * x];
            return size(point) == 2 ? ends : concatenateArrays([ends, [point[2] * x - point[3] * y, point[2] * y + point[3] * x]]);
        });
}

/** A cylinder along Z at each of `centers`. */
function extrudeCircles(context is Context, id is Id, centers is array, radius is ValueWithUnits, from is ValueWithUnits, to is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(from * Z_DIRECTION, Z_DIRECTION) });
    for (var i, center in centers)
    {
        skCircle(sketch, "circle" ~ i, { "center" : center, "radius" : radius });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : to - from
            });
}

/**
 * What `parameters` pick from `sold`, and the definition with each set to the option it stands for (see
 * `resolveChoices`).
 */
function chosenPart(sold is map, definition is map, parameters is array) returns map
{
    const choices = resolveChoices(sold, definition, parameters);
    if (choices.unmade != undefined)
    {
        throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
    }
    return choices;
}

function finishPart(context is Context, id is Id, body is Query, part is map)
{
    addEndConnectors(context, id, body, 0 * meter, 0 * meter, part.length);
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const finish = switch (part.material) {
                "ALUMINUM" : { "material" : ALUMINUM, "appearance" : part.isBlack != undefined ? BLACK : LIGHT_GRAY },
                "ALUMINUM_7075" : { "material" : ALUMINUM_7075, "appearance" : BLACK },
                "NYLON" : { "material" : NYLON, "appearance" : WHITE },
                "STEEL" : { "material" : STEEL, "appearance" : STEEL_GRAY },
                "BRASS" : { "material" : BRASS, "appearance" : BRASS_YELLOW }
            };
    setPartProperties(context, body, part, finish.material, finish.appearance);
}

/** A standoff before its holes: a hex, a corner of it on X, its corners rounded on some, or a cylinder. */
function buildOutside(context is Context, id is Id, standoff is map, shape is StandoffShape) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    const center = vector(0, 0) * meter;
    var region = qSketchRegion(id + "sketch");
    if (shape == StandoffShape.HEX)
    {
        skRegularPolygon(sketch, "hex", { "center" : center, "firstVertex" : vector(standoff.outside / sqrt(3), 0 * meter), "sides" : 6 });
        if (standoff.roundedDiameter != undefined)
        {
            skCircle(sketch, "rounded", { "center" : center, "radius" : standoff.roundedDiameter / 2 });
            region = region->qContainsPoint(WORLD_ORIGIN);
        }
    }
    else
    {
        skCircle(sketch, "circle", { "center" : center, "radius" : standoff.outside / 2 });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : region,
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : standoff.length
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/** Half the section of a standoff's holes: one right through, or one from each end down to its drill point. */
function holeProfiles(standoff is map) returns array
{
    const radius = TAPPED_HOLE_10_32.holeDiameter / 2;
    if (standoff.threadDepth == undefined)
    {
        return [[
                    vector(0 * meter, -OVERRUN),
                    vector(radius, -OVERRUN),
                    vector(radius, standoff.length + OVERRUN),
                    vector(0 * meter, standoff.length + OVERRUN)
                ]];
    }
    const lower = [
            vector(0 * meter, -OVERRUN),
            vector(radius, -OVERRUN),
            vector(radius, standoff.threadDepth),
            vector(0 * meter, standoff.threadDepth + radius / tan(DRILL_POINT_ANGLE / 2))
        ];
    return [lower, mapArray(lower, point => vector(point[0], standoff.length - point[1]))];
}

// How far a cut runs past what it cuts
const OVERRUN = 0.1 * inch;
const DRILL_POINT_ANGLE = 118 * degree;
