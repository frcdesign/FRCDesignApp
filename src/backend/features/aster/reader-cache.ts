/** Keeps what Aster reads in the browser of whoever reads it, until it changes; see docs/architecture/platform.md. */
import type { MiddlewareHandler } from "hono";
import { isArticleId } from "../../../../skill/src/assembly/read-article.ts";
import { getDb } from "../../db/client";
import { CachePolicy, keepWhileCurrent } from "../../lib/cache";
import type { AppContextEnv } from "../../lib/context";
import {
    readerVersion,
    robotsVersion,
    wikiVersion
} from "../cache-versions/contract";
import { getReaderVersions } from "../cache-versions/reader";
import { getCacheVersions } from "../cache-versions/store";

/** For what someone reads as themselves or as one of their teams. */
export const readerCache = keepWhileCurrent(
    CachePolicy.PRIVATE_CACHE,
    async (c) => readerVersion(await getReaderVersions(c))
);

/** For the list of robots, which has other teams' too. */
export const robotsCache = keepWhileCurrent(
    CachePolicy.PRIVATE_CACHE,
    async (c) => robotsVersion(await getReaderVersions(c))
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
