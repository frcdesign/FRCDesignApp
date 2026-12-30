FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "gearRacks/gearRackTables.gen.fs", version : "");

const RACK_LENGTH_BOUNDS = { (inch) : [0.5, 35.5, 35.5], (millimeter) : 900 } as LengthBoundSpec;

/**
 * WCP's gear racks, generated for FRCDesignApp (see gearRacks.md): flat bars toothed along one edge, with a lobe round each
 * hole along the other, whole or cut to length.
 *
 * One runs along X from the origin, its pitch line on X and its teeth toward Y, and its back on the XY plane.
 */
annotation { "Feature Type Name" : "Gear rack",
        "Feature Type Description" : "A gear rack, whole or cut to length." ~ CREDIT }
export const libraryGearRack = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is GearRackVendor;

        annotation { "Name" : "Pitch", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.pitch is GearRackPitch;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.length, RACK_LENGTH_BOUNDS);
    }
    {
        const choices = resolveChoices(GEAR_RACKS, definition, ["vendor", "pitch"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
        }
        const rack = choices.made;
        const isWhole = definition.length > FULL_RACK_LENGTH - TOLERANCE.zeroLength * meter;
        const toothPitch = FULL_RACK_LENGTH / rack.teeth;
        // Past a cut end by enough to have the whole of any lobe it's in
        const teeth = isWhole ? rack.teeth : min(rack.teeth, ceil((definition.length + HOLE_PITCH) / toothPitch));
        const built = teeth * toothPitch;
        const holes = range(0, floor((built - FIRST_HOLE - LOBE_REACH) / HOLE_PITCH + TOLERANCE.computational));

        const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
        skRackOutline(sketch, rack, teeth, built, holes);
        for (var i in holes)
        {
            skCircle(sketch, "hole" ~ i, { "center" : vector(FIRST_HOLE + i * HOLE_PITCH, -HOLE_DEPTH), "radius" : HOLE_DIAMETER / 2 });
        }
        skSolve(sketch);
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(id + "sketch", true),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : THICKNESS
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);
        const length = isWhole ? built : definition.length;
        if (!isWhole)
        {
            fCuboid(context, id + "end", { "corner1" : vector(length, -OVERRUN, -OVERRUN), "corner2" : vector(built + OVERRUN, OVERRUN, OVERRUN) });
            opBoolean(context, id + "cut", {
                        "tools" : qCreatedBy(id + "end", EntityType.BODY),
                        "targets" : body,
                        "operationType" : BooleanOperationType.SUBTRACTION
                    });
        }
        const whole = filter(holes, i => FIRST_HOLE + i * HOLE_PITCH + HOLE_DIAMETER / 2 < length);
        markHolesAt(context, id + "holes", body, mapArray(whole, function(i)
                {
                    return { "start" : vector(FIRST_HOLE + i * HOLE_PITCH, -HOLE_DEPTH, 0 * meter), "direction" : Z_DIRECTION, "length" : THICKNESS };
                }), mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : HOLE_DIAMETER }));

        const at = z => coordSystem(vector(0 * meter, 0 * meter, z), X_DIRECTION, Z_DIRECTION);
        opMateConnector(context, id + "mateConnector", { "coordSystem" : at(0 * meter), "owner" : body });
        opMateConnector(context, id + "topMateConnector", { "coordSystem" : at(THICKNESS), "owner" : body });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setPartProperties(context, body, rack, ALUMINUM, LIGHT_GRAY);
    });

const THICKNESS = 0.125 * inch;
const HOLE_DIAMETER = 0.196 * inch;
// The first hole from its end, and how far apart they are
const FIRST_HOLE = 0.5 * inch;
const HOLE_PITCH = 1 * inch;
// How far its holes are from its pitch line, its back edge between its lobes the same
const HOLE_DEPTH = 0.625 * inch;
// Past what a cut end cuts
const OVERRUN = 1 * inch;
const LOBE_RADIUS = 0.25 * inch;
const FILLET_RADIUS = 0.125 * inch;
// How far a lobe's fillets' centers are along it from its hole, and below its back edge
const LOBE_REACH = sqrt((LOBE_RADIUS + FILLET_RADIUS) ^ 2 - FILLET_RADIUS ^ 2);

/** Its outline, `teeth` long: half a gap at each end, and its back edge with a lobe round each of `holes`. */
function skRackOutline(sketch is Sketch, rack is map, teeth is number, length is ValueWithUnits, holes is array)
{
    const pitch = length / teeth;
    const tipReach = pitch / 4 - rack.addendum * tan(rack.pressureAngle);
    const rootReach = pitch / 4 + rack.dedendum * tan(rack.pressureAngle);
    const corner = FILLET_RADIUS - HOLE_DEPTH;
    var points = [vector(0 * meter, corner), vector(0 * meter, -rack.dedendum)];
    for (var i = 0; i < teeth; i += 1)
    {
        const middle = (i + 0.5) * pitch;
        points = concatenateArrays([points, [
                        vector(middle - rootReach, -rack.dedendum),
                        vector(middle - tipReach, rack.addendum),
                        vector(middle + tipReach, rack.addendum),
                        vector(middle + rootReach, -rack.dedendum)
                    ]]);
    }
    points = concatenateArrays([points, [vector(length, -rack.dedendum), vector(length, corner)]]);
    skPolyline(sketch, "teeth", { "points" : points });

    const cut = FILLET_RADIUS * (1 - sqrt(0.5));
    skArc(sketch, "firstCorner", { "start" : vector(0 * meter, corner), "mid" : vector(cut, cut - HOLE_DEPTH), "end" : vector(FILLET_RADIUS, -HOLE_DEPTH) });
    skArc(sketch, "lastCorner", { "start" : vector(length, corner), "mid" : vector(length - cut, cut - HOLE_DEPTH), "end" : vector(length - FILLET_RADIUS, -HOLE_DEPTH) });
    var from = FILLET_RADIUS;
    for (var i in holes)
    {
        const center = vector(FIRST_HOLE + i * HOLE_PITCH, -HOLE_DEPTH);
        var ends = [];
        for (var side in [-1, 1])
        {
            const middle = center + vector(side * LOBE_REACH, -FILLET_RADIUS);
            const onEdge = vector(middle[0], -HOLE_DEPTH);
            const onLobe = center + normalize(middle - center) * LOBE_RADIUS;
            const out = normalize(normalize(onEdge - middle) + normalize(onLobe - middle));
            skArc(sketch, "fillet" ~ i ~ "x" ~ side, { "start" : onEdge, "mid" : middle + out * FILLET_RADIUS, "end" : onLobe });
            ends = append(ends, onLobe);
        }
        skArc(sketch, "lobe" ~ i, { "start" : ends[0], "mid" : center - vector(0 * meter, LOBE_RADIUS), "end" : ends[1] });
        skLineSegment(sketch, "edge" ~ i, { "start" : vector(from, -HOLE_DEPTH), "end" : vector(center[0] - LOBE_REACH, -HOLE_DEPTH) });
        from = center[0] + LOBE_REACH;
    }
    skLineSegment(sketch, "lastEdge", { "start" : vector(from, -HOLE_DEPTH), "end" : vector(length - FILLET_RADIUS, -HOLE_DEPTH) });
}
