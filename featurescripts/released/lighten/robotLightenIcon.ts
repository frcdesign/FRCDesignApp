/**
 * Robot lighten's icon: the plate icon (../plate/Plate_v2.svg) lightened. A hole in each corner, centered on the
 * corner's round, and one pocket between them, leaving a wall of one thickness along the edges and around the holes,
 * rounded where they meet. `fs gen` writes it to robotLightenIcon.svg (see docs/featurescripts/icons.md).
 */

import { Icon, OUTLINE_WIDTH, circle, difference, offset, roundCorners, roundedRectangle } from "../../../fs/src/cli/icons.ts";

export const X0 = 3.0; // the plate's face
export const X1 = 19.0;
export const CORNER = 3.4; // its corners' radius, which the holes are centered on
export const DEPTH = 2.2; // its thickness, going back
export const WALL = 0.85;
export const FILLET = 1.4; // where the walls around the holes meet the walls along the edges

/** Drawn when `fs gen` asks for it, as drawing needs the geometry engine. */
export function ICON(): Icon {
    const face = roundedRectangle(X0, X0, X1, X1, CORNER);
    const inside = offset(face, -OUTLINE_WIDTH / 2);
    // The holes, as big as a wall between them and the face's edge allows
    const radius = CORNER - OUTLINE_WIDTH / 2 - WALL;
    const holes = [X0 + CORNER, X1 - CORNER].flatMap((x) => [X0 + CORNER, X1 - CORNER].map((y) => circle([x, y], radius)));
    let pocket = offset(inside, -WALL);
    for (const hole of holes) pocket = difference(pocket, offset(hole, WALL));
    const icon = new Icon().extrusion(face, DEPTH).through(roundCorners(pocket, FILLET));
    for (const hole of holes) icon.through(hole, { depth: 0.6 });
    return icon;
}
