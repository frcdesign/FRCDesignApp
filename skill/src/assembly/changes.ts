import { inverse, type Vec3, within, WORLD } from "./frames.ts";
import type { Part } from "./load.ts";
import { screwsOf } from "./mounts.ts";
import { holesOf } from "./outline.ts";
import type { Change } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import type { World } from "./world.ts";

/** Off a hole's middle by less than this, in millimeters, is on it. */
const ON_AXIS = 0.3;

/** A change to one field of a part in its file. */
export function changeTo(
    { entry: { folder, id } }: Part,
    at: (string | number)[],
    to: unknown
): Change {
    return { folder, at: ["parts", id.slice(folder.length), ...at], to };
}

/** Another length for a screw. `assembly fix` picks the nearest that's sold. */
export function longer(screw: Part, longerMm: number): Change {
    return {
        ...changeTo(screw, ["choices", "length"], undefined),
        longerMm
    };
}

/** Another size for the hole a plate has at a point, if its file has one there. */
export function resized(
    { part, at }: World,
    point: Vec3,
    diameterMm: number
): Change[] {
    const { entry, units } = part.entry;
    if (!("shape" in entry) || entry.shape !== "plate") return [];
    const inMm = MM_IN[units];
    const { origin } = within(inverse(at), { ...WORLD, origin: point });
    const hole = holesOf(entry).find(
        (each) =>
            Math.hypot(
                each.at[0] * inMm - origin[0],
                each.at[1] * inMm - origin[1]
            ) < ON_AXIS
    );
    if (!hole) return [];
    const round = units === "in" ? 1000 : 10;
    const diameter = Math.ceil((diameterMm / inMm) * round) / round;
    const [name] = hole.name.split("#");
    if (entry.motors?.[name]) {
        return [changeTo(part, ["motors", name, "bore"], diameter)];
    }
    // A motor's own screws, which are always the right size
    const isMotors = Object.keys(entry.motors ?? {}).some(
        (motor) => screwsOf(motor) === name
    );
    if (isMotors) return [];
    return [changeTo(part, ["holes", name, "diameter"], diameter)];
}
