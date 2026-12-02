FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "motors/motorPartTables.gen.fs", version : "");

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
        const motor = MOTORS[definition.motor];
        // Each operation is built this far up the Z axis, to put the mounting face at the origin
        var shift = 0 * meter;
        for (var origin in motor.origins)
        {
            if (meetsChoices(definition, origin.when))
            {
                shift = -origin.z;
                break;
            }
        }
        var body = qNothing();
        var built = [];
        for (var i = 0; i < size(motor.operations); i += 1)
        {
            const operation = motor.operations[i];
            if (!meetsChoices(definition, operation.when))
            {
                continue;
            }
            const operationId = id + ("operation" ~ i);
            const tool = buildOperation(context, operationId, operation, shift);
            if (built == [])
            {
                body = tool;
            }
            else
            {
                if (operation.cut)
                {
                    opBoolean(context, operationId + "boolean", {
                                "tools" : tool,
                                "targets" : body,
                                "operationType" : BooleanOperationType.SUBTRACTION
                            });
                }
                else
                {
                    opBoolean(context, operationId + "boolean", {
                                "tools" : qUnion([body, tool]),
                                "operationType" : BooleanOperationType.UNION
                            });
                }
            }
            body = qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID)->qSketchFilter(SketchObject.NO);
            built = append(built, [operationId, operation.color]);
        }
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

        setMotorProperties(context, body, motor, definition);
        // Later operations' faces take their colors over earlier ones'
        const faces = qOwnedByBody(body, EntityType.FACE);
        for (var each in built)
        {
            const made = qIntersection([faces, qCreatedBy(each[0], EntityType.FACE)]);
            if (!isQueryEmpty(context, made))
            {
                setProperty(context, { "entities" : made, "propertyType" : PropertyType.APPEARANCE, "value" : each[1] });
            }
        }

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
    });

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
    const up = vector(0 * meter, 0 * meter, shift);
    if (operation.operation == MotorOperation.REVOLVE)
    {
        // Sketch x is the radius, sketch y world Z
        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(up, -Y_DIRECTION, X_DIRECTION) });
        sketchPath(sketch, "profile", operation.profile);
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        return qCreatedBy(id + "revolve", EntityType.BODY);
    }
    const base = operation.plane == undefined ? XY_PLANE : operation.plane;
    const count = operation.count == undefined ? 1 : operation.count;
    const start = operation.start == undefined ? 0 * degree : operation.start;
    // A pattern's instances are each sketched on the plane turned about the Z axis
    for (var instance = 0; instance < count; instance += 1)
    {
        const turned = rotationAround(Z_AXIS, start + instance * 360 * degree / count) * base;
        const instanceId = id + ("instance" ~ instance);
        const sketch = newSketchOnPlane(context, instanceId + "sketch", {
                    "sketchPlane" : plane(turned.origin + up + turned.normal * operation.from, turned.normal, turned.x)
                });
        for (var i = 0; i < size(operation.shapes); i += 1)
        {
            const shape = operation.shapes[i];
            if (shape.path != undefined)
            {
                sketchPath(sketch, "shape" ~ i, shape.path);
            }
            else
            {
                skCircle(sketch, "shape" ~ i, { "center" : shape.center, "radius" : shape.radius });
            }
        }
        skSolve(sketch);
        opExtrude(context, instanceId + "extrude", {
                    "entities" : qSketchRegion(instanceId + "sketch", true),
                    "direction" : turned.normal,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : operation.to - operation.from
                });
    }
    return qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID)->qSketchFilter(SketchObject.NO);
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
    var mass = motor.mass;
    for (var each in motor.masses)
    {
        if (meetsChoices(definition, each.when))
        {
            mass += each.mass;
        }
    }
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
