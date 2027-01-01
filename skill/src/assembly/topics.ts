/** What an article of ours can be on, but for one robot. A leaf: the app and the viewer read it too. */

/** Named in urls, and stored with every article, so one is never renamed. */
export const TOPIC_IDS = [
    "architecture",
    "arm-pivot",
    "bearing-retention",
    "belt-tension",
    "belts-and-chain",
    "bumpers",
    "chain-tension",
    "claw",
    "climber",
    "drivetrain",
    "electronics",
    "elevator",
    "fits",
    "frames",
    "gearbox",
    "indexer",
    "intake",
    "manufacturing",
    "materials",
    "motor-mounting",
    "motors",
    "organizing",
    "outside-frame",
    "pivot-hubs",
    "plates",
    "prints",
    "reefscape",
    "robot-parts",
    "sensing",
    "servicing",
    "shaft-retention",
    "shafts",
    "shooter",
    "tube-joints",
    "turret",
    "wheels",
    "wiring"
] as const;

export type TopicId = (typeof TOPIC_IDS)[number];
