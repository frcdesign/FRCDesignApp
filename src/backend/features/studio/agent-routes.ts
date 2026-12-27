/** What someone's AI agent does with their teams' robots, as them. */
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { requireAgentMiddleware } from "../agents/guards";
import { commentRoutes } from "./comment-routes";
import type { AgentRobotsOut } from "./contract";
import { requireStudio } from "./guards";
import { serveJson } from "./serve-file";
import { countOpenComments, listStudios, toStudioOut } from "./store";

const ROBOT = "/agent/robots/:studioId";

export const studioAgentRoutes = getApp();

studioAgentRoutes.get("/agent/robots", requireAgentMiddleware, async (c) => {
    const db = getDb(c.env.DB);
    const { mine } = await listStudios(db, await c.var.getUserId());
    const open = await countOpenComments(
        db,
        mine.map(({ id }) => id)
    );
    return c.json({
        robots: mine.map(({ id, name, team, published }) => ({
            id,
            name,
            team,
            isPublished: published !== undefined,
            openComments: open.get(id) ?? 0,
            url: `${c.env.APP_URL}/studio/${id}`
        }))
    } satisfies AgentRobotsOut);
});

studioAgentRoutes.get(ROBOT, requireAgentMiddleware, async (c) => {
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
