FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** What the NEOs share, in millimeters: each sits with its mounting face on the XY plane, its shaft up, its wires toward +X. */

/** A round boss `height` tall on the mounting face, open round its shaft to the bearing in it. */
export function buildNeoBoss(context is Context, id is Id, diameter is number, height is number, opening is number)
{
    const radius = diameter / 2;
    buildPiece(context, id + "boss", BLACK, [
                [turned([0, 0, 0], Z_DIRECTION, [[0, -1], [radius, -1], [radius, height - 0.5], [radius - 0.5, height], [0, height]])],
                [cylinder(Z_DIRECTION, [0, 0], opening, height - 1.5, height + 1)]
            ], millimeter);
    buildPiece(context, id + "bearing", STEEL_GRAY, [[tube([0, 0, height - 2], Z_DIRECTION, opening * 0.55, opening + 0.1, 1)]], millimeter);
}

/** An 8 mm shaft up to `end`, tapped, with a key's slot facing `keyway` where that isn't undefined. */
export function buildKeyedShaft(context is Context, id is Id, from is number, end is number, keyway)
{
    var cuts = [cylinder(Z_DIRECTION, [0, 0], 4.04, end - 15, end + 1)];
    if (keyway != undefined)
    {
        const at = (along, across) => [along * cos(keyway) - across * sin(keyway), along * sin(keyway) + across * cos(keyway)];
        cuts = append(cuts, prism(Z_DIRECTION, 7, end - 6, [[at(2.85, -1), at(6, -1), at(6, 1), at(2.85, 1)]]));
    }
    buildPiece(context, id, STEEL_GRAY, [[turned([0, 0, 0], Z_DIRECTION, [[0, from], [4, from], [4, end - 0.5], [3.5, end], [0, end]])], cuts], millimeter);
}

/** Drills tapped holes down from the mounting face, at `centers`, in `body`'s pieces. */
export function cutNeoHoles(context is Context, id is Id, body is Query, centers is array, thread is map, depth is number)
{
    buildPiece(context, id, BLACK, [[prism(Z_DIRECTION, -depth, 1, mapArray(centers, center => circle(center, thread.holeDiameter / millimeter)))]], millimeter);
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Unites every piece under `id`, and marks the mounting holes at `centers`. */
export function finishNeo(context is Context, id is Id, centers is array, thread is map, depth is number) returns Query
{
    return finishMotor(context, id, centers == [] ? [] : [{ "centers" : centers, "thread" : thread }], depth);
}

/** Unites every piece under `id`, and marks the mounting holes of each thread among `groups`. */
export function finishMotor(context is Context, id is Id, groups is array, depth is number) returns Query
{
    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    for (var i, group in groups)
    {
        markHolesAt(context, id + ("mountingHoles" ~ i), body, mapArray(group.centers, center => {
                            "start" : vector(center[0], center[1], 0) * millimeter,
                            "direction" : -Z_DIRECTION,
                            "length" : depth * millimeter,
                            "blind" : true
                        }), group.thread);
    }
    return body;
}

/** Points `radius` out, each at one of `angles`. */
export function around(radius is number, angles is array) returns array
{
    return mapArray(angles, angle => [radius * cos(angle), radius * sin(angle)]);
}
