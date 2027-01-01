import { getDb } from "../../db/client";
import type { AppContext } from "../../lib/context";
import {
    type AgentProposal,
    type AgentRobotsOut,
    ARTICLES_ID
} from "./contract";
import { canCommentOnExamples, listExamples } from "./examples";
import { listOpenProposals, protectedRobots } from "./proposals";
import { articlePath } from "../../../../skill/src/assembly/articles.ts";
import { getOpenComments, listDesigns } from "./store";
import { listTeamArticles } from "./team-articles";

/** The robots an agent can work with, and what waits for it on each. */
export async function getRobotSummaries(
    c: AppContext
): Promise<AgentRobotsOut> {
    const db = getDb(c.env.DB);
    const userId = await c.var.getUserId();
    const { mine } = await listDesigns(db, userId);
    const teamArticles = await listTeamArticles(db, userId);
    const isAdmin = await canCommentOnExamples(c);
    const robots = isAdmin ? [...mine, ...(await listExamples(c))] : mine;
    const ids = robots.map(({ id }) => id);
    const proposals = await listOpenProposals(db, ids);
    const kept = await protectedRobots(db, ids);
    const open = await getOpenComments(db, [
        ...[...robots, ...proposals, ...teamArticles].map(({ id }) => id),
        ARTICLES_ID
    ]);
    const commented = (id: string, name: string): AgentProposal => ({
        id,
        name,
        openComments: open.get(id)?.count ?? 0,
        askedAt: open.get(id)?.askedAt?.toISOString(),
        url: `${c.env.APP_URL}/aster/${id}`
    });
    return {
        articles: isAdmin
            ? commented(ARTICLES_ID, "Aster's articles")
            : undefined,
        teamArticles: teamArticles.map(({ id, article }) => ({
            ...commented(id, article.title),
            url: c.env.APP_URL + articlePath(id)
        })),
        robots: robots.map(({ id, name, team, published }) => ({
            ...commented(id, name),
            team,
            isPublished: published !== undefined,
            isProtected: kept.has(id) || undefined,
            proposals: proposals
                .filter(({ robotId }) => robotId === id)
                .map((each) => commented(each.id, each.name))
        }))
    };
}
