/**
 * Which pull request a Preview build ran for, and whether it is still open.
 * The number comes from the build's artifact, which the pull request's own
 * code wrote, so GitHub has to confirm it: this repository's pull request, at
 * the commit the build ran on. Reads HEAD_SHA (the build run's), GITHUB_TOKEN
 * and GITHUB_REPOSITORY. See docs/architecture/environments.md.
 *
 *     npx tsx scripts/environments/pull-request.ts <number-file>   # number, state
 */
import { readFileSync } from "node:fs";
import { output } from "./cloudflare.ts";

/** `superseded`: the pull request has moved on from this build, or isn't the one it claims. */
export type PullRequestState = "open" | "closed" | "superseded";

export interface PullRequest {
    number: number;
    state: string;
    head: { sha: string; repo: { full_name: string } | null };
    merge_commit_sha: string | null;
}

const NUMBER = /^[1-9][0-9]{0,8}$/;

/** The artifact's number, if it is one; anything else is refused. */
export function toPullRequestNumber(raw: string): number | undefined {
    const trimmed = raw.trim();
    return NUMBER.test(trimmed) ? Number(trimmed) : undefined;
}

export function pullRequestState(
    pull: PullRequest,
    headSha: string,
    repository: string
): PullRequestState {
    const ours = pull.head.repo?.full_name === repository;
    const built =
        pull.head.sha === headSha || pull.merge_commit_sha === headSha;
    if (!ours || !built) return "superseded";
    return pull.state === "open" ? "open" : "closed";
}

async function main(): Promise<void> {
    const [file] = process.argv.slice(2);
    const { HEAD_SHA, GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
    if (!file || !HEAD_SHA || !GITHUB_TOKEN || !GITHUB_REPOSITORY) {
        throw new Error(
            "Usage: HEAD_SHA, GITHUB_TOKEN and GITHUB_REPOSITORY set; pull-request.ts <number-file>"
        );
    }
    const number = toPullRequestNumber(readFileSync(file, "utf8"));
    if (number === undefined) {
        throw new Error("The artifact's pull request number is not a number");
    }
    const res = await fetch(
        `https://api.github.com/repos/${GITHUB_REPOSITORY}/pulls/${number}`,
        {
            headers: {
                Accept: "application/vnd.github+json",
                Authorization: `Bearer ${GITHUB_TOKEN}`,
                "User-Agent": "frc-design-app-ci"
            }
        }
    );
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const state = pullRequestState(
        (await res.json()) as PullRequest,
        HEAD_SHA,
        GITHUB_REPOSITORY
    );
    output({ number: String(number), state });
}

if (process.argv[1]?.endsWith("pull-request.ts")) {
    main().catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
