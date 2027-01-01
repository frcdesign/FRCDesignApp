import type { ArticleId } from "../../../../skill/src/assembly/articles.ts";
import {
    LIBRARY_ROBOTS,
    type LibraryRobot
} from "../../../../skill/src/assembly/library-robots.ts";
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";
import { m } from "../../paraglide/messages";

const GROUPS = [
    "start",
    "planning",
    "mechanisms",
    "drivetrain",
    "power",
    "structure",
    "making",
    "electronics",
    "games",
    "robots"
] as const;

type ArticleGroup = (typeof GROUPS)[number];

/** In the order they're listed. Those in `start` are read in theirs. */
const GROUP_OF: Record<TopicId, ArticleGroup> = {
    "robot-parts": "start",
    materials: "start",
    servicing: "start",
    fits: "start",
    shafts: "start",
    motors: "start",
    architecture: "planning",
    intake: "mechanisms",
    wheels: "mechanisms",
    indexer: "mechanisms",
    "arm-pivot": "mechanisms",
    "pivot-hubs": "mechanisms",
    elevator: "mechanisms",
    claw: "mechanisms",
    shooter: "mechanisms",
    turret: "mechanisms",
    climber: "mechanisms",
    bumpers: "drivetrain",
    drivetrain: "drivetrain",
    "outside-frame": "drivetrain",
    gearbox: "power",
    "belts-and-chain": "power",
    "belt-tension": "power",
    "chain-tension": "power",
    "motor-mounting": "power",
    "bearing-retention": "power",
    frames: "structure",
    organizing: "structure",
    plates: "structure",
    manufacturing: "making",
    prints: "making",
    "shaft-retention": "power",
    "tube-joints": "structure",
    electronics: "electronics",
    sensing: "electronics",
    wiring: "electronics",
    reefscape: "games"
};

const ORDER: string[] = [
    ...Object.keys(GROUP_OF),
    ...LIBRARY_ROBOTS.map(({ id }) => id)
];

export function robotOf(id: string): LibraryRobot | undefined {
    return LIBRARY_ROBOTS.find((robot) => robot.id === id);
}

/** What a list of articles calls one. */
export function articleName(topic: string, { title }: { title: string }) {
    return robotOf(topic)?.name ?? title;
}

/** Those with any articles, in order. */
export function groupArticles<T extends { topic: ArticleId }>(
    articles: T[]
): { group: ArticleGroup; articles: T[] }[] {
    const groupOf = ({ topic }: T): ArticleGroup =>
        topic in GROUP_OF ? GROUP_OF[topic as TopicId] : "robots";
    const ordered = articles.toSorted(
        (a, b) => ORDER.indexOf(a.topic) - ORDER.indexOf(b.topic)
    );
    return GROUPS.map((group) => ({
        group,
        articles: ordered.filter((article) => groupOf(article) === group)
    })).filter(({ articles }) => articles.length > 0);
}

export function groupName(group: ArticleGroup): string {
    switch (group) {
        case "start":
            return m.asterArticleStart();
        case "planning":
            return m.asterArticlePlanning();
        case "mechanisms":
            return m.asterArticleMechanisms();
        case "drivetrain":
            return m.asterArticleDrivetrain();
        case "power":
            return m.asterArticlePower();
        case "structure":
            return m.asterArticleStructure();
        case "making":
            return m.asterArticleMaking();
        case "electronics":
            return m.asterArticleElectronics();
        case "games":
            return m.asterArticleGames();
        case "robots":
            return m.asterArticleRobots();
    }
}

export function groupDescription(group: ArticleGroup): string | undefined {
    return group === "start" ? m.asterArticleStartDescription() : undefined;
}
