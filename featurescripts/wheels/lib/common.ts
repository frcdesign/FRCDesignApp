/** What every kind of wheel shares: its bore's fields, and measuring a model's (`Measured`), in millimeters. */

import { sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import type { CatalogWheel } from "../wheelTables.ts";

/** A hex bore's `bore` field, as `wheelBore` (wheelGeometry.fs) takes it: `across` its flats. */
export const hexBore = (across: number): string => fsFields({ shape: string("hex"), across: mm(across) });

/** A round bore's `bore` field. */
export const roundBore = (across: number): string => fsFields({ shape: string("round"), across: mm(across) });

/** A MAXSpline bore's `bore` field. */
export const maxSplineBore = (): string => fsFields({ shape: string("maxSpline") });

/** AndyMark's 8 mm nub's `bore` field: round, with the 3.5 mm holes its screws drive, each at a center. */
export function nubBore(holes: readonly (readonly [number, number])[]): string {
    return outlineBoreField([{ circle: [0, 0, 4] }, ...holes.map(([x, y]): SectionEntity => ({ circle: [x, y, 1.75] }))]);
}

/** A model's measured outline: its section along the axis, as faces of loops. */
interface Measured {
    outline: SectionEntity[][][];
}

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
export function outlinePoints(outline: SectionEntity[][][]): [number, number][] {
    return outline.flat(2).flatMap(entityPoints);
}

/** The radius of the outline's hole along the axis: its bore's, across a hex's flats. */
export function innerRadius(measured: Measured): number {
    return Math.min(...outlinePoints(measured.outline).map(([x]) => x));
}

/**
 * A wheel's `bore` field, as `wheelBore` (wheelGeometry.fs) takes it: its shape from the catalog's bore, its size from
 * the model, since vendors size them their own way (The Thrifty Bot's 1/2 in hex is 12.88 mm across).
 */
export function boreField(measured: Measured, wheel: CatalogWheel): string {
    const across = round(2 * innerRadius(measured));
    switch (wheel.bore) {
        case "HEX_1_2":
        case "HEX_1_2_STRETCH":
        case "HEX_3_8":
        case "HEX_5MM":
        case "HEX_14MM":
            return hexBore(across);
        case "ROUND_1":
        case "ROUND_1_2":
        case "ROUND_1_3":
        case "ROUND_14MM":
        case "ROUND_1_25_STRETCH":
        case "TUBE_1_25":
        case "BEARING_1_125":
            return roundBore(across);
        case "MAX_SPLINE":
            return maxSplineBore();
        default:
            throw new Error(`${wheel.model}: ${wheel.bore} bores aren't measured yet (add them to boreField)`);
    }
}

/**
 * The `bore` field of a wheel on AndyMark's 8 mm nub: round, its size the narrowest of its slight taper. The nub's
 * screw holes are the wheel's own.
 */
export function roundNubBoreField(measured: Measured): string {
    return fsFields({ shape: string("round"), across: mm(round(2 * innerRadius(measured))) });
}

/** A bore the shape of one of the model's loops, for a bore its catalog's shapes don't draw: an `"outline"` bore. */
export function outlineBoreField(loop: SectionEntity[]): string {
    return fsFields({ shape: string("outline"), outline: "[" + loop.map(sectionEntity).join(", ") + "]" });
}
