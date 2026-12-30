/** How a robot's open tab takes what its person's agent asked for, and answers it. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { forbiddenError, internalError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { getRequiredParam } from "../teams/guards";
import { designRoute, requireDesign, requireViewerMiddleware } from "./guards";
import { answerJob, beatJob, findJob, takeJob } from "./jobs";
import {
    type JobAnswer,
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
    return findJob(
        getDb(c.env.DB),
        design.id,
        await c.var.getUserId(),
        getRequiredParam(c, "jobId")
    );
}

asterJobRoutes.put(
    `${ROUTE}/:jobId/beat`,
    requireViewerMiddleware,
    async (c) => {
        await beatJob(getDb(c.env.DB), await requireJob(c));
        return c.body(null, 204);
    }
);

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
        await answerJob(getDb(c.env.DB), await requireJob(c), answer);
        return c.body(null, 204);
    }
);
