/** Articles a team adds, which only its members read. Any of them changes one, as a change can be undone. */
import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Article } from "../../../../skill/src/assembly/articles.ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { type FirstTeam, TeamRole } from "../teams/contract";
import {
    getRobotTeamIds,
    getRole,
    getTeamsById,
    shownTeam
} from "../teams/store";
import { readContent } from "./articles";
import { MAX_TEAM_ARTICLES } from "./articles-contract";
import type { Commented, Writer } from "./comments";
import { articleVersions, designComments, teamArticles } from "./schema";

type TeamArticleRow = typeof teamArticles.$inferSelect;

export interface TeamArticle {
    id: string;
    teamId: string;
    /** Absent for someone on their own. */
    team?: FirstTeam;
    article: Article;
    canDelete: boolean;
}

/** One of a team the caller is on; undefined for any other, as for one that isn't there. */
export async function findTeamArticle(
    db: Db,
    id: string,
    userId: string
): Promise<{ row: TeamArticleRow; canDelete: boolean } | undefined> {
    const row = await db
        .select()
        .from(teamArticles)
        .where(eq(teamArticles.id, id))
        .get();
    const role = row && (await getRole(db, row.teamId, userId));
    if (!row || role === undefined) return undefined;
    return { row, canDelete: canDelete(row, role, userId) };
}

function canDelete(row: TeamArticleRow, role: TeamRole, userId: string) {
    return role === TeamRole.ADMIN || row.createdBy === userId;
}

/** Those of every team the caller is on, the newest first. */
export async function listTeamArticles(
    db: Db,
    userId: string
): Promise<TeamArticle[]> {
    const teamIds = await getRobotTeamIds(db, userId);
    const rows = await db
        .select({ row: teamArticles, article: articleVersions.article })
        .from(teamArticles)
        .innerJoin(
            articleVersions,
            sql`${articleVersions.topic} = ${teamArticles.id} and ${articleVersions.number} = (select max(number) from article_versions where topic = ${teamArticles.id})`
        )
        .where(inArray(teamArticles.teamId, teamIds))
        .orderBy(desc(teamArticles.createdAt));
    const used = [...new Set(rows.map(({ row }) => row.teamId))];
    const teams = await getTeamsById(db, used);
    const roles = new Map(
        await Promise.all(
            used.map(async (id) => [id, await getRole(db, id, userId)] as const)
        )
    );
    return rows.flatMap(({ row, article }) => {
        const team = teams.get(row.teamId);
        const role = roles.get(row.teamId);
        if (!team || role === undefined) return [];
        return [
            {
                id: row.id,
                teamId: row.teamId,
                team: shownTeam(team),
                article,
                canDelete: canDelete(row, role, userId)
            }
        ];
    });
}

/** Adds one to a team that whoever adds it is on. */
export async function addTeamArticle(
    db: Db,
    teamId: string,
    content: string,
    { by, userId }: Omit<Writer, "agentId">
): Promise<{ id: string; article: Article }> {
    const article = readContent(content, 1);
    const existing = await db
        .select({ value: count() })
        .from(teamArticles)
        .where(eq(teamArticles.teamId, teamId))
        .get();
    if ((existing?.value ?? 0) >= MAX_TEAM_ARTICLES) {
        throw handledError(
            `A team can have ${MAX_TEAM_ARTICLES} articles. Delete one first.`,
            HttpStatus.CONFLICT
        );
    }
    const id = crypto.randomUUID();
    const createdAt = new Date();
    await db.batch([
        db
            .insert(teamArticles)
            .values({ id, teamId, createdBy: userId, createdAt }),
        db.insert(articleVersions).values({
            topic: id,
            number: article.version,
            article,
            by,
            createdBy: userId,
            createdAt
        })
    ]);
    return { id, article };
}

export async function deleteTeamArticle(db: Db, id: string): Promise<void> {
    await db.batch([
        db.delete(designComments).where(eq(designComments.designId, id)),
        db.delete(articleVersions).where(eq(articleVersions.topic, id)),
        db.delete(teamArticles).where(eq(teamArticles.id, id))
    ]);
}

/** One as what comments are on: with each section in place of an assembly. */
export function commentedTeamArticle(
    { id, teamId }: TeamArticleRow,
    { sections }: Article
): Commented {
    return {
        id,
        teamId,
        isArticle: true,
        manifest: {
            documents: sections.map((section) => ({
                file: `${id}#${section.id}`
            }))
        }
    };
}
