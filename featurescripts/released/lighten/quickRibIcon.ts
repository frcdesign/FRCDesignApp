/**
 * Quick rib's icon: a hub and spokes, as it sketches them: white circles (the holes it's given) joined by ribs, in
 * Onshape's rib color (as its Rib icon has), all in one outline. The circles are big and the outline thin, so they still
 * read at 20 px on Onshape's dark theme. `fs gen` writes it to quickRibIcon.svg (see docs/featurescripts/icons.md).
 */

import { FACE, Icon, OUTLINE, WHITE, type XY, buffer, circle, lineString, offset, union } from "../../../fs/src/cli/icons.ts";

export const HUB: XY = [10.0, 10.0];
export const SPOKES: XY[] = [
    [4.0, 4.0],
    [16.0, 4.0],
    [4.0, 16.0],
    [16.0, 16.0]
];
export const HUB_RADIUS = 3.6;
export const SPOKE_RADIUS = 3.0;
export const RIB = 3.2; // the ribs' width
export const LINE = 0.8; // outlines: thinner than Onshape's usual 1.3, which fills the circles in at 20 px

/** Drawn when `fs gen` asks for it, as drawing needs the geometry engine. */
export function ICON(): Icon {
    const ribs = union(SPOKES.map((spoke) => buffer(lineString([HUB, spoke]), RIB / 2, 2)));
    const discs = [circle(HUB, HUB_RADIUS), ...SPOKES.map((spoke) => circle(spoke, SPOKE_RADIUS))];
    const icon = new Icon().fill(offset(union([ribs, ...discs]), LINE / 2), OUTLINE).fill(offset(ribs, -LINE / 2), FACE);
    for (const disc of discs) icon.fill(offset(disc, -LINE / 2), OUTLINE).fill(offset(disc, -LINE), WHITE);
    return icon;
}
