FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** Steers a module's wheel, and what turns with it, by `angle` about the vertical axis through `center`. */
export function turnWheel(context is Context, id is Id, wheel is Query, center is Vector, angle is ValueWithUnits)
{
    if (abs(angle) < TOLERANCE.zeroAngle * radian)
    {
        return;
    }
    const axis = line(vector(center[0], center[1], 0 * meter), Z_DIRECTION);
    opTransform(context, id, { "bodies" : wheel, "transform" : rotationAround(axis, angle) });
}
