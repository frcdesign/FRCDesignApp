/**
 * Every kind of sprocket (see kind.ts). WCP's hub sprockets are built from their family (`STYLES`), and a sprocket no
 * kind lists from its layers (`buildLayers` in sprockets.fs).
 */

import type { SprocketKind } from "./kind.ts";
import { BILLET, DOUBLE, HUB, PLATE } from "./measured.ts";
import { WCP_PLATE } from "./wcp.ts";

export const KINDS: readonly SprocketKind[] = [WCP_PLATE, HUB, DOUBLE, PLATE, BILLET];

const BY_PART = new Map<string, SprocketKind>();
for (const kind of KINDS) {
    for (const part of kind.parts) {
        const other = BY_PART.get(part);
        if (other) throw new Error(`${part} is in both ${other.id} and ${kind.id}`);
        BY_PART.set(part, kind);
    }
}

/** The kind building a sprocket, by its part number, or none for one still built from its layers. */
export const kindOf = (part: string): SprocketKind | undefined => BY_PART.get(part);
