/** The robot Aster's page follows from the rules to the field. Only what was recorded as it happened goes in. */
import { m } from "../../../paraglide/messages";
import anchorChute from "./anchor-chute.webp";
import bridgeLift from "./bridge-lift.webp";
import tunnelRunner from "./tunnel-runner.webp";

/** What an AI step took, from the run itself. */
export interface AiRun {
    /** As people know it, such as "Opus 5.6". */
    model: string;
    /** From the prompt to the end, everything it waited on included. */
    minutes: number;
}

/** The run that made {@link ARCHITECTURES}, from one prompt. */
export const BLOCKS_RUN: AiRun = { model: "Opus 5.6", minutes: 20 };

/** Undefined until there's a run to show, and the page says it's coming. */
export const REAL_CAD_RUN: AiRun | undefined = undefined;

export interface Criterion {
    id: "points" | "speed" | "climb" | "build" | "light";
    name: () => string;
}

export const CRITERIA: readonly Criterion[] = [
    { id: "points", name: m.asterJourneyPoints },
    { id: "speed", name: m.asterJourneySpeed },
    { id: "climb", name: m.asterJourneyClimb },
    { id: "build", name: m.asterJourneyBuild },
    { id: "light", name: m.asterJourneyLight }
];

export type Weights = Record<Criterion["id"], number>;

export interface Architecture {
    id: string;
    name: () => string;
    idea: () => string;
    picture: string;
    /** Each from 1 to 5. */
    scores: Weights;
}

export const ARCHITECTURES: readonly Architecture[] = [
    {
        id: "tunnel-runner",
        name: m.asterJourneyTunnelRunner,
        idea: m.asterJourneyTunnelRunnerIdea,
        picture: tunnelRunner,
        scores: { points: 3, speed: 5, climb: 1, build: 4, light: 5 }
    },
    {
        id: "bridge-lift",
        name: m.asterJourneyBridgeLift,
        idea: m.asterJourneyBridgeLiftIdea,
        picture: bridgeLift,
        scores: { points: 5, speed: 3, climb: 1, build: 2, light: 3 }
    },
    {
        id: "anchor-chute",
        name: m.asterJourneyAnchorChute,
        idea: m.asterJourneyAnchorChuteIdea,
        picture: anchorChute,
        scores: { points: 3, speed: 2, climb: 5, build: 3, light: 2 }
    }
];

/** Its scores, each counted as much as it matters. */
export function totalOf(architecture: Architecture, weights: Weights): number {
    return CRITERIA.reduce(
        (total, { id }) => total + architecture.scores[id] * weights[id],
        0
    );
}
