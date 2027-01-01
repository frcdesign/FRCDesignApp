import z from "zod";
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireAppAdmin, requireSignInMiddleware } from "../auth/guards";
import { LogLevel, LOGS_PAGE } from "./contract";
import { listLogs } from "./store";

const logsQuery = z.object({
    level: z.enum(LogLevel).optional(),
    search: z.string().trim().max(200).optional(),
    before: z.coerce.number().int().optional(),
    limit: z.coerce.number().int().min(1).max(LOGS_PAGE).default(LOGS_PAGE)
});

export const logRoutes = getApp();

/** GET /api/logs: the Worker's warnings and errors, for the app's admins. */
logRoutes.get(
    "/logs",
    requireSignInMiddleware,
    validate("query", logsQuery),
    async (c) => {
        await requireAppAdmin(c);
        return c.json(await listLogs(getDb(c.env.DB), c.req.valid("query")));
    }
);
