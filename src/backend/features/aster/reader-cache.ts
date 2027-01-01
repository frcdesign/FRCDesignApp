/** Keeps what Aster reads in the browser of whoever reads it, until it changes; see docs/architecture/platform.md. */
import type { MiddlewareHandler } from "hono";
import { isArticleId } from "../../../../skill/src/assembly/read-article.ts";
import { getDb } from "../../db/client";
import {
    cacheMiddleware,
    CachePolicy,
    keepWhileCurrent
} from "../../lib/cache";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { requireKnownSignIn } from "../auth/guards";
import {
    type AsterVersionsOut,
    readerVersion,
    robotsVersion,
    wikiVersion
} from "../cache-versions/contract";
import { getCacheVersions } from "../cache-versions/store";
import { canCommentOnExamples } from "./examples";
import { getReaderId } from "./guards";

async function getAsterVersions(c: AppContext): Promise<AsterVersionsOut> {
    const id = await getReaderId(c);
    return {
        // First, so that a version is never newer than what's known of its reader
        reader: id ? { id, isAdmin: await canCommentOnExamples(c) } : undefined,
        versions: await getCacheVersions(getDb(c.env.DB), id)
    };
}

/** For what someone reads as themselves or as one of their teams. */
export const readerCache = keepWhileCurrent(
    CachePolicy.PRIVATE_CACHE,
    async (c) => readerVersion(await getAsterVersions(c))
);

/** For the list of robots, which has other teams' too. */
export const robotsCache = keepWhileCurrent(
    CachePolicy.PRIVATE_CACHE,
    async (c) => robotsVersion(await getAsterVersions(c))
);

const wikiCache = keepWhileCurrent(CachePolicy.PUBLIC_CACHE, async (c) =>
    wikiVersion({
        versions: await getCacheVersions(getDb(c.env.DB), undefined)
    })
);

/** For one article: Aster's own is the same for everyone, and a team's is its members'. */
export const articleCache: MiddlewareHandler<AppContextEnv> = (c, next) =>
    isArticleId(c.req.param("topic") ?? "")
        ? wikiCache(c, next)
        : readerCache(c, next);

export const asterVersionRoute = getApp();

asterVersionRoute.get("/aster-versions", cacheMiddleware(), async (c) => {
    // Or a page would take its reader for a visitor
    await requireKnownSignIn(c);
    return c.json((await getAsterVersions(c)) satisfies AsterVersionsOut);
});
