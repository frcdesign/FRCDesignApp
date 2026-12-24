FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "hardware/hardwareTables.gen.fs", version : "");
// The fasteners' choices, sockets, threads, and properties, which these share
import(path : "fasteners/fasteners.fs", version : "");

/**
 * FRCDesign's library hardware, generated for FRCDesignApp: shaft end screws, threaded inserts, tube nuts, rod ends, and
 * cam followers. Each is made as FRCDesign's fasteners are (see `fasteners/fasteners.fs`), in a Part Studio whose
 * configuration sets every parameter and offers only what's made (see hardwareTables.ts), so these dialogs are flat lists
 * of enums, with no conditions.
 *
 * Each part is its vendor's outline, from its table, revolved about the Z axis and then cut and threaded, with a mate
 * connector at the origin, where it seats, pointing out of the hole: under a screw's head or an insert's flange, at a tube
 * nut's opening, at a stud's shoulder, or at a tapped rod end's face.
 */

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const OUTLINE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);
// The plane through a rod end's ball's axis, with the sketch's X along Y and its Y along Z
const EYE_PLANE = plane(WORLD_ORIGIN, X_DIRECTION, Y_DIRECTION);

annotation { "Feature Type Name" : "Shaft end screw",
        "Feature Type Description" : "A shaft end screw from FRCDesign's library, seated at the origin." ~ CREDIT }
export const hardwareShaftEndScrew = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is HardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.screwType is ShaftEndScrewType;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is ShaftEndScrewLength;
    }
    {
        const choices = resolveChoices(SHAFT_END_SCREWS, definition, ["vendor", "screwType", "length"]);
        if (choices.unmade == "length")
        {
            throw regenError("Selected vendor does not make this screw in this length, change the length.", ["length"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this type of screw, change the type.", ["screwType"]);
        }
        buildHardware(context, id, choices.made);
    });

annotation { "Feature Type Name" : "Threaded insert",
        "Feature Type Description" : "A threaded insert or rivet nut from FRCDesign's library, seated at the origin." ~ CREDIT }
export const hardwareInsert = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is HardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.insertType is InsertType;

        annotation { "Name" : "Thread", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.thread is HardwareThread;
    }
    {
        const choices = resolveChoices(INSERTS, definition, ["vendor", "insertType", "thread"]);
        if (choices.unmade == "thread")
        {
            throw regenError("Selected vendor does not make this insert with this thread, change the thread.", ["thread"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this type of insert, change the type.", ["insertType"]);
        }
        buildHardware(context, id, choices.made);
    });

annotation { "Feature Type Name" : "Tube nut",
        "Feature Type Description" : "A nut from FRCDesign's library which presses into a tube, its end at the origin." ~ CREDIT }
export const hardwareTubeNut = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is HardwareVendor;

        annotation { "Name" : "Thread", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.thread is HardwareThread;

        annotation { "Name" : "Tube ID", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.tubeDiameter is TubeDiameter;

        annotation { "Name" : "Thread direction", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.threadDirection is ThreadDirection;
    }
    {
        const choices = resolveChoices(TUBE_NUTS, definition, ["vendor", "thread", "tubeDiameter", "threadDirection"]);
        if (choices.unmade == "tubeDiameter")
        {
            throw regenError("Selected vendor does not make this tube nut for this tube, change the tube ID.", ["tubeDiameter"]);
        }
        if (choices.unmade == "threadDirection")
        {
            throw regenError("Selected vendor does not make this tube nut in this direction, change the thread direction.", ["threadDirection"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make tube nuts with this thread, change the thread.", ["thread"]);
        }
        buildHardware(context, id, choices.made);
    });

annotation { "Feature Type Name" : "Rod end",
        "Feature Type Description" : "A ball joint rod end from FRCDesign's library, seated at the origin." ~ CREDIT }
export const hardwareRodEnd = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is HardwareVendor;

        annotation { "Name" : "Thread", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.thread is HardwareThread;

        annotation { "Name" : "Thread direction", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.threadDirection is ThreadDirection;
    }
    {
        const choices = resolveChoices(ROD_ENDS, definition, ["vendor", "thread", "threadDirection"]);
        if (choices.unmade == "threadDirection")
        {
            throw regenError("Selected vendor does not make this rod end in this direction, change the thread direction.", ["threadDirection"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make rod ends with this thread, change the thread.", ["thread"]);
        }
        buildHardware(context, id, choices.made);
    });

annotation { "Feature Type Name" : "Cam follower",
        "Feature Type Description" : "A cam follower from FRCDesign's library, its stud's shoulder at the origin." ~ CREDIT }
export const hardwareCamFollower = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is HardwareVendor;

        annotation { "Name" : "Thread", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.thread is HardwareThread;
    }
    {
        const choices = resolveChoices(CAM_FOLLOWERS, definition, ["vendor", "thread"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make cam followers with this thread, change the thread.", ["thread"]);
        }
        buildHardware(context, id, choices.made);
    });

/**
 * Makes a part from its table entry (see hardwareTables.ts's `Shape`): its outlines revolved into one body, whatever cuts
 * it has, its thread, its mate connectors, and its properties.
 */
function buildHardware(context is Context, id is Id, part is map)
{
    // 1. Revolve its body, and cut the slots between any petals before they're joined to it
    const body = revolveOutline(context, id + "body", part.outlines[0]);
    var petals = [];
    for (var i = 1; i < size(part.outlines); i += 1)
    {
        petals = append(petals, revolveOutline(context, id + ("petals" ~ i), part.outlines[i]));
    }
    if (part.petals != undefined)
    {
        cutPetals(context, id + "petalSlots", petals, part.petals, part.bottom);
        opBoolean(context, id + "join", {
                    "tools" : qUnion(append(petals, body)),
                    "operationType" : BooleanOperationType.UNION
                });
    }
    const solid = qBodyType(qUnion([body, qUnion(petals), qCreatedBy(id + "join", EntityType.BODY)]), BodyType.SOLID);

    // 2. Cut its eye and socket
    if (part.eye != undefined)
    {
        shapeEye(context, id + "eye", body, part);
    }
    if (part.socket != undefined)
    {
        addSocket(context, id + "socket", solid, part.socket.size, part.socket.top, part.socket.depth);
    }

    // 3. Thread it, and cut its slot
    const thread = HARDWARE_THREADS[part.thread];
    if (part.externalThread != undefined)
    {
        const external = part.externalThread;
        addScrewThread(context, id + "thread", solid, thread, external.length, external.shank, external.threaded);
    }
    if (part.internalThread != undefined)
    {
        addTappedThread(context, id + "thread", solid, thread, part.internalThread.bottom, part.internalThread.length);
    }
    // Once its bore is threaded, as the slot splits it
    if (part.slot != undefined)
    {
        cutSlot(context, id + "slot", solid, part.slot);
    }

    // 4. Seat it, and mark any top and bottom, each pointing out of it
    addSeatMateConnector(context, id + "mateConnector", solid);
    if (part.top != undefined)
    {
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, part.top), X_DIRECTION, Z_DIRECTION),
                    "owner" : solid
                });
    }
    if (part.bottom != undefined)
    {
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, part.bottom), X_DIRECTION, -Z_DIRECTION),
                    "owner" : solid
                });
    }

    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    setFastenerProperties(context, solid, part);
}

/**
 * An outline's curves in `OUTLINE_PLANE`, closed: from each of its points to the next, a line, or an arc where the next
 * has a midpoint.
 */
export function outlineCurves(outline is array) returns array
{
    var curves = [];
    for (var i, point in outline)
    {
        const next = outline[(i + 1) % size(outline)];
        var curve = { "start" : outlinePoint(point[0], point[1]), "end" : outlinePoint(next[0], next[1]) };
        if (size(next) > 2)
        {
            curve.mid = outlinePoint(next[2], next[3]);
        }
        curves = append(curves, curve);
    }
    return curves;
}

/** A point of an outline, which its table gives as a diameter and a height, in inches. */
function outlinePoint(diameter is number, height is number) returns Vector
{
    return vector(diameter / 2, height) * inch;
}

/** Draws one of an outline's curves. */
function drawCurve(sketch is Sketch, curveId is string, curve is map)
{
    if (curve.mid == undefined)
    {
        skLineSegment(sketch, curveId, curve);
    }
    else
    {
        skArc(sketch, curveId, curve);
    }
}

/** Revolves an outline about the Z axis. */
function revolveOutline(context is Context, id is Id, outline is array) returns Query
{
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : OUTLINE_PLANE });
    for (var i, curve in outlineCurves(outline))
    {
        drawCurve(sketch, "curve" ~ i, curve);
    }
    skSolve(sketch);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(sketchId),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    return qCreatedBy(id + "revolve", EntityType.BODY);
}

/**
 * Cuts the slots between petals through all of them: each open at the rim, with a round end about `radius` from the axis.
 */
function cutPetals(context is Context, id is Id, discs is array, petals is map, bottom is ValueWithUnits)
{
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(0 * meter, 0 * meter, bottom), Z_DIRECTION) });
    const side = petals.slotWidth / 2;
    // Past the rim
    const outside = 2 * petals.radius;
    for (var i = 0; i < petals.count; i += 1)
    {
        const angle = i * 360 * degree / petals.count;
        const out = vector(cos(angle), sin(angle));
        const across = vector(-sin(angle), cos(angle));
        const left = petals.radius * out + side * across;
        const right = petals.radius * out - side * across;
        skArc(sketch, "end" ~ i, { "start" : left, "mid" : (petals.radius - side) * out, "end" : right });
        skPolyline(sketch, "slot" ~ i, { "points" : [left, outside * out + side * across, outside * out - side * across, right] });
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : -bottom
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : qUnion(discs),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Cuts a slot across the axis, from its bottom up to its top.
 */
function cutSlot(context is Context, id is Id, body is Query, slot is map)
{
    const reach = 1 * inch;
    fCuboid(context, id + "tool", {
                "corner1" : vector(-reach, -slot.width / 2, slot.bottom),
                "corner2" : vector(reach, slot.width / 2, slot.top)
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Makes a rod end's eye: cut from the body, turned with it, or a plate standing on it; then adds its ball, and bores that
 * through. The ball is one with the eye, as a bearing's races are.
 */
function shapeEye(context is Context, id is Id, body is Query, part is map)
{
    const eye = part.eye;
    const ball = part.ball;

    // 1. Cut the body to its flats, or its eye's faces, and stand any plate on it
    const flats = eye.bodyFlats == undefined ? eye.thickness : eye.bodyFlats;
    const reach = eye.center;
    for (var name, side in { "leftFlat" : -1, "rightFlat" : 1 })
    {
        fCuboid(context, id + name + "tool", {
                    "corner1" : vector(-reach, side * flats / 2, -reach),
                    "corner2" : vector(reach, side * reach, 2 * reach)
                });
        opBoolean(context, id + name + "cut", {
                    "tools" : qCreatedBy(id + name + "tool", EntityType.BODY),
                    "targets" : body,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
    }
    if (part.plate != undefined)
    {
        addPlate(context, id + "plate", body, part.plate, eye.thickness);
    }

    // 2. Add what of its ball stands out of each face, revolved about the eye's axis, and bore it through
    const axisOrigin = vector(0 * meter, 0 * meter, eye.center);
    var caps = [];
    for (var name, side in { "leftBall" : -1, "rightBall" : 1 })
    {
        const capId = id + name;
        const capSketch = newSketchOnPlane(context, capId + "sketch", { "sketchPlane" : EYE_PLANE });
        const cap = mapArray(ballCap(eye, ball), function(point is Vector)
            {
                return vector(side * point[0], eye.center + point[1]);
            });
        skPolyline(capSketch, "faces", { "points" : [cap[0], cap[3], cap[4], cap[2]] });
        skArc(capSketch, "ball", { "start" : cap[0], "mid" : cap[1], "end" : cap[2] });
        skSolve(capSketch);
        opRevolve(context, capId + "revolve", {
                    "entities" : qSketchRegion(capId + "sketch"),
                    "axis" : line(axisOrigin, Y_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        caps = append(caps, qCreatedBy(capId + "revolve", EntityType.BODY));
    }
    opBoolean(context, id + "join", {
                "tools" : qUnion(concatenateArrays([[body], caps])),
                "operationType" : BooleanOperationType.UNION
            });
    fCylinder(context, id + "bore", {
                "bottomCenter" : axisOrigin - ball.width * Y_DIRECTION,
                "topCenter" : axisOrigin + ball.width * Y_DIRECTION,
                "radius" : ball.bore / 2
            });
    opBoolean(context, id + "cutBore", {
                "tools" : qCreatedBy(id + "bore", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });

    // 3. Mark the joint it turns about
    opMateConnector(context, id + "mateConnector", {
                "coordSystem" : coordSystem(axisOrigin, X_DIRECTION, Y_DIRECTION),
                "owner" : body
            });
}

/**
 * What of a rod end's ball stands out of one face of its eye, as (distance from the eye's middle, distance from the
 * ball's axis): its arc's start, middle, and end, then its face's and its base's middles.
 */
export function ballCap(eye is map, ball is map) returns array
{
    const radius = ball.diameter / 2;
    const zero = 0 * meter;
    const base = eye.thickness / 2;
    const face = ball.width / 2;
    const start = vector(base, sqrt(radius ^ 2 - base ^ 2));
    const end = vector(face, sqrt(radius ^ 2 - face ^ 2));
    return [start, radius * normalize(start + end), end, vector(base, zero), vector(face, zero)];
}

/**
 * Stands a plate on a body, about the XZ plane: its outline, given as half of one, on both sides of the axis.
 */
function addPlate(context is Context, id is Id, body is Query, outline is array, thickness is ValueWithUnits)
{
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : OUTLINE_PLANE });
    for (var i, curve in outlineCurves(outline))
    {
        // Along the axis, inside it
        if (tolerantEquals(curve.start[0], 0 * meter) && tolerantEquals(curve.end[0], 0 * meter))
        {
            continue;
        }
        drawCurve(sketch, "right" ~ i, curve);
        const mirrored = { "start" : mirrorPoint(curve.start), "end" : mirrorPoint(curve.end) };
        drawCurve(sketch, "left" ~ i, curve.mid == undefined ? mirrored : mergeMaps(mirrored, { "mid" : mirrorPoint(curve.mid) }));
    }
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId),
                "direction" : Y_DIRECTION,
                "startBound" : BoundingType.BLIND,
                "startDepth" : thickness / 2,
                "endBound" : BoundingType.BLIND,
                "endDepth" : thickness / 2
            });
    opBoolean(context, id + "join", {
                "tools" : qUnion([body, qCreatedBy(id + "extrude", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });
}

/** A point of a sketch, across its axis. */
function mirrorPoint(point is Vector) returns Vector
{
    return vector(-point[0], point[1]);
}
