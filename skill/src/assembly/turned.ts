/** Parts on a shaft, which CAD rarely turns to match it. */
import { axisOf, boundsOnAxis } from "./acts.ts";
import { inverse, pointFrom, scale, turnedAbout, within } from "./frames.ts";
import { holds, overlap } from "./overlap.ts";
import { type World, worldOf } from "./world.ts";

/** How far apart the ways to turn one are, in degrees. A hex bore looks the same every 60. */
const STEP = 2;
const SAME_AGAIN = 60;

/** Whether two parts only overlap as one isn't turned to match the shaft in its bore. */
export function isOnlyTurned(a: World, b: World): boolean {
    return isTurnedOn(a, b) || isTurnedOn(b, a);
}

function isTurnedOn(hub: World, shaft: World): boolean {
    if (!isInBore(hub, shaft)) return false;
    const about = axisOf(hub);
    const own = within(inverse(about), hub.at);
    for (let degrees = STEP; degrees < SAME_AGAIN; degrees += STEP) {
        const turn = within(about, turnedAbout("z", degrees));
        const { placed } = worldOf(hub.part, within(turn, own));
        if (overlap(placed, shaft.placed) === undefined) return true;
    }
    return false;
}

/** How far from its axis a shaft is looked for, in millimeters, since many are hollow. */
const RADII = [0, 3, 4.5, 5.5, 8, 12];
const AROUND = [0, 60, 120, 180, 240, 300];

/** Whether one part is all around another's axis, inside its bore. */
export function isInBore(hub: World, shaft: World): boolean {
    const about = axisOf(hub);
    const [low, high] = boundsOnAxis(hub.part);
    return [0.1, 0.5, 0.9].some((share) => {
        const along = low[2] + (high[2] - low[2]) * share;
        return RADII.some((radius) =>
            AROUND.every((degrees) => {
                const { x } = turnedAbout("z", degrees);
                const [across, up] = scale(x, radius);
                const spot = pointFrom(about, [across, up, along]);
                return holds(shaft.placed, spot) && !holds(hub.placed, spot);
            })
        );
    });
}
