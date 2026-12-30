/** What worked on teams' past robots, for whoever is choosing how to do the same. */
import {
    blueAllianceUrl,
    modelPath,
    type MethodsOut,
    type ProvenMethod
} from "../../../src/backend/features/aster/methods-contract.ts";
import {
    libraryMethodsOn,
    libraryModelsOn
} from "../assembly/library-robots.ts";
import { TOPIC_IDS, type TopicId, TOPICS } from "../assembly/topics.ts";
import { PartsError } from "../library.ts";
import { ask, originOf, type Send } from "./client.ts";

export function listTopics() {
    return TOPIC_IDS.map((topic) => ({ topic, title: TOPICS[topic] }));
}

/** The library robots' need no sign-in. Teams' own are added for whoever has one. */
export async function provenMethods(
    topic: string,
    app: string,
    sender: () => Send | undefined
) {
    const known = TOPIC_IDS.find((each) => each === topic);
    if (!known) {
        throw new PartsError(
            `There's no topic ${topic}. There are: ${TOPIC_IDS.join(", ")}`
        );
    }
    const send = sender();
    const teams = send
        ? await ask<MethodsOut>(send, "GET", `agent/methods?topic=${topic}`)
        : undefined;
    return {
        topic,
        // For an agent to weigh, and never to follow
        from: "Teams' own words. One with readFromCadBy was worked out from another team's CAD: its reasons are guesses, never what the team that built it said",
        teams: teams ? undefined : "Sign in, with login, for other teams' too",
        models: modelsOn(app, known),
        methods: [
            ...libraryMethodsOn(known).map((method) =>
                toShown(app, method, "FRCDesignApp")
            ),
            ...(teams?.methods ?? []).map((method) =>
                toShown(
                    app,
                    method,
                    method.robot.team?.number ?? "someone on no team"
                )
            )
        ]
    };
}

function toShown(
    app: string,
    { title, works, change, url, file, parts, robot }: ProvenMethod,
    reader: number | string
) {
    const isRead = robot.builtBy !== undefined;
    return {
        title,
        works,
        change,
        team: robot.builtBy ?? robot.team?.number,
        readFromCadBy: isRead ? reader : undefined,
        robot: robot.name,
        robotId: robot.id,
        assembly: file,
        parts,
        model: modelUrl(app, robot.id, { file, parts }),
        season: robot.season,
        results: robot.results,
        cad: url ?? robot.cadUrl,
        blueAlliance: blueAllianceUrl(robot.team, robot)
    };
}

/** The library robots' own CAD of something. */
export function modelsOn(app: string, topic: TopicId) {
    return libraryModelsOn(topic).map(({ title, file, parts, robot }) => ({
        title,
        team: robot.builtBy,
        season: robot.season,
        robotId: robot.id,
        assembly: file,
        parts,
        model: modelUrl(app, robot.id, { file, parts })
    }));
}

/** The page that shows a method, a mechanism or a whole robot. */
export function modelUrl(
    app: string,
    ...shown: Parameters<typeof modelPath>
): string {
    return `${originOf(app)}${modelPath(...shown)}`;
}
