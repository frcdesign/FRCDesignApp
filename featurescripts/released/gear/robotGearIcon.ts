/**
 * Robot gear's icon: a thin spur gear of eight teeth with a hex bore all the way through it, as Robot spacer's is. `fs
 * gen` writes it to robotGearIcon.svg (see docs/featurescripts/icons.md).
 */

import { Icon, type Shape, type XY, circle, polygon, roundCorners, union } from "../../../fs/src/cli/icons.ts";
import { radians } from "../../../fs/src/cli/sketches.ts";

export const TIP = 8.0; // its tips' radius
export const ROOT = 5.7; // its roots'
export const TEETH = 8;
export const THICKNESS = 1.6;
export const FLATS = 5.6; // across its bore's flats
export const CENTER = 20 - TIP - 0.8; // its face's center, as low and right as its outline allows

export function hexagon([x, y]: XY, acrossFlats: number): Shape {
    const radius = acrossFlats / Math.sqrt(3);
    return polygon(
        Array.from({ length: 6 }, (_, i): XY => [x + radius * Math.cos(radians(60 * i)), y + radius * Math.sin(radians(60 * i))])
    );
}

/** Trapezoid teeth on its root circle, each 0.62 of the pitch wide at its root and 0.36 at its tip, slightly rounded. */
export function gear(center: XY): Shape {
    const [x, y] = center;
    const pitch = (2 * Math.PI) / TEETH;
    const points: XY[] = [];
    for (let tooth = 0; tooth < TEETH; tooth++) {
        const middle = (tooth + 0.5) * pitch;
        for (const [fraction, radius] of [
            [-0.31, ROOT],
            [-0.18, TIP],
            [0.18, TIP],
            [0.31, ROOT]
        ] as const) {
            const angle = middle + fraction * pitch;
            points.push([x + radius * Math.cos(angle), y + radius * Math.sin(angle)]);
        }
    }
    return roundCorners(union([polygon(points), circle(center, ROOT)]), 0.25);
}

/** Drawn when `fs gen` asks for it, as drawing needs the geometry engine. */
export function ICON(): Icon {
    const center: XY = [CENTER, CENTER];
    return new Icon()
        .extrusion(gear(center), THICKNESS)
        .through(hexagon(center, FLATS), { depth: THICKNESS, seeThrough: true, corners: 0.35 });
}
