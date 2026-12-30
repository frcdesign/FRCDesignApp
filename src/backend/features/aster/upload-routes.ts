/**
 * What `parts assembly publish` calls, with a robot's upload key, which names
 * the robot and grants nothing else, or as an agent, naming a robot whoever
 * connected it manages.
 */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { agentSignInError, agentUserId, bearerOf } from "../agents/guards";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import type { PublishOut } from "./contract";
import { noDesignError, notManagedError } from "./guards";
import {
    missingFiles,
    missingType,
    type Publisher,
    publishType,
    publishVersion,
    storeFile
} from "./publishing";
import { designs } from "./schema";
import { getDesign, getDesignAccess } from "./store";

export const asterUploadRoutes = getApp();

asterUploadRoutes.post(
    "/aster-upload/missing",
    validate("json", missingType),
    async (c) => {
        const { design } = await requirePublisher(c);
        return c.json(await missingFiles(c, design, c.req.valid("json")));
    }
);

asterUploadRoutes.put("/aster-upload/files/:hash", async (c) => {
    const { design } = await requirePublisher(c);
    await storeFile(c, design);
    return c.body(null, 204);
});

asterUploadRoutes.post(
    "/aster-upload/publish",
    validate("json", publishType),
    async (c) => {
        const publisher = await requirePublisher(c);
        const version = await publishVersion(c, publisher, c.req.valid("json"));
        const { design, userId } = publisher;
        await trackAster(c, EventType.ASTER_PUBLISH, userId, design.teamId);
        return c.json({
            url: `${c.env.APP_URL}/aster/${design.id}`,
            version
        } satisfies PublishOut);
    }
);

async function requirePublisher(c: AppContext): Promise<Publisher> {
    const key = bearerOf(c);
    const robot = c.req.query("robot");
    if (key && robot !== undefined) return requireAgentPublisher(c, key, robot);
    const design =
        key &&
        (await getDb(c.env.DB)
            .select()
            .from(designs)
            .where(eq(designs.uploadKeyHash, await sha256Hex(key)))
            .get());
    if (!design) {
        throw handledError(
            "That upload key doesn't work. Its robot's Share menu makes a new one.",
            HttpStatus.UNAUTHORIZED
        );
    }
    return { design, userId: design.uploadKeyBy };
}

async function requireAgentPublisher(
    c: AppContext,
    key: string,
    robot: string
): Promise<Publisher> {
    const db = getDb(c.env.DB);
    const userId = await agentUserId(db, key);
    if (!userId) throw agentSignInError();
    const design = await getDesign(db, robot);
    const access =
        design && (await getDesignAccess(db, design, userId, undefined));
    if (!design || !access?.canView) throw noDesignError();
    if (!access.canManage) throw notManagedError();
    return { design, userId };
}
