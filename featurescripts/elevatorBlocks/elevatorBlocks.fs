FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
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
 * features, placed where the kit has them; each is coloured on its faces, and all are united. It weighs what its parts
 * do, each at its material's density, and its open tapped holes are marked as the Hole feature marks them.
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
        const built = buildKit(context, id + "kit", kit);

        const parts = qCreatedBy(id + "kit", EntityType.BODY)->qBodyType(BodyType.SOLID);
        if (size(evaluateQuery(context, parts)) > 1)
        {
            opBoolean(context, id + "union", { "tools" : parts, "operationType" : BooleanOperationType.UNION });
        }
        const block = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
        setProperty(context, { "entities" : block, "propertyType" : PropertyType.NAME, "value" : kit.name });
        setProperty(context, { "entities" : block, "propertyType" : PropertyType.VENDOR, "value" : kit.vendor });
        if (kit.partNumber != undefined)
        {
            setProperty(context, { "entities" : block, "propertyType" : PropertyType.PART_NUMBER, "value" : kit.partNumber });
        }
        // Named for its main part's material, at the density that gives the kit's mass
        setProperty(context, {
                    "entities" : block,
                    "propertyType" : PropertyType.MATERIAL,
                    "value" : material(MATERIALS[kit.material].name, built.mass / evVolume(context, { "entities" : block }))
                });
        setProperty(context, { "entities" : block, "propertyType" : PropertyType.APPEARANCE, "value" : toColor(kit.color) });
        markHoles(context, id + "holes", built.holes);

        // Seat it on its tube's face
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : block
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    });

const MATERIALS = {
        "ALUMINUM" : ALUMINUM,
        "STEEL" : STEEL,
        "PLASTIC" : PLASTIC,
        "NYLON" : NYLON,
        "ACETAL" : ACETAL
    };

// A ball bearing weighs 0.74 of the solid steel ring libraryBearing builds: WCP-0212 (1/4 x 3/4 x 0.282 in) is 0.022 lb
const BALL_BEARING = material("Steel", 0.74 * STEEL.density);

/**
 * Builds a kit's parts, each its colour on every face so it keeps it when they're united: its pieces (see
 * lib/kitCode.ts), then its bearings, screws, nuts and pulleys, each built once at the origin and copied to where the
 * kit has it. Returns their `mass`, each at its material's density, and the tapped `holes` its pieces cut.
 */
export function buildKit(context is Context, id is Id, kit is map) returns map
{
    var mass = 0 * kilogram;
    var holes = [];
    for (var i, body in kit.bodies)
    {
        const built = buildBody(context, id + ("body" ~ i), body);
        colorFaces(context, built.body, body.color);
        mass += evVolume(context, { "entities" : built.body }) * MATERIALS[body.material].density;
        holes = concatenateArrays([holes, built.holes]);
    }
    for (var i, bearing in kit.bearings)
    {
        mass += placePart(context, id + ("bearing" ~ i), bearing, BALL_BEARING, function(partId is Id)
            {
                libraryBearing(context, partId, mergeMaps({ "catalog" : BearingCatalog.FRC }, bearing.choices));
            });
    }
    for (var i, screw in kit.screws)
    {
        mass += placePart(context, id + ("screw" ~ i), screw, STEEL, function(partId is Id)
            {
                fastenerScrew(context, partId, mergeMaps({ "fullyThreaded" : false }, screw.choices));
            });
    }
    for (var i, nut in kit.nuts)
    {
        mass += placePart(context, id + ("nut" ~ i), nut, STEEL, function(partId is Id)
            {
                fastenerNut(context, partId, nut.choices);
            });
    }
    for (var i, pulley in kit.pulleys)
    {
        mass += placePart(context, id + ("pulley" ~ i), pulley, ALUMINUM, function(partId is Id)
            {
                libraryPulley(context, partId, pulley.choices);
            });
    }
    return { "mass" : mass, "holes" : holes };
}

/**
 * One of a kit's pieces, built by its steps (`ELEVATOR_BLOCK_STEPS`, in inches) in order: each a sketch of loops on its
 * plane, extruded along the plane's normal or revolved about its y axis, then added to what's built or cut from it.
 * Returns the `body`, and each tapped hole it cuts: its step's `thread`, and the `faces` of its sides.
 */
export function buildBody(context is Context, id is Id, body is map) returns map
{
    var holes = [];
    for (var i, index in body.steps)
    {
        const step = ELEVATOR_BLOCK_STEPS[index];
        const stepId = id + ("step" ~ i);
        const origin = vector(step.origin) * inch;
        const sketchPlane = plane(origin, vector(step.normal), vector(step.x));
        const sketch = newSketchOnPlane(context, stepId + "sketch", { "sketchPlane" : sketchPlane });
        for (var j, loop in step.loops)
        {
            sketchLoop(sketch, "loop" ~ j, loop);
        }
        skSolve(sketch);
        const regions = qSketchRegion(stepId + "sketch");
        if (step.revolve != undefined)
        {
            opRevolve(context, stepId + "tool", {
                        "entities" : regions,
                        "axis" : line(origin, yAxis(sketchPlane)),
                        "angleForward" : 2 * PI * radian
                    });
        }
        else
        {
            opExtrude(context, stepId + "tool", {
                        "entities" : regions,
                        "direction" : sketchPlane.normal,
                        "endBound" : BoundingType.BLIND,
                        "endDepth" : step.depth * inch
                    });
        }
        if (step.thread != undefined)
        {
            holes = append(holes, mergeMaps(step.thread, {
                            "faces" : qCreatedBy(stepId + "tool", EntityType.FACE)->qGeometry(GeometryType.CYLINDER)
                        }));
        }
        if (i == 0)
        {
            continue;
        }
        // The piece is every solid its steps made but this one's tool: a union may keep either body's identity
        const tool = qCreatedBy(stepId + "tool", EntityType.BODY);
        opBoolean(context, stepId + "boolean", {
                    "tools" : tool,
                    "targets" : qSubtraction(qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), tool),
                    "operationType" : step.cut != undefined ? BooleanOperationType.SUBTRACTION : BooleanOperationType.UNION
                });
    }
    return { "body" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), "holes" : holes };
}

/**
 * A closed loop on a sketch, in inches: a circle, `[x, y, radius]`; or a path, its start `[x, y]` then each segment's
 * end, `[x, y]` for a line to it, `[x, y, mx, my]` for an arc to it through (mx, my).
 */
function sketchLoop(sketch is Sketch, id is string, loop is array)
{
    if (loop[0] is number)
    {
        skCircle(sketch, id, { "center" : vector(loop[0], loop[1]) * inch, "radius" : loop[2] * inch });
        return;
    }
    var from = vector(loop[0][0], loop[0][1]) * inch;
    for (var i = 1; i < size(loop); i += 1)
    {
        const point = loop[i];
        const to = vector(point[0], point[1]) * inch;
        if (size(point) == 4)
        {
            skArc(sketch, id ~ "." ~ i, { "start" : from, "mid" : vector(point[2], point[3]) * inch, "end" : to });
        }
        else
        {
            skLineSegment(sketch, id ~ "." ~ i, { "start" : from, "end" : to });
        }
        from = to;
    }
}

/**
 * Builds a COTS part with `build` at the origin, deletes its mate connectors (the kit's is its only one), copies it onto
 * each of `use.placements`' coordinate systems, and colours them `use.color`. Returns their mass at `density`.
 */
function placePart(context is Context, id is Id, use is map, density is Material, build is function) returns ValueWithUnits
{
    const partId = id + "part";
    build(partId);
    opDeleteBodies(context, id + "deleteConnectors", {
                "entities" : qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.MATE_CONNECTOR)
            });
    const part = qCreatedBy(partId, EntityType.BODY)->qBodyType(BodyType.SOLID);
    const mass = evVolume(context, { "entities" : part }) * density.density * size(use.placements);
    const transforms = mapArray(use.placements, function(placement is map) returns Transform
        {
            return toWorld(coordSystem(vector(placement.origin) * inch, vector(placement.x), vector(placement.z)));
        });
    if (size(transforms) > 1)
    {
        opPattern(context, id + "copies", {
                    "entities" : part,
                    "transforms" : subArray(transforms, 1),
                    "instanceNames" : mapArray(range(1, size(transforms) - 1), function(i is number) returns string
                        {
                            return "copy" ~ i;
                        })
                });
    }
    opTransform(context, id + "place", { "bodies" : part, "transform" : transforms[0] });
    colorFaces(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), use.color);
    return mass;
}

/** Marks each tapped hole as the Hole feature marks one, with its thread. */
function markHoles(context is Context, id is Id, holes is array)
{
    for (var i, hole in holes)
    {
        if (isQueryEmpty(context, hole.faces))
        {
            continue;
        }
        const thread = FASTENER_SIZES[hole.size];
        const direction = vector(hole.direction);
        var marked = {
            "faces" : hole.faces,
            "coordSystem" : coordSystem(vector(hole.origin) * inch, perpendicularVector(direction), direction)
        };
        if (hole.depth != undefined)
        {
            marked.depth = hole.depth * inch;
        }
        setHoleAttributes(context, id + ("hole" ~ i), [marked], { "holeDiameter" : hole.diameter * inch, "size" : thread.size, "thread" : thread });
    }
}

function colorFaces(context is Context, bodies is Query, rgb is array)
{
    setProperty(context, {
                "entities" : qOwnedByBody(bodies, EntityType.FACE),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : toColor(rgb)
            });
}

function toColor(rgb is array) returns Color
{
    return color(rgb[0], rgb[1], rgb[2]);
}
