FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/decalUtils.fs", version : "2960.0");
import(path : "onshape/std/transformUV.fs", version : "2960.0");

/**
 * Prints images on parts' faces, each placed as `Decal.placement` (fs/src/cli/decal-art.ts) writes it: its `width` and
 * `height`, and its `center`, across then up as it's read.
 */

/** Prints `image` on `body`'s flat face through `on`: across along `system`'s x, up along its y. */
export function printFlat(context is Context, id is Id, body is Query, on is Vector, image is map, decal is map, system is CoordSystem)
{
    const center = toWorld(system, vector(decal.center[0], decal.center[1], 0 * meter));
    associateDecalAttribute(context, faceThrough(body, on),
        createPlanarDecal(id, image as ImageData, coordSystem(center, system.xAxis, system.zAxis), centeredImage(decal, false)));
}

/** Prints `image` around `body`'s round face through `on`: its middle on `system`'s x, `turned` upside down or up along its z. */
export function printRound(context is Context, id is Id, body is Query, on is Vector, image is map, decal is map, system is CoordSystem, radius is ValueWithUnits, turned is boolean)
{
    associateDecalAttribute(context, faceThrough(body, on),
        createCylindricalDecal(id, image as ImageData, cylinder(system, radius), centeredImage(decal, turned)));
}

// By a point on it, since finding a plane's faces is slow with many
function faceThrough(body is Query, on is Vector) returns Query
{
    return qContainsPoint(qOwnedByBody(body, EntityType.FACE), on);
}

// Puts an image's middle at its coordinate system's origin
function centeredImage(image is map, turned is boolean) returns TransformUV
{
    var transform = createUvTransform(image.width, turned, image.height, turned, 0 * degree);
    transform.translation = vector(0.5, 0.5);
    return transform;
}
