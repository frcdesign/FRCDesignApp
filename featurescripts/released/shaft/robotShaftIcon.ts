/**
 * Robot shaft's icon: a long rounded hex shaft (like REX), going back from bottom right to top left, with a tapped hole
 * in its end. `fs gen` writes it to robotShaftIcon.svg (see docs/featurescripts/icons.md).
 */

import { Icon, type Shape, type XY, circle, intersection, polygon } from "../../../fs/src/cli/icons.ts";
import { radians } from "../../../fs/src/cli/sketches.ts";

export const FLATS = 7.0; // across its hex's flats
export const DIAMETER = FLATS * 1.12; // its rounding's diameter
export const CENTER = 19.5 - DIAMETER / 2 - 0.65; // its end's center, as low and right as its outline allows
export const DEPTH = 18.7 - DIAMETER - 0.3; // its length, going back: as long as fits

export function hexagon([x, y]: XY, acrossFlats: number): Shape {
    const radius = acrossFlats / Math.sqrt(3);
    return polygon(
        Array.from({ length: 6 }, (_, i): XY => [x + radius * Math.cos(radians(60 * i)), y + radius * Math.sin(radians(60 * i))])
    );
}

/** Drawn when `fs gen` asks for it, as drawing needs the geometry engine. */
export function ICON(): Icon {
    const end = intersection(hexagon([CENTER, CENTER], FLATS), circle([CENTER, CENTER], DIAMETER / 2));
    return new Icon().extrusion(end, DEPTH).through(circle([CENTER, CENTER], FLATS * 0.22), { depth: 0.6 });
}
