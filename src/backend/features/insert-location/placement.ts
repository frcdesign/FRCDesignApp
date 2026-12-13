/** Where a new insert location marker goes. */
import { type OnshapeBoundingBox } from "../../lib/onshape/types";

/** In metres; enough to grab the marker. */
const CLEARANCE = 0.01;

export type Point = [number, number, number];

/** In metres. Off the origin, so the marker isn't lost in its triad and a part on it shows it moved. */
export const MARKER_START: Point = [0, 0, 0.1];

/**
 * {@link MARKER_START} if nothing covers it, else just past the nearest face:
 * buried markers can't be grabbed and far-flung ones can't be found.
 */
export function toMarkerPoint(box: OnshapeBoundingBox | undefined): Point {
    if (!box) {
        return MARKER_START;
    }

    const axes: [number, number][] = [
        [box.lowX, box.highX],
        [box.lowY, box.highY],
        [box.lowZ, box.highZ]
    ];

    if (
        axes.some(
            ([low, high], axis) =>
                low > MARKER_START[axis] || high < MARKER_START[axis]
        )
    ) {
        return MARKER_START;
    }

    const exits = axes.flatMap(([low, high], axis) => [
        { axis, to: low - CLEARANCE, distance: MARKER_START[axis] - low },
        { axis, to: high + CLEARANCE, distance: high - MARKER_START[axis] }
    ]);
    const nearest = exits.reduce((best, exit) =>
        exit.distance < best.distance ? exit : best
    );

    const point: Point = [...MARKER_START];
    point[nearest.axis] = nearest.to;
    return point;
}
