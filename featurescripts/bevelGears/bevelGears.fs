FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bevelGears/bevelGearTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library bevel gears, generated for FRCDesignApp: each vendor's straight bevel gears, in a Part Studio
 * whose configuration sets every parameter and offers only what's made (see bevelGearTables.ts), so this dialog is a
 * flat list of enums.
 *
 * Each gear is built as its vendor's STEP file has it, standing on its back on the origin, its axis up the Z axis
 * toward its apex. It has a mate connector at its apex, pointing up its axis, and one on each end, pointing out.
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
        const body = revolveOutline(context, id + "blank", gear.outline);
        const gapBody = revolveOutline(context, id + "gapBlank", gear.gapOutline);
        cutTeeth(context, id + "teeth", body, gapBody, gear);

        // 2. Its bore and holes, a layer at a time
        const top = max(mapArray(gear.outline, point => point[1])) * inch;
        for (var i, layer in gear.layers)
        {
            cutLayer(context, id + ("layer" ~ i), body, layer, top);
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
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, top), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBevelGearProperties(context, body, gear);
    });

// The plane through the axis its outlines are sketched on: x out from the axis, y up it
const SECTION_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * Revolves an outline, `[r, z]` points in inches, about the Z axis.
 */
function revolveOutline(context is Context, id is Id, outline is array) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : SECTION_PLANE });
    for (var i, point in outline)
    {
        const next = outline[(i + 1) % size(outline)];
        skLineSegment(sketch, "line" ~ i, { "start" : vector(point[0], point[1]) * inch, "end" : vector(next[0], next[1]) * inch });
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
 * How far past its tips and roots a gap's cut reaches, along its back cone: the outline through a gap's middle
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
 * Cuts its teeth's gaps, but for what's in `keep` (its outline through a gap's middle, revolved), as Robot gear cuts a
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
    opBoolean(context, id + "cut", {
                "targets" : body,
                "tools" : gaps,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Cuts a layer's loops (its bore and holes) through it, from its bottom to its top (the gear's `top` is its highest):
 * each sketch entity as bevelGearTables.ts writes them, in inches.
 */
function cutLayer(context is Context, id is Id, body is Query, layer is map, top is ValueWithUnits)
{
    // Past the gear's ends, so the cut leaves no sliver there; between layers, exactly to the next
    const past = 0.01 * inch;
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, layer.bottom), Z_DIRECTION, X_DIRECTION) });
    for (var i, loop in layer.loops)
    {
        sketchLoop(sketch, "loop" ~ i, loop);
    }
    skSolve(sketch);
    var extrude = {
        "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
        "direction" : Z_DIRECTION,
        "endBound" : BoundingType.BLIND,
        "endDepth" : layer.top - layer.bottom + (tolerantEquals(layer.top, top) ? past : 0 * inch)
    };
    if (tolerantEquals(layer.bottom, 0 * inch))
    {
        extrude.startBound = BoundingType.BLIND;
        extrude.startDepth = past;
    }
    opExtrude(context, id + "tool", extrude);
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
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
    const tool = revolveOutline(context, id + "tool", [[0, a[1]], [a[0], a[1]], [b[0], b[1]], [0, b[1]]]);
    opBoolean(context, id + "cut", {
                "tools" : tool,
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Adds a loop's entities to `sketch`: a line `[0, its ends]`, an arc `[1, its start, middle and end]`, a circle `[2,
 * its center, its radius]` or a spline `[3, its points]`, in inches.
 */
function sketchLoop(sketch is Sketch, name is string, entities is array)
{
    const at = function(x is number, y is number) returns Vector
        {
            return vector(x, y) * inch;
        };
    for (var i, entity in entities)
    {
        const entityName = name ~ "." ~ i;
        if (entity[0] == 0)
        {
            skLineSegment(sketch, entityName, { "start" : at(entity[1], entity[2]), "end" : at(entity[3], entity[4]) });
        }
        else if (entity[0] == 1)
        {
            skArc(sketch, entityName, { "start" : at(entity[1], entity[2]), "mid" : at(entity[3], entity[4]), "end" : at(entity[5], entity[6]) });
        }
        else if (entity[0] == 2)
        {
            skCircle(sketch, entityName, { "center" : at(entity[1], entity[2]), "radius" : entity[3] * inch });
        }
        else
        {
            var points = [];
            for (var j = 1; j < size(entity); j += 2)
            {
                points = append(points, at(entity[j], entity[j + 1]));
            }
            skFitSpline(sketch, entityName, { "points" : points });
        }
    }
}

// Aluminum gears' color, #DED3B5
const ALUMINUM_GEAR_COLOR = color(222 / 255, 211 / 255, 181 / 255);

function setBevelGearProperties(context is Context, body is Query, gear is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : gear.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : gear.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : gear.partNumber });
    const aluminum = gear.material == BevelGearMaterial.ALUMINUM;
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : aluminum ? ALUMINUM_7075 : STEEL });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : aluminum ? ALUMINUM_GEAR_COLOR : BLACK });
}
