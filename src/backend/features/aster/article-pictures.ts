/** Articles' thumbnails: those the build draws of Aster's own, and the robot's picture for any other. */
import { and, isNotNull, sql } from "drizzle-orm";
import {
    type Article,
    ARTICLES
} from "../../../../skill/src/assembly/articles.ts";
import {
    type Articles,
    picturedIn,
    pictureKey
} from "../../../../skill/src/assembly/read-article.ts";
import { getDb } from "../../db/client";
import { readJsonAsset } from "../../lib/assets";
import type { AppContext } from "../../lib/context";
import {
    ARTICLE_PICTURES_PATH,
    articlePicturePath,
    type ArticlePictures,
    designPicturePath
} from "./contract";
import { getExamples } from "./examples";
import { designs } from "./schema";
import type { TeamArticle } from "./team-articles";

/** Each article's by its topic or id. One that shows no robot has none. */
export async function getArticlePictures(
    c: AppContext,
    own: Articles,
    mine: TeamArticle[] = []
): Promise<Map<string, string>> {
    const drawn =
        (await readJsonAsset<ArticlePictures>(c, ARTICLE_PICTURES_PATH)) ?? {};
    const examples = new Map(
        (await getExamples(c)).map(({ id, manifest }) => [id, manifest.picture])
    );
    const robotOf = (article: Article) => picturedIn(article)?.model.robot;
    const hosted = await getTeamRobots(
        c,
        mine.flatMap(({ article }) => robotOf(article) ?? [])
    );
    const drawnOf = (article: Article | undefined) => {
        const example = article && picturedIn(article);
        const hash = example && drawn[pictureKey(example)];
        return hash && articlePicturePath(hash);
    };
    const robotPictureOf = (article: Article, teamId?: string) => {
        const robot = robotOf(article);
        if (robot === undefined) return undefined;
        const team = hosted.get(robot);
        const hash =
            examples.get(robot) ??
            (team?.teamId === teamId ? team?.picture : undefined);
        return hash && designPicturePath(robot, hash);
    };
    const pictures = new Map<string, string>();
    const add = (id: string, picture: string | undefined) => {
        if (picture) pictures.set(id, picture);
    };
    for (const [topic, article] of Object.entries(own)) {
        if (!article) continue;
        const built = (ARTICLES as Articles)[topic];
        add(
            topic,
            // One changed in the app since the build keeps its file's
            drawnOf(article) ?? drawnOf(built) ?? robotPictureOf(article)
        );
    }
    for (const { id, teamId, article } of mine) {
        add(id, drawnOf(article) ?? robotPictureOf(article, teamId));
    }
    return pictures;
}

async function getTeamRobots(c: AppContext, ids: string[]) {
    if (!ids.length)
        return new Map<string, { teamId: string; picture: string }>();
    const rows = await getDb(c.env.DB)
        .select({
            id: designs.id,
            teamId: designs.teamId,
            manifest: designs.manifest
        })
        .from(designs)
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${designs.id} in (select value from json_each(${JSON.stringify(ids)}))`,
                isNotNull(designs.manifest)
            )
        );
    return new Map(
        rows.map(({ id, teamId, manifest }) => [
            id,
            { teamId, picture: manifest!.picture }
        ])
    );
}
