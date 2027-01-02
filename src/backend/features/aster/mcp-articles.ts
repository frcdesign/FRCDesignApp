/** What an agent reads, adds and changes of articles. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { piecesOf } from "../../../../skill/src/assembly/article-marks.ts";
import { articlePath } from "../../../../skill/src/assembly/articles.ts";
import {
    isArticleId,
    listArticles,
    readArticle
} from "../../../../skill/src/assembly/read-article.ts";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { mcpTool } from "../agents/mcp";
import { getMyTeams } from "../teams/store";
import { teamLabel } from "../teams/contract";
import {
    addArticle,
    changeArticle,
    listReadableArticles
} from "./article-routes";
import { describeMarks, requireGreenUntouched } from "./article-marks";
import { getUnchangedArticle, readContent } from "./articles";
import { MAX_ARTICLE_LENGTH } from "./articles-contract";
import { CHECK_PIECES, CHECKS } from "./checks";
import { CHECKS_TOPIC } from "./checks-contract";
import { ARTICLES_ID, MAX_VERSION_NOTE_LENGTH } from "./contract";
import { canCommentOnExamples } from "./examples";
import { requireChangeableArticle } from "./guards";

const topic = z
    .string()
    .max(100)
    .describe(
        "A topic, a library robot's id, or the id of a team's own article"
    );

/** An article as its file would hold it, for edits to match. */
const textOf = (article: object) => JSON.stringify(article, null, 4);

export const ARTICLE_TOOLS = {
    read_article: mcpTool({
        description:
            "An article from Aster's wiki, on ways to build part of a robot, such as driving an arm or rigging an elevator: what each way costs, and real robots that did it. Some are on one team's robot: how it's laid out, and what they learned. Your person's teams' own are here too. A check's `article` names the one it's about, before the #. Without a topic, lists them. For an admin's agent, `checks` is what every check and guide says.",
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
            const { all: articles } = await listReadableArticles(c);
            if (!topic) return listArticles(origin, articles);
            if (topic === CHECKS_TOPIC && (await canCommentOnExamples(c))) {
                return {
                    about: "These are written in the repository, in skill/src/assembly and skill/checks/ours, so publish_article can't change them. What a check only knows once it has looked is in brackets.",
                    checks: CHECKS.checks,
                    guides: CHECKS.guides,
                    marks: await describeMarks(
                        getDb(c.env.DB),
                        topic,
                        CHECK_PIECES
                    )
                };
            }
            const article = articles[topic];
            if (!article) {
                throw handledError(
                    `There's no article on that. There are: ${Object.keys(articles).join(", ")}`,
                    HttpStatus.NOT_FOUND
                );
            }
            const marks =
                isArticleId(topic) && (await canCommentOnExamples(c))
                    ? await describeMarks(
                          getDb(c.env.DB),
                          topic,
                          piecesOf(article)
                      )
                    : undefined;
            if (!isForEditing) {
                return { ...readArticle(topic, origin, article), marks };
            }
            return marks
                ? `${textOf(article)}\n\nNot part of the JSON, its marks: ${textOf(marks)}`
                : textOf(article);
        }
    }),
    add_article: mcpTool({
        description:
            "Adds an article that only one of your person's teams reads, such as how the team builds its intakes, or what it learned from a robot. Write one only when a person asks. Read any article with isForEditing first, for the form it takes. An example's model can name the team's own robot by its id.",
        input: z.object({
            team: z
                .string()
                .optional()
                .describe(
                    "The team's id. Without it, your person's only team, or them alone if they're on none"
                ),
            content: z
                .string()
                .max(MAX_ARTICLE_LENGTH)
                .describe("All of its JSON, as read_article gives it")
        }),
        run: async (c, { team, content }) => {
            const teamId = team ?? (await onlyTeamOf(c));
            const { id } = await addArticle(c, { teamId, content }, "ai");
            return { topic: id, url: c.env.APP_URL + articlePath(id) };
        }
    }),
    publish_article: mcpTool({
        description: `Changes an article at once: one of Aster's own for everyone, for an admin's agent, or a team's own. They can undo it. Read it with isForEditing first. Say what's true of any robot in a section, and what one robot did in an example. An example's title is what it shows, and its source whose it is, such as FRC 1678, 2023. An example to copy or avoid has a verdict of do, dont or maybe, which frames it with that word: never tell good from bad by a part's color. A section's alerts are for the rare thing few would guess, with a title that says it. Leave out what goes without saying. Comments on Aster's own are under the robot id "${ARTICLES_ID}", and on a team's under the article's id, each with the topic#section and any words it quotes.`,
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
                .describe("What changed and why, for whoever reads it"),
            comment: z
                .string()
                .max(100)
                .optional()
                .describe("The id of the comment it answers"),
            green: z
                .enum(["asked", "fix"])
                .optional()
                .describe(
                    "Only for a change to what an admin marked green: `asked` where a person asked for that very change, `fix` for a technical fix or formatting that leaves what it says and shows alone"
                )
        }),
        run: async (
            c,
            { topic, base, edits = [], content, note, comment, green }
        ) => {
            const access = await requireChangeableArticle(c, topic);
            const db = getDb(c.env.DB);
            const live = await getUnchangedArticle(db, topic, base);
            const changed = edits.reduce(edited, content ?? textOf(live));
            if (isArticleId(topic) && !green) {
                const after = readContent(changed, base + 1);
                await requireGreenUntouched(db, topic, live, after);
            }
            const { version } = await changeArticle(
                c,
                access,
                { base, content: changed, note, commentId: comment },
                "ai"
            );
            const { origin } = new URL(c.req.url);
            return { version, url: origin + articlePath(topic) };
        }
    })
};

/** Their team where they're on one, and none where they're on their own. */
export async function onlyTeamOf(c: AppContext): Promise<string | undefined> {
    const teams = await getMyTeams(getDb(c.env.DB), await c.var.getUserId());
    if (teams.length < 2) return teams.at(0)?.id;
    const named = teams.map(({ id, first }) => `${teamLabel(first)} is ${id}`);
    throw handledError(
        `Say which team it's for: ${named.join(", ")}.`,
        HttpStatus.BAD_REQUEST
    );
}

function edited(text: string, edit: { old: string; new: string }): string {
    const count = text.split(edit.old).length - 1;
    if (count === 1) return text.replace(edit.old, () => edit.new);
    throw handledError(
        `This is in the article ${count} times, not once: ${edit.old}`,
        HttpStatus.BAD_REQUEST
    );
}
