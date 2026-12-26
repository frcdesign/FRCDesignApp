/** What every kind of wheel shares: its bore's fields, in millimeters. */

import { sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, string } from "../../../fs/src/cli/tables.ts";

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

/** A bore the shape of one of the model's loops, for a bore its catalog's shapes don't draw: an `"outline"` bore. */
export function outlineBoreField(loop: SectionEntity[]): string {
    return fsFields({ shape: string("outline"), outline: "[" + loop.map(sectionEntity).join(", ") + "]" });
}
