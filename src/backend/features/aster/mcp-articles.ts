/** What an agent reads and changes of Aster's own articles. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { articlePath } from "../../../../skill/src/assembly/articles.ts";
import {
    isArticleId,
    listArticles,
    readArticle
} from "../../../../skill/src/assembly/read-article.ts";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { mcpTool } from "../agents/mcp";
import { changeArticle, requireArticleAdmin } from "./article-routes";
import { getUnchangedArticle, listLiveArticles } from "./articles";
import { ARTICLES_ID, MAX_VERSION_NOTE_LENGTH } from "./contract";

const topic = z
    .string()
    .max(100)
    .refine(isArticleId, "There's no such article")
    .describe("A topic, or a library robot's id");

/** An article as its file would hold it, for edits to match. */
const textOf = (article: object) => JSON.stringify(article, null, 4);

export const ARTICLE_TOOLS = {
    read_article: mcpTool({
        description:
            "An article on ways to build part of a robot, such as driving an arm or rigging an elevator: what each way costs, and real robots that did it. Some are on one team's robot: how it's laid out, and what they learned. A check's `article` names the one it's about, before the #. Without a topic, lists them.",
        input: z.object({
            topic: topic.optional(),
            isForEditing: z
                .boolean()
                .optional()
                .describe("The JSON it's kept as, for publish_article")
        }),
        isReadOnly: true,
        run: async (c, { topic, isForEditing }) => {
            const { origin } = new URL(c.req.url);
            const articles = await listLiveArticles(getDb(c.env.DB));
            if (!topic) return listArticles(origin, articles);
            const article = articles[topic];
            if (!article) {
                throw handledError(
                    `There's no article on that. There are: ${Object.keys(articles).join(", ")}`,
                    HttpStatus.NOT_FOUND
                );
            }
            return isForEditing
                ? textOf(article)
                : readArticle(topic, origin, article);
        }
    }),
    publish_article: mcpTool({
        description: `Changes one of Aster's own articles for everyone, at once, for an admin's agent. An admin can undo it. Read it with isForEditing first. Say what's true of any robot in a section, and what one robot did in an example. Comments on articles are under the robot id "${ARTICLES_ID}", each with the topic#section and any words it quotes.`,
        input: z.object({
            topic,
            base: z.int().describe("The version you read"),
            edits: z
                .array(z.object({ old: z.string().min(1), new: z.string() }))
                .optional()
                .describe(
                    "Replacements in its JSON, each of text that's there exactly once"
                ),
            content: z
                .string()
                .optional()
                .describe("All of its JSON, in place of edits"),
            note: z
                .string()
                .trim()
                .min(1)
                .max(MAX_VERSION_NOTE_LENGTH)
                .describe("What changed and why, for the admins"),
            comment: z
                .string()
                .max(100)
                .optional()
                .describe("The id of the comment it answers")
        }),
        run: async (c, { topic, base, edits = [], content, note, comment }) => {
            await requireArticleAdmin(c);
            const live = await getUnchangedArticle(
                getDb(c.env.DB),
                topic,
                base
            );
            const changed = edits.reduce(edited, content ?? textOf(live));
            const { version } = await changeArticle(
                c,
                topic,
                { base, content: changed, note, commentId: comment },
                "ai"
            );
            const { origin } = new URL(c.req.url);
            return { version, url: origin + articlePath(topic) };
        }
    })
};

function edited(text: string, edit: { old: string; new: string }): string {
    const count = text.split(edit.old).length - 1;
    if (count === 1) return text.replace(edit.old, () => edit.new);
    throw handledError(
        `This is in the article ${count} times, not once: ${edit.old}`,
        HttpStatus.BAD_REQUEST
    );
}
