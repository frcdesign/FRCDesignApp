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
import { requireStudio } from "./guards";
import { listOpenProposals } from "./proposals";
import { serveJson } from "./serve-file";
import { getOpenComments, listStudios } from "./store";
import { toStudioOut } from "./studio-out";
import { versionRoutes } from "./version-routes";

const ROBOT = "/agent/robots/:studioId";

export const studioAgentRoutes = getApp();

studioAgentRoutes.get("/agent/robots", requireAgentMiddleware, async (c) => {
    const db = getDb(c.env.DB);
    const { mine } = await listStudios(db, await c.var.getUserId());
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
        url: `${c.env.APP_URL}/studio/${id}`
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

studioAgentRoutes.get(ROBOT, requireAgentMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) return c.json(await toExampleOut(c, example));
    const { studio, access } = await requireStudio(c);
    const userId = await c.var.getUserId();
    return c.json(await toStudioOut(getDb(c.env.DB), studio, userId, access));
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
