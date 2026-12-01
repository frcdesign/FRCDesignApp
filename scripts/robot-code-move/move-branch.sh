#!/usr/bin/env bash
# Moves a robot-code branch here as robot-code/<branch>, then merges staging into it. Stops for you to resolve and commit
# a merge that conflicts, then run it again with --finish.
#
#     scripts/robot-code-move/move-branch.sh <branch> [<ref to merge, default origin/staging>]
#     scripts/robot-code-move/move-branch.sh --finish [<ref to merge>]
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(git rev-parse --show-toplevel)
# This repo's tsx, since reorg.ts also runs in a worktree of robot-code, which has no node_modules
TSX="$REPO/node_modules/.bin/tsx"
# robot-code's main as the move merged it, and the move's reorganization of it
ROBOT_MAIN=e7266908e496c32241ca793361cf4c45c6ede781
MOVE=f418ecd055665dfa271e1324092fcffa1f53cdb9
cd "$REPO"

clean() {
    git diff --quiet && git diff --cached --quiet || { echo "Commit or stash your changes first." >&2; exit 1; }
}

start() {
    local branch=$1 work
    clean
    git filter-repo --version >/dev/null 2>&1 || { echo "Needs git filter-repo: pip install git-filter-repo" >&2; exit 1; }
    work=$(mktemp -d)
    # The rewrite is deterministic, so what the branch shares with robot-code's main comes out as the commits here.
    git clone -q --bare https://github.com/robot-education/robot-code.git "$work/robot-code"
    git -C "$work/robot-code" fetch -q origin "+refs/heads/$branch:refs/heads/$branch"
    (cd "$work/robot-code" && git filter-repo --force --quiet --refs "refs/heads/$branch" \
        --filename-callback "$("$TSX" "$HERE/pathmap.ts")" --replace-message "$HERE/messages.txt")
    git fetch -q "$work/robot-code" "+refs/heads/$branch:refs/heads/robot-code/$branch"
    rm -rf "$work"
    git switch -q "robot-code/$branch"
    if ! git merge -q --no-edit -m "Merge robot-code's main as it moved" "$ROBOT_MAIN"; then
        echo "Resolve the conflicts with robot-code's main, commit, then run: $0 --finish" >&2
        exit 1
    fi
}

# The branch's robot-code files, reorganized, over the move's: a commit whose diff from the move is the branch's own.
finish() {
    local target=$1 robot_main_tree branch_tree tree work index
    clean
    git merge-base --is-ancestor "$ROBOT_MAIN" HEAD || { echo "Run it on a branch that merged robot-code's main." >&2; exit 1; }
    work=$(mktemp -d)
    git worktree add -q --detach "$work/main" "$ROBOT_MAIN"
    (cd "$work/main" && "$TSX" "$HERE/reorg.ts" >/dev/null && git add -A)
    robot_main_tree=$(git -C "$work/main" write-tree)
    git worktree remove --force "$work/main"
    "$TSX" "$HERE/reorg.ts"
    git add -A
    branch_tree=$(git write-tree)
    index="$work/index"
    GIT_INDEX_FILE=$index git read-tree "$MOVE"
    git ls-tree -r --name-only "$robot_main_tree" | GIT_INDEX_FILE=$index git update-index --force-remove --stdin
    git ls-tree -r "$branch_tree" | GIT_INDEX_FILE=$index git update-index --index-info
    tree=$(GIT_INDEX_FILE=$index git write-tree)
    rm -rf "$work"
    git reset -q --hard "$(git commit-tree "$tree" -p "$MOVE" -p HEAD -m "Move this branch from robot-code, reorganized as the move was")"
    git fetch -q origin
    if git merge --no-edit "$target"; then
        echo "$(git branch --show-current) is ready: run uv run pytest and uv run fs check, then push it."
    else
        echo "Resolve the conflicts with $target, then commit the merge." >&2
        exit 1
    fi
}

if [ "${1:-}" = --finish ]; then
    finish "${2:-origin/staging}"
else
    start "$1"
    finish "${2:-origin/staging}"
fi
