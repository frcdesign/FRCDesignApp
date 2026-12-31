/** Writes where a part is as an assembly file does. */
import type { PartEntry, Units } from "./file.ts";
import { type Frame, norm, type Vec3 } from "./frames.ts";
import { MM_IN } from "./shapes.ts";

/** Without what digits can't be trusted. */
export function rounded(value: number, places: number): number {
    return Number(value.toFixed(places)) + 0;
}

export function placeOf(
    { origin, x, z }: Frame,
    units: Units
): Pick<PartEntry, "at" | "zAxis" | "xAxis"> {
    const at = origin.map((each) => rounded(each / MM_IN[units], 6)) as Vec3;
    const axis = (values: Vec3) =>
        values.map((each) => rounded(each, 9)) as Vec3;
    const [zAxis, xAxis] = [axis(z), axis(x)];
    const isTurned = zAxis[2] !== 1 || xAxis[0] !== 1;
    return {
        ...(norm(at) > 0 && { at }),
        ...(isTurned && { zAxis, xAxis })
    };
}
