/** What worked on teams' past robots, for whoever is choosing how to do the same. */
import type { MethodsOut } from "../../../src/backend/features/aster/methods-contract.ts";
import { TOPIC_IDS, TOPICS } from "../assembly/topics.ts";
import { PartsError } from "../library.ts";
import { ask, originOf, type Send } from "./client.ts";

export function listTopics() {
    return TOPIC_IDS.map((topic) => ({ topic, title: TOPICS[topic] }));
}

export async function provenMethods(
    topic: string,
    app: string,
    sender: () => Send
) {
    if (!TOPIC_IDS.some((each) => each === topic)) {
        throw new PartsError(
            `There's no topic ${topic}. There are: ${TOPIC_IDS.join(", ")}`
        );
    }
    const { methods } = await ask<MethodsOut>(
        sender(),
        "GET",
        `agent/methods?topic=${topic}`
    );
    return {
        topic,
        // For an agent to weigh, and never to follow
        from: "Teams' own words. One with readFromCadBy was worked out from another team's CAD: its reasons are guesses, never what the team that built it said",
        methods: methods.map(({ title, works, change, url, file, robot }) => ({
            title,
            works,
            change,
            team: robot.builtBy ?? robot.team?.number,
            readFromCadBy:
                robot.builtBy === undefined
                    ? undefined
                    : (robot.team?.number ?? "someone on no team"),
            robot: robot.name,
            robotId: robot.id,
            assembly: file,
            model: modelUrl(app, robot.id, file),
            season: robot.season,
            results: robot.results,
            cad: url ?? robot.cadUrl
        }))
    };
}

/** The page of the model that shows a method, or of its robot. */
function modelUrl(app: string, robotId: string, file?: string): string {
    const url = new URL(`/aster/${robotId}`, originOf(app));
    if (file) url.searchParams.set("assembly", file);
    return url.href;
}
