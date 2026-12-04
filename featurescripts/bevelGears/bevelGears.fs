FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bevelGears/bevelGearTables.gen.fs", version : "");
import(path : "core/choices.fs", version : "");

/**
 * FRCDesign's library bevel gears, generated for FRCDesignApp: each vendor's straight bevel gears, in a Part Studio
 * whose configuration sets every parameter and offers only what's made (see bevelGearTables.ts), so this dialog is a
 * flat list of enums.
 *
 * Each gear is built from dimensions measured off its vendor's STEP file, standing on its back on the origin, its axis
 * up the Z axis toward its apex. It has a mate connector at its apex, pointing up its axis, and one on each end, pointing out.
 */
annotation { "Feature Type Name" : "Bevel gear",
        "Feature Type Description" : "A bevel gear from FRCDesign's library, standing on its back on the origin." ~ CREDIT }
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
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this bevel gear with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this bevel gear with these teeth, change the teeth.", ["teeth"]);
        }
        const gear = choices.made;

        // 1. Its blank, through a tooth's middle, and its teeth's gaps cut from it, but for what's there through a gap's
        // middle
        const body = turnedBody(context, id + "blank", gear, teethSection(gear, true));
        const gapBody = turnedBody(context, id + "gapBlank", gear, teethSection(gear, false));
        cutTeeth(context, id + "teeth", body, gapBody, gear);

        // 2. Its bore, counterbores and holes, each up through its top
        cutBore(context, id + "bore", body, gear);
        for (var i, counterbore in gear.counterbores)
        {
            cutUp(context, id + ("counterbore" ~ i), body, gear, counterbore.bottom, function(sketch is Sketch)
                {
                    skCircle(sketch, "circle", { "center" : vector(0, 0) * inch, "radius" : counterbore.diameter / 2 });
                });
        }
        // Its holes in one cut: OpenCascade faults on cutting one hole over another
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
        // Its bore's chamfers and countersinks, each a cone about its axis
        for (var i, chamfer in gear.chamfers)
        {
            cutChamfer(context, id + ("chamfer" ~ i), body, chamfer);
        }

        // 3. Its apex, and its ends, each pointing out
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
        setPartProperties(context, body, gear, aluminum ? ALUMINUM_7075 : STEEL, aluminum ? ALUMINUM_GEAR_COLOR : BLACK);
    });

// The plane through the axis its sections are sketched on: x out from the axis, y up it
const SECTION_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * Past its ends, so a cut through one leaves no sliver there.
 */
const PAST = 0.01 * inch;

/**
 * Revolves a section, `[r, z]` points, about the Z axis.
 */
function revolveSection(context is Context, id is Id, section is array) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : SECTION_PLANE });
    for (var i, point in section)
    {
        skLineSegment(sketch, "line" ~ i, { "start" : point, "end" : section[(i + 1) % size(section)] });
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 360 * degree
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/**
 * A cylinder about the Z axis, between heights `bottom` and `top`, as a section.
 */
function cylinderSection(radius is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits) returns array
{
    return [vector(0 * inch, bottom), vector(radius, bottom), vector(radius, top), vector(0 * inch, top)];
}

/**
 * Its teeth's body, revolved from `section` (`teethSection`), less its recesses, with its hubs added.
 */
function turnedBody(context is Context, id is Id, gear is map, section is array) returns Query
{
    const body = revolveSection(context, id + "teeth", section);
    for (var i, recess in gear.recesses)
    {
        const tool = revolveSection(context, id + ("recess" ~ i), cylinderSection(recess.radius, recess.bottom, gear.top + PAST));
        opBoolean(context, id + ("cutRecess" ~ i), {
                    "tools" : tool,
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
        if (recess.chamfer != undefined)
        {
            const ends = [[recess.radius, gear.top - recess.chamfer], [recess.radius + recess.chamfer, gear.top]];
            cutChamfer(context, id + ("recessChamfer" ~ i), body, mapArray(ends, function(end)
                    {
                        return mapArray(end, function(value)
                            {
                                return value / inch;
                            });
                    }));
        }
    }
    var hubs = [];
    for (var i, hub in gear.hubs)
    {
        hubs = append(hubs, revolveSection(context, id + ("hub" ~ i), cylinderSection(hub.radius, hub.bottom, hub.top)));
    }
    if (hubs != [])
    {
        // Its teeth's body first, which the union keeps
        opBoolean(context, id + "hubs", {
                    "tools" : qUnion(concatenateArrays([[body], hubs])),
                    "operationType" : BooleanOperationType.UNION
                });
    }
    return body;
}

/**
 * Its teeth's body through a tooth's middle (`tips`) or through a gap's, as a section: between its back and top, its
 * back and front cones (square to its pitch cone, `heel` and `toe` from its apex along it), and under the cone its tips
 * are on, the corners there chamfered, or its roots' cone through its apex.
 */
export function teethSection(gear is map, tips is boolean) returns array
{
    const pitchAngle = bevelCones(gear.module, gear.teeth, gear.mateTeeth, 90 * degree).pitchAngle;
    const apex = vector(0 * inch, gear.apex);
    // Out along its pitch cone from its apex, and square to it, out toward its back
    const along = vector(sin(pitchAngle), -cos(pitchAngle));
    const square = vector(cos(pitchAngle), sin(pitchAngle));
    const coneApex = tips ? vector(0 * inch, gear.tipApex) : apex;
    const coneAngle = tips ? gear.tipConeAngle : gear.rootAngle;
    const outward = vector(sin(coneAngle), -cos(coneAngle));

    const wide = 100 * inch;
    var section = [vector(0 * inch, gear.back), vector(wide, gear.back), vector(wide, gear.top), vector(0 * inch, gear.top)];
    const heel = apex + along * gear.heel;
    section = clipSection(section, heel, along);
    if (gear.toe != undefined)
    {
        section = clipSection(section, apex + along * gear.toe, -along);
    }
    section = clipSection(section, coneApex, vector(cos(coneAngle), sin(coneAngle)));
    if (tips && gear.heelChamfer != undefined)
    {
        const corner = meet(heel, square, coneApex, outward);
        section = clipChamfer(section, corner, corner - square * gear.heelChamfer[0], corner - outward * gear.heelChamfer[1]);
    }
    if (tips && gear.toeChamfer != undefined)
    {
        const corner = meet(apex + along * gear.toe, square, coneApex, outward);
        section = clipChamfer(section, corner, corner - square * gear.toeChamfer[0], corner + outward * gear.toeChamfer[1]);
    }
    return section;
}

/**
 * Where the lines through `a` along `u` and through `b` along `v` meet.
 */
function meet(a is Vector, u is Vector, b is Vector, v is Vector) returns Vector
{
    return a + u * (cross2d(b - a, v) / cross2d(u, v));
}

function cross2d(a is Vector, b is Vector)
{
    return a[0] * b[1] - a[1] * b[0];
}

/**
 * What of a convex section is on the side of the line through `point` that `normal` points away from.
 */
function clipSection(section is array, point is Vector, normal is Vector) returns array
{
    var clipped = [];
    for (var i, a in section)
    {
        const b = section[(i + 1) % size(section)];
        const da = dot(a - point, normal);
        const db = dot(b - point, normal);
        if (da <= 0 * inch)
        {
            clipped = appendPoint(clipped, a);
        }
        if ((da < 0 * inch && db > 0 * inch) || (da > 0 * inch && db < 0 * inch))
        {
            clipped = appendPoint(clipped, a + (b - a) * (da / (da - db)));
        }
    }
    if (size(clipped) > 1 && samePoint(clipped[0], clipped[size(clipped) - 1]))
    {
        clipped = resize(clipped, size(clipped) - 1);
    }
    return clipped;
}

function appendPoint(points is array, point is Vector) returns array
{
    return points != [] && samePoint(points[size(points) - 1], point) ? points : append(points, point);
}

// Two corners of a section closer than booleans tell apart are one. A plane through a chamfer's end, as its top often
// is, leaves an edge microns long otherwise, which the gaps' cut splits its teeth from
function samePoint(a is Vector, b is Vector) returns boolean
{
    return norm(a - b) < TOLERANCE.booleanDefaultTolerance * meter;
}

/**
 * A convex section, its `corner` cut off by the line from `a` to `b`.
 */
function clipChamfer(section is array, corner is Vector, a is Vector, b is Vector) returns array
{
    const normal = normalize(vector(a[1] - b[1], b[0] - a[0]));
    return clipSection(section, a, dot(corner - a, normal) > 0 * inch ? normal : -normal);
}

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
    const regions = bore.rounded != undefined && bore.rounded ? qSketchRegion(id + "sketch")->qContainsPoint(vector(0 * inch, 0 * inch, -PAST)) : qCreatedBy(id + "sketch", EntityType.FACE);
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

/**
 * A key `width` wide from the sketch's origin out along `direction` to `reach`: square ended, or `round`.
 */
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

/**
 * Cuts what `sketchTool` sketches, on a plane across its axis at `bottom`, from there up through its top.
 */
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

/**
 * How far past its tips and roots a gap's cut reaches, along its back cone: its section through a gap's middle
 * restores what's beyond them.
 */
const GAP_MARGIN = 0.002 * inch;

/**
 * Its teeth's form, as `sketchToothGap` sketches a gap (see `sphericalBevelForm`): its spherical involute flanks, as
 * thick as its vendor's on its pitch cone, from a little below its roots to a little above its tips.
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
        addendum + GAP_MARGIN, dedendum + GAP_MARGIN, mateAddendum, 0 * meter);
}

/**
 * Cuts its teeth's gaps, but for what's in `keep` (its body through a gap's middle), as Robot gear cuts a
 * bevel gear's: a gap sketched on the plane square to its pitch cone
 * through the middle of the gap after its first tooth (at `toothAngle`), lofted to the same gap scaled toward its apex,
 * so its flanks run straight to it. It runs past where its vendor's gaps end (`gapReach`, along its pitch cone over
 * the cone distance), and is patterned once per tooth.
 */
function cutTeeth(context is Context, id is Id, body is Query, keep is Query, gear is map)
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
    const scales = [gear.gapReach[1] + 0.05, gear.gapReach[0] - 0.05];

    var gapFaces = [];
    for (var i, scale in scales)
    {
        const gapPlane = plane(apex + (backApex - apex) * scale, cross(gapRadial, gapAround), gapRadial * cos(toothLine) - gapAround * sin(toothLine));
        gapFaces = append(gapFaces, sketchToothGap(context, id + ("gap" ~ i), gapPlane, form, scale));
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
    // Less what's there through a gap's middle, which they reach past to cut through its ends
    const gaps = qUnion([gap, qCreatedBy(id + "gaps", EntityType.BODY)]);
    opBoolean(context, id + "trim", {
                "targets" : gaps,
                "tools" : keep,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    // A hub through a gap splits it, and the pieces split off are the trim's
    opBoolean(context, id + "cut", {
                "targets" : body,
                "tools" : qUnion([gaps, qCreatedBy(id + "trim", EntityType.BODY)]),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Cuts away what's inside a cone about the Z axis, between the `[r, z]` ends (in inches) of a line along it.
 */
function cutChamfer(context is Context, id is Id, body is Query, ends is array)
{
    // Past each end, so the cut leaves no sliver at the face it meets
    const past = normalize(vector(ends[1]) - vector(ends[0])) * 0.01;
    const a = vector(ends[0]) - past;
    const b = vector(ends[1]) + past;
    const section = mapArray([[0, a[1]], [a[0], a[1]], [b[0], b[1]], [0, b[1]]], function(point)
        {
            return vector(point) * inch;
        });
    const tool = revolveSection(context, id + "tool", section);
    opBoolean(context, id + "cut", {
                "tools" : tool,
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}
