FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/decals.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** What every motor's pieces are made with, in millimeters. */

export const WIRE_YELLOW = color(0.95, 0.78, 0.1);
export const WIRE_GREEN = color(0.1, 0.55, 0.25);
export const WIRE_BLUE = color(0.1, 0.25, 0.8);

/** Its wires along +X, each through its `center`, [y, z], `from` inside the motor `to` its cut end. */
export function buildLeads(context is Context, id is Id, leads is array, from is number, to is number)
{
    for (var i, lead in leads)
    {
        buildPiece(context, id + ("lead" ~ i), lead.color, [[cylinder(X_DIRECTION, lead.center, lead.diameter, from, to)]], millimeter);
    }
}

/** Prints `image` on the face through `on`, in millimeters, at `decal`'s place in `system`: both on the motor where it's built, before `place`. */
export function printMotor(context is Context, id is Id, body is Query, on is array, image is map, decal is map, system is CoordSystem, place is Transform)
{
    printFlat(context, id, body, place * (vector(on) * millimeter), image, decal, place * system);
}

/** Prints `image` round its side, its art's middle at `angle`, read with its shaft down where it's `turned`: before `place`. */
export function printSide(context is Context, id is Id, body is Query, image is map, decal is map, radius is number, angle is ValueWithUnits, turned is boolean, place is Transform)
{
    const height = turned ? -decal.center[1] : decal.center[1];
    const at = angle + (turned ? -1 : 1) * (decal.center[0] / (radius * millimeter)) * radian;
    const out = vector(cos(at), sin(at), 0);
    const system = coordSystem(vector(0 * meter, 0 * meter, height), out, Z_DIRECTION);
    printRound(context, id, body, place * (out * radius * millimeter + vector(0 * meter, 0 * meter, height)), image, decal, place * system, radius * millimeter, turned);
}
