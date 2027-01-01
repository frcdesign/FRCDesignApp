/** A hosted robot's versions, which its team sees, and its managers and their agents change. */
import type { MiddlewareHandler } from "hono";
import z from "zod";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import { undoRenames } from "../../../../skill/src/assembly/relink.ts";
import { getDb } from "../../db/client";
import { runInBackground } from "../../lib/background";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import {
    MAX_VERSION_NAME_LENGTH,
    type ComparedVersionsOut,
    type NewVersionIn,
    type DesignVersionsOut,
    type VersionNameIn
} from "./contract";
import { relinkComments } from "./comments";
import { deleteStaleFiles, filesId } from "./files";
import {
    requireManagedDesign,
    requireTeamDesign,
    requireViewerMiddleware,
    designRoute
} from "./guards";
import {
    requireUndecided,
    requireUnprotected,
    versionBefore
} from "./proposals";
import { readerCache } from "./reader-cache";
import type { DesignRow } from "./store";
import {
    addVersion,
    deleteVersion,
    getVersion,
    listVersions,
    nameVersion,
    renamesSince,
    toComparedVersion,
    toVersionOut
} from "./versions";

export const versionName = z
    .string()
    .trim()
    .min(1)
    .max(MAX_VERSION_NAME_LENGTH);

const newVersion: z.ZodType<NewVersionIn> = z.object({
    from: z.int().positive().optional(),
    name: versionName.optional()
});

const versionNameIn: z.ZodType<VersionNameIn> = z.object({
    name: versionName
});

const comparedVersions = z.object({
    from: z.coerce.number().int().positive().optional(),
    to: z.coerce.number().int().positive().optional()
});

/** The same routes for people and their agents. */
export function versionRoutes(
    base: string,
    guard: MiddlewareHandler<AppContextEnv>,
    by: Author
) {
    const routes = getApp();
    const list = async (c: AppContext, { id }: DesignRow) =>
        c.json({
            versions: await listVersions(getDb(c.env.DB), id, by)
        } satisfies DesignVersionsOut);
    const named = (c: AppContext, { id }: DesignRow) =>
        getVersion(getDb(c.env.DB), id, Number(getRequiredParam(c, "number")));

    routes.get(`${base}/versions`, readerCache, guard, async (c) =>
        list(c, await requireTeamDesign(c))
    );

    routes.get(`${base}/versions/:number`, readerCache, guard, async (c) =>
        c.json(toVersionOut(await named(c, await requireTeamDesign(c))))
    );

    routes.get(
        `${base}/compare`,
        guard,
        validate("query", comparedVersions),
        async (c) => {
            const design = await requireTeamDesign(c);
            const { id, teamId } = design;
            const { from, to } = c.req.valid("query");
            const db = getDb(c.env.DB);
            const [older, newer] = await Promise.all([
                from === undefined
                    ? versionBefore(db, design)
                    : getVersion(db, id, from),
                getVersion(db, id, to)
            ]);
            const userId = await c.var.getUserId();
            await trackAster(c, EventType.ASTER_COMPARE, userId, teamId);
            return c.json({
                from: toComparedVersion(older),
                to: toComparedVersion(newer)
            } satisfies ComparedVersionsOut);
        }
    );

    routes.post(
        `${base}/versions`,
        guard,
        validate("json", newVersion),
        async (c) => {
            const design = await requireManagedDesign(c);
            const { from, name } = c.req.valid("json");
            const db = getDb(c.env.DB);
            await requireUndecided(db, design);
            // Without an earlier one it only names the robot as it is
            if (by === "ai" && from !== undefined) {
                await requireUnprotected(db, design);
            }
            const userId = await c.var.getUserId();
            const copied = await getVersion(db, design.id, from);
            const { manifest, source, files } = copied;
            const kept = from === undefined ? undefined : copied.name;
            const renames = undoRenames(
                await renamesSince(db, design.id, copied.number)
            );
            await addVersion(db, design.id, {
                manifest,
                source,
                files,
                name: name ?? kept ?? undefined,
                note:
                    from === undefined
                        ? undefined
                        : `Restored version ${from}.`,
                userId,
                renames
            });
            await relinkComments(db, design.id, renames);
            await pushDesignChanged(c.env, design.id);
            await trackAster(c, EventType.ASTER_VERSION, userId, design.teamId);
            return list(c, design);
        }
    );

    routes.put(
        `${base}/versions/:number`,
        guard,
        validate("json", versionNameIn),
        async (c) => {
            const design = await requireManagedDesign(c);
            const { name } = c.req.valid("json");
            await nameVersion(getDb(c.env.DB), await named(c, design), name);
            await trackAster(
                c,
                EventType.ASTER_VERSION,
                await c.var.getUserId(),
                design.teamId
            );
            return list(c, design);
        }
    );

    routes.delete(`${base}/versions/:number`, guard, async (c) => {
        const design = await requireManagedDesign(c);
        const db = getDb(c.env.DB);
        await deleteVersion(db, await named(c, design));
        await runInBackground(c, "delete a version's files", async () => {
            await deleteStaleFiles(db, c.env.BLOB, filesId(design));
        });
        return list(c, design);
    });

    return routes;
}

export const asterVersionRoutes = versionRoutes(
    designRoute(),
    requireViewerMiddleware,
    "team"
);
