FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "bearings/bearings.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/**
 * The elevator blocks' ball bearings, each drawn as the bearings set draws it: its races, with its shields between them.
 */

export const BEARING_1_4_X_1_2 = { "bore" : 0.25 * inch, "outerDiameter" : 0.5 * inch, "width" : 0.188 * inch };
export const BEARING_1_4_X_5_8 = { "bore" : 0.25 * inch, "outerDiameter" : 0.625 * inch, "width" : 0.196 * inch };
export const BEARING_1_4_X_3_4 = { "bore" : 0.25 * inch, "outerDiameter" : 0.75 * inch, "width" : 0.281 * inch };
export const BEARING_604 = { "bore" : 4 * millimeter, "outerDiameter" : 12 * millimeter, "width" : 4 * millimeter };
export const BEARING_624 = { "bore" : 4 * millimeter, "outerDiameter" : 13 * millimeter, "width" : 5 * millimeter };
export const BEARING_625 = { "bore" : 5 * millimeter, "outerDiameter" : 16 * millimeter, "width" : 5 * millimeter };
export const BEARING_126 = { "bore" : 6 * millimeter, "outerDiameter" : 12 * millimeter, "width" : 4 * millimeter };
export const BEARING_698 = { "bore" : 8 * millimeter, "outerDiameter" : 19 * millimeter, "width" : 6 * millimeter };

/** A bearing, `JOIN` into what it seats on, whose outer face is at `base`, [x, y, z] in inches, facing along `out`. */
export function buildBearing(context is Context, id is Id, bearing is map, base is array, out is Vector)
{
    bearing.width += JOIN * inch;
    // Under the bores it sits on, which are as big
    bearing.bore -= JOIN * inch;
    // The bearings set's section is solid to its axis, for its bore to be cut
    const section = bearingProfile(bearing, bearing.bore / 2, BearingType.RADIAL);
    const bore = bearing.bore / 2 / inch;
    const profile = mapArray(subArray(section, 0, size(section) - 1), function(point is Vector) returns array
        {
            return [max(point[0] / inch, bore), point[1] / inch];
        });
    buildPiece(context, id, STEEL_GRAY, [[turned(base, out, profile)]]);

    // The shields, between the races on each face
    const across = vector(out[1], out[2], out[0]);
    const shields = mapArray([[2, 3], [8, 9]], function(ends is array) returns Query
        {
            const middle = (section[ends[0]] + section[ends[1]]) / 2;
            return qCreatedBy(id, EntityType.FACE)->qGeometry(GeometryType.PLANE)->qContainsPoint(vector(base) * inch + across * middle[0] + out * middle[1]);
        });
    setProperty(context, { "entities" : qUnion(shields), "propertyType" : PropertyType.APPEARANCE, "value" : BEARING_RECESS });
}
