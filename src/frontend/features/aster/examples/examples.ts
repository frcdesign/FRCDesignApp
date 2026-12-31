/** What Aster's page shows people made with it. Only what was recorded as it happened goes in. */
import { m } from "../../../paraglide/messages";
import anchorChute from "./anchor-chute.webp";
import bridgeLift from "./bridge-lift.webp";
import coralRobot from "./coral-robot.webp";
import tunnelRunner from "./tunnel-runner.webp";

/** What a run took, from the run itself. */
export interface AiRun {
    /** As people know it, such as "Opus 5.6", with its effort where that was recorded. */
    model: string;
    /** From each prompt to its end, everything it waited on included. */
    minutes: number;
}

export interface MadeExample {
    id: string;
    name: () => string;
    description: () => string;
    picture: string;
    run: AiRun;
}

/** Block CAD and then the finished robot. */
const CORAL_RUN: AiRun = { model: "Opus 5.6 medium", minutes: 90 };

/** One prompt made all three, and two rounds of comments redid them. */
const BLOCKS_RUN: AiRun = { model: "Opus 5.6", minutes: 33 };

export const MADE_EXAMPLES: readonly MadeExample[] = [
    {
        id: "coral-robot",
        name: m.asterMadeCoralRobot,
        description: m.asterMadeCoralRobotDescription,
        picture: coralRobot,
        run: CORAL_RUN
    },
    {
        id: "tunnel-runner",
        name: m.asterMadeTunnelRunner,
        description: m.asterMadeTunnelRunnerDescription,
        picture: tunnelRunner,
        run: BLOCKS_RUN
    },
    {
        id: "bridge-lift",
        name: m.asterMadeBridgeLift,
        description: m.asterMadeBridgeLiftDescription,
        picture: bridgeLift,
        run: BLOCKS_RUN
    },
    {
        id: "anchor-chute",
        name: m.asterMadeAnchorChute,
        description: m.asterMadeAnchorChuteDescription,
        picture: anchorChute,
        run: BLOCKS_RUN
    }
];
