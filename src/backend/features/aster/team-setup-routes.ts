/** How a team builds and its reference material, for its members and their agents. */
import { bodyLimit } from "hono/body-limit";
import { HttpStatus } from "http-status-ts";
import type { MiddlewareHandler } from "hono";
import z from "zod";
import { getDb } from "../../db/client";
import {
    forbiddenError,
    handledError,
    internalError
} from "../../lib/api-error";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireAgentMiddleware } from "../agents/guards";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import { requireOwnTeam, requireViewerMiddleware } from "./guards";
import {
    type AgentTeamsOut,
    MAX_REFERENCE_BYTES,
    MAX_REFERENCE_NAME_LENGTH,
    MAX_REFERENCE_NOTE_LENGTH,
    MAX_REFERENCE_PICTURE_BYTES,
    MAX_REFERENCE_TEXT_LENGTH,
    MAX_REFERENCE_TITLE_LENGTH,
    MAX_SETUP_FIELD_LENGTH,
    type NewReferenceFileIn,
    type NewReferenceIn,
    type NewReferenceOut,
    REFERENCE_FILE_TYPES,
    SetupField,
    type TeamSetupIn,
    type TeamSetupsOut,
    TeamTool
} from "./team-setup-contract";
import {
    deleteReference,
    findReference,
    insertReference,
    listTeamSetups,
    putReferenceText,
    referenceFileKey,
    referenceTextKey,
    requireReferenceRoom,
    saveTeamSetup,
    toAgentTeam
} from "./team-setups";

const setupText = z.string().max(MAX_SETUP_FIELD_LENGTH).optional();

export const setupType = z.object({
    tools: z
        .array(z.enum(TeamTool))
        .nullable()
        .optional()
        .describe("All of what it can make parts with, itself or a sponsor"),
    [SetupField.MATERIALS]: setupText.describe(
        "Sheet, tube and filament it keeps or buys"
    ),
    [SetupField.DRIVETRAIN]: setupText.describe(
        "Its swerve modules and ratio, and usual frame"
    ),
    [SetupField.MOTORS]: setupText,
    [SetupField.ELECTRONICS]: setupText.describe(
        "Whose controllers, and how it wires them"
    ),
    [SetupField.HARDWARE]: setupText.describe(
        "The screws, nuts, rivets and bearings it stocks"
    ),
    [SetupField.ALWAYS]: setupText.describe(
        "Anything else it does on every robot"
    )
});

const teamSetupIn: z.ZodType<TeamSetupIn> = z.object({
    teamId: z.string().optional(),
    setup: setupType
});

const title = z.string().trim().min(1).max(MAX_REFERENCE_TITLE_LENGTH);
const note = z.string().trim().max(MAX_REFERENCE_NOTE_LENGTH).optional();

export const referenceFields = {
    title,
    note,
    url: z
        .url({ protocol: /^https?$/ })
        .max(2000)
        .optional(),
    text: z.string().max(MAX_REFERENCE_TEXT_LENGTH).optional()
};

const newReferenceIn: z.ZodType<NewReferenceIn> = z
    .object({ teamId: z.string().optional(), ...referenceFields })
    .refine(({ url, text }) => url || text?.trim(), "A link or text is needed");

const newReferenceFileIn: z.ZodType<NewReferenceFileIn> = z.object({
    teamId: z.string().optional(),
    title,
    note,
    name: z.string().min(1).max(MAX_REFERENCE_NAME_LENGTH)
});

/** In UTF-8, where a letter can take a few bytes. */
const textLimit = bodyLimit({
    maxSize: 4 * MAX_REFERENCE_TEXT_LENGTH,
    onError: () => {
        throw tooLong();
    }
});

const tooLong = () =>
    handledError("The text is too long.", HttpStatus.PAYLOAD_TOO_LARGE);

const NOT_ON_TEAM = "You must be on the team to change its setup.";

export async function saveSetup(
    c: AppContext,
    { teamId: given, setup }: TeamSetupIn
) {
    const teamId = await requireOwnTeam(c, given, NOT_ON_TEAM);
    const userId = await c.var.getUserId();
    const saved = await saveTeamSetup(getDb(c.env.DB), teamId, setup, userId);
    await trackAster(c, EventType.ASTER_SETUP, userId, teamId);
    return saved;
}

/** Adds a link or words to a team, or to whoever asks alone. */
export async function addReference(
    c: AppContext,
    { teamId: given, title, note, url, text }: NewReferenceIn
): Promise<string> {
    const teamId = await requireOwnTeam(c, given, NOT_ON_TEAM);
    const userId = await c.var.getUserId();
    const db = getDb(c.env.DB);
    await requireReferenceRoom(db, teamId);
    const id = crypto.randomUUID();
    const hasText = Boolean(text?.trim());
    if (text && hasText) await c.env.BLOB.put(referenceTextKey(id), text);
    await insertReference(db, {
        id,
        teamId,
        title,
        note: note || undefined,
        url,
        hasText,
        createdBy: userId
    });
    await trackAster(c, EventType.ASTER_REFERENCE, userId, teamId);
    return id;
}

/** A reference, for whoever's team it is. Another's isn't told apart from none. */
export async function requireReference(c: AppContext, id: string) {
    const db = getDb(c.env.DB);
    const found = await findReference(db, id, await c.var.getUserId());
    if (found) return found;
    throw handledError(
        "This reference is another team's, or was deleted.",
        HttpStatus.NOT_FOUND
    );
}

export async function getAgentTeams(c: AppContext): Promise<AgentTeamsOut> {
    const userId = await c.var.getUserId();
    const setups = await listTeamSetups(getDb(c.env.DB), userId);
    return { teams: setups.map(toAgentTeam) };
}

export const teamSetupRoutes = getApp();

teamSetupRoutes.get("/team-setups", requireViewerMiddleware, async (c) => {
    const userId = await c.var.getUserId();
    const setups = await listTeamSetups(getDb(c.env.DB), userId);
    return c.json({
        setups: setups.map(({ teamId, team, setup, references }) => ({
            teamId,
            team,
            setup,
            references
        }))
    } satisfies TeamSetupsOut);
});

teamSetupRoutes.get("/agent/team-setups", requireAgentMiddleware, async (c) =>
    c.json(await getAgentTeams(c))
);

teamSetupRoutes.post(
    "/team-references/file",
    requireViewerMiddleware,
    validate("query", newReferenceFileIn),
    async (c) => {
        const { teamId: given, title, note, name } = c.req.valid("query");
        const givenType = c.req.header("Content-Type");
        const type = REFERENCE_FILE_TYPES.find((each) => each === givenType);
        const bytes = Number(c.req.header("Content-Length"));
        const body = c.req.raw.body;
        if (!type || !body || !(bytes > 0)) {
            throw handledError(
                "That has to be a PDF or a picture.",
                HttpStatus.BAD_REQUEST
            );
        }
        const most =
            type === "application/pdf"
                ? MAX_REFERENCE_BYTES
                : MAX_REFERENCE_PICTURE_BYTES;
        if (bytes > most) {
            throw handledError(
                `That can be at most ${most / 1e6} MB.`,
                HttpStatus.PAYLOAD_TOO_LARGE
            );
        }
        const teamId = await requireOwnTeam(c, given, NOT_ON_TEAM);
        const userId = await c.var.getUserId();
        const db = getDb(c.env.DB);
        await requireReferenceRoom(db, teamId, bytes);
        const id = crypto.randomUUID();
        await c.env.BLOB.put(referenceFileKey(id), body);
        await insertReference(db, {
            id,
            teamId,
            title,
            note: note || undefined,
            file: { name, type, bytes },
            hasText: false,
            createdBy: userId
        });
        await trackAster(c, EventType.ASTER_REFERENCE, userId, teamId);
        return c.json({ id } satisfies NewReferenceOut);
    }
);

teamSetupRoutes.put(
    "/team-references/:referenceId/text",
    requireViewerMiddleware,
    textLimit,
    async (c) => {
        const { row, canDelete } = await requireReference(c, referenceOf(c));
        if (!canDelete || !row.file) throw notManaged();
        const text = await c.req.text();
        if (text.length > MAX_REFERENCE_TEXT_LENGTH) throw tooLong();
        await putReferenceText(getDb(c.env.DB), c.env.BLOB, row.id, text);
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

teamSetupRoutes.delete(
    "/team-references/:referenceId",
    requireViewerMiddleware,
    async (c) => {
        const { row, canDelete } = await requireReference(c, referenceOf(c));
        if (!canDelete) throw notManaged();
        await deleteReference(getDb(c.env.DB), c.env.BLOB, row.id);
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

/** What a person and their agent both do. */
function addShared(base: string, guard: MiddlewareHandler<AppContextEnv>) {
    teamSetupRoutes.put(
        `${base}/team-setups`,
        guard,
        validate("json", teamSetupIn),
        async (c) => c.json(await saveSetup(c, c.req.valid("json")))
    );

    teamSetupRoutes.post(
        `${base}/team-references`,
        guard,
        textLimit,
        validate("json", newReferenceIn),
        async (c) => {
            const id = await addReference(c, c.req.valid("json"));
            return c.json({ id } satisfies NewReferenceOut);
        }
    );

    teamSetupRoutes.get(
        `${base}/team-references/:referenceId/file`,
        guard,
        async (c) => {
            const { row } = await requireReference(c, referenceOf(c));
            return serve(c, referenceFileKey(row.id), row.file?.type);
        }
    );

    teamSetupRoutes.get(
        `${base}/team-references/:referenceId/text`,
        guard,
        async (c) => {
            const { row } = await requireReference(c, referenceOf(c));
            return serve(c, referenceTextKey(row.id), "text/plain");
        }
    );
}

addShared("", requireViewerMiddleware);
addShared("/agent", requireAgentMiddleware);

const referenceOf = (c: AppContext) => getRequiredParam(c, "referenceId");

const notManaged = () =>
    forbiddenError(
        "Only whoever added it and your team's admins can change this reference."
    );

async function serve(c: AppContext, key: string, type = "text/plain") {
    const stored = await c.env.BLOB.get(key);
    if (!stored) throw internalError("No such file", HttpStatus.NOT_FOUND);
    return new Response(stored.body, {
        headers: {
            "Content-Type":
                type === "text/plain" ? "text/plain; charset=utf-8" : type,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        }
    });
}
