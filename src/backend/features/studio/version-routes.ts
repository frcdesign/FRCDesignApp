/** A hosted robot's versions, which its team sees, and its managers and their agents change. */
import type { MiddlewareHandler } from "hono";
import z from "zod";
import { getDb } from "../../db/client";
import { runInBackground } from "../../lib/background";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import {
    MAX_VERSION_NAME_LENGTH,
    type ComparedVersionsOut,
    type NewVersionIn,
    type StudioVersionsOut,
    type VersionNameIn
} from "./contract";
import { deleteStaleFiles, filesId } from "./files";
import {
    requireManagedStudio,
    requireTeamStudio,
    requireViewerMiddleware,
    studioRoute
} from "./guards";
import { requireUndecided, versionBefore } from "./proposals";
import type { StudioRow } from "./store";
import {
    addVersion,
    deleteVersion,
    getVersion,
    listVersions,
    nameVersion,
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
    guard: MiddlewareHandler<AppContextEnv>
) {
    const routes = getApp();
    const list = async (c: AppContext, { id }: StudioRow) =>
        c.json({
            versions: await listVersions(getDb(c.env.DB), id)
        } satisfies StudioVersionsOut);
    const named = (c: AppContext, { id }: StudioRow) =>
        getVersion(getDb(c.env.DB), id, Number(getRequiredParam(c, "number")));

    routes.get(`${base}/versions`, guard, async (c) =>
        list(c, await requireTeamStudio(c))
    );

    routes.get(`${base}/versions/:number`, guard, async (c) =>
        c.json(toVersionOut(await named(c, await requireTeamStudio(c))))
    );

    routes.get(
        `${base}/compare`,
        guard,
        validate("query", comparedVersions),
        async (c) => {
            const studio = await requireTeamStudio(c);
            const { id, teamId } = studio;
            const { from, to } = c.req.valid("query");
            const db = getDb(c.env.DB);
            const [older, newer] = await Promise.all([
                from === undefined
                    ? versionBefore(db, studio)
                    : getVersion(db, id, from),
                getVersion(db, id, to)
            ]);
            const userId = await c.var.getUserId();
            await trackStudio(c, EventType.STUDIO_COMPARE, userId, teamId);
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
            const studio = await requireManagedStudio(c);
            const { from, name } = c.req.valid("json");
            const db = getDb(c.env.DB);
            await requireUndecided(db, studio);
            const userId = await c.var.getUserId();
            const copied = await getVersion(db, studio.id, from);
            const { manifest, source, files } = copied;
            const kept = from === undefined ? undefined : copied.name;
            await addVersion(db, studio.id, {
                manifest,
                source,
                files,
                name: name ?? kept ?? undefined,
                userId
            });
            await trackStudio(
                c,
                EventType.STUDIO_VERSION,
                userId,
                studio.teamId
            );
            return list(c, studio);
        }
    );

    routes.put(
        `${base}/versions/:number`,
        guard,
        validate("json", versionNameIn),
        async (c) => {
            const studio = await requireManagedStudio(c);
            const { name } = c.req.valid("json");
            await nameVersion(getDb(c.env.DB), await named(c, studio), name);
            await trackStudio(
                c,
                EventType.STUDIO_VERSION,
                await c.var.getUserId(),
                studio.teamId
            );
            return list(c, studio);
        }
    );

    routes.delete(`${base}/versions/:number`, guard, async (c) => {
        const studio = await requireManagedStudio(c);
        const db = getDb(c.env.DB);
        await deleteVersion(db, await named(c, studio));
        await runInBackground(c, "delete a version's files", async () => {
            await deleteStaleFiles(db, c.env.BLOB, filesId(studio));
        });
        return list(c, studio);
    });

    return routes;
}

export const studioVersionRoutes = versionRoutes(
    studioRoute(),
    requireViewerMiddleware
);
