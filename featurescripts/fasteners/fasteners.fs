FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/cosmeticThreadUtils.fs", version : "2960.0");
import(path : "onshape/std/externalThread.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/sketchData.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "fasteners/fastenerTables.gen.fs", version : "");

/**
 * FRCDesign's library fasteners: its screws, washers, nuts, retainers, rivets, and shoulder screws, generated for FRCDesignApp, FRC's imperial and FTC's
 * metric. Each is made in a Part Studio of its own, whose configuration sets every parameter and offers only what's
 * made (see fastenerTables.ts), FRC's and FTC's studios each their own sizes, so these dialogs are rarely seen: each
 * is a flat list of enums, with no conditions, which the configuration filters.
 *
 * Each part is built along the Z axis, with one mate connector at the origin pointing out of the hole: where it seats
 * against the part or washer it sits on. Screws and nuts are threaded as std's External thread and Hole features thread
 * them: cosmetically, with the same hole attributes.
 */

// Proportions of McMaster-Carr's models, of the head's or shank's diameter
const TIP_CHAMFER = 0.07;
const SOCKET_HEAD_CHAMFER = 0.021;
const BUTTON_HEAD_SIDE = 0.041;
const FLAT_HEAD_BAND = 0.006;
// A button head's flat top, of its socket's size
const BUTTON_HEAD_TOP = 1.4;
// Nuts' and hex heads' chamfers, from the circle across their flats, as McMaster-Carr and REV model them
const NUT_CHAMFER_ANGLE = 30 * degree;
const NYLOCK_CHAMFER_ANGLE = 25 * degree;
// How far a nylock's nylon insert sits below the top of its dome
export const NYLON_RECESS = 0.009 * inch;
// The neck between a shoulder and its thread, in threads
const SHOULDER_NECK = 1.3;

annotation { "Feature Type Name" : "Screw",
        "Feature Type Description" : "A standard screw." ~ CREDIT }
export const fastenerScrew = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        vendorPredicate(definition);

        sizePredicate(definition);

        annotation { "Name" : "Head", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.head is ScrewHead;

        annotation { "Name" : "Finish", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.finish is ScrewFinish;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is ScrewLength;

        annotation { "Name" : "Fully threaded", "Default" : false, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.fullyThreaded is boolean;
    }
    {
        const choices = resolveChoices(SCREWS, DROPPED_SCREWS, definition, ["vendor", "size", "head", "finish", "length"]);
        if (choices.unmade == "length")
        {
            throw regenError("Selected vendor does not make this screw, change the length.", ["length"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this screw in this finish, change the finish.", ["finish"]);
        }
        definition = choices.definition;
        const threads = choices.made;
        // The configuration hides Fully threaded where a length is sold one way, and a hidden input keeps its last value
        const chosen = definition.fullyThreaded && threads.fullThread != undefined;
        const stock = chosen ? threads.fullThread : threads.standard;
        // Where a vendor says a length is threaded its whole length, it is, whatever its head's standard
        const fullThread = chosen || stock.fullyThreaded != undefined;
        const size = FASTENER_SIZES[definition.size];
        const head = SCREW_HEADS[definition.size][definition.head];
        const length = SCREW_LENGTHS[definition.length];
        const isHex = isHexHead(definition.head);

        // 1. Revolve the screw's profile: its head above the origin, or a flat head's below it, and its shank down to its
        // chamfered tip; a hex head's shank alone, its head extruded on top
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        skNamedPolygon(sketch, screwProfile(size, head, definition.head, length.length), screwEdges(definition.head));
        if (definition.head == ScrewHead.BUTTON)
        {
            skArc(sketch, "dome", buttonDome(head));
        }
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        if (isHex)
        {
            addHexHead(context, id + "head", qCreatedBy(id + "revolve", EntityType.BODY), head);
        }
        // The revolve, or for a hex head the one solid it and the head were joined into; not the socket's cutter
        const screw = qBodyType(qUnion([qCreatedBy(id + "revolve", EntityType.BODY), qCreatedBy(id + "head", EntityType.BODY)]),
            BodyType.SOLID);

        // 2. Cut its hex socket down from the top of its head; a hex head has none
        if (!isHex)
        {
            const top = definition.head == ScrewHead.FLAT ? 0 * meter : head.headHeight;
            addSocket(context, id + "socket", screw, head.socketSize, top, socketDepth(size, head, definition.head));
        }

        // 3. Thread its shank up from its tip
        addScrewThread(context, id + "thread", screw, size, length.length,
            threadLength(size, head, definition.head, length.length, true),
            threadLength(size, head, definition.head, length.length, fullThread));

        // 4. Seat it, under its head
        addSeatMateConnector(context, id + "mateConnector", screw);

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setFastenerProperties(context, screw, stock);
    });

/**
 * Cuts a screw's hex socket, `socketSize` across its flats, down from the top of its head.
 */
export function addSocket(context is Context, socketId is Id, screw is Query, socketSize is ValueWithUnits, top is ValueWithUnits,
    depth is ValueWithUnits)
{
    const socketSketch = newSketchOnPlane(context, socketId + "sketch", {
                "sketchPlane" : plane(vector(0 * meter, 0 * meter, top), Z_DIRECTION)
            });
    skRegularPolygon(socketSketch, "hex", {
                "center" : vector(0, 0) * meter,
                "firstVertex" : vector(socketSize / sqrt(3), 0 * meter),
                "sides" : 6
            });
    skSolve(socketSketch);
    opExtrude(context, socketId + "extrude", {
                "entities" : qSketchRegion(socketId + "sketch"),
                "direction" : -Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    opBoolean(context, socketId + "cut", {
                "tools" : qCreatedBy(socketId + "extrude", EntityType.BODY),
                "targets" : screw,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

export function isHexHead(headType is ScrewHead) returns boolean
{
    return headType == ScrewHead.HEX;
}

/**
 * A hex head on a screw's shank, from the origin up: its hex, chamfered on top as a nut is.
 */
function addHexHead(context is Context, id is Id, shank is Query, head is map)
{
    const flat = head.acrossFlats / 2;
    const sketchId = id + "hex";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : XY_PLANE });
    skRegularPolygon(sketch, "hex", {
                "center" : vector(0, 0) * meter,
                "firstVertex" : vector(flat * 2 / sqrt(3), 0 * meter),
                "sides" : 6
            });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : head.headHeight
            });

    const profileId = id + "chamfer";
    const profile = newSketchOnPlane(context, profileId, { "sketchPlane" : PROFILE_PLANE });
    skNamedPolygon(profile, hexHeadProfile(head), ["bottom", "side", "chamfer", "top", "axis"]);
    skSolve(profile);
    opRevolve(context, id + "revolve", {
                "entities" : qSketchRegion(profileId),
                "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                "angleForward" : 2 * PI * radian
            });
    opBoolean(context, id + "intersect", {
                "tools" : qUnion([qCreatedBy(id + "extrude", EntityType.BODY), qCreatedBy(id + "revolve", EntityType.BODY)]),
                "operationType" : BooleanOperationType.INTERSECTION
            });
    opBoolean(context, id + "union", {
                "tools" : qUnion([shank, qCreatedBy(id + "intersect", EntityType.BODY)]),
                "operationType" : BooleanOperationType.UNION
            });
    cleanup(context, id + "deleteSketches", qUnion([qCreatedBy(sketchId, EntityType.BODY), qCreatedBy(profileId, EntityType.BODY)]));
}

/**
 * The solid a hex head's chamfered within, revolved: up from the origin past its corners, in at its chamfer's angle to
 * the circle across its flats at its top, and back down the axis.
 */
export function hexHeadProfile(head is map) returns array
{
    const zero = 0 * meter;
    const flat = head.acrossFlats / 2;
    const outer = 1.05 * flat * 2 / sqrt(3);
    const rise = (outer - flat) * tan(NUT_CHAMFER_ANGLE);
    return [vector(zero, zero), vector(outer, zero), vector(outer, head.headHeight - rise), vector(flat, head.headHeight),
            vector(zero, head.headHeight), vector(zero, zero)];
}

/**
 * A washer, from its bottom face at the origin up.
 */
annotation { "Feature Type Name" : "Washer",
        "Feature Type Description" : "A washer." ~ CREDIT }
export const fastenerWasher = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        vendorPredicate(definition);

        sizePredicate(definition);

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.washerType is WasherType;

        annotation { "Name" : "Finish", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.finish is WasherFinish;
    }
    {
        const choices = resolveChoices(WASHERS, {}, definition, ["vendor", "size", "washerType", "finish"]);
        if (choices.unmade == "finish")
        {
            throw regenError("Selected vendor does not make this washer in this finish, change the finish.", ["finish"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this washer, change the type.", ["washerType"]);
        }
        const washer = choices.made;

        const sketchId = id + "sketch";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : XY_PLANE });
        skCircle(sketch, "outer", { "center" : vector(0, 0) * meter, "radius" : washer.outerDiameter / 2 });
        skCircle(sketch, "inner", { "center" : vector(0, 0) * meter, "radius" : washer.innerDiameter / 2 });
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(sketchId, true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : washer.thickness
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        // What sits on the washer, a screw or nut, is fastened here. Out of its top face, as a connector on a circular edge of it
        // points, so a part fastened here sits as it would on a hole's edge
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN + washer.thickness * Z_DIRECTION, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(sketchId, EntityType.BODY));
        setFastenerProperties(context, body, washer);
    });

/**
 * A nut, from its bearing face at the origin up.
 */
annotation { "Feature Type Name" : "Nut",
        "Feature Type Description" : "A nut." ~ CREDIT }
export const fastenerNut = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        vendorPredicate(definition);

        sizePredicate(definition);

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.nutType is NutType;

        annotation { "Name" : "Finish", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.finish is NutFinish;
    }
    {
        const choices = resolveChoices(NUTS, DROPPED_NUTS, definition, ["vendor", "size", "nutType", "finish"]);
        if (choices.unmade == "finish")
        {
            throw regenError("Selected vendor does not make this nut in this finish, change the finish.", ["finish"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this nut, change the type.", ["nutType"]);
        }
        definition = choices.definition;
        const nut = choices.made;
        const size = FASTENER_SIZES[definition.size];
        const isNylock = isNylockType(definition.nutType);

        // 1. Extrude its hex or square
        const sketchId = id + "sketch";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : XY_PLANE });
        if (definition.nutType == NutType.SQUARE)
        {
            skRectangle(sketch, "square", {
                        "firstCorner" : vector(-nut.acrossFlats / 2, -nut.acrossFlats / 2),
                        "secondCorner" : vector(nut.acrossFlats / 2, nut.acrossFlats / 2)
                    });
        }
        else
        {
            skRegularPolygon(sketch, "hex", {
                        "center" : vector(0, 0) * meter,
                        "firstVertex" : vector(nut.acrossFlats / sqrt(3), 0 * meter),
                        "sides" : 6
                    });
        }
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(sketchId),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : nut.height
                });

        // 2. Keep what's inside its profile, revolved: its bore, chamfers, and a nylock's dome and insert
        const profileId = id + "profile";
        const profileSketch = newSketchOnPlane(context, profileId, { "sketchPlane" : PROFILE_PLANE });
        skNamedPolygon(profileSketch, nutProfile(size, nut, definition.nutType), nutEdges(definition.nutType));
        if (isNylock)
        {
            skArc(profileSketch, "dome", nylockDome(nut));
        }
        skSolve(profileSketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(profileId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        opBoolean(context, id + "intersect", {
                    "tools" : qUnion([qCreatedBy(id + "extrude", EntityType.BODY), qCreatedBy(id + "revolve", EntityType.BODY)]),
                    "operationType" : BooleanOperationType.INTERSECTION
                });
        // The intersection is a new body, as std's own intersections find it
        const body = qCreatedBy(id + "intersect", EntityType.BODY);

        // 3. Tap its bore, up to a nylock's insert, and seat it
        addNutThread(context, id + "thread", body, size, isNylock ? nut.height - NYLON_RECESS : nut.height);
        addSeatMateConnector(context, id + "mateConnector", body);

        cleanup(context, id + "deleteSketches", qUnion([qCreatedBy(sketchId, EntityType.BODY), qCreatedBy(profileId, EntityType.BODY)]));
        setFastenerProperties(context, body, nut);
        if (isNylock)
        {
            const nylon = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE)
                ->qContainsPoint(vector((size.tapDrillDiameter + nut.insertDiameter) / 4, 0 * meter, nut.height - NYLON_RECESS));
            setProperty(context, { "entities" : nylon, "propertyType" : PropertyType.APPEARANCE, "value" : WHITE });
        }
    });

/**
 * A retainer, an e-clip or a retaining ring, from its bottom face at the origin up, opening along X.
 */
annotation { "Feature Type Name" : "Retention ring",
        "Feature Type Description" : "An e-clip or retaining ring." ~ CREDIT }
export const fastenerRetainer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is RetainerVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.retainerType is RetainerType;

        annotation { "Name" : "Shaft size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is RetainerSize;
    }
    {
        const choices = resolveChoices(RETAINERS, DROPPED_RETAINERS, definition, ["vendor", "retainerType", "size"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this retention ring for this shaft, change the shaft size.", ["size"]);
        }
        const retainer = choices.made;
        const isRing = choices.definition.retainerType == RetainerType.RETAINING_RING;

        // 1. Extrude its profile, and a ring's holes
        const sketchId = id + "sketch";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : XY_PLANE });
        for (var index, curve in isRing ? retainingRingProfile(retainer) : eClipProfile(retainer))
        {
            if (curve.mid == undefined)
            {
                skLineSegment(sketch, "line" ~ index, curve);
            }
            else
            {
                skArc(sketch, "arc" ~ index, curve);
            }
        }
        if (isRing)
        {
            const hole = retainingRingHole(retainer);
            skCircle(sketch, "hole", { "center" : hole, "radius" : retainer.holeDiameter / 2 });
            skCircle(sketch, "mirroredHole", { "center" : mirrorPoint(hole), "radius" : retainer.holeDiameter / 2 });
        }
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(sketchId, true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : retainer.thickness
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        // 2. Seat it on either face, as a washer is
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN + retainer.thickness * Z_DIRECTION, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(sketchId, EntityType.BODY));
        setFastenerProperties(context, body, retainer);
    });

/**
 * A blind rivet, as it's put in: a dome head above the origin, or a countersunk head's top at it, its body below, and the
 * recess its mandrel breaks off in down its head. Its body is as long as it's sold, unset: its longest grip and the tail
 * that's pulled up to set it, from under a dome head or from a countersunk head's top.
 */
annotation { "Feature Type Name" : "Rivet",
        "Feature Type Description" : "A blind rivet." ~ CREDIT }
export const fastenerRivet = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is RivetVendor;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is RivetSize;

        annotation { "Name" : "Head", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.rivetHead is RivetHead;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is RivetMaterial;

        annotation { "Name" : "Grip", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.grip is RivetGrip;
    }
    {
        const choices = resolveChoices(RIVETS, {}, definition, ["vendor", "size", "rivetHead", "material", "grip"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this rivet, change the grip.", ["grip"]);
        }
        const rivet = choices.made;
        const size = RIVET_SIZES[choices.definition.size];

        // 1. Revolve its section
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        if (choices.definition.rivetHead == RivetHead.COUNTERSUNK)
        {
            skNamedPolygon(sketch, countersunkRivetProfile(size, rivet.length),
                ["headCone", "body", "tailChamfer", "tail", "axis", "recess", "recessWall", "headTop"]);
        }
        else
        {
            skNamedPolygon(sketch, rivetProfile(size, rivet.length),
                ["headSide", "underHead", "body", "tailChamfer", "tail", "axis", "recess", "recessWall"]);
            skArc(sketch, "dome", rivetDome(size));
        }
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        const body = qCreatedBy(id + "revolve", EntityType.BODY);

        // 2. Seat it, under a dome head or at a countersunk head's top
        addSeatMateConnector(context, id + "mateConnector", body);

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setFastenerProperties(context, body, rivet);
    });

/**
 * A shoulder screw, its head above the origin and its shoulder below, then its thread past a neck.
 */
annotation { "Feature Type Name" : "Shoulder screw",
        "Feature Type Description" : "A shoulder screw." ~ CREDIT }
export const fastenerShoulderScrew = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShoulderScrewVendor;

        annotation { "Name" : "Shoulder diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.shoulderDiameter is ShoulderDiameter;

        annotation { "Name" : "Head profile", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.headProfile is HeadProfile;

        annotation { "Name" : "Thread", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.thread is ShoulderThread;

        annotation { "Name" : "Shoulder length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.shoulderLength is ShoulderLength;
    }
    {
        const choices = resolveChoices(SHOULDER_SCREWS, {}, definition,
            ["vendor", "shoulderDiameter", "headProfile", "thread", "shoulderLength"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this shoulder screw, change the shoulder length.", ["shoulderLength"]);
        }
        definition = choices.definition;
        const stock = choices.made;
        const diameter = SHOULDER_DIAMETERS[definition.shoulderDiameter];
        const head = SHOULDER_HEADS[definition.shoulderDiameter][definition.headProfile];
        const thread = SHOULDER_THREADS[definition.thread];
        const length = SHOULDER_LENGTHS[definition.shoulderLength];

        // 1. Revolve its profile, and cut its socket down from the top of its head
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        skNamedPolygon(sketch, shoulderScrewProfile(diameter, head, thread, length, stock.threadLength), [
                    "headTop", "headChamfer", "headSide", "underHead", "shoulder", "shoulderEnd", "neck", "threadStart", "thread",
                    "tipChamfer", "tip", "axis"
                ]);
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        const screw = qCreatedBy(id + "revolve", EntityType.BODY);
        addSocket(context, id + "socket", screw, head.socketSize, head.headHeight, head.socketDepth);

        // 2. Thread it from its tip up to its neck
        const shank = stock.threadLength - neckLength(thread);
        addScrewThread(context, id + "thread", screw, thread, length + stock.threadLength, shank, shank);

        // 3. Seat it under its head, and mark its shoulder's end, each pointing out of it
        addSeatMateConnector(context, id + "mateConnector", screw);
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -length), X_DIRECTION, -Z_DIRECTION),
                    "owner" : screw
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setFastenerProperties(context, screw, stock);
    });

/**
 * How long the neck between a shoulder and its thread is.
 */
export function neckLength(thread is map) returns ValueWithUnits
{
    return SHOULDER_NECK * thread.threadPitch;
}

/**
 * A shoulder screw's closed profile in `PROFILE_PLANE`: from its head's top on the axis, down its head and shoulder, in at
 * its neck to its thread's minor diameter, and down its thread to its chamfered tip.
 */
export function shoulderScrewProfile(diameter is ValueWithUnits, head is map, thread is map, length is ValueWithUnits,
    threadLength is ValueWithUnits) returns array
{
    const zero = 0 * meter;
    const headRadius = head.headDiameter / 2;
    const headChamfer = SOCKET_HEAD_CHAMFER * head.headDiameter;
    const threadRadius = thread.majorDiameter / 2;
    const neckRadius = thread.minorDiameter / 2;
    const neckEnd = -length - neckLength(thread);
    const tip = -length - threadLength;
    const chamfer = tipChamfer(thread);
    return [
            vector(zero, head.headHeight),
            vector(headRadius - headChamfer, head.headHeight),
            vector(headRadius, head.headHeight - headChamfer),
            vector(headRadius, zero),
            vector(diameter / 2, zero),
            vector(diameter / 2, -length),
            vector(neckRadius, -length),
            vector(neckRadius, neckEnd),
            vector(threadRadius, neckEnd),
            vector(threadRadius, tip + chamfer),
            vector(threadRadius - chamfer, tip),
            vector(zero, tip),
            vector(zero, head.headHeight)
        ];
}

predicate vendorPredicate(definition is map)
{
    annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.vendor is FastenerVendor;
}

predicate sizePredicate(definition is map)
{
    annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.size is FastenerSize;
}

/**
 * `definition` with each of `parameters`, a level of `entries` each, set to the option it stands for (see `resolve`),
 * and what they make (`made`); or the first parameter nothing is made in (`unmade`). Refuses a part in `dropped`, laid
 * out as `entries` are: one its vendor no longer sells.
 */
export function resolveChoices(entries is map, dropped is map, definition is map, parameters is array) returns map
{
    var level = entries;
    var droppedLevel = dropped;
    for (var parameter in parameters)
    {
        const option = resolve(mergeMaps(droppedLevel, level), definition[parameter]);
        if (option == undefined)
        {
            return { "unmade" : parameter };
        }
        definition[parameter] = option;
        level = level[option] == undefined ? {} : level[option];
        droppedLevel = droppedLevel[option] == undefined ? {} : droppedLevel[option];
    }
    if (droppedLevel is boolean)
    {
        throw regenError("Selected vendor no longer sells this part, change the vendor.", ["vendor"]);
    }
    return { "definition" : definition, "made" : level };
}

/**
 * The option of `entries` an input holding `value` stands for: `value` where it's made, or else the one option made.
 * The configuration hides an input where only one of its options is made, and a hidden input keeps whatever it was last
 * set to. The tables hold both part sets, but a size holds one of its own set's, the only ones its studio offers, so it
 * stands for one of those.
 */
export function resolve(entries is map, value)
{
    if (entries[value] != undefined)
    {
        return value;
    }
    var only;
    for (var entry in entries)
    {
        if ((value is FastenerSize && FASTENER_SIZES[entry.key].metric != FASTENER_SIZES[value].metric) ||
            (value is RetainerSize && RETAINER_SIZES[entry.key].metric != RETAINER_SIZES[value].metric))
        {
            continue;
        }
        if (only != undefined)
        {
            return undefined;
        }
        only = entry.key;
    }
    return only;
}

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);


function isNylockType(nutType is NutType) returns boolean
{
    return nutType == NutType.NYLOCK || nutType == NutType.THIN_NYLOCK;
}

/**
 * Where a nut's chamfers and a nylock's dome start: just inside its flats. A cone starting right at them would touch
 * each flat at a single point, which the kernel its thumbnails and STEP files are modeled on (brepkit) can't intersect.
 */
function chamferStart(nut is map) returns ValueWithUnits
{
    return 0.999 * nut.acrossFlats / 2;
}

/**
 * A nut's profile, which it's the revolve of within its hex or square: up its bore from its bearing face, and back down
 * its chamfers, both of a hex's ends, a square's top only. A nylock's runs from its dome's top (see `nylockDome`) down
 * into its insert's recess and back to the dome's start, which the dome closes; any other's closes on itself.
 */
export function nutProfile(size is map, nut is map, nutType is NutType) returns array
{
    const zero = 0 * meter;
    const bore = size.tapDrillDiameter / 2;
    const flat = chamferStart(nut);
    const isSquare = nutType == NutType.SQUARE;
    const isNylock = isNylockType(nutType);
    // Past the corners, where a chamfer's line leaves the nut
    const outer = 1.05 * flat * (isSquare ? sqrt(2) : 2 / sqrt(3));
    const rise = (outer - flat) * tan(isNylock ? NYLOCK_CHAMFER_ANGLE : NUT_CHAMFER_ANGLE);
    const bottom = isSquare ? [vector(bore, zero), vector(outer, zero)] : [vector(bore, zero), vector(flat, zero), vector(outer, rise)];
    if (!isNylock)
    {
        return concatenateArrays([
                    bottom,
                    [vector(outer, nut.height - rise), vector(flat, nut.height), vector(bore, nut.height), vector(bore, zero)]
                ]);
    }
    const top = nut.height - NYLON_RECESS;
    return concatenateArrays([
                [vector(flat - (nut.height - nut.hexHeight), nut.height), vector(nut.insertDiameter / 2, nut.height),
                    vector(nut.insertDiameter / 2, top), vector(bore, top)],
                bottom,
                [vector(outer, nut.hexHeight - rise), vector(flat, nut.hexHeight)]
            ]);
}

/** What each of `nutProfile`'s edges is. */
function nutEdges(nutType is NutType) returns array
{
    if (isNylockType(nutType))
    {
        return ["top", "insertWall", "insert", "bore", "bottom", "bottomChamfer", "side", "topChamfer"];
    }
    return concatenateArrays([["bottom"], nutType == NutType.SQUARE ? [] : ["bottomChamfer"], ["side", "topChamfer", "top", "bore"]]);
}

/**
 * A nylock's dome, from the top of its hex across its flats up to its flat top: a quarter circle as tall as the nut is
 * above its hex.
 */
export function nylockDome(nut is map) returns map
{
    const flat = chamferStart(nut);
    const radius = nut.height - nut.hexHeight;
    const center = vector(flat - radius, nut.hexHeight);
    return {
            "start" : vector(flat, nut.hexHeight),
            "mid" : center + radius * vector(cos(45 * degree), sin(45 * degree)),
            "end" : vector(flat - radius, nut.height)
        };
}

/**
 * An e-clip's outline: its lines and arcs, opening along X and symmetric about it.
 */
export function eClipProfile(clip is map) returns array
{
    const outer = clip.outerDiameter / 2;
    const inner = clip.innerDiameter / 2;
    const pocket = clip.pocketDiameter / 2;
    const fillet = clip.filletRadius;
    const prongFillet = clip.prongFilletRadius;
    const endFillet = clip.endFilletRadius == undefined ? fillet : clip.endFilletRadius;

    // Above the X axis, the sides of its middle prong, its end prong, and its opening, each from the shaft out
    const center = vector(0, 0) * meter;
    const prong = { "origin" : center, "direction" : unitVector(180 * degree - clip.prongAngle) };
    const wall = { "origin" : center, "direction" : unitVector(90 * degree - clip.pocketAngle) };
    const corner = inner * vector(sqrt(1 - clip.opening ^ 2), clip.opening);
    const opening = { "origin" : corner, "direction" : unitVector(clip.openingAngle) };

    // Fillets from each side to the circle it meets: inside the pocket and the rim, and outside the shaft
    const prongTip = filletToCircle(prong, true, inner, prongFillet, false);
    const prongRoot = filletToCircle(prong, false, pocket, fillet, true);
    const wallRoot = filletToCircle(wall, true, pocket, fillet, true);
    const wallTip = filletToCircle(wall, false, inner, prongFillet, false);
    const openingTip = filletToCircle(opening, true, inner, prongFillet, false);
    const end = filletToCircle(opening, true, outer, endFillet, true);

    var half = [
        prongRoot,
        wallRoot,
        end,
        { "start" : prongTip.start, "end" : prongRoot.start },
        arcAboutCenter(prongRoot.end, wallRoot.end),
        { "start" : wallRoot.start, "end" : wallTip.start },
        arcAboutCenter(wallTip.end, openingTip.end),
        { "start" : openingTip.start, "end" : end.start }
    ];
    if (prongFillet > TOLERANCE.zeroLength * meter)
    {
        half = concatenateArrays([half, [prongTip, wallTip, openingTip]]);
    }
    return concatenateArrays([
                half,
                mapArray(half, function(curve)
                    {
                        return mirrorCurve(curve);
                    }),
                [
                    { "start" : prongTip.end, "mid" : vector(-inner, 0 * meter), "end" : mirrorPoint(prongTip.end) },
                    { "start" : end.end, "mid" : vector(-outer, 0 * meter), "end" : mirrorPoint(end.end) }
                ]
            ]);
}

/**
 * A retaining ring's outline, without its holes: its lines and arcs, its gap along X and symmetric about it.
 */
export function retainingRingProfile(ring is map) returns array
{
    const inner = ring.innerDiameter / 2;
    const outer = ring.outerDiameter / 2;
    const rimCenter = vector(-ring.rimOffset, 0 * meter);

    // The lug above the X axis: up the gap, out along its top to its corner, and back down its outer side to the rim
    const gap = unitVector(ring.gapAngle);
    const top = unitVector(ring.gapAngle + 90 * degree);
    const side = unitVector(180 * degree - ring.lugAngle);
    const corner = ring.lugRadius * gap + ring.lugWidth * top;

    const setback = ring.filletRadius * tan((90 * degree - ring.gapAngle - ring.lugAngle) / 2);
    const cornerStart = corner - setback * top;
    const cornerEnd = corner + setback * side;
    const cornerCenter = cornerStart - ring.filletRadius * gap;
    const cornerFillet = {
            "start" : cornerStart,
            "mid" : cornerCenter + ring.filletRadius * normalize(cornerStart + cornerEnd - 2 * cornerCenter),
            "end" : cornerEnd
        };
    // About the rim's center, outward along the side
    const root = filletToCircle({ "origin" : corner - rimCenter, "direction" : -side }, true, outer, ring.filletRadius, false);
    const rootFillet = { "start" : root.start + rimCenter, "mid" : root.mid + rimCenter, "end" : root.end + rimCenter };

    const half = [
            { "start" : inner * gap, "end" : ring.lugRadius * gap },
            { "start" : ring.lugRadius * gap, "end" : cornerStart },
            cornerFillet,
            { "start" : cornerEnd, "end" : rootFillet.start },
            rootFillet
        ];
    return concatenateArrays([
                half,
                mapArray(half, function(curve)
                    {
                        return mirrorCurve(curve);
                    }),
                [
                    { "start" : inner * gap, "mid" : vector(-inner, 0 * meter), "end" : mirrorPoint(inner * gap) },
                    { "start" : rootFillet.end, "mid" : rimCenter - vector(outer, 0 * meter), "end" : mirrorPoint(rootFillet.end) }
                ]
            ]);
}

/**
 * The center of a retaining ring's hole above the X axis, in the middle of its lug.
 */
export function retainingRingHole(ring is map) returns Vector
{
    return (ring.innerDiameter / 2 + ring.lugRadius) / 2 * unitVector(ring.gapAngle) +
        ring.lugWidth / 2 * unitVector(ring.gapAngle + 90 * degree);
}

function unitVector(angle is ValueWithUnits) returns Vector
{
    return vector(cos(angle), sin(angle));
}

/**
 * The fillet from a line (`side`) to a circle about the origin: an arc on the line's left or right, inside the circle or
 * outside it. A fillet of no radius is where they meet.
 */
export function filletToCircle(side is map, isLeft is boolean, circleRadius is ValueWithUnits, radius is ValueWithUnits,
    isInside is boolean) returns map
{
    const normal = (isLeft ? 1 : -1) * vector(-side.direction[1], side.direction[0]);
    // Its center is `radius` from the line, and from the circle
    const offset = side.origin + radius * normal;
    const distance = isInside ? circleRadius - radius : circleRadius + radius;
    const along = dot(offset, side.direction);
    const center = offset + (sqrt(along ^ 2 - squaredNorm(offset) + distance ^ 2) - along) * side.direction;
    const outward = normalize(center);
    return {
            "start" : center - radius * normal,
            "mid" : center + radius * normalize((isInside ? outward : -outward) - normal),
            "end" : circleRadius * outward
        };
}

/**
 * The shorter arc about the origin between two points on it.
 */
function arcAboutCenter(start is Vector, end is Vector) returns map
{
    return { "start" : start, "mid" : norm(start) * normalize(start + end), "end" : end };
}

function mirrorPoint(point is Vector) returns Vector
{
    return vector(point[0], -point[1]);
}

function mirrorCurve(curve is map) returns map
{
    for (var key, point in curve)
    {
        curve[key] = mirrorPoint(point);
    }
    return curve;
}

/**
 * A mate connector at the origin, pointing up: fastened to an edge, the part sits on it.
 */
export function addSeatMateConnector(context is Context, id is Id, owner is Query)
{
    opMateConnector(context, id, {
                "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                "owner" : owner
            });
}

/**
 * How far a flat head's cone goes into its countersink: from its diameter down to the shank's at its countersink angle.
 */
export function flatHeadHeight(size is map, head is map) returns ValueWithUnits
{
    return (head.headDiameter - size.majorDiameter) / 2 / tan(head.countersinkAngle / 2);
}

/**
 * How far a flat head goes below its top: its band, then its cone.
 */
export function flatHeadDepth(size is map, head is map) returns ValueWithUnits
{
    return FLAT_HEAD_BAND * head.headDiameter + flatHeadHeight(size, head);
}

export function tipChamfer(size is map) returns ValueWithUnits
{
    return TIP_CHAMFER * size.majorDiameter;
}

export function socketDepth(size is map, head is map, headType is ScrewHead) returns ValueWithUnits
{
    if (head.socketDepth != undefined)
    {
        return head.socketDepth;
    }
    if (headType == ScrewHead.FLAT)
    {
        return 0.46 * flatHeadHeight(size, head);
    }
    return (headType == ScrewHead.BUTTON ? 0.45 : 0.5) * head.headHeight;
}

/**
 * How far a screw's threads run up from its tip: to its head, but for a standard socket head's, which stop 2D plus its
 * size's allowance up (1/2 in by ASTM A574, 12 mm by ISO 4762).
 */
export function threadLength(size is map, head is map, headType is ScrewHead, length is ValueWithUnits, fullThread is boolean) returns ValueWithUnits
{
    const shank = headType == ScrewHead.FLAT ? length - flatHeadDepth(size, head) : length;
    if (headType != ScrewHead.SOCKET || fullThread)
    {
        return shank;
    }
    return min(shank, 2 * size.majorDiameter + size.threadAllowance);
}

/**
 * A screw's profile in `PROFILE_PLANE`: (radius, height) points around it, through its axis. A socket or flat head's
 * closes on itself; a button head's runs from the top of its side to the edge of its flat top, which `buttonDome`
 * joins.
 */
export function screwProfile(size is map, head is map, headType is ScrewHead, length is ValueWithUnits) returns array
{
    const radius = size.majorDiameter / 2;
    const headRadius = head.headDiameter / 2;
    const tip = tipChamfer(size);
    const zero = 0 * meter;
    const shank = [vector(radius, -length + tip), vector(radius - tip, -length), vector(zero, -length)];
    if (isHexHead(headType))
    {
        // Its head is extruded onto the top of its shank
        return concatenateArrays([[vector(zero, zero), vector(radius, zero)], shank, [vector(zero, zero)]]);
    }
    if (headType == ScrewHead.FLAT)
    {
        // A flat head's length is from its top, which sits flush with the part
        const band = FLAT_HEAD_BAND * head.headDiameter;
        return concatenateArrays([
                    [vector(zero, zero), vector(headRadius, zero), vector(headRadius, -band), vector(radius, -flatHeadDepth(size, head))],
                    shank,
                    [vector(zero, zero)]
                ]);
    }
    const underHead = [vector(headRadius, zero), vector(radius, zero)];
    if (headType == ScrewHead.BUTTON)
    {
        return concatenateArrays([
                    [vector(headRadius, buttonSideHeight(head))],
                    underHead,
                    shank,
                    [vector(zero, head.headHeight), vector(buttonTopRadius(head), head.headHeight)]
                ]);
    }
    const chamfer = SOCKET_HEAD_CHAMFER * head.headDiameter;
    return concatenateArrays([
                [vector(zero, head.headHeight), vector(headRadius - chamfer, head.headHeight), vector(headRadius, head.headHeight - chamfer)],
                underHead,
                shank,
                [vector(zero, head.headHeight)]
            ]);
}

/** What each of `screwProfile`'s edges is. */
function screwEdges(headType is ScrewHead) returns array
{
    const shank = ["shank", "tipChamfer", "tip", "axis"];
    if (isHexHead(headType))
    {
        return concatenateArrays([["shankTop"], shank]);
    }
    if (headType == ScrewHead.FLAT)
    {
        return concatenateArrays([["headTop", "headSide", "headCone"], shank]);
    }
    if (headType == ScrewHead.BUTTON)
    {
        return concatenateArrays([["headSide", "underHead"], shank, ["headTop"]]);
    }
    return concatenateArrays([["headTop", "headChamfer", "headSide", "underHead"], shank]);
}

function buttonSideHeight(head is map) returns ValueWithUnits
{
    return BUTTON_HEAD_SIDE * head.headDiameter;
}

function buttonTopRadius(head is map) returns ValueWithUnits
{
    return BUTTON_HEAD_TOP * head.socketSize / 2;
}

/**
 * A button head's dome: an arc centered on the axis, from the top of the head's side to the edge of its flat top.
 */
export function buttonDome(head is map) returns map
{
    const side = vector(head.headDiameter / 2, buttonSideHeight(head));
    const top = vector(buttonTopRadius(head), head.headHeight);
    // The center's height, equally far from both
    const height = (squaredNorm(top) - squaredNorm(side)) / (2 * (top[1] - side[1]));
    const center = vector(0 * meter, height);
    const radius = norm(side - center);
    const middle = center + radius * normalize(normalize(side - center) + normalize(top - center));
    return { "start" : side, "mid" : middle, "end" : top };
}

/**
 * Threads a screw's shank from the edge above its tip chamfer, as std's External thread does: its hole attribute on the
 * shank and that edge, and on the chamfer as its chamfer, and a cosmetic thread on the shank.
 *
 * @param length : How far its tip is below the origin.
 * @param shankLength : How far its shank runs up from its tip.
 * @param threadedLength : How far its threads do.
 */
export function addScrewThread(context is Context, id is Id, screw is Query, size is map, length is ValueWithUnits,
    shankLength is ValueWithUnits, threadedLength is ValueWithUnits)
{
    const radius = size.majorDiameter / 2;
    const tip = tipChamfer(size);
    const start = vector(0 * meter, 0 * meter, -length + tip);
    const shaft = shankLength - tip;
    const threaded = threadedLength - tip;
    const faces = qOwnedByBody(screw, EntityType.FACE);
    const shank = faces->qGeometry(GeometryType.CYLINDER)->qContainsPoint(start + vector(radius, 0 * meter, shaft / 2));
    const edge = qOwnedByBody(screw, EntityType.EDGE)->qGeometry(GeometryType.CIRCLE)->qContainsPoint(start + vector(radius, 0 * meter, 0 * meter));
    const chamfer = faces->qGeometry(GeometryType.CONE)->qContainsPoint(start + vector(radius - tip / 2, 0 * meter, -tip / 2));

    // Up the shank, from the tip
    const cylinder = evSurfaceDefinition(context, { "face" : shank });
    const aligned = dot(cylinder.coordSystem.zAxis, Z_DIRECTION) > 0;
    const isBlind = threaded < shaft - TOLERANCE.zeroLength * meter;

    var attribute = makeHoleAttribute(true, toAttributeId(id), HoleStyle.SIMPLE);
    attribute.isTappedHole = true;
    // fs check: ignore keyword-key (std's hole attributes name it "type")
    attribute.sectionFace = { "type" : HoleSectionFaceType.THROUGH_FACE };
    attribute.isExternalThread = true;
    attribute.minorDiameter = { "value" : size.minorDiameter };
    attribute.majorDiameter = { "value" : size.majorDiameter };
    attribute.tappedDepth = { "value" : threaded };
    attribute.holeDepth = { "value" : shaft };
    attribute.holeDiameter = { "value" : size.majorDiameter };
    attribute.endType = isBlind ? HoleEndStyle.BLIND : HoleEndStyle.THROUGH;
    attribute.tapSize = size.name;
    attribute.isTappedThrough = !isBlind;
    attribute.isTaperedPipeTapHole = false;
    attribute.isStraightPipeTapHole = false;
    attribute.tapClearance = 0.0;
    attribute.cylinderAlignedWithThreadDirection = aligned;
    attribute.threadFaceModificationType = ThreadFaceModificationType.NONE;
    setAttribute(context, { "entities" : qUnion([shank, edge]), "attribute" : attribute });
    // fs check: ignore keyword-key (std's hole attributes name it "type")
    attribute.sectionFace = { "type" : HoleSectionFaceType.EXTERNAL_THREAD_CHAMFER_FACE };
    setAttribute(context, { "entities" : chamfer, "attribute" : attribute });

    addCosmeticThreadAttribute(context, shank, createCosmeticThreadDataFromEntity(
                coordSystem(start, aligned ? cylinder.coordSystem.xAxis : -cylinder.coordSystem.xAxis, Z_DIRECTION),
                threaded / meter, size.threadPitch / meter));
}

/**
 * Taps a nut's bore through, as std's Hole feature does: its hole attribute, and a cosmetic thread up from its bearing
 * face.
 */
function addNutThread(context is Context, id is Id, nut is Query, size is map, height is ValueWithUnits)
{
    addTappedThread(context, id, nut, size, 0 * meter, height);
}

/**
 * Taps a bore on the Z axis, as std's Hole feature does: its hole attribute, and a cosmetic thread.
 *
 * @param bottom : The height its threads start at.
 * @param length : How far they run up from it.
 */
export function addTappedThread(context is Context, id is Id, body is Query, size is map, bottom is ValueWithUnits, length is ValueWithUnits)
{
    const bore = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)
        ->qContainsPoint(vector(size.tapDrillDiameter / 2, 0 * meter, bottom + length / 2));

    var attribute = makeHoleAttribute(true, toAttributeId(id), HoleStyle.SIMPLE);
    attribute.endType = HoleEndStyle.THROUGH;
    // fs check: ignore keyword-key (std's hole attributes name it "type")
    attribute.sectionFace = { "type" : HoleSectionFaceType.THROUGH_FACE };
    attribute.holeDiameter = size.tapDrillDiameter;
    attribute.majorDiameter = size.majorDiameter;
    attribute.isTappedHole = true;
    attribute.isTaperedPipeTapHole = false;
    attribute.isStraightPipeTapHole = false;
    attribute.tappedAngle = 0.0;
    attribute.tapSize = size.name;
    // As std's Hole sets a hole tapped through
    attribute.isTappedThrough = true;
    attribute.tappedDepth = 0 * meter;
    attribute.threadPitch = size.threadPitch;
    setAttribute(context, { "entities" : bore, "attribute" : attribute });

    addCosmeticThreadAttribute(context, bore, createCosmeticThreadDataFromEntity(
                coordSystem(vector(0 * meter, 0 * meter, bottom), X_DIRECTION, Z_DIRECTION), length / meter, size.threadPitch / meter));
}

// A rivet's head: its rim's height, of the head's, below the dome; its mandrel's recess, of the head's height
const RIVET_HEAD_RIM = 0.2;
const RIVET_RECESS = 0.5;
// Its tail's chamfer, of its diameter
const RIVET_TAIL_CHAMFER = 0.05;

/**
 * A rivet's profile in `PROFILE_PLANE`: from its head's rim, down under its head and its body, up the axis into its
 * mandrel's recess, and out to where `rivetDome` meets it.
 */
export function rivetProfile(size is map, length is ValueWithUnits) returns array
{
    const zero = 0 * meter;
    const radius = size.diameter / 2;
    const chamfer = RIVET_TAIL_CHAMFER * size.diameter;
    const dome = rivetDome(size);
    const recess = dome.start[1] - RIVET_RECESS * size.headHeight;
    return [dome.end, vector(size.headDiameter / 2, zero), vector(radius, zero), vector(radius, -length + chamfer),
            vector(radius - chamfer, -length), vector(zero, -length), vector(zero, recess), vector(size.mandrelDiameter / 2, recess),
            dome.start];
}

/** How deep a countersunk rivet's head goes, from its top down to its body at `RIVET_COUNTERSINK_ANGLE`. */
export function countersunkRivetHeadHeight(size is map) returns ValueWithUnits
{
    return (size.countersunkHeadDiameter - size.diameter) / 2 / tan(RIVET_COUNTERSINK_ANGLE / 2);
}

/**
 * A countersunk rivet's closed profile in `PROFILE_PLANE`: from its head's top edge, down its cone and its body, up the
 * axis into its mandrel's recess, and out along its flat top.
 */
export function countersunkRivetProfile(size is map, length is ValueWithUnits) returns array
{
    const zero = 0 * meter;
    const radius = size.diameter / 2;
    const chamfer = RIVET_TAIL_CHAMFER * size.diameter;
    const headHeight = countersunkRivetHeadHeight(size);
    const recess = -RIVET_RECESS * headHeight;
    return [vector(size.countersunkHeadDiameter / 2, zero), vector(radius, -headHeight), vector(radius, -length + chamfer),
            vector(radius - chamfer, -length), vector(zero, -length), vector(zero, recess), vector(size.mandrelDiameter / 2, recess),
            vector(size.mandrelDiameter / 2, zero), vector(size.countersunkHeadDiameter / 2, zero)];
}

/**
 * A rivet's dome: an arc centered on the axis, peaking at the head's height, from the mandrel's recess out to the top of
 * its rim.
 */
export function rivetDome(size is map) returns map
{
    const rimRadius = size.headDiameter / 2;
    const rim = RIVET_HEAD_RIM * size.headHeight;
    // Equally far from the rim's top and the dome's peak on the axis
    const height = (size.headHeight ^ 2 - rimRadius ^ 2 - rim ^ 2) / (2 * (size.headHeight - rim));
    const radius = size.headHeight - height;
    const inner = size.mandrelDiameter / 2;
    const start = vector(inner, height + sqrt(radius ^ 2 - inner ^ 2));
    const end = vector(rimRadius, rim);
    const center = vector(0 * meter, height);
    const middle = center + radius * normalize(normalize(start - center) + normalize(end - center));
    return { "start" : start, "mid" : middle, "end" : end };
}

/**
 * Sets a part's properties from its table entry (see fastenerTables.ts's `Record`): its name, its vendor and part
 * number where it has them, its Description (see `setDescription`), and its material and its finish's appearance.
 * FRCDesignApp indexes the same records, so these are the only properties set.
 */
export function setFastenerProperties(context is Context, body is Query, entry is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : entry.name });
    if (entry.vendor != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : entry.vendor });
    }
    if (entry.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : entry.partNumber });
    }
    setDescription(context, body, entry);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : entry.material });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : entry.appearance });
}
