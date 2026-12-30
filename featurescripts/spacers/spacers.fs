FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "spacers/spacerTables.gen.fs", version : "");

/**
 * Spacers and standoffs, generated for FRCDesignApp, each in a Part Studio whose configuration sets every parameter and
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
        const body = revolvePolygons(context, id + "spacer", [[
                        vector(spacer.bore / 2, 0 * meter),
                        vector(spacer.outside / 2, 0 * meter),
                        vector(spacer.outside / 2, spacer.length),
                        vector(spacer.bore / 2, spacer.length)
                    ]]);
        markHolesAt(context, id + "mark", body, [{ "start" : WORLD_ORIGIN, "direction" : Z_DIRECTION, "length" : spacer.length }], {
                    "holeDiameter" : spacer.bore,
                    "size" : chosen.definition.screw == SpacerScrew.NO_10 ? "#10" : "1/4"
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
