/** Measuring what every kind of wheel shares, off what's read of its model (`ModelMeasurements`), in millimeters. */

import type { SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import { sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import type { CatalogWheel, ModelMeasurements } from "../wheelTables.ts";

/** Measurements are kept to a micron. */
export const round = (value: number): number => pyRound(value, 3);

/** The points an entity is drawn through: a line's ends, an arc's three points, a circle's center, a spline's points. */
function entityPoints(entity: SectionEntity): [number, number][] {
    if ("line" in entity) return [entity.line.slice(0, 2), entity.line.slice(2)] as [number, number][];
    if ("arc" in entity) return [entity.arc.slice(0, 2), entity.arc.slice(2, 4), entity.arc.slice(4)] as [number, number][];
    if ("circle" in entity) return [entity.circle.slice(0, 2) as [number, number]];
    return entity.spline;
}

/** Every point an outline's entities are drawn through, as (radius, height). */
export function outlinePoints(outline: SectionFace[]): [number, number][] {
    return outline.flat(2).flatMap(entityPoints);
}

/** The radius of the outline's hole along the axis: its bore's, across a hex's flats. */
export function innerRadius(measured: ModelMeasurements): number {
    return Math.min(...outlinePoints(measured.outline).map(([x]) => x));
}

/**
 * A wheel's `bore` field, as `wheelBore` (wheelGeometry.fs) takes it: its shape from the catalog's bore, its size from
 * the model, since vendors size them their own way (The Thrifty Bot's 1/2 in hex is 12.88 mm across).
 */
export function boreField(measured: ModelMeasurements, wheel: CatalogWheel): string {
    const across = mm(round(2 * innerRadius(measured)));
    switch (wheel.bore) {
        case "HEX_1_2":
        case "HEX_1_2_STRETCH":
        case "HEX_3_8":
        case "HEX_5MM":
        case "HEX_14MM":
            return fsFields({ shape: string("hex"), across });
        case "ROUND_1":
        case "ROUND_1_2":
        case "ROUND_1_3":
        case "ROUND_14MM":
        case "ROUND_1_25_STRETCH":
        case "TUBE_1_25":
        case "BEARING_1_125":
            return fsFields({ shape: string("round"), across });
        case "MAX_SPLINE":
            return fsFields({ shape: string("maxSpline") });
        default:
            throw new Error(`${wheel.model}: ${wheel.bore} bores aren't measured yet (add them to boreField)`);
    }
}

/**
 * An 8 mm nub bore's `bore` field, as `wheelBore` takes an `"outline"`: the round bore, and the holes round it that
 * a motor's nub drives, as the model's layers hold them (circles off the axis, through every layer).
 */
export function nubBoreField(measured: ModelMeasurements): string {
    const holes = measured.cuts[0]!.faces.flatMap((face) => {
        const entity = face.length === 1 && face[0]!.length === 1 ? face[0]![0]! : undefined;
        return entity && "circle" in entity && Math.hypot(entity.circle[0], entity.circle[1]) > 1 ? [entity.circle] : [];
    });
    if (!holes.length) throw new Error("A nub bore has holes round it");
    const circles: SectionEntity[] = [{ circle: [0, 0, round(innerRadius(measured))] }, ...holes.map((circle) => ({ circle: circle.map(round) as [number, number, number] }))];
    return fsFields({ shape: string("outline"), outline: "[" + circles.map(sectionEntity).join(", ") + "]" });
}

/**
 * The `bore` field of a wheel on AndyMark's 8 mm nub: round, its size the narrowest of its slight taper. The nub's
 * screw holes are the wheel's own.
 */
export function roundNubBoreField(measured: ModelMeasurements): string {
    return fsFields({ shape: string("round"), across: mm(round(2 * innerRadius(measured))) });
}

/** A bore the shape of one of the model's loops, for a bore its catalog's shapes don't draw: an `"outline"` bore. */
export function outlineBoreField(loop: SectionEntity[]): string {
    return fsFields({ shape: string("outline"), outline: "[" + loop.map(sectionEntity).join(", ") + "]" });
}
