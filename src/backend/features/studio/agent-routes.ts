/** What someone's AI agent does with their teams' robots, as them. */
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { requireAgentMiddleware } from "../agents/guards";
import { commentRoutes } from "./comment-routes";
import type { AgentRobotsOut } from "./contract";
import {
    canCommentOnExamples,
    getExamples,
    namedExample,
    toExampleOut,
    toExampleSummary
} from "./examples";
import { requireStudio } from "./guards";
import { serveJson } from "./serve-file";
import { getOpenComments, listStudios, toStudioOut } from "./store";
import { versionRoutes } from "./version-routes";

const ROBOT = "/agent/robots/:studioId";

export const studioAgentRoutes = getApp();

studioAgentRoutes.get("/agent/robots", requireAgentMiddleware, async (c) => {
    const db = getDb(c.env.DB);
    const { mine } = await listStudios(db, await c.var.getUserId());
    const robots = (await canCommentOnExamples(c))
        ? [...mine, ...(await getExamples(c)).map(toExampleSummary)]
        : mine;
    const open = await getOpenComments(
        db,
        robots.map(({ id }) => id)
    );
    return c.json({
        robots: robots.map(({ id, name, team, published }) => ({
            id,
            name,
            team,
            isPublished: published !== undefined,
            openComments: open.get(id)?.count ?? 0,
            askedAt: open.get(id)?.askedAt?.toISOString(),
            url: `${c.env.APP_URL}/studio/${id}`
        }))
    } satisfies AgentRobotsOut);
});

studioAgentRoutes.get(ROBOT, requireAgentMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) return c.json(await toExampleOut(c, example));
    const { studio, access } = await requireStudio(c);
    return c.json(await toStudioOut(getDb(c.env.DB), studio, access));
});

studioAgentRoutes.get(
    `${ROBOT}/files/:hash`,
    requireAgentMiddleware,
    serveJson
);

studioAgentRoutes.route(
    "/",
    commentRoutes(ROBOT, requireAgentMiddleware, "ai")
);

studioAgentRoutes.route("/", versionRoutes(ROBOT, requireAgentMiddleware));
