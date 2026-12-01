# Moving a robot-code branch

**Delete this folder** once robot-code's open branches are moved here or
dropped.

robot-code's history came into this repo with its paths rewritten
(`pathmap.ts`) and its `#N` references spelled out (`messages.txt`). Then
`reorg.ts` made its files work here. A branch still in robot-code moves the
same way:

```
pip install git-filter-repo
scripts/robot-code-move/move-branch.sh <branch>
```

It makes `robot-code/<branch>` in four steps:

1. It rewrites the branch as the move rewrote robot-code. Its commits shared
   with robot-code's `main` come out as the ones already here.
2. It merges robot-code's `main` as it was at the move. If that conflicts,
   resolve and commit, then run `move-branch.sh --finish`.
3. It commits the branch's files, run through `reorg.ts`, over the move's. That
   commit differs from the move by the branch's own changes alone.
4. It merges `origin/staging`. Resolve any conflicts with later work and commit.

Then run `uv run pytest` and `uv run fs check`, push the branch, and open its
pull request.
