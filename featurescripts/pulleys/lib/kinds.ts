/**
 * Every kind of pulley built from what's measured of its vendor's model, each by its own FeatureScript (see kind.ts).
 * A measured or molded pulley no kind lists is built by `layeredBody` (pulleys.fs), from its layers.
 */

import type { PulleyKind } from "./kind.ts";
import { MOLDED } from "./molded.ts";
import { TURNED } from "./turned.ts";

export const KINDS: readonly PulleyKind[] = [TURNED, MOLDED];

const BY_MODEL = new Map<string, PulleyKind>();
for (const kind of KINDS) {
    for (const model of kind.models) {
        const other = BY_MODEL.get(model);
        if (other) throw new Error(`${model} is in both ${other.id} and ${kind.id}`);
        BY_MODEL.set(model, kind);
    }
}

/** The kind building a pulley, by its part number, or none for one still built from its layers. */
export const kindOf = (partNumber: string): PulleyKind | undefined => BY_MODEL.get(partNumber);
