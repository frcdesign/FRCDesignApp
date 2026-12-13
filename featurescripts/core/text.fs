FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");

export enum TextSize
{
    annotation { "Name" : "Tiny" }
    TINY,
    annotation { "Name" : "Small" }
    SMALL,
    annotation { "Name" : "Medium" }
    MEDIUM,
    annotation { "Name" : "Large" }
    LARGE
}

export predicate textPredicate(definition is map)
{
    annotation { "Name" : "Text size", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"], "Default" : TextSize.MEDIUM }
    definition.textSize is TextSize;

    annotation { "Name" : "Bold text", "UIHint" : "REMEMBER_PREVIOUS_VALUE", "Default" : true }
    definition.boldText is boolean;
}

export function getTextHeight(definition is map) returns ValueWithUnits
{
    return switch (definition.textSize) {
                TextSize.TINY : 2.5 * millimeter,
                TextSize.SMALL : 3 * millimeter,
                TextSize.MEDIUM : 4 * millimeter,
                TextSize.LARGE : 5 * millimeter
            };
}

export function getTextDepth(definition is map) returns ValueWithUnits
{
    return switch (definition.textSize) {
                TextSize.TINY : 0.5 * millimeter,
                TextSize.SMALL : 0.75 * millimeter,
                TextSize.MEDIUM : 1 * millimeter,
                TextSize.LARGE : 1 * millimeter
            };
}

/**
 * @param id : @autocomplete `id + "text"`
 * @param definition {{
 *          @field text {string} :
 *          @field bold {boolean} : @optional
 *                  Defaults to `false`.
 *          @field height {ValueWithUnits} :
 *          @field plane {Plane} :
 *          @field mirrorHorizontal {boolean} : @optional
 *          @field mirrorVertical {boolean} : @optional
 * }}
 *
 * @returns {Query} : A query for the sketch regions.
 */
export const opText = function(context is Context, id is Id, definition is map) returns Query
    {
        definition = mergeMaps({ "mirrorHorizontal" : false, "mirrorVertical" : false, "bold" : false }, definition);

        const fontName = "OpenSans-" ~ (definition.bold ? "Bold" : "Regular") ~ ".ttf";

        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skText(sketch, "text", {
                    "text" : definition.text,
                    "fontName" : fontName,
                    "firstCorner" : vector(0 * meter, definition.height / 2),
                    "secondCorner" : vector(1 * meter, -definition.height / 2),
                    "mirrorHorizontal" : definition.mirrorHorizontal,
                    "mirrorVertical" : definition.mirrorVertical
                });
        skSolve(sketch);

        const topEdge = qCreatedBy(id + "sketch", EntityType.EDGE)->qConstructionFilter(ConstructionObject.YES)->qNthElement(1);
        const width = evLength(context, { "entities" : topEdge });
        const centerVector = vector(-width / 2, 0 * meter, 0 * meter);

        cleanup(context, id + "delete", qCreatedBy(id + "sketch", EntityType.BODY)->qConstructionFilter(ConstructionObject.YES));

        // For some reason, inner faces get lost without a tracking query
        const faces = startTracking(context, qSketchRegion(id + "sketch", true));

        opTransform(context, id + "transform", {
                    "bodies" : qCreatedBy(id + "sketch", EntityType.BODY),
                    "transform" : toWorld(definition.plane->coordSystem()) * transform(centerVector)
                });

        return faces;
    };

/**
 * Sketches `text` round a circle of `radius` about Z, at height `z`, centered at `angle` (from +X, counterclockwise),
 * reading clockwise with the tops of its letters outward, each letter `height` tall about the circle. Returns its
 * regions, or nothing where no text can be drawn.
 */
export function arcText(context is Context, id is Id, text is string, radius is ValueWithUnits, height is ValueWithUnits, z is ValueWithUnits,
    angle is ValueWithUnits) returns Query
{
    return arcTextFacing(context, id, text, radius, height, z, angle, Z_DIRECTION);
}

/**
 * `arcText`, read from the side `normal` (along Z or against it) points to: against Z, it reads clockwise seen from
 * below.
 */
export function arcTextFacing(context is Context, id is Id, text is string, radius is ValueWithUnits, height is ValueWithUnits,
    z is ValueWithUnits, angle is ValueWithUnits, normal is Vector) returns Query
{
    return arcTextLaidOut(context, id, arcTextLayout(context, id + "layout", text, height), radius, z, angle, normal);
}

/**
 * How `text` is laid out round a circle, `height` tall: each of its characters and its width, as Onshape lays it out
 * alone (a space's, what it adds between two letters), and their sum. A character with no glyph is left out. Measure
 * it once for text drawn more than once (`arcTextLaidOut`).
 *
 * @returns {{
 *      @field characters {array} : Each character drawn, and its width: `{ "character", "width" }`.
 *      @field width {ValueWithUnits} : Their widths' sum.
 *      @field height {ValueWithUnits}
 * }}
 */
export function arcTextLayout(context is Context, id is Id, text is string, height is ValueWithUnits) returns map
{
    var widths = {};
    var characters = [];
    var total = 0 * meter;
    for (var i, character in splitIntoCharacters(text))
    {
        if (widths[character] == undefined)
        {
            widths[character] = character == " "
                ? spaceWidth(context, id + ("space" ~ i), height)
                : textWidth(context, id + ("width" ~ i), character, height);
            // A character with no glyph is measured as nothing, once
            widths[character] = widths[character] ?? 0 * meter;
        }
        if (widths[character] > 0 * meter)
        {
            characters = append(characters, { "character" : character, "width" : widths[character] });
            total += widths[character];
        }
    }
    return { "characters" : characters, "width" : total, "height" : height };
}

/**
 * Sketches text laid out by `arcTextLayout` round a circle of `radius` about Z, at height `z`, centered at `angle`, as
 * `arcTextFacing` does. Returns its regions, or nothing where it has none.
 */
export function arcTextLaidOut(context is Context, id is Id, layout is map, radius is ValueWithUnits, z is ValueWithUnits, angle is ValueWithUnits,
    normal is Vector) returns Query
{
    // Seen from below, clockwise runs the other way round Z
    const side = dot(normal, Z_DIRECTION) > 0 ? 1 : -1;
    var regions = [];
    var along = 0 * meter;
    for (var i, drawn in layout.characters)
    {
        const width = drawn.width;
        if (drawn.character != " ")
        {
            const at = angle + side * (layout.width / 2 - along - width / 2) / radius * radian;
            const outward = vector(cos(at), sin(at), 0);
            // Sketched where it goes, its middle on the circle, so it needs no transform (nor, to keep its inner faces
            // through one, tracking, which the evaluator can't do)
            const sketchId = id + ("letter" ~ i);
            const sketch = newSketchOnPlane(context, sketchId, {
                        "sketchPlane" : plane(vector(0 * meter, 0 * meter, z) + outward * radius, normal, cross(outward, normal))
                    });
            skText(sketch, "text", {
                        "text" : drawn.character,
                        "fontName" : "OpenSans-Regular.ttf",
                        "firstCorner" : vector(-width / 2, layout.height / 2),
                        "secondCorner" : vector(1 * meter - width / 2, -layout.height / 2)
                    });
            skSolve(sketch);
            cleanup(context, sketchId + "deleteBox", qCreatedBy(sketchId, EntityType.BODY)->qConstructionFilter(ConstructionObject.YES));
            regions = append(regions, qSketchRegion(sketchId, true));
        }
        along += width;
    }
    return qUnion(regions);
}

/**
 * A space's width, `height` tall: kerning aside, what it adds between two letters.
 */
function spaceWidth(context is Context, id is Id, height is ValueWithUnits)
{
    const spaced = textWidth(context, id + "spaced", "T T", height);
    const unspaced = textWidth(context, id + "unspaced", "TT", height);
    return spaced == undefined || unspaced == undefined ? undefined : spaced - unspaced;
}

/**
 * How wide `text` is, `height` tall, as Onshape lays it out; or `undefined` where no text can be drawn.
 */
function textWidth(context is Context, id is Id, text is string, height is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : XY_PLANE });
    skText(sketch, "text", {
                "text" : text,
                "fontName" : "OpenSans-Regular.ttf",
                "firstCorner" : vector(0 * meter, height / 2),
                "secondCorner" : vector(1 * meter, -height / 2)
            });
    skSolve(sketch);
    const top = textBox(id);
    const width = isQueryEmpty(context, top) ? undefined : evLength(context, { "entities" : top });
    cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY));
    return width;
}

/**
 * The top of the box Onshape lays a sketch's text out in: as wide as the text.
 */
function textBox(sketchId is Id) returns Query
{
    return qCreatedBy(sketchId, EntityType.EDGE)->qConstructionFilter(ConstructionObject.YES)->qNthElement(1);
}
