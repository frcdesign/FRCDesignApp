/** What someone's AI agent does with their teams' robots, as them. */
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { requireAgentMiddleware } from "../agents/guards";
import { commentRoutes } from "./comment-routes";
import { getRobotSummaries } from "./agent-robots";
import { namedExample, toExampleOut } from "./examples";
import { requireDesign } from "./guards";
import { serveJson } from "./serve-file";
import { toDesignOut } from "./design-out";
import { versionRoutes } from "./version-routes";

const ROBOT = "/agent/robots/:designId";

export const asterAgentRoutes = getApp();

asterAgentRoutes.get("/agent/robots", requireAgentMiddleware, async (c) =>
    c.json(await getRobotSummaries(c))
);

asterAgentRoutes.get(ROBOT, requireAgentMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) return c.json(await toExampleOut(c, example));
    const { design, access } = await requireDesign(c);
    const userId = await c.var.getUserId();
    return c.json(await toDesignOut(getDb(c.env.DB), design, userId, access));
});

asterAgentRoutes.get(`${ROBOT}/files/:hash`, requireAgentMiddleware, serveJson);

asterAgentRoutes.route("/", commentRoutes(ROBOT, requireAgentMiddleware, "ai"));

asterAgentRoutes.route("/", versionRoutes(ROBOT, requireAgentMiddleware, "ai"));
