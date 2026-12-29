/** What someone's AI agent does with their teams' robots, as them. */
import { getDb } from "../../db/client";
import { getApp } from "../../lib/context";
import { requireAgentMiddleware } from "../agents/guards";
import { commentRoutes } from "./comment-routes";
import type { AgentProposal, AgentRobotsOut } from "./contract";
import {
    canCommentOnExamples,
    getExamples,
    namedExample,
    toExampleOut,
    toExampleSummary
} from "./examples";
import { requireDesign } from "./guards";
import { listOpenProposals } from "./proposals";
import { serveJson } from "./serve-file";
import { getOpenComments, listDesigns } from "./store";
import { toDesignOut } from "./design-out";
import { versionRoutes } from "./version-routes";

const ROBOT = "/agent/robots/:designId";

export const asterAgentRoutes = getApp();

asterAgentRoutes.get("/agent/robots", requireAgentMiddleware, async (c) => {
    const db = getDb(c.env.DB);
    const { mine } = await listDesigns(db, await c.var.getUserId());
    const robots = (await canCommentOnExamples(c))
        ? [...mine, ...(await getExamples(c)).map(toExampleSummary)]
        : mine;
    const proposals = await listOpenProposals(
        db,
        robots.map(({ id }) => id)
    );
    const open = await getOpenComments(
        db,
        [...robots, ...proposals].map(({ id }) => id)
    );
    const commented = (id: string, name: string): AgentProposal => ({
        id,
        name,
        openComments: open.get(id)?.count ?? 0,
        askedAt: open.get(id)?.askedAt?.toISOString(),
        url: `${c.env.APP_URL}/aster/${id}`
    });
    return c.json({
        robots: robots.map(({ id, name, team, published }) => ({
            ...commented(id, name),
            team,
            isPublished: published !== undefined,
            proposals: proposals
                .filter(({ robotId }) => robotId === id)
                .map((each) => commented(each.id, each.name))
        }))
    } satisfies AgentRobotsOut);
});

asterAgentRoutes.get(ROBOT, requireAgentMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) return c.json(await toExampleOut(c, example));
    const { design, access } = await requireDesign(c);
    const userId = await c.var.getUserId();
    return c.json(await toDesignOut(getDb(c.env.DB), design, userId, access));
});

asterAgentRoutes.get(`${ROBOT}/files/:hash`, requireAgentMiddleware, serveJson);

asterAgentRoutes.route("/", commentRoutes(ROBOT, requireAgentMiddleware, "ai"));

asterAgentRoutes.route("/", versionRoutes(ROBOT, requireAgentMiddleware));
