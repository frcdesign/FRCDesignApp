FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "core/bore.fs", version : "");
// SPLINE_XS_BORE_CLEARANCES, its close fit
import(path : "core/boreProfiles.gen.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "gears/gearTables.gen.fs", version : "");
import(path : "core/choices.fs", version : "");

/**
 * FRCDesign's library gears, generated for FRCDesignApp: WCP's, AndyMark's and REV's spur gears, in a Part Studio whose
 * configuration sets every parameter and offers only what's made (see gearTables.ts), so this dialog is a flat list of
 * enums.
 *
 * Each gear is built from its named dimensions, centered on the origin along the Z axis, its teeth's faces about the
 * origin: its teeth, joined to a center turned about the axis, with its bore and holes cut through. It has a mate
 * connector at the origin pointing up, and one on each end, pointing out.
 */
annotation { "Feature Type Name" : "Gear",
        "Feature Type Description" : "A gear." ~ CREDIT }
export const libraryGear = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GearVendor;

        annotation { "Name" : "Pitch", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.pitch is GearPitch;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is GearBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is GearTeeth;
    }
    {
        const choices = resolveChoices(GEARS, definition, ["vendor", "pitch", "bore", "teeth"]);
        if (choices.unmade == "pitch")
        {
            throw regenError("Selected vendor does not make this gear in this pitch, change the pitch.", ["pitch"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this gear with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this gear with these teeth, change the teeth.", ["teeth"]);
        }
        const vendor = choices.definition.vendor;
        const gear = mergeMaps(choices.made, {
                    "vendor" : GEAR_VENDOR_NAMES[vendor],
                    "diametralPitch" : DIAMETRAL_PITCHES[choices.definition.pitch]
                });

        const cuts = qUnion([boreTools(context, id + "bore", choices.definition.bore, gear), holeTools(context, id + "holes", gear)]);
        const center = buildCenter(context, id + "center", gear);
        const teeth = buildTeeth(context, id + "teeth", gear);
        const hasRim = rimRadius(gear) != undefined;
        const body = hasRim ? center : teeth;
        if (hasRim)
        {
            // Cut before the teeth are joined, as a boolean on a few faces is far faster than on every tooth's
            subtract(context, id + "cut", center, cuts);
        }
        if (!isQueryEmpty(context, center))
        {
            opBoolean(context, id + "join", {
                        "tools" : hasRim ? qUnion([center, teeth]) : qUnion([teeth, center]),
                        "operationType" : BooleanOperationType.UNION
                    });
        }
        if (!hasRim)
        {
            subtract(context, id + "cut", body, cuts);
        }

        if (gear.holes != undefined)
        {
            markWebHoles(context, id + "markHoles", body, gear);
        }
        const ends = gearEnds(gear);
        addEndConnectors(context, id, body, 0 * meter, ends.bottom, ends.top);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        const made = gearMaterial(gear, vendor);
        setPartProperties(context, body, gear, made.material, made.appearance);
    });

const DIAMETRAL_PITCHES = { (GearPitch.DP_10) : 10, (GearPitch.DP_20) : 20, (GearPitch.DP_32) : 32 };

/**
 * Where a gear ends along Z: its hubs' ends, or its teeth's faces.
 *
 * @returns {{ "top" : ValueWithUnits, "bottom" : ValueWithUnits }}
 */
export function gearEnds(gear is map) returns map
{
    return { "top" : gear.hubs?.top?.end ?? gear.faceWidth / 2, "bottom" : -(gear.hubs?.bottom?.end ?? gear.faceWidth / 2) };
}

/**
 * A gear's tooth form: Robot gear's involute at its pitch and pressure angle, with its flanks, tips and roots where its
 * vendor's model has them.
 */
export function libraryGearForm(gear is map) returns map
{
    var form = getGearForm(inch / gear.diametralPitch, gear.teeth, gear.pressureAngle, 0, gear.flankOffset);
    form.tipRadius = gear.tipRadius;
    form.rootRadius = gear.rootRadius;
    // Where its involutes start: the base circle, or the root, above it
    form.contactRadius = max(form.baseRadius, form.rootRadius);
    // A pinion thickened to mesh at a larger center distance is nearly pointed: where its involutes would meet below
    // its tip, its tip is where they're TIP_LAND apart
    const land = function(radius is ValueWithUnits) returns ValueWithUnits
        {
            return 2 * radius * toothHalfAngle(form, radius) / radian - TIP_LAND;
        };
    if (land(form.tipRadius) < 0 * meter)
    {
        var low = form.contactRadius;
        var high = form.tipRadius;
        for (var i = 0; i < 40; i += 1)
        {
            const middle = (low + high) / 2;
            if (land(middle) > 0 * meter)
            {
                low = middle;
            }
            else
            {
                high = middle;
            }
        }
        form.tipRadius = low;
    }
    return form;
}

const TIP_LAND = 0.002 * inch;

/**
 * The XY plane, turned `angle` about Z.
 */
function rotatedPlane(angle is ValueWithUnits) returns Plane
{
    return plane(WORLD_ORIGIN, Z_DIRECTION, vector(cos(angle), sin(angle), 0));
}

/** Extrudes `entities` along Z from `bottom` to `top`, sketched in the XY plane. */
function extrudeBetween(context is Context, id is Id, entities is Query, bottom is ValueWithUnits, top is ValueWithUnits) returns Query
{
    opExtrude(context, id, {
                "entities" : entities,
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : top,
                "startBound" : BoundingType.BLIND,
                "startDepth" : -bottom
            });
    return qCreatedBy(id, EntityType.BODY);
}

/**
 * The teeth, their faces about the origin: solid to the axis, or a rim in to `rimRadius`.
 */
function buildTeeth(context is Context, id is Id, gear is map) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    const form = libraryGearForm(gear);
    const profile = toothProfile(form);
    const pitch = 360 * degree / form.teeth;
    const at = function(corner is array, angle is ValueWithUnits) returns Vector
        {
            return corner[0] * vector(cos(angle + corner[1]), sin(angle + corner[1]));
        };
    for (var tooth = 0; tooth < form.teeth; tooth += 1)
    {
        for (var i, arc in profile)
        {
            const angle = gear.toothAngle + tooth * pitch;
            skArc(sketch, "tooth" ~ tooth ~ "_" ~ i, { "start" : at(arc[0], angle), "mid" : at(arc[1], angle), "end" : at(arc[2], angle) });
        }
    }
    const rim = rimRadius(gear);
    if (rim != undefined)
    {
        skCircle(sketch, "rim", { "center" : vector(0, 0) * meter, "radius" : rim });
    }
    skSolve(sketch);
    return extrudeBetween(context, id + "extrude", qSketchRegion(id + "sketch", true), -gear.faceWidth / 2, gear.faceWidth / 2);
}

/**
 * A tooth about angle 0, as four arcs, each its start, middle and end as a radius and angle: up a flank, across its tip,
 * down the other flank, and along the root to the next tooth. A flank is one arc through its involute's middle and tip,
 * and its foot on the root circle, straight down from where the involute starts.
 */
export function toothProfile(form is map) returns array
{
    const flank = function(radius is ValueWithUnits) returns ValueWithUnits
        {
            return toothHalfAngle(form, max(radius, form.contactRadius));
        };
    const root = form.rootRadius;
    const middle = (form.contactRadius + form.tipRadius) / 2;
    const tip = form.tipRadius;
    const pitch = 360 * degree / form.teeth;
    return [
            [[root, -flank(root)], [middle, -flank(middle)], [tip, -flank(tip)]],
            [[tip, -flank(tip)], [tip, 0 * degree], [tip, flank(tip)]],
            [[tip, flank(tip)], [middle, flank(middle)], [root, flank(root)]],
            [[root, flank(root)], [root, pitch / 2], [root, pitch - flank(root)]]
        ];
}

// A gear without pockets, but with roots this far out, has a rim this deep: outside any holes
const RIM_ROOT_RADIUS = 1 * inch;
const RIM_DEPTH = 0.1 * inch;

/**
 * The inside of the rim the teeth are built on, joined to a center built apart from them: a pocketed gear's pockets'
 * outer wall, or a large gear's just inside its roots. A small gear has none (`undefined`).
 */
function rimRadius(gear is map)
{
    const pocket = gear.pockets?.top ?? gear.pockets?.bottom;
    if (pocket != undefined)
    {
        return pocket.outerDiameter / 2;
    }
    return gear.rootRadius > RIM_ROOT_RADIUS ? gear.rootRadius - RIM_DEPTH : undefined;
}

/** What's about the axis: the hubs, and out into a rim, the web. Nothing, for a gear with neither. */
function buildCenter(context is Context, id is Id, gear is map) returns Query
{
    if (gear.hubs == undefined && rimRadius(gear) == undefined)
    {
        return qNothing();
    }
    const bottom = centerSideEdges(gear, "bottom");
    const top = centerSideEdges(gear, "top");
    const points = mapArray(concatenateArrays([bottom, reverse(top)]), each => each.point);
    // Each point's name is its edge's from the axis out, so the first has none
    const names = (side, edges) => mapArray(subArray(edges, 1, size(edges)), each => side ~ each.name);
    return revolvePolygon(context, id, points, concatenateArrays([names("bottom", bottom), ["rim"], reverse(names("top", top)), ["axis"]]));
}

// How far the web reaches into the rim, and a cut starts outside the face it opens through
const OVERLAP = 0.03 * inch;

const SIDES = { "bottom" : -1, "top" : 1 };

/** One side of the center's section through the axis (x out from it, y along it), from the axis out. */
export function centerSide(gear is map, side is string) returns array
{
    return mapArray(centerSideEdges(gear, side), each => each.point);
}

/** `centerSide`'s points, each with what the edge to it is. */
function centerSideEdges(gear is map, side is string) returns array
{
    const to = function(name is string, x is ValueWithUnits, y is ValueWithUnits) returns map
        {
            return { "name" : name, "point" : vector(x, y) };
        };
    const sign = SIDES[side];
    const face = gear.faceWidth / 2;
    const hub = gear.hubs?[side];
    const pocket = gear.pockets?[side];
    var points = [];
    if (hub != undefined)
    {
        const chamfer = hub.chamfer ?? 0 * meter;
        points = [to("Hub", hub.diameter / 2 - chamfer, hub.end), to("HubChamfer", hub.diameter / 2, hub.end - chamfer)];
    }
    if (pocket != undefined)
    {
        if (hub == undefined || !tolerantEquals(hub.diameter, pocket.innerDiameter))
        {
            // A boss about the axis up to the face, wider than the hub on it
            points = concatenateArrays([points, hub == undefined ? [] : [to("HubWall", hub.diameter / 2, face)], [to("Boss", pocket.innerDiameter / 2, face)]]);
        }
        points = concatenateArrays([points, [to("PocketWall", pocket.innerDiameter / 2, pocket.floor), to("PocketFloor", rimRadius(gear) + OVERLAP, pocket.floor)]]);
    }
    else if (rimRadius(gear) != undefined)
    {
        // The web's face, flush with the teeth's
        points = concatenateArrays([points, hub == undefined ? [] : [to("HubWall", hub.diameter / 2, face)], [to("Web", rimRadius(gear) + OVERLAP, face)]]);
    }
    else if (hub == undefined)
    {
        // Ends inside the teeth
        points = [to("Inside", gear.hubs[side == "top" ? "bottom" : "top"].diameter / 2, 0 * meter)];
    }
    points = concatenateArrays([[to("", 0 * meter, points[0].point[1])], points]);
    var distinct = [];
    for (var point in points)
    {
        const placed = to(point.name, point.point[0], sign * point.point[1]);
        if (distinct == [] || !tolerantEquals(placed.point, distinct[size(distinct) - 1].point))
        {
            distinct = append(distinct, placed);
        }
    }
    return distinct;
    }

    /** What cuts the bore: `gearBore`, and a round one's counterbore, up from the bottom. */
    function boreTools(context is Context, id is Id, bore is GearBore, gear is map) returns Query
    {
        const ends = gearEnds(gear);
        var cut = gearBore(bore, gear);
        cut.depth = max(ends.top, -ends.bottom) + OVERLAP;
        const tool = boreTool(context, id + "bore", cut, rotatedPlane(gear.bore?.angle ?? 0 * degree));
        const counterbore = gear.bore?.counterbore;
        if (counterbore == undefined)
        {
            return tool;
        }
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "counterbore", { "center" : vector(0, 0) * meter, "radius" : counterbore.diameter / 2 });
        skSolve(sketch);
        const wide = extrudeBetween(context, id + "counterbore", qSketchRegion(id + "sketch"), ends.bottom - OVERLAP, counterbore.top);
        return qUnion([tool, wide]);
    }

    /** What cuts the holes through the web: each a circle, or a slot between two alike. */
    function holeTools(context is Context, id is Id, gear is map) returns Query
    {
        if (gear.holes == undefined)
        {
            return qNothing();
        }
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        for (var i, hole in GEAR_HOLES[gear.holes])
        {
            const start = vector(hole[0][0], hole[0][1]) * inch;
            const radius = hole[0][2] * inch;
            if (size(hole) == 1)
            {
                skCircle(sketch, "hole" ~ i, { "center" : start, "radius" : radius });
                continue;
            }
            const end = vector(hole[1][0], hole[1][1]) * inch;
            const along = normalize(end - start) * radius;
            const across = vector(-along[1], along[0]);
            skLineSegment(sketch, "left" ~ i, { "start" : start + across, "end" : end + across });
            skArc(sketch, "end" ~ i, { "start" : end + across, "mid" : end + along, "end" : end - across });
            skLineSegment(sketch, "right" ~ i, { "start" : end - across, "end" : start - across });
            skArc(sketch, "start" ~ i, { "start" : start - across, "mid" : start - along, "end" : start + across });
        }
        skSolve(sketch);
        const ends = gearEnds(gear);
        return extrudeBetween(context, id + "extrude", qSketchRegion(id + "sketch"), ends.bottom - OVERLAP, ends.top + OVERLAP);
    }

    /** Marks the holes through the web, each a #10 screw's clearance: a slot is two run together. */
    function markWebHoles(context is Context, id is Id, body is Query, gear is map)
    {
        const face = gear.faceWidth / 2;
        const bottom = -(gear.pockets?.bottom?.floor ?? face);
        const top = gear.pockets?.top?.floor ?? face;
        for (var i, hole in GEAR_HOLES[gear.holes])
        {
            const along = size(hole) == 1 ? vector(1, 0) : normalize(vector(hole[1][0] - hole[0][0], hole[1][1] - hole[0][1]));
            var holes = [];
            for (var j, circle in hole)
            {
                holes = append(holes, {
                            "start" : vector(circle[0] * inch, circle[1] * inch, bottom),
                            "direction" : Z_DIRECTION,
                            "length" : top - bottom,
                            "wallDirection" : vector(along[0], along[1], 0) * (j == 0 ? -1 : 1)
                        });
            }
            markHolesAt(context, id + ("hole" ~ i), body, holes, mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 2 * hole[0][2] * inch }));
        }
    }

    /**
     * A gear's bore: a spline or HXL bore as core/bore.fs has it, or a hex (its corners rounded, for a rounded hex), keyed,
     * Falcon spline or round bore of its vendor's sizes.
     */
    export function gearBore(bore is GearBore, gear is map) returns Bore
    {
        if (bore == GearBore.HXL)
        {
            return hxlBore(undefined, ["bore"]);
        }
        if (bore == GearBore.SPLINE_XS)
        {
            return libraryBore({
                        "shape" : BoreShape.SPLINE,
                        "across" : splineDiameter(SplineType.SPLINE_XS),
                        "splineType" : SplineType.SPLINE_XS,
                        "clearance" : SPLINE_XS_BORE_CLEARANCES[Fit.CLOSE],
                        "fit" : Fit.CLOSE
                    });
        }
        if (bore == GearBore.SPLINE_XL)
        {
            return libraryBore({ "shape" : BoreShape.SPLINE, "across" : splineDiameter(SplineType.SPLINE_XL), "splineType" : SplineType.SPLINE_XL });
        }
        const sizes = gear.bore;
        if (sizes.across != undefined)
        {
            return libraryBore({ "shape" : BoreShape.HEX, "across" : sizes.across, "roundedDiameter" : sizes.roundedDiameter });
        }
        if (sizes.grooves != undefined)
        {
            return libraryBore({ "shape" : BoreShape.ROUND, "across" : sizes.minorDiameter, "outline" : falconOutline(sizes) });
        }
        return libraryBore({
                    "shape" : BoreShape.ROUND,
                    "across" : sizes.diameter,
                    "outline" : sizes.keyWidth == undefined ? undefined : keyOutline(sizes)
                });
    }

    function libraryBore(bore is map) returns Bore
    {
        return mergeMaps({ "clearance" : 0 * meter, "parameters" : ["bore"], "chamferParameters" : [] }, bore) as Bore;
    }

    /** A keyed bore's outline, as `skSection` draws it: its circle, and its key's slot along X. */
    export function keyOutline(bore is map) returns array
    {
        const r = bore.diameter / 2 / millimeter;
        const side = bore.keyWidth / 2 / millimeter;
        const reach = bore.keyReach / millimeter;
        const meets = sqrt(r ^ 2 - side ^ 2);
        return [
                [1, meets, side, -r, 0, meets, -side],
                [0, meets, -side, reach, -side],
                [0, reach, -side, reach, side],
                [0, reach, side, meets, side]
            ];
    }

    /**
     * A Falcon spline bore's outline, as `skSection` draws it: its grooves, the first along X, between arcs `minorAngle` wide
     * of its minor circle. A groove's flanks run straight to an arc `majorAngle` wide of its major circle, or with none, it's
     * one arc.
     */
    export function falconOutline(bore is map) returns array
    {
        const minor = bore.minorDiameter / 2 / millimeter;
        const major = bore.majorDiameter / 2 / millimeter;
        const pitch = 360 * degree / bore.grooves;
        // Each groove's half width at the minor circle
        const half = (pitch - bore.minorAngle) / 2;
        const at = function(radius is number, angle is ValueWithUnits) returns array
            {
                return [radius * cos(angle), radius * sin(angle)];
            };
        var entities = [];
        for (var k = 0; k < bore.grooves; k += 1)
        {
            const middle = k * pitch;
            const start = at(minor, middle - half);
            const end = at(minor, middle + half);
            if (bore.majorAngle > 0 * degree)
            {
                const flankStart = at(major, middle - bore.majorAngle / 2);
                const flankEnd = at(major, middle + bore.majorAngle / 2);
                entities = append(entities, concatenateArrays([[0], start, flankStart]));
                entities = append(entities, concatenateArrays([[1], flankStart, at(major, middle), flankEnd]));
                entities = append(entities, concatenateArrays([[0], flankEnd, end]));
            }
            else
            {
                entities = append(entities, concatenateArrays([[1], start, at(major, middle), end]));
            }
            entities = append(entities, concatenateArrays([[1], end, at(minor, middle + pitch / 2), at(minor, middle + pitch - half)]));
        }
        return entities;
    }

    /**
     * A gear's material and color: WCP's aluminum is 7075-T6, and AndyMark doesn't say, so its is 6061; steel is 4140,
     * black but for AndyMark's, which is zinc plated.
     *
     * @returns {{ "material" : Material, "appearance" : Color }}
     */
    export function gearMaterial(gear is map, vendor is GearVendor) returns map
    {
        if (gear.material == GearMaterial.ALUMINUM)
        {
            return { "material" : vendor == GearVendor.WCP ? ALUMINUM_7075 : ALUMINUM, "appearance" : vendor == GearVendor.AM ? ANDYMARK_ALUMINUM_GEAR : WCP_ALUMINUM_GEAR };
        }
        if (gear.material == GearMaterial.BRASS)
        {
            return { "material" : BRASS, "appearance" : BRASS_YELLOW };
        }
        return { "material" : STEEL, "appearance" : vendor == GearVendor.AM ? MEDIUM_GRAY : BLACK };
    }
