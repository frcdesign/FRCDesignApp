import {
    blueAllianceUrl,
    modelPath
} from "../../../src/backend/features/aster/records-contract.ts";
import {
    type ArticlePicture,
    type Article,
    type ArticleExample,
    type ArticleHeld,
    type ArticleId,
    articlePath,
    type ArticleSection,
    ARTICLES
} from "./articles.ts";
import { LIBRARY_ROBOTS } from "./library-robots.ts";
import { TOPIC_IDS } from "./topics.ts";

/** By topic, or by id for a team's. */
export type Articles = Record<string, Article | undefined>;

export function isArticleId(id: string): id is ArticleId {
    return (
        (TOPIC_IDS as readonly string[]).includes(id) ||
        LIBRARY_ROBOTS.some((robot) => robot.id === id)
    );
}

function entriesOf(articles: Articles): [string, Article][] {
    return Object.entries(articles).flatMap(([topic, article]) =>
        article ? [[topic, article] as [string, Article]] : []
    );
}

/** The articles there are, for an agent to choose from. */
export function listArticles(app: string, articles: Articles = ARTICLES) {
    return entriesOf(articles).map(([topic, { title, intro, sections }]) => ({
        article: topic,
        title,
        intro,
        sections: sections.map((section) => section.title),
        url: app + articlePath(topic)
    }));
}

/** All of a section's, in the order they're shown. */
export function examplesOf({ ways = [], examples = [] }: ArticleSection) {
    return [...ways.flatMap((way) => way.examples ?? []), ...examples];
}

/** What an example's parts hold, one of which is drawn at a time. */
export function heldIn({ held }: Pick<ArticleExample, "held">): ArticleHeld[] {
    return held === undefined ? [] : [held].flat();
}

/** An article for a list of them, and which robots it shows where. */
export function summarizeArticle({ title, intro, sections }: Article) {
    return {
        title,
        intro,
        shows: sections.flatMap((section) =>
            [
                ...new Set(examplesOf(section).map(({ model }) => model?.robot))
            ].flatMap((robot) =>
                robot
                    ? [{ robot, section: section.id, title: section.title }]
                    : []
            )
        )
    };
}

/** The example an article's thumbnail is of: its own, or its first that's drawn, but for one of what not to do. */
export function picturedIn({
    picture,
    sections
}: Article): ArticlePicture | undefined {
    return (
        picture ??
        sections
            .flatMap(examplesOf)
            .find((example): example is ArticleExample & ArticlePicture =>
                Boolean(example.model && example.verdict !== "dont")
            )
    );
}

/** The same for examples that look the same. */
export function pictureKey(example: ArticlePicture): string {
    const { model, around, faint, from, isHighlighted } = example;
    const { robot, file, parts, view, pose } = model;
    return JSON.stringify([
        robot,
        file,
        parts,
        view,
        pose,
        around,
        faint,
        from,
        heldIn(example)[0]?.parts,
        isHighlighted
    ]);
}

/** A section that search found. */
export interface ArticleHit {
    topic: string;
    article: string;
    section: string;
    title: string;
}

const MAX_HITS = 20;

/** The sections with every word of a search in them or their article's title, those with one in a title first. */
export function searchArticles(articles: Articles, query: string) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const hits = entriesOf(articles).flatMap(([topic, article]) =>
        article.sections.flatMap((section): [ArticleHit, boolean][] => {
            const titles = `${article.title} ${section.title}`.toLowerCase();
            const all = `${titles} ${wordsOf(section)}`.toLowerCase();
            if (!words.every((word) => all.includes(word))) return [];
            const hit = {
                topic,
                article: article.title,
                section: section.id,
                title: section.title
            };
            return [[hit, words.some((word) => titles.includes(word))]];
        })
    );
    return hits
        .sort(([, a], [, b]) => Number(b) - Number(a))
        .slice(0, MAX_HITS)
        .map(([hit]) => hit);
}

function wordsOf(section: ArticleSection): string {
    const { text, points = [], alerts = [] } = section;
    const { ways = [] } = section;
    return [
        ...text,
        ...points,
        ...alerts.flatMap(({ title, text }) => [title, text]),
        ...ways.flatMap(({ title, text = "", goodFor = "", costs = "" }) => [
            title,
            text,
            goodFor,
            costs
        ]),
        ...examplesOf(section).flatMap((example) => [
            example.title,
            example.source ?? "",
            example.text
        ])
    ].join(" ");
}

/** An article for an agent, with every link whole. */
export function readArticle(
    topic: string,
    app: string,
    article: Article | undefined = (ARTICLES as Articles)[topic]
) {
    if (!article) return undefined;
    const { version, title, intro, sections, links } = article;
    return {
        title,
        version,
        url: app + articlePath(topic),
        about: "Show the person the ways and what each costs, and let them choose. Examples say what one robot did, and not that it's best",
        intro,
        sections: sections.map((section) => readSection(topic, section, app)),
        links
    };
}

function readSection(topic: string, section: ArticleSection, app: string) {
    const { id, title, text, ways, points, alerts, examples } = section;
    const whole = (words: string) => words.replaceAll("](/", `](${app}/`);
    return {
        id,
        title,
        url: app + articlePath(topic, id),
        text: text.map(whole),
        ways: ways?.map(({ examples, ...way }) => ({
            ...way,
            examples: examples?.map((example) => readExample(example, app))
        })),
        points: points?.map(whole),
        alerts: alerts?.map((alert) => ({
            ...alert,
            text: whole(alert.text)
        })),
        examples: examples?.map((example) => readExample(example, app))
    };
}

function readExample(example: ArticleExample, app: string) {
    const { title, source, text, verdict, links } = example;
    return { title, source, text, verdict, ...shownBy(example, app), links };
}

/** What's known of an example's robot, when it's a team's. */
export function recordOf({ model }: ArticleExample) {
    return LIBRARY_ROBOTS.find((robot) => robot.id === model?.robot)?.record;
}

function shownBy(example: ArticleExample, app: string) {
    const { model } = example;
    if (!model) return {};
    const record = recordOf(example);
    return {
        model: app + modelPath(model.robot, model),
        cad: record?.cadUrl,
        releaseThread: record?.threadUrl,
        blueAlliance: record && blueAllianceUrl(undefined, record)
    };
}
