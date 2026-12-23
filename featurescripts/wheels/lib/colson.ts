/**
 * WCP's Colson Performa wheels, built by `buildColsonWheel` (colsonWheel.fs): a rounded tread on a wider core, recessed
 * round its hub in both faces, with ribs across the recess on the larger ones. Lengths are in millimeters, measured once
 * off each of WCP's STEP files.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm } from "../../../fs/src/cli/tables.ts";
import { roundBore } from "./common.ts";
import type { ModelSize, WheelKind } from "./kind.ts";

/** Diameters `face` at the core's face and `floor` at the recess's floor: its walls are drafted. */
interface Wall {
    face: number;
    floor: number;
}

interface ColsonWheel extends ModelSize {
    /** The hub's diameter at its ends, `width` apart. */
    hubDiameter: number;
    core: { width: number; diameter: number };
    /** The tread's sides, from `innerWidth` apart at the core to `outerWidth` where they round into its crown. */
    tread: { innerWidth: number; outerWidth: number; faceDiameter: number; edgeDiameter: number; edgeWidth: number };
    /** `floor` is its height above the wheel's middle. */
    recess: { hub: Wall; rim: Wall; floor: number };
    /** Across the recess, up to `height` above the wheel's middle. */
    ribs?: { count: number; width: number; height: number };
    bore: number;
}

const WHEELS: Record<string, ColsonWheel> = {
    "wcp/WCP-1532": {
        diameter: 76.2,
        width: 26.194,
        hubDiameter: 25.4,
        core: { width: 22.225, diameter: 57.15 },
        tread: { innerWidth: 19.11, outerWidth: 17.984, faceDiameter: 72.52, edgeDiameter: 75.414, edgeWidth: 14.986 },
        recess: { hub: { face: 26.098, floor: 28.336 }, rim: { face: 49.53, floor: 48.41 }, floor: 4.762 },
        bore: 11.302,
        volume: 75688.654,
        color: "#808080"
    },
    "wcp/WCP-1535": {
        diameter: 127,
        width: 41.275,
        hubDiameter: 44.45,
        core: { width: 38.1, diameter: 101.092 },
        tread: { innerWidth: 34.984, outerWidth: 33.328, faceDiameter: 122.516, edgeDiameter: 125.41, edgeWidth: 30.332 },
        recess: { hub: { face: 44.728, floor: 47.372 }, rim: { face: 73.154, floor: 70.51 }, floor: 3.937 },
        ribs: { count: 4, width: 4.826, height: 13.5 },
        bore: 30.226,
        volume: 367078.744,
        color: "#B0B0B0"
    },
    "wcp/WCP-1536": {
        diameter: 152.4,
        width: 41.275,
        hubDiameter: 49.276,
        core: { width: 38.1, diameter: 126.492 },
        tread: { innerWidth: 34.984, outerWidth: 33.328, faceDiameter: 147.918, edgeDiameter: 150.812, edgeWidth: 30.332 },
        recess: { hub: { face: 49.836, floor: 55.436 }, rim: { face: 95.494, floor: 92.694 }, floor: 3.175 },
        ribs: { count: 4, width: 4.826, height: 11.5 },
        bore: 30.226,
        volume: 498130.981,
        color: "#B0B0B0"
    }
};

const wallFields = ({ face, floor }: Wall): string => fsFields({ face: mm(face), floor: mm(floor) });

export const COLSON: WheelKind = {
    id: "colson",
    models: Object.keys(WHEELS),
    sizes: WHEELS,
    fields({ model }) {
        const { diameter, width, hubDiameter, core, tread, recess, ribs, bore } = WHEELS[model]!;
        return {
            diameter: mm(diameter),
            width: mm(width),
            hubDiameter: mm(hubDiameter),
            coreWidth: mm(core.width),
            coreDiameter: mm(core.diameter),
            treadInnerWidth: mm(tread.innerWidth),
            treadOuterWidth: mm(tread.outerWidth),
            faceDiameter: mm(tread.faceDiameter),
            edgeDiameter: mm(tread.edgeDiameter),
            edgeWidth: mm(tread.edgeWidth),
            recess: fsFields({ hub: wallFields(recess.hub), rim: wallFields(recess.rim), floor: mm(recess.floor) }),
            ...(ribs ? { ribs: fsFields({ count: String(ribs.count), width: mm(ribs.width), height: mm(ribs.height) }) } : {}),
            bore: roundBore(bore)
        };
    },
    tolerance: 0.01
};
