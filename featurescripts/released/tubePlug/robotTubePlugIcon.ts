/**
 * Robot tube plug's icon: the open end of a box tube, with its plug sliding into it, its screw holes showing.
 */

import { circle, Icon, roundedRectangle } from "../../../fs/src/cli/icons.ts";

export function ICON(): Icon {
    const tube = roundedRectangle(5, 5, 19, 19, 0.8);
    const plug = roundedRectangle(7.6, 7.6, 16.4, 16.4, 0.6);
    return new Icon()
        .extrusion(tube, 3.5)
        .outlined(plug, "#999")
        .fill(circle([12, 12], 1.9), "#333");
}
