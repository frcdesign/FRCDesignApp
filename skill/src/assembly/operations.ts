import { geometryModel } from "../../../fs/src/eval/geometry.ts";
import {
    type Evaluator,
    FSError,
    toPython
} from "../../../fs/src/eval/index.ts";
import type { Solids } from "../../../fs/src/eval/solids.ts";
import { PartsError } from "../library.ts";

/** The FeatureScript these call, from the repo root. */
export const OPERATIONS = "featurescripts/operations/robotOperations.fs";

export type Point = [number, number];

export type BeltSize =
    | "2mm GT2"
    | "3mm GT2"
    | "3mm HTD"
    | "5mm HTD"
    | "RT25"
    | "#25"
    | "#35";

const BELT_TYPES: Partial<Record<BeltSize, string>> = {
    "2mm GT2": "_2_MM_GT2",
    "3mm GT2": "_3_MM_GT2",
    "3mm HTD": "_3_MM_HTD",
    "5mm HTD": "_5_MM_HTD",
    RT25: "RT25"
};
/** Chain's pitch and half its plates' height, in millimeters. */
const CHAINS: Partial<Record<BeltSize, { pitch: number; half: number }>> = {
    "#25": { pitch: 6.35, half: 3 },
    "#35": { pitch: 9.525, half: 4.5 }
};

/** In millimeters. */
export interface Band {
    pitch: number;
    inside: number;
    outside: number;
}

export interface Pulley {
    center: Point;
    radius: number;
}

export interface Gear {
    moduleMm: number;
    teeth: number;
    pressureAngle: number;
    thicknessMm: number;
    bore?: { isHex: boolean; acrossMm: number };
    holes: { center: Point; diameterMm: number }[];
}

/** What cuts a plate, all in millimeters. */
export interface Lightening {
    /** The outline counterclockwise, then each cutout clockwise. */
    loops: Point[][];
    holes: { center: Point; radius: number }[];
    wall: number;
    rib: number;
    spacing: number;
    corner: number;
}

/** What the features build, by plain numbers. */
export class Operations {
    constructor(private readonly evaluator: Evaluator) {}

    /** How a belt's or chain's band sits on its pitch line. */
    band(size: BeltSize): Band {
        const chain = CHAINS[size];
        if (chain) {
            const { pitch, half } = chain;
            return { pitch, inside: half, outside: half };
        }
        const band = this.eval(`beltBand(BeltType.${BELT_TYPES[size]})`);
        return toPython(band, "millimeter") as Band;
    }

    /** The length of a belt's pitch line, pulled tight around its pulleys. */
    beltLength(pulleys: readonly Pulley[]): number {
        const length = this.eval(`beltLength(${pulleysOf(pulleys)})`);
        return toPython(length, "millimeter") as number;
    }

    /** A belt in the XY plane, half its width either side. */
    belt(pulleys: readonly Pulley[], band: Band, widthMm: number): Made {
        return this.build(
            `opRobotBelt(context, makeId("belt"), { "plane" : XY_PLANE, "pulleys" : ${pulleysOf(pulleys)},
                "inside" : ${mm(band.inside)}, "outside" : ${mm(band.outside)}, "width" : ${mm(widthMm)} })`
        );
    }

    /** A gear up from the XY plane. */
    gear(gear: Gear): Made {
        const { bore } = gear;
        const holes = gear.holes.map(
            ({ center, diameterMm }) =>
                `{ "center" : ${vector(center)}, "diameter" : ${mm(diameterMm)} }`
        );
        return this.build(
            `opRobotGear(context, makeId("gear"), { "plane" : XY_PLANE, "module" : ${mm(gear.moduleMm)}, "teeth" : ${gear.teeth},
                "pressureAngle" : ${gear.pressureAngle} * degree, "thickness" : ${mm(gear.thicknessMm)},
                ${bore ? `"boreDiameter" : ${mm(bore.acrossMm)}, "hexBore" : ${bore.isHex},` : ""} "holes" : [${holes.join(", ")}] })`
        );
    }

    /** The corners of each pocket that lightens a plate. */
    pockets(plate: Lightening): Point[][] {
        const points = (loop: readonly Point[]) =>
            `[${loop.map(([x, y]) => `vector(${x}, ${y})`).join(", ")}]`;
        const holes = plate.holes.map(
            ({ center: [x, y], radius }) =>
                `{ "center" : vector(${x}, ${y}), "radius" : ${radius} }`
        );
        return toPython(
            this.eval(
                `lightenPockets({ "loops" : [${plate.loops.map(points).join(", ")}], "holes" : [${holes.join(", ")}],
                    "wall" : ${plate.wall}, "rib" : ${plate.rib}, "spacing" : ${plate.spacing}, "corner" : ${plate.corner} })`
            )
        ) as Point[][];
    }

    private build(call: string): Made {
        const context = this.evaluator.eval("newContextWithDefaults()");
        const model = geometryModel(context)!;
        try {
            this.eval(call, { context });
            return {
                solids: model.solids,
                handles: model.parts().map((body) => body.shape!.solid!)
            };
        } catch (error) {
            model.solids.dispose();
            throw error;
        }
    }

    private eval(expression: string, variables: Record<string, unknown> = {}) {
        try {
            return this.evaluator.eval(expression, `/${OPERATIONS}`, variables);
        } catch (error) {
            if (error instanceof FSError) throw new PartsError(error.message);
            throw error;
        }
    }
}

/** The caller's to dispose of. */
export interface Made {
    solids: Solids;
    handles: number[];
}

const mm = (value: number) => `${value} * millimeter`;
const vector = ([x, y]: Point) => `vector(${x}, ${y}) * millimeter`;
const pulleysOf = (pulleys: readonly Pulley[]) =>
    `[${pulleys.map(({ center, radius }) => `{ "center" : ${vector(center)}, "radius" : ${mm(radius)} }`).join(", ")}]`;
