import { type FirstTeam, teamLabel } from "@backend/features/teams/contract";
import type { ArticleSummary } from "@backend/features/aster/articles-contract";
import { m } from "../../paraglide/messages";
import { groupArticles, groupName } from "./article-groups";
import { useArticlesQuery } from "./queries";

interface ArticleGroupShown {
    name: string;
    articles: (ArticleSummary & { topic: string })[];
}

/** Each of the reader's teams' own articles, then Aster's by what they're about. */
export function useArticleGroups(): ArticleGroupShown[] {
    const { data } = useArticlesQuery();
    const teams = new Map<string, ArticleGroupShown>();
    for (const { id, team, ...article } of data?.mine ?? []) {
        const name = nameOf(team);
        const group = teams.get(name) ?? { name, articles: [] };
        group.articles.push({ ...article, topic: id });
        teams.set(name, group);
    }
    return [
        ...teams.values(),
        ...groupArticles(data?.articles ?? []).map(({ group, articles }) => ({
            name: groupName(group),
            articles
        }))
    ];
}

function nameOf(team: FirstTeam | undefined): string {
    return team ? teamLabel(team) : m.asterArticlesYours();
}
