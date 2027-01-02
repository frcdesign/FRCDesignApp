/** Ways to look at only some of a robot, worked out from its file. A leaf: the app and the viewer read it too. */

/** Named in urls and by articles, so one is never renamed. */
export const VIEW_IDS = [
    "rigging",
    "plates",
    "mechanisms",
    "sequences",
    "running",
    "connections",
    "sizes"
] as const;

export type ViewId = (typeof VIEW_IDS)[number];

/** An example's `moves` for everything its view shows moving, or the whole robot's. */
export const ALL_MOVES = "all";
