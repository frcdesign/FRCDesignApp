/**
 * Makes robot-code's files, at the paths pathmap.ts gave them, work in FRCDesignApp's layout, as the move did.
 *
 * Runs on the working tree in cwd and touches only robot-code's paths. Prints each edit whose text it didn't find, which
 * is expected where a branch predates that text.
 */

import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as nodePath from "node:path";

const ROOT = process.cwd();
const MISSES: string[] = [];

const OLD_TOP = [
    "docs",
    "fs_cli",
    "fs_eval",
    "onshape_api",
    "onshape_icons",
    "std",
    "tests",
    "vscode-extension"
];

const escapeRegExp = (text: string): string =>
    text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const at = (path: string): string => nodePath.join(ROOT, path);

/** A file's text, its line endings read as `\n`. */
function read(path: string): string {
    return fs.readFileSync(at(path), "utf8").replace(/\r\n?/g, "\n");
}

function write(path: string, text: string): void {
    fs.writeFileSync(at(path), text, "utf8");
}

function tracked(...patterns: string[]): string[] {
    const out = execFileSync(
        "git",
        ["ls-files", "-co", "--exclude-standard", "--", ...patterns],
        { cwd: ROOT, encoding: "utf8" }
    );
    return [...new Set(out.split(/\s+/).filter(Boolean))].sort();
}

/** robot-code's path for a file, as the history rewrite maps it. */
function newPath(old: string): string {
    if (["pyproject.toml", "uv.lock", "fs-studios.json"].includes(old))
        return old;
    if (
        [
            "featurescripts/",
            "releases/",
            ".claude/skills/",
            ".github/workflows/"
        ].some((prefix) => old.startsWith(prefix))
    )
        return old;
    if (old === "docs" || old.startsWith("docs/"))
        return "docs/featurescripts" + old.slice(4);
    return "fs/" + old;
}

function oldPath(path: string): string {
    if (path.startsWith("docs/featurescripts"))
        return "docs" + path.slice("docs/featurescripts".length);
    if (path.startsWith("fs/")) return path.slice(3);
    return path;
}

function exists(path: string): boolean {
    return fs.existsSync(at(path.split("#")[0].replace(/\/+$/, "")));
}

/** Python's posixpath.normpath. */
function normpath(path: string): string {
    if (!path) return ".";
    const absolute = path.startsWith("/");
    const parts: string[] = [];
    for (const part of path.split("/")) {
        if (part === "" || part === ".") continue;
        if (part === ".." && parts.length && parts[parts.length - 1] !== "..")
            parts.pop();
        else if (part !== ".." || !absolute) parts.push(part);
    }
    return (absolute ? "/" : "") + parts.join("/") || ".";
}

/** Python's posixpath.relpath, for relative paths. */
function relpath(path: string, start: string): string {
    const a = normpath(start)
        .split("/")
        .filter((part) => part && part !== ".");
    const b = normpath(path)
        .split("/")
        .filter((part) => part && part !== ".");
    let common = 0;
    while (common < a.length && common < b.length && a[common] === b[common])
        common++;
    return (
        [...a.slice(common).map(() => ".."), ...b.slice(common)].join("/") ||
        "."
    );
}

const PATH_TOKEN = new RegExp(
    String.raw`(?<![\w./@-])(` +
        OLD_TOP.map(escapeRegExp).join("|") +
        String.raw`)/((?:[\w.-]+/?)*)`,
    "g"
);

/** Root-relative paths robot-code's text names, to where they are now (only if that exists). */
function rewritePaths(text: string, std: boolean): string {
    const sub = (whole: string, top: string, rest: string): string => {
        if (top === "std" && !std) return whole;
        const stripped = rest.replace(/\.+$/, "");
        const tail = rest.slice(stripped.length);
        const candidate = newPath(`${top}/${stripped}`);
        if (exists(candidate) || (stripped === "" && exists(newPath(top))))
            return candidate + tail;
        return whole;
    };
    // A Markdown link's target is relative to its file: rewriteLinks has placed it
    const parts = text.split(/(\]\([^)\s]+\))/);
    return parts
        .map((part, i) => (i % 2 ? part : part.replace(PATH_TOKEN, sub)))
        .join("");
}

const LINK = /(\]\()([^)\s]+)(\))/g;

/** Relative Markdown links, recomputed for the file's new place. */
function rewriteLinks(text: string, newFile: string): string {
    const dirname = (path: string): string =>
        path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    const oldDir = dirname(oldPath(newFile));
    const newDir = dirname(newFile);
    return text.replace(
        LINK,
        (whole, open: string, target: string, close: string) => {
            if (/^[a-z]+:/i.test(target) || target.startsWith("#"))
                return whole;
            const index = target.indexOf("#");
            const path = index < 0 ? target : target.slice(0, index);
            const anchor = index < 0 ? "" : target.slice(index + 1);
            const resolved = normpath(oldDir ? `${oldDir}/${path}` : path);
            if (resolved.startsWith("..")) return whole;
            const moved = newPath(resolved);
            let relative = relpath(moved, newDir || ".");
            if (path.endsWith("/") && !relative.endsWith("/")) relative += "/";
            return open + relative + (anchor ? "#" + anchor : "") + close;
        }
    );
}

const GITHUB =
    /https:\/\/github\.com\/robot-education\/robot-code\/(blob|tree)\/main\/([\w./-]+)/g;

function rewriteGithub(text: string): string {
    return text.replace(
        GITHUB,
        (_, kind: string, path: string) =>
            `https://github.com/frcdesign/FRCDesignApp/${kind}/cert/${newPath(path)}`
    );
}

type Replacement = string | ((match: string, ...groups: string[]) => string);

/** Replaces `old` in a file: exactly `count` times (any number when null), as a regex (multiline) when `regex`. */
function edit(
    path: string,
    old: string,
    replacement: Replacement,
    options: { count?: number | null; regex?: boolean } = {}
): void {
    const { count = 1, regex = false } = options;
    if (!exists(path)) {
        MISSES.push(`${path}: missing file`);
        return;
    }
    const text = read(path);
    let n: number;
    let result: string;
    if (regex) {
        const pattern = new RegExp(old, "gm");
        n = [...text.matchAll(pattern)].length;
        result = text.replace(pattern, replacement as string);
    } else {
        n = text.split(old).length - 1;
        result = text.split(old).join(replacement as string);
    }
    if (n === 0 || (count !== null && n !== count))
        MISSES.push(`${path}: ${n} of ${JSON.stringify(old)}`);
    if (n) write(path, result);
}

function git(...args: string[]): void {
    execFileSync("git", args, { cwd: ROOT, stdio: "pipe" });
}

// Moves and deletions. Root .vscode and .claude/settings.json hold what these had.
if (exists(".github/workflows/checks.yml"))
    git(
        "mv",
        ".github/workflows/checks.yml",
        ".github/workflows/featurescripts.yml"
    );
for (const gone of ["fs/.vscode", "fs/.claude"])
    if (exists(gone)) git("rm", "-rq", gone);

// Paths in text: Markdown everywhere robot-code's; comments and messages in the tooling's code (never .fs files, which
// are synced with Onshape, nor vendored and generated files).
const VENDORED = [
    "fs/std/",
    "fs/onshape_icons/",
    "fs/onshape_api/reference/",
    "fs/vscode-extension/server/fs_lsp/data/"
];
const startsWithAny = (text: string, prefixes: string[]): boolean =>
    prefixes.some((prefix) => text.startsWith(prefix));
const markdown = tracked("*.md").filter(
    (f) =>
        startsWithAny(f, [
            "fs/",
            "docs/featurescripts/",
            "featurescripts/",
            ".claude/skills/feature-",
            ".claude/skills/part-"
        ]) &&
        !startsWithAny(f, VENDORED) &&
        !f.includes("/node_modules/") &&
        !f.startsWith("docs/featurescripts/fsdoc/")
);
const code = tracked(
    "*.py",
    "*.ts",
    "*.js",
    "*.toml",
    "*.yml",
    "*.json"
).filter(
    (f) =>
        (startsWithAny(f, ["fs/", "featurescripts/"]) ||
            [
                "pyproject.toml",
                ".github/workflows/featurescripts.yml",
                ".github/workflows/onshape.yml",
                ".github/workflows/parts.yml"
            ].includes(f)) &&
        !startsWithAny(f, VENDORED) &&
        !f.includes("/node_modules/") &&
        !f.endsWith("package-lock.json") &&
        !f.endsWith("tsconfig.json") &&
        !(f.startsWith("featurescripts/") && f.endsWith(".json"))
);
for (const name of [...markdown, ...code]) {
    const text = read(name);
    let result = text;
    if (name.endsWith(".md")) {
        result = rewriteLinks(result, name);
        result = rewriteGithub(result);
    }
    result = rewritePaths(result, name.endsWith(".md"));
    if (result !== text) write(name, result);
}

// pyproject.toml: fs's root is the git root, its tooling under fs/.
edit("pyproject.toml", 'name = "robot-code"', 'name = "featurescripts"');
edit(
    "pyproject.toml",
    'description = "Source of truth for my Onshape FeatureScripts, plus the tooling to edit, push, and release them."',
    'description = "FRCDesign\'s Onshape FeatureScripts, plus the tooling to edit, push, and release them."'
);
edit("pyproject.toml", 'readme = "README.md"', 'readme = "fs/README.md"');
edit(
    "pyproject.toml",
    String.raw`^(path = "featurescripts"\n)`,
    '$1# The copy of Onshape\'s std library, for checking and evaluating FeatureScript against.\nstd = "fs/std"\n',
    { regex: true }
);
edit(
    "pyproject.toml",
    '# The repo on GitHub: released FeatureScripts link to it.\ngithub = "https://github.com/robot-education/robot-code"',
    '# The repo on GitHub: released FeatureScripts link to it.\ngithub = "https://github.com/frcdesign/FRCDesignApp"'
);
edit("pyproject.toml", 'main_branch = "main"', 'main_branch = "cert"');
edit(
    "pyproject.toml",
    String.raw`^testpaths = \["tests", "(?:fs/)?vscode-extension/server/tests"\]$`,
    'testpaths = ["fs/tests", "fs/vscode-extension/server/tests"]',
    { regex: true }
);
edit(
    "pyproject.toml",
    String.raw`^packages = \[(.*)\]$`,
    (_, packages: string) =>
        "packages = [" +
        packages.replace(/"(?!fs\/)([^"]+)"/g, '"fs/$1"') +
        "]",
    { regex: true }
);
edit(
    "pyproject.toml",
    String.raw`^(packages = \[.*\]\n)`,
    '$1# What an editable install puts on sys.path: the folders holding the packages\ndev-mode-dirs = ["fs", "fs/vscode-extension/server"]\n',
    { regex: true }
);
edit("uv.lock", 'name = "robot-code"', 'name = "featurescripts"', {
    count: null
});

// Code that finds files from the git root, or from its own place.
edit(
    "fs/fs_cli/cli.py",
    'config.root / "docs" / "fsdoc"',
    'config.root / "docs" / "featurescripts" / "fsdoc"'
);
// Tests finding the repo root from their own place: one level deeper now, but for what's under fs/ itself
const ROOT_PARENT =
    /(pathlib\.Path\(__file__\)(?:\.resolve\(\))?\.parents\[)(\d)(\])(\s*\/\s*"(?:std|fs_cli|fs_eval|onshape_api|onshape_icons|tests|vscode-extension)")?/g;
for (const test of tracked(
    "fs/tests/*.py",
    "fs/vscode-extension/server/tests/*.py"
)) {
    const depth = oldPath(test).split("/").length - 1;
    const text = read(test);
    const result = text.replace(
        ROOT_PARENT,
        (whole, open: string, level: string, close: string, under?: string) =>
            Number(level) !== depth || under
                ? whole
                : open + String(depth + 1) + close
    );
    if (result !== text) write(test, result);
}
edit(
    "fs/vscode-extension/server/fs_lsp/tools/update_stdlib.py",
    'REPO_ROOT = pathlib.Path(__file__).resolve().parents[4]\nSTD_DIR = REPO_ROOT / "std"',
    'REPO_ROOT = pathlib.Path(__file__).resolve().parents[5]\nSTD_DIR = REPO_ROOT / "fs" / "std"'
);

// Workflows: FeatureScripts' checks beside the app's, and releases on cert, the branch pull requests merge into.
edit(
    ".github/workflows/featurescripts.yml",
    "name: Checks",
    "name: FeatureScripts"
);
edit(
    ".github/workflows/featurescripts.yml",
    String.raw`^(  push:\n    branches: )\[main\]`,
    "$1[cert]",
    { regex: true }
);
edit(
    ".github/workflows/onshape.yml",
    "# Makes the releases main asks for in releases/: each pushes what it releases over Onshape's, as it is on main, then",
    "# Makes the releases cert asks for in releases/: each pushes what it releases over Onshape's, as it is on cert, then"
);
edit(
    ".github/workflows/onshape.yml",
    "pushes what releasing commits to main",
    "pushes what releasing commits to cert",
    { count: null }
);
edit(
    ".github/workflows/onshape.yml",
    String.raw`^(  push:\n    branches: )\[main\]\n`,
    "$1[cert]\n    # What a release reads; a push of the app alone has nothing to release\n    paths:\n      - releases/**\n      - featurescripts/**\n      - fs/**\n      - pyproject.toml\n      - uv.lock\n      - fs-studios.json\n      - .github/workflows/onshape.yml\n",
    { regex: true }
);
edit(".github/workflows/onshape.yml", "FS_BRANCH: main", "FS_BRANCH: cert");
edit(
    ".github/workflows/onshape.yml",
    "# Pushes with the deploy key in DEPLOY_KEY, which main's ruleset",
    "# Pushes with the deploy key in DEPLOY_KEY, which cert's ruleset"
);
edit(
    ".github/workflows/onshape.yml",
    "git push origin HEAD:main",
    "git push origin HEAD:cert"
);

// Agent instructions, README and docs: where things are, and the release branch.
edit(
    "fs/AGENTS.md",
    "# Agent instructions\n",
    "# FeatureScript instructions\n\nThese cover the FeatureScripts (`featurescripts/`), the tooling (`fs/`), and their docs (`docs/featurescripts/`).\nRun `uv run fs` and `uv run pytest` from the repo root, where `pyproject.toml` configures them.\n"
);
edit("fs/AGENTS.md", "`README.md` is for users", "`fs/README.md` is for users");
edit(
    "fs/AGENTS.md",
    "workflow runs on main once they're merged",
    "workflow runs on cert once they're merged"
);
edit("fs/README.md", "# Robot Code\n", "# FeatureScripts\n");
edit(
    "fs/README.md",
    "The source of truth for my Onshape FeatureScripts.",
    "The source of truth for FRCDesign's Onshape FeatureScripts."
);
edit(
    "fs/README.md",
    "The Robot Manager Onshape app previously lived here; its final state is preserved at the\n[`robot-manager-final`](https://github.com/robot-education/robot-code/tree/robot-manager-final) tag.",
    "They came from [robot-code](https://github.com/robot-education/robot-code), whose history is part of this repo's. The\nRobot Manager Onshape app lived there; its final state is preserved at its\n[`robot-manager-final`](https://github.com/robot-education/robot-code/tree/robot-manager-final) tag."
);
edit(
    "fs/README.md",
    String.raw`^(\s*)cd vscode-extension$`,
    "$1cd fs/vscode-extension",
    { regex: true }
);
edit(
    "docs/featurescripts/fs-cli.md",
    "Releases go there, numbered, from main:",
    "Releases go there, numbered, from the main branch:"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "branch (`main_branch` in `[tool.fs]`, robot-code's `main`).",
    "branch (`main_branch` in `[tool.fs]`, here `cert`, the branch pull requests merge into)."
);
edit(
    "docs/featurescripts/fs-cli.md",
    "refuse unless HEAD is origin's main and",
    "refuse unless HEAD is origin's main branch and"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "the branch is merged into main:",
    "the branch is merged into the main branch:"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "`.github/workflows/checks.yml` runs the tests",
    "`.github/workflows/featurescripts.yml` runs the tests"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "runs on each push to main, one run at a time",
    "runs on each push to cert that changes the FeatureScripts or their tooling, one run at a time"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "and a push of what it committed to main.",
    "and a push of what it committed to cert."
);
edit(
    "docs/featurescripts/fs-cli.md",
    "A run whose commit isn't origin's main\nany more",
    "A run whose commit isn't origin's cert\nany more"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "- Its commits pushed to main past main's ruleset,",
    "- Its commits pushed to cert past cert's ruleset,"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "leaving their files on main;",
    "leaving their files on cert;"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "(robot-code's is `core/robotIcon.svg`, the robot icon)",
    "(here `core/robotIcon.svg`, the robot icon)"
);
edit(
    "docs/featurescripts/fs-cli.md",
    "the file on GitHub's main branch",
    "the file on GitHub's `cert`"
);
edit(
    "docs/featurescripts/parts.md",
    "# a soft release to its frontend document (on main)",
    "# a soft release to its frontend document (on cert)"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "On main: the annotations",
    "On cert: the annotations"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "This is the contract between robot-code's FeatureScripts and FRCDesignApp",
    "This is the contract between the FeatureScripts and the app"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "the manifest robot-code's `fs release` writes",
    "the manifest `fs release` writes"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "**2023's `auto-assembly` branch** of this repo",
    "**2023's `auto-assembly` branch** of robot-code"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "robot-code's release writes, in `featurescripts.json`",
    "`fs release` writes, in `featurescripts.json`"
);
edit(
    "docs/featurescripts/auto-assembly.md",
    "It acts on two things only: robot-code's FeatureScripts,",
    "It acts on two things only: the FeatureScripts,"
);
// Only on branches whose status line names what's on the main branch this way
if (
    exists("docs/featurescripts/auto-assembly.md") &&
    read("docs/featurescripts/auto-assembly.md").includes(
        "Robot motor (on\nmain)"
    )
) {
    edit(
        "docs/featurescripts/auto-assembly.md",
        "Robot motor (on\nmain)",
        "Robot motor (on\ncert)"
    );
}
edit(
    "fs/fs_cli/release_files.py",
    "which run once their branch is merged into main.",
    "which run once their branch is merged into the main branch."
);

// The extension and its server: the repo they need is this one.
edit(
    "fs/vscode-extension/server/fs_lsp/server.py",
    "Open a FeatureScript file in the robot-code repo to audit it.",
    "Open a FeatureScript file in the repo to audit it."
);
edit(
    "fs/vscode-extension/server/fs_lsp/server.py",
    "Open a FeatureScript file in the robot-code repo to preview it.",
    "Open a FeatureScript file in the repo to preview it."
);
edit(
    "fs/vscode-extension/src/extension.ts",
    "defining a feature in the robot-code repo to preview it.",
    "defining a feature in the repo to preview it."
);
edit(
    "fs/vscode-extension/src/extension.ts",
    "Open the robot-code repo (whose ${CONFIG_FILE} has a [tool.fs] table)",
    "Open the repo (whose ${CONFIG_FILE} has a [tool.fs] table)"
);
edit(
    "fs/vscode-extension/README.md",
    "Onshape FeatureScript support for the [robot-code](https://github.com/robot-education/robot-code) repo:",
    "Onshape FeatureScript support for this repo's FeatureScripts:"
);
edit(
    "fs/vscode-extension/package.json",
    '"url": "https://github.com/robot-education/robot-code.git",',
    '"url": "https://github.com/frcdesign/FRCDesignApp.git",\n    "directory": "fs/vscode-extension",'
);

for (const miss of MISSES) console.log("MISS", miss);
