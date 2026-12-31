import {
    blueAllianceUrl,
    modelPath
} from "../../../src/backend/features/aster/records-contract.ts";
import {
    type Article,
    type ArticleExample,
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

/** An article for a list of them, and which robots it shows where. */
export function summarizeArticle({ title, intro, sections }: Article) {
    return {
        title,
        intro,
        shows: sections.flatMap((section) =>
            [
                ...new Set(section.examples?.map(({ model }) => model?.robot))
            ].flatMap((robot) =>
                robot
                    ? [{ robot, section: section.id, title: section.title }]
                    : []
            )
        )
    };
}

/** An example that's drawn. */
export type PicturedExample = Pick<ArticleExample, "around" | "held"> & {
    model: NonNullable<ArticleExample["model"]>;
};

/** The example an article's thumbnail is of: its first that's drawn, but for one of what not to do. */
export function picturedIn({ sections }: Article): PicturedExample | undefined {
    return sections
        .flatMap(({ examples = [] }) => examples)
        .find((example): example is ArticleExample & PicturedExample =>
            Boolean(example.model && example.verdict !== "dont")
        );
}

/** The same for examples that look the same. */
export function pictureKey({ model, around, held }: PicturedExample): string {
    const { robot, file, parts, view } = model;
    return JSON.stringify([robot, file, parts, view, around, held?.parts]);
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
    const { text, points = [], rules = [] } = section;
    const { ways = [], examples = [] } = section;
    return [
        ...text,
        ...points,
        ...rules.map((rule) => rule.text),
        ...ways.flatMap((way) => [way.title, way.goodFor, way.costs]),
        ...examples.flatMap((example) => [example.title, example.text])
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
    const { id, title, text, ways, points, rules, examples } = section;
    const whole = (words: string) => words.replaceAll("](/", `](${app}/`);
    return {
        id,
        title,
        url: app + articlePath(topic, id),
        text: text.map(whole),
        ways,
        points: points?.map(whole),
        rules: rules?.map((rule) => ({ ...rule, text: whole(rule.text) })),
        examples: examples?.map((example) => ({
            title: example.title,
            text: example.text,
            verdict: example.verdict,
            ...shownBy(example, app),
            links: example.links
        }))
    };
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
