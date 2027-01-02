/** What an agent with nothing installed does with a robot's comments: hears of them, answers them, and leaves its own. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import {
    answerOf,
    isAskedAfter,
    lastAt,
    PROPOSE_CHANGES,
    taggedOf
} from "../../../../skill/src/assembly/answering.ts";
import {
    COMMENT_TYPES,
    type PlacedComment
} from "../../../../skill/src/assembly/comment.ts";
import { extras } from "../../../../skill/src/assembly/comment-schema.ts";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { McpPicture, mcpTool } from "../agents/mcp";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { MAX_NEXT_CHECK_MINUTES } from "../push/contract";
import { noteCommentsChecked } from "../push/notify";
import { answer, comment, startOn } from "./comment-routes";
import {
    type Commented,
    getComment,
    listComments,
    openPicture
} from "./comments";
import {
    MAX_DESIGN_NAME_LENGTH,
    MAX_VERSION_NOTE_LENGTH,
    MAX_WAIT_SECONDS
} from "./contract";
import { requireCommentedDesign, requireTeamDesign } from "./guards";
import { waitForAsked } from "./listening";
import { robotId as robot } from "./mcp-input";
import { isProtected, propose } from "./proposals";

const MAX_WAIT_MINUTES = 60;

const PUBLISHING =
    "Publish each change yourself once its check agrees, without asking, with publish_change and this comment's id. The comment then shows its team what changed, with a way to undo it. Then answer. Only a workspace's changes stay off the robot until a person merges them.";

const PUBLISHING_ARTICLES =
    "These are on an article, not a robot: file is the topic#section, or topic#intro for its introduction, and quote the words it's about, or the title of the example. Read the article with read_article and isForEditing, then publish each change yourself, without asking, with publish_article and this comment's id. Then answer. One on wiki#intro is about the page that lists the articles, which only its code can change: tell your person, and answer once it has. One on checks# is on what a check says, by the check's id, or on a guide as guide:its id. Read the topic checks for what it says now. Only the repository can change it: do so there if you have it, and otherwise tell your person. A small fix changes only the words or the example it's about, and a large update can rewrite its section. There are no proposals for articles, so where one is asked for, reply with the new words instead.";

const commentId = z.string().describe("Its id, from read_comments");
const text = z.string().trim().min(1).max(10_000);
const parts = extras.parts.describe(
    "The names of the parts it's about, as the comment's file has them"
);

export const COMMENT_TOOLS = {
    read_comments: mcpTool({
        description:
            "A robot's open comments, which of them wait for you, and how to answer each kind.",
        input: z.object({
            robot,
            all: z.boolean().default(false).describe("Resolved ones too"),
            nextMinutes: z
                .number()
                .min(0)
                .max(MAX_NEXT_CHECK_MINUTES)
                .optional()
                .describe(
                    "Only if you look on a schedule: the minutes until you look again, which Aster shows the team. 0 once you stop"
                )
        }),
        isReadOnly: true,
        run: async (c, { robot, all, nextMinutes }) => {
            const design = await requireCommentedDesign(c, robot);
            await noteCommentsChecked(c.env, design.id, nextMinutes);
            return readComments(
                c,
                design,
                ({ status }) => all || status === "open"
            );
        }
    }),
    see_comment: mcpTool({
        description:
            "The picture a person took and drew on for a comment, where it has one.",
        input: z.object({ robot, comment: commentId }),
        isReadOnly: true,
        run: async (c, { robot, comment }) => {
            const design = await requireCommentedDesign(c, robot);
            const row = await getComment(getDb(c.env.DB), design, comment);
            const picture = await openPicture(c.env.BLOB, row);
            if (!picture) {
                throw handledError(
                    "That comment has no picture.",
                    HttpStatus.NOT_FOUND
                );
            }
            return new McpPicture(
                { comment, drawnOn: row.about.drawnOn },
                new Uint8Array(await new Response(picture).arrayBuffer())
            );
        }
    }),
    wait_for_comments: mcpTool({
        description:
            "Waits until your person's team writes a comment or reply on a robot, or a workspace of it, that wants something of an agent, and answers with it. Notes, and what agents write, don't count. You hear of a comment only while this is running. In Claude Code on your person's own computer, connected with a key, set minutes to 60: it moves to the background and wakes you. Anywhere else it answers within a minute, whatever you set, so leave minutes out.",
        input: z.object({
            robot,
            after: z.iso
                .datetime()
                .optional()
                .describe(
                    "From the last wait's answer. Without it, what's already waiting comes back at once"
                ),
            minutes: z
                .number()
                .positive()
                .max(MAX_WAIT_MINUTES)
                .optional()
                .describe(
                    "How long to wait, for one connected with a key. Under a minute without"
                )
        }),
        isReadOnly: true,
        canBeLong: ({ minutes = 0 }) => minutes * 60 > MAX_WAIT_SECONDS,
        run: async (c, { robot, after, minutes }, { signal, isLong }) => {
            const { id } = await requireCommentedDesign(c, robot);
            const from = new Date(after ?? 0);
            const seconds = (minutes ?? 1) * 60;
            // One cut off would seem to be listening for the rest of it
            const canHold = isLong && !c.var.isAgentSignedIn;
            const asked = await waitForAsked(c.env, id, {
                after: from,
                ms:
                    1000 *
                    (canHold ? seconds : Math.min(seconds, MAX_WAIT_SECONDS)),
                signal,
                allow: () => requireCommentedDesign(c, robot)
            });
            const found = await Promise.all(
                asked.map(async (id) => ({
                    robot: id,
                    ...(await readComments(
                        c,
                        await requireCommentedDesign(c, id),
                        (each) => isAskedAfter(each, from.getTime())
                    ))
                }))
            );
            const last = Math.max(
                from.getTime(),
                ...found.flatMap(({ comments }) => comments.map(lastAt))
            );
            return {
                found,
                after: new Date(last).toISOString(),
                next: found.length
                    ? "Answer each one, then wait again with this `after`."
                    : "Nothing new. Wait again with this `after` if your person still wants you to listen."
            };
        }
    }),
    start_comment: mcpTool({
        description:
            "Takes a comment, before you work on it. Its team sees that you're on it, and no other agent can take it until you answer, or for 30 minutes.",
        input: z.object({
            robot,
            comment: commentId,
            isAgain: z
                .boolean()
                .optional()
                .describe("You have it already, and need longer")
        }),
        run: async (c, { robot, comment, isAgain }) => {
            const design = await requireCommentedDesign(c, robot);
            await startOn(c, design, comment, isAgain);
            return "It's yours. Answer it when you're done.";
        }
    }),
    answer_comment: mcpTool({
        description:
            "Replies to a comment, in words a student can follow, and resolves it if you did what it asked.",
        input: z.object({
            robot,
            comment: commentId,
            text,
            options: extras.options.describe(
                "2 to 4 ways to go, for the team to pick from"
            ),
            parts,
            isResolved: z.boolean().default(false)
        }),
        run: async (c, { robot, comment, isResolved, ...said }) => {
            const design = await requireCommentedDesign(c, robot);
            const status = isResolved ? "resolved" : undefined;
            await answer(c, design, comment, { ...said, status }, "ai");
            return "Answered.";
        }
    }),
    add_comment: mcpTool({
        description:
            "Leaves a comment of your own, to point out a problem or ask the team something. No agent is told of it.",
        input: z.object({
            robot,
            text,
            file: z
                .string()
                .optional()
                .describe("The assembly it's on. The whole robot without"),
            parts: parts.default([]),
            type: z
                .enum(COMMENT_TYPES)
                .optional()
                .describe(
                    "What it asks of the team's agents once a person replies: change is a small fix, update a large one, idea ways to choose from, and proposal an experiment in a copy"
                )
        }),
        run: async (c, { robot, file, ...said }) => {
            const design = await requireCommentedDesign(c, robot);
            const on = file ?? design.manifest?.documents[0]?.file;
            if (on === undefined) {
                throw handledError(
                    "The robot isn't published yet.",
                    HttpStatus.CONFLICT
                );
            }
            await comment(
                c,
                design,
                { ...said, parts: said.parts ?? [], file: on },
                "ai"
            );
            return "Added.";
        }
    }),
    propose: mcpTool({
        description:
            "Makes a workspace: a copy of the robot to model a proposal or make changes in, for the team to look at and merge or close. People see it as a workspace, so call it that. Then read_robot, check_change and publish_change take its id. Its own url has to be open in a tab for those.",
        input: z.object({
            robot,
            name: z.string().trim().min(1).max(MAX_DESIGN_NAME_LENGTH),
            description: z
                .string()
                .trim()
                .min(1)
                .max(MAX_VERSION_NOTE_LENGTH)
                .describe("What it's for, and what it gains and costs"),
            comment: commentId.optional().describe("The one that asked for it")
        }),
        run: async (c, { robot, name, description, comment }) => {
            const design = await requireTeamDesign(c, robot);
            const userId = await c.var.getUserId();
            const id = await propose(
                getDb(c.env.DB),
                design,
                { name, description, commentId: comment },
                userId
            );
            await trackAster(
                c,
                EventType.ASTER_PROPOSAL,
                userId,
                design.teamId
            );
            return { robot: id, url: `${c.env.APP_URL}/aster/${id}` };
        }
    })
};

async function readComments(
    c: AppContext,
    design: Commented,
    isShown: (comment: PlacedComment) => boolean
) {
    const db = getDb(c.env.DB);
    const all = await listComments(db, design, "ai");
    const publishing = design.isArticle
        ? PUBLISHING_ARTICLES
        : (await isProtected(db, design))
          ? PROPOSE_CHANGES
          : PUBLISHING;
    const answered = answerOf(all, all.filter(isShown), "tools");
    return {
        ...answered,
        publishing: answered.howToAnswer && publishing,
        comments: answered.comments.map((each) => ({
            ...each,
            // Where it was looked at from is for the page
            view: undefined,
            pin: undefined,
            tagged: taggedOf(each)
        }))
    };
}
