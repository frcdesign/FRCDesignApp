FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/boundary.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "bearingHats/hatTables.gen.fs", version : "");
// Resolving the configuration's hidden inputs, as the bearings' are
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library bearing hats, generated for FRCDesignApp: WCP's, The Thrifty Bot's, AndyMark's and REV's retention
 * and mount plates, in a Part Studio whose configuration sets every parameter and offers only what's made (see
 * hatTables.ts), so this dialog is a flat list of enums, with no conditions.
 *
 * Each plate lies on the XY plane, above it, its bore on the origin and its mounting holes along X. It has a mate
 * connector at the origin pointing up, out of the face it sits on, with X toward a mounting hole, and one on its top.
 */
annotation { "Feature Type Name" : "Bearing hat",
        "Feature Type Description" : "A bearing hat from FRCDesign's library, seated at the origin." ~ CREDIT }
export const libraryBearingHat = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is BearingHatVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.plateType is BearingHatType;

        annotation { "Name" : "Style", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.style is BearingHatStyle;

        annotation { "Name" : "Bearing size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is BearingHatSize;

        annotation { "Name" : "Center to center", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.centers is BearingHatCenters;
    }
    {
        const choices = resolveChoices(BEARING_HATS, definition, ["vendor", "plateType", "style", "size", "centers"]);
        if (choices.unmade == "plateType")
        {
            throw regenError("Selected vendor does not make this type of plate, change the type.", ["plateType"]);
        }
        if (choices.unmade == "style")
        {
            throw regenError("Selected vendor does not make this style of hat, change the style.", ["style"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this hat in this size, change the size.", ["size"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this hat with these centers, change the centers.", ["centers"]);
        }
        const hat = choices.made;

        // 1. Its outline, joined by tangents: its corners, or about the bore and round each lobed mounting hole
        const holes = hatHoles(hat);
        // One sketch, so its region is the outline: fs render's evaluator models sketch regions, not extractFaces' split face
        const outline = newSketchOnPlane(context, id + "outline", { "sketchPlane" : XY_PLANE });
        sketchHatOutline(outline, hat);
        skSolve(outline);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "outline"),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : hat.thickness
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        // 2. Its bore and its mounting holes, or slots, through, and any counterbore for the bearing's flange
        cutUp(context, id + "bore", body, hat.thickness, function(sketch)
            {
                skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : hat.boreDiameter / 2 });
            });
        for (var i, hole in holes)
        {
            cutUp(context, id + ("hole" ~ i), body, hat.thickness, function(sketch)
                {
                    sketchHole(sketch, hole, hat);
                });
        }
        if (hat.counterboreDiameter != undefined)
        {
            cutUp(context, id + "counterbore", body, hat.counterboreDepth, function(sketch)
                {
                    skCircle(sketch, "counterbore", { "center" : vector(0, 0) * meter, "radius" : hat.counterboreDiameter / 2 });
                });
        }
        if (hat.thread != undefined)
        {
            const tapped = mapArray(holes, function(hole)
                {
                    const start = planeToWorld(XY_PLANE, hole);
                    return {
                            "faces" : qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)
                                ->qContainsPoint(start + vector(hat.holeDiameter / 2, 0 * meter, hat.thickness / 2)),
                            "coordSystem" : coordSystem(start, X_DIRECTION, Z_DIRECTION)
                        };
                });
            setTappedThroughHoles(context, id + "tapped", tapped, mergeMaps(hat.thread, { "tapDrillDiameter" : hat.holeDiameter }));
        }

        // 3. Seat it, and mark its top, each pointing up
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, hat.thickness), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setHatProperties(context, body, hat);
    });

/**
 * A hat's mounting holes, on its plane: along X from the bore's center.
 */
export function hatHoles(hat is map) returns array
{
    return mapArray(hat.holes, hole => vector(hole.x, 0 * meter));
}

/**
 * The circles a hat's outline goes round (`circles`), and which way (`counterClockwise`): its corners, or else a
 * circle about the bore, a rim past the bearing, between a lobe round each lobed hole.
 */
export function hatOutline(hat is map) returns map
{
    if (hat.corners != undefined)
    {
        const corners = mapArray(hat.corners, function(corner)
            {
                return { "location" : corner.location, "radius" : corner.radius, "flipped" : false } as BoundaryCircle;
            });
        return { "circles" : corners, "counterClockwise" : isCounterClockwise(mapArray(corners, corner => corner.location)) };
    }
    const center = { "location" : vector(0, 0) * meter, "radius" : hat.outerDiameter / 2 + hat.rim, "flipped" : false } as BoundaryCircle;
    var circles = [];
    var lobes = [];
    for (var i, hole in hatHoles(hat))
    {
        if (hat.holes[i].lobe)
        {
            lobes = append(lobes, hole);
            circles = concatenateArrays([circles, [{ "location" : hole, "radius" : hat.lobeRadius, "flipped" : false } as BoundaryCircle, center]]);
        }
    }
    return { "circles" : circles, "counterClockwise" : isCounterClockwise(lobes) };
}

/**
 * Sketches a hat's outline (`hatOutline`): an arc round each circle, joined by tangents.
 */
export function sketchHatOutline(sketch is Sketch, hat is map)
{
    const shape = hatOutline(hat);
    const circles = shape.circles;
    const counterClockwise = shape.counterClockwise;
    var connectingPoints = [];
    for (var i, circle in circles)
    {
        connectingPoints = append(connectingPoints, circleToCircle(circles[(i + size(circles) - 1) % size(circles)], circle, counterClockwise));
    }
    for (var i, circle in circles)
    {
        skLineSegment(sketch, "line" ~ i, { "start" : connectingPoints[i][0], "end" : connectingPoints[i][1] });
        addArc(sketch, "arc" ~ i, concatenateArrays([connectingPoints[i], connectingPoints[(i + 1) % size(circles)]]), circle, counterClockwise);
    }
}

// A hole, or a slot running outward along X from it
function sketchHole(sketch is Sketch, hole is Vector, hat is map)
{
    const radius = hat.holeDiameter / 2;
    if (hat.slot == undefined)
    {
        skCircle(sketch, "hole", { "center" : hole, "radius" : radius });
        return;
    }
    const out = vector(hole[0] > 0 * meter ? 1 : -1, 0);
    const far = hole + out * hat.slot;
    const side = vector(0, 1) * radius;
    skLineSegment(sketch, "side1", { "start" : hole - side, "end" : far - side });
    skArc(sketch, "end1", { "start" : far - side, "mid" : far + out * radius, "end" : far + side });
    skLineSegment(sketch, "side2", { "start" : far + side, "end" : hole + side });
    skArc(sketch, "end2", { "start" : hole + side, "mid" : hole - out * radius, "end" : hole - side });
}

// Cuts what `draw` sketches on the XY plane out of `body`, from the face it sits on up by `depth`
function cutUp(context is Context, id is Id, body is Query, depth is ValueWithUnits, draw is function)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "tool", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tool", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

function setHatProperties(context is Context, body is Query, hat is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : hat.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : hat.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : hat.partNumber });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : hat.url });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : hat.material == "NYLON" ? NYLON : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : hat.appearance == "BLACK" ? BLACK : LIGHT_GRAY });
}
