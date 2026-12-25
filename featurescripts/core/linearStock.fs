FeatureScript 2960;
/**
 * Linear stock, like nut strips and frames: what it is (see `Stock`), how it's placed, along an edge, on a face, between
 * holes, or extruded from a point (see `placeStock`), and what building it takes. It's built by a builder: `buildCutStock` in `core/cutStock.fs`,
 * which extrudes its profile and cuts its holes.
 *
 * A feature using this module:
 * - Adds `programPredicate` at the top, then its part's parameters, then `stockLocationPredicate` and
 *   `tieHolesPredicate`.
 * - Describes its chosen part as a `Stock`, and calls `placeStock` with it and its builder.
 * - Uses `stockManipulatorChange` as its manipulator change function, and calls `stockEditLogic` from its editing
 *   logic.
 *
 * Stock is drawn from its start, which matters since holes are spaced from it: the flip button (or manipulator) chooses
 * which end of the edge, face, or holes (or which way from the point) that is.
 */
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/stockTags.fs", version : "");
import(path : "released/splineProfile/splineProfiles.gen.fs", version : "");
// Exported since features' preconditions use their predicates (and enums) through this module's
export import(path : "core/location.fs", version : "");
export import(path : "core/mounting.fs", version : "");
export import(path : "core/pointManipulator.fs", version : "");
export import(path : "core/program.fs", version : "");
export import(path : "core/stdExtrude.fs", version : "");
export import(path : "onshape/std/mateconnectoraxistype.gen.fs", version : "2960.0");

/**
 * How stock is placed.
 */
export enum StockPlacement
{
    annotation { "Name" : "Edge" }
    EDGE,
    annotation { "Name" : "Face" }
    FACE,
    annotation { "Name" : "Holes" }
    HOLES,
    annotation { "Name" : "Point" }
    POINT
}

export predicate isEdgePlacement(definition is map)
{
    definition.placement == StockPlacement.EDGE;
}

export predicate isFacePlacement(definition is map)
{
    definition.placement == StockPlacement.FACE;
}

export predicate isHolePlacement(definition is map)
{
    definition.placement == StockPlacement.HOLES;
}

export predicate isPointPlacement(definition is map)
{
    definition.placement == StockPlacement.POINT;
}

/**
 * Which side of stock's profile is on a face (see `selectionShift`): its top (the side the face faces), its middle, or
 * its bottom.
 */
export enum SelectionAt
{
    annotation { "Name" : "Top" }
    TOP,
    annotation { "Name" : "Middle" }
    MIDDLE,
    annotation { "Name" : "Bottom" }
    BOTTOM
}

/**
 * The default offset of each end of stock on an edge, when it's turned on. Editing logic may set a better one (see
 * `stockEditLogic`).
 */
const OFFSET_BOUNDS = {
            (meter) : [-500, 0.00635, 500],
            (centimeter) : 0.6,
            (millimeter) : 6,
            (inch) : 0.25,
            (foot) : 0.25 / 12,
            (yard) : 0.25 / 36
        } as LengthBoundSpec;

/**
 * Where stock goes, in a Position group: along an edge, with the offsets of its ends; on a face, as one of its sides,
 * with which of its sides is on the face; between two holes, with which of its sides is on them and the offsets of its
 * ends; or extruded from a point, with the extrude's options (see `isEdgePlacement` and the others). On a face or holes,
 * std's extrude's starting offset moves it off them (see `startingOffset`); the offsets of its ends are in an Ends
 * group of their own, so they aren't taken for it. Then, unless it's extruded from a point, a Trim
 * ends group of faces and parts to trim its ends to (like miters, or coped ends). Either way, `flip` (Flip `<name>`
 * ends, and a flip manipulator) draws it from the other end (see `acrossSign`), and a button rotates it in 90 degree
 * increments. Along an edge or from a point, a nine point manipulator chooses which point of its profile is on the edge
 * or point (see `orientStock`); on a face or holes, a three point manipulator chooses Face at or Holes at. From a point,
 * `oppositeDirection` (Flip primary axis) is the extrude's.
 *
 * @param name : What's placed, e.g. `"nut strip"`.
 */
export predicate stockLocationPredicate(definition is map, name is string)
{
    annotation { "Group Name" : "Position", "Collapsed By Default" : false }
    {
        annotation { "Name" : "Selection type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
        definition.placement is StockPlacement;

        if (isEdgePlacement(definition))
        {
            annotation { "Name" : "Edge to place " ~ name, "Filter" : EntityType.EDGE && GeometryType.LINE, "MaxNumberOfPicks" : 1,
                        "UIHint" : ["UNCONFIGURABLE"] }
            definition.edge is Query;
        }
        else if (isFacePlacement(definition))
        {
            annotation { "Name" : "Face to place " ~ name, "Filter" : EntityType.FACE && GeometryType.PLANE, "MaxNumberOfPicks" : 1,
                        "UIHint" : ["UNCONFIGURABLE"] }
            definition.face is Query;

            annotation { "Name" : "Face at", "Default" : SelectionAt.BOTTOM, "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.faceAt is SelectionAt;
        }
        else if (isHolePlacement(definition))
        {
            annotation { "Name" : "Start hole",
                        "Filter" : (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR,
                        "MaxNumberOfPicks" : 1, "UIHint" : ["UNCONFIGURABLE"] }
            definition.startHole is Query;

            annotation { "Name" : "End hole",
                        "Filter" : (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.VERTEX && SketchObject.YES) || BodyType.MATE_CONNECTOR,
                        "MaxNumberOfPicks" : 1, "UIHint" : ["UNCONFIGURABLE"] }
            definition.endHole is Query;

            annotation { "Name" : "Holes at", "Default" : SelectionAt.BOTTOM, "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
            definition.holesAt is SelectionAt;
        }
        else
        {
            locationPredicate(definition, name);

            annotation { "Name" : "End type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.endBound is StockBoundingType;

            // The extrude's opposite direction, on the row with the rotate button
            annotation { "Name" : "Flip primary axis", "UIHint" : ["OPPOSITE_DIRECTION", "FIRST_IN_ROW"] }
            definition.oppositeDirection is boolean;
        }

        // Shared by every placement, since Onshape doesn't allow declaring a parameter twice (even in different branches)
        secondaryAxisPredicate(definition);

        annotation { "Name" : "Flip " ~ name ~ " ends" }
        definition.flip is boolean;

        ninePointManipulatorPredicate(definition);

        if (isPointPlacement(definition))
        {
            stockBoundsPredicate(definition);
            extrudeDirectionPredicate(definition);
        }
        // Std's extrude's starting offset, declared once for every placement but an edge's: from a point it moves the
        // profile along the extrude, and on a face or holes it moves stock off them, along their normal (see
        // `startingOffset`)
        if (!isEdgePlacement(definition))
        {
            extrudeOffsetPredicate(definition);
        }
        if (isPointPlacement(definition))
        {
            newExtrudeSecondEndPredicate(definition);
        }
        // Along an edge or between holes, its ends' offsets, in a group of their own, apart from the starting offset
        // (which moves it off the holes, not along them)
        if (isEdgePlacement(definition) || isHolePlacement(definition))
        {
            annotation { "Group Name" : "Ends", "Collapsed By Default" : false }
            {
                stockOffsetsPredicate(definition);
            }
        }
    }

    if (!isPointPlacement(definition))
    {
        annotation { "Name" : "Trim " ~ name ~ " ends" }
        definition.trimEnds is boolean;

        annotation { "Group Name" : "Trim " ~ name ~ " ends", "Driving Parameter" : "trimEnds", "Collapsed By Default" : false }
        {
            if (definition.trimEnds)
            {
                annotation { "Name" : "Faces to trim to", "Filter" : (EntityType.FACE && GeometryType.PLANE) || BodyType.MATE_CONNECTOR,
                            "MaxNumberOfPicks" : 2 }
                definition.trimFaces is Query;

                annotation { "Name" : "Parts to trim to", "Filter" : EntityType.BODY && BodyType.SOLID }
                definition.trimBodies is Query;
            }
        }
    }
}

/**
 * The offsets of the ends of stock on edges (and between holes): each moves its end out past the end of the edge (or
 * where it ends between holes, see `holePlacement`), extending it, or in when it's negative; its Opposite direction
 * reverses it, as std's offsets' do (see `edgeOffset`).
 */
export predicate stockOffsetsPredicate(definition is map)
{
    annotation { "Name" : "Start offset", "Column Name" : "Has start offset",
                "UIHint" : ["DISPLAY_SHORT", "FIRST_IN_ROW", "REMEMBER_PREVIOUS_VALUE"] }
    definition.hasStartOffset is boolean;
    if (definition.hasStartOffset)
    {
        annotation { "Name" : "Start offset", "UIHint" : ["DISPLAY_SHORT", "REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.edgeStartOffset, OFFSET_BOUNDS);

        annotation { "Name" : "Opposite direction", "Column Name" : "Start offset opposite direction",
                    "UIHint" : ["OPPOSITE_DIRECTION", "REMEMBER_PREVIOUS_VALUE"] }
        definition.edgeStartOffsetOppositeDirection is boolean;
    }

    annotation { "Name" : "End offset", "Column Name" : "Has end offset",
                "UIHint" : ["DISPLAY_SHORT", "FIRST_IN_ROW", "REMEMBER_PREVIOUS_VALUE"] }
    definition.hasEndOffset is boolean;
    if (definition.hasEndOffset)
    {
        annotation { "Name" : "End offset", "UIHint" : ["DISPLAY_SHORT", "REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.edgeEndOffset, OFFSET_BOUNDS);

        annotation { "Name" : "Opposite direction", "Column Name" : "End offset opposite direction",
                    "UIHint" : ["OPPOSITE_DIRECTION", "REMEMBER_PREVIOUS_VALUE"] }
        definition.edgeEndOffsetOppositeDirection is boolean;
    }
}

/**
 * How far an end of stock on an edge (or between holes) is moved in from the end of the edge (`"Start"` or `"End"`), or
 * out past it when negative: its offset (which moves it out), negated, unless its Opposite direction moves it in; 0
 * without one.
 */
function edgeOffset(definition is map, end is string) returns ValueWithUnits
{
    if (!definition["has" ~ end ~ "Offset"])
    {
        return 0 * meter;
    }
    return definition["edge" ~ end ~ "Offset"] * (definition["edge" ~ end ~ "OffsetOppositeDirection"] ? 1 : -1);
}

// What stock is

/**
 * A length of stock: its profile, the rows of holes along it, and how it's sold. Frames come from frameTables.ts,
 * which documents the fields in more detail; nut strips are made from nutStripTables.ts's entries.
 *
 * @type {{
 *      @field partName {string} : What it's called, after its length, e.g. `"2x1 Tube (WCP, 1/16 in. wall)"`.
 *      @field vendor {string}
 *      @field url {string} : Where to buy it, if no `stock` length fits.
 *      @field appearance {Color}
 *      @field material {Material} : @optional What it's made of; Aluminum - 6061 otherwise.
 *      @field stock {array} : The lengths it's sold in. @seealso [stockFor]
 *      @field width {ValueWithUnits} : The width of its profile, along X.
 *      @field height {ValueWithUnits} : The height of its profile, along Y.
 *      @field profile {array} : @optional A sketch of its profile (a SketchDataArray). Otherwise it's a rectangle:
 *              `solid`, or with walls `wallX` and `wallY` thick, and possibly `open` (a channel), an `angle`, or solid
 *              around a `bore`.
 *      @field holeDiameter {ValueWithUnits} : The diameter of its holes, unless a shape has its own.
 *      @field xRows {array} : Rows of holes through its walls facing X. @seealso [HoleRow]
 *      @field yRows {array} : Rows of holes through its walls facing Y.
 *      @field centerHole {boolean} : @optional Whether a hole `holeDiameter` across runs down its middle (of a `solid`
 *              profile).
 *      @field thread {map} : @optional The thread its holes are tapped with (see `setTappedThroughHoles`), if they are.
 *      @field isFrame {boolean} : @optional Whether it's tagged as a frame, for the std frame features.
 *      @field tieStart {ValueWithUnits} : The position of the first hole which counts for tying holes. @seealso [getTie]
 *      @field tieUnit {ValueWithUnits} : How far apart the holes which count are.
 * }}
 */
export type Stock typecheck canBeStock;

export predicate canBeStock(value)
{
    value is map;
    value.partName is string;
    value.stock is array;
    isLength(value.width);
    isLength(value.height);
    isLength(value.holeDiameter);
    value.xRows is array;
    value.yRows is array;
    isLength(value.tieStart);
    isLength(value.tieUnit);
}

/**
 * A row of holes along stock: a group of `shapes` every `pitch` along it, the first `start` from its start.
 *
 * @type {{
 *      @field start {ValueWithUnits}
 *      @field pitch {ValueWithUnits}
 *      @field shapes {array} : Each is `along` the stock and `offset` across its face from the row's position on the
 *              face's middle: a hole (`holeDiameter` across, unless it has a `diameter`), a `slot` that long along the
 *              stock, or a MAXSpline cutout (`maxSpline`).
 * }}
 */
export type HoleRow typecheck canBeHoleRow;

export predicate canBeHoleRow(value)
{
    value is map;
    isLength(value.start);
    isLength(value.pitch);
    value.shapes is array;
}

/**
 * A row of single holes, as nut strips have.
 */
export function holeRow(start is ValueWithUnits, pitch is ValueWithUnits) returns HoleRow
{
    return { "start" : start, "pitch" : pitch, "shapes" : [{ "along" : 0 * meter, "offset" : 0 * meter }] } as HoleRow;
}

// Tying holes to the end

/**
 * Which holes are tied to the end of stock (see `getTie`).
 */
export enum TieHolesBy
{
    annotation { "Name" : "Half" }
    HALF,
    annotation { "Name" : "Length" }
    LENGTH,
    annotation { "Name" : "Count" }
    COUNT
}

const TIED_HOLE_COUNT_BOUNDS = { (unitless) : [1, 3, 1e3] } as IntegerBoundSpec;

const TIE_LENGTH_BOUNDS = { (meter) : [0, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;

/**
 * Whether to tie holes to the end, and which (see `getTie`), which go at the end of the feature: the half of them
 * nearest the end, those within a length of it, or a number of them. Tied holes can be shown, highlighted while the
 * feature is edited or colored.
 */
export predicate tieHolesPredicate(definition is map)
{
    annotation { "Name" : "Tie holes to end", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.tieHoles is boolean;

    if (definition.tieHoles)
    {
        annotation { "Group Name" : "Tie holes to end", "Collapsed By Default" : false, "Driving Parameter" : "tieHoles" }
        {
            annotation { "Name" : "Tie hole method", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.tieHolesBy is TieHolesBy;

            if (definition.tieHolesBy == TieHolesBy.LENGTH)
            {
                annotation { "Name" : "Length from end", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.tieLength, TIE_LENGTH_BOUNDS);
            }
            else if (definition.tieHolesBy == TieHolesBy.COUNT)
            {
                annotation { "Name" : "Tied holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isInteger(definition.tiedHoleCount, TIED_HOLE_COUNT_BOUNDS);
            }

            annotation { "Name" : "Show tied holes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.showTiedHoles is boolean;

            if (definition.showTiedHoles)
            {
                annotation { "Name" : "Color tied holes", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.colorTiedHoles is boolean;
            }
        }
    }
}

/**
 * Which holes along stock are tied to its end, from a feature's tie holes parameters (see `tieHolesPredicate`).
 *
 * Holes are spaced from the start of stock, every `unit` from `start`, so a part a whole number of units long has the
 * same margin at each end (see `isRegularLength`). Holes keep their identities as the stock's length changes, so things
 * attached to them stay attached; a hole's identity is usually its count from the start, so those near the end move
 * with it. Tying the holes near the end (and those around them) to it gives them identities counted from the end
 * instead (see `buildCutStock`).
 *
 * @param start : The position of the first hole which counts.
 * @param unit : How far apart the holes which count are. Rows may have holes between them.
 * @returns {{
 *      @field by {TieHolesBy} : Which holes are tied, or `undefined` if none are.
 *      @field count {number} : How many holes are tied, by `COUNT`.
 *      @field length {ValueWithUnits} : How far from the end tied holes are, by `LENGTH`.
 *      @field start {ValueWithUnits}
 *      @field unit {ValueWithUnits}
 * }}
 */
export function getTie(definition is map, start is ValueWithUnits, unit is ValueWithUnits) returns map
{
    return {
            "by" : definition.tieHoles ? definition.tieHolesBy : undefined,
            "count" : definition.tiedHoleCount,
            "length" : definition.tieLength,
            "start" : start,
            "unit" : unit
        };
}

/**
 * The first of the `spacings + 1` holes which count on stock `length` long (see `regularSpacings`) which is tied to the
 * end, by its number from the start; `spacings + 1` if none are. The first `before` of them are before its start (see
 * `holePositions`' `lead`), so they aren't counted as half of them.
 */
function firstTiedHole(length is ValueWithUnits, spacings is number, before is number, tie is map) returns number
{
    var first = spacings + 1;
    if (tie.by == TieHolesBy.HALF)
    {
        // The middle hole of an odd number stays with the start
        first = spacings + 1 - floor((spacings + 1 - before) / 2);
    }
    else if (tie.by == TieHolesBy.COUNT)
    {
        first = spacings + 1 - tie.count;
    }
    else if (tie.by == TieHolesBy.LENGTH)
    {
        // Hole k is length - tie.start - k * tie.unit from the end
        const fromStart = (length - tie.start - tie.length) / tie.unit;
        first = ceil(fromStart);
        if (tolerantEquals(fromStart, first - 1))
        {
            first -= 1;
        }
    }
    return min(max(first, 0), spacings + 1);
}

/**
 * How many units fit between the first and last holes which count on stock `length` long, leaving a margin of
 * `tie.start` at each end. Its regular part is `2 * tie.start + spacings * tie.unit` long, and the rest is at its end.
 */
function regularSpacings(length is ValueWithUnits, tie is map) returns number
{
    const spacings = floor((length - 2 * tie.start) / tie.unit);
    // Not one fewer for a length just short of a whole number of units
    return tolerantEquals(length - 2 * tie.start, (spacings + 1) * tie.unit) ? spacings + 1 : spacings;
}

/**
 * The shortest regular length (see `isRegularLength`) at least `length` long: what stock is built as before it's trimmed
 * to `length` (see `buildCutStock`), so a part which isn't a regular length has the holes it would have if it were cut from
 * longer stock, the last of them cut through by its end.
 */
export function regularLength(length is ValueWithUnits, tie is map) returns ValueWithUnits
{
    var spacings = ceil((length - 2 * tie.start) / tie.unit);
    // Not one more for a length just over a whole number of units
    if (tolerantEquals(length - 2 * tie.start, (spacings - 1) * tie.unit))
    {
        spacings -= 1;
    }
    return max(length, 2 * tie.start + max(spacings, 0) * tie.unit);
}

/**
 * Where a row's holes (or groups of them) go along stock `length` long: maps of `position`, and whether it's `tied` to
 * the end (see `getTie`), in order from the start. Holes are laid out on the regular length at least `length` long (see
 * `regularLength`), and those which start before its end are kept, so the last of them may be cut through by the end.
 *
 * Stock between holes with its start moved (see `holePlacement`) is laid out the same way from `lead` before its
 * start, where its pattern of holes starts as it's sold, so its holes stay where they were: `length` is from there, and
 * the holes which don't reach past `lead` are left out, so the first of them may be cut through by its start.
 *
 * @param extent : How far each hole reaches along the stock from its position, e.g. its radius.
 * @param lead : How far before stock's start its holes are laid out from; 0 for most stock.
 */
export function holePositions(row is HoleRow, extent is ValueWithUnits, length is ValueWithUnits, tie is map, lead is ValueWithUnits) returns array
{
    const built = regularLength(length, tie);
    const spacings = regularSpacings(built, tie);
    // The holes which count that are before the start (the lead is less than a pattern's length, so there are few)
    var before = 0;
    while (before <= spacings && tolerantLessThan(tie.start + before * tie.unit, lead))
    {
        before += 1;
    }
    // Holes are tied if they're around the holes which count that are
    const firstTied = firstTiedHole(length, spacings, before, tie);
    var positions = [];
    for (var position = row.start; spacings >= 0 && tolerantLessThanOrEqual(position + extent, built); position += row.pitch)
    {
        if (tolerantLessThanOrEqual(length, position - extent))
        {
            // Wholly past the end
            break;
        }
        if (tolerantLessThanOrEqual(position + extent, lead))
        {
            // Wholly before the start
            continue;
        }
        const spacing = round((position - tie.start) / tie.unit);
        positions = append(positions, { "position" : position, "tied" : spacing >= firstTied });
    }
    return positions;
}

/**
 * How far stock's whole pattern of holes takes to repeat: the shortest length every row's pitch, and the unit of the
 * holes which count (see `getTie`), go into a whole number of times, e.g. 1/2 in. for a nut strip whose rows' holes are
 * 1/2 in. apart, alternating every 1/4 in. Stock from the start of a pattern has its holes where stock any whole number
 * of patterns longer does. Throws if the pitches have no common multiple of up to 100 of the longest.
 */
export function holePatternPeriod(stock is Stock) returns ValueWithUnits
{
    var pitches = [stock.tieUnit];
    for (var row in concatenateArrays([stock.xRows, stock.yRows]))
    {
        pitches = append(pitches, row.pitch);
    }
    var longest = stock.tieUnit;
    for (var pitch in pitches)
    {
        longest = max(longest, pitch);
    }
    for (var count = 1; count <= 100; count += 1)
    {
        const period = count * longest;
        var whole = true;
        for (var pitch in pitches)
        {
            whole = whole && tolerantEquals(period, round(period / pitch) * pitch);
        }
        if (whole)
        {
            return period;
        }
    }
    throw regenError("The holes' pattern doesn't repeat.");
}

/**
 * `value` less the multiple of `step` which leaves it at least 0 and less than `step`.
 */
export function positiveRemainder(value is ValueWithUnits, step is ValueWithUnits) returns ValueWithUnits
{
    const remainder = value - floor(value / step) * step;
    return tolerantEquals(remainder, step) ? 0 * meter : remainder;
}

/**
 * Whether stock `length` long is a whole number of hole spacings long (see `getTie`), so the margin after its last hole
 * which counts is the same as the one before its first. Otherwise, the extra length is at its end, where the pattern
 * of holes carries on, cut through by the end (see `regularLength`).
 */
export function isRegularLength(length is ValueWithUnits, tie is map) returns boolean
{
    return tolerantLessThanOrEqual(length - 2 * tie.start - max(regularSpacings(length, tie), 0) * tie.unit, 0 * meter);
}

// Building

/** The radius of the MAXSpline cutouts of MAXTube with MAX Pattern: its teeth's tips (see splineProfiles.ts). */
const MAX_SPLINE_RADIUS = 17.45 * millimeter;

/**
 * How far a row's shape (see `HoleRow`) reaches from its center across the stock: its radius.
 */
function shapeRadius(shape is map, holeDiameter is ValueWithUnits) returns ValueWithUnits
{
    return (shape.maxSpline ?? false) ? MAX_SPLINE_RADIUS : (shape.diameter ?? holeDiameter) / 2;
}

/**
 * Sketches a rectangle with sides along the sketch's X and Y, between two corners, as four lines named `id` and `.low`,
 * `.high`, `.start`, and `.end`: as `skRectangle` sketches it, but without its constraints, which take solving.
 */
function sketchRectangle(sketch is Sketch, id is string, low is Vector, high is Vector)
{
    skLineSegment(sketch, id ~ ".low", { "start" : low, "end" : vector(high[0], low[1]) });
    skLineSegment(sketch, id ~ ".end", { "start" : vector(high[0], low[1]), "end" : high });
    skLineSegment(sketch, id ~ ".high", { "start" : high, "end" : vector(low[0], high[1]) });
    skLineSegment(sketch, id ~ ".start", { "start" : vector(low[0], high[1]), "end" : low });
}

/**
 * Cuts away the part of `body` beyond `cut`, in `direction` (which way is out of the body, for either way the plane
 * faces), with a block `reach` across. Returns the face the cut leaves.
 */
export function trimBeyond(context is Context, id is Id, body is Query, cut is Plane, direction is Vector, reach is ValueWithUnits) returns Query
{
    const outward = dot(cut.normal, direction) > 0 ? cut.normal : -cut.normal;
    const sketchPlane = plane(cut.origin, outward);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    sketchRectangle(sketch, "block", vector(-reach, -reach), vector(reach, reach));
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : outward,
                "endBound" : BoundingType.BLIND,
                "endDepth" : reach
            });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    // The boolean makes the face the cut leaves, not the tool
    return qCreatedBy(id + "cut", EntityType.FACE)->qOwnedByBody(body);
}

/**
 * Sketches stock's profile, centered on the origin with its width along X, mirrored across its Y axis if `across` is -1
 * (see `acrossSign`).
 */
export function sketchProfile(sketch is Sketch, stock is Stock, across is number)
{
    const halfWidth = stock.width / 2;
    const halfHeight = stock.height / 2;
    // A point of the unmirrored profile
    const at = function(x is ValueWithUnits, y is ValueWithUnits) returns Vector
        {
            return vector(across * x, y);
        };
    const outside = { "firstCorner" : at(-halfWidth, -halfHeight), "secondCorner" : at(halfWidth, halfHeight) };
    if (stock.profile != undefined)
    {
        skDataArray(sketch, "profile", { "sketchDataArray" : across == 1 ? stock.profile : mirroredAcrossY(stock.profile) });
    }
    else if (stock.solid ?? false)
    {
        skRectangle(sketch, "outside", outside);
        if (stock.centerHole ?? false)
        {
            skCircle(sketch, "centerHole", { "center" : vector(0, 0) * meter, "radius" : stock.holeDiameter / 2 });
        }
    }
    else if (stock.angle ?? false)
    {
        // Its legs are the walls facing -X and -Y
        skPolyline(sketch, "profile", {
                    "points" : [
                            at(-halfWidth, -halfHeight), at(halfWidth, -halfHeight), at(halfWidth, -halfHeight + stock.wallY),
                            at(-halfWidth + stock.wallX, -halfHeight + stock.wallY), at(-halfWidth + stock.wallX, halfHeight),
                            at(-halfWidth, halfHeight), at(-halfWidth, -halfHeight)
                        ]
                });
    }
    else if (stock.open ?? false)
    {
        const innerX = halfWidth - stock.wallX;
        const innerY = -halfHeight + stock.wallY;
        skPolyline(sketch, "profile", {
                    "points" : [
                            at(-halfWidth, halfHeight), at(-halfWidth, -halfHeight), at(halfWidth, -halfHeight),
                            at(halfWidth, halfHeight), at(innerX, halfHeight), at(innerX, innerY),
                            at(-innerX, innerY), at(-innerX, halfHeight), at(-halfWidth, halfHeight)
                        ]
                });
    }
    else if (stock.bore != undefined)
    {
        skRectangle(sketch, "outside", outside);
        skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : stock.bore / 2 });
    }
    else
    {
        skRectangle(sketch, "outside", outside);
        skRectangle(sketch, "inside", {
                    "firstCorner" : at(-halfWidth + stock.wallX, -halfHeight + stock.wallY),
                    "secondCorner" : at(halfWidth - stock.wallX, halfHeight - stock.wallY)
                });
    }
}

/**
 * A profile sketch (a SketchDataArray) mirrored across its Y axis: every point's X negated.
 */
function mirroredAcrossY(profile is array) returns array
{
    const mirror = function(point is Vector) returns Vector
        {
            return vector(-point[0], point[1]);
        };
    return mapArray(profile, function(entity is map) returns map
        {
            for (var key in ["start", "mid", "end", "center"])
            {
                if (entity[key] != undefined)
                {
                    entity[key] = mirror(entity[key]);
                }
            }
            if (entity.points != undefined)
            {
                entity.points = mapArray(entity.points, mirror);
            }
            return entity;
        }) as SketchDataArray;
}

/**
 * The faces of stock its rows of holes go in from: the walls facing -X and -Y. Each has its rows, the `plane` its holes
 * are sketched on (with X along the stock, so its Y is the stock's -Y and X respectively, as `sign` says, which is
 * mirrored across the stock's Y axis with it; see `acrossSign`), and how `deep` its holes go to get through the stock.
 */
export function stockFaces(stock is Stock, location is CoordSystem, across is number) returns array
{
    return [
            {
                "name" : "x",
                "rows" : stock.xRows,
                "plane" : plane(toWorld(location, vector(-stock.width / 2, 0 * meter, 0 * meter)), location.xAxis, location.zAxis),
                "sign" : -1,
                "depth" : stock.width
            },
            {
                "name" : "y",
                "rows" : stock.yRows,
                "plane" : plane(toWorld(location, vector(0 * meter, -stock.height / 2, 0 * meter)), yAxis(location), location.zAxis),
                "sign" : across,
                "depth" : stock.height
            }
        ];
}

/**
 * How far a row's shapes reach along the stock from its position.
 */
export function rowExtent(row is HoleRow, holeDiameter is ValueWithUnits) returns ValueWithUnits
{
    var extent = 0 * meter;
    for (var shape in row.shapes)
    {
        extent = max(extent, abs(shape.along) + (shape.slot ?? 0 * meter) / 2 + shapeRadius(shape, holeDiameter));
    }
    return extent;
}

/**
 * Sketches one shape of a row (see `HoleRow`) at `center`.
 */
export function sketchShape(sketch is Sketch, name is string, center is Vector, shape is map, holeDiameter is ValueWithUnits)
{
    if (shape.maxSpline ?? false)
    {
        skDataArray(sketch, name, { "sketchDataArray" : MAX_SPLINE_HOLE, "location" : center });
        return;
    }
    const radius = (shape.diameter ?? holeDiameter) / 2;
    const slot = shape.slot ?? 0 * meter;
    if (tolerantEqualsZero(slot))
    {
        skCircle(sketch, name, { "center" : center, "radius" : radius });
        return;
    }
    // A slot along the stock: two sides and two round ends
    const along = vector(slot / 2, 0 * meter);
    const across = vector(0 * meter, radius);
    skLineSegment(sketch, name ~ "side", { "start" : center - along - across, "end" : center + along - across });
    skArc(sketch, name ~ "end", {
                "start" : center + along - across,
                "mid" : center + along + vector(radius, 0 * meter),
                "end" : center + along + across
            });
    skLineSegment(sketch, name ~ "otherSide", { "start" : center + along + across, "end" : center - along + across });
    skArc(sketch, name ~ "otherEnd", {
                "start" : center - along + across,
                "mid" : center - along - vector(radius, 0 * meter),
                "end" : center - along - across
            });
}

// Placing

const START_OFFSET_MANIPULATOR = "startOffsetManipulator";
const END_OFFSET_MANIPULATOR = "endOffsetManipulator";
// Not "flipManipulator", which is std's extrude's (see `addExtrudeManipulator`)
const FLIP_MANIPULATOR = "stockFlipManipulator";
const SELECTION_AT_MANIPULATOR = "selectionAtManipulator";
// Not "startOffsetManipulator", which is an edge's start offset's
const STARTING_OFFSET_MANIPULATOR = "startingOffsetManipulator";

/** Face at's (and Holes at's) choices, in the order of its manipulator's points (see `addSelectionAtManipulator`). */
const SELECTION_AT_POINTS = [SelectionAt.TOP, SelectionAt.MIDDLE, SelectionAt.BOTTOM];

/**
 * Builds stock along the selected edge, on the selected face, between the selected holes, or extrudes it from the
 * selected point, and names it and sets its properties (see `setStockProperties`).
 *
 * @param name : What's placed, e.g. `"nut strip"`, for messages.
 * @param build : Builds it, from (context, id, definition, stock, location, length, ends): `buildCutStock`
 *          (`core/cutStock.fs`). `location` is the middle of its start, with
 *          Z along it and its width along X, and `ends` has the `startPlane` and `endPlane` slanted ends are on (if
 *          they are), other `cuts` to make (see `trimCuts`), `parts` to trim it to (see `partTrims`), and the `lead`
 *          before its start its holes are laid out from (see `holePositions`; 0 but between holes). It returns the
 *          stock's `body`, its `endFace`, the faces of its `tiedHoles`, and its holes' `tie` (see `getTie`; `undefined`
 *          if it has none).
 */
export function placeStock(context is Context, id is Id, definition is map, part is Stock, name is string, build is function)
{
    var stock = part;
    var placement;
    if (isEdgePlacement(definition))
    {
        placement = edgePlacement(context, id, definition, name);
    }
    else if (isFacePlacement(definition))
    {
        placement = facePlacement(context, definition, stock);
    }
    else if (isHolePlacement(definition))
    {
        placement = holePlacement(context, id, definition, stock, name);
    }
    else
    {
        placement = extrudePlacement(context, id, definition, name);
    }

    // Centered on the chosen point of its profile (on a face or between holes, the placement's placed it)
    const offsets = stockPointOffsets(definition, stock);
    const ninePoints = isEdgePlacement(definition) || isPointPlacement(definition);
    var center = placement.location;
    if (ninePoints)
    {
        center.origin = toWorld(placement.location, -offsets[getNinePointIndex(definition)]);
    }
    // From the farthest back point of a slanted start to the farthest point of a slanted end, as an extrude up to them
    // would reach
    const span = stockSpan(center, stock, placement.startPlane, placement.endPlane, placement.length);
    center.origin += center.zAxis * span.start;
    var length = span.end - span.start;
    if (tolerantLessThanOrEqual(length, 0 * meter))
    {
        throw regenError("The " ~ name ~ " has no length.", placement.errorParameters);
    }
    const trimmed = definition.trimEnds && !isPointPlacement(definition);
    const cuts = trimmed ? trimCuts(context, definition, stock, center, length, name) : [];
    const parts = trimmed ? partTrims(context, definition, center, length) : [];
    const built = build(context, id, definition, stock, center, length, {
                "startPlane" : placement.startPlane,
                "endPlane" : placement.endPlane,
                "cuts" : cuts,
                "parts" : parts,
                "lead" : placement.lead ?? 0 * meter
            });
    if (cuts != [] || parts != [])
    {
        // Trimming shortens it
        length = stockExtent(context, built.body, center);
    }
    setStockProperties(context, built.body, definition, stock, length);
    // Halfway along it
    if (ninePoints)
    {
        addPointManipulator(context, id, definition, mapArray(offsets, function(offset)
                {
                    return toWorld(center, offset + vector(0 * meter, 0 * meter, length / 2));
                }), getNinePointIndex(definition));
    }
    else
    {
        addSelectionAtManipulator(context, id, definition, stock, center, length, placement.normal);
        addStartingOffsetManipulator(context, id, definition, stock, center, length, placement.normal, placement.startingOffset);
    }
    addManipulators(context, id, {
                (FLIP_MANIPULATOR) : flipManipulator({
                        "base" : center.origin + center.zAxis * length / 2,
                        // The way it's drawn unflipped
                        "direction" : isFlipped(definition) ? -center.zAxis : center.zAxis,
                        "flipped" : isFlipped(definition)
                    })
            });

    if (definition.tieHoles && definition.showTiedHoles)
    {
        const shown = qUnion([built.endFace, built.tiedHoles]);
        if (definition.colorTiedHoles)
        {
            setProperty(context, { "entities" : shown, "propertyType" : PropertyType.APPEARANCE, "value" : HIGHLIGHT_BLUE });
        }
        else
        {
            addDebugEntities(context, shown, DebugColor.BLUE);
        }
        showTieMark(context, id + "tieMark", definition, stock, center, length);
    }
    // Being too long to buy matters more than not being a regular length
    if (stock.stock != [] && stockFor(stock, length) == undefined)
    {
        const longest = stock.stock[size(stock.stock) - 1].length;
        reportFeatureWarning(context, id, "The " ~ name ~ " exceeds the max length sold by the vendor (" ~ lengthString(definition, longest) ~ ").",
            selectionParameters(definition));
    }
    else if (built.tie != undefined && !isRegularLength(length, built.tie))
    {
        reportFeatureInfo(context, id, regularLengthMessage(definition, name, built.tie));
    }
}

/**
 * The parameters selecting where stock goes, for its placement: its edge, face, holes, or depth.
 */
function selectionParameters(definition is map) returns array
{
    if (isEdgePlacement(definition))
    {
        return ["edge"];
    }
    if (isFacePlacement(definition))
    {
        return ["face"];
    }
    return isHolePlacement(definition) ? ["startHole", "endHole"] : ["depth"];
}

/**
 * How far the middle of stock `thickness` thick is from a face (or the plane of holes) along its normal, with its top,
 * middle, or bottom on it (`at`, Face at; between holes, its bottom): down half its thickness with its top on it, up
 * half with its bottom.
 */
export function selectionShift(at is SelectionAt, thickness is ValueWithUnits) returns ValueWithUnits
{
    if (at == SelectionAt.TOP)
    {
        return -thickness / 2;
    }
    return at == SelectionAt.BOTTOM ? thickness / 2 : 0 * meter;
}

/**
 * How thick stock is along `direction`, which is along one of its axes at `location`.
 */
function profileThickness(stock is Stock, location is CoordSystem, direction is Vector) returns ValueWithUnits
{
    return abs(dot(location.xAxis, direction)) * stock.width + abs(dot(yAxis(location), direction)) * stock.height;
}

/**
 * Which side of stock is on the selected face (Face at) or holes (Holes at).
 */
function selectionAt(definition is map) returns SelectionAt
{
    return isFacePlacement(definition) ? definition.faceAt : definition.holesAt;
}

/**
 * The parameter choosing which side of stock is on the selected face or holes (see `selectionAt`).
 */
function selectionAtParameter(definition is map) returns string
{
    return isFacePlacement(definition) ? "faceAt" : "holesAt";
}

/**
 * The three point manipulator choosing Face at (or Holes at): points at the top, middle, and bottom of stock (along the
 * face's or holes' `normal`), halfway along it. The chosen one is on the face (or the holes' plane), moved by the
 * starting offset, as the nine point manipulator's chosen point is on an edge.
 */
function addSelectionAtManipulator(context is Context, id is Id, definition is map, stock is Stock, center is CoordSystem,
    length is ValueWithUnits, normal is Vector)
{
    const halfway = center.origin + center.zAxis * length / 2;
    const half = normal * profileThickness(stock, center, normal) / 2;
    addManipulators(context, id, {
                (SELECTION_AT_MANIPULATOR) : pointsManipulator({
                        "points" : [halfway + half, halfway, halfway - half],
                        "index" : indexOf(SELECTION_AT_POINTS, selectionAt(definition))
                    })
            });
}

/**
 * How far std's extrude's starting offset moves what's at `origin` along `direction`, as std's extrude moves its
 * profile: its depth (negated by Opposite direction), or up to an entity, to where the plane through the entity's
 * nearest point, square to `normal`, crosses the axis; 0 without one.
 */
function startingOffset(context is Context, definition is map, origin is Vector, direction is Vector, normal is Vector) returns ValueWithUnits
{
    if (!definition.startOffset)
    {
        return 0 * meter;
    }
    if (definition.startOffsetBound == StartOffsetType.BLIND)
    {
        return (definition.startOffsetOppositeDirection ? -1 : 1) * definition.startOffsetDistance;
    }
    if (isQueryEmpty(context, definition.startOffsetEntity))
    {
        throw regenError(ErrorStringEnum.EXTRUDE_SELECT_START_OFFSET_ENTITY, ["startOffsetEntity"]);
    }
    const nearest = evDistance(context, { "side0" : origin, "side1" : definition.startOffsetEntity }).sides[1].point;
    return alongTo(origin, direction, plane(nearest, normal));
}

/**
 * The starting offset's manipulator on a face or holes: along their `normal`, from where stock's chosen side would be
 * without it (halfway along stock), to where it's moved by `offset`. Only for a blind starting offset, as std's
 * extrude's.
 */
function addStartingOffsetManipulator(context is Context, id is Id, definition is map, stock is Stock, center is CoordSystem,
    length is ValueWithUnits, normal is Vector, offset is ValueWithUnits)
{
    if (!definition.startOffset || definition.startOffsetBound != StartOffsetType.BLIND)
    {
        return;
    }
    const halfway = center.origin + center.zAxis * length / 2;
    const chosen = halfway - normal * selectionShift(selectionAt(definition), profileThickness(stock, center, normal));
    addManipulators(context, id, {
                (STARTING_OFFSET_MANIPULATOR) : linearManipulator({
                        "base" : chosen - normal * offset,
                        "direction" : normal,
                        "offset" : offset,
                        "primaryParameterId" : "startOffsetDistance"
                    })
            });
}

/**
 * Where stock goes along the selected edge, between its offsets: from the edge's start to its end (as
 * `evEdgeTangentLine` runs), unless it's flipped. Returns the `location` its start is at (oriented by `orientStock`)
 * and its `length`.
 */
function edgePlacement(context is Context, id is Id, definition is map, name is string) returns map
{
    const edge = verifyNonemptyQuery(context, definition, "edge", "Select an edge to use.")[0];
    const startOffset = edgeOffset(definition, "Start");
    const endOffset = edgeOffset(definition, "End");
    const middle = edgeCoordSystem(context, edge);
    const edgeLength = evLength(context, { "entities" : edge });
    // At the start of the edge, in the direction the stock is drawn
    var location = orientStock(definition, middle);
    location.origin -= location.zAxis * edgeLength / 2;
    const edgeStart = location.origin;
    location.origin += location.zAxis * startOffset;
    addOffsetManipulators(context, id, definition, edgeStart, location.zAxis, edgeLength, startOffset, endOffset);

    const length = edgeLength - startOffset - endOffset;
    if (tolerantLessThanOrEqual(length, 0 * meter))
    {
        throw regenError("Specified offsets are too long.", ["edgeStartOffset", "edgeStartOffsetOppositeDirection",
                    "edgeEndOffset", "edgeEndOffsetOppositeDirection"], edge);
    }
    return { "location" : location, "length" : length, "errorParameters" : ["trimFaces"] };
}

/**
 * The cuts trimming stock to the selected faces (or mate connectors): each cuts it with its plane, keeping the side it
 * faces (out of the part it's a face of, or along a mate connector's Z), so trimming only ever shortens stock. Throws if
 * a plane misses the stock, or would leave none of it.
 *
 * @returns {array} : Maps of each cut's `plane`, and the direction `away` it removes stock in.
 */
function trimCuts(context is Context, definition is map, stock is Stock, center is CoordSystem, length is ValueWithUnits, name is string) returns array
{
    var corners = [];
    for (var z in [0 * meter, length])
    {
        for (var x in [-1, 1])
        {
            for (var y in [-1, 1])
            {
                corners = append(corners, toWorld(center, vector(x * stock.width / 2, y * stock.height / 2, z)));
            }
        }
    }
    var cuts = [];
    for (var face in evaluateQuery(context, definition.trimFaces))
    {
        const cut = boundPlane(context, face);
        var kept = false;
        var removed = false;
        for (var corner in corners)
        {
            const distance = dot(corner - cut.origin, cut.normal);
            kept = kept || tolerantGreaterThan(distance, 0 * meter);
            removed = removed || tolerantLessThan(distance, 0 * meter);
        }
        if (!kept || !removed)
        {
            throw regenError("The selected face does not intersect the " ~ name ~ ".", ["trimFaces"], face);
        }
        cuts = append(cuts, { "plane" : cut, "away" : -cut.normal });
    }
    return cuts;
}

/**
 * The trims of stock to the selected parts (see `buildCutStock`): each part trims the end it's nearer, by the middle of
 * where it's alongside the stock (along `center`'s Z, from 0 to `length`).
 *
 * @returns {array} : Maps of each trim's `part`, and whether it trims the start (`isStart`).
 */
function partTrims(context is Context, definition is map, center is CoordSystem, length is ValueWithUnits) returns array
{
    var trims = [];
    for (var part in evaluateQuery(context, definition.trimBodies))
    {
        // Not tight: it only says which end the part's nearer
        const bounds = evBox3d(context, { "topology" : part, "cSys" : center, "tight" : false });
        const middle = (max(bounds.minCorner[2], 0 * meter) + min(bounds.maxCorner[2], length)) / 2;
        trims = append(trims, { "part" : part, "isStart" : tolerantLessThan(middle, length / 2) });
    }
    return trims;
}

/**
 * Where stock goes on the selected face, as if the face were one of its sides (like a sketch region drawn where it
 * goes): along the face (see `faceDirection`), from end to end of it (its bounding box, so its ends are square, and its
 * holes are spaced from the farthest point of its start), centered across it, and turned so its side as wide as the
 * face is on it, unless the face is as wide as neither of its sides, or both (then its X, its top along a sketch's
 * edge, is up out of the face; the rotate button turns it from there). Face at puts its top, middle, or bottom on the
 * face (see `selectionShift`), and the starting offset moves it off the face, along its normal (see `startingOffset`).
 * Returns the `location` its start is at (oriented by `orientStock`), its `length`, the face's `normal`, and the
 * `startingOffset` it's moved by.
 */
function facePlacement(context is Context, definition is map, stock is Stock) returns map
{
    const face = verifyNonemptyQuery(context, definition, "face", "Select a face to use.")[0];
    const facePlane = evPlane(context, { "face" : face });
    const direction = faceDirection(context, face, facePlane, stock);
    // X up out of the face, Y across it, and Z along it
    const onFace = coordSystem(facePlane.origin, facePlane.normal, direction);
    const bounds = evBox3d(context, { "topology" : face, "cSys" : onFace, "tight" : true });
    const width = bounds.maxCorner[1] - bounds.minCorner[1];
    // Along the middle of the face
    const middle = toWorld(onFace, vector(0 * meter, (bounds.minCorner[1] + bounds.maxCorner[1]) / 2, 0 * meter));
    const turned = tolerantEquals(width, stock.width) && !tolerantEquals(width, stock.height);
    var location = orientStock(definition, coordSystem(middle, turned ? yAxis(onFace) : onFace.xAxis, direction));
    const onFaceStart = middle + direction * (isFlipped(definition) ? bounds.maxCorner[2] : bounds.minCorner[2]);
    const offset = startingOffset(context, definition, onFaceStart, facePlane.normal, facePlane.normal);
    location.origin = onFaceStart + facePlane.normal * (offset +
                selectionShift(definition.faceAt, profileThickness(stock, location, facePlane.normal)));
    return {
            "location" : location,
            "length" : bounds.maxCorner[2] - bounds.minCorner[2],
            "normal" : facePlane.normal,
            "startingOffset" : offset,
            "errorParameters" : ["face"]
        };
}

/**
 * The direction stock runs along a face: its longest straight edge's, preferring edges across which the face is as
 * wide as one of the stock's sides, so a short, mitered face runs along its sides rather than its miters.
 */
function faceDirection(context is Context, face is Query, facePlane is Plane, stock is Stock) returns Vector
{
    var best;
    for (var edge in evaluateQuery(context, qLoopEdges(face)->qGeometry(GeometryType.LINE)))
    {
        const direction = evLine(context, { "edge" : edge }).direction;
        const bounds = evBox3d(context, { "topology" : face, "cSys" : coordSystem(facePlane.origin, facePlane.normal, direction), "tight" : true });
        const width = bounds.maxCorner[1] - bounds.minCorner[1];
        const candidate = {
                "direction" : direction,
                "length" : evLength(context, { "entities" : edge }),
                "fits" : tolerantEquals(width, stock.width) || tolerantEquals(width, stock.height)
            };
        if (best == undefined || (candidate.fits && !best.fits) ||
            (candidate.fits == best.fits && tolerantGreaterThan(candidate.length, best.length)))
        {
            best = candidate;
        }
    }
    if (best == undefined)
    {
        throw regenError("Select a face with straight edges.", ["face"], face);
    }
    return best.direction;
}

/**
 * Where stock goes between the selected holes, lined up with them: along the line between them (in the start hole's
 * plane), with the holes through its walls facing their axis (X's, or rotated, Y's), and the first of them (see
 * `alignedHole`) on the start hole (or flipped, the end hole). It reaches as far before that hole as that hole is from
 * its start, and past the other as stock ends as it's sold (see `holeEnds`), so with the holes a whole number of its
 * hole spacings apart, its holes line up with both; a warning says when they don't. Start offset and End offset (the
 * edge's parameters and manipulators) move its ends in from there, or out past them, as along an edge, with its holes
 * staying on the selected holes. Holes at puts its top, middle, or bottom on the holes' plane (see `selectionShift`;
 * its top faces the way the holes do), and the starting offset moves it off them, along their normal (see
 * `startingOffset`), as for spacers. Returns the `location` its start is at (oriented by `orientStock`), its `length`,
 * the `lead` before its start its holes are laid out from, the holes' `normal`, and the `startingOffset` it's moved by.
 */
function holePlacement(context is Context, id is Id, definition is map, stock is Stock, name is string) returns map
{
    const startHole = verifyNonemptyQuery(context, definition, "startHole", "Select a start hole.")[0];
    const endHole = verifyNonemptyQuery(context, definition, "endHole", "Select an end hole.")[0];
    const start = holePlane(context, startHole, "startHole");
    const end = holePlane(context, endHole, "endHole");
    if (!parallelVectors(start.normal, end.normal))
    {
        throw regenError("End hole must be parallel to start hole.", ["startHole", "endHole"], qUnion([startHole, endHole]));
    }
    var between = end.origin - start.origin;
    between -= start.normal * dot(between, start.normal);
    const distance = norm(between);
    if (tolerantEqualsZero(distance))
    {
        throw regenError("Select an end hole apart from the start hole.", ["endHole"], endHole);
    }
    const direction = between / distance;
    var location = orientStock(definition, coordSystem(start.origin, start.normal, direction));
    // The walls facing the holes' axis, and which way their rows' shapes are offset across them (see `stockFaces`)
    const facesX = parallelVectors(location.xAxis, start.normal);
    const hole = alignedHole(facesX ? stock.xRows : stock.yRows);
    if (hole == undefined)
    {
        throw regenError("The " ~ name ~ " has no holes facing the selected holes, reorient secondary axis.", ["secondaryAxisType"]);
    }
    const offsetDirection = facesX ? yAxis(location) : location.xAxis * acrossSign(definition);
    const first = isFlipped(definition) ? start.origin + between : start.origin;
    const offset = startingOffset(context, definition, first, start.normal, start.normal);
    // Where its start is without offsets
    const defaultStart = first - location.zAxis * hole.position - offsetDirection * hole.offset +
        start.normal * (offset + selectionShift(definition.holesAt, profileThickness(stock, location, start.normal)));
    const startOffset = edgeOffset(definition, "Start");
    const endOffset = edgeOffset(definition, "End");
    const ends = holeEnds(stock, hole.position, distance, startOffset, endOffset);
    addOffsetManipulators(context, id, definition, defaultStart, location.zAxis, ends.defaultLength, startOffset, endOffset);
    location.origin = defaultStart + location.zAxis * startOffset;
    if (!tolerantEquals(distance, round(distance / hole.pitch) * hole.pitch))
    {
        reportFeatureWarning(context, id, "Selected holes are not a multiple of " ~ lengthString(definition, hole.pitch) ~ " apart.",
            ["startHole", "endHole"]);
    }
    return {
            "location" : location,
            "length" : ends.length,
            "lead" : ends.lead,
            "normal" : start.normal,
            "startingOffset" : offset,
            "errorParameters" : ["startHole", "endHole", "edgeStartOffset", "edgeStartOffsetOppositeDirection", "edgeEndOffset",
                    "edgeEndOffsetOppositeDirection"]
        };
}

/**
 * Where the ends of stock between holes are (see `holePlacement`), along it from its start without offsets, where its
 * aligned hole (see `alignedHole`) is `position` from it, and the end hole `distance` past that.
 *
 * Without offsets, it's the shortest regular length (see `regularLength`) which reaches as far past the end hole as
 * the holes which count start from its start (`tieStart`), so it ends as stock does as it's sold, whichever row its
 * first hole is in: a nut strip whose rows alternate, with its first hole in the row which starts further in, has a
 * longer margin at its start, but not at its end. Then `startOffset` and `endOffset` move its ends in, or out when
 * they're negative (see `edgeOffset`), and its holes stay where they were: they're laid out from where its pattern of
 * holes (see `holePatternPeriod`) starts as it's sold, at or before its start, `lead` before it (see `holePositions`).
 *
 * @returns {{
 *      @field defaultLength {ValueWithUnits} : Its length without offsets.
 *      @field length {ValueWithUnits}
 *      @field lead {ValueWithUnits} : How far before its start its holes are laid out from, less than the pattern.
 * }}
 */
export function holeEnds(stock is Stock, position is ValueWithUnits, distance is ValueWithUnits, startOffset is ValueWithUnits,
    endOffset is ValueWithUnits) returns map
{
    const defaultLength = regularLength(position + distance + stock.tieStart, { "start" : stock.tieStart, "unit" : stock.tieUnit });
    return {
            "defaultLength" : defaultLength,
            "length" : defaultLength - startOffset - endOffset,
            "lead" : positiveRemainder(startOffset, holePatternPeriod(stock))
        };
}

/**
 * A hole's plane, at its center and square to its axis: a hole's edge's faces out of the part it's in (as the flat face
 * around it does), and a sketch circle's or point's as its sketch does; a mate connector's is its XY plane.
 */
function holePlane(context is Context, hole is Query, parameter is string) returns Plane
{
    var result = selectionPlane(context, hole);
    if (result == undefined)
    {
        throw regenError("Select a hole's edge, a sketch point, or a mate connector to use.", [parameter], hole);
    }
    if (!isQueryEmpty(context, hole->qGeometry(GeometryType.CIRCLE)))
    {
        // The flat face around it: a part's face, or a sketch's region
        const around = qAdjacent(hole, AdjacencyType.EDGE, EntityType.FACE)->qGeometry(GeometryType.PLANE);
        if (!isQueryEmpty(context, around) && dot(evPlane(context, { "face" : qNthElement(around, 0) }).normal, result.normal) < 0)
        {
            result.normal = -result.normal;
        }
    }
    return result;
}

/**
 * The hole stock between holes is lined up with them by (see `holePlacement`), of its rows through the walls facing
 * them: the one nearest the middle of its face, and of those, the nearest its start. Its `position` along the stock,
 * `offset` across the face, and its row's `pitch`; `undefined` if the rows have none (MAXSpline cutouts aren't holes).
 */
export function alignedHole(rows is array)
{
    var best;
    for (var row in rows)
    {
        for (var shape in row.shapes)
        {
            if (shape.maxSpline ?? false)
            {
                continue;
            }
            const hole = { "position" : row.start + shape.along, "offset" : shape.offset, "pitch" : row.pitch };
            if (best == undefined || tolerantLessThan(abs(hole.offset), abs(best.offset)) ||
                (tolerantEquals(abs(hole.offset), abs(best.offset)) && tolerantLessThan(hole.position, best.position)))
            {
                best = hole;
            }
        }
    }
    return best;
}

/**
 * How long stock is along `center`'s Z axis, from its body.
 */
function stockExtent(context is Context, body is Query, center is CoordSystem) returns ValueWithUnits
{
    const bounds = evBox3d(context, { "topology" : body, "cSys" : center, "tight" : true });
    return bounds.maxCorner[2] - bounds.minCorner[2];
}

/**
 * The plane of a planar face, or a mate connector's XY plane.
 */
function boundPlane(context is Context, entity is Query) returns Plane
{
    if (!isQueryEmpty(context, entity->qBodyType(BodyType.MATE_CONNECTOR)))
    {
        return plane(evMateConnector(context, { "mateConnector" : entity }));
    }
    return evPlane(context, { "face" : entity });
}

/**
 * A coordinate system at the middle of a line edge, with Z along the edge and X along its sketch's normal (or, for edges
 * not in a sketch, an arbitrary perpendicular direction).
 */
function edgeCoordSystem(context is Context, edge is Query) returns CoordSystem
{
    const line = evEdgeTangentLine(context, { "edge" : edge, "parameter" : 0.5 });
    const xAxis = isQueryEmpty(context, edge->qSketchFilter(SketchObject.YES)) ?
        perpendicularVector(line.direction) :
        evOwnerSketchPlane(context, { "entity" : edge }).normal;
    return coordSystem(line.origin, xAxis, line.direction);
}

/**
 * The coordinate system stock is drawn in from `base` (Z along the edge or extrude), rotated by `secondaryAxisType` and
 * flipped (see `isFlipped`).
 *
 * Flipping turns it about its Y axis rather than mirroring it, so X runs the other way too; everything placed across X
 * is mirrored back (see `acrossSign`), so flipped stock stays where it was, and only which end it's drawn from changes.
 */
function orientStock(definition is map, base is CoordSystem) returns CoordSystem
{
    const axisTypes = [MateConnectorAxisType.PLUS_X, MateConnectorAxisType.PLUS_Y, MateConnectorAxisType.MINUS_X, MateConnectorAxisType.MINUS_Y];
    const axes = [base.xAxis, yAxis(base), -base.xAxis, -yAxis(base)];
    var xAxis = base.xAxis;
    for (var i, axisType in axisTypes)
    {
        if (definition.secondaryAxisType == axisType)
        {
            xAxis = axes[i];
        }
    }
    return isFlipped(definition) ?
        coordSystem(base.origin, -xAxis, -base.zAxis) :
        coordSystem(base.origin, xAxis, base.zAxis);
}

/**
 * Whether stock is drawn from the other end of its edge (or of the extruded length), with `flip`.
 */
function isFlipped(definition is map) returns boolean
{
    return definition.flip;
}

/**
 * The nine points of stock's profile, relative to its center (see `ninePointOffsets`), mirrored across its Y axis when
 * it's flipped (see `acrossSign`), so each index stays at the same place.
 */
function stockPointOffsets(definition is map, stock is Stock) returns array
{
    const across = acrossSign(definition);
    return mapArray(ninePointOffsets(stock.width, stock.height), function(offset)
        {
            return vector(across * offset[0], offset[1], offset[2]);
        });
}

/**
 * -1 when stock is flipped, and 1 otherwise. Flipped stock is drawn from its other end by turning it 180 degrees about
 * its Y axis (see `orientStock`), which also turns X around; everything placed across X (its profile, the offsets of the
 * holes through its walls facing Y, and its nine points) is mirrored by this, so it's back where it was. So flipping
 * only changes which end the stock (and its holes) start from.
 */
export function acrossSign(definition is map) returns number
{
    return isFlipped(definition) ? -1 : 1;
}

/**
 * Says what lengths stock with holes `tie` is a regular length at (see `isRegularLength`), e.g. "The nut strip's
 * length should be a multiple of 0.5 in."
 */
function regularLengthMessage(definition is map, name is string, tie is map) returns string
{
    const multiple = "a multiple of " ~ lengthString(definition, tie.unit);
    // Regular lengths are 2 * tie.start more than a multiple of tie.unit
    const extra = (2 * tie.start) % tie.unit;
    if (tolerantEqualsZero(extra) || tolerantEquals(extra, tie.unit))
    {
        return sentence("The " ~ name ~ "'s length should be " ~ multiple);
    }
    return sentence("The " ~ name ~ "'s length should be " ~ lengthString(definition, extra) ~ " more than " ~ multiple);
}

/**
 * Shows where holes start being tied to the end, when they're tied by length (see `getTie`): a rectangle across the
 * stock, a little bigger than its profile, there.
 */
function showTieMark(context is Context, id is Id, definition is map, stock is Stock, center is CoordSystem, length is ValueWithUnits)
{
    if (definition.tieHolesBy != TieHolesBy.LENGTH)
    {
        return;
    }
    const mark = length - definition.tieLength;
    if (tolerantLessThanOrEqual(mark, 0 * meter) || tolerantLessThanOrEqual(length, mark))
    {
        return;
    }
    const corner = vector(stock.width, stock.height) * 0.75;
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : plane(center.origin + center.zAxis * mark, center.zAxis, center.xAxis) });
    skRectangle(sketch, "mark", { "firstCorner" : -corner, "secondCorner" : corner });
    skSolve(sketch);
    addDebugEntities(context, qCreatedBy(id, EntityType.EDGE), DebugColor.BLUE);
    opDeleteBodies(context, id + "delete", { "entities" : qCreatedBy(id, EntityType.BODY) });
}

/**
 * Ends text with a period, unless it already does (as an inch length does, e.g. `0.5 in.`).
 */
function sentence(text is string) returns string
{
    return endsWith(text, ".") ? text : text ~ ".";
}

/**
 * The offsets' manipulators, at the ends of the edge (or where stock ends between holes without offsets), pointing out
 * of it, as a positive offset moves its end; `startOffset` and `endOffset` are how far each end is moved in (see
 * `edgeOffset`).
 */
function addOffsetManipulators(context is Context, id is Id, definition is map, edgeStart is Vector, direction is Vector,
    edgeLength is ValueWithUnits, startOffset is ValueWithUnits, endOffset is ValueWithUnits)
{
    if (definition.hasStartOffset)
    {
        addManipulators(context, id, {
                    (START_OFFSET_MANIPULATOR) : linearManipulator({
                            "base" : edgeStart,
                            "direction" : -direction,
                            "offset" : -startOffset,
                            "primaryParameterId" : "edgeStartOffset"
                        })
                });
    }
    if (definition.hasEndOffset)
    {
        addManipulators(context, id, {
                    (END_OFFSET_MANIPULATOR) : linearManipulator({
                            "base" : edgeStart + direction * edgeLength,
                            "direction" : direction,
                            "offset" : -endOffset,
                            "primaryParameterId" : "edgeEndOffset"
                        })
                });
    }
}

/**
 * How far along `center`'s Z axis stock reaches: from where its start plane is farthest back across its profile (or 0,
 * for a square start) to where its end plane is farthest forward (or `length`, for a square end), as an extrude up to a
 * slanted face reaches it. Stock is built that long, then cut to the planes (see `buildCutStock`).
 */
function stockSpan(center is CoordSystem, stock is Stock, startPlane, endPlane, length is ValueWithUnits) returns map
{
    var corners = [];
    for (var x in [-1, 1])
    {
        for (var y in [-1, 1])
        {
            corners = append(corners, toWorld(center, vector(x * stock.width / 2, y * stock.height / 2, 0 * meter)));
        }
    }
    const along = function(cut)
        {
            return mapArray(corners, function(corner)
                {
                    return alongTo(corner, center.zAxis, cut);
                });
        };
    return {
            "start" : startPlane == undefined ? 0 * meter : min(along(startPlane)),
            "end" : endPlane == undefined ? length : max(along(endPlane))
        };
}

/**
 * How far from `point` along `direction` `cut` is.
 */
function alongTo(point is Vector, direction is Vector, cut is Plane) returns ValueWithUnits
{
    return dot(cut.origin - point, cut.normal) / dot(direction, cut.normal);
}

/**
 * Where stock extruded from the selected point goes, worked out from the extrude's options as std's extrude would
 * extrude it, without extruding. Its manipulators are std's extrude's (see `addExtrudeManipulator`).
 *
 * The stock runs along the extrude's direction (which Opposite direction flips), from its start (the profile, half a
 * symmetric length back, or the second end) to its end, unless it's flipped. Returns the `location` its start is at
 * (oriented by `orientStock`), its `length`, and the `startPlane` and `endPlane` its ends are on, if they're slanted
 * (up to faces at an angle, like miters).
 */
function extrudePlacement(context is Context, id is Id, definition is map, name is string) returns map
{
    const profilePlane = getLocationPlane(context, definition);
    const axisPlane = extrudeDirectionPlane(context, definition, profilePlane);
    const extrudeAxis = line(axisPlane.origin, axisPlane.normal);

    // The profile moved by the starting offset, along the extrude's axis, as std's extrude moves it
    const shift = startingOffset(context, definition, extrudeAxis.origin, extrudeAxis.direction, profilePlane.normal);
    const origin = extrudeAxis.origin + extrudeAxis.direction * shift;

    // From the moved profile, as std's extrude adds them
    var manipulatorDefinition = transformDefintionForNewExtrude(definition, qNothing());
    manipulatorDefinition.distanceForManipulator = shift;
    addExtrudeManipulator(context, id, manipulatorDefinition, qNothing(), line(origin, extrudeAxis.direction), false);

    const direction = definition.oppositeDirection ? -extrudeAxis.direction : extrudeAxis.direction;
    var start = { "along" : 0 * meter };
    var end;
    if (definition.endBound == StockBoundingType.BLIND && definition.symmetric)
    {
        start = { "along" : -definition.depth / 2 };
        end = { "along" : definition.depth / 2 };
    }
    else
    {
        end = boundAlong(context, {
                        "boundType" : definition.endBound,
                        "depth" : definition.depth,
                        "face" : definition.endBoundEntityFace,
                        "vertex" : definition.endBoundEntityVertex,
                        "hasOffset" : definition.hasOffset,
                        "offsetDistance" : definition.offsetDistance,
                        "offsetOppositeDirection" : definition.offsetOppositeDirection
                    }, origin, direction, name, ["endBound", "endBoundEntityFace", "endBoundEntityVertex"]);
        if (definition.hasSecondDirection)
        {
            // Back from the profile, unless its direction is flipped to match the first's (as std's extrude decides it)
            const sign = definition.secondDirectionOppositeDirection != definition.oppositeDirection ? -1 : 1;
            const second = boundAlong(context, {
                            "boundType" : definition.secondDirectionBound,
                            "depth" : definition.secondDirectionDepth,
                            "face" : definition.secondDirectionBoundEntityFace,
                            "vertex" : definition.secondDirectionBoundEntityVertex,
                            "hasOffset" : definition.hasSecondDirectionOffset,
                            "offsetDistance" : definition.secondDirectionOffsetDistance,
                            "offsetOppositeDirection" : definition.secondDirectionOffsetOppositeDirection
                        }, origin, sign * direction, name,
                ["secondDirectionBound", "secondDirectionBoundEntityFace", "secondDirectionBoundEntityVertex"]);
            start = mergeMaps(second, { "along" : sign * second.along });
        }
    }

    // Drawn from its start, or from its end if it's flipped (see `orientStock`)
    var location = orientStock(definition, coordSystem(origin, axisPlane.x, direction));
    const flipped = isFlipped(definition);
    location.origin = origin + direction * (flipped ? end.along : start.along);
    return {
            "location" : location,
            "length" : end.along - start.along,
            "startPlane" : slantedEnd((flipped ? end : start).plane, location.zAxis),
            "endPlane" : slantedEnd((flipped ? start : end).plane, location.zAxis),
            "errorParameters" : ["depth", "endBound", "secondDirectionBound"]
        };
}

/**
 * Where one bound of an extrude from `origin` along `direction` is: how far `along` it, and the `plane` it ends on if
 * it's up to a face. Its offset pulls it back toward `origin`, unless it's flipped. Up to next is up to the nearest
 * face in front of `origin` (as an extrude of a point would be), which must be flat.
 *
 * @param bound {{
 *      @field boundType {StockBoundingType}
 *      @field depth {ValueWithUnits} : For `BLIND`.
 *      @field face {Query} : For `UP_TO_SURFACE`: a planar face or mate connector.
 *      @field vertex {Query} : For `UP_TO_VERTEX`: a vertex or mate connector.
 *      @field hasOffset {boolean}
 *      @field offsetDistance {ValueWithUnits}
 *      @field offsetOppositeDirection {boolean}
 * }}
 * @param parameters : The bound's parameters, which errors highlight.
 */
function boundAlong(context is Context, bound is map, origin is Vector, direction is Vector, name is string, parameters is array) returns map
{
    if (bound.boundType == StockBoundingType.BLIND)
    {
        return { "along" : bound.depth };
    }
    const offset = bound.hasOffset ? (bound.offsetOppositeDirection ? 1 : -1) * bound.offsetDistance : 0 * meter;
    if (bound.boundType == StockBoundingType.UP_TO_VERTEX)
    {
        if (isQueryEmpty(context, bound.vertex))
        {
            throw regenError(ErrorStringEnum.EXTRUDE_SELECT_TERMINATING_VERTEX, parameters);
        }
        // Square to the extrude, as std's extrude ends up to a vertex
        return { "along" : dot(evVertexPoint(context, { "vertex" : bound.vertex }) - origin, direction) + offset };
    }
    var face;
    if (bound.boundType == StockBoundingType.UP_TO_SURFACE)
    {
        if (isQueryEmpty(context, bound.face))
        {
            throw regenError(ErrorStringEnum.EXTRUDE_SELECT_TERMINATING_SURFACE, parameters);
        }
        face = bound.face;
    }
    else
    {
        // Up to next
        var nearest;
        for (var hit in evRaycast(context, { "entities" : qAllModifiableSolidBodiesNoMesh(), "ray" : line(origin, direction), "closest" : false }))
        {
            if (!tolerantEqualsZero(hit.distance) && (nearest == undefined || hit.distance < nearest.distance))
            {
                nearest = hit;
            }
        }
        if (nearest == undefined)
        {
            throw regenError(ErrorStringEnum.EXTRUDE_FAILED, parameters);
        }
        face = nearest.entity;
        if (isQueryEmpty(context, face->qGeometry(GeometryType.PLANE)))
        {
            throw regenError(flatEndsMessage(name), parameters, face);
        }
    }
    var cut = boundPlane(context, face);
    if (tolerantEqualsZero(dot(cut.normal, direction)))
    {
        // Parallel to the extrude, so it never reaches it
        throw regenError(ErrorStringEnum.EXTRUDE_FAILED, parameters, face);
    }
    cut.origin += direction * offset;
    return { "along" : alongTo(origin, direction, cut), "plane" : cut };
}

/**
 * `cut`, if it's slanted (not square to `direction`, like a miter), which stock's end is cut to; otherwise
 * `undefined`, and the end is square.
 */
function slantedEnd(cut, direction is Vector)
{
    return cut == undefined || parallelVectors(cut.normal, direction) ? undefined : cut;
}

// Properties

/**
 * The stock a part `length` long is cut from: the shortest length it's sold in that's long enough, or `undefined` if
 * it's longer than all of them.
 *
 * @param part : Has a `stock` array of the lengths it's sold in, shortest first: maps of `length`, `partNumber`, and
 *          `url`.
 */
export function stockFor(part is Stock, length is ValueWithUnits)
{
    for (var stock in part.stock)
    {
        if (tolerantLessThanOrEqual(length, stock.length + SOLD_LENGTH_TOLERANCE))
        {
            return stock;
        }
    }
    return undefined;
}

/**
 * A length in inches for FRC or millimeters for FTC, e.g. `6 in.` or `136 mm`.
 */
export function lengthString(definition is map, length is ValueWithUnits) returns string
{
    return isFrc(definition) ?
        roundToPrecision(length / inch, 3) ~ " in." :
        roundToPrecision(length / millimeter, 1) ~ " mm";
}

/**
 * Names stock (its length, then its `partName`), gives it its vendor, the part number of the stock it's cut from and a
 * link to buy it, sets its material and appearance, and tags it with its stock (see `core/stockTags.fs`).
 */
export function setStockProperties(context is Context, body is Query, definition is map, part is Stock, length is ValueWithUnits)
{
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.NAME,
                "value" : lengthString(definition, length) ~ " " ~ part.partName
            });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : part.vendor });
    const stock = stockFor(part, length);
    if (stock != undefined)
    {
        setProperty(context, {
                    "entities" : body,
                    "propertyType" : PropertyType.PART_NUMBER,
                    "value" : stock.partNumber
                });
    }
    const url = stock == undefined ? part.url : stock.url;
    if (url != "")
    {
        setProperty(context, {
                    "entities" : body,
                    "propertyType" : PropertyType.DESCRIPTION,
                    "value" : url
                });
    }
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.MATERIAL,
                "value" : part.material ?? ALUMINUM
            });
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : part.appearance
            });
    tagStock(context, body, stockTag(part));
}

/**
 * What stock is, for its tag (see `tagStock`): its shape where it's a plain tube, bar, angle or channel, else a profile
 * of its own, which its name says.
 */
export function stockTag(part is Stock) returns map
{
    var form = StockForm.PROFILE;
    var wall = undefined;
    // A nut strip is solid, but isn't bar without its holes
    const isPlain = part.profile == undefined && part.bore == undefined && !(part.solid ?? false);
    if (isPlain && tolerantEquals(part.wallX, part.wallY))
    {
        wall = part.wallX;
        form = (part.angle ?? false) ? StockForm.ANGLE : ((part.open ?? false) ? StockForm.CHANNEL : StockForm.TUBE);
    }
    return {
            "form" : form,
            "width" : part.width,
            "height" : part.height,
            "wall" : wall,
            // A custom one's says nothing more
            "name" : part.vendor == "Custom" ? undefined : part.partName,
            "lengths" : mapArray(part.stock, sold => sold.length)
        };
}

/**
 * Applies the manipulators' changes. Use it as the feature's manipulator change function.
 */
export function stockManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    // The nine points are numbered in the unflipped stock's orientation (see `stockPointOffsets`), so the manipulator's
    // index is the parameter's either way
    definition = pointManipulatorChange(definition, newManipulators);
    const flip = newManipulators[FLIP_MANIPULATOR];
    if (flip != undefined)
    {
        definition.flip = flip.flipped;
    }
    if (isFacePlacement(definition) || isHolePlacement(definition))
    {
        // Its points are Face at's (or Holes at's) choices, in order
        const at = newManipulators[SELECTION_AT_MANIPULATOR];
        if (at != undefined && at.index is number && at.index >= 0 && at.index < size(SELECTION_AT_POINTS))
        {
            definition[selectionAtParameter(definition)] = SELECTION_AT_POINTS[at.index];
        }
        // Dragged back past the face (or holes), the starting offset flips
        const offset = newManipulators[STARTING_OFFSET_MANIPULATOR];
        if (offset != undefined)
        {
            definition.startOffsetDistance = abs(offset.offset);
            definition.startOffsetOppositeDirection = offset.offset < 0 * meter;
        }
    }
    if (isEdgePlacement(definition) || isHolePlacement(definition))
    {
        // Dragged in past its end (the edge's, or between holes, where it ends without offsets), an offset flips
        const startOffset = newManipulators[START_OFFSET_MANIPULATOR];
        if (startOffset != undefined)
        {
            definition.edgeStartOffset = abs(startOffset.offset);
            definition.edgeStartOffsetOppositeDirection = startOffset.offset < 0 * meter;
        }
        const endOffset = newManipulators[END_OFFSET_MANIPULATOR];
        if (endOffset != undefined)
        {
            definition.edgeEndOffset = abs(endOffset.offset);
            definition.edgeEndOffsetOppositeDirection = endOffset.offset < 0 * meter;
        }
    }
    if (!isPointPlacement(definition))
    {
        return definition;
    }
    return extrudeManipulatorChange(context, definition, newManipulators);
}

/**
 * Call from the feature's editing logic function.
 *
 * Between holes, each end's offset is set to extend it by its pattern of holes (see `holePatternPeriod`) when it's
 * turned on (or when `partChanged`), unless it's been set, so its holes go on to the new end as they would on stock as
 * it's sold, rather than an end cutting through one.
 *
 * @param stock : The stock placed.
 * @param defaultOffset : How far each end's offset on an edge moves it in (with Opposite direction) when it's turned on
 *          (or when `partChanged`), unless it's been set; `undefined` to keep the bounds' default (extending it).
 * @param partChanged : Whether the part has changed.
 */
export function stockEditLogic(context is Context, id is Id, oldDefinition is map, definition is map, specifiedParameters is map,
    hiddenBodies is Query, stock is Stock, defaultOffset, partChanged is boolean) returns map
{
    // Nothing to do when the feature is created
    if (oldDefinition == {})
    {
        return definition;
    }
    if (isEdgePlacement(definition) || isHolePlacement(definition))
    {
        // Moved in along an edge (as Opposite direction), out between holes
        const offsetTo = isHolePlacement(definition) ? holePatternPeriod(stock) : defaultOffset;
        if (offsetTo != undefined)
        {
            for (var offset in { "edgeStartOffset" : "hasStartOffset", "edgeEndOffset" : "hasEndOffset" })
            {
                const turnedOn = definition[offset.value] && !(oldDefinition[offset.value] ?? false);
                if ((turnedOn || partChanged) && !(specifiedParameters[offset.key] ?? false))
                {
                    definition[offset.key] = offsetTo;
                    definition[offset.key ~ "OppositeDirection"] = isEdgePlacement(definition);
                }
            }
        }
        return definition;
    }
    if (!isPointPlacement(definition))
    {
        return definition;
    }
    // Along the extrude's direction from the selected point. A guard, not a fallback: editing logic mustn't throw while
    // the dialog is being filled in (no point, or no direction, selected yet), so then there's no axis, and no flips
    var extrudeAxis;
    try silent
    {
        const axisPlane = extrudeDirectionPlane(context, definition, getLocationPlane(context, definition));
        extrudeAxis = line(axisPlane.origin, axisPlane.normal);
    }
    return newExtrudeEditLogicAlong(context, definition, specifiedParameters, extrudeAxis);
}
