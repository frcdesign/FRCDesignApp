/**
 * The pull requests with a live Preview, for staging's picker. Read from
 * GitHub, which needs no secret for a public repository, and checked against
 * each Preview's own `/api/environment`.
 */
import { rateLimitedError } from "../../lib/api-error";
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

/** The client shows its own wording, naming `GITHUB_TOKEN`; this is for the logs. */
export const GITHUB_RATE_LIMITED = "GitHub rate limit reached";

/** GitHub answers a spent limit with 429, or 403 with no requests remaining. */
function rateLimitedFor(res: Response): number | undefined {
    const spent =
        res.status === 429 ||
        (res.status === 403 &&
            res.headers.get("x-ratelimit-remaining") === "0");
    if (!spent) return undefined;
    const retryAfter = Number(res.headers.get("retry-after"));
    if (retryAfter > 0) return retryAfter;
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    return reset > 0 ? Math.max(1, Math.ceil(reset - Date.now() / 1000)) : 60;
}

function fetchOpenPulls(
    fetcher: typeof fetch,
    token: string | undefined
): Promise<Response> {
    const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "frc-design-app-staging"
    };
    if (token !== undefined) headers.Authorization = `Bearer ${token}`;
    return fetcher(
        `https://api.github.com/repos/${GITHUB_REPOSITORY}/pulls?state=open&per_page=100`,
        { headers }
    );
}

/** A bad or expired token is a 401; an organization's token policy, or a token without this repository, a 403 or 404. */
function isTokenRefused(res: Response): boolean {
    if (res.status === 401 || res.status === 404) return true;
    return res.status === 403 && rateLimitedFor(res) === undefined;
}

async function githubMessage(res: Response): Promise<string> {
    const text = await res.text().catch(() => "");
    try {
        return (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {
        return text;
    }
}

/** Whether the Worker at `origin` is up and deployed as a Preview. */
export async function answersAsPreview(
    origin: string,
    fetcher: typeof fetch = fetch
): Promise<boolean> {
    try {
        const answer = await fetcher(`${origin}/api/environment`);
        const info = answer.ok
            ? await answer.json<{ kind?: string }>()
            : undefined;
        return info?.kind === "preview";
    } catch {
        return false;
    }
}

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
    const token = githubToken?.trim() || undefined;
    let res = await fetchOpenPulls(fetcher, token);
    if (token !== undefined && isTokenRefused(res)) {
        console.warn(
            `GitHub refused GITHUB_TOKEN (${res.status}: ${await githubMessage(res)}); listing without it`
        );
        res = await fetchOpenPulls(fetcher, undefined);
    }
    const retryAfter = rateLimitedFor(res);
    if (retryAfter !== undefined) {
        console.warn("GitHub rate-limited the picker", {
            withToken: token !== undefined,
            retryAfterSeconds: retryAfter
        });
        throw rateLimitedError(GITHUB_RATE_LIMITED, retryAfter);
    }
    if (!res.ok) {
        throw new Error(
            `GitHub answered ${res.status}: ${await githubMessage(res)}`
        );
    }
    const pulls = (await res.json<PullRequest[]>()).filter(
        // A fork's pull request gets no Preview.
        (pull) => pull.head.repo?.full_name === GITHUB_REPOSITORY
    );
    const live = await Promise.all(
        pulls.map(async (pull): Promise<LivePreview | undefined> => {
            const name = prPreviewName(pull.number);
            const url = previewOrigin(name, subdomain);
            if (!(await answersAsPreview(url, fetcher))) return undefined;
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
