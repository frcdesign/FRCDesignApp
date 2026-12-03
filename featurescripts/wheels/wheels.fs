FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/sketchData.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "wheels/wheelTables.gen.fs", version : "");
import(path : "core/choices.fs", version : "");

/**
 * FRCDesign's library wheels, generated for FRCDesignApp: each vendor's wheels, in a Part Studio whose configuration
 * sets every parameter and offers only what's made (see wheelTables.ts), so this dialog is a flat list of enums.
 *
 * Each wheel is its vendor's model, centered on the origin along the Z axis, as one part: its outline revolved about
 * the axis, less what's cut along it in layers, with its rollers built about their own axes. It has a mate connector
 * at the origin pointing up, and one on each face, pointing out.
 */
annotation { "Feature Type Name" : "Wheel",
        "Feature Type Description" : "A wheel from FRCDesign's library, centered on the origin." ~ CREDIT }
export const libraryWheel = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is WheelVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wheelType is WheelType;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is WheelBore;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is WheelSize;

        annotation { "Name" : "Durometer", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.durometer is WheelDurometer;
    }
    {
        const choices = resolveChoices(WHEELS, definition, ["vendor", "wheelType", "bore", "size", "durometer"]);
        if (choices.unmade == "wheelType")
        {
            throw regenError("Selected vendor does not make this type of wheel, change the type.", ["wheelType"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this wheel with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this wheel in this size, change the size.", ["size"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this wheel in this durometer, change the durometer.", ["durometer"]);
        }
        const wheel = choices.made;
        const model = WHEEL_MODELS[wheel.model];

        const body = buildWheel(context, id + "wheel", model);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, model.halfWidth), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -model.halfWidth), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        setWheelProperties(context, body, wheel);
    });

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * A wheel's model: its outline revolved about Z, less each layer of cuts, extruded between its heights, and united with
 * its rollers.
 */
export function buildWheel(context is Context, id is Id, model is map) returns Query
{
    sketchFaces(context, id + "outline", PROFILE_PLANE, model.outline);
    opRevolve(context, id + "revolve", {
                "entities" : sketchRegions(id + "outline", PROFILE_PLANE, model.outline),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    const revolved = qCreatedBy(id + "revolve", EntityType.BODY);
    if (size(model.outline.points) > 1)
    {
        opBoolean(context, id + "join", { "tools" : revolved, "operationType" : BooleanOperationType.UNION });
    }
    const body = qBodyType(revolved, BodyType.SOLID);

    // What the model has beyond its outline, then what it lacks within it
    var added = [];
    for (var i, layer in model.cuts)
    {
        if (layer.added != undefined)
        {
            added = append(added, extrudeLayer(context, id + ("added" ~ i), layer, layer.added));
        }
    }
    if (added != [])
    {
        // The body goes first, so the union keeps it as the result
        opBoolean(context, id + "add", { "tools" : qUnion(concatenateArrays([[body], added])), "operationType" : BooleanOperationType.UNION });
    }
    var cut = [];
    for (var i, layer in model.cuts)
    {
        if (layer.faces.points != [] || layer.faces.sector != undefined)
        {
            cut = append(cut, extrudeLayer(context, id + ("cut" ~ i), layer, layer.faces));
        }
    }
    if (cut != [])
    {
        opBoolean(context, id + "cut", { "tools" : qUnion(cut), "targets" : body, "operationType" : BooleanOperationType.SUBTRACTION });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    if (model.rollers == undefined)
    {
        return body;
    }
    var parts = [body];
    for (var i, roller in model.rollers)
    {
        parts = append(parts, placeRollers(context, id + ("roller" ~ i), roller));
    }
    opBoolean(context, id + "rollers", { "tools" : qUnion(parts), "operationType" : BooleanOperationType.UNION });
    return qBodyType(qUnion(parts), BodyType.SOLID);
}

/**
 * Builds a kind of roller about its own axis, as `buildWheel` builds a wheel, then copies it to each placement's frame
 * and turns the copies round Z: the copies.
 */
function placeRollers(context is Context, id is Id, roller is map) returns Query
{
    const body = buildWheel(context, id + "body", roller);
    var transforms = [];
    var names = [];
    for (var i, placement in roller.placements)
    {
        const zAxis = vector(placement.zAxis);
        // Its axes are rounded: X is made square to Z again
        const xAxis = vector(placement.xAxis) - zAxis * dot(vector(placement.xAxis), zAxis);
        const frame = toWorld(coordSystem(vector(placement.origin) * millimeter, xAxis, zAxis));
        for (var k = 0; k < placement.count; k += 1)
        {
            transforms = append(transforms, rotationAround(line(WORLD_ORIGIN, Z_DIRECTION), k * 360 * degree / placement.count) * frame);
            names = append(names, i ~ "_" ~ k);
        }
    }
    opPattern(context, id + "pattern", { "entities" : body, "transforms" : transforms, "instanceNames" : names });
    opDeleteBodies(context, id + "deleteBody", { "entities" : body });
    return qCreatedBy(id + "pattern", EntityType.BODY);
}

/**
 * Extrudes `faces`, sketched on a layer's bottom, up to its top: the bodies it makes.
 */
function extrudeLayer(context is Context, id is Id, layer is map, faces is map) returns Query
{
    const sketchPlane = plane(vector(0, 0, layer.bottom) * millimeter, Z_DIRECTION, X_DIRECTION);
    sketchFaces(context, id + "sketch", sketchPlane, faces);
    opExtrude(context, id + "extrude", {
                "entities" : sketchRegions(id + "sketch", sketchPlane, faces),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : (layer.top - layer.bottom) * millimeter
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * Sketches `faces`, a section as `wheelTables.ts` writes it, on `sketchPlane`: its faces, then its sector's, turned
 * round the origin `count` times.
 */
function sketchFaces(context is Context, id is Id, sketchPlane is Plane, faces is map)
{
    const sketch = newSketchOnPlane(context, id, { "sketchPlane" : sketchPlane });
    skSection(sketch, "section", faces.profile);
    if (faces.sector != undefined)
    {
        for (var k = 0; k < faces.count; k += 1)
        {
            skTurnedSection(sketch, "sector" ~ k ~ "_", faces.sector.profile, k * 360 * degree / faces.count);
        }
    }
    skSolve(sketch);
}

/**
 * The regions of a sketch of `faces` that are its faces: those holding one of its points, or one of its sector's, turned
 * as it is.
 */
function sketchRegions(sketchId is Id, sketchPlane is Plane, faces is map) returns Query
{
    var points = mapArray(faces.points, function(point)
        {
            return vector(point[0], point[1]);
        });
    if (faces.sector != undefined)
    {
        for (var k = 0; k < faces.count; k += 1)
        {
            const angle = k * 360 * degree / faces.count;
            for (var point in faces.sector.points)
            {
                points = append(points, vector(point[0] * cos(angle) - point[1] * sin(angle), point[0] * sin(angle) + point[1] * cos(angle)));
            }
        }
    }
    const regions = qSketchRegion(sketchId);
    return qUnion(mapArray(points, function(point)
            {
                return qContainsPoint(regions, planeToWorld(sketchPlane, point * millimeter));
            }));
}

function setWheelProperties(context is Context, body is Query, wheel is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : wheel.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : wheel.vendor });
    if (wheel.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : wheel.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : wheel.material });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : wheel.appearance });
}
