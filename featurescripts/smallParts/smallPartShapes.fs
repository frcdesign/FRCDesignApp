FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** What more than one of the small parts' builders use, in millimeters. */

export const CLEARANCE_M3 = { "holeDiameter" : 3.2 * millimeter, "size" : "M3" };
export const TAPPED_M3 = {
        "holeDiameter" : 2.5 * millimeter,
        "size" : "M3",
        "thread" : { "size" : "M3", "pitch" : "0.5 mm", "majorDiameter" : 3 * millimeter, "tapDrillDiameter" : 2.5 * millimeter }
    };
export const POST_THREAD = {
        "holeDiameter" : 0.1495 * inch,
        "size" : "#10",
        "thread" : { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch, "tapDrillDiameter" : 0.1495 * inch }
    };
export const TAPPED_5_16_18 = {
        "holeDiameter" : 0.257 * inch,
        "size" : "5/16",
        "thread" : { "size" : "5/16", "pitch" : "18 tpi", "majorDiameter" : 0.3125 * inch, "tapDrillDiameter" : 0.257 * inch }
    };

export function circles(points is array, diameter is number) returns array
{
    return mapArray(points, point => circle(point, diameter));
}

/** `points` across Z, all at one height. */
export function at(points is array, height is number) returns array
{
    return mapArray(points, point => [point[0], point[1], height]);
}

/** Points `radius` out from Z, `count` of them evenly round from `first` degrees. */
export function around(radius is number, count is number, first is number) returns array
{
    return mapArray(range(0, count - 1), function(i is number) returns array
        {
            const angle = (first + i * 360 / count) * degree;
            return [radius * cos(angle), radius * sin(angle)];
        });
}

/** `hexagon`, its flats across X. */
export function uprightHexagon(across is number) returns array
{
    return around(across / sqrt(3), 6, 30);
}

/** A clearance hole for a `size` screw, `diameter` across. */
export function clearanceHole(size is string, diameter is number) returns map
{
    return { "holeDiameter" : diameter * millimeter, "size" : size };
}
