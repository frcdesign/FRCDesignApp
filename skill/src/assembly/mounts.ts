import { PartsError } from "../library.ts";
import { clearanceFor } from "./clearance.ts";
import type { PartEntry, Units } from "./file.ts";
import { type Frame, frame, type Vec3 } from "./frames.ts";
import { MM_IN } from "./shapes.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;
type Tube = Extract<PartEntry, { shape: "tube" }>;
type Link = (string | [number, number, number])[];
type Point = [number, number];

/** A motor's mounting face, in millimeters. */
export interface MotorFace {
    radius: number;
    /** Its screw holes, from its shaft. */
    screws: Point[];
    /** Across one of its screws. */
    screw: number;
}

/** How close an angle is to a screw hole's to mean it, in degrees. */
const SAME_ANGLE = 1;

/** What its screws' holes are called. */
export const screwsOf = (motor: string) => `${motor}Screws`;

/** A plate with the holes of the motors on it, and its links going around each whole motor. */
export function withMotors(
    plate: Plate,
    units: Units,
    faceOf: (motor: string) => MotorFace
): Plate {
    const { motors, outline, holes = {} } = plate;
    if (!motors) return plate;
    const mm = MM_IN[units];
    const added: NonNullable<Plate["holes"]> = {};
    const screwsAt = new Map<string, string[]>();
    for (const [
        name,
        { motor, at, bore, screws, turn = 0, offset = 0 }
    ] of Object.entries(motors)) {
        for (const each of [name, screwsOf(name)]) {
            if (!Object.hasOwn(holes, each)) continue;
            throw new PartsError(`${each} is both a hole and a motor's`);
        }
        const face = faceOf(motor);
        const centers = (typeof at[0] === "number" ? [at] : at) as Point[];
        const reach = face.radius / mm + offset;
        const chosen = screws.map((angle) =>
            turned(screwAt(face, motor, angle), turn)
        );
        const diameter = clearanceFor(face.screw) / mm;
        const out = Math.max(...chosen.map(([x, y]) => Math.hypot(x, y))) / mm;
        const left = Math.max(0, reach - out - diameter / 2);
        added[name] = { at, diameter: bore, wall: reach - bore / 2 };
        added[screwsOf(name)] = {
            at: centers.flatMap(([x, y]) =>
                chosen.map(([dx, dy]): Point => [x + dx / mm, y + dy / mm])
            ),
            diameter,
            wall: left
        };
        const named = centers.map((_, i) =>
            chosen.map(
                (_, k) => `${screwsOf(name)}#${i * chosen.length + k + 1}`
            )
        );
        screwsAt.set(name, named.flat());
        named.forEach((each, i) => screwsAt.set(`${name}#${i + 1}`, each));
    }
    const linked = (link: Link): Link => [
        ...link,
        ...link.flatMap((each) =>
            typeof each === "string" ? (screwsAt.get(each) ?? []) : []
        )
    ];
    return {
        ...plate,
        holes: { ...holes, ...added },
        outline:
            Array.isArray(outline) || !outline.links
                ? outline
                : {
                      ...outline,
                      links: outline.links.map((link) =>
                          Array.isArray(link) ? linked(link) : link
                      )
                  }
    };
}

function screwAt({ screws }: MotorFace, motor: string, angle: number): Point {
    const angles = screws.map(([x, y]) => (Math.atan2(y, x) * 180) / Math.PI);
    const off = (each: number) =>
        Math.abs(((((each - angle) % 360) + 540) % 360) - 180);
    const found = screws.find((_, i) => off(angles[i]) < SAME_ANGLE);
    if (found) return found;
    const all = angles.map((each) => Math.round((each + 360) % 360));
    throw new PartsError(
        `${motor} has no screw hole at ${angle}°. There are holes at ${all.sort((a, b) => a - b).join(", ")}`
    );
}

function turned([x, y]: Point, degrees: number): Point {
    const angle = (degrees * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return [x * cos - y * sin, x * sin + y * cos];
}

/** What its zip ties' holes are called. */
export const tieHolesOf = (ties: string) => `${ties}Holes`;

/** A plate or tube with a pair of holes for each of its zip ties, one each side of its wire. */
export function withTies<Each extends Plate | Tube>(part: Each): Each {
    const { ties, holes = {} } = part;
    if (!ties) return part;
    const added: Record<string, unknown> = { ...holes };
    for (const [name, tie] of Object.entries(ties)) {
        for (const each of [name, tieHolesOf(name)]) {
            if (!Object.hasOwn(holes, each)) continue;
            throw new PartsError(`${each} is both a hole and a zip tie's`);
        }
        const { at, across, diameter, face } = tie as {
            at: [number, number, number][];
            across: number;
            diameter: number;
            face?: string;
        };
        const half = (across + diameter) / 2;
        added[tieHolesOf(name)] = {
            ...(face && { face, through: false }),
            at: at.flatMap(
                ([x, y, degrees]: [number, number, number]): Point[] => {
                    const angle = (degrees * Math.PI) / 180;
                    const [dx, dy] = [
                        -Math.sin(angle) * half,
                        Math.cos(angle) * half
                    ];
                    return [
                        [x + dx, y + dy],
                        [x - dx, y - dy]
                    ];
                }
            ),
            diameter
        };
    }
    return { ...part, holes: added };
}

/** Each zip tie's connector, in millimeters: between its holes on the face its wires are on, its X along them. */
export function tieConnectors(
    plate: Plate,
    units: Units
): Map<string, Frame[]> {
    const mm = MM_IN[units];
    return new Map(
        Object.entries(plate.ties ?? {}).map(([name, { at, under }]) => [
            name,
            at.map(([x, y, degrees]) => {
                const angle = (degrees * Math.PI) / 180;
                const along: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
                return under
                    ? frame([x * mm, y * mm, 0], [0, 0, -1], along)
                    : frame(
                          [x * mm, y * mm, plate.thickness * mm],
                          [0, 0, 1],
                          along
                      );
            })
        ])
    );
}
