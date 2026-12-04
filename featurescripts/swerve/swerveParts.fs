FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "motorParts/motorParts.fs", version : "");
import(path : "wheels/wheels.fs", version : "");
import(path : "wheels/wheelTables.gen.fs", version : "");

/**
 * Builds the kinds of part a swerve module is made of (`lib/parts.ts`), each in its own frame and colored, as one body.
 * `motors` are the module's chosen motors' choices, by role, for a motor part.
 */
export function buildSwervePart(context is Context, id is Id, part is map, motors is map) returns Query
{
    if (part.kind == "motor")
    {
        return buildMotor(context, id, motors[part.role]);
    }
    if (part.kind == "wheel")
    {
        return buildWheel(context, id, WHEEL_MODELS[part.model]);
    }
    var body;
    if (part.kind == "layers")
    {
        const layers = extrudeLayers(context, id + "layers", part.layers);
        uniteBodies(context, id + "unite", layers);
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        // Every solid the layers leave, joined or not: a piece that doesn't touch the rest is placed with them
        body = qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID);
    }
    else if (part.kind == "cylinder")
    {
        body = extrudeOnZ(context, id, part.bottom, part.top, function(sketch is Sketch)
            {
                skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : part.radius });
                if (part.bore != undefined)
                {
                    skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : part.bore / 2 });
                }
            }, vector(part.radius - 0.01 * millimeter, 0 * meter));
    }
    else if (part.kind == "belt")
    {
        body = extrudeOnZ(context, id, part.bottom, part.top, function(sketch is Sketch)
            {
                skSection(sketch, "outside", beltLoop(part.centers, part.radii + [part.thickness, part.thickness]));
                skSection(sketch, "inside", beltLoop(part.centers, part.radii));
            }, part.centers[0] + vector(-part.radii[0] - part.thickness / 2, 0 * meter));
    }
    else if (part.kind == "revolve")
    {
        body = revolveAboutZ(context, id, function(sketch is Sketch)
            {
                skSection(sketch, "profile", part.profile);
            });
    }
    else
    {
        throw regenError("Swerve part of unknown kind " ~ part.kind ~ ".");
    }
    if (part.color != undefined)
    {
        // On its faces, which keep it through the union into the module
        setProperty(context, { "entities" : qOwnedByBody(body, EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : part.color });
    }
    return body;
}

/** Extrudes the region of what `draw` sketches on the XY plane at `bottom` holding `point`, up to `top`. */
function extrudeOnZ(context is Context, id is Id, bottom is ValueWithUnits, top is ValueWithUnits, draw is function, point is Vector) returns Query
{
    const sketchPlane = plane(vector(0 * meter, 0 * meter, bottom), Z_DIRECTION, X_DIRECTION);
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qContainsPoint(qSketchRegion(id + "sketch"), planeToWorld(sketchPlane, point)),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : top - bottom
            });
    cleanup(context, id + "deleteSketch", qCreatedBy(id + "sketch", EntityType.BODY));
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * The loop round two circles, `centers` and `radii`, along their outer tangents: a section, in millimeters. The larger
 * circle's arc is the long way round it.
 */
export function beltLoop(centers is array, radii is array) returns array
{
    const c = mapArray(centers, function(center)
        {
            return center / millimeter;
        });
    const r = mapArray(radii, function(radius)
        {
            return radius / millimeter;
        });
    const along = c[1] - c[0];
    const distance = norm(along);
    if (distance <= abs(r[0] - r[1]))
    {
        throw regenError("Belt's pulleys overlap.");
    }
    const u = along / distance;
    const n = vector(-u[1], u[0]);
    // The tangents leave each circle at this angle from the line between them
    const sine = (r[0] - r[1]) / distance;
    const cosine = sqrt(1 - sine ^ 2);
    const side = function(sign is number) returns Vector
        {
            return u * sine + n * cosine * sign;
        };
    const ends = mapArray([1, -1], function(sign)
        {
            return [c[0] + side(sign) * r[0], c[1] + side(sign) * r[1]];
        });
    return [
        [0, ends[0][0][0], ends[0][0][1], ends[0][1][0], ends[0][1][1]],
        [1, ends[0][1][0], ends[0][1][1], c[1][0] + u[0] * r[1], c[1][1] + u[1] * r[1], ends[1][1][0], ends[1][1][1]],
        [0, ends[1][1][0], ends[1][1][1], ends[1][0][0], ends[1][0][1]],
        [1, ends[1][0][0], ends[1][0][1], c[0][0] - u[0] * r[0], c[0][1] - u[1] * r[0], ends[0][0][0], ends[0][0][1]]
    ];
}
