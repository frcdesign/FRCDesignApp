FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bevelGears/bevelGearTables.gen.fs", version : "");

/**
 * FRCDesign's library bevel gears, generated for FRCDesignApp: each vendor's straight bevel gears, in a Part Studio
 * whose configuration sets every parameter and offers only what's made (see bevelGearTables.ts), so this dialog is a
 * flat list of enums.
 *
 * Each gear is built from dimensions measured off its vendor's STEP file, standing on its back on the origin, its axis
 * up the Z axis toward its apex. It has a mate connector at its apex, pointing up its axis, and one on each end, pointing out.
 */
annotation { "Feature Type Name" : "Bevel gear",
        "Feature Type Description" : "A bevel gear, standing on its back." ~ CREDIT }
export const libraryBevelGear = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is BevelGearVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is BevelGearBore;

        annotation { "Name" : "Teeth", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.teeth is BevelGearTeeth;
    }
    {
        const choices = resolveChoices(BEVEL_GEARS, definition, ["vendor", "bore", "teeth"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const gear = choices.made;

        const body = revolvePolygons(context, id + "blank", [mapArray(gear.outline, point => vector(point))]);
        // So its faces' seam goes through a tooth's middle, clear of the gaps
        opTransform(context, id + "turn", { "bodies" : body, "transform" : rotationAround(line(vector(0, 0, 0) * inch, Z_DIRECTION), gear.toothAngle) });
        cutTeeth(context, id + "teeth", body, gear);
        cutBore(context, id + "bore", body, gear);
        // In one cut, as they may overlap
        if (gear.holes != undefined)
        {
            cutUp(context, id + "holes", body, gear, gear.holes.bottom, function(sketch is Sketch)
                {
                    for (var i, circle in gear.holes.circles)
                    {
                        for (var k = 0; k < circle.count; k += 1)
                        {
                            const angle = circle.angle + k * 360 * degree / circle.count;
                            skCircle(sketch, "hole" ~ i ~ "_" ~ k, { "center" : vector(cos(angle), sin(angle)) * circle.radius, "radius" : circle.diameter / 2 });
                        }
                    }
                });
        }
        if (gear.holes != undefined && gear.holes.tappedTo != undefined)
        {
            const circle = gear.holes.circles[0];
            var tapped = [];
            for (var k = 0; k < circle.count; k += 1)
            {
                const angle = circle.angle + k * 360 * degree / circle.count;
                tapped = append(tapped, {
                            "start" : vector(cos(angle) * circle.radius, sin(angle) * circle.radius, gear.holes.bottom),
                            "direction" : Z_DIRECTION,
                            "length" : gear.holes.tappedTo - gear.holes.bottom
                        });
            }
            markHolesAt(context, id + "markHoles", body, tapped, TAPPED_HOLE_10_32);
        }

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, gear.apex), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, gear.top), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        const aluminum = gear.material == BevelGearMaterial.ALUMINUM;
        setPartProperties(context, body, gear, aluminum ? ALUMINUM_7075 : STEEL, aluminum ? WCP_ALUMINUM_GEAR : BLACK);
    });

/** Past its ends, so a cut through one leaves no sliver there. */
const PAST = 0.01 * inch;

/**
 * Cuts its bore through it: a hex, a circle, or the two (what either encloses, or both if it's `rounded`), with a
 * key, and a notch from its axis down from its top.
 */
function cutBore(context is Context, id is Id, body is Query, gear is map)
{
    const bore = gear.bore;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * inch, 0 * inch, -PAST), Z_DIRECTION, X_DIRECTION) });
    const direction = vector(cos(bore.angle), sin(bore.angle));
    if (bore.across != undefined)
    {
        skRegularPolygon(sketch, "hex", {
                    "center" : vector(0, 0) * inch,
                    "firstVertex" : direction * bore.across / 2 / cos(30 * degree),
                    "sides" : 6
                });
    }
    if (bore.diameter != undefined)
    {
        skCircle(sketch, "circle", { "center" : vector(0, 0) * inch, "radius" : bore.diameter / 2 });
    }
    if (bore.key != undefined)
    {
        skKey(sketch, "key", direction, bore.key.width, bore.key.reach, false);
    }
    skSolve(sketch);
    const regions = (bore.rounded ?? false) ? qSketchRegion(id + "sketch")->qContainsPoint(vector(0 * inch, 0 * inch, -PAST)) : qCreatedBy(id + "sketch", EntityType.FACE);
    opExtrude(context, id + "extrude", {
                "entities" : regions,
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : gear.top + 2 * PAST
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    if (bore.notch != undefined)
    {
        cutUp(context, id + "notch", body, gear, bore.notch.bottom, function(notchSketch is Sketch)
            {
                skKey(notchSketch, "notch", direction, bore.notch.width, bore.notch.reach, true);
            });
    }
}

/** A key `width` wide from the sketch's origin out along `direction` to `reach`: square ended, or `round`. */
function skKey(sketch is Sketch, name is string, direction is Vector, width is ValueWithUnits, reach is ValueWithUnits, round is boolean)
{
    const side = vector(-direction[1], direction[0]) * width / 2;
    const end = direction * (round ? reach - width / 2 : reach);
    skLineSegment(sketch, name ~ "left", { "start" : side, "end" : end + side });
    skLineSegment(sketch, name ~ "base", { "start" : -side, "end" : side });
    skLineSegment(sketch, name ~ "right", { "start" : end - side, "end" : -side });
    if (round)
    {
        skArc(sketch, name ~ "end", { "start" : end + side, "mid" : direction * reach, "end" : end - side });
    }
    else
    {
        skLineSegment(sketch, name ~ "end", { "start" : end + side, "end" : end - side });
    }
}

/** Cuts what `sketchTool` sketches, on a plane across its axis at `bottom`, from there up through its top. */
function cutUp(context is Context, id is Id, body is Query, gear is map, bottom is ValueWithUnits, sketchTool is function)
{
    // From its back, it cuts through it
    const start = tolerantEquals(bottom, 0 * inch) ? -PAST : bottom;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * inch, 0 * inch, start), Z_DIRECTION, X_DIRECTION) });
    sketchTool(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : gear.top + PAST - start
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** How far past its tips a gap's cut reaches, along its back cone. */
const GAP_MARGIN = 0.002 * inch;

/**
 * Its teeth's form, as `sketchToothGap` sketches a gap (see `sphericalBevelForm`): its spherical involute flanks, as
 * thick as its vendor's on its pitch cone, from its roots to a little above its tips.
 */
export function bevelGearForm(gear is map) returns map
{
    const cones = bevelCones(gear.module, gear.teeth, gear.mateTeeth, 90 * degree);
    const mateCones = bevelCones(gear.module, gear.mateTeeth, gear.teeth, 90 * degree);
    const coneDistance = cones.coneDistance;
    const addendum = coneDistance * tan(gear.tipAngle - cones.pitchAngle);
    const dedendum = coneDistance * tan(cones.pitchAngle - gear.rootAngle);
    // Its mate's tips reach as far into its gaps as its own reach out, in a working depth of twice the module
    const mateAddendum = max(2 * gear.module - addendum, gear.module / 2);
    return sphericalBevelForm(gear.module, gear.teeth, cones, mateCones.pitchAngle, gear.pressureAngle, gear.thickness,
        addendum + GAP_MARGIN, dedendum, mateAddendum, 0 * meter);
}

/**
 * Cuts its teeth's gaps, as Robot gear cuts a bevel gear's: a gap sketched on the plane square to its pitch cone through the
 * middle of the gap after its first tooth (at `toothAngle`), lofted to the same gap scaled toward its apex, so its flanks run
 * straight to it, but of flats (`sketchFlatGap`). It runs a little past where its vendor's gaps end, and is patterned once per tooth.
 */
function cutTeeth(context is Context, id is Id, body is Query, gear is map)
{
    const cones = bevelCones(gear.module, gear.teeth, gear.mateTeeth, 90 * degree);
    const pitchAngle = cones.pitchAngle;
    const coneDistance = cones.coneDistance;
    const form = bevelGearForm(gear);

    const axis = Z_DIRECTION;
    const x = vector(cos(gear.toothAngle), sin(gear.toothAngle), 0);
    const apex = vector(0 * meter, 0 * meter, gear.apex);
    // Its back's pitch circle's center, and out along its back cone to the first tooth's pitch point
    const origin = apex - axis * coneDistance * cos(pitchAngle);
    const radial = x * cos(pitchAngle) + axis * sin(pitchAngle);
    const pitchPoint = origin + x * cones.pitchRadius;
    const backApex = pitchPoint - radial * coneDistance * tan(pitchAngle);
    const gapTurn = rotationAround(line(origin, axis), 180 * degree / gear.teeth);
    const gapRadial = gapTurn.linear * radial;
    const gapAround = cross(axis, gapTurn.linear * x);
    const toothLine = 180 * degree / form.teeth;
    const scales = [gear.gapReach[1] + 0.05, gear.gapReach[0] - 0.1];

    var gapFaces = [];
    for (var i, scale in scales)
    {
        const gapPlane = plane(apex + (backApex - apex) * scale, cross(gapRadial, gapAround), gapRadial * cos(toothLine) - gapAround * sin(toothLine));
        gapFaces = append(gapFaces, sketchFlatGap(context, id + ("gap" ~ i), gapPlane, form, scale));
    }
    opLoft(context, id + "loft", {
                "profileSubqueries" : gapFaces,
                "bodyType" : ToolBodyType.SOLID
            });
    var transforms = [];
    var names = [];
    for (var i = 1; i < gear.teeth; i += 1)
    {
        transforms = append(transforms, rotationAround(line(origin, axis), i * 360 * degree / gear.teeth));
        names = append(names, "" ~ i);
    }
    const gap = qCreatedBy(id + "loft", EntityType.BODY);
    opPattern(context, id + "gaps", {
                "entities" : gap,
                "transforms" : transforms,
                "instanceNames" : names
            });
    opBoolean(context, id + "cut", {
                "targets" : body,
                "tools" : qUnion([gap, qCreatedBy(id + "gaps", EntityType.BODY)]),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** How many flats each flank is made of: within about 0.001 in. of its curve. */
const FLANK_FLATS = 4;

/**
 * Sketches the gap between two of its teeth as `sketchToothGap` does, but of lines, and returns its face: a loft of its
 * curves can't be cut from its blank's cones offline.
 */
function sketchFlatGap(context is Context, id is Id, plane is Plane, form is map, scale is number) returns Query
{
    const root = gearRoot(form);
    // Up a flank from its root line, then straight out past its tips
    var flank = [];
    for (var i = 0; i <= FLANK_FLATS; i += 1)
    {
        const radius = root.lineTop + (form.tipRadius - root.lineTop) * i / FLANK_FLATS;
        flank = append(flank, [radius, toothHalfAngle(form, radius)]);
    }
    flank = append(flank, [form.tipRadius + form.module / 4, toothHalfAngle(form, form.tipRadius)]);
    // Its root's flat is half as wide as the gap is there
    const middle = 180 * degree / form.teeth;
    const half = concatenateArrays([reverse(flank), [[form.rootRadius, (middle + root.lineAngle) / 2]]]);
    const points = mapArray(concatenateArrays([half, reverse(mapArray(half, at => [at[0], 2 * middle - at[1]]))]),
        at => vector(cos(at[1]), sin(at[1])) * at[0] * scale);
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : plane });
    skPolyline(sketch, "gap", { "points" : append(points, points[0]) });
    skSolve(sketch);
    return qCreatedBy(id, EntityType.FACE);
}
