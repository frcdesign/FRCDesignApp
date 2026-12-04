FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/decalUtils.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "motorParts/motorPartTables.gen.fs", version : "");

/**
 * FRCDesign's library motors, generated for FRCDesignApp: each motor one part, with its accessories built into it (see
 * motorPartTables.ts). Its Part Studio's configuration asks the motor, then that motor's own options.
 *
 * Each is built from its operations in order, each revolve or extrude added to the part or cut from it, then colored
 * face by face: the faces each operation made take its color, later operations' over earlier ones'. Its mounting face
 * is at the origin, its shaft up the Z axis, with a mate connector there pointing up.
 */
annotation { "Feature Type Name" : "Motor",
        "Feature Type Description" : "A motor from FRCDesign's library, its mounting face at the origin." ~ CREDIT }
export const libraryMotor = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is Motor;

        if (definition.motor == Motor.KRAKEN_X60)
        {
            annotation { "Name" : "Back cap", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.krakenX60BackCap is MotorKrakenX60BackCap;
        }
        if (definition.motor == Motor.KRAKEN_X44)
        {
            annotation { "Name" : "Back cap", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.krakenX44BackCap is MotorKrakenX44BackCap;

            if (definition.krakenX44BackCap == MotorKrakenX44BackCap.REFIRE)
            {
                annotation { "Name" : "Board case", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.krakenX44BoardCase is boolean;
            }
        }
        if (definition.motor == Motor.FALCON_500)
        {
            annotation { "Name" : "Shaft", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.falconShaft is MotorFalconShaft;

            annotation { "Name" : "Cooling port open", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.falconCoolingPort is boolean;
        }
        if (definition.motor == Motor.FALCON_500_V3)
        {
            annotation { "Name" : "Shaft", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.falconV3Shaft is MotorFalconV3Shaft;

            annotation { "Name" : "Cooling port 1 open", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.falconV3CoolingPort1 is boolean;

            annotation { "Name" : "Cooling port 2 open", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.falconV3CoolingPort2 is boolean;
        }
        if (definition.motor == Motor.NEO)
        {
            annotation { "Name" : "Version", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.neoVersion is MotorNeoVersion;

            annotation { "Name" : "Cut shaft (VersaPlanetary)", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.neoCutShaft is boolean;
        }
        if (definition.motor == Motor.NEO_VORTEX)
        {
            annotation { "Name" : "Shaft", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.vortexShaft is MotorVortexShaft;

            annotation { "Name" : "Front mount", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.vortexFrontMount is MotorVortexFrontMount;
        }
        if (definition.motor == Motor.CIM)
        {
            annotation { "Name" : "Encoder", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.cimEncoder is MotorCimEncoder;

            annotation { "Name" : "Cut shaft (VersaPlanetary)", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.cimCutShaft is boolean;
        }
        if (definition.motor == Motor.MINI_CIM)
        {
            annotation { "Name" : "Encoder", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.miniCimEncoder is MotorMiniCimEncoder;

            annotation { "Name" : "Cut shaft (VersaPlanetary)", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.miniCimCutShaft is boolean;
        }
        if (definition.motor == Motor.RS_775)
        {
            annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.rs775Type is MotorRs775Type;

            annotation { "Name" : "Vent spacer", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.rs775VentSpacer is boolean;

            annotation { "Name" : "Back mount", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.rs775BackMount is MotorRs775BackMount;

            if (definition.rs775BackMount == MotorRs775BackMount.CONNECT)
            {
                annotation { "Name" : "Connector angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                definition.rs775ConnectAngle is MotorRs775ConnectAngle;
            }
        }
    }
    {
        const body = buildMotor(context, id, definition);
        setMotorProperties(context, body, MOTORS[definition.motor], definition);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
    });

/**
 * Builds the motor `choices.motor` names, with `choices` holding its options as the feature's parameters do, its faces
 * colored, its mounting face at the origin and its shaft up the Z axis. Swerve modules place these too.
 */
export function buildMotor(context is Context, id is Id, choices is map) returns Query
{
    const motor = MOTORS[choices.motor];
    // Each operation is built this far up the Z axis, to put the mounting face at the origin
    var shift = 0 * meter;
    for (var origin in motor.origins)
    {
        if (meetsChoices(choices, origin.when))
        {
            shift = -origin.z;
            break;
        }
    }
    // Consecutive operations that all add, or all cut, are combined with one boolean
    var tools = [];
    var cutting = false;
    var combined = 0;
    var built = [];
    for (var i = 0; i < size(motor.operations); i += 1)
    {
        const operation = motor.operations[i];
        if (!meetsChoices(choices, operation.when))
        {
            continue;
        }
        if (tools != [] && operation.cut != cutting)
        {
            combine(context, id + ("combine" ~ combined), id, tools, cutting);
            combined += 1;
            tools = [];
        }
        cutting = operation.cut;
        const operationId = id + ("operation" ~ i);
        tools = append(tools, buildOperation(context, operationId, operation, shift));
        built = append(built, [operationId, operation]);
    }
    combine(context, id + ("combine" ~ combined), id, tools, cutting);
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const body = solidsCreatedBy(id);

    // Later operations' faces take their colors over earlier ones'
    const faces = qOwnedByBody(body, EntityType.FACE);
    for (var each in built)
    {
        const made = qIntersection([faces, qCreatedBy(each[0], EntityType.FACE)]);
        if (!isQueryEmpty(context, made))
        {
            setProperty(context, { "entities" : made, "propertyType" : PropertyType.APPEARANCE, "value" : each[1].color });
        }
        if (each[1].hole != undefined)
        {
            markHoles(context, each[0], each[1], shift, made);
        }
    }
    for (var i, decal in motor.decals)
    {
        if (meetsChoices(choices, decal.when))
        {
            placeDecal(context, id + ("decal" ~ i), decal, shift, faces);
        }
    }
    return body;
}

function solidsCreatedBy(id is Id) returns Query
{
    return qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID)->qSketchFilter(SketchObject.NO);
}

/** Adds `tools` to the part or cuts them from it, the part being every other solid `featureId` has made. */
function combine(context is Context, id is Id, featureId is Id, tools is array, cut is boolean)
{
    const solids = solidsCreatedBy(featureId);
    if (cut)
    {
        opBoolean(context, id, {
                    "tools" : qUnion(tools),
                    "targets" : qSubtraction(solids, qUnion(tools)),
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    else if (size(evaluateQuery(context, solids)) > 1)
    {
        opBoolean(context, id, { "tools" : solids, "operationType" : BooleanOperationType.UNION });
    }
}

/** Whether `definition`'s choices meet `when` (each parameter it names one of its values), as motorPartTables.ts's `meets`. */
export function meetsChoices(definition is map, when) returns boolean
{
    if (when == undefined)
    {
        return true;
    }
    for (var parameter, values in when)
    {
        if (!isIn(definition[parameter], values))
        {
            return false;
        }
    }
    return true;
}

/**
 * Builds one operation's tool body, `shift` up the Z axis: a profile revolved about the Z axis, or shapes extruded, and
 * patterned.
 */
function buildOperation(context is Context, id is Id, operation is map, shift is ValueWithUnits) returns Query
{
    if (operation.operation == MotorOperation.REVOLVE)
    {
        // Sketch x is the radius, sketch y world Z
        const sketch = newSketchOnPlane(context, id + "sketch", {
                    "sketchPlane" : plane(vector(0 * meter, 0 * meter, shift), -Y_DIRECTION, X_DIRECTION)
                });
        sketchPath(sketch, "profile", operation.profile);
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        return qCreatedBy(id + "revolve", EntityType.BODY);
    }
    for (var instance, sketchPlane in instancePlanes(operation, shift))
    {
        const instanceId = id + ("instance" ~ instance);
        const sketch = newSketchOnPlane(context, instanceId + "sketch", { "sketchPlane" : sketchPlane });
        for (var i, shape in operation.shapes)
        {
            if (shape.path != undefined)
            {
                sketchPath(sketch, "shape" ~ i, shape.path);
            }
            else if (shape.sketchData != undefined)
            {
                skDataArray(sketch, "shape" ~ i, { "sketchDataArray" : shape.sketchData });
            }
            else
            {
                skCircle(sketch, "shape" ~ i, { "center" : shape.center, "radius" : shape.radius });
            }
        }
        skSolve(sketch);
        opExtrude(context, instanceId + "extrude", {
                    "entities" : qSketchRegion(instanceId + "sketch", true),
                    "direction" : sketchPlane.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : operation.to - operation.from
                });
    }
    return solidsCreatedBy(id);
}

/**
 * The planes an extrude's instances are sketched on, at its `from`, `shift` up the Z axis: its plane, turned about the
 * Z axis for each instance of its pattern.
 */
function instancePlanes(operation is map, shift is ValueWithUnits) returns array
{
    const base = operation.plane == undefined ? XY_PLANE : operation.plane;
    const count = operation.count == undefined ? 1 : operation.count;
    const start = operation.start == undefined ? 0 * degree : operation.start;
    var planes = [];
    for (var instance = 0; instance < count; instance += 1)
    {
        const turned = rotationAround(Z_AXIS, start + instance * 360 * degree / count) * base;
        const origin = turned.origin + vector(0 * meter, 0 * meter, shift) + turned.normal * operation.from;
        planes = append(planes, plane(origin, turned.normal, turned.x));
    }
    return planes;
}

/**
 * Where each hole a cut makes (its `hole`) opens, with its Z axis into the hole, and how deep a blind one is: an
 * extrude's at each of its circles, a revolve's on the Z axis.
 */
function holeStarts(operation is map, shift is ValueWithUnits) returns array
{
    const hole = operation.hole;
    var starts = [];
    if (operation.operation == MotorOperation.REVOLVE)
    {
        var far = hole.mouth;
        for (var point in operation.profile)
        {
            if (point is Vector && abs(point[1] - hole.mouth) > abs(far - hole.mouth))
            {
                far = point[1];
            }
        }
        const into = far > hole.mouth ? Z_DIRECTION : -Z_DIRECTION;
        starts = [{ "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, hole.mouth + shift), X_DIRECTION, into),
                    "depth" : abs(far - hole.mouth) }];
    }
    else
    {
        const far = abs(operation.from - hole.mouth) > abs(operation.to - hole.mouth) ? operation.from : operation.to;
        for (var sketchPlane in instancePlanes(operation, shift))
        {
            const into = far > hole.mouth ? sketchPlane.normal : -sketchPlane.normal;
            for (var shape in operation.shapes)
            {
                const center = planeToWorld(sketchPlane, shape.center) + sketchPlane.normal * (hole.mouth - operation.from);
                starts = append(starts, { "coordSystem" : coordSystem(center, sketchPlane.x, into), "depth" : abs(far - hole.mouth) });
            }
        }
    }
    if (hole.through)
    {
        starts = mapArray(starts, function(start)
            {
                return { "coordSystem" : start.coordSystem };
            });
    }
    return starts;
}

/**
 * Marks the holes an operation cut (its `hole`), with the hole attributes and cosmetic threads std's Hole feature gives
 * them. `faces` are the part's faces it made.
 */
function markHoles(context is Context, id is Id, operation is map, shift is ValueWithUnits, faces is Query)
{
    const walls = evaluateQuery(context, faces->qGeometry(GeometryType.CYLINDER));
    var holes = [];
    for (var start in holeStarts(operation, shift))
    {
        var found = [];
        for (var wall in walls)
        {
            const axis = evSurfaceDefinition(context, { "face" : wall }).coordSystem;
            const offset = start.coordSystem.origin - axis.origin;
            if (tolerantEquals(offset, dot(offset, axis.zAxis) * axis.zAxis))
            {
                found = append(found, wall);
            }
        }
        if (found != [])
        {
            holes = append(holes, mergeMaps(start, { "faces" : qUnion(found) }));
        }
    }
    setHoleAttributes(context, id, holes, operation.hole.spec);
}

/**
 * Places a decal (see motorPartTables.ts's `MotorDecal`) on the face among `faces` at its center, `shift` up the Z axis.
 */
function placeDecal(context is Context, id is Id, decal is map, shift is ValueWithUnits, faces is Query)
{
    const at = decal.at + vector(0 * meter, 0 * meter, shift);
    var uvTransform = createUvTransform(decal.width, false, decal.height, false, 0 * degree);
    // Its center at `at`, as std's Decal feature centers an image by default
    uvTransform.translation = vector(0.5, 0.5);
    if (decal.normal != undefined)
    {
        const face = qContainsPoint(faces->qGeometry(GeometryType.PLANE), at);
        associateDecalAttribute(context, face, createPlanarDecal(id, decal.image, coordSystem(at, decal.x, decal.normal), uvTransform));
        return;
    }
    const face = qContainsPoint(faces->qGeometry(GeometryType.CYLINDER), at);
    var cylinder = evSurfaceDefinition(context, { "face" : face });
    cylinder.coordSystem = coordSystem(vector(0 * meter, 0 * meter, at[2]), normalize(vector(at[0], at[1], 0 * meter)), Z_DIRECTION);
    associateDecalAttribute(context, face, createCylindricalDecal(id, decal.image, cylinder, uvTransform));
}

/** Draws a closed path: lines between points, or arcs through a `through` point between them. */
function sketchPath(sketch is Sketch, prefix is string, path is array)
{
    var points = [];
    var throughs = [];
    var through = undefined;
    for (var each in path)
    {
        if (each is map)
        {
            through = each.through;
            continue;
        }
        points = append(points, each);
        throughs = append(throughs, through);
        through = undefined;
    }
    // An arc between the last point and the first
    throughs = append(throughs, through);
    const count = size(points);
    for (var i = 0; i < count; i += 1)
    {
        const start = points[i];
        const end = points[(i + 1) % count];
        const mid = throughs[i + 1];
        if (mid == undefined)
        {
            skLineSegment(sketch, prefix ~ "line" ~ i, { "start" : start, "end" : end });
        }
        else
        {
            skArc(sketch, prefix ~ "arc" ~ i, { "start" : start, "mid" : mid, "end" : end });
        }
    }
}

/** A motor's published mass with the accessories `choices` add. */
export function motorMass(motor is map, choices is map) returns ValueWithUnits
{
    var mass = motor.mass;
    for (var each in motor.masses)
    {
        if (meetsChoices(choices, each.when))
        {
            mass += each.mass;
        }
    }
    return mass;
}

/** Names the part for the choices, and gives it a material whose density makes FRCDesignLib's mass. */
function setMotorProperties(context is Context, body is Query, motor is map, definition is map)
{
    var part = { "name" : motor.name, "vendor" : motor.vendor, "partNumber" : motor.partNumber };
    for (var variant in motor.variants)
    {
        if (meetsChoices(definition, variant.when))
        {
            part = mergeMaps(part, variant);
            break;
        }
    }
    const mass = motorMass(motor, definition);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : part.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : part.vendor });
    if (part.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : part.partNumber });
    }
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.MATERIAL,
                "value" : material("Motor", mass / evVolume(context, { "entities" : body }))
            });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : motor.operations[0].color });
}
