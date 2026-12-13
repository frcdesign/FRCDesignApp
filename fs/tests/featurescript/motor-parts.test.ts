/**
 * The motor part set's shapes (motorParts/) against Robot motor's mounting faces (motor/motorTables.ts): measured from
 * different sources, FRCDesignLib's models and vendors' drawings, they agree on each motor's face.
 */

import { expect, it } from "vitest";
import { FRC_MOTORS } from "../../../featurescripts/motor/motorTables.ts";
import { fastenerSize, foldPattern, meets, MOTORS, type MotorShape } from "../../../featurescripts/motorParts/motorPartTables.ts";
import type { Node, Value } from "../../src/cli/tables.ts";

// Each motor's entry in Robot motor's table, by its option names
const TABLE_ENTRIES: Record<string, string[]> = {
    KRAKEN_X60: ["Kraken X60"],
    KRAKEN_X44: ["Kraken X44"],
    FALCON_500: ["Falcon 500", "V1/2"],
    FALCON_500_V3: ["Falcon 500", "V3"],
    NEO: ["NEO", "V1.1"],
    NEO_2: ["NEO", "V2.0"],
    NEO_VORTEX: ["NEO Vortex"],
    NEO_550: ["NEO 550"],
    CIM: ["CIM"],
    MINI_CIM: ["Mini CIM"],
    RS_775: ["RS-775"],
    MINION: ["Minion"],
    PULSAR_775: ["Thrifty Pulsar"]
};

/** The leaves of the table at `path`: a motor's face, or each of its hole patterns. */
function leaves(node: Node, path: string[]): Record<string, string>[] {
    const value = node.entries.find((entry) => entry.name === path[0])!;
    expect(value, path.join(" / ")).toBeDefined();
    const below = (each: Value): Record<string, string>[] =>
        each.next === null ? [each.values] : each.next.entries.flatMap((entry) => below(entry).map((leaf) => ({ ...each.values, ...leaf })));
    return path.length > 1 ? leaves(value.next!, path.slice(1)) : below(value);
}

/** A FeatureScript length, in millimeters. */
function millimeters(expression: string): number {
    const [, value, unit] = /^([\d.]+) \* (inch|millimeter)$/.exec(expression)!;
    return Number(value) * (unit === "inch" ? 25.4 : 1);
}

const defaults = (motor: MotorShape): Record<string, string> =>
    Object.fromEntries((motor.inputs ?? []).map((input) => [input.id, input.default]));

/** The tapped holes in a motor's face, as it's built by default: their screw, bolt circle radius and angle. */
function faceHoles(motor: MotorShape): { screw: string; radius: number; angle: number }[] {
    return motor.operations.flatMap((op) => {
        if (op.op !== "extrude" || op.plane !== undefined || op.hole?.thread === undefined || op.hole.mouth !== 0) return [];
        if (!meets(op.when, defaults(motor))) return [];
        const screw = fastenerSize(op.hole.thread).holeTableSize;
        return foldPattern(op).shapes.map((shape) => {
            const [x, y] = "circle" in shape ? shape.circle : [NaN, NaN];
            return { screw, radius: Math.hypot(x, y), angle: (((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360 };
        });
    });
}

const sameAngle = (a: number, b: number): boolean => Math.abs(((a - b + 540) % 360) - 180) < 0.5;

it.each(MOTORS.map((motor) => [motor.id, motor] as const))("%s's face has Robot motor's holes", (id, motor) => {
    const holes = faceHoles(motor);
    // The shapes and the drawings may be turned from each other, but by one angle for every pattern
    let turns: number[] | undefined;
    for (const leaf of leaves(FRC_MOTORS, TABLE_ENTRIES[id]!)) {
        const screw = JSON.parse(leaf.screw!) as string;
        const radius = millimeters(leaf.boltCircleDiameter!) / 2;
        const angles = [...leaf.holeAngles!.matchAll(/(-?[\d.]+) \* degree/g)].map((match) => Number(match[1]));
        const found = holes.filter((hole) => hole.screw === screw && Math.abs(hole.radius - radius) < 0.1).map((hole) => hole.angle);
        expect(found.length, `${screw} on ${radius} mm`).toBeGreaterThanOrEqual(angles.length);
        const fits = found
            .map((angle) => angle - angles[0]!)
            .filter((turn) => angles.every((angle) => found.some((each) => sameAngle(each, angle + turn))));
        turns = turns === undefined ? fits : turns.filter((turn) => fits.some((each) => sameAngle(each, turn)));
        expect(turns, `${screw} on ${radius} mm at ${angles.join(", ")}`).not.toEqual([]);
    }
});

// REV's drawing doesn't dimension the NEO Vortex's pilot: Robot motor's 1.25 in. is measured from it, and isn't
// FRCDesignLib's model's
const UNDIMENSIONED_PILOTS = new Set(["NEO_VORTEX"]);

it.each(MOTORS.filter((motor) => !UNDIMENSIONED_PILOTS.has(motor.id)).map((motor) => [motor.id, motor] as const))(
    "%s's pilot is Robot motor's",
    (id, motor) => {
        // A pilot is a cylinder rising from the face, wider than the shaft
        const pilots = motor.operations.flatMap((op) => {
            if (op.op !== "revolve" || op.cut || !meets(op.when, defaults(motor))) return [];
            const points = op.profile.filter((each): each is [number, number] => Array.isArray(each));
            return points.flatMap((a, i) => {
                const b = points[(i + 1) % points.length]!;
                const [low, high] = a[1] < b[1] ? [a, b] : [b, a];
                const rising = Math.abs(a[0] - b[0]) < 0.1 && Math.abs(low[1]) <= 0.1 && high[1] > 0.5;
                return rising && low[0] > 5 ? [2 * low[0]] : [];
            });
        });
        const pilot = millimeters(leaves(FRC_MOTORS, TABLE_ENTRIES[id]!)[0]!.pilotDiameter!);
        expect(pilots.some((each) => Math.abs(each - pilot) < 0.1), `${pilots.join(", ")} mm, not ${pilot} mm`).toBe(true);
    }
);
