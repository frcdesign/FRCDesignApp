/** Aster's own articles as what comments are on: all as one, as a robot is, with each section in place of an assembly. */
import {
    articlePlace,
    ARTICLES
} from "../../../../skill/src/assembly/articles.ts";
import type { TopicId } from "../../../../skill/src/assembly/topics.ts";
import type { Commented } from "./comments";
import { ARTICLES_ID } from "./contract";

export function commentedArticles(): Commented {
    return {
        id: ARTICLES_ID,
        manifest: {
            documents: Object.entries(ARTICLES).flatMap(
                ([topic, { sections }]) =>
                    sections.map(({ id }) => ({
                        file: articlePlace(topic as TopicId, id)
                    }))
            )
        }
    };
}
