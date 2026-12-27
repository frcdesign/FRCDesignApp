import type { Mover } from "../../../../skill/src/assembly/motion.ts";
import { m } from "../../paraglide/messages";

type Kind = Pick<Mover, "type" | "units">;

function digitsOf({ type, units }: Kind): number {
    return type === "slide" && units === "in" ? 2 : 1;
}

/** As close as a drag needs to be. */
export function roundAmount(amount: number, mover: Kind): number {
    return Number(amount.toFixed(digitsOf(mover)));
}

/** How far something has moved, as its file would say it. */
export function formatAmount(amount: number, mover: Kind): string {
    const value = roundAmount(amount, mover).toFixed(digitsOf(mover));
    if (mover.type === "turn") return m.assemblyViewerDegrees({ value });
    return mover.units === "in"
        ? m.assemblyViewerInches({ value })
        : m.assemblyViewerMillimeters({ value });
}
