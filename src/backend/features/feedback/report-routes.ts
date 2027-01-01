import z from "zod";
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { FeedbackTopic } from "./contract";
import { listReports } from "./kept-reports";
import { REPORTS_PAGE } from "./report";

const reportsQuery = z.object({
    topic: z.enum(FeedbackTopic).optional(),
    isError: z.stringbool().optional(),
    search: z.string().trim().max(200).optional(),
    before: z.coerce.number().int().optional(),
    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(REPORTS_PAGE)
        .default(REPORTS_PAGE)
});

export const reportRoutes = getApp();

/** GET /api/reports: those of every topic the caller is an admin for. */
reportRoutes.get(
    "/reports",
    requireSignInMiddleware,
    validate("query", reportsQuery),
    async (c) =>
        c.json(await listReports(c, getDb(c.env.DB), c.req.valid("query")))
);
