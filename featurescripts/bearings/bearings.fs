FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/sketchData.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bearings/bearingTables.gen.fs", version : "");

/**
 * FRCDesign's library bearings, generated for FRCDesignApp: flanged, radial, X-contact, needle roller, V-groove, linear,
 * and thrust bearings. They're made in a Part
 * Studio whose configuration sets every parameter and offers only what's made (see bearingTables.ts), so this dialog is
 * rarely seen: a flat list of enums, with no conditions, which the configuration filters. Each Part Studio fixes the
 * Catalog to its own, and the feature looks the bearing up in that catalog's alone, so an input its configuration hides
 * resolves to the one bearing that studio makes there.
 *
 * Each bearing is built along the Z axis, with a mate connector at the origin pointing out of the hole it sits in: a
 * flanged bearing's flange is above the origin, and the rest of it below; any other but a thrust bearing is below, its
 * top face at the origin. Each points out of the part it's on, as do the ones on its top and bottom faces, where what's
 * stacked on its shaft sits against it: a flange's top points up, and any bearing's bottom down. An unflanged bearing's
 * top is where it seats, so it has no other. A thrust bearing lies on a face, not in a hole: it's above the origin, its
 * bottom face there.
 *
 * Every ball bearing's colors are the same, as WCP's models color them, whatever its vendor's: steel grey races, and
 * shields of `BEARING_RECESS` or black seals between them.
 */

// Each race's thickness, of the distance from the bore's corners to the outer diameter, as REV's and AndyMark's models
// have them
const RACE_FRACTION = 0.3;
// How far the shields or seals between the races sit in from the faces, of the bearing's width
const SHIELD_RECESS = 1 / 16;
// Each of a thrust ball bearing's two washers, of its width, and how far the cage between them sits in from their inside
// and outside, of the distance between those, as goBILDA's models of its 1613 series have them
const WASHER_FRACTION = 0.26;
const CAGE_RECESS = 0.1;
// TODO: no vendor's model gives a needle-roller cage's rims, inside and outside its rollers: this much of the distance
// between its bore and outer diameter, each
const NEEDLE_RIM_FRACTION = 0.15;

annotation { "Feature Type Name" : "Bearing",
        "Feature Type Description" : "A bearing." ~ CREDIT }
export const libraryBearing = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is BearingVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bearingType is BearingType;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is BearingBore;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is BearingSize;

        annotation { "Name" : "Dimensions", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.dimensions is BearingDimensions;

        annotation { "Name" : "Seal", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.seal is BearingSeal;

        annotation { "Name" : "Catalog", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.catalog is BearingCatalog;
    }
    {
        const choices = resolveChoices(catalogBearings(BEARINGS, definition.catalog), definition, ["vendor", "bearingType", "bore", "size", "dimensions", "seal"]);
        if (choices.unmade == "bearingType")
        {
            throw regenError("Selected vendor does not make this type of bearing, change the type.", ["bearingType"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this bearing with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this bearing in this size, change the size.", ["size"]);
        }
        if (choices.unmade == "dimensions")
        {
            throw regenError("Selected vendor does not make this bearing, change the dimensions.", ["dimensions"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this bearing with this seal, change the seal.", ["seal"]);
        }
        definition = choices.definition;
        const bearing = choices.made;
        const boreShape = BEARING_BORES[definition.bore][definition.size];
        const isThrust = isThrustBearing(definition.bearingType);
        const hasSection = bearing.section != undefined;

        // 1. Revolve its races, from the axis out, with the shields or seals between them recessed; or a thrust bearing's
        // washers and cage, or another's own section, around its bore
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        const points = hasSection ? sectionProfile(bearing) :
            (isThrust ? thrustProfile(bearing, boreRadius(boreShape), definition.bearingType) :
                bearingProfile(bearing, boreRadius(boreShape), definition.bearingType));
        const names = hasSection ? sectionEdges(bearing) : (isThrust ? THRUST_EDGES[definition.bearingType] : bearingEdges(definition.bearingType));
        skNamedPolygon(sketch, points, names);
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        const body = qCreatedBy(id + "revolve", EntityType.BODY);

        // 2. Cut its bore through
        const isFlanged = definition.bearingType == BearingType.FLANGED;
        const bottom = isThrust ? 0 * meter : ((isFlanged ? bearing.flangeThickness : 0 * meter) - bearing.width);
        if (!isThrust && !hasSection)
        {
            cutBore(context, id + "bore", body, boreShape, bottom, bearing.width);
        }

        // 3. Seat it, and mark its top and bottom, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        if (isThrust || isFlanged)
        {
            opMateConnector(context, id + "topMateConnector", {
                        "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, bottom + bearing.width), X_DIRECTION, Z_DIRECTION),
                        "owner" : body
                    });
        }
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, bottom), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBearingProperties(context, body, bearing);
        if (isThrust)
        {
            // The cage's faces, between the washers, or the rollers'
            const cage = mapArray(cagePoints(points, definition.bearingType), function(point is Vector)
                {
                    return qOwnedByBody(body, EntityType.FACE)->qContainsPoint(vector(point[0], 0 * meter, point[1]));
                });
            setProperty(context, { "entities" : qUnion(cage), "propertyType" : PropertyType.APPEARANCE, "value" : BEARING_RECESS });
        }
        else if (hasSection)
        {
            if (bearing.sectionRecess != undefined)
            {
                // Its shields, seals, or rollers, at each end: a profile's points run from its top to its bottom
                const index = bearing.sectionRecess;
                const faces = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE);
                const recesses = qUnion([faces->qContainsPoint(sealPoint(points, index + 1)), faces->qContainsPoint(sealPoint(points, size(points) - 2 - index))]);
                setProperty(context, { "entities" : recesses, "propertyType" : PropertyType.APPEARANCE, "value" : BEARING_RECESS });
            }
        }
        else if (definition.seal == BearingSeal.SHIELDED || definition.seal == BearingSeal.SEALED)
        {
            // The shields' or seals' faces, between the races
            const faces = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE);
            const seals = qUnion([faces->qContainsPoint(sealPoint(points, 3)), faces->qContainsPoint(sealPoint(points, size(points) - 4))]);
            setProperty(context, {
                        "entities" : seals,
                        "propertyType" : PropertyType.APPEARANCE,
                        "value" : definition.seal == BearingSeal.SEALED ? BLACK : BEARING_RECESS
                    });
        }
    });

/** `entries` (`BEARINGS`, or a level of it) with only the bearings `catalog` makes, and no level left empty. */
export function catalogBearings(entries is map, catalog is BearingCatalog) returns map
{
    var found = {};
    for (var key, value in entries)
    {
        if (value.catalogs != undefined)
        {
            if (isIn(catalog, value.catalogs))
            {
                found[key] = value;
            }
        }
        else
        {
            const inner = catalogBearings(value, catalog);
            if (size(inner) > 0)
            {
                found[key] = inner;
            }
        }
    }
    return found;
}

/**
 * `definition` with each of `parameters`, a level of `entries` each, set to the option it stands for (see `resolve`),
 * and what they make (`made`); or the first parameter nothing is made in (`unmade`).
 */
export function resolveChoices(entries is map, definition is map, parameters is array) returns map
{
    var level = entries;
    for (var parameter in parameters)
    {
        const option = resolve(level, definition[parameter]);
        if (option == undefined)
        {
            return { "unmade" : parameter };
        }
        definition[parameter] = option;
        level = level[option];
    }
    return { "definition" : definition, "made" : level };
}

/**
 * The option of `entries` an input holding `value` stands for: `value` where it's made, or else the one option made.
 * The configuration hides an input where only one of its options is made, and a hidden input keeps whatever it was last
 * set to.
 */
export function resolve(entries is map, value)
{
    if (entries[value] != undefined)
    {
        return value;
    }
    return size(entries) == 1 ? keys(entries)[0] : undefined;
}

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * How far a bore reaches from the axis: a round bore's radius, or a hex's corners, where they're rounded the round's.
 */
export function boreRadius(boreShape is map) returns ValueWithUnits
{
    if (boreShape.acrossFlats == undefined)
    {
        return boreShape.diameter / 2;
    }
    const corner = boreShape.acrossFlats / sqrt(3);
    return boreShape.diameter == undefined ? corner : min(corner, boreShape.diameter / 2);
}

/**
 * The bearing's half section, revolved about the axis, from its bottom on the axis: up its inner race to its top, with
 * the shields between its races recessed from each face, and out to its outer diameter and a flanged one's flange.
 * A flanged bearing's flange is above the origin, the rest of it below; a radial bearing is below the origin. An
 * extended inner race (`outerWidth`) stands out of both faces of the outer race.
 */
export function bearingProfile(bearing is map, boreRadius is ValueWithUnits, bearingType is BearingType) returns array
{
    const zero = 0 * meter;
    const radius = bearing.outerDiameter / 2;
    const isFlanged = bearingType == BearingType.FLANGED;
    const recess = bearing.width * SHIELD_RECESS;
    const race = (radius - boreRadius) * RACE_FRACTION;
    const inner = boreRadius + race;
    const outer = radius - race;
    const top = isFlanged ? bearing.flangeThickness : zero;
    const bottom = top - bearing.width;
    const inset = bearing.outerWidth == undefined ? zero : (bearing.width - bearing.outerWidth) / 2;
    const outerBottom = bottom + inset;
    const outerTop = top - inset;
    var side = [vector(radius, outerTop)];
    if (isFlanged)
    {
        const flange = bearing.flangeDiameter / 2;
        side = [vector(radius, zero), vector(flange, zero), vector(flange, outerTop)];
    }
    return concatenateArrays([
                [vector(zero, bottom), vector(inner, bottom), vector(inner, outerBottom + recess),
                    vector(outer, outerBottom + recess), vector(outer, outerBottom), vector(radius, outerBottom)],
                side,
                [vector(outer, outerTop), vector(outer, outerTop - recess), vector(inner, outerTop - recess),
                    vector(inner, top), vector(zero, top), vector(zero, bottom)]
            ]);
}

/** What each of `bearingProfile`'s edges is. */
function bearingEdges(bearingType is BearingType) returns array
{
    return concatenateArrays([
                ["bottomInner", "bottomInnerWall", "bottomShield", "bottomOuterWall", "bottomOuter", "outer"],
                bearingType == BearingType.FLANGED ? ["flangeBottom", "flange"] : [],
                ["topOuter", "topOuterWall", "topShield", "topInnerWall", "topInner", "axis"]
            ]);
}

/**
 * The section of a bearing whose table gives it (`section`: diameters, each with how far in from its face it is, from its
 * bore out and then in to its middle), revolved about the axis, below the origin: its points from its top at its bore,
 * around to its bottom there, and closed.
 */
export function sectionProfile(bearing is map) returns array
{
    var upper = [];
    var lower = [];
    for (var point in bearing.section)
    {
        const radius = point[0] / 2;
        upper = append(upper, vector(radius, -point[1]));
        // Its middle's is in both halves
        if (!tolerantEquals(point[1], bearing.width / 2))
        {
            lower = append(lower, vector(radius, point[1] - bearing.width));
        }
    }
    return concatenateArrays([upper, reverse(lower), [upper[0]]]);
}

/** What each of `sectionProfile`'s edges is: each half's numbered out from the bore, as the table has them. */
function sectionEdges(bearing is map) returns array
{
    const last = size(bearing.section) - 1;
    const meetsInMiddle = tolerantEquals(bearing.section[last][1], bearing.width / 2);
    const half = range(0, last - 1);
    return concatenateArrays([mapArray(half, i => "top" ~ i), meetsInMiddle ? [] : ["outer"], mapArray(reverse(half), i => "bottom" ~ i), ["bore"]]);
}

/** Whether a bearing takes a load along its shaft, lying on a face. */
export function isThrustBearing(bearingType is BearingType) returns boolean
{
    return bearingType == BearingType.THRUST_BALL || bearingType == BearingType.THRUST_NEEDLE;
}

/**
 * A thrust bearing's section, revolved about the axis, above the origin, counterclockwise from its bottom at its bore: a
 * ball one's two washers, with the cage between them recessed from their insides and outsides, or a needle roller one's
 * cage, its rims recessed from the faces of the rollers between them.
 */
export function thrustProfile(bearing is map, boreRadius is ValueWithUnits, bearingType is BearingType) returns array
{
    const zero = 0 * meter;
    const radius = bearing.outerDiameter / 2;
    const top = bearing.width;
    if (bearingType == BearingType.THRUST_NEEDLE)
    {
        const rim = (radius - boreRadius) * NEEDLE_RIM_FRACTION;
        const inner = boreRadius + rim;
        const outer = radius - rim;
        const recess = bearing.width * SHIELD_RECESS;
        return [vector(boreRadius, recess), vector(inner, recess), vector(inner, zero), vector(outer, zero), vector(outer, recess), vector(radius, recess),
                vector(radius, top - recess), vector(outer, top - recess), vector(outer, top), vector(inner, top), vector(inner, top - recess), vector(boreRadius, top - recess),
                vector(boreRadius, recess)];
    }
    const recess = (radius - boreRadius) * CAGE_RECESS;
    const inner = boreRadius + recess;
    const outer = radius - recess;
    const washer = bearing.width * WASHER_FRACTION;
    return [vector(boreRadius, zero), vector(radius, zero), vector(radius, washer), vector(outer, washer), vector(outer, top - washer), vector(radius, top - washer),
            vector(radius, top), vector(boreRadius, top), vector(boreRadius, top - washer), vector(inner, top - washer), vector(inner, washer), vector(boreRadius, washer),
            vector(boreRadius, zero)];
}

/** What each of `thrustProfile`'s edges is. */
const THRUST_EDGES = {
        BearingType.THRUST_BALL : ["bottom", "bottomOuter", "bottomWasherTop", "cageOuter", "topWasherBottom", "topOuter",
            "top", "topBore", "topWasherInside", "cageInner", "bottomWasherInside", "bottomBore"],
        BearingType.THRUST_NEEDLE : ["bottomInnerRim", "bottomInnerWall", "bottom", "bottomOuterWall", "bottomOuterRim", "outer",
            "topOuterRim", "topOuterWall", "top", "topInnerWall", "topInnerRim", "bore"]
    };

/** A point on each of a ball cage's sides, or each of the rollers' faces, from `thrustProfile`'s points. */
function cagePoints(points is array, bearingType is BearingType) returns array
{
    const sides = bearingType == BearingType.THRUST_BALL ? [3, 9] : [2, 8];
    return mapArray(sides, function(index is number)
        {
            return (points[index] + points[index + 1]) / 2;
        });
}

/**
 * A point on a shield's face, halfway between the races, from the profile's point at its inner race (`index`).
 */
function sealPoint(points is array, index is number) returns Vector
{
    const middle = (points[index - 1] + points[index]) / 2;
    return vector(middle[0], 0 * meter, middle[1]);
}

/**
 * Cuts a bore through the bearing: a hex's corners rounded to its `diameter` where it has one.
 */
export function cutBore(context is Context, id is Id, body is Query, boreShape is map, bottom is ValueWithUnits, width is ValueWithUnits)
{
    // From below the bearing to above it, so the cut doesn't share its faces
    const start = bottom - width;
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(0 * meter, 0 * meter, start), Z_DIRECTION) });
    if (boreShape.diameter != undefined)
    {
        skCircle(sketch, "round", { "center" : vector(0, 0) * meter, "radius" : boreShape.diameter / 2 });
    }
    if (boreShape.acrossFlats != undefined)
    {
        skRegularPolygon(sketch, "hex", {
                    "center" : vector(0, 0) * meter,
                    "firstVertex" : vector(boreShape.acrossFlats / sqrt(3), 0 * meter),
                    "sides" : 6
                });
    }
    skSolve(sketch);
    // Where a round rounds a hex's corners, the bore is the region both enclose, around the axis
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId)->qContainsPoint(vector(0 * meter, 0 * meter, start)),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 3 * width
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Sets a part's properties from its table entry (see bearingTables.ts's `Record`): its name, its vendor and part
 * number where it has them, its Description (see `setDescription`), and its material and appearance.
 */
export function setBearingProperties(context is Context, body is Query, entry is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : entry.name });
    if (entry.vendor != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : entry.vendor });
    }
    if (entry.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : entry.partNumber });
    }
    setDescription(context, body, entry);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : entry.material });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : entry.appearance });
}
