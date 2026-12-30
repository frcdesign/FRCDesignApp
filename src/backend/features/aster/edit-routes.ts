/** What a robot's page calls when someone edits a part on it. The browser builds and checks the robot, as the command does. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import {
    type CheckedIn,
    type EditIn,
    MAX_DESIGN_DOCUMENTS,
    type PublishOut
} from "./contract";
import {
    designRoute,
    requireManagedDesign,
    requireViewerMiddleware
} from "./guards";
import {
    hashType,
    manifestType,
    missingFiles,
    missingType,
    publishVersion,
    requireStored,
    sourceType,
    storeFile
} from "./publishing";
import { addReports, getVersion } from "./versions";

export const asterEditRoutes = getApp();

const EDIT = `${designRoute()}/edit`;

asterEditRoutes.use(`${EDIT}/*`, requireViewerMiddleware);

asterEditRoutes.post(
    `${EDIT}/missing`,
    validate("json", missingType),
    async (c) => {
        const design = await requireManagedDesign(c);
        return c.json(await missingFiles(c, design, c.req.valid("json")));
    }
);

asterEditRoutes.put(`${EDIT}/files/:hash`, async (c) => {
    await storeFile(c, await requireManagedDesign(c));
    return c.body(null, 204);
});

const editType: z.ZodType<EditIn> = manifestType.extend({
    base: z.int().positive(),
    source: sourceType
});

asterEditRoutes.post(
    `${EDIT}/publish`,
    validate("json", editType),
    async (c) => {
        const design = await requireManagedDesign(c);
        const userId = await c.var.getUserId();
        const publisher = { design, userId };
        const version = await publishVersion(c, publisher, c.req.valid("json"));
        await trackAster(c, EventType.ASTER_EDIT, userId, design.teamId);
        return c.json({
            url: `${c.env.APP_URL}/aster/${design.id}`,
            version
        } satisfies PublishOut);
    }
);

const checkedType: z.ZodType<CheckedIn> = z.object({
    version: z.int().positive(),
    reports: z
        .record(z.string(), hashType)
        .refine(
            (reports) => Object.keys(reports).length <= MAX_DESIGN_DOCUMENTS
        )
});

asterEditRoutes.post(
    `${EDIT}/reports`,
    validate("json", checkedType),
    async (c) => {
        const design = await requireManagedDesign(c);
        const { version, reports } = c.req.valid("json");
        const db = getDb(c.env.DB);
        const checked = await getVersion(db, design.id, version);
        const { checking } = checked.manifest;
        // A finished check is what was published, which nobody changes
        if (
            Object.keys(reports).some((file) => !checking?.files.includes(file))
        ) {
            throw handledError(
                "That's been checked already.",
                HttpStatus.CONFLICT
            );
        }
        await requireStored(c, design, Object.values(reports));
        await addReports(db, checked, reports);
        await pushDesignChanged(c.env, design.id);
        return c.body(null, 204);
    }
);
