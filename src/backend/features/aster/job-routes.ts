/** How a robot's open tab takes what its person's agent asked for, and answers it. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { forbiddenError, internalError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import { designRoute, requireDesign, requireViewerMiddleware } from "./guards";
import { answerJob, beatJob, findJob, takeJob } from "./jobs";
import {
    type JobAnswer,
    type JobRequest,
    MAX_ANSWER_LENGTH,
    type NextJobOut
} from "./jobs-contract";

export const asterJobRoutes = getApp();

const ROUTE = `${designRoute()}/jobs`;

asterJobRoutes.post(`${ROUTE}/next`, requireViewerMiddleware, async (c) => {
    const { design, access } = await requireDesign(c);
    if (!access.isMember) {
        throw forbiddenError("Only the robot's team can work on it.");
    }
    const userId = await c.var.getUserId();
    const job = await takeJob(getDb(c.env.DB), design.id, userId);
    return c.json({ job } satisfies NextJobOut);
});

async function requireJob(c: AppContext) {
    const { design } = await requireDesign(c);
    const job = await findJob(
        getDb(c.env.DB),
        design.id,
        await c.var.getUserId(),
        getRequiredParam(c, "jobId")
    );
    return { job, teamId: design.teamId };
}

asterJobRoutes.put(
    `${ROUTE}/:jobId/beat`,
    requireViewerMiddleware,
    async (c) => {
        const { job } = await requireJob(c);
        await beatJob(getDb(c.env.DB), job);
        return c.body(null, 204);
    }
);

/** What a job is counted as once it's done. */
function eventOf(kind: JobRequest["kind"]) {
    switch (kind) {
        case "check":
            return EventType.ASTER_AGENT_CHECK;
        case "near":
        case "query":
        case "find":
        case "options":
            return EventType.ASTER_AGENT_PARTS;
        case "publish":
            // Counted by the upload itself
            return undefined;
    }
}

const answerType: z.ZodType<JobAnswer> = z.union([
    z.strictObject({ result: z.json() }),
    z.strictObject({ error: z.string() })
]);

asterJobRoutes.put(
    `${ROUTE}/:jobId/answer`,
    requireViewerMiddleware,
    validate("json", answerType),
    async (c) => {
        const answer = c.req.valid("json");
        if (JSON.stringify(answer).length > MAX_ANSWER_LENGTH) {
            throw internalError(
                "The answer is too long",
                HttpStatus.PAYLOAD_TOO_LARGE
            );
        }
        const { job, teamId } = await requireJob(c);
        const isFirst = await answerJob(getDb(c.env.DB), job, answer);
        const event = eventOf(job.request.kind);
        if (isFirst && "result" in answer && event) {
            await trackAster(c, event, job.userId, teamId);
        }
        return c.body(null, 204);
    }
);
