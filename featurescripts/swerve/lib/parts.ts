/**
 * The kinds of part a swerve module is built from, as `parts/<vendor>.json` gives them and `swerveParts.fs` builds them.
 * Lengths are millimeters, in the part's own frame; a placement puts it in the module.
 */

import { number, string } from "../../../fs/src/cli/tables.ts";
import { interiorPoint, joined, sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";

/**
 * One plate or block: its exact section between each two heights along Z, as `measure-solids.ts` measures it. A few
 * layers at most (`MAX_LAYERS`): its body and its pockets' floors. Anything else is a part of its own kind.
 */
export interface LayersPart {
    kind: "layers";
    color?: string;
    layers: { bottom: number; top: number; faces: SectionEntity[][][] }[];
}

/** A gear, pulley, bearing, standoff or anything round: a cylinder on Z, with a bore where `bore` is given. */
export interface CylinderPart {
    kind: "cylinder";
    color?: string;
    radius: number;
    bore?: number;
    bottom: number;
    top: number;
}

/** A belt round two pulleys on the XY plane: a band `thickness` thick outside the circles through its centers. */
export interface BeltPart {
    kind: "belt";
    color?: string;
    centers: [[number, number], [number, number]];
    radii: [number, number];
    thickness: number;
    bottom: number;
    top: number;
}

/** Anything turned: its profile on the XZ plane (x the radius, its y along Z), as section entities, revolved about Z. */
export interface RevolvePart {
    kind: "revolve";
    color?: string;
    profile: SectionEntity[];
}

/** One of the library's wheels, by its wheel model id (wheelTables.gen.fs's `WHEEL_MODELS`), its axis on Z. */
export interface WheelPart {
    kind: "wheel";
    model: string;
}

/** The module's chosen drive or steering motor, from the motor part set: its mounting face on the XY plane, its shaft up. */
export interface MotorPart {
    kind: "motor";
    role: "driveMotor" | "steeringMotor";
}

export type SwervePart = LayersPart | CylinderPart | BeltPart | RevolvePart | WheelPart | MotorPart;

export const MAX_LAYERS = 3;

const mm = (value: number): string => `${number(value)} * millimeter`;

/** A hex color as `color(r, g, b)`. */
function colorCode(hex: string | undefined): string {
    if (hex === undefined) return "undefined";
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
    return `color(${number(r!)}, ${number(g!)}, ${number(b!)})`;
}

const entities = (list: SectionEntity[]): string => `[${list.map(sectionEntity).join(", ")}]`;

/** A part as FeatureScript, for `buildSwervePart`. `where` names it in errors. */
export function modelPart(part: SwervePart, where: string): string {
    switch (part.kind) {
        case "layers": {
            if (!part.layers.length) throw new Error(`${where} has no layers`);
            if (part.layers.length > MAX_LAYERS) {
                throw new Error(`${where} has ${part.layers.length} layers: a plate or block has at most ${MAX_LAYERS}, and other parts are built from their own kinds`);
            }
            const layers = part.layers.map((measured) => {
                const layer = { ...measured, faces: measured.faces.map((face) => face.map(joined)) };
                const points = layer.faces.map((face) => {
                    const [x, y] = interiorPoint(face);
                    return `vector(${number(x)}, ${number(y)}) * millimeter`;
                });
                return `{ "bottom" : ${mm(layer.bottom)}, "top" : ${mm(layer.top)}, "profile" : ${entities(layer.faces.flat(2))}, "points" : [${points.join(", ")}] }`;
            });
            return `{ "kind" : "layers", "color" : ${colorCode(part.color)}, "layers" : [${layers.join(", ")}] }`;
        }
        case "cylinder":
            return `{ "kind" : "cylinder", "color" : ${colorCode(part.color)}, "radius" : ${mm(part.radius)}, "bore" : ${part.bore === undefined ? "undefined" : mm(part.bore)}, "bottom" : ${mm(part.bottom)}, "top" : ${mm(part.top)} }`;
        case "belt": {
            const centers = part.centers.map(([x, y]) => `vector(${number(x)}, ${number(y)}) * millimeter`);
            return `{ "kind" : "belt", "color" : ${colorCode(part.color)}, "centers" : [${centers.join(", ")}], "radii" : [${part.radii.map(mm).join(", ")}], "thickness" : ${mm(part.thickness)}, "bottom" : ${mm(part.bottom)}, "top" : ${mm(part.top)} }`;
        }
        case "revolve":
            return `{ "kind" : "revolve", "color" : ${colorCode(part.color)}, "profile" : ${entities(part.profile)} }`;
        case "wheel":
            return `{ "kind" : "wheel", "model" : ${string(part.model)} }`;
        case "motor":
            return `{ "kind" : "motor", "role" : ${string(part.role)} }`;
    }
}
