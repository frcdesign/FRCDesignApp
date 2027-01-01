FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * What the library's turned parts (gears, pulleys, sprockets, bevel gears) build alike: each along the Z axis, from
 * its vendor's model in layers, turned profiles and cuts, with a mate connector on its axis and one on each end.
 */
export import(path : "core/sketchData.fs", version : "");
import(path : "core/robotProperties.fs", version : "");

/**
 * The XZ plane, with the sketch's X out from the Z axis and its Y along it: where a part's profiles about its axis are
 * sketched.
 */
export const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

/**
 * Sketches on `PROFILE_PLANE` with `draw` (a function of the sketch), and revolves its regions all the way about the
 * Z axis.
 *
 * @returns {Query} : The bodies.
 */
export function revolveAboutZ(context is Context, id is Id, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : PROFILE_PLANE });
    draw(sketch);
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(id + "sketch"),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/**
 * Sketches a closed polygon through `points` (each a 2D vector) on `PROFILE_PLANE`, and revolves it about Z.
 */
export function revolvePolygons(context is Context, id is Id, polygons is array) returns Query
{
    return revolveAboutZ(context, id, function(sketch is Sketch)
        {
            for (var i, points in polygons)
            {
                skPolyline(sketch, "polygon" ~ i, { "points" : append(points, points[0]) });
            }
        });
}

/** `revolvePolygons` for one polygon, its edges named as `skNamedPolygon` names them: for one whose points differ by configuration. */
export function revolvePolygon(context is Context, id is Id, points is array, names is array) returns Query
{
    return revolveAboutZ(context, id, function(sketch is Sketch)
        {
            skNamedPolygon(sketch, points, names);
        });
}

/**
 * Subtracts `tools` from `targets` in one boolean, where there are any.
 */
export function subtract(context is Context, id is Id, targets is Query, tools is Query)
{
    if (isQueryEmpty(context, tools))
    {
        return;
    }
    opBoolean(context, id, {
                "tools" : tools,
                "targets" : targets,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Extrudes each of `layers` from its `bottom` up to its `top`: its section's entities (`profile`, as `skSection` draws
 * them) sketched at its bottom, and the faces holding its `points` (2D vectors).
 *
 * @returns {array} : Each layer's body, a query.
 */
export function extrudeLayers(context is Context, id is Id, layers is array) returns array
{
    var bodies = [];
    for (var i, layer in layers)
    {
        if (layer.points == [])
        {
            continue;
        }
        const layerId = id + ("layer" ~ i);
        const sketchPlane = plane(vector(0 * meter, 0 * meter, layer.bottom), Z_DIRECTION, X_DIRECTION);
        const sketch = newSketchOnPlane(context, layerId + "sketch", { "sketchPlane" : sketchPlane });
        skSection(sketch, "section", layer.profile);
        skSolve(sketch);
        const regions = qSketchRegion(layerId + "sketch");
        opExtrude(context, layerId + "extrude", {
                    "entities" : qUnion(mapArray(layer.points, function(point)
                            {
                                return qContainsPoint(regions, planeToWorld(sketchPlane, point));
                            })),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : layer.top - layer.bottom
                });
        bodies = append(bodies, qCreatedBy(layerId + "extrude", EntityType.BODY));
    }
    return bodies;
}

/**
 * Unites `bodies` into one, a group at a time and then the groups: a boolean of many bodies with coincident faces is
 * far slower than a few of a few.
 */
export function uniteBodies(context is Context, id is Id, bodies is array)
{
    const groupSize = 8;
    var groups = [];
    for (var start = 0; start < size(bodies); start += groupSize)
    {
        const group = subArray(bodies, start, min(start + groupSize, size(bodies)));
        if (size(group) > 1)
        {
            opBoolean(context, id + ("group" ~ size(groups)), {
                        "tools" : qUnion(group),
                        "operationType" : BooleanOperationType.UNION
                    });
        }
        groups = append(groups, qUnion(group));
    }
    if (size(groups) > 1)
    {
        opBoolean(context, id + "union", {
                    "tools" : qUnion(groups),
                    "operationType" : BooleanOperationType.UNION
                });
    }
}

/**
 * A part's mate connectors: `mateConnector` on its axis at `origin` along Z, and `topMateConnector` and
 * `bottomMateConnector` at its `top` and `bottom`, each pointing out of it.
 */
export function addEndConnectors(context is Context, id is Id, body is Query, origin is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits)
{
    const at = function(z is ValueWithUnits) returns Vector
        {
            return vector(0 * meter, 0 * meter, z);
        };
    opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(at(origin), X_DIRECTION, Z_DIRECTION), "owner" : body });
    opMateConnector(context, id + "topMateConnector", { "coordSystem" : coordSystem(at(top), X_DIRECTION, Z_DIRECTION), "owner" : body });
    opMateConnector(context, id + "bottomMateConnector", { "coordSystem" : coordSystem(at(bottom), X_DIRECTION, -Z_DIRECTION), "owner" : body });
}

/**
 * A library part's properties, from its table's entry: its `name`, `vendor`, `partNumber`, Description (see
 * `setDescription`), `material` and `appearance`. Where its vendor publishes its weight (`mass`), that is its mass
 * override.
 */
export function setPartProperties(context is Context, body is Query, entry is map, partMaterial is Material, appearance is Color)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : entry.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : entry.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : entry.partNumber });
    setDescription(context, body, entry);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : partMaterial });
    if (entry.mass != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : entry.mass });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : appearance });
}
