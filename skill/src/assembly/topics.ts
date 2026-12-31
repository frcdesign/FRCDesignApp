/** What teams keep proven methods under, which guides and checks point to. A leaf: the app and the viewer read it too. */

import type { GuideId } from "./guides.ts";
import type { CheckName } from "./report.ts";

/** Stored with every method and named in urls, so one is never renamed. */
export const TOPICS = {
    "arm-pivot": "Arm pivots",
    "bearing-retention": "Holding bearings in",
    "belt-tension": "Tensioning belts",
    bumpers: "Bumper mounting",
    "chain-tension": "Tensioning chain",
    claw: "Claws and grippers",
    climber: "Climbers",
    drivetrain: "Drivetrains",
    electronics: "Electronics layout",
    elevator: "Elevators",
    fits: "Making parts fit",
    gearbox: "Gearboxes",
    indexer: "Moving game pieces",
    intake: "Intakes",
    manufacturing: "Designing parts you can make",
    materials: "Choosing a material",
    "motor-mounting": "Mounting motors",
    organizing: "Dividing up a robot",
    "outside-frame": "Surviving hits",
    plates: "Plates and pockets",
    prints: "3D printed parts",
    sensing: "Sensing a game piece",
    servicing: "Putting it together and fixing it",
    "shaft-retention": "Holding shafts in",
    shooter: "Shooters",
    "tube-joints": "Joining tubes",
    turret: "Turrets",
    wiring: "Wires that move"
} as const;

export type TopicId = keyof typeof TOPICS;

export const TOPIC_IDS = Object.keys(TOPICS) as [TopicId, ...TopicId[]];

const FOR_GUIDE: Partial<Record<GuideId, TopicId[]>> = {
    "arm-drives": ["arm-pivot", "chain-tension", "belt-tension"],
    bearings: ["bearing-retention"],
    electronics: ["electronics"],
    mechanisms: ["organizing"],
    motors: ["motor-mounting"],
    "outside-frame": ["outside-frame"],
    plates: ["plates"],
    prints: ["prints"],
    sensing: ["sensing"],
    tubes: ["tube-joints"]
};

/** Closer than its guide's, or for one with no guide. */
const FOR_CHECK: Partial<Record<CheckName, TopicId[]>> = {
    "arm-encoder": ["arm-pivot", "sensing"],
    "bumper-gap": ["bumpers"],
    "chain-run": ["chain-tension"],
    "energy-chain": ["wiring"],
    "gear-spacing": ["gearbox"],
    "motor-spacer": ["motor-mounting", "prints"],
    "print-gearbox": ["gearbox"],
    "shaft-slide": ["shaft-retention"],
    "tensioner-place": ["chain-tension"]
};

export function topicsOfGuide(guide: string | undefined): TopicId[] {
    return FOR_GUIDE[guide as GuideId] ?? [];
}

/** Where to look for how other teams solved what a check found. */
export function topicsFor(
    check: CheckName,
    guide: string | undefined
): TopicId[] {
    return FOR_CHECK[check] ?? topicsOfGuide(guide);
}
