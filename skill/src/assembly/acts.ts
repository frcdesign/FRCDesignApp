import type { Acts } from "./file.ts";
import { type Frame, inverse, pointFrom, type Vec3, within } from "./frames.ts";
import type { Entry, Part } from "./load.ts";

type Role = Acts["as"];

/** What a part that isn't the library's says it does. */
export function actsOf({ entry }: Pick<Entry, "entry">): Acts | undefined {
    return "acts" in entry ? entry.acts : undefined;
}

/** The same, if it's this. */
export function actsAs<R extends Role>(
    { entry }: Pick<Part, "entry">,
    role: R
): Extract<Acts, { as: R }> | undefined {
    const acts = actsOf(entry);
    return acts?.as === role ? (acts as Extract<Acts, { as: R }>) : undefined;
}

/** The axis a part turns about in its own axes, where it isn't its own Z. */
export function ownAxisOf({ entry }: Pick<Part, "entry">): Frame | undefined {
    const name = actsOf(entry)?.axis;
    return name === undefined ? undefined : entry.connectors.get(name)?.[0];
}

/** What a part turns about: Z of this. */
export function axisOf({ part, at }: { part: Part; at: Frame }): Frame {
    const own = ownAxisOf(part);
    return own ? within(at, own) : at;
}

/** Two corners of the box around a part, along the axis it turns about. */
export function boundsOnAxis(part: Part): readonly [Vec3, Vec3] {
    const own = ownAxisOf(part);
    const [low, high] = part.model.geometry.bounds;
    if (!own) return [low, high];
    const back = inverse(own);
    const corners = [low, high].flatMap(([x]) =>
        [low, high].flatMap(([, y]) =>
            [low, high].map(([, , z]) => pointFrom(back, [x, y, z]))
        )
    );
    const far = (pick: (...values: number[]) => number) =>
        [0, 1, 2].map((axis) =>
            pick(...corners.map((corner) => corner[axis]))
        ) as Vec3;
    return [far(Math.min), far(Math.max)];
}
