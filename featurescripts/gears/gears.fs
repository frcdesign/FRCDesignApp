FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/bore.fs", version : "");
// SPLINE_XS_BORE_CLEARANCES, its close fit
import(path : "core/boreProfiles.gen.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/text.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "gears/gearTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library gears, generated for FRCDesignApp: WCP's, AndyMark's and REV's spur gears, in a Part Studio whose
 * configuration sets every parameter and offers only what's made (see gearTables.ts), so this dialog is a flat list of
 * enums.
 *
 * Each gear is built as its vendor's STEP file has it, centered on the origin along the Z axis, its teeth's faces about
 * the origin. WCP's 20 DP SplineXS, hex and HXL gears are built from what's measured of them: their teeth, hub, bore,
 * pocket, MotionX holes and engraving, each where WCP's model puts it. Every other gear is its teeth round its vendor's
 * model, cut into layers (`buildSectionedBody`). It has a mate connector at the origin pointing up, and one on each end,
 * pointing out.
 */
annotation { "Feature Type Name" : "Gear",
        "Feature Type Description" : "A gear from FRCDesign's library, centered on the origin." ~ CREDIT }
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
        const gear = choices.made;
        const ends = gearEnds(gear);

        var body;
        if (gear.layers != undefined)
        {
            // 1. Its teeth round its vendor's model
            body = buildSectionedBody(context, id, gear);
            for (var i, engraving in gear.text)
            {
                engrave(context, id + ("text" ~ i), body, engraving);
            }
        }
        else
        {
            // 1. Its teeth, and its hub
            body = buildGearBody(context, id, gear);

            // 2. Its pocket, MotionX holes, hub notch and engraving
            if (gear.pocket != undefined)
            {
                cutPocket(context, id + "pocket", body, gear);
            }
            if (gear.motionX != undefined)
            {
                cutMotionX(context, id + "motionX", body, gear);
            }
            if (gear.notch != undefined)
            {
                cutNotch(context, id + "notch", body, gear);
            }
            for (var i, engraving in gear.text)
            {
                engrave(context, id + ("text" ~ i), body, engraving);
            }

            // 3. Its bore
            cutBores(context, id + "bore", gearBore(choices.definition.bore, gear), [rotatedPlane(gear.bore.angle)], [undefined], [body],
                function(rebuildId is Id)
                {
                    buildGearBody(context, rebuildId, gear);
                });
        }

        // 4. Seat it, and mark its ends, each pointing out
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, ends.top), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, ends.bottom), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setGearProperties(context, body, gear, choices.definition.vendor);
    });

// A fillet's radius, as a fraction of the full round's: vendors' are as full as fits below the involute
const ROOT_FILLET = 1;

/**
 * Where a gear ends along Z: its hub's or its teeth's ends about the origin, or a sectioned gear's own.
 *
 * @returns {{ "top" : ValueWithUnits, "bottom" : ValueWithUnits }}
 */
export function gearEnds(gear is map) returns map
{
    if (gear.top != undefined)
    {
        return { "top" : gear.top, "bottom" : gear.bottom };
    }
    const top = max(gear.faceWidth, gear.hubLength ?? 0 * meter) / 2;
    return { "top" : top, "bottom" : -top };
}

/**
 * A gear's tooth form: Robot gear's involute at its pitch and pressure angle, with its flanks, tips and roots where its
 * vendor's model has them.
 */
export function libraryGearForm(gear is map) returns map
{
    var form = getGearForm(inch / gear.diametralPitch, gear.teeth, gear.pressureAngle, ROOT_FILLET, gear.flankOffset);
    form.tipRadius = gear.tipRadius;
    form.rootRadius = gear.rootRadius;
    // Vendors' involutes reach down to the base circle (or the root, above it), with the largest fillet below that fits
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

function buildGearBody(context is Context, id is Id, gear is map) returns Query
{
    sketchGearProfile(context, id + "profile", rotatedPlane(gear.toothAngle), libraryGearForm(gear), undefined);
    opExtrude(context, id + "teeth", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : gear.faceWidth / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : gear.faceWidth / 2
            });
    const body = qCreatedBy(id + "teeth", EntityType.BODY);
    if (gear.hubLength != undefined)
    {
        const sketch = newSketchOnPlane(context, id + "hubSketch", { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "hub", { "center" : vector(0, 0) * meter, "radius" : gear.hubDiameter / 2 });
        skSolve(sketch);
        opExtrude(context, id + "hub", {
                    "entities" : qCreatedBy(id + "hubSketch", EntityType.FACE),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : gear.hubLength / 2,
                    "startBound" : BoundingType.BLIND,
                    "startDepth" : gear.hubLength / 2
                });
        opBoolean(context, id + "joinHub", {
                    "tools" : qUnion([body, qCreatedBy(id + "hub", EntityType.BODY)]),
                    "operationType" : BooleanOperationType.UNION
                });
    }
    cleanup(context, id + "deleteProfile", qUnion([qCreatedBy(id + "profile", EntityType.BODY), qCreatedBy(id + "hubSketch", EntityType.BODY)]));
    return body;
}

/**
 * A gear from its vendor's model: its teeth, Robot gear's involute out from `coreRadius`, and inside that across its
 * teeth, and all of it beyond them, the vendor's model in layers. Each layer is a sketch of its section between two
 * heights (`LAYERS`), its faces found by a point in each, extruded between them.
 */
export function buildSectionedBody(context is Context, id is Id, gear is map) returns Query
{
    sketchGearProfile(context, id + "profile", rotatedPlane(gear.toothAngle), libraryGearForm(gear), undefined);
    opExtrude(context, id + "teeth", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : gear.faceWidth / 2,
                "startBound" : BoundingType.BLIND,
                "startDepth" : gear.faceWidth / 2
            });
    const body = qCreatedBy(id + "teeth", EntityType.BODY);
    const core = newSketchOnPlane(context, id + "core", { "sketchPlane" : XY_PLANE });
    // Inside the layers' edge, so they overlap and join
    skCircle(core, "core", { "center" : vector(0, 0) * meter, "radius" : gear.coreRadius - 0.025 * millimeter });
    skSolve(core);
    opExtrude(context, id + "coreCut", {
                "entities" : qSketchRegion(id + "core"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.THROUGH_ALL,
                "startBound" : BoundingType.THROUGH_ALL
            });
    opBoolean(context, id + "ring", {
                "tools" : qCreatedBy(id + "coreCut", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    // Chamfers on its teeth are cut from them alone, where it's simplest: the rest once it's joined
    const trimsTeeth = function(cone is map) returns boolean
        {
            return !cone.hole && max(cone.bottomRadius, cone.topRadius) > gear.coreRadius;
        };
    for (var i, cone in gear.cones)
    {
        if (trimsTeeth(cone))
        {
            cutCone(context, id + ("cone" ~ i), body, cone);
        }
    }

    var layers = [];
    for (var i, layer in gear.layers)
    {
        const layerId = id + ("layer" ~ i);
        const section = LAYERS[layer.profile];
        const sketch = newSketchOnPlane(context, layerId + "sketch", { "sketchPlane" : plane(vector(0 * meter, 0 * meter, layer.bottom), Z_DIRECTION, X_DIRECTION) });
        sketchSection(sketch, section.profile);
        skSolve(sketch);
        const regions = qSketchRegion(layerId + "sketch");
        opExtrude(context, layerId + "extrude", {
                    "entities" : qUnion(mapArray(section.points, function(point)
                            {
                                return qContainsPoint(regions, vector(point[0], point[1], layer.bottom));
                            })),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : layer.top - layer.bottom
                });
        layers = append(layers, qCreatedBy(layerId + "extrude", EntityType.BODY));
    }
    opBoolean(context, id + "union", {
                "tools" : qUnion(append(layers, body)),
                "operationType" : BooleanOperationType.UNION
            });
    // The one solid left, whichever of its pieces it's kept as
    const solid = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    for (var i, cone in gear.cones)
    {
        if (!trimsTeeth(cone))
        {
            cutCone(context, id + ("cone" ~ i), solid, cone);
        }
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    return solid;
}

/**
 * The ring a cone cuts away (in the plane of the axis: x out from it, y along it): between the radius of its fuller end
 * and the cone. A countersink widens from its narrow end. A chamfer narrows from its wide end, and its ring reaches
 * `CHAMFER_CLEARANCE` past it, so it leaves no sliver of what it trims.
 */
export function coneSection(cone is map) returns array
{
    const narrow = min(cone.bottomRadius, cone.topRadius);
    const wide = max(cone.bottomRadius, cone.topRadius);
    const wideAt = cone.bottomRadius > cone.topRadius ? cone.bottom : cone.top;
    const narrowAt = cone.bottomRadius > cone.topRadius ? cone.top : cone.bottom;
    // Its fuller end is the narrow one for a hole, the wide one round a hub
    return cone.hole ? [vector(narrow, narrowAt), vector(wide, wideAt), vector(narrow, wideAt)]
        : [vector(wide, wideAt), vector(narrow, narrowAt), vector(wide + CHAMFER_CLEARANCE, narrowAt), vector(wide + CHAMFER_CLEARANCE, wideAt)];
}

const CHAMFER_CLEARANCE = 0.5 * millimeter;

function cutCone(context is Context, id is Id, body is Query, cone is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION) });
    const section = coneSection(cone);
    skPolyline(sketch, "ring", { "points" : append(section, section[0]) });
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 360 * degree
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "revolve", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Adds a layer's section to `sketch`: its entities as gearTables.ts writes them, in millimeters.
 */
function sketchSection(sketch is Sketch, entities is array)
{
    const at = function(x is number, y is number) returns Vector
        {
            return vector(x, y) * millimeter;
        };
    for (var i, entity in entities)
    {
        const name = "section" ~ i;
        if (entity[0] == 0)
        {
            skLineSegment(sketch, name, { "start" : at(entity[1], entity[2]), "end" : at(entity[3], entity[4]) });
        }
        else if (entity[0] == 1)
        {
            skArc(sketch, name, { "start" : at(entity[1], entity[2]), "mid" : at(entity[3], entity[4]), "end" : at(entity[5], entity[6]) });
        }
        else if (entity[0] == 2)
        {
            skCircle(sketch, name, { "center" : at(entity[1], entity[2]), "radius" : entity[3] * millimeter });
        }
        else
        {
            var points = [];
            for (var j = 1; j < size(entity); j += 2)
            {
                points = append(points, at(entity[j], entity[j + 1]));
            }
            skFitSpline(sketch, name, { "points" : points });
        }
    }
}

/**
 * The pocket's cross section, in the plane of the axis (x out from it, y along it): between its walls, down from a face
 * to the web, its inner and outer corners filleted. A one sided pocket opens up or down, its web on the other face; a two
 * sided one is open both ways, about a web in the middle.
 *
 * @returns {array} : Each side's outline, as points and the fillets' middles: `{ "points", "fillets" }`.
 */
export function pocketSections(gear is map) returns array
{
    const pocket = gear.pocket;
    const inner = pocket.innerDiameter / 2;
    const outer = pocket.outerDiameter / 2;
    const face = gear.faceWidth / 2;
    const floors = pocket.sides == 2 ? [pocket.web / 2, -pocket.web / 2] : [pocket.opensUp ? pocket.web - face : face - pocket.web];
    var sections = [];
    for (var floor in floors)
    {
        const up = pocket.sides == 1 ? (pocket.opensUp ? 1 : -1) : (floor > 0 * meter ? 1 : -1);
        // Past the face, so the cut leaves no sliver
        const open = up * (face + 0.01 * inch);
        const r = pocket.fillet;
        const corner = function(x is ValueWithUnits, sign is number) returns map
            {
                // The fillet's center is r in from the wall and r off the floor
                const center = vector(x + sign * r, floor + up * r);
                return {
                        "start" : vector(x, floor + up * r),
                        "mid" : center + vector(-sign * cos(45 * degree), -up * sin(45 * degree)) * r,
                        "end" : vector(x + sign * r, floor)
                    };
            };
        sections = append(sections, {
                    "open" : open,
                    "inner" : corner(inner, 1),
                    "outer" : corner(outer, -1),
                    "innerRadius" : inner,
                    "outerRadius" : outer
                });
    }
    return sections;
}

function cutPocket(context is Context, id is Id, body is Query, gear is map)
{
    // Sketched in the XZ plane: x out from the axis, y along it
    const sectionPlane = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);
    var tools = [];
    for (var i, section in pocketSections(gear))
    {
        const sketchId = id + ("section" ~ i);
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : sectionPlane });
        skLineSegment(sketch, "innerWall", { "start" : vector(section.innerRadius, section.open), "end" : section.inner.start });
        skArc(sketch, "innerFillet", section.inner);
        skLineSegment(sketch, "floor", { "start" : section.inner.end, "end" : section.outer.end });
        skArc(sketch, "outerFillet", { "start" : section.outer.end, "mid" : section.outer.mid, "end" : section.outer.start });
        skLineSegment(sketch, "outerWall", { "start" : section.outer.start, "end" : vector(section.outerRadius, section.open) });
        skLineSegment(sketch, "open", { "start" : vector(section.outerRadius, section.open), "end" : vector(section.innerRadius, section.open) });
        skSolve(sketch);
        opRevolve(context, id + ("revolve" ~ i), {
                    "entities" : qCreatedBy(sketchId, EntityType.FACE),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 360 * degree
                });
        tools = append(tools, qCreatedBy(id + ("revolve" ~ i), EntityType.BODY));
    }
    opBoolean(context, id + "cut", {
                "tools" : qUnion(tools),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

function cutMotionX(context is Context, id is Id, body is Query, gear is map)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skDataArray(sketch, "holes", { "sketchDataArray" : MOTION_X_HOLES[gear.motionX] });
    skSolve(sketch);
    throughCut(context, id, body, qCreatedBy(id + "sketch", EntityType.FACE), gear);
}

/**
 * The notch: a slot `NOTCH_WIDTH` wide from the axis out, a little way into an end: down the hub to the teeth's face,
 * or into the face itself.
 */
const NOTCH_WIDTH = 0.0625 * inch;

function cutNotch(context is Context, id is Id, body is Query, gear is map)
{
    const notch = gear.notch;
    const up = notch.top ? 1 : -1;
    const along = vector(cos(notch.angle), sin(notch.angle), 0);
    const end = plane(vector(0 * meter, 0 * meter, up * max(gear.faceWidth, gear.hubLength ?? 0 * meter) / 2), up * Z_DIRECTION, along);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : end });
    skRectangle(sketch, "slot", {
                "firstCorner" : vector(0 * meter, -NOTCH_WIDTH / 2),
                "secondCorner" : vector(notch.outerRadius, NOTCH_WIDTH / 2)
            });
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : -end.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : notch.depth,
                "startBound" : BoundingType.BLIND,
                "startDepth" : 0.01 * inch
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * The way an engraving's face points, out of the gear: it's read from there.
 */
export function engravingNormal(engraving is map) returns Vector
{
    return engraving.top ? Z_DIRECTION : -Z_DIRECTION;
}

/**
 * Engraves a run of text as WCP does: round the circle, its letters' tops facing out, sketched on the engraving's floor
 * (a little into its face, where WCP's model has it) and cut from there out of the face.
 */
function engrave(context is Context, id is Id, body is Query, engraving is map)
{
    const normal = engravingNormal(engraving);
    const regions = arcTextFacing(context, id + "text", engraving.text, engraving.radius, engraving.height, engraving.z, engraving.angle, normal);
    opExtrude(context, id + "tool", {
                "entities" : regions,
                "direction" : normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 0.01 * inch
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    cleanup(context, id + "deleteText", qCreatedBy(id + "text", EntityType.BODY));
}

function throughCut(context is Context, id is Id, body is Query, faces is Query, gear is map)
{
    const depth = max(gear.faceWidth, gear.hubLength ?? 0 * meter);
    opExtrude(context, id + "tool", {
                "entities" : faces,
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth,
                "startBound" : BoundingType.BLIND,
                "startDepth" : depth
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * A gear's bore, as `cutBores` cuts it: a hex as WCP sizes it (its corners rounded, for a rounded hex), WCP's HXL bore,
 * or a SplineXS spline at a close fit.
 */
export function gearBore(bore is GearBore, gear is map) returns Bore
{
    if (bore == GearBore.SPLINE_XS)
    {
        return {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.SPLINE_XS),
                    "splineType" : SplineType.SPLINE_XS,
                    "clearance" : SPLINE_XS_BORE_CLEARANCES[Fit.CLOSE],
                    "fit" : Fit.CLOSE,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore;
    }
    if (bore == GearBore.HXL)
    {
        return hxlBore(undefined, ["bore"]);
    }
    return {
                "shape" : BoreShape.HEX,
                "across" : gear.bore.across,
                "clearance" : 0 * meter,
                "roundedDiameter" : gear.bore.roundedDiameter,
                "parameters" : ["bore"],
                "chamferParameters" : []
            } as Bore;
}

// Aluminum gears' color, #DED3B5: WCP's
const ALUMINUM_GEAR_COLOR = color(222 / 255, 211 / 255, 181 / 255);
const BRASS = material("Brass", 0.307 * pound / inch ^ 3);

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
        return { "material" : vendor == GearVendor.WCP ? ALUMINUM_7075 : ALUMINUM, "appearance" : ALUMINUM_GEAR_COLOR };
    }
    if (gear.material == GearMaterial.BRASS)
    {
        return { "material" : BRASS, "appearance" : BRASS_YELLOW };
    }
    return { "material" : STEEL, "appearance" : vendor == GearVendor.AM ? ZINC_COATED_STEEL : BLACK };
}

function setGearProperties(context is Context, body is Query, gear is map, vendor is GearVendor)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : gear.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : gear.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : gear.partNumber });
    const made = gearMaterial(gear, vendor);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : made.material });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : made.appearance });
}
