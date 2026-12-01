/**
 * A robot-code path to its FRCDesignApp path, as the history rewrite maps it.
 *
 * git filter-repo takes its --filename-callback as a Python function body, so running this prints that body, built from
 * the same rules: `git filter-repo --filename-callback "$(tsx pathmap.ts)"`.
 */

export const ROOT_FILES = ["pyproject.toml", "uv.lock", "fs-studios.json"];
export const SAME = [
    "featurescripts/",
    "releases/",
    ".claude/skills/",
    ".github/workflows/"
];

export function pathmap(filename: string): string {
    if (
        ROOT_FILES.includes(filename) ||
        SAME.some((prefix) => filename.startsWith(prefix))
    )
        return filename;
    if (filename.startsWith("docs/"))
        return "docs/featurescripts/" + filename.slice("docs/".length);
    return "fs/" + filename;
}

/** The body of git filter-repo's --filename-callback, which gets `filename` as bytes. */
export function filterRepoCallback(): string {
    const bytes = (items: string[]): string =>
        `(${items.map((item) => `b"${item}"`).join(", ")})`;
    return [
        `ROOT = ${bytes(ROOT_FILES)}`,
        `SAME = ${bytes(SAME)}`,
        "if filename in ROOT or filename.startswith(SAME):",
        "    return filename",
        'if filename.startswith(b"docs/"):',
        '    return b"docs/featurescripts/" + filename[len(b"docs/"):]',
        'return b"fs/" + filename',
        ""
    ].join("\n");
}

const script = process.argv[1]?.replaceAll("\\", "/");
if (script?.endsWith("/pathmap.ts")) process.stdout.write(filterRepoCallback());
