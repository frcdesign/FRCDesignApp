import {
    blueAllianceUrl,
    modelPath
} from "../../../src/backend/features/aster/methods-contract.ts";
import {
    type Article,
    type ArticleExample,
    type ArticleId,
    articlePath,
    type ArticleSection,
    ARTICLES
} from "./articles.ts";
import { LIBRARY_METHODS, LIBRARY_ROBOTS } from "./library-robots.ts";
import { TOPIC_IDS } from "./topics.ts";

/** By topic, or by id for a team's. */
export type Articles = Record<string, Article | undefined>;

export function isArticleId(id: string): id is ArticleId {
    return (
        (TOPIC_IDS as string[]).includes(id) ||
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
    return entriesOf(articles).map(([topic, { title, intro }]) => ({
        article: topic,
        title,
        intro,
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
                ...new Set(
                    section.examples?.map(
                        ({ method, model }) => method?.robot ?? model?.robot
                    )
                )
            ].flatMap((robot) =>
                robot
                    ? [{ robot, section: section.id, title: section.title }]
                    : []
            )
        )
    };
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
    const { text, points = [], ways = [], examples = [] } = section;
    return [
        ...text,
        ...points,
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
    const { id, title, text, ways, points, examples } = section;
    const whole = (words: string) => words.replaceAll("](/", `](${app}/`);
    return {
        id,
        title,
        url: app + articlePath(topic, id),
        text: text.map(whole),
        ways,
        points: points?.map(whole),
        examples: examples?.map((example) => ({
            title: example.title,
            text: example.text,
            ...shownBy(example, app),
            links: example.links
        }))
    };
}

/** The library robot's method an example is about. */
export function methodOf({ method }: ArticleExample) {
    return (
        method &&
        LIBRARY_METHODS.find(
            ({ id, robot }) => id === method.id && robot.id === method.robot
        )
    );
}

/** What's known of an example's robot, when it's a team's. */
export function recordOf({ method, model }: ArticleExample) {
    const id = method?.robot ?? model?.robot;
    return LIBRARY_ROBOTS.find((robot) => robot.id === id)?.record;
}

function shownBy(example: ArticleExample, app: string) {
    const method = methodOf(example);
    if (method) {
        const { works, change, robot } = method;
        return {
            model: app + modelPath(robot.id, method),
            // Read from their CAD, so these aren't their reasons
            whatItIs: works,
            whatToWeigh: change,
            cad: recordOf(example)?.cadUrl,
            releaseThread: recordOf(example)?.threadUrl,
            blueAlliance: blueAllianceUrl(undefined, robot)
        };
    }
    return example.model
        ? {
              model: app + modelPath(example.model.robot, example.model),
              cad: recordOf(example)?.cadUrl,
              releaseThread: recordOf(example)?.threadUrl
          }
        : {};
}
