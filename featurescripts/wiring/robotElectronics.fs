FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/stdHole.fs", version : "");
import(path : "core/location.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "electronics/electronics.fs", version : "");
// Exports MateConnectorAxisType, a parameter type
export import(path : "core/mounting.fs", version : "");
// Exports Fit, a parameter type
export import(path : "core/fit.fs", version : "");
// Exports ElectronicDevice, a parameter type
export import(path : "wiring/electronicsDevices.fs", version : "");

const CONNECTOR_SPACING_BOUNDS = { (meter) : [1e-5, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const PASS_THROUGH_BOUNDS = { (meter) : [1e-5, 0.01905, 500], (inch) : 0.75, (millimeter) : 20 } as LengthBoundSpec;
const LEAD_LENGTH_BOUNDS = { (meter) : [0, 0.0254, 500], (inch) : 1, (millimeter) : 25 } as LengthBoundSpec;
const EXTRA_LENGTH_BOUNDS = { (meter) : [0, 0.0127, 500], (inch) : 0.5, (millimeter) : 12 } as LengthBoundSpec;

export enum DeviceKind
{
    annotation { "Name" : "Device" }
    DEVICE,
    annotation { "Name" : "Bulkhead" }
    BULKHEAD
}

predicate isBulkhead(definition is map)
{
    definition.deviceKind == DeviceKind.BULKHEAD;
}

/**
 * Places an electronics device at a sketch point: cuts its mounting holes into the part, and adds a mate connector for
 * the device and one for each of its ports, which Robot wire routes between.
 */
annotation { "Feature Type Name" : "Robot electronics",
        "Feature Type Description" : "Cut an electronics device's mounting holes, and mark its ports for wiring." ~ CREDIT,
        "Editing Logic Function" : "robotElectronicsEditLogic",
        "Manipulator Change Function" : "robotElectronicsManipulatorChange",
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotElectronics = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Type", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
        definition.deviceKind is DeviceKind;

        if (!isBulkhead(definition))
        {
            annotation { "Name" : "Device", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
            definition.device is ElectronicDevice;

            annotation { "Name" : "Include device model", "Default" : true }
            definition.includeModel is boolean;
        }

        annotation { "Name" : "Label" }
        definition.label is string;

        if (isBulkhead(definition))
        {
            annotation { "Group Name" : "Bulkhead", "Collapsed By Default" : false }
            {
                annotation { "Name" : "Connectors", "Item name" : "connector", "Item label template" : "#name" }
                definition.connectors is array;
                for (var connector in definition.connectors)
                {
                    annotation { "Name" : "Name" }
                    connector.name is string;

                    annotation { "Name" : "Wire type" }
                    connector.wireType is WireType;
                }

                annotation { "Name" : "Spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.connectorSpacing, CONNECTOR_SPACING_BOUNDS);

                annotation { "Name" : "Hole diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.passThroughDiameter, PASS_THROUGH_BOUNDS);

                annotation { "Name" : "Lead length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.bulkheadLeadLength, LEAD_LENGTH_BOUNDS);

                annotation { "Name" : "Extra length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
                isLength(definition.bulkheadExtraLength, EXTRA_LENGTH_BOUNDS);
            }
        }

        annotation { "Group Name" : "Position", "Collapsed By Default" : false }
        {
            locationPredicate(definition, "device");

            axisOrientationPredicate(definition);

            angleReferencePredicate(definition);

            angleOffsetPredicate(definition);
        }

        annotation { "Group Name" : "Holes", "Collapsed By Default" : false }
        {
            fitPredicate(definition);

            holeMergeScopePredicate(definition);
        }
    }
    {
        // Names where an error that isn't ours came from, which Onshape shows only as "Error regenerating"
        var step = "checking the dialog";
        try
        {
            if (isBulkhead(definition) && definition.connectors == [])
            {
                throw regenError("Add connectors to the bulkhead.", ["connectors"]);
            }
            step = "finding its location";
            var plane = getLocationPlane(context, definition);
            step = "orienting it";
            plane = applyAngleReference(context, definition, plane);
            plane = applyAxisOrientation(definition, plane);
            step = "measuring the merge scope";
            const hasScope = !isQueryEmpty(context, definition.scope);
            const depth = hasScope ? scopeDepth(context, definition, plane) : 0 * meter;
            step = "reading its spec";
            const device = isBulkhead(definition) ?
                bulkheadSpec(definition.connectors, definition.connectorSpacing, definition.passThroughDiameter,
                    definition.bulkheadLeadLength, definition.bulkheadExtraLength, depth) :
                deviceSpec(definition.device);
            step = "measuring its size";
            const reach = deviceReach(device);
            step = "adding its angle handle";
            addAngleOffsetManipulator(context, id, definition, plane, 1.5 * reach);
            plane = applyAngleOffset(definition, plane);
            const frame = coordSystem(plane);

            var owner;
            if (hasScope && (device.holes != [] || isBulkhead(definition)))
            {
                step = "cutting its holes";
                cutDeviceHoles(context, id + "cut", definition, device, plane, depth);
            }
            if (hasScope)
            {
                owner = nearestPartBehind(context, definition.scope, plane);
            }

            step = "adding its mate connector";
            const deviceName = definition.label == "" ? device.name : device.name ~ " (" ~ definition.label ~ ")";
            const placed = { "key" : toString(id), "name" : deviceName, "spec" : device, "frame" : frame } as WiringDevice;
            opMateConnector(context, id + "device", connectorDefinition(frame, owner));
            const deviceConnector = qCreatedBy(id + "device", EntityType.BODY);
            setProperty(context, { "entities" : deviceConnector, "propertyType" : PropertyType.NAME, "value" : deviceName });
            setAttribute(context, { "entities" : deviceConnector, "name" : DEVICE_ATTRIBUTE, "attribute" : placed });

            step = "adding its ports";
            // A point at each port, to pick it by
            for (var i, devicePort in device.ports)
            {
                const portId = id + ("port" ~ i);
                const end = portEnd(placed, devicePort);
                opPoint(context, portId, { "point" : end.frame.origin });
                const point = qCreatedBy(portId, EntityType.BODY);
                setProperty(context, { "entities" : point, "propertyType" : PropertyType.NAME, "value" : deviceName ~ " " ~ devicePort.name });
                setAttribute(context, { "entities" : point, "name" : PORT_ATTRIBUTE, "attribute" : end });
            }

            step = "bringing in its model";
            if (!isBulkhead(definition) && definition.includeModel)
            {
                placeDeviceModel(context, id + "model", definition.device, frame);
                setAttribute(context, {
                            "entities" : qCreatedBy(id + "model", EntityType.BODY)->qBodyType(BodyType.SOLID),
                            "name" : DEVICE_ATTRIBUTE,
                            "attribute" : placed
                        });
            }

            if (hasScope && !isBulkhead(definition) && device.holes == [])
            {
                reportFeatureInfo(context, id, "No mounting holes are listed for the " ~ device.name ~ ", so none were cut.");
            }

            cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        }
        catch (error)
        {
            if (error is map && error.customMessage is string)
            {
                throw error;
            }
            throw regenError("Failed " ~ step ~ ": " ~ toString(error));
        }
    });

/**
 * The library's model of a device, moved to where it's placed. Its mate connectors go, as the feature adds its own.
 */
function placeDeviceModel(context is Context, id is Id, device is ElectronicDevice, frame is CoordSystem)
{
    libraryElectronicDevice(context, id + "device", { "device" : device });
    opTransform(context, id + "place", {
                "bodies" : qCreatedBy(id + "device", EntityType.BODY)->qBodyType(BodyType.SOLID),
                "transform" : toWorld(frame)
            });
    cleanup(context, id + "deleteConnectors", qCreatedBy(id + "device", EntityType.BODY)->qBodyType(BodyType.MATE_CONNECTOR));
}

/**
 * Of the merge scope's parts, the one reaching nearest the plane from behind: the part the device sits on.
 */
function nearestPartBehind(context is Context, scope is Query, plane is Plane) returns Query
{
    var nearest;
    var reach;
    for (var part in evaluateQuery(context, scope))
    {
        const top = evBox3d(context, { "topology" : part, "cSys" : coordSystem(plane), "tight" : true }).maxCorner[2];
        if (reach == undefined || top > reach)
        {
            nearest = part;
            reach = top;
        }
    }
    return nearest;
}

/**
 * How far the device's holes and ports reach from its center, across its face.
 */
export function deviceReach(device is DeviceSpec) returns ValueWithUnits
{
    var reach = (device.pilotDiameter ?? 0 * meter) / 2;
    for (var hole in device.holes)
    {
        reach = max(reach, norm(hole));
    }
    for (var passThrough in device.passThroughs ?? [])
    {
        reach = max(reach, norm(passThrough.position) + passThrough.diameter / 2);
    }
    for (var devicePort in device.ports)
    {
        reach = max(reach, norm(vector(devicePort.position[0], devicePort.position[1])));
    }
    return reach;
}

/**
 * How far the merge scope goes behind the plane: the depth to cut, and a bulkhead's thickness.
 */
function scopeDepth(context is Context, definition is map, plane is Plane) returns ValueWithUnits
{
    const depth = -evBox3d(context, { "topology" : definition.scope, "cSys" : coordSystem(plane), "tight" : false }).minCorner[2];
    if (!tolerantGreaterThan(depth, 0 * meter))
    {
        throw regenError("The parts to cut aren't behind the sketch point. Flip the primary axis.", ["oppositeDirection", "scope"], definition.scope);
    }
    return depth;
}

/**
 * Cuts the device's holes through the merge scope's parts behind `plane`.
 */
function cutDeviceHoles(context is Context, id is Id, definition is map, device is DeviceSpec, plane is Plane, depth is ValueWithUnits)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane });
    if (device.pilotDiameter != undefined)
    {
        skCircle(sketch, "pilot", { "center" : vector(0, 0) * meter, "radius" : device.pilotDiameter / 2 });
    }
    for (var i, passThrough in device.passThroughs ?? [])
    {
        skCircle(sketch, "passThrough" ~ i, { "center" : passThrough.position, "radius" : passThrough.diameter / 2 });
    }
    const screwDiameter = device.screw == undefined ? device.holeDiameter : fastenerHoleDiameter(definition, device.screw);
    for (var i, hole in device.holes)
    {
        skCircle(sketch, "hole" ~ i, { "center" : hole, "radius" : screwDiameter / 2 });
    }
    skSolve(sketch);

    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : -plane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    try
    {
        opBoolean(context, id + "boolean", {
                    "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                    "targets" : definition.scope,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    catch
    {
        // A failed boolean changes nothing, so the holes are still there to show
        throw regenError("Failed to cut the mounting holes.", ["scope"], qCreatedBy(id + "extrude", EntityType.BODY));
    }
}

export function robotElectronicsEditLogic(context is Context, id is Id, oldDefinition is map, definition is map,
    specifiedParameters is map, hiddenBodies is Query) returns map
{
    return mountingEditLogic(context, id, oldDefinition, definition, specifiedParameters, hiddenBodies);
}

export function robotElectronicsManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    return angleOffsetManipulatorChange(definition, newManipulators);
}
