/**
 * The pull requests with a live Preview, for staging's picker. Read from
 * GitHub, which needs no secret for a public repository, and checked against
 * each Preview's own `/api/environment`.
 */
import { kvStore } from "../../lib/kv-store";
import type { LivePreview } from "./picker-contract";
import {
    GITHUB_REPOSITORY,
    prPreviewName,
    previewOrigin,
    pullRequestUrl
} from "./names";

/** A minute: the picker is opened a few times a day, and GitHub limits callers without a token. */
const livePreviews = kvStore<LivePreview[]>("live-previews", {
    ttlSeconds: 60
});
const CACHE_ID = "open";

interface PullRequest {
    number: number;
    title: string;
    head: { ref: string; repo: { full_name: string } | null };
}

/**
 * This repository's open pull requests whose Preview answers as one; newest
 * first. None without the account's workers.dev subdomain.
 */
export async function listLivePreviews(
    kv: KVNamespace,
    subdomain: string | undefined,
    githubToken?: string,
    fetcher: typeof fetch = fetch
): Promise<LivePreview[]> {
    if (subdomain === undefined) return [];
    const cached = await livePreviews.get(kv, CACHE_ID);
    if (cached) return cached;
    const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "frc-design-app-staging"
    };
    if (githubToken) headers.Authorization = `Bearer ${githubToken}`;
    const res = await fetcher(
        `https://api.github.com/repos/${GITHUB_REPOSITORY}/pulls?state=open&per_page=100`,
        { headers }
    );
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const pulls = (await res.json<PullRequest[]>()).filter(
        // A fork's pull request gets no Preview.
        (pull) => pull.head.repo?.full_name === GITHUB_REPOSITORY
    );
    const live = await Promise.all(
        pulls.map(async (pull): Promise<LivePreview | undefined> => {
            const name = prPreviewName(pull.number);
            const url = previewOrigin(name, subdomain);
            try {
                const answer = await fetcher(`${url}/api/environment`);
                const info = answer.ok
                    ? await answer.json<{ kind?: string }>()
                    : undefined;
                if (info?.kind !== "preview") return undefined;
            } catch {
                return undefined;
            }
            return {
                name,
                number: pull.number,
                title: pull.title,
                branch: pull.head.ref,
                url,
                pullRequestUrl: pullRequestUrl(pull.number)
            };
        })
    );
    const previews = live
        .filter((each): each is LivePreview => each !== undefined)
        .sort((a, b) => b.number - a.number);
    await livePreviews.put(kv, CACHE_ID, previews);
    return previews;
}
