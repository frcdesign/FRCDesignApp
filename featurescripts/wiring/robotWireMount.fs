FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/location.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
// Exports MateConnectorAxisType, a parameter type
export import(path : "core/mounting.fs", version : "");
export import(path : "wiring/wireParts.fs", version : "");

export enum WireMountType
{
    annotation { "Name" : "Zip tie" }
    ZIP_TIE
}

// What a zip tie is drawn at before any wire is through it, as Robot wire mount holes' defaults
const EMPTY_HOLE_DIAMETER = 0.25 * inch;
const EMPTY_WIDTH = 0.25 * inch;

/**
 * Marks sketch points as places wires are tied down: a mate connector at each, on the part, and a zip tie to pick it
 * by, which Robot wire routes through and Robot wire mount holes cuts holes for.
 */
annotation { "Feature Type Name" : "Robot wire mount",
        "Feature Type Description" : "Mark points where wires are tied down to a part." ~ CREDIT,
        "Manipulator Change Function" : "robotWireMountManipulatorChange",
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotWireMount = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.mountType is WireMountType;

        annotation { "Name" : "Sketch points to place mounts",
                    "Filter" : (EntityType.VERTEX && SketchObject.YES && ModifiableEntityOnly.YES) || BodyType.MATE_CONNECTOR,
                    "UIHint" : UIHint.INITIAL_FOCUS }
        definition.locations is Query;

        annotation { "Name" : "Part", "Filter" : EntityType.BODY && BodyType.SOLID && ModifiableEntityOnly.YES, "MaxNumberOfPicks" : 1 }
        definition.part is Query;

        annotation { "Group Name" : "Wire direction", "Collapsed By Default" : false }
        {
            axisOrientationPredicate(definition);

            angleReferencePredicate(definition);

            angleOffsetPredicate(definition);
        }
    }
    {
        const locations = evaluateQuery(context, definition.locations);
        if (locations == [])
        {
            throw regenError("Select sketch points to place mounts.", ["locations"]);
        }
        if (isQueryEmpty(context, definition.part))
        {
            throw regenError("Select a part to mount wires on.", ["part"]);
        }

        for (var i, location in locations)
        {
            var plane = selectionPlane(context, location);
            plane = applyAngleReference(context, definition, plane, "locations");
            plane = applyAxisOrientation(definition, plane);
            if (i == 0)
            {
                addAngleOffsetManipulator(context, id, definition, plane, 1 * inch);
            }
            plane = applyAngleOffset(definition, plane);

            const mountId = id + ("mount" ~ i);
            const frame = coordSystem(plane);
            const key = toString(mountId);
            opMateConnector(context, mountId, connectorDefinition(frame, definition.part));
            setAttribute(context, {
                        "entities" : qCreatedBy(mountId, EntityType.BODY),
                        "name" : MOUNT_ATTRIBUTE,
                        "attribute" : { "kind" : "zipTie", "key" : key } as WiringMount
                    });
            const depth = wallDepth(context, definition.part, frame) ?? 0 * meter;
            buildZipTie(context, id + ("zipTie" ~ i), frame, zipTieLoop([], EMPTY_HOLE_DIAMETER, EMPTY_WIDTH, depth), key);
        }
        setAttribute(context, { "entities" : definition.part, "name" : MOUNT_PART_ATTRIBUTE, "attribute" : true });
    });

export function robotWireMountManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    return angleOffsetManipulatorChange(definition, newManipulators);
}
