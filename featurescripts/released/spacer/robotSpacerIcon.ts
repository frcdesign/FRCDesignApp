/**
 * Robot spacer's icon: a thin round spacer with a hex bore all the way through it, its corners drawn along its wall.
 * `fs gen` writes it to robotSpacerIcon.svg (see docs/featurescripts/icons.md).
 */

import { Icon, type Shape, type XY, circle, polygon } from "../../../fs/src/cli/icons.ts";
import { radians } from "../../../fs/src/cli/sketches.ts";

export const RADIUS = 7.8;
export const THICKNESS = 1.5;
export const FLATS = 9.4; // across its bore's flats
export const CENTER = 20 - RADIUS - 1.0; // its face's center, as low and right as its outline allows

export function hexagon([x, y]: XY, acrossFlats: number): Shape {
    const radius = acrossFlats / Math.sqrt(3);
    return polygon(
        Array.from({ length: 6 }, (_, i): XY => [x + radius * Math.cos(radians(60 * i)), y + radius * Math.sin(radians(60 * i))])
    );
}

/** Drawn when `fs gen` asks for it, as drawing needs the geometry engine. */
export function ICON(): Icon {
    const center: XY = [CENTER, CENTER];
    return new Icon()
        .extrusion(circle(center, RADIUS), THICKNESS)
        .through(hexagon(center, FLATS), { depth: THICKNESS, seeThrough: true, corners: 0.35 });
}
