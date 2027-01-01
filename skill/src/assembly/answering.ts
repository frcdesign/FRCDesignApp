/** What an agent is told of comments: which wait for it, and how to answer each kind. A leaf: the app's server reads it too. */
import {
    type Comment,
    COMMENT_TYPES,
    type CommentType,
    needsReply,
    WORKING_MINUTES
} from "./comment.ts";

/** Where an agent answers from: the plugin's command, or Aster's own tools. */
export type Answering = "command" | "tools";

const WORDS: Record<
    Answering,
    { option: string; propose: string; begin: string }
> = {
    command: {
        option: "--option",
        propose:
            "On a hosted robot, robot propose with --for and this comment's id, then change and publish the copy it pulls. For an assembly on this computer, copy its folder, change the copy, and view that.",
        begin: "run work-on with its id, as you would reply"
    },
    tools: {
        option: "options",
        propose:
            "Make one with propose, naming this comment, then check and publish your changes to it as to any robot.",
        begin: "call start_comment"
    }
};

/** Said with the comments themselves, since what a skill says is read long before. */
function howToAnswer(by: Answering): Record<CommentType, string> {
    const { option, propose } = WORDS[by];
    return {
        auto: `They leave it to you to tell what they want. If they ask something, answer it, change nothing and leave it open. If they want a change that's clear, small and a good idea, make it, say what you changed, by how much and why that works, and resolve it. If you're unsure, or there's more than one good way, change nothing: reply with what you'd do, or with ${option} for each way, and leave it open. If it's major, such as a redesign or a different mechanism, make a proposal of it first and wait for their approval, unless the robot is at an early stage or they said clearly what to build.`,
        note: "They answered a note you left. Do what they say in their last reply, and nothing if they ask for nothing.",
        question:
            "Always answer it, and change nothing. Explain why, with the numbers and the parts it's about, so that whoever asked could work out the next one. Leave it open: they resolve it.",
        idea: `Say what it gains and costs, and give 2 to 4 ways to go with ${option}, and which you'd pick and why. Change nothing until they choose. If it's too big to weigh up in words, model it as a proposal. Leave it open: they resolve it.`,
        proposal: `Model it apart from the design, for them to look at and decide on. ${propose} Where detail is blocks, use block CAD, marked with "stage": "block": a cylinder for each wheel and roller, every tube, rough plates, no motors, and poses for what moves. Where there's more than one good way, model 2 or 3, each a proposal of its own. Then reply with where to see each, what it gains and costs, and what you're unsure of. Leave the design as it is and the comment open: they decide.`,
        change: "They want it fixed, so fix it without asking first. Where there's more than one good way, take the one you'd pick, and say what the others were and why you didn't. Say what you changed, by how much and why that works, and resolve it. Leave it open and ask only if you can't tell what they want, or if you'd advise against it: then say why. If it can't be done without a redesign, make a proposal of that instead."
    };
}

const beforeAnswering = (by: Answering) =>
    `Before you start on each one, ${WORDS[by].begin}. Its team then sees that you're on it, and no other agent starts on it, for ${WORKING_MINUTES} minutes or until you reply. If it says another agent has it, leave that one alone.`;

/** Where publishing is up to nobody, so that a change is seen as soon as it's made. */
export const PUBLISH_CHANGES =
    "Publish each change yourself once check agrees with it, without asking: assembly publish with --robot, --note and --for with this comment's id. Everyone on the robot is told, and its comment shows them what changed, with a way to undo it. Then reply. Only a workspace's changes stay off the robot until a person merges them.";

/** In place of publishing, on a robot whose team protects it. */
export const PROPOSE_CHANGES =
    "This robot is protected: it changes only when a person merges a workspace, and a publish to it is refused. So wherever howToAnswer has you make a change, make a workspace for it with propose, naming this comment, publish the change to that, then reply with its url and what changed, and leave the comment open: merging resolves it. A comment on a workspace is different: publish to that workspace, then answer.";

type Shown = Pick<Comment, "type" | "status" | "messages" | "isWorking">;

/** What someone tagged, in millimeters, as connectors are. */
export function taggedOf({ tagged }: Pick<Comment, "tagged">) {
    const mm = (meters: number) => Number((meters * 1000).toFixed(2));
    return tagged?.map(({ part, kind, at, normal, radius }) => ({
        part,
        kind,
        atMm: at.map(mm),
        normal: normal?.map((each) => Number(each.toFixed(3))),
        acrossMm: radius && mm(2 * radius)
    }));
}

/** Comments as a command answers them. */
export function answerOf<T extends Shown>(
    all: readonly T[],
    shown: T[],
    by: Answering = "command"
) {
    const how = howToAnswer(by);
    const waiting = new Set(shown.filter(needsReply).map(({ type }) => type));
    return {
        open: all.filter(({ status }) => status === "open").length,
        needReply: all.filter(needsReply).length,
        beforeAnswering: waiting.size ? beforeAnswering(by) : undefined,
        howToAnswer: waiting.size
            ? Object.fromEntries(
                  COMMENT_TYPES.filter((type) => waiting.has(type)).map(
                      (type) => [type, how[type]]
                  )
              )
            : undefined,
        comments: shown.map((comment) => ({
            ...comment,
            needsReply: needsReply(comment) || undefined
        }))
    };
}

/** When a comment's last message was written, in milliseconds. */
export function lastAt({ messages }: Pick<Comment, "messages">): number {
    return Date.parse(messages.at(-1)!.at);
}

/** Whether it waits for an agent, and none has started on it. */
export function isAskedAfter(comment: Shown, after: number): boolean {
    return needsReply(comment) && !comment.isWorking && lastAt(comment) > after;
}
