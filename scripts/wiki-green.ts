/**
 * Fails when this branch changes what the wiki's admins marked green on staging, but for what the pull request's
 * description answers for, a line each:
 *
 *     Green: shafts#ends/A snap ring, asked for
 *     Green: shafts, fixed a broken link
 *
 * The first names a card, and the second a whole article. It runs with no packages installed.
 *
 *     npm run wiki:green
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import {
    changedPieces,
    piecesOf
} from "../skill/src/assembly/article-marks.ts";
import type {
    Article,
    ArticleExample
} from "../skill/src/assembly/articles.ts";

const MARKS_URL = "https://staging.frcdesign.org/api/articles/green";
const { BASE = "origin/staging", PR_BODY = "" } = process.env;

const git = (...args: string[]) =>
    execFileSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 28 });

async function readGreen(): Promise<Record<string, string[]> | undefined> {
    try {
        const response = await fetch(MARKS_URL, {
            signal: AbortSignal.timeout(20_000)
        });
        if (!response.ok) throw new Error(`It answered ${response.status}`);
        return ((await response.json()) as { green: Record<string, string[]> })
            .green;
    } catch (error) {
        console.warn(
            `::warning::Nothing was checked, as staging's marks can't be read: ${String(error)}`
        );
        return undefined;
    }
}

/** Every green piece this branch changes, by its words, its card or the model it draws. */
function findChanged(green: Record<string, string[]>): string[] {
    const base = git("merge-base", BASE, "HEAD").trim();
    const files = new Set(
        git("diff", "--name-only", "-z", base, "--", "articles").split("\0")
    );
    const isRedrawn = (piece: unknown) => {
        const { model } = (piece ?? {}) as Partial<ArticleExample>;
        return files.has(`articles/models/${model?.robot}/${model?.file}`);
    };
    return Object.entries(green).flatMap(([topic, marked]) => {
        const path = `articles/${topic}.json`;
        // One that's only on staging has no file to change
        if (!git("ls-tree", "--name-only", base, path)) return [];
        const before = JSON.parse(git("show", `${base}:${path}`)) as Article;
        const after = existsSync(path)
            ? (JSON.parse(readFileSync(path, "utf8")) as Article)
            : undefined;
        const pieces = piecesOf(before);
        const changed = after
            ? changedPieces(before, after)
            : Object.keys(pieces);
        return marked
            .filter((id) => changed.includes(id) || isRedrawn(pieces[id]))
            .map((id) => `${topic}#${id}`);
    });
}

function isAnswered(piece: string): boolean {
    const [topic] = piece.split("#", 1);
    return PR_BODY.split(/\r?\n/).some((line) => {
        const said = /^Green: (.+)$/.exec(line.trim())?.[1];
        return [topic, piece].some((name) => said?.startsWith(`${name}, `));
    });
}

const green = await readGreen();
if (green) {
    const left = findChanged(green).filter((piece) => !isAnswered(piece));
    if (left.length) {
        console.error(
            `::error::This changes what an admin marked green in the wiki:%0A${left.join("%0A")}`
        );
        console.error(
            [
                ...left,
                "",
                "Green is good as it is. Put these back, unless a person asked for this very change, or it's a technical fix",
                "or formatting that leaves what it says and shows alone. Then add a line to the pull request's description",
                "for each, or for its whole article, and run the failed job again:",
                "",
                `Green: ${left[0]}, why`
            ].join("\n")
        );
        process.exitCode = 1;
    } else {
        console.log("Nothing marked green is changed.");
    }
}
