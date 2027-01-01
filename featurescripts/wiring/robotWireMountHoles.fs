FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
export import(path : "wiring/wireParts.fs", version : "");

const HOLE_DIAMETER_BOUNDS = { (meter) : [1e-5, 0.00635, 500], (inch) : 0.25, (millimeter) : 6 } as LengthBoundSpec;
const EMPTY_WIDTH_BOUNDS = { (meter) : [0, 0.00635, 500], (inch) : 0.25, (millimeter) : 6 } as LengthBoundSpec;

/**
 * Cuts a zip tie's two holes at every wire mount in the Part Studio, either side of the wires routed through it. Goes
 * after every Robot wire, so it knows how many wires each mount holds.
 */
annotation { "Feature Type Name" : "Robot wire mount holes",
        "Feature Type Description" : "Cut zip tie holes at every wire mount, sized for the wires through it. Add it after the last wire." ~ CREDIT,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotWireMountHoles = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Hole diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.holeDiameter, HOLE_DIAMETER_BOUNDS);

        annotation { "Name" : "Width without wires", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"],
                    "Description" : "How far apart the holes are, edge to edge, at a mount no wire goes through." }
        isLength(definition.emptyWidth, EMPTY_WIDTH_BOUNDS);
    }
    {
        const parts = evaluateQuery(context, qHasAttribute(MOUNT_PART_ATTRIBUTE)->qBodyType(BodyType.SOLID));
        const mounts = qHasAttribute(MOUNT_ATTRIBUTE)->qBodyType(BodyType.MATE_CONNECTOR);
        if (parts == [] || isQueryEmpty(context, mounts))
        {
            reportFeatureInfo(context, id, "No wire mounts to cut holes for.");
            return;
        }

        var zipTies = [];
        for (var i, part in parts)
        {
            const partId = id + ("part" ~ i);
            const partMounts = evaluateQuery(context, qIntersection([qMateConnectorsOfParts(part), mounts]));
            for (var j, mount in partMounts)
            {
                const holesId = partId + ("mount" ~ j);
                const frame = evMateConnector(context, { "mateConnector" : mount });
                const mountPlane = plane(frame.origin, frame.zAxis, frame.xAxis);
                const depth = wallDepth(context, part, frame);
                if (depth == undefined)
                {
                    continue;
                }
                const mounted = getAttribute(context, { "entity" : mount, "name" : MOUNTED_WIRES_ATTRIBUTE }) ?? [];
                const key = getAttribute(context, { "entity" : mount, "name" : MOUNT_ATTRIBUTE }).key;
                zipTies = append(zipTies, {
                            "frame" : frame,
                            "key" : key,
                            "loop" : zipTieLoop(mounted, definition.holeDiameter, definition.emptyWidth, depth)
                        });
                const sketch = newSketchOnPlane(context, holesId + "sketch", { "sketchPlane" : mountPlane });
                for (var k, offset in zipTieHoleOffsets(mounted, definition.holeDiameter, definition.emptyWidth))
                {
                    // The plane's x runs along the wire, so across it is the sketch's y
                    skCircle(sketch, "hole" ~ k, { "center" : vector(0 * meter, offset), "radius" : definition.holeDiameter / 2 });
                }
                skSolve(sketch);
                opExtrude(context, holesId + "extrude", {
                            "entities" : qSketchRegion(holesId + "sketch"),
                            "direction" : -frame.zAxis,
                            "endBound" : BoundingType.BLIND,
                            "endDepth" : depth
                        });
            }
            const tools = qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.SOLID)->qSketchFilter(SketchObject.NO);
            if (isQueryEmpty(context, tools))
            {
                continue;
            }
            try
            {
                opBoolean(context, partId + "boolean", { "tools" : tools, "targets" : part, "operationType" : BooleanOperationType.SUBTRACTION });
            }
            catch
            {
                // A failed boolean changes nothing, so the holes are still there to show
                throw regenError("Failed to cut the zip tie holes.", [], tools);
            }
        }

        // Each mount's zip tie, drawn again around its wires and through its holes
        for (var i, zipTie in zipTies)
        {
            const drawn = qHasAttributeWithValue(ZIP_TIE_ATTRIBUTE, { "mount" : zipTie.key } as ZipTie);
            if (!isQueryEmpty(context, drawn))
            {
                opDeleteBodies(context, id + ("deleteZipTie" ~ i), { "entities" : drawn });
            }
            buildZipTie(context, id + ("zipTie" ~ i), zipTie.frame, zipTie.loop, zipTie.key);
        }

        cleanup(context, id + "delete", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    });
