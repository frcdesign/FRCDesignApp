"""Makes robot-code's files, at the paths pathmap.py gave them, work in FRCDesignApp's layout, as the move did.

Runs on the working tree in cwd and touches only robot-code's paths. Prints each edit whose text it didn't find, which
is expected where a branch predates that text.
"""

import os
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path.cwd()
MISSES: list[str] = []

OLD_TOP = ("docs", "fs_cli", "fs_eval", "onshape_api", "onshape_icons", "std", "tests", "vscode-extension")


def tracked(*patterns: str) -> list[str]:
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "--", *patterns], capture_output=True, text=True, check=True)
    return sorted(set(out.stdout.split()))


def new_path(old: str) -> str:
    """robot-code's path for a file, as the history rewrite maps it."""
    if old in ("pyproject.toml", "uv.lock", "fs-studios.json"):
        return old
    if old.startswith(("featurescripts/", "releases/", ".claude/skills/", ".github/workflows/")):
        return old
    if old == "docs" or old.startswith("docs/"):
        return "docs/featurescripts" + old[4:]
    return "fs/" + old


def old_path(new: str) -> str:
    if new.startswith("docs/featurescripts"):
        return "docs" + new[len("docs/featurescripts"):]
    if new.startswith("fs/"):
        return new[3:]
    return new


def exists(path: str) -> bool:
    return (ROOT / path.split("#")[0].rstrip("/")).exists()


PATH_TOKEN = re.compile(r"(?<![\w./@-])(" + "|".join(re.escape(t) for t in OLD_TOP) + r")/((?:[\w.-]+/?)*)")


def rewrite_paths(text: str, *, std: bool) -> str:
    """Root-relative paths robot-code's text names, to where they are now (only if that exists)."""

    def sub(match: re.Match) -> str:
        top, rest = match.group(1), match.group(2)
        if top == "std" and not std:
            return match.group(0)
        stripped = rest.rstrip(".")
        tail = rest[len(stripped):]
        candidate = new_path(f"{top}/{stripped}")
        if exists(candidate) or (stripped == "" and exists(new_path(top))):
            return candidate + tail
        return match.group(0)

    # A Markdown link's target is relative to its file: rewrite_links has placed it
    parts = re.split(r"(\]\([^)\s]+\))", text)
    return "".join(part if i % 2 else PATH_TOKEN.sub(sub, part) for i, part in enumerate(parts))


LINK = re.compile(r"(\]\()([^)\s]+)(\))")


def rewrite_links(text: str, new_file: str) -> str:
    """Relative Markdown links, recomputed for the file's new place."""
    old_dir = os.path.dirname(old_path(new_file))
    new_dir = os.path.dirname(new_file)

    def sub(match: re.Match) -> str:
        target = match.group(2)
        if re.match(r"^[a-z]+:", target, re.I) or target.startswith("#"):
            return match.group(0)
        path, _, anchor = target.partition("#")
        resolved = os.path.normpath(os.path.join(old_dir, path))
        if resolved.startswith(".."):
            return match.group(0)
        moved = new_path(resolved)
        relative = os.path.relpath(moved, new_dir or ".")
        if path.endswith("/") and not relative.endswith("/"):
            relative += "/"
        return match.group(1) + relative + ("#" + anchor if anchor else "") + match.group(3)

    return LINK.sub(sub, text)


GITHUB = re.compile(r"https://github\.com/robot-education/robot-code/(blob|tree)/main/([\w./-]+)")


def rewrite_github(text: str) -> str:
    return GITHUB.sub(lambda m: f"https://github.com/frcdesign/FRCDesignApp/{m.group(1)}/cert/{new_path(m.group(2))}", text)


def edit(path: str, old: str, new: str, *, count: int | None = 1, regex: bool = False) -> None:
    file = ROOT / path
    if not file.exists():
        MISSES.append(f"{path}: missing file")
        return
    text = file.read_text(encoding="utf-8")
    if regex:
        result, n = re.subn(old, new, text, flags=re.M)
    else:
        n = text.count(old)
        result = text.replace(old, new)
    if n == 0 or (count is not None and n != count):
        MISSES.append(f"{path}: {n} of {old!r}")
    if n:
        file.write_text(result, encoding="utf-8", newline="")


def git(*args: str) -> None:
    subprocess.run(["git", *args], check=True, capture_output=True)


# Moves and deletions. Root .vscode and .claude/settings.json hold what these had.
if (ROOT / ".github/workflows/checks.yml").exists():
    git("mv", ".github/workflows/checks.yml", ".github/workflows/featurescripts.yml")
for gone in ("fs/.vscode", "fs/.claude"):
    if (ROOT / gone).exists():
        git("rm", "-rq", gone)

# Paths in text: Markdown everywhere robot-code's; comments and messages in the tooling's code (never .fs files, which
# are synced with Onshape, nor vendored and generated files).
VENDORED = ("fs/std/", "fs/onshape_icons/", "fs/onshape_api/reference/", "fs/vscode-extension/server/fs_lsp/data/")
markdown = [f for f in tracked("*.md") if f.startswith(("fs/", "docs/featurescripts/", "featurescripts/", ".claude/skills/feature-", ".claude/skills/part-")) and not f.startswith(VENDORED) and "/node_modules/" not in f and not f.startswith("docs/featurescripts/fsdoc/")]
code = [f for f in tracked("*.py", "*.ts", "*.js", "*.toml", "*.yml", "*.json") if (f.startswith(("fs/", "featurescripts/")) or f in ("pyproject.toml", ".github/workflows/featurescripts.yml", ".github/workflows/onshape.yml", ".github/workflows/parts.yml")) and not f.startswith(VENDORED) and "/node_modules/" not in f and not f.endswith(("package-lock.json", "tsconfig.json")) and not (f.startswith("featurescripts/") and f.endswith(".json"))]
for name in markdown + code:
    file = ROOT / name
    text = file.read_text(encoding="utf-8")
    result = text
    if name.endswith(".md"):
        result = rewrite_links(result, name)
        result = rewrite_github(result)
    result = rewrite_paths(result, std=name.endswith(".md"))
    if result != text:
        file.write_text(result, encoding="utf-8", newline="")

# pyproject.toml: fs's root is the git root, its tooling under fs/.
edit("pyproject.toml", 'name = "robot-code"', 'name = "featurescripts"')
edit("pyproject.toml", 'description = "Source of truth for my Onshape FeatureScripts, plus the tooling to edit, push, and release them."',
     'description = "FRCDesign\'s Onshape FeatureScripts, plus the tooling to edit, push, and release them."')
edit("pyproject.toml", 'readme = "README.md"', 'readme = "fs/README.md"')
edit("pyproject.toml", r'^(path = "featurescripts"\n)', '\\1# The copy of Onshape\'s std library, for checking and evaluating FeatureScript against.\nstd = "fs/std"\n', regex=True)
edit("pyproject.toml", '# The repo on GitHub: released FeatureScripts link to it.\ngithub = "https://github.com/robot-education/robot-code"',
     '# The repo on GitHub: released FeatureScripts link to it.\ngithub = "https://github.com/frcdesign/FRCDesignApp"')
edit("pyproject.toml", 'main_branch = "main"', 'main_branch = "cert"')
edit("pyproject.toml", r'^testpaths = \["tests", "(?:fs/)?vscode-extension/server/tests"\]$', 'testpaths = ["fs/tests", "fs/vscode-extension/server/tests"]', regex=True)
edit("pyproject.toml", r'^packages = \[(.*)\]$', lambda m: "packages = [" + re.sub(r'"(?!fs/)([^"]+)"', r'"fs/\1"', m.group(1)) + "]", regex=True)
edit("pyproject.toml", r'^(packages = \[.*\]\n)', '\\1# What an editable install puts on sys.path: the folders holding the packages\ndev-mode-dirs = ["fs", "fs/vscode-extension/server"]\n', regex=True)
edit("uv.lock", 'name = "robot-code"', 'name = "featurescripts"', count=None)

# Code that finds files from the git root, or from its own place.
edit("fs/fs_cli/cli.py", 'config.root / "docs" / "fsdoc"', 'config.root / "docs" / "featurescripts" / "fsdoc"')
# Tests finding the repo root from their own place: one level deeper now, but for what's under fs/ itself
ROOT_PARENT = re.compile(r"(pathlib\.Path\(__file__\)(?:\.resolve\(\))?\.parents\[)(\d)(\])(\s*/\s*\"(?:std|fs_cli|fs_eval|onshape_api|onshape_icons|tests|vscode-extension)\")?")
for test in tracked("fs/tests/*.py", "fs/vscode-extension/server/tests/*.py"):
    depth = old_path(test).count("/")
    text = (ROOT / test).read_text(encoding="utf-8")
    result = ROOT_PARENT.sub(lambda m: m.group(0) if int(m.group(2)) != depth or m.group(4) else m.group(1) + str(depth + 1) + m.group(3), text)
    if result != text:
        (ROOT / test).write_text(result, encoding="utf-8", newline="")
edit("fs/vscode-extension/server/fs_lsp/tools/update_stdlib.py", 'REPO_ROOT = pathlib.Path(__file__).resolve().parents[4]\nSTD_DIR = REPO_ROOT / "std"',
     'REPO_ROOT = pathlib.Path(__file__).resolve().parents[5]\nSTD_DIR = REPO_ROOT / "fs" / "std"')

# Workflows: FeatureScripts' checks beside the app's, and releases on cert, the branch pull requests merge into.
edit(".github/workflows/featurescripts.yml", "name: Checks", "name: FeatureScripts")
edit(".github/workflows/featurescripts.yml", r"^(  push:\n    branches: )\[main\]", r"\1[cert]", regex=True)
edit(".github/workflows/onshape.yml", "# Makes the releases main asks for in releases/: each pushes what it releases over Onshape's, as it is on main, then",
     "# Makes the releases cert asks for in releases/: each pushes what it releases over Onshape's, as it is on cert, then")
edit(".github/workflows/onshape.yml", "pushes what releasing commits to main", "pushes what releasing commits to cert", count=None)
edit(".github/workflows/onshape.yml", r"^(  push:\n    branches: )\[main\]\n",
     r"\1[cert]\n    # What a release reads; a push of the app alone has nothing to release\n    paths:\n      - releases/**\n      - featurescripts/**\n      - fs/**\n      - pyproject.toml\n      - uv.lock\n      - fs-studios.json\n      - .github/workflows/onshape.yml\n", regex=True)
edit(".github/workflows/onshape.yml", "FS_BRANCH: main", "FS_BRANCH: cert")
edit(".github/workflows/onshape.yml", "# Pushes with the deploy key in DEPLOY_KEY, which main's ruleset", "# Pushes with the deploy key in DEPLOY_KEY, which cert's ruleset")
edit(".github/workflows/onshape.yml", "git push origin HEAD:main", "git push origin HEAD:cert")

# Agent instructions, README and docs: where things are, and the release branch.
edit("fs/AGENTS.md", "# Agent instructions\n", "# FeatureScript instructions\n\nThese cover the FeatureScripts (`featurescripts/`), the tooling (`fs/`), and their docs (`docs/featurescripts/`).\nRun `uv run fs` and `uv run pytest` from the repo root, where `pyproject.toml` configures them.\n")
edit("fs/AGENTS.md", "`README.md` is for users", "`fs/README.md` is for users")
edit("fs/AGENTS.md", "workflow runs on main once they're merged", "workflow runs on cert once they're merged")
edit("fs/README.md", "# Robot Code\n", "# FeatureScripts\n")
edit("fs/README.md", "The source of truth for my Onshape FeatureScripts.", "The source of truth for FRCDesign's Onshape FeatureScripts.")
edit("fs/README.md", "The Robot Manager Onshape app previously lived here; its final state is preserved at the\n[`robot-manager-final`](https://github.com/robot-education/robot-code/tree/robot-manager-final) tag.",
     "They came from [robot-code](https://github.com/robot-education/robot-code), whose history is part of this repo's. The\nRobot Manager Onshape app lived there; its final state is preserved at its\n[`robot-manager-final`](https://github.com/robot-education/robot-code/tree/robot-manager-final) tag.")
edit("fs/README.md", r"^(\s*)cd vscode-extension$", r"\1cd fs/vscode-extension", regex=True)
edit("docs/featurescripts/fs-cli.md", "Releases go there, numbered, from main:", "Releases go there, numbered, from the main branch:")
edit("docs/featurescripts/fs-cli.md", "branch (`main_branch` in `[tool.fs]`, robot-code's `main`).", "branch (`main_branch` in `[tool.fs]`, here `cert`, the branch pull requests merge into).")
edit("docs/featurescripts/fs-cli.md", "refuse unless HEAD is origin's main and", "refuse unless HEAD is origin's main branch and")
edit("docs/featurescripts/fs-cli.md", "the branch is merged into main:", "the branch is merged into the main branch:")
edit("docs/featurescripts/fs-cli.md", "`.github/workflows/checks.yml` runs the tests", "`.github/workflows/featurescripts.yml` runs the tests")
edit("docs/featurescripts/fs-cli.md", "runs on each push to main, one run at a time", "runs on each push to cert that changes the FeatureScripts or their tooling, one run at a time")
edit("docs/featurescripts/fs-cli.md", "and a push of what it committed to main.", "and a push of what it committed to cert.")
edit("docs/featurescripts/fs-cli.md", "A run whose commit isn't origin's main\nany more", "A run whose commit isn't origin's cert\nany more")
edit("docs/featurescripts/fs-cli.md", "- Its commits pushed to main past main's ruleset,", "- Its commits pushed to cert past cert's ruleset,")
edit("docs/featurescripts/fs-cli.md", "leaving their files on main;", "leaving their files on cert;")
edit("docs/featurescripts/fs-cli.md", "(robot-code's is `core/robotIcon.svg`, the robot icon)", "(here `core/robotIcon.svg`, the robot icon)")
edit("docs/featurescripts/fs-cli.md", "the file on GitHub's main branch", "the file on GitHub's `cert`")
edit("docs/featurescripts/parts.md", "# a soft release to its frontend document (on main)", "# a soft release to its frontend document (on cert)")
edit("docs/featurescripts/auto-assembly.md", "On main: the annotations", "On cert: the annotations")
edit("docs/featurescripts/auto-assembly.md", "This is the contract between robot-code's FeatureScripts and FRCDesignApp", "This is the contract between the FeatureScripts and the app")
edit("docs/featurescripts/auto-assembly.md", "the manifest robot-code's `fs release` writes", "the manifest `fs release` writes")
edit("docs/featurescripts/auto-assembly.md", "**2023's `auto-assembly` branch** of this repo", "**2023's `auto-assembly` branch** of robot-code")
edit("docs/featurescripts/auto-assembly.md", "robot-code's release writes, in `featurescripts.json`", "`fs release` writes, in `featurescripts.json`")
edit("docs/featurescripts/auto-assembly.md", "It acts on two things only: robot-code's FeatureScripts,", "It acts on two things only: the FeatureScripts,")
# Only on branches whose status line names what's on the main branch this way
if "Robot motor (on\nmain)" in (ROOT / "docs/featurescripts/auto-assembly.md").read_text(encoding="utf-8"):
    edit("docs/featurescripts/auto-assembly.md", "Robot motor (on\nmain)", "Robot motor (on\ncert)")
edit("fs/fs_cli/release_files.py", "which run once their branch is merged into main.", "which run once their branch is merged into the main branch.")

# The extension and its server: the repo they need is this one.
edit("fs/vscode-extension/server/fs_lsp/server.py", "Open a FeatureScript file in the robot-code repo to audit it.", "Open a FeatureScript file in the repo to audit it.")
edit("fs/vscode-extension/server/fs_lsp/server.py", "Open a FeatureScript file in the robot-code repo to preview it.", "Open a FeatureScript file in the repo to preview it.")
edit("fs/vscode-extension/src/extension.ts", "defining a feature in the robot-code repo to preview it.", "defining a feature in the repo to preview it.")
edit("fs/vscode-extension/src/extension.ts", "Open the robot-code repo (whose ${CONFIG_FILE} has a [tool.fs] table)", "Open the repo (whose ${CONFIG_FILE} has a [tool.fs] table)")
edit("fs/vscode-extension/README.md", "Onshape FeatureScript support for the [robot-code](https://github.com/robot-education/robot-code) repo:", "Onshape FeatureScript support for this repo's FeatureScripts:")
edit("fs/vscode-extension/package.json", '"url": "https://github.com/robot-education/robot-code.git",', '"url": "https://github.com/frcdesign/FRCDesignApp.git",\n    "directory": "fs/vscode-extension",')

for miss in MISSES:
    print("MISS", miss)
sys.exit(0)
