FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "elevatorBlocks/blockTables.gen.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
import(path : "fasteners/fasteners.fs", version : "");
import(path : "pulleys/pulleys.fs", version : "");

/**
 * FRCDesign's library elevator blocks, generated for FRCDesignApp: each vendor's bearing blocks, built whole, in a Part
 * Studio whose configuration sets every parameter and offers only what's made (see blockTables.ts).
 *
 * Each block is one part that looks like the whole kit: its own parts are built from steps of sketched profiles,
 * extruded or revolved, added or cut (`buildBody`); its bearings, screws, nuts and pulleys are those part sets'
 * features, placed where the kit has them; each is coloured on its faces, and all are united.
 *
 * The block sits with the tube face it rides on, or mounts to, on the XY plane at the origin, out of it along +Z, and its
 * travel along X. It has a mate connector there, pointing up.
 */
annotation { "Feature Type Name" : "Elevator block",
        "Feature Type Description" : "An elevator block from FRCDesign's library, on the face of its tube at the origin." ~ CREDIT }
export const libraryElevatorBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        elevatorBlockPredicate(definition);
    }
    {
        const choices = resolveChoices(ELEVATOR_BLOCKS, definition, ELEVATOR_BLOCK_INPUTS);
        if (choices.unmade == "blockType")
        {
            throw regenError("Selected vendor does not make this type of block, change the type.", ["blockType"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this block with these options, change them.", [choices.unmade]);
        }
        const kit = choices.made;
        buildKit(context, id + "kit", kit);

        // One part: everything united, named as the kit, its material and colour the block's
        const parts = qCreatedBy(id + "kit", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : parts, "operationType" : BooleanOperationType.UNION });
        const block = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
        setBodyProperties(context, block, mergeMaps(kit.bodies[0], { "name" : kit.name, "partNumber" : kit.partNumber }));
        if (kit.mass != undefined)
        {
            // The vendor's published weight, through a density: the kit's bearings and screws aren't aluminum
            setProperty(context, {
                        "entities" : block,
                        "propertyType" : PropertyType.MATERIAL,
                        "value" : material("Elevator block", kit.mass / evVolume(context, { "entities" : block }))
                    });
        }

        // Seat it on its tube's face
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : block
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    });

/**
 * Builds a kit's parts, each its own colour on every face so it keeps it when they're united: the vendor's own, then its
 * bearings, screws, nuts and pulleys, each built at the origin and moved to where the kit has it.
 */
export function buildKit(context is Context, id is Id, kit is map)
{
    for (var i, body in kit.bodies)
    {
        const solid = buildBody(context, id + ("body" ~ i), body);
        setBodyProperties(context, solid, body);
        colorFaces(context, solid, body.color);
    }
    for (var i, bearing in kit.bearings)
    {
        placePart(context, id + ("bearing" ~ i), bearing, function(partId is Id)
            {
                libraryBearing(context, partId, mergeMaps({ "catalog" : BearingCatalog.FRC }, bearing.choices));
            });
    }
    for (var i, screw in kit.screws)
    {
        placePart(context, id + ("screw" ~ i), screw, function(partId is Id)
            {
                fastenerScrew(context, partId, mergeMaps({ "fullyThreaded" : false }, screw.choices));
            });
    }
    for (var i, nut in kit.nuts)
    {
        placePart(context, id + ("nut" ~ i), nut, function(partId is Id)
            {
                fastenerNut(context, partId, nut.choices);
            });
    }
    for (var i, pulley in kit.pulleys)
    {
        placePart(context, id + ("pulley" ~ i), pulley, function(partId is Id)
            {
                libraryPulley(context, partId, pulley.choices);
            });
    }
}

/**
 * One of a kit's parts, built by its steps in order: each a sketch of loops on its plane, extruded along the plane's
 * normal or revolved about its y axis, then added to what's built or cut from it. Returns the part.
 */
export function buildBody(context is Context, id is Id, body is map) returns Query
{
    for (var i, step in body.steps)
    {
        const stepId = id + ("step" ~ i);
        const sketchPlane = plane(step.origin, step.normal, step.x);
        const sketch = newSketchOnPlane(context, stepId + "sketch", { "sketchPlane" : sketchPlane });
        for (var j, loop in step.loops)
        {
            sketchLoop(sketch, "loop" ~ j, loop);
        }
        skSolve(sketch);
        const regions = qSketchRegion(stepId + "sketch");
        if (step.revolve)
        {
            opRevolve(context, stepId + "tool", {
                        "entities" : regions,
                        "axis" : line(step.origin, yAxis(sketchPlane)),
                        "angleForward" : 2 * PI * radian
                    });
        }
        else
        {
            opExtrude(context, stepId + "tool", {
                        "entities" : regions,
                        "direction" : step.normal,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : step.depth
                    });
        }
        if (i == 0)
        {
            continue;
        }
        // The part is every solid its steps made but this one's tool: a union may keep either body's identity
        const tool = qCreatedBy(stepId + "tool", EntityType.BODY);
        opBoolean(context, stepId + "boolean", {
                    "tools" : tool,
                    "targets" : qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), tool),
                    "operationType" : step.cut ? BooleanOperationType.SUBTRACTION : BooleanOperationType.UNION
                });
    }
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/**
 * A closed loop on a sketch: a circle (`center`, `radius`), or a chain of segments from `start`, each a line to `to`,
 * or an arc to it through `through`, ending where it started.
 */
function sketchLoop(sketch is Sketch, id is string, loop is map)
{
    if (loop.radius != undefined)
    {
        skCircle(sketch, id, { "center" : loop.center, "radius" : loop.radius });
        return;
    }
    var from = loop.start;
    for (var i, segment in loop.segments)
    {
        if (segment.through != undefined)
        {
            skArc(sketch, id ~ "." ~ i, { "start" : from, "mid" : segment.through, "end" : segment.to });
        }
        else
        {
            skLineSegment(sketch, id ~ "." ~ i, { "start" : from, "end" : segment.to });
        }
        from = segment.to;
    }
}

/**
 * Builds a COTS part with `build` at the origin, once for each of `use.placements`, moves each copy onto its
 * coordinate system, and colours its faces `use.color`. The parts' own mate connectors are deleted: the kit's is its
 * only one.
 */
function placePart(context is Context, id is Id, use is map, build is function)
{
    for (var i, placement in use.placements)
    {
        const partId = id + ("copy" ~ i);
        build(partId);
        opDeleteBodies(context, id + ("deleteConnectors" ~ i), {
                    "entities" : qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.MATE_CONNECTOR)
                });
        const solids = qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.SOLID);
        opTransform(context, id + ("place" ~ i), {
                    "bodies" : solids,
                    "transform" : toWorld(coordSystem(placement.origin, placement.x, placement.z))
                });
        colorFaces(context, solids, use.color);
    }
}

function colorFaces(context is Context, bodies is Query, rgb is array)
{
    setProperty(context, {
                "entities" : qOwnedByBody(bodies, EntityType.FACE),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : color(rgb[0], rgb[1], rgb[2])
            });
}

const MATERIALS = {
        "ALUMINUM" : ALUMINUM,
        "STEEL" : STEEL,
        "PLASTIC" : PLASTIC,
        "NYLON" : NYLON,
        "ACETAL" : ACETAL
    };

function setBodyProperties(context is Context, body is Query, part is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : part.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : part.vendor });
    if (part.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : part.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : MATERIALS[part.material] });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : color(part.color[0], part.color[1], part.color[2]) });
}
