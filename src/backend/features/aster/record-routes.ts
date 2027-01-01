/** Which robots are past ones, which their teams say. */
import z from "zod";
import { getDb } from "../../db/client";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { toDesignOut } from "./design-out";
import {
    designRoute,
    requireManagedDesign,
    requireRobot,
    requireViewerMiddleware
} from "./guards";
import { deleteRecord, saveRecord } from "./records";
import {
    FIRST_SEASON,
    MAX_RESULTS_LENGTH,
    MAX_TEAM_NUMBER,
    MAX_URL_LENGTH,
    type DesignRecord
} from "./records-contract";
import type { DesignRow } from "./store";

export const asterRecordRoutes = getApp();

export const designRecord: z.ZodType<DesignRecord> = z.object({
    season: z
        .int()
        .min(FIRST_SEASON)
        .refine(
            (season) => season <= new Date().getFullYear() + 1,
            "That season hasn't been"
        ),
    builtBy: z.int().min(1).max(MAX_TEAM_NUMBER).optional(),
    results: z.string().trim().min(1).max(MAX_RESULTS_LENGTH).optional(),
    cadUrl: z
        .url({ protocol: /^https$/ })
        .max(MAX_URL_LENGTH)
        .optional()
});

async function requireManagedRobot(c: AppContext): Promise<DesignRow> {
    const design = await requireManagedDesign(c);
    requireRobot(design, "Only a robot has a season, not a workspace.");
    return design;
}

asterRecordRoutes.put(
    `${designRoute()}/record`,
    requireViewerMiddleware,
    validate("json", designRecord),
    async (c) => {
        const design = await requireManagedRobot(c);
        const db = getDb(c.env.DB);
        await saveRecord(db, design.id, c.req.valid("json"));
        await trackAster(
            c,
            EventType.ASTER_RECORD,
            await c.var.getUserId(),
            design.teamId
        );
        return c.json(await ownDesignOut(c, design));
    }
);

asterRecordRoutes.delete(
    `${designRoute()}/record`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireManagedRobot(c);
        await deleteRecord(getDb(c.env.DB), design.id);
        return c.json(await ownDesignOut(c, design));
    }
);

const ownDesignOut = async (c: AppContext, design: DesignRow) =>
    toDesignOut(getDb(c.env.DB), design, await c.var.getUserId(), {
        isMember: true,
        canManage: true
    });
