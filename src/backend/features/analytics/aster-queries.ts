/** Aster's own dashboard: aggregates only, and a team's robots and articles only as counts. */
import {
    and,
    count,
    countDistinct,
    eq,
    gte,
    isNotNull,
    isNull,
    lte,
    min,
    sql,
    sum
} from "drizzle-orm";
import { type SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { ArticleId } from "../../../../skill/src/assembly/articles.ts";
import { type Db } from "../../db/client";
import { agentKeys } from "../agents/schema";
import { listLiveArticles } from "../aster/articles";
import { designs, teamArticles } from "../aster/schema";
import type {
    AsterActionUsage,
    AsterArticleUsage,
    AsterDay,
    AsterNow,
    AsterUsageOut
} from "./contract";
import { type DayRange } from "./day";
import { SIGNED_OUT_USER_ID } from "./logged-event";
import { clampRange, eachDay } from "./range";
import { dailyArticleUsers, dailyAsterUsers, dailyTeamMetrics } from "./schema";
import {
    AppFeature,
    type AsterAction,
    EventType,
    TEAM_ARTICLES_TOPIC
} from "./usage";

const within = (day: SQLiteColumn, range: DayRange) =>
    and(gte(day, range.from), lte(day, range.to));

/** Distinct people, leaving out the row everybody signed out shares. */
const peopleIn = (userId: SQLiteColumn) =>
    countDistinct(sql`nullif(${userId}, ${SIGNED_OUT_USER_ID})`);

const signedOutOf = (userId: SQLiteColumn, times: SQLiteColumn) =>
    sql<number>`sum(iif(${userId} = ${SIGNED_OUT_USER_ID}, ${times}, 0))`.mapWith(
        Number
    );

export async function getAsterUsage(
    db: Db,
    range: DayRange
): Promise<AsterUsageOut> {
    const [people, teams, actions, series, articles, now] = await Promise.all([
        countPeople(db, range),
        countTeams(db, range),
        getActions(db, range),
        getDays(db, range),
        getArticles(db, range),
        getNow(db)
    ]);
    return { people, teams, actions, series, now, ...articles };
}

async function countPeople(db: Db, range: DayRange): Promise<number> {
    const { day, userId } = dailyAsterUsers;
    const row = await db
        .select({ people: peopleIn(userId) })
        .from(dailyAsterUsers)
        .where(within(day, range))
        .get();
    return row?.people ?? 0;
}

async function countTeams(db: Db, range: DayRange): Promise<number> {
    const { day, category, teamId } = dailyTeamMetrics;
    const row = await db
        .select({ teams: countDistinct(teamId) })
        .from(dailyTeamMetrics)
        .where(and(eq(category, AppFeature.ASTER), within(day, range)))
        .get();
    return row?.teams ?? 0;
}

async function getActions(
    db: Db,
    range: DayRange
): Promise<AsterUsageOut["actions"]> {
    const { day, action, userId, times } = dailyAsterUsers;
    const rows = await db
        .select({
            action,
            times: sum(times).mapWith(Number),
            people: peopleIn(userId),
            signedOutTimes: signedOutOf(userId, times)
        })
        .from(dailyAsterUsers)
        .where(within(day, range))
        .groupBy(action)
        .all();
    return Object.fromEntries(
        rows.map(({ action, ...usage }) => [
            action,
            usage satisfies AsterActionUsage
        ])
    );
}

/** Every day of the range from the first that Aster's use was counted. */
async function getDays(db: Db, requested: DayRange): Promise<AsterDay[]> {
    const { day, action, userId, times } = dailyAsterUsers;
    const first = await db
        .select({ day: min(day) })
        .from(dailyAsterUsers)
        .get();
    if (!first?.day) return [];
    const range = clampRange(requested, first.day);
    const timesOf = (...counted: AsterAction[]) =>
        sql<number>`sum(iif(${action} in ${counted}, ${times}, 0))`.mapWith(
            Number
        );
    const rows = await db
        .select({
            day,
            people: peopleIn(userId),
            robotOpens: timesOf(
                EventType.ASTER_OPEN,
                EventType.ASTER_EXAMPLE_OPEN
            ),
            articleOpens: timesOf(EventType.ASTER_ARTICLE_OPEN)
        })
        .from(dailyAsterUsers)
        .where(within(day, range))
        .groupBy(day)
        .all();
    const byDay = new Map(rows.map((row) => [row.day, row]));
    return eachDay(range).map(
        (each) =>
            byDay.get(each) ?? {
                day: each,
                people: 0,
                robotOpens: 0,
                articleOpens: 0
            }
    );
}

/** Each of Aster's own, opened or not, and all of the teams' together. */
async function getArticles(
    db: Db,
    range: DayRange
): Promise<Pick<AsterUsageOut, "articles" | "teamArticles">> {
    const { day, topic, userId, opens, reads, agentReads } = dailyArticleUsers;
    const [live, rows] = await Promise.all([
        listLiveArticles(db),
        db
            .select({
                topic,
                opens: sum(opens).mapWith(Number),
                reads: sum(reads).mapWith(Number),
                agentReads: sum(agentReads).mapWith(Number),
                people: countDistinct(
                    sql`iif(${userId} <> ${SIGNED_OUT_USER_ID} and ${opens} > 0, ${userId}, null)`
                )
            })
            .from(dailyArticleUsers)
            .where(within(day, range))
            .groupBy(topic)
            .all()
    ]);
    const usage = new Map(
        rows.map(({ topic, ...counts }) => [topic, counts] as const)
    );
    const usageOf = (topic: string): AsterArticleUsage =>
        usage.get(topic) ?? { opens: 0, reads: 0, agentReads: 0, people: 0 };
    return {
        articles: Object.entries(live)
            .flatMap(([topic, article]) =>
                article
                    ? [
                          {
                              topic: topic as ArticleId,
                              title: article.title,
                              ...usageOf(topic)
                          }
                      ]
                    : []
            )
            .toSorted((a, b) => b.opens - a.opens),
        teamArticles: usageOf(TEAM_ARTICLES_TOPIC)
    };
}

/** What there is today, whatever the range. */
async function getNow(db: Db): Promise<AsterNow> {
    const [robots, written, agents] = await Promise.all([
        db
            .select({
                robots: count(),
                publicRobots:
                    sql<number>`coalesce(sum(${designs.isPublic}), 0)`.mapWith(
                        Number
                    )
            })
            .from(designs)
            .where(
                and(isNull(designs.proposalFor), isNotNull(designs.manifest))
            )
            .get(),
        db.select({ teamArticles: count() }).from(teamArticles).get(),
        db
            .select({ people: countDistinct(agentKeys.userId) })
            .from(agentKeys)
            .get()
    ]);
    return {
        robots: robots?.robots ?? 0,
        publicRobots: robots?.publicRobots ?? 0,
        teamArticles: written?.teamArticles ?? 0,
        peopleWithAgents: agents?.people ?? 0
    };
}
