import {
    blueAllianceUrl,
    modelPath
} from "../../../src/backend/features/aster/methods-contract.ts";
import {
    type ArticleExample,
    articlePath,
    type ArticleSection,
    ARTICLES,
    type Excerpt
} from "./articles.ts";
import { LIBRARY_METHODS, LIBRARY_ROBOTS } from "./library-robots.ts";
import type { TopicId } from "./topics.ts";

/** The articles there are, for an agent to choose from. */
export function listArticles(app: string) {
    return Object.entries(ARTICLES).map(([topic, { title, intro }]) => ({
        article: topic,
        title,
        intro,
        url: app + articlePath(topic as TopicId)
    }));
}

/** An article for an agent, with every link whole. */
export function readArticle(topic: TopicId, app: string) {
    const article = ARTICLES[topic];
    if (!article) return undefined;
    const { title, intro, sections, links } = article;
    return {
        title,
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

/** Where an example's robot was published, when it's a team's. */
export function cadOf({ method, model }: ArticleExample): string | undefined {
    const id = method?.robot ?? model?.robot;
    return LIBRARY_ROBOTS.find((robot) => robot.id === id)?.record.cadUrl;
}

/** Each section of an article with an example from a robot. */
export function articleSectionsOn(robotId: string): Excerpt[] {
    return Object.entries(ARTICLES).flatMap(([topic, article]) =>
        article.sections
            .filter(({ examples = [] }) =>
                examples.some(
                    ({ method, model }) =>
                        (method?.robot ?? model?.robot) === robotId
                )
            )
            .map((section) => ({ topic: topic as TopicId, article, section }))
    );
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
            cad: cadOf(example),
            blueAlliance: blueAllianceUrl(undefined, robot)
        };
    }
    return example.model
        ? {
              model: app + modelPath(example.model.robot, example.model),
              cad: cadOf(example)
          }
        : {};
}
