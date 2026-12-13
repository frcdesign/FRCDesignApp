/**
 * Mecanum and vectored intake wheels, built by `buildMecanumWheel` (mecanumWheel.fs): AndyMark's HD, SR and MK mecanum
 * wheels, and AndyMark's, The Thrifty Bot's and WCP's vectored intake wheels. Each is every solid of its vendor's STEP
 * file, measured once by `lib/measureMecanum.ts` into `vendor/mecanum/`, and those it couldn't, measured by hand
 * (`HAND_MEASURED`).
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { number, string } from "../../../fs/src/cli/tables.ts";
import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../fs/src/util/path.ts";
import { sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import type { WheelKind } from "./kind.ts";
import { HAND_MEASURED } from "./mecanumHand.ts";

type Vec = [number, number, number];
type Face = SectionEntity[][];

/** An extrude of a section in its frame's XY plane, from `bottom` to `top` along its Z. */
export interface Prism {
    bottom: number;
    top: number;
    faces: Face[];
}

/**
 * A shape in a solid's frame, in mm: the revolve of `revolve`, a profile in its XZ plane, X across its axis and Z along
 * it (sketched as (x, z)), turned all the way or `angle` degrees from X towards Y, or the union of the prisms in
 * `extrude`.
 */
export type MecanumShape = { revolve: Face[]; angle?: number } | { extrude: Prism[] };

/**
 * A cut or common shape placed in its own frame, in the wheel's, with `copies` spaced round the wheel's axis: a
 * roller's cradle, turned about the roller's axis, cut from a hub.
 */
export interface PlacedShape {
    shape: MecanumShape;
    origin: Vec;
    x: Vec;
    z: Vec;
    copies: number;
}

/** One of a model's solids, and its copies round the wheel's axis, in the wheel's frame: its axis on Z, its middle at the origin. */
export interface MecanumSolid {
    /** The solid's index in its STEP file, and what it's called, where it was measured by hand. */
    index: number;
    name?: string;
    color?: string;
    volume: number;
    shape: MecanumShape;
    /** Its frame: where its origin is, and its X and Z axes. */
    origin: Vec;
    x: Vec;
    z: Vec;
    /** How many copies are spaced round the wheel's axis, this one first. */
    copies: number;
    /** What's cut from it: prisms in its frame, or shapes placed in their own. */
    cuts?: (Prism | PlacedShape)[];
    /** A shape it's cut down to, in its frame or placed in its own: a nut's chamfered hex, say. */
    common?: MecanumShape | PlacedShape;
    /** Whether it's a roller, colored as the wheel's rollers. Otherwise, a tilted turned solid as wide as one is. */
    roller?: boolean;
    /** Whether it's part of a molded hub between metal plates, colored as the wheel's `moldedColor`. */
    molded?: boolean;
}

export interface MecanumModel {
    diameter: number;
    width: number;
    /** Every solid's volume, in mm³. */
    volume: number;
    /** The wheel's frame in the file's: its middle, and its X, Y and Z axes. */
    fileFrame: { center: Vec; axes: [Vec, Vec, Vec] };
    solids: MecanumSolid[];
}

const FOLDER = join(dirname(dirname(modulePath(import.meta.url))), "vendor", "mecanum");

export function mecanumModel(model: string): MecanumModel {
    return JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumModel;
}

/** Every solid of a model: what was measured of its STEP file, and what was measured by hand. */
export function mecanumSolids(model: string): MecanumSolid[] {
    return [...mecanumModel(model).solids, ...(HAND_MEASURED[model] ?? [])];
}

const vector = (v: readonly number[]): string => `vector(${v.map((c) => number(c)).join(", ")})`;

/** A shape's fields, with `extra` fields added. */
const withFields = (shape: string, extra: Record<string, string>): string =>
    shape.replace(/\s*}$/, ", " + Object.entries(extra).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }");

const frameFields = (placed: { origin: Vec; x: Vec; z: Vec; copies: number }): Record<string, string> => ({
    origin: vector(placed.origin),
    x: vector(placed.x),
    z: vector(placed.z),
    copies: String(placed.copies)
});

/** A cut's or common's fields: each prism of an extrude its own, where it's placed. */
function placedFields(shape: Prism | MecanumShape | PlacedShape): string[] {
    if ("faces" in shape) return shapeFields({ extrude: [shape] });
    if ("shape" in shape) return shapeFields(shape.shape).map((each) => withFields(each, frameFields(shape)));
    return shapeFields(shape);
}
/** Where an entity starts and ends. */
function ends(entity: SectionEntity): [[number, number], [number, number]] | undefined {
    if ("line" in entity) return [[entity.line[0], entity.line[1]], [entity.line[2], entity.line[3]]];
    if ("arc" in entity) return [[entity.arc[0], entity.arc[1]], [entity.arc[4], entity.arc[5]]];
    if ("spline" in entity) return [entity.spline[0]!, entity.spline.at(-1)!];
    return undefined;
}

/** `entity`, starting at `start`. */
function startingAt(entity: SectionEntity, [x, y]: [number, number]): SectionEntity {
    if ("line" in entity) return { line: [x, y, entity.line[2], entity.line[3]] };
    if ("arc" in entity) return { arc: [x, y, ...(entity.arc.slice(2) as [number, number, number, number])] };
    if ("spline" in entity) return { spline: [[x, y], ...entity.spline.slice(1)] };
    return entity;
}

/** A loop's entities, each starting where the one before ends: measured ends are rounded apart, which leaves it open. */
const closedLoop = (loop: SectionEntity[]): SectionEntity[] =>
    loop.map((entity, i) => {
        const before = ends(loop[(i + loop.length - 1) % loop.length]!);
        return before === undefined || ends(entity) === undefined ? entity : startingAt(entity, before[1]);
    });

const entities = (faces: Face[]): string => "[" + faces.flatMap((face) => face.flatMap(closedLoop)).map(sectionEntity).join(", ") + "]";

/** A roller: turned about an axis tilted from the wheel's, as wide as a tenth of the wheel's radius or more. */
function isRoller(solid: MecanumSolid, radius: number): boolean {
    if (solid.roller !== undefined) return solid.roller;
    if (!("revolve" in solid.shape)) return false;
    const tilt = Math.abs(solid.z[2]);
    const reach = Math.max(...solid.shape.revolve.flat(2).flatMap((entity) => ("line" in entity ? [entity.line[0], entity.line[2]] : "arc" in entity ? [entity.arc[0], entity.arc[2], entity.arc[4]] : "circle" in entity ? [entity.circle[0] + entity.circle[2]] : entity.spline.map(([x]) => x))));
    return tilt > 0.1 && tilt < 0.95 && reach >= radius / 10;
}

/** A shape's fields, as `mecanumShape` takes them: one per prism of an extrude. */
function shapeFields(shape: MecanumShape): string[] {
    if ("revolve" in shape)
        return [fsFields({ shape: string("revolve"), section: entities(shape.revolve), ...(shape.angle === undefined ? {} : { angle: number(shape.angle) }) })];
    return shape.extrude.map((prism) => fsFields({ shape: string("extrude"), section: entities(prism.faces), bottom: number(prism.bottom), top: number(prism.top) }));
}

export function mecanumFields(model: string): Record<string, string> {
    const measured = mecanumModel(model);
    const solids = mecanumSolids(model).flatMap((solid) => {
        const roller = isRoller(solid, measured.diameter / 2);
        const cuts = (solid.cuts ?? []).flatMap(placedFields);
        const common = solid.common === undefined ? [] : placedFields(solid.common);
        if (common.length > 1) throw new Error(`${model}: solid ${solid.index}'s common shape is one revolve or one prism`);
        // An extrude of several prisms is a solid per prism, each with the solid's cuts
        return shapeFields(solid.shape).map((shape) =>
            withFields(shape, {
                ...frameFields(solid),
                cuts: "[" + cuts.join(", ") + "]",
                ...(common.length ? { common: common[0]! } : {}),
                roller: String(roller),
                molded: String(solid.molded === true)
            })
        );
    });
    return { solids: "[" + solids.join(", ") + "]" };
}

export const MECANUM: WheelKind = {
    id: "mecanum",
    models: [
        "am/am-3918L",
        "am/am-3918R",
        "am/am-4763L",
        "am/am-4763R",
        "am/am-3479L",
        "am/am-3479R",
        "am/am-3340L",
        "am/am-3340R",
        "am/am-4418L",
        "am/am-4418R",
        "ttb/TTB-0010-LH",
        "ttb/TTB-0010-RH",
        "wcp/WCP-0353",
        "wcp/WCP-0354"
    ],
    fields: (_, wheel) => mecanumFields(wheel.model),
    // Splines in profiles are sampled
    tolerance: 0.02
};
