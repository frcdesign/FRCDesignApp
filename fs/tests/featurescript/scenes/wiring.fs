FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "wiring/robotElectronics.fs", version : "");
import(path : "wiring/robotWireMount.fs", version : "");

/** A 20 in. square belly pan, 1/8 in. thick, with a point for a device and two for zip ties. */
export function pan(context is Context, id is Id) returns map
{
    fCuboid(context, id + "pan", { "corner1" : vector(-10, -10, -0.125) * inch, "corner2" : vector(10, 10, 0) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "device", { "position" : vector(-4, 0) * inch });
    skPoint(sketch, "sensor", { "position" : vector(8, 6) * inch });
    skPoint(sketch, "tie0", { "position" : vector(2, 0) * inch });
    skPoint(sketch, "tie1", { "position" : vector(5, 0) * inch });
    skSolve(sketch);
    return { "location" : point(id, "device"), "scope" : qCreatedBy(id + "pan", EntityType.BODY) };
}

/** The pan with its ties marked, as Robot wire mount leaves it. */
export function tied(context is Context, id is Id) returns map
{
    const made = pan(context, id);
    // Features need ids of their own, as their manipulators do
    robotWireMount(context, makeId("ties"), mergeMaps(ORIENTATION, {
                    "mountType" : WireMountType.ZIP_TIE,
                    "locations" : qUnion([point(id, "tie0"), point(id, "tie1")]),
                    "part" : made.scope
                }));
    return {};
}

/** The tied pan with a PDH and a Pigeon on it, for a wire between them. */
export function wired(context is Context, id is Id) returns map
{
    tied(context, id);
    const names = { "device" : ElectronicDevice.POWER_DISTRIBUTION_HUB, "sensor" : ElectronicDevice.PIGEON };
    for (var name, device in names)
    {
        robotElectronics(context, makeId("place" ~ name), mergeMaps(ORIENTATION, {
                        "deviceKind" : DeviceKind.DEVICE,
                        "device" : device,
                        "includeModel" : false,
                        "label" : "",
                        "location" : point(id, name),
                        "fit" : Fit.FREE,
                        "scope" : qCreatedBy(id + "pan", EntityType.BODY)
                    }));
    }
    const connector = name => qCreatedBy(makeId("place" ~ name) + "device", EntityType.BODY);
    return { "from" : connector("device"), "to" : connector("sensor"),
            "mounts" : [{ "mount" : qCreatedBy(makeId("ties") + "mount0", EntityType.BODY) }, { "mount" : qCreatedBy(makeId("ties") + "mount1", EntityType.BODY) }] };
}

const ORIENTATION = {
        "oppositeDirection" : false,
        "secondaryAxisType" : MateConnectorAxisType.PLUS_X,
        "angleReference" : qNothing(),
        "angleOffset" : 0 * degree,
        "angleOffsetOppositeDirection" : false
    };

function point(id is Id, name is string) returns Query
{
    return sketchEntityQuery(id + "sketch", EntityType.VERTEX, name);
}
