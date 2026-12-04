FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "motorParts/motorParts.fs", version : "");
import(path : "swerve/swerveParts.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "swerve/swerveTables.gen.fs", version : "");

/**
 * FRCDesign's library swerve modules, generated for FRCDesignApp: each vendor's modules, in a Part Studio whose
 * configuration sets every parameter and offers only what each model has (see swerveTables.ts), so this dialog is a
 * flat list of enums.
 *
 * Each module is one part, united from the parts its model places for the options chosen (`swerveParts.fs`): plates
 * and blocks as measured, gears, pulleys and belts as cylinders and bands, the library's wheels and motors. It sits in
 * the corner of a frame at the origin, the frame's tubes along X and Y and the module inside them, with a mate
 * connector where the frame meets it and one under its wheel.
 */
annotation { "Feature Type Name" : "Swerve module",
        "Feature Type Description" : "A swerve module from FRCDesign's library, in the corner of a frame at the origin." ~ CREDIT }
export const librarySwerveModule = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SwerveVendor;

        annotation { "Name" : "Model", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.model is SwerveModel;

        annotation { "Name" : "Layout", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.layout is SwerveLayout;

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is SwerveDriveMotor;

        annotation { "Name" : "Steering motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steeringMotor is SwerveSteeringMotor;

        annotation { "Name" : "Wheel", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wheel is SwerveWheel;

        annotation { "Name" : "Lift kit", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.liftKit is boolean;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SwerveLPlate;

        annotation { "Name" : "Corner blocks", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.cornerBlocks is SwerveCornerBlocks;

        annotation { "Name" : "Mount", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.mount is SwerveMount;

        annotation { "Name" : "Motor controller bracket", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.controllerBracket is boolean;
    }
    {
        // A configuration can't set a hidden Model by vendor: where the vendor makes one model, it's that one
        const vendorModels = SWERVE_VENDOR_MODELS[definition.vendor];
        if (size(vendorModels) == 1)
        {
            definition.model = vendorModels[0];
        }
        const module = SWERVE_MODELS[definition.model];
        if (module.vendorId != definition.vendor)
        {
            throw regenError("Selected vendor does not make this model, change the model.", ["model"]);
        }
        for (var parameter in ["layout", "driveMotor", "steeringMotor", "wheel", "liftKit", "lPlate", "cornerBlocks", "mount", "controllerBracket"])
        {
            const option = resolveOption(module.options[parameter], definition[parameter]);
            if (option == undefined)
            {
                throw regenError("Selected model does not offer this option, change it.", [parameter]);
            }
            definition[parameter] = option;
        }
        const motors = {
                "driveMotor" : module.motors[toString(definition.driveMotor)],
                "steeringMotor" : module.motors[toString(definition.steeringMotor)]
            };

        // 1. Each part its options place, united with all built before it: OpenCascade, offline, can lose bodies
        // uniting many at once
        const solids = qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID)->qSketchFilter(SketchObject.NO);
        for (var i, placement in module.parts)
        {
            const part = SWERVE_PARTS[module.vendorId][placement.part];
            if (!meetsOptions(definition, placement.when) || (part.kind == "motor" && motors[part.role] == undefined))
            {
                continue;
            }
            const partId = id + ("part" ~ i);
            const body = buildSwervePart(context, partId, part, motors);
            opTransform(context, partId + "transform", { "bodies" : body, "transform" : rowsTransform(placement.transform) });
            if (size(evaluateQuery(context, solids)) > 1)
            {
                opBoolean(context, partId + "union", { "tools" : solids, "operationType" : BooleanOperationType.UNION });
            }
        }
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        const body = solids;
        if (size(evaluateQuery(context, body)) != 1)
        {
            throw regenError("Module's parts don't make one part.");
        }

        // 2. Where the frame meets it, and the floor under its steering axis
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, height(definition, module.frameFace)), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        const axis = module.steeringAxis;
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(axis[0] * inch, axis[1] * inch, height(definition, module.floor)), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : module.names[definition.layout] });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : module.vendor });
        const partNumber = firstMet(definition, module.partNumbers);
        if (partNumber != undefined)
        {
            setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : partNumber.partNumber });
        }
        // A module's published weight leaves out its motors
        const weight = firstMet(definition, module.weights);
        if (weight != undefined)
        {
            var mass = weight.mass;
            for (var _, motor in motors)
            {
                if (motor != undefined)
                {
                    mass += motorMass(MOTORS[motor.motor], motor);
                }
            }
            setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : mass });
        }
    });

/** The first of `entries` whose `when` the options meet. */
function firstMet(definition is map, entries is array)
{
    for (var entry in entries)
    {
        if (meetsOptions(definition, entry.when))
        {
            return entry;
        }
    }
    return undefined;
}

/**
 * The model chosen, or the vendor's only model: the configuration hides Model for a vendor of one, leaving it at
 * another vendor's.
 */
/** Whether the options chosen meet `when`: each option it names, one of its values. */
function meetsOptions(definition is map, when) returns boolean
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

/** The first of `heights` whose options are chosen. */
function height(definition is map, heights is array) returns ValueWithUnits
{
    for (var each in heights)
    {
        if (meetsOptions(definition, each.when))
        {
            return each.z;
        }
    }
    throw regenError("Module has no height for these options.");
}

/** A rigid transform from its rows, `[R | t]`, `t` in inches. */
function rowsTransform(rows is array) returns Transform
{
    return transform(matrix(mapArray(rows, function(row)
                    {
                        return subArray(row, 0, 3);
                    })), vector(rows[0][3], rows[1][3], rows[2][3]) * inch);
}
