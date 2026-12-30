import { getDb } from "../../db/client";
import type { AppContext } from "../../lib/context";
import type { AgentProposal, AgentRobotsOut } from "./contract";
import {
    canCommentOnExamples,
    getExamples,
    toExampleSummary
} from "./examples";
import { listOpenProposals } from "./proposals";
import { getOpenComments, listDesigns } from "./store";

/** The robots an agent can work with, and what waits for it on each. */
export async function getRobotSummaries(
    c: AppContext
): Promise<AgentRobotsOut> {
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
    return {
        robots: robots.map(({ id, name, team, published }) => ({
            ...commented(id, name),
            team,
            isPublished: published !== undefined,
            proposals: proposals
                .filter(({ robotId }) => robotId === id)
                .map((each) => commented(each.id, each.name))
        }))
    };
}
