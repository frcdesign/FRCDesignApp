import {
    blueAllianceUrl,
    modelPath
} from "../../../src/backend/features/aster/methods-contract.ts";
import {
    type Article,
    type ArticleExample,
    articlePath,
    type ArticleSection,
    ARTICLES
} from "./articles.ts";
import { LIBRARY_METHODS, LIBRARY_ROBOTS } from "./library-robots.ts";
import type { TopicId } from "./topics.ts";

export type Articles = Partial<Record<TopicId, Article>>;

/** The articles there are, for an agent to choose from. */
export function listArticles(app: string, articles: Articles = ARTICLES) {
    return Object.entries(articles).map(([topic, { title, intro }]) => ({
        article: topic,
        title,
        intro,
        url: app + articlePath(topic as TopicId)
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

/** An article for an agent, with every link whole. */
export function readArticle(
    topic: TopicId,
    app: string,
    article: Article | undefined = ARTICLES[topic]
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

function readSection(topic: TopicId, section: ArticleSection, app: string) {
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
