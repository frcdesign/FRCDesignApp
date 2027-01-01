/** Aster for an agent with nothing installed. What takes a kernel is passed to its person's open tab; see `jobs.ts`. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import ASSEMBLIES from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/assemblies.md?raw";
import CHECKS from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/checks.md?raw";
import BLOCK_CAD from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/block-cad.md?raw";
import BRIEF from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/brief.md?raw";
import COMMENTS from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/comments.md?raw";
import PUBLISHING from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/publishing.md?raw";
import QUERYING from "../../../../skill/plugin/frcdesign/skills/frc-parts/references/querying.md?raw";
import { type GuideId, GUIDES } from "../../../../skill/src/assembly/guides.ts";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { requireMcpAgentMiddleware } from "../agents/guards";
import { answerMcp, type McpCall, mcpTool } from "../agents/mcp";
import { ASTER_MCP_PATH } from "../agents/contract";
import { noteChanging, pushDesignJob } from "../push/notify";
import { getRobotSummaries } from "./agent-robots";
import {
    isSourcePath,
    MAX_SOURCE_FILES,
    MAX_VERSION_COMMENTS,
    MAX_VERSION_NOTE_LENGTH
} from "./contract";
import { designFileKey, filesId } from "./files";
import { noDesignError, notManagedError } from "./guards";
import { addJob, findJob, stateOf } from "./jobs";
import type { FileChange, JobRequest } from "./jobs-contract";
import { ADMIN_TOOLS } from "./mcp-admin";
import { ARTICLE_TOOLS } from "./mcp-articles";
import { COMMENT_TOOLS } from "./mcp-comments";
import INSTRUCTIONS from "./mcp-guide.md?raw";
import { robotId as robot } from "./mcp-input";
import { TEAM_SETUP_TOOLS } from "./mcp-team-setup";
import { isProtected, openedProposal, requireUnprotected } from "./proposals";
import {
    type DesignAccess,
    type DesignRow,
    getDesign,
    getDesignAccess
} from "./store";
import { findVersion, getVersion } from "./versions";

/** Clients give up on a call after a minute or more, so a longer job is asked after again. */
const ANSWER_WAIT_MS = 45_000;
/** For a client kept on the line. A whole robot takes minutes to publish. */
const LONG_ANSWER_WAIT_MS = 10 * 60_000;
/** An open tab takes a job at once, so by now there's none. */
const TAB_WAIT_MS = 10_000;
const LOOK_MS = 1000;
/** Letters of files in one answer, which clients cut short past about this. */
const MAX_READ_LENGTH = 80_000;
const MAX_SCRIPT_LENGTH = 10_000;
/** Letters of changed files in one job, as D1 holds 2 MB in a row. */
const MAX_CHANGE_LENGTH = 1_000_000;

const fileChange: z.ZodType<FileChange, FileChange> = z.object({
    path: z
        .string()
        .refine(isSourcePath, "Not a path inside the robot's folder")
        .describe("As read_robot names it, or a new file's"),
    content: z.string().optional().describe("The whole file, for a new one"),
    edits: z
        .array(z.object({ old: z.string().min(1), new: z.string() }))
        .optional()
        .describe("Replacements of text that's in the file exactly once"),
    isDeleted: z.boolean().optional()
});

const lookAfter = z
    .string()
    .optional()
    .describe(
        "A check's job, to look at the robot with its changes. The newest version without"
    );
const lookOnly = z
    .string()
    .optional()
    .describe(
        "The path of one assembly in the robot, to look in that by itself, which is much quicker"
    );

const MANUAL = {
    assemblies: ASSEMBLIES,
    "block-cad": BLOCK_CAD,
    brief: BRIEF,
    checks: CHECKS,
    comments: COMMENTS,
    publishing: PUBLISHING,
    querying: QUERYING
};
const guideTopic = z.enum([
    ...(Object.keys(MANUAL) as (keyof typeof MANUAL)[]),
    ...(Object.keys(GUIDES) as GuideId[])
]);

const TOOLS = {
    list_robots: mcpTool({
        description:
            "The robots of your person's teams, with each one's id and url, and its open workspaces as proposals: copies to work in, apart from the robot until a person merges them. Their teams' own wiki articles too, and for an admin Aster's, whose comments are read and answered as a robot's are.",
        input: z.object({}),
        isReadOnly: true,
        run: (c) => getRobotSummaries(c)
    }),
    guide: mcpTool({
        description:
            "How to write a robot's files (assemblies), agree what a new robot or mechanism is for before you model it (brief), lay one out (block-cad), write a team's own checks (checks), answer comments (comments), make versions and workspaces (publishing), or advice on one subject.",
        input: z.object({ topic: guideTopic }),
        isReadOnly: true,
        run: (_, { topic }) =>
            Promise.resolve(
                topic in MANUAL
                    ? MANUAL[topic as keyof typeof MANUAL]
                    : GUIDES[topic as GuideId]
            )
    }),
    read_robot: mcpTool({
        description:
            "A robot's newest version, the files it's designed in, and the text of those you name.",
        input: z.object({
            robot,
            files: z
                .array(z.string())
                .max(MAX_SOURCE_FILES)
                .optional()
                .describe("Which to give the text of. None without")
        }),
        isReadOnly: true,
        run: readRobot
    }),
    find_parts: mcpTool({
        description:
            "FRC parts matching every word, such as '1/2 hex flanged bearing', with the choices that make each. Needs the robot's tab open.",
        input: z.object({
            robot,
            words: z.string().min(1).max(200),
            vendor: z.string().max(100).optional()
        }),
        isReadOnly: true,
        run: async (c, { robot, ...find }) =>
            ask(c, await requireRobot(c, robot), { kind: "find", ...find })
    }),
    part_options: mcpTool({
        description:
            "What's left to choose of a part, given the choices so far. Needs the robot's tab open.",
        input: z.object({
            robot,
            part: z.string().max(200),
            choices: z.record(z.string(), z.string()).default({})
        }),
        isReadOnly: true,
        run: async (c, { robot, ...options }) =>
            ask(c, await requireRobot(c, robot), {
                kind: "options",
                ...options
            })
    }),
    look_at_part: mcpTool({
        description:
            "What one part of a robot is, the screws that hold it and to what, and what it touches, meshes with and moves with. Far shorter than reading its file, and worked out from the real shapes. A name that several parts have, or only part of a name, answers with those parts. Needs the robot's tab open.",
        input: z.object({
            robot,
            part: z
                .string()
                .min(1)
                .max(300)
                .describe(
                    "As the person or a comment names it, such as 'Arm/Pivot Shaft'"
                ),
            after: lookAfter,
            only: lookOnly
        }),
        isReadOnly: true,
        canBeLong: () => true,
        run: lookAtPart
    }),
    query_parts: mcpTool({
        description:
            "Answers a question about many parts with a line of JavaScript you write, such as every gear and what's beside it: `parts.filter((p) => p.teeth).map((p) => [p, p.teeth, touching(p, 1.5)])`. An expression, or a body with a return. The guide's `querying` topic lists what it can use. It can only read the robot. Needs the robot's tab open.",
        input: z.object({
            robot,
            script: z.string().min(1).max(MAX_SCRIPT_LENGTH),
            after: lookAfter,
            only: lookOnly
        }),
        isReadOnly: true,
        canBeLong: () => true,
        run: queryParts
    }),
    check_change: mcpTool({
        description:
            "Builds the robot with your changes in the person's tab and says what the checks find. Publishes nothing. Its `job` is what publish_change takes, and what a later check adds to with `after`.",
        input: z.object({
            robot,
            version: z
                .int()
                .nonnegative()
                .optional()
                .describe(
                    "The one your changes are to, from read_robot, or 0 for a robot with none. Not with after"
                ),
            after: z
                .string()
                .optional()
                .describe("An earlier check's job, whose changes these follow"),
            files: z.array(fileChange).max(MAX_SOURCE_FILES).default([]),
            only: z
                .string()
                .optional()
                .describe(
                    "The path of one assembly inside the robot to check by itself, which is much quicker"
                )
        }),
        isReadOnly: true,
        canBeLong: () => true,
        run: checkChange
    }),
    publish_change: mcpTool({
        description:
            "Makes a checked change the robot's newest version, in the person's tab. Its team can undo it. A protected robot takes none: publish to a workspace of it instead. Work on a workspace goes to that, never to its robot.",
        input: z.object({
            robot,
            job: z.string().describe("The job of the check_change to publish"),
            note: z
                .string()
                .trim()
                .min(1)
                .max(MAX_VERSION_NOTE_LENGTH)
                .describe("What changed and why, for the team"),
            comments: z
                .array(z.string().max(100))
                .min(1)
                .max(MAX_VERSION_COMMENTS)
                .optional()
                .describe("The ids of the comments it answers")
        }),
        canBeLong: () => true,
        run: publishChange
    }),
    get_result: mcpTool({
        description: "Waits for a job that was still going.",
        input: z.object({ robot, job: z.string() }),
        isReadOnly: true,
        canBeLong: () => true,
        run: async (c, { robot, job }, call) =>
            answerOf(c, await requireRobot(c, robot), job, call)
    }),
    ...TEAM_SETUP_TOOLS,
    ...ARTICLE_TOOLS,
    ...COMMENT_TOOLS,
    ...ADMIN_TOOLS
};

export const asterMcpRoutes = getApp();

asterMcpRoutes.post(ASTER_MCP_PATH, requireMcpAgentMiddleware, (c) =>
    answerMcp(c, { instructions: INSTRUCTIONS, tools: TOOLS })
);

/** There's nothing to listen to between answers. */
asterMcpRoutes.get(ASTER_MCP_PATH, (c) =>
    c.body(null, HttpStatus.METHOD_NOT_ALLOWED)
);

interface OpenedRobot {
    design: DesignRow;
    access: DesignAccess;
    userId: string;
}

/** A robot or workspace of the caller's own team, who alone read its files. */
async function requireRobot(c: AppContext, id: string): Promise<OpenedRobot> {
    const db = getDb(c.env.DB);
    const design = await getDesign(db, id);
    const userId = await c.var.getUserId();
    const access =
        design && (await getDesignAccess(db, design, userId, undefined));
    if (!design || !access?.canView) throw noDesignError();
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can work on it.");
    }
    return { design, access, userId };
}

async function readRobot(
    c: AppContext,
    { robot, files = [] }: { robot: string; files?: string[] }
) {
    const { design, access, userId } = await requireRobot(c, robot);
    const db = getDb(c.env.DB);
    const version = await findVersion(db, design.id);
    const workspace = await openedProposal(db, design, userId);
    const isKept = await isProtected(db, design);
    const source = version?.source;
    const paths = Object.keys(source?.files ?? {});
    const unknown = files.filter((path) => !paths.includes(path));
    if (unknown.length) {
        throw handledError(
            `The robot has no file ${unknown.join(", ")}.`,
            HttpStatus.NOT_FOUND
        );
    }
    const texts: Record<string, string> = {};
    const left: string[] = [];
    let length = 0;
    for (const path of files) {
        if (length >= MAX_READ_LENGTH) {
            left.push(path);
            continue;
        }
        const key = designFileKey(filesId(design), source!.files[path]);
        const text = await readText(c, key);
        if (length > 0 && length + text.length > MAX_READ_LENGTH) {
            left.push(path);
            continue;
        }
        texts[path] = text;
        length += text.length;
    }
    return {
        name: design.name,
        url: urlOf(c, design),
        version: version?.number ?? 0,
        canPublish: access.canManage && !isKept,
        // Then only a merged workspace can change it
        isProtected: isKept || undefined,
        workspace: workspace && {
            robot: workspace.robot,
            base: workspace.base,
            isBehind: workspace.isBehind
        },
        whole: source?.top,
        files: paths,
        texts,
        // What didn't fit in this answer
        notRead: left.length ? left : undefined
    };
}

async function readText(c: AppContext, key: string): Promise<string> {
    const stored = await c.env.BLOB.get(key);
    if (!stored) throw new Error(`A robot's file is missing: ${key}`);
    return new Response(
        stored.body.pipeThrough(new DecompressionStream("gzip"))
    ).text();
}

interface LookIn {
    robot: string;
    after?: string;
    only?: string;
}

async function lookAtPart(
    c: AppContext,
    { robot, after, part, only }: LookIn & { part: string },
    call: McpCall
) {
    const opened = await requireRobot(c, robot);
    const { base, files } = await lookedAt(c, opened, after);
    return ask(c, opened, { kind: "near", base, files, part, only }, call);
}

async function queryParts(
    c: AppContext,
    { robot, after, script, only }: LookIn & { script: string },
    call: McpCall
) {
    const opened = await requireRobot(c, robot);
    const { base, files } = await lookedAt(c, opened, after);
    return ask(c, opened, { kind: "query", base, files, script, only }, call);
}

/** The files to look at: an earlier check's, or the newest version's. */
async function lookedAt(
    c: AppContext,
    opened: OpenedRobot,
    after: string | undefined
) {
    return after === undefined
        ? newestOf(c, opened)
        : changesOf(c, opened, after);
}

/** A robot as it is, with nothing changed. */
async function newestOf(c: AppContext, { design }: OpenedRobot) {
    const version = await findVersion(getDb(c.env.DB), design.id);
    if (!version) {
        throw handledError(
            "The robot has nothing in it yet.",
            HttpStatus.NOT_FOUND
        );
    }
    return { base: version.number, files: [] };
}

interface CheckIn {
    robot: string;
    version?: number;
    after?: string;
    files: FileChange[];
    only?: string;
}

async function checkChange(
    c: AppContext,
    { robot, version, after, files, only }: CheckIn,
    call: McpCall
) {
    const opened = await requireRobot(c, robot);
    const earlier =
        after === undefined ? undefined : await changesOf(c, opened, after);
    const base = earlier?.base ?? version;
    if (base === undefined) {
        throw handledError(
            "Say which version your changes are to, or which check they follow.",
            HttpStatus.BAD_REQUEST
        );
    }
    return ask(
        c,
        opened,
        {
            kind: "check",
            base,
            files: [...(earlier?.files ?? []), ...files],
            only
        },
        call
    );
}

/** What an earlier check was of. */
async function changesOf(
    c: AppContext,
    { design, userId }: OpenedRobot,
    id: string
) {
    const job = await findJob(getDb(c.env.DB), design.id, userId, id);
    const { request } = job;
    if (request.kind !== "check") {
        throw handledError("That job isn't a check.", HttpStatus.BAD_REQUEST);
    }
    return {
        ...request,
        isBuilt: job.answer !== null && "result" in job.answer
    };
}

async function publishChange(
    c: AppContext,
    {
        robot,
        job,
        note,
        comments
    }: { robot: string; job: string; note: string; comments?: string[] },
    call: McpCall
) {
    const opened = await requireRobot(c, robot);
    if (!opened.access.canManage) throw notManagedError();
    await requireUnprotected(getDb(c.env.DB), opened.design);
    const { base, files, isBuilt } = await changesOf(c, opened, job);
    if (!isBuilt) {
        throw handledError(
            "That check hasn't finished, or couldn't be built.",
            HttpStatus.CONFLICT
        );
    }
    return ask(
        c,
        opened,
        { kind: "publish", base, files, note, comments },
        call
    );
}

/** Passes a job to the person's tab, and waits a while for its answer. */
async function ask(
    c: AppContext,
    opened: OpenedRobot,
    request: JobRequest,
    call?: McpCall
): Promise<unknown> {
    const { design, userId } = opened;
    const db = getDb(c.env.DB);
    if (request.kind === "check" || request.kind === "publish") {
        if (JSON.stringify(request.files).length > MAX_CHANGE_LENGTH) {
            throw handledError(
                "That's too much to change at once. Publish some of it first.",
                HttpStatus.PAYLOAD_TOO_LARGE
            );
        }
        // Refused now rather than after minutes of building
        if (request.base > 0) await getVersion(db, design.id, request.base);
    }
    const id = await addJob(db, design.id, userId, request);
    await pushDesignJob(c.env, design.id);
    if (request.kind === "check" || request.kind === "publish") {
        await noteChanging(c.env, design, true);
    }
    return answerOf(c, opened, id, call);
}

async function answerOf(
    c: AppContext,
    { design, userId }: OpenedRobot,
    id: string,
    { signal, isLong }: McpCall = { isLong: false }
): Promise<unknown> {
    const db = getDb(c.env.DB);
    const asked = Date.now();
    const url = urlOf(c, design);
    const longest = isLong ? LONG_ANSWER_WAIT_MS : ANSWER_WAIT_MS;
    for (;;) {
        const job = await findJob(db, design.id, userId, id);
        const state = stateOf(job);
        const waited = Date.now() - asked;
        if (job.answer) {
            if ("error" in job.answer) {
                throw handledError(job.answer.error, HttpStatus.CONFLICT);
            }
            const { kind } = job.request;
            if (kind === "check" || kind === "publish") {
                await noteChanging(c.env, design, kind === "check");
            }
            return { job: id, result: job.answer.result };
        }
        switch (state) {
            case "stopped":
                throw handledError(
                    "The tab stopped while it worked on this, twice. The robot may take more memory than the browser has: check one assembly with `only`, or ask the person to use a computer with more.",
                    HttpStatus.CONFLICT
                );
            case "expired":
                throw handledError(
                    "No tab took this in time. Ask for it again once the robot is open.",
                    HttpStatus.CONFLICT
                );
            case "waiting":
                if (waited < TAB_WAIT_MS) break;
                return {
                    job: id,
                    state,
                    next: `No tab has taken this yet. Ask the person to open ${url} in a browser where they're signed in, and to leave it open. It starts by itself then: call get_result.`
                };
            case "working":
                if (waited < longest && !signal?.aborted) break;
                return {
                    job: id,
                    state,
                    next: "The tab is still working on it. Call get_result."
                };
        }
        await new Promise((resolve) => setTimeout(resolve, LOOK_MS));
    }
}

function urlOf(c: AppContext, { id }: DesignRow): string {
    return `${c.env.APP_URL}/aster/${id}`;
}
