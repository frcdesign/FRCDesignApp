# The `fs` command

How `fs` syncs `featurescripts/` with the Onshape documents, checks and navigates FeatureScript, generates files,
and releases features. Every command takes `--help`. For tests and the evaluator, see [testing.md](testing.md).

## Documents

`fs` works with a few Onshape documents, named in `fs.toml`'s `[documents.<name>]` tables. Each has a role:

- **backend**: the source of FeatureScripts and part sets, to try them out in. The backend (`backend` in `fs.toml`) is
  synced with `featurescripts/` (`fs push`, `fs pull`), and holds every release's version. Another, like FRCDesign's
  Enterprise document, holds copies of what's pushed to it (`fs push NAME --to DOC`, see
  [Pushing to another backend](#pushing-to-another-backend)) and part sets built there (`fs build SET --to DOC`).
- **frontend**: user facing. Releases go there, numbered, from the main branch: FeatureScripts' to `frontend` in `fs.toml`, and each
  part set's to its own (`[parts.<set>] frontend`): FRCDesignLib's and ConfigLib's documents, one per group,
  which `fs libraries` lists (see [parts.md](parts.md#choosing-its-group)).

```toml
backend = "backend"     # the backend synced with featurescripts/
frontend = "frontend"   # where FeatureScripts are released

[documents.backend]
role = "backend"
url = "https://cad.onshape.com/documents/<id>/w/<id>"

[documents.enterprise]
role = "backend"
url = "https://frcdesign.onshape.com/documents/<id>/w/<id>"
keys = "FRCDESIGN"      # its own API keys: FRCDESIGN_API_ACCESS_KEY and FRCDESIGN_API_SECRET_KEY

[documents.frcdesignlib-fasteners]
role = "frontend"
url = "https://cad.onshape.com/documents/<id>"

[parts.fasteners]
frontend = "frcdesignlib-fasteners"
```

A document's url says which Onshape it's on: cad.onshape.com, or an Enterprise's own domain. It names a workspace
(`/w/<id>`), or `fs` looks up the document's default workspace (a call) when it needs one; the backend's must name its
workspace. Each is reached:

- With `keys`, with keys of its own, from `<keys>_API_ACCESS_KEY` and `<keys>_API_SECRET_KEY` (in `.env`, like the
  usual keys), on its url's domain: an Enterprise's keys, for its documents. Every request is signed, so it needn't be
  shared, and the calls count against the Enterprise's API limits, not yours.
- Without, with the usual keys (`API_ACCESS_KEY` and `API_SECRET_KEY`). Requests Onshape answers without credentials
  are made anonymously first (see [API usage](#api-usage)).

`fs` writes only to these documents, and each command only to the roles it's for: `--to` names a document of the role
the command takes, and anything else is refused. Two names can't be the same document.

## Pushing and pulling

The backend document's every Feature Studio corresponds to a file in `featurescripts/`. The local folder structure is
yours: once a file is tracked you can move or rename it freely, and the folders in Onshape are ignored. The only time
Onshape's folders matter is when a studio is pulled into the repo for the first time, e.g. a studio named
`robotFrame.fs` in the document's `Robot` folder lands at `featurescripts/Robot/robotFrame.fs`.

The repo is the source of truth, so pushing is the everyday command. It's never implied: `fs` with no command, or a
mistyped one, is an error, so nothing reaches Onshape unless it's asked for by name.

```
npm run fs -- push               # push every local change
npm run fs -- push robotFrame    # push one FeatureScript, by name...
npm run fs -- push featurescripts/Robot   # ...or by file or folder
npm run fs -- push --dry-run     # show what would be pushed
npm run fs -- push --no-commit   # push without committing
npm run fs -- push robotFrame --to enterprise   # push one FeatureScript (and what it imports) to another backend instead
```

### Renaming and moving files

A file stays synced with its Feature Studio through `fs-studios.json`, which maps the studio's element id to the
file. A rename that `fs` doesn't follow looks like a deleted file and a new one, and pushing that would delete the
tab and create another, breaking every document that imports it (Onshape imports by element id). So:

- Renaming or moving files and folders in VS Code updates `fs-studios.json` right away, and updates imports of them
  by path (`import(path : "core/utils.fs", version : "")`), through the language server.
- Elsewhere, use `npm run fs -- mv OLD NEW`, which does the same (and also records a move you've already made).
- Otherwise `fs` follows a missing file to the one new file of the same name, or with the same contents it was last
  synced with, or most like its last committed contents (as git detects renames). If it still can't tell, `fs push`
  says so before asking to delete the tab.

Renaming a file doesn't rename its tab in Onshape; `fs tabs --rename` does (see below).

### Matching tabs with files by hand

When `fs` pairs a tab with the wrong file, or can't pair them at all (e.g. a file renamed and rewritten outside
`fs`), match them up yourself:

```
npm run fs -- tabs               # tabs without files, files without tabs, and tabs named differently from their files
npm run fs -- link featurescripts/core/tube.fs robotTube.fs   # sync a file with a tab (by name or element id)
npm run fs -- unlink featurescripts/old.fs   # stop syncing a file with its tab, leaving the tab alone
npm run fs -- tabs --rename      # rename tabs to match their files' names (asks first)
```

`fs link` doesn't change either side: run `fs status` afterwards to see how they differ. Released tabs (see
[Releasing](#releasing)) are never renamed.

### Imports by path

Git holds imports of other tabs in the document by their path in `featurescripts/`, with no version:

```
import(path : "core/myNewUtils.fs", version : "");
```

Onshape holds them by element id and version. `fs push` resolves each path to its tab's element id and the tab's
current version, only in what it sends; the local file keeps the path. `fs pull` turns the element ids of tabs in
`fs-studios.json` back into paths. Imports from other documents and std's stay as they are.

Whether a studio changed is decided on paths, ignoring import versions. A change to `b.fs` doesn't make `a.fs`, which
imports it, need a push: Onshape updates `a`'s import itself.

`fs-studios.json` maps each file to its tab and lists the released ones. A push writes to it only the element id of a
tab it creates.

`npm run fs -- paths` rewrites imports by element id in `featurescripts/` as imports by path, from
`fs-studios.json` (no API calls). Run it after pasting code copied from Onshape.

### What a push does

A file is pushed after the files it imports that are pushed with it, naming the versions they were just given:
Onshape rewrites the import in a tab pushed before the tab it imports, which would leave the local file behind.

After pushing, `fs push` commits what it pushed (and the tabs it deleted) to git, with `fs-studios.json` and any new
tabs' ids. Nothing else is committed, even what's already staged.

Commands which sync or change `fs-studios.json` hold a lock (`.fs.lock`) while they run, so two at once (from two
terminals, or two agents) don't lose each other's changes, like the element ids of tabs a push creates; the second
waits for the first.

Close a Feature Studio's tab in Onshape before pushing it, or reload the tab after: Onshape merges changes made
through the API into an open editor's text, and can garble it (an element id glued to the front of an import has been
seen), and editing in that tab would save the garbled text.

New files become new Feature Studios at the top level of the document (the API can't create folders); move the
tabs in Onshape if you like, `fs` won't care. The API doesn't report compile errors, so run `fs check` first (see
below) and check new code in Onshape.

A new file is imported by its path like any other (see [Imports by path](#imports-by-path)); `fs push` creates its
tab before resolving the imports of it.

FeatureScripts named `*.local.fs`, like another lighten feature kept for reference, stay in the repo too: they
aren't synced with tabs, and `fs check` and `fs format` skip them unless they're named (`fs check
featurescripts/released/lighten/partLighten.local.fs`).

### Pushing to another backend

`fs push --to DOC` pushes the FeatureScripts named, and every studio and image they import from the repo (directly or
not, by element id or by path), to another backend document than the one synced with the repo: FRCDesign's Enterprise
document (`enterprise`), say. `--to backend` is a plain `fs push`.

```
npm run fs -- push robotFrame --to enterprise                       # robotFrame and what it imports
npm run fs -- push robotFrame robotGear --to enterprise             # several, sharing their imports
npm run fs -- push featurescripts/Robot --to enterprise --dry-run   # a folder's; show what would be pushed
```

This is the way to try out a change in Onshape: push just the FeatureScripts you're testing to another backend,
rather than everything to the backend (with plain `fs push`), unless the test needs every FeatureScript in one document.
It leaves the backend, the local files, `fs-studios.json`, and git as they are (nothing is committed), so it can be
run as often as you like from any branch. `fs build SET --to DOC` builds a part set there the same way (see
[docs/featurescripts/parts.md](parts.md)).

- The target's tabs are matched with files by name (`robotFrame.fs`, or `robotFrame`): a tab of the same name is
  overwritten, without checking whether it changed in Onshape, and a missing one is created at the top level. Nothing
  in the target is deleted, and its other tabs are left alone.
- Imports are pointed at the target's tabs, at the versions just pushed, as each is pushed after what it imports; the
  local files keep their imports by path.
- A document with `keys` is reached with them alone: `fs push --to` doesn't touch the backend. One reached with the
  usual keys must be **public or link-shared** (link sharing is enough): fs lists a document's tabs and their
  microversions with anonymous requests (see [API usage](#api-usage)), which only work for those, so it checks first,
  with an anonymous request (free), and refuses any other document before changing anything. The keys' account must be
  able to edit it.

It costs 1 call per studio and image pushed, and 1 per tab created. Listing the target's tabs (once, then again after
each round of studios pushed, for their new microversions) and downloading its images of the same names (to skip
uploading those already the same) cost 1 call each with keys of its own; with the usual keys they're anonymous, as is
checking the document can be opened by anyone with its link.

### Images

Images (SVGs and PNGs) in `featurescripts/` are synced with image tabs in the backend document the same way, so
icons live in the repo too: `fs push` uploads new and changed ones, and `fs pull` downloads ones changed in Onshape
(placing new ones beside the files which import them). Images named `*.local.png` (or `*.local.svg`), like screenshots
for reference, stay in the repo and aren't synced. Studios import them like other tabs, by path, and use their
`BLOB_DATA`:

```
GridIcon::import(path : "grid/gridIcon.svg", version : "");

annotation { "Feature Type Name" : "Robot grid", "Icon" : GridIcon::BLOB_DATA }
```

`fs push` uploads a new image before resolving the imports of it.

When an image changes, `fs push` also points the imports of it at its new version, and pushes the studios importing
it. `fs-studios.json` maps image tabs to files under `images`; `fs mv` and `fs status` treat images like studios.
`fs tabs`, `fs link`, and `fs unlink` are for studios only.

For the occasional edit made directly in Onshape:

```
npm run fs -- status             # what differs, and what to do about it
npm run fs -- diff               # unified diff of Onshape vs. the repo
npm run fs -- pull               # bring Onshape changes into the repo
npm run fs -- sync               # pull Onshape-only changes and push local-only changes
npm run fs -- update-std --push  # bump `FeatureScript NNNN;` and std imports to the std version in fs/std/
```

Every command takes the same kinds of targets as `fs push`, and `--help` lists each one's options.

### How conflicts are detected

`fs` never silently overwrites work. Every push ends each studio's Onshape copy with one comment line, its
**push record**:

```
// Pushed by fs from my-branch: 3f2a…
```

It names the branch and the content hash of what was pushed, without the line. It's written in the same call as the
code, so it costs nothing and can't race another push. Pull, `fs diff` and every comparison strip it, so it never
reaches git; `fs check` reports one that did, and `fs check --fix` removes it. Push FeatureScripts in a Preview
writes the same line (see [environments.md](../architecture/environments.md)).

A push sends only what its branch changed: files that differ from the merge-base with `main_branch` (B), uncommitted
changes, and new files. On `main_branch` or `publish_branch`, without a `main_branch`, or with no merge-base, it
sends everything. Each studio it would send is decided from Onshape's copy (O) and the local file (L):

- O equals L: skipped.
- O's record matches O and names this branch: overwritten. It's this branch's own last push.
- O equals B: overwritten. Onshape holds what the branch started from.
- Anything else is a conflict, listed with its reason, "edited in Onshape" or "last pushed from branch X". `fs push`
  asks whether to overwrite them (yes by default). Without a terminal it skips them, and `fs push --force`
  overwrites them without asking.

`fs status` and `fs pull` count a studio as changed in Onshape only when L equals B and O differs. A studio both sides
changed is a conflict: `fs diff` shows both, and `fs pull --force` keeps Onshape's.

A studio with no record conflicts until a push writes one. So until staging's next push records every studio, a
branch's second push of a studio Onshape changed is a conflict.

`.fs-cache.json` (gitignored) caches each tab's hash and record by microversion, so a tab is downloaded only when it
changed. It decides nothing: losing it costs only calls, one a studio. The Onshape workflow keeps its own in
`refs/onshape/cache`, a ref outside the branches, as a runner starts without one; to start a clone from it,
`git fetch origin refs/onshape/cache && git show FETCH_HEAD:.fs-cache.json > .fs-cache.json`. Which file each Feature Studio is synced with is kept in
`fs-studios.json`, which is checked in. Commit it when `fs` changes it (when studios are added, deleted, or moved).

Images are decided the same way, without a record: an image can't carry one.

Imports are compared as paths, and their versions are never treated as edits (see
[Imports by path](#imports-by-path)): Onshape manages them itself, and updates them when the imported tab changes.

Files are matched to Feature Studios by element id once synced, so renaming or moving either the file or the tab
doesn't break the link. (On a fresh clone, studios are matched to the local file with the same name.)

Deleting a file and running `fs push` (or `fs sync`) deletes its tab in Onshape, after asking for confirmation
(`--yes` skips it). If the tab is neither this branch's last push nor B, `fs push` asks first, as for conflicts
(`fs push --force` deletes it anyway), or if another file still imports it. `fs pull --force` restores a deleted file instead. Only deletions
`fs` has seen are tracked: on a fresh clone, a tab with no file is just pulled. A tab deleted in Onshape is
recreated by `fs push` unless you delete the file. A recreated tab has a new id, so files importing its old one
must be pushed with it, and the push points them at the new tab; it refuses to make the tab while one isn't. Onshape's list of tabs can lag behind a tab created seconds
before, so a tracked tab missing from it is listed again, then fetched to confirm it's gone (a 404, which doesn't
count against the API limits); if it's still there, `fs` stops rather than recreating it. Released FeatureScripts are the exception: their tabs are never
deleted or recreated (see [Releasing](#releasing)).

### API usage

Onshape limits API calls per year (2,500 per user on Standard/Free plans; see
[API limits](https://onshape-public.github.io/docs/auth/limits/)), so `fs` keeps them to a minimum. Requests
Onshape answers without credentials for documents anyone with the link can open, public or link-shared (listing tabs,
downloading images, and reading a tab's metadata), are made anonymously, so they don't count (for any other document,
they fall back to signed calls, which do). The backend and frontend documents are public; see
[the Onshape API](../../fs/src/onshape-api/README.md#anonymous-requests). The counts below are of the calls which count:

- Listing the backend document's tabs: 1 anonymous call. Every command that talks to Onshape does this first, to
  get each tab's microversion.
- A studio is only downloaded when its microversion changed since it was cached, so on a new machine the first
  run downloads each studio once. A changed microversion doesn't always mean changed code (e.g. it may change
  when a tab it imports changes, which happens to most studios between pushes); then the download just confirms
  nothing needs doing. On a branch, `fs push` doesn't download studios the branch didn't change, since it
  wouldn't push them either way.
- Pushing: 1 call per studio pushed or deleted, plus anonymous ones to list the document's new microversions
  afterwards, until two listings agree. Pushing a studio makes Onshape update the versions of its imports in the studios importing it, changing their
  microversions too; `fs` records those from the same listing rather than downloading them later (assuming nobody
  edited them in Onshape during the push).
- Pulling: 1 call per studio pulled, plus 1 to look up folders when a studio is new to the repo.
- Images: 1 anonymous call to list them (which `fs push` skips when the repo has none), 1 anonymous call per image
  downloaded (only when its microversion changed), and 1 per image uploaded, plus 1 anonymous call to list their
  new microversions afterwards.
- `fs push --to`: as pushing, but without the downloads (see [Pushing to another backend](#pushing-to-another-backend));
  with a document's own keys, its calls count against their account instead.
- `fs tabs` and `fs link`: just the anonymous listing. `fs tabs --rename`: 1 more per tab renamed (plus an anonymous
  one to read its metadata).
- `fs release`: what it pushes, then at most 6 to 8 calls, and up to 4 more for FRCDesignApp's side (the document's
  tabs, an example, and deleting the files the app read before release records); 1 more to look up a document's
  workspace when its url names none. A part set's: 4 to 5 per Part Studio built, in the backend and in the frontend.
  `fs deprecate`: about 12. Each release record: a few anonymous listings, 1 more to list a frontend's versions for
  production's, and for a part set's, 1 per Part Studio to read its configuration. A FeatureScript's: up to 3 more to
  find its example (the frontend's tabs and Part Studios) and 2 for its thumbnails, which `fs publish` spends again for
  staging's; none for one [in code](#examples).
- `fs post`: as a release record, plus 1 or 2 to list versions, 1 or 2 to list tabs (the frontend workspace's, and
  production's version's) and 1 to read a FeatureScript's code. `--all`: that for each release, and 1 to list each frontend's versions for production.

Every command that called Onshape ends by printing what it spent, by kind (`Onshape calls: 3 (...)`), and in a workflow,
adds it to the run's summary. Where `RELEASE_TOKEN_STAGING` is set, as in the Onshape workflow, it tells staging too, whose
[alerts](../architecture/performance.md) watch it.

So `fs status`, and `fs push` or `fs pull` with nothing to do, cost nothing: they only make the anonymous listings.
Failed calls (like a 400) don't count. Commands that only read the repo (`fs check`, `fs gen`, and the others below) make no calls.

## Branches

Only the main and publish branches write the backend's main workspace, as the Onshape workflow's `fs push --force`
does, sending everything. Every other branch writes its contributor's own document ([Your own document](#your-own-document)).
fs tells which branch it's on from git, or from `FS_BRANCH`.

- Releasing to a frontend document (`release`, `deprecate`, and `releases --run`) runs only on the main branch
  (`main_branch` in `fs.toml`, here `staging`, the branch pull requests merge into). `release` and `releases --run` also
  run only once it's what GitHub has: they fetch origin, and refuse unless HEAD is origin's main branch and what's
  released has no changes but what's committed. A branch tries a change in its own document instead
  ([Your own document](#your-own-document)).
- Releases on the main branch are soft, and `fs publish` runs only on the publish branch (`publish_branch`, here
  `main`): a release becomes hard once it reaches `main`. So `--hard` and a release file's `hard` are refused. Without
  a `publish_branch`, `fs publish`, `--hard` and `hard` all run on the main branch.
- Every release pushes what it releases over Onshape's first: the FeatureScript (a part set's), and every studio and
  image it imports, directly or not, in import order (so each import names the version just pushed), overwriting
  changes made in Onshape (as `--force`), and deleting nothing. Studios it doesn't import are left as they are, and are
  in the version as they are. Their import versions are committed, as `fs push` commits them.

A CI checkout may leave no branch checked out; `FS_BRANCH` names it.

### Your own document

On a branch, `fs push` and `fs build` without `--to` write the document `FS_DOCUMENT` names, by url or id. Set it in
the repo's git-ignored `.env`, to the FeatureScript document chosen under **Testing** in the app's settings, on staging
or in a Preview (**Create document** there makes one), so
a Preview's Push FeatureScripts writes the same one. `fs push` sends the FeatureScripts the branch changed since its
merge-base with the main branch, or those named, with what they import, overwriting Onshape's copies as `--to` does.

With `FS_DOCUMENT` unset, a branch's `fs push` and `fs build` refuse, as does `--to` the backend. `--to` another
backend still works. `FS_DOCUMENT` is ignored on the main and publish branches, and where no git branch is checked out.

### Release files

A branch asks for a release by adding a file to `releases/`, reviewed with its code; `fs releases --run` makes it once
the branch is merged into the main branch:

```toml
# releases/frame-hubs.toml
name = "robotFrame"         # a FeatureScript or a part set, as `fs release NAME` takes it
bump = "minor"              # major, minor, or patch
description = "Adds hubs"   # internal, as --description
```

A release from a file is soft (see [Soft and hard releases](#soft-and-hard-releases)): it makes the backend version
and updates the frontend, but doesn't version the frontend. Check it there, and model a new feature's example unless
it's [in code](#examples); then
the push that brings it to `main` publishes it. Without a `publish_branch`, `hard = true` makes it a hard release, but
never a FeatureScript's first, whose examples need making. `fs releases` (a pull request's check) reports a file
asking for what it can't do.

They run in name order. Each runs as `fs release NAME` would, to its frontend document, then its file is deleted and
what the release recorded (`fs-studios.json`, a part set's locations and exports) is committed. Every version a release
makes ends its description with the file's name and the commit that added it (`[releases/frame-hubs.toml 1a2b3c4d5e6f]`),
after the commit it was released at (see [Release records](#release-records)),
so a file whose release Onshape already has, whole or partway, stops `fs releases --run` rather than releasing twice:
check what it made, finish it by hand, and delete the file. A file added again later, under the same name, is a new
release. `fs releases` lists and checks the pending files without calling Onshape.

### The Onshape workflow

`.github/workflows/checks.yml` runs the tests, `fs check`, and `fs releases` on every pull request, with the app's checks.
`.github/workflows/onshape.yml` runs one run at a time, on each push that changes the FeatureScripts or their tooling:

- On `staging`: the same checks, unless these files already passed them, then `fs push --force --yes` to the backend's main workspace, then
  `fs releases --run`, and a push of what they committed to `staging`. It restores `.fs-cache.json` first and keeps it after (see
  [API usage](#api-usage)): without it, every run downloads every studio. The push pairs a tab Push FeatureScripts made in
  a Preview with its file by name, commits its element id to `fs-studios.json`, and deletes the tabs of deleted files
  (see [environments.md](../architecture/environments.md)). A run whose commit isn't origin's `staging` any more (another push came after it) fails its
  releases, and the next run makes them.
- On `main`: once production has deployed the commit, as the app before it would drop what it doesn't know of a record,
  `fs publish --yes`, which makes every soft release hard. A feature whose example is
  still empty is held back and fails the run; model the example, then run the workflow again (Run workflow, on
  `main`).

Its secrets are in the `onshape` environment (Settings, Environments), whose deployment branches are `staging` and `main`
alone, so no other branch's workflow can read them. It needs:

- `ONSHAPE_ACCESS_KEY` and `ONSHAPE_SECRET_KEY`: API keys of an account with edit access to the backend
  and the frontend documents, whose allocation a run spends only on releases (a release's calls, plus one a studio it
  pushes). A frontend document with `keys` needs those too, set in the workflow's environment.
- Its commits pushed to `staging` past `staging`'s ruleset, which requires a pull request: the workflow's own token can't
  bypass a repository ruleset (GitHub Actions isn't offered in its bypass list), so it pushes with a deploy key. Make
  a key pair (`ssh-keygen -t ed25519 -f onshape-deploy -N "" -C "Onshape workflow"`), add `onshape-deploy.pub` under
  the repo's Settings, Deploy keys, with Allow write access, put `onshape-deploy` (the private key) in the environment's secret
  `DEPLOY_KEY`, add Deploy keys to `staging`'s ruleset's bypass list (Always allow), and delete both files. Leave them off
  `main`'s, whose ruleset restricts updates: nothing the workflows run pushes to `main`. Without it, a run's
  releases are made, and only its push fails (GH013), leaving their files on staging; delete them in a pull request, and
  the import versions the releases took are taken from Onshape again at the next push. A deploy key's push starts the
  workflow again, so runs skip commits it made.
- `RELEASE_TOKEN_STAGING` and `RELEASE_TOKEN_PRODUCTION`: each app's `RELEASE_TOKEN`, which the release step and the
  publish step post records with (see [Release records](#release-records)). Only those steps see them, so no test can
  post.

## Checking and navigating

Conventions for writing FeatureScripts (UI state predicates, where horizontal enums go, and so on) are in
[docs/featurescripts/featurescript-style.md](featurescript-style.md).

These read the repo only (no API calls). Imports between studios are resolved through `fs-studios.json`.

```
npm run fs -- check              # syntax errors, undefined names, unused or unknown imports, and more
npm run fs -- check --fix        # ...fixing those with one right answer (misspelled annotation keys, unused imports, ...)
npm run fs -- check featurescripts/released/belt   # ...or just some files or folders
npm run fs -- check --wording    # ...listing the strings whose wording is worth reviewing
npm run fs -- format             # indentation and spacing like std's (--check: list what it would change)
npm run fs -- deps robotShaft    # what a studio imports, and what imports it
npm run fs -- strings robotShaft # strings in it and what it imports, by line (see Strings files)
npm run fs -- refs cleanup       # where a function, constant, enum, etc. is defined and used (std's too)
npm run fs -- rename cleanup tidy  # rename it, and every use (-n to see where first; never a released feature's constant)
npm run fs -- doc opExtrude       # a name's signature and documentation, as the editor's hover shows it (std's too)
npm run fs -- mv featurescripts/a.fs featurescripts/core/b.fs   # rename or move, keeping its studio and imports
npm run fs -- unused             # exports nothing uses (--local: also those only their own file uses)
npm run fs -- ui featurescripts/nutStrip/robotNutStrip.fs --set placement=POINT   # screenshot a feature's dialog
npm run fs -- eval "getSprocketRadius(0.25 * inch, 16) / inch" -m chain/robotChain.fs   # evaluate an expression (see below)
npm run fs -- table featurescripts/released/shaft --name frcShaft   # lookup tables as rows (--md, or --html page.html)
npm run fs -- audit featurescripts/released/lighten/robotLighten.fs   # one page: its working dialog, writeup, and problems (--open: in VS Code)
npm run fs -- cots 'hex shaft' --details   # how often teams use COTS parts, from FRCDesign (see docs/featurescripts/cots-research.md)
npm run fs -- stores search 3/16 rivet   # vendors' products, from their synced stores (see docs/featurescripts/stores.md)
npm run fs -- step REV-21-2162.STEP featurescripts/frame/vendor/REV-21-2162.STEP   # keep only a vendor STEP file's cross section
```

`fs table` shows lookup tables as the evaluator builds them (generated or written by hand): a row per path through the
options, with each level's default marked, the leaf's values in readable units (lengths in inches if they're round in
them, else millimeters), and the parameters which use the table (their `"Lookup Table"` annotations). `--html` writes
one page of every table, with a filter, to audit them in a browser.

`fs audit` writes one page (`.fs-audit/<feature>.html`, or `-o`) to audit a feature by: its dialog, which works, and,
closed until they're wanted, its file's `fs check` problems, the lookup tables its parameters use (every option at
once, without their values), and its writeup. `--set NAME=VALUE` opens the dialog with a parameter set, as `fs ui` takes
it. The page draws the dialog itself (`fs/src/cli/live-dialog.ts`): the precondition is compiled to a
tree of its groups, parameters, and `if`s, whose conditions become JavaScript (what doesn't depend on the definition
is evaluated first, as `fs ui` evaluates it), and each parameter is rendered once for each of its values. The page
walks the tree with the current settings and lays the dialog out as `fs ui` does, so any combination of choices, and
typed values, works (a test checks it draws what `fs ui --set` renders, state by state, for several features). Setting
a parameter back to its default (like unchecking a checkbox) unsets it. Hovering a parameter (or by touch, a long press)
shows its description, default, and UI hints. Arrays start with two items there, to see what's in them, though a new
feature's are empty; items can be added and removed.

VS Code's feature preview is the same page, with the language server drawing the dialog instead (so it follows unsaved
edits, and arrays start empty): it has tabs for the lookup tables, writeup, and problems (`auditSections` in
`fs/src/cli/audit.ts`), and `fs/src/cli/dialog-page.js` makes both dialogs' controls and tooltips work. Run from VS Code (its
terminal, or Claude Code in it), `fs audit --open` shows the feature's preview there: it writes `.fs-audit/open.json`,
which the extension watches for.

A part set's feature (see [docs/featurescripts/parts.md](parts.md)) is used through its Part Studios' configurations, not its own
dialog, so for a Feature Studio in a part set's folder the page and the preview show those in the dialog's place: a
panel for each Part Studio using one of its features, one shown at a time, with Onshape's styles and its inputs as dropdowns (a checkbox's as a checkbox). Choosing options
shows what the configuration shows with them: an option shows while a rule controlling it holds, and an input shows
while its condition holds and it has an option shown; a hidden input keeps its value, which later conditions read.
Where a choice is hidden, the panel shows the first option shown (what Onshape shows there isn't documented).
`fs/src/cli/configurations.ts` reads a configuration from Onshape's JSON (`parseConfiguration`: what
`ConfiguredStudio.configurationBody` writes, or what `fs configuration URL` reads back from Onshape) and works out
what it shows (`Configuration.state`), and the page's script (its `RUNTIME`) does the same; a test checks the two draw
alike, and another that every configuration a part set's manifest lists shows its own choices. The panels are read
from the definitions as they are on disk, as `fs build` would build them.

The page opens on the app instead, though, as that's where people choose a part: **In the app** is FRCDesignApp's own
insert menu, for the studio picked, and **In Onshape** is the panels. The menu is the app's code from the same checkout
(`src/frontend/part-preview`), given the studios as a release would record them, so its groups, list, options, preview
and errors are what the app will show. It builds whatever is chosen in it, in the page, with the renderer the app uses;
beside it is what the part is. Nothing is inserted or saved: Insert says so, and the menu reopens. `fs audit` builds it
with Vite and packs it, brepkit and the FeatureScript it renders from into the page, which makes the page about 10 MB
(`fs/src/cli/app-preview.ts`). VS Code's preview shows the panels alone.

Beside each panel, the page has pictures of its part from several sides, and what the part is (`featureParts` in
`fs/src/cli/render.ts`, built offline; see [rendering.md](rendering.md)). It has each studio's default configuration,
and with `--set INPUT=OPTION`, the one chosen, which its panel then opens at. Choosing one the page doesn't have dims
the picture and says it isn't built.

`fs audit --artifact` writes the page as a claude.ai Artifact's, to publish (Claude Code's Artifact tool) so people can
comment on it: without the document around it (publishing adds one), its colors following the viewer's theme (`--theme`
then sets only the dialog's), and its side gutter clearing a phone's system bars. An Artifact which declares the `db`
capability saves what's set in each dialog and in the app's menu, to run `fs audit --set` with: `choices/<target>` (the studio's target, or the
Feature Studio's path, with `-` for `/`) holds `{file, target, values, at}`. Without it, an unbuilt part's **Copy for
Claude** button copies the choice.

`fs ui` renders a feature's dialog as Onshape shows it, from its precondition: parameters take their defaults (or the
values given with `--set`), predicates are inlined, and `if`s are decided the way Onshape decides them. Editing logic
doesn't run, so values it would set (like Robot nut strip's end offsets) show their defaults, except hidden parameters
whose annotations name the function editing logic sets them from (`"Set By"`, see the style guide's "Hidden parameters
set by editing logic"): `fs ui` runs it with the evaluator, for the values chosen. The dialog is written with
Onshape's own markup and styled with Onshape's own styles and icons (in its dark theme, or `--theme light`), so it looks
the same, down to the layout of rows. It needs Chromium, which it finds in Playwright's browsers folder, on the path,
or through `CHROMIUM`.

The styles and icons are in `fs/src/cli/onshape-ui/`, extracted from a capture of Onshape with UI test bench's dialog open
(`featurescripts/uiTestBench/uiTestBench.html`): the rules which apply to the dialog's elements, and the theme variables
they use. `fs/src/cli/assets.ts` embeds them, so the renderer reads no files and runs in Node, a Worker, or a browser.
To update them, capture the dialog again (below), save it over that file, and run
`npx tsx fs/src/cli/onshape-ui/extract.ts featurescripts/uiTestBench/uiTestBench.html`, then
`npx tsx fs/src/cli/gen-assets.ts`. Run that too after changing `dialog-page.js` or another script `assets.ts` embeds.

Arrays start empty, as in a new feature; `--set holes=2` shows two items, and `--set holes.1.depth=2in` sets the second
item's depth. `featurescripts/uiTestBench/uiTestBench.local.fs` has one
of every kind of parameter and UI hint (and groups nested in groups), for comparing `fs ui` with Onshape (`npm run fs -- ui
featurescripts/uiTestBench/uiTestBench.local.fs --set items=2`). To capture how Onshape draws a dialog, open it in Onshape and
paste `fs/src/cli/ui-capture.js` into DevTools' console: it downloads the dialog as a self-contained HTML file, with what's
typed and checked in it, the CSS rules which apply to it, and the icons it uses. It only reads the page.

`fs run` runs a feature offline and draws what it makes: see [rendering.md](rendering.md#running-a-feature).

`fs format` formats like the std library (see `fs/src/lsp/formatter.ts`): it keeps line breaks,
indents blocks (Allman style, 4 spaces), keeps continuation lines where they are relative to their statement's first
line (std indents those several ways), and fixes spacing (`f(a, b)`, `if (x)`, `a == b`, `{ "key" : value }`). Only
whitespace changes; generated `.gen.fs` files are left to `fs gen`. Formatting std's own files changes about 2% of
their lines, mostly where std's indentation is inconsistent. `--check` exits with 1 if anything would change.

`fs check` also refuses two FeatureScripts with the same file name, in any folders: a new tab is paired with its
file by name.

### Strings files

`fs gen` writes each feature's strings file beside it (`robotShaft.strings.txt`): its labels, options, descriptions and
messages, to review wording as a diff. It lists only what the feature shows: the parameters its precondition declares,
and the messages in the code it reaches, under the file they're in. A message shows its values by name (`The <name> has
no length.`), a choice as `<long|short>`, and text only there sometimes in brackets. `message:` is one whose kind isn't
plain from the code. `fs check` reports a strings file which is out of date.

A part set's messages are left out, of its strings file, the wording notes, and the check of its writeup: its
configuration is meant to offer only what builds, so that nobody sees one. Everything else is checked as usual.

Some wording is worth a second look: `wording-...` notes, whose rules are in the style guide's "What `fs check`
enforces". They're for the user to review, and never fail `fs check`, which only counts them. `fs check --wording` lists
them, each saying whether its string is an error, warning, info message, label or description, and `fs audit` lists a file's under **Wording to review**. Many are fine as they are:

- For a string you add or change, reword it if the note's right, or leave it and show the user the note.
- Don't reword other strings unasked.
- `// fs check: ignore wording (why)` stops flagging a string the user has said is fine. It's optional.

### Ignoring a problem

`fs check` exits with 1 if it finds anything but notes on wording. A comment on a problem's line, or alone on the line before it, ignores it:
`// fs check: ignore keyword-key (std's hole attributes name it "type")`, with the problem's code (in brackets after
its message) and why. Undefined names are checked against the file, everything it imports
(following `export import`), and the std library. Imports of other documents' Part Studios or Feature Studios (by
`document id/version id/element id`, like Robot motor's of FRCDesign's Block Motor) aren't checked: nothing here can
read them, and `fs push` leaves them as they are. It also reports enums used as a feature's parameter types (directly or through predicates)
which the feature's file doesn't export, as Onshape requires (std enums too: `export import` the std module declaring
one, not `common.fs`, which it reports exporting), top-level constants, enums, and types whose names the file or its
imports already declare, functions and predicates declared with the same name and parameter types as another in the file
or its imports (overloads Onshape can't choose between), keys a feature's editing logic or manipulator change function sets on the definition it returns which its precondition doesn't declare (Onshape rejects the whole result; followed through the project functions the definition is passed to and taken back from, a key set to `undefined` along the way counting as removed), groups in array parameters' items, parameters a feature's precondition declares more than once
(directly or through predicates, even in different branches of an if), and predicates in a precondition's `if`
conditions which call other predicates (Onshape doesn't inline those). It warns about parameters which can be toleranced (`CAN_BE_TOLERANT`, ours never are; directly or through std's predicates), comparisons with `true` or `false`, reads of a feature's definition (`definition.x`, where it reaches: its body, editing logic, manipulator change function, and the functions and predicates they pass it to) of keys which aren't parameters or set on it anywhere it reaches (usually misspelled or renamed parameters; in code several features reach, only keys none of them has), local variables which are set but never used (name one you don't need `_`), map keys which are keywords (like `"type"`, which can't be read as `.type`; reading one that way is an error),
precondition conditions Onshape can't evaluate (only parameters, enum values, literals, and predicates work), top-level
declarations which aren't exported or used anywhere, clicks editing logic checks for (`clickedButton == "x"`) which aren't
buttons, buttons it never checks for, and buttons read or set on the definition (they have no value), `"Set By"`
parameters whose functions, or editing logic, don't fit them (see the style guide's "Hidden parameters set by editing logic"; `--fix` adds the statement setting one), and
map keys written as bare names which are also constants or variables (`{ KEY : 1 }` is the string "KEY"; `{ (KEY) : 1 }` uses KEY's value). The work in
progress in `featurescripts/frame/` doesn't pass yet.

### Scripts Onshape evaluates

The app sends some FeatureScript to Onshape's evaluate FeatureScript endpoint
(`POST /partstudios/.../featurescript`), like Auto Assembly's scans in `src/backend/features/auto-assembly/`. The
endpoint takes one lambda, so each of these files is that lambda, exactly as it's sent:

```
/** Counts the bodies. */
function(context is Context, queries is map)
{
    return size(evaluateQuery(context, qEverything(EntityType.BODY)));
}
```

`scripts` in `fs.toml` lists the folders holding them. Every `.fs` file in them is a script: it has no header or
imports, and sees std's common.fs. `fs check`, `fs format` and the language server cover scripts as they do Feature
Studios. `fs check` also reports a script which isn't one lambda taking a context and queries, with nothing after it
(`script`). Nothing imports a script, and no other command takes one: they're never pushed.

## Generated files

Lookup tables and sketch profiles (the `*.gen.fs` files) are generated from TypeScript definitions beside them, e.g.
`featurescripts/released/belt/robotBeltTables.ts` generates `featurescripts/released/belt/robotBeltTables.gen.fs`. Each definition
exports `CONTENTS`, a list of items:

- `Enum`s and `Table`s (lookup tables) from [`fs/src/cli/tables.ts`](../../fs/src/cli/tables.ts), with each level's
  default written out, and for each flag options show (`new Value("Custom", {}, null, "customBelt")`), a function of a
  path, `showsCustomBelt(path)`, for a hidden parameter's "Set By" function (see
  [featurescript-style.md](featurescript-style.md))
- `Sketch`es and `SketchMap`s of profiles (`SketchDataArray`s, see `core/sketchData.fs`) built from lines, arcs,
  and fit splines with [`fs/src/cli/sketches.ts`](../../fs/src/cli/sketches.ts), e.g. `released/splineProfile/splineProfiles.ts`. A
  profile can also be read from a vendor's STEP model with [`fs/src/cli/step.ts`](../../fs/src/cli/step.ts), which turns the
  outer loop of a planar face into lines, arcs, and fit splines (through enough points to stay within 0.0002" of
  B-spline edges); see `released/printAdapter/printAdapterProfiles.ts`, which keeps vendor models and drawings in
  `printAdapter/vendor/`.
- `Constant`s and `Code`, e.g. predicates generated from a definition's data so preconditions can show
  parameters based on it (see `released/printAdapter/printAdapterProfiles.ts`)
- `Import`s of the studios the generated code uses, by path, e.g. `new Import("core/sketchData.fs")`

A definition can also export `EXPORTS`, a map of file names to their text, for what reads its data outside Onshape;
`fs gen` writes each beside it (`fasteners/fastenerTables.ts` writes `fasteners.gen.json`, the catalog
FRCDesignApp reads for its library fasteners). A PNG's bytes can be exported too: a decal's image, which `decal-art.ts`
draws from outlines (`motors/libraryMotorTables.ts`), and `fs push` puts in an image tab.

### Configured Part Studios

A Part Studio can expose a feature through its configuration: an input per parameter, each configuring that
parameter. An input is one of:

- a List, of enum values or lengths, its options shown only for some combinations of the inputs before it (a lookup
  table, laid out as a configuration);
- for a boolean, a checkbox, or a `switch`: a List of `false` and `true`;
- a variable, typed in: an integer from `min` to `max` (`kind: "variable"`), a length or angle from `min` to `max` in
  its `unit` (`kind: "quantity"`), or text (`kind: "text"`). Onshape names it a configuration variable. The feature's
  parameter reads it by expression (`#teeth`), an `isAnything` parameter for text.

A whole input can be shown only for some combinations too; hidden, it's left out of `combinations()`, and keeps
whatever value it was last set to. A variable is left out of `combinations()` too, as it has no options: what reads
the studio outside Onshape lists records that hold any value of it. A List of one option is fixed: it's left out of
the configuration, and its parameter set to that option when the feature's inserted.

A studio with many inputs puts them in `groups`, each a heading and the inputs under it, which FRCDesignApp shows as an
Onshape dialog's groups; Onshape's own configuration panel has none. A group's `driver`, a checkbox first in it, becomes
the heading's checkbox, and the rest show only with it checked. Inputs in no group come before every group. The custom
pulleys have groups; a studio with half a dozen inputs doesn't need them.

A `LookupTable` lays a table out by these rules, from what's made, each thing a combination of its inputs' options
(the fasteners' `SCREW_TABLE`, say, of vendor, size, head, finish, and length):

- An input shows where more than one of its options is made with the choices shown before it, offering those, and is
  hidden where only one is. An input never shown is fixed, as the FTC retainers' Type is (all are e-clips). One whose
  other options were `dropped` still shows, with one.
- A condition names an input only where it shows: where it's hidden, Onshape and FRCDesign read its value
  differently, so the options after it show by the choices before it alone. The studio checks this.
- The feature resolves a hidden input to the one option made there, whatever value its parameter holds, and builds
  from what it resolved to (the fasteners' `resolveChoices`).
- A configuration is the choices it shows (`LookupTable.shown`), and what reads the studio outside Onshape lists one
  record per configuration, holding those choices alone.
- Its default is shown wherever its input shows at the other inputs' defaults, and every option is controlled by a
  rule (below).

A Generic vendor offers everything any other vendor makes, so a part can be chosen before who it's bought from. A studio
with one is given everything it makes (`made`, usually its `LookupTable`), and `fs gen` fails, naming the vendor and the
part, when Generic lacks any (`genericProblems`). It reads that table, not the configuration, which leaves out an input
with one choice. An input whose options are ranges (`range`: the rivets' Grip) needs only Generic's ranges to cover each
vendor's.

`ConfiguredStudio.problems()` checks the configuration as it's written against these rules and the shape Onshape takes
conditions in (below); `fs build` and `fs release` refuse a set with any before they send Onshape anything, and
`fs/tests/featurescript/fasteners-manifest.test.ts` checks the fasteners' studios as generated. When Onshape refuses a
configuration these allow, `fs build SET --diagnose` finds which input's rules, and what it refused becomes a rule here.
A definition describes one as a `ConfiguredStudio` (see [`fs/src/cli/configured-studios.ts`](../../fs/src/cli/configured-studios.ts))
in its `STUDIOS`, and the feature's enums come from the same definition, so the two can't drift apart. The Part
Studios are built, not made by hand: a build finds each one's tab by name (`tab`, the studio's name capitalized by
default), creating it if it's missing, and deletes the feature a build inserted before: its configured parameters name
the configuration's inputs and options, and Onshape refuses a configuration that leaves them naming ones it no longer
has ("The change would result in the feature list becoming invalid"). It then replaces the configuration with the
definition's, which must keep the inputs' ids, inserts the feature from the Feature Studio in the same document as it
is now, with each input's default, and configures it, by the id the insert answered: a feature list read just after
the insert has been seen to fail as though it named the feature deleted before it, so the build reads it again, a second
apart, until it lists the new one, and stops after five reads. It does the same when Onshape answers that the feature
to delete isn't there. The configured feature keeps the namespaces
Onshape stored on insert, for it and each of its enums: a feature from a Feature Studio re-exporting another
document's (as a release's is) is stored under another namespace than it's inserted with, and Onshape refuses an
update naming any other, "Feature does not match". A refusal names the
step Onshape refused, and a feature that fails to regenerate in its default configuration stops the build. `fs build` and
`fs release` build them, for part sets (see [docs/featurescripts/parts.md](parts.md)).
Onshape takes a visibility condition only as its UI makes one, an AND of inputs each one of some values, and refuses
any other with a 409 ("The change would result in the feature list becoming invalid"). So the combinations which show
an option are factored by input, earliest first (or by `factorFirst`), into such conditions, each a rule controlling
the options it shows: an option shows while a rule controlling it holds. As Onshape's UI does, a last rule shows the
rest always, since Onshape hides an option no rule controls. Onshape also refuses a List whose default is hidden while
the inputs before it are at theirs, as the studio checks. A List with none of its options shown is
hidden, so a List's own visibility is folded into its options'. A checkbox or a variable has no options, and shows by a
single condition, which the studio checks; a checkbox needing more is a `switch`. A condition can name a checkbox too,
by the one state it shows for. `fs build SET --diagnose` finds a part of a
configuration Onshape refuses (see [docs/featurescripts/parts.md](parts.md)). `ConfiguredStudio.manifest()` gives what FRCDesign reads of
a studio outside Onshape: its feature, the id the feature gives its mate connector, and its groups. FRCDesign reads the configuration
from the tab.

Feature icons are generated the same way: a definition which exports `ICON` (an `Icon` from `fs/src/cli/icons.ts`, drawn
from GEOS shapes) is written to the `.svg` of the same name, e.g. `released/lighten/robotLightenIcon.ts` to `released/lighten/robotLightenIcon.svg`;
`fs icons` saves a picture of icons side by side to compare them. See [docs/featurescripts/icons.md](icons.md).

After editing one:

```
npm run fs -- gen                # rewrite every .gen.fs file whose definition changed (no API calls)
npm run fs -- push               # push them
```

Every `.ts` file in `featurescripts/` is a definition, except tests (`*.test.ts`). `fs gen` loads each with `import()`. One
configuring Part Studios from another definition's tables exports `STUDIOS` (and `EXPORTS`) without `CONTENTS`, and writes no `.gen.fs` file (`fasteners/ftcFastenerTables.ts`). Generated files keep their `FeatureScript` version
(`fs update-std` changes it); new ones use the std version in `fs/std/`. Tests fail if a checked-in `.gen.fs` file is
out of date, or a profile isn't a closed loop.

Sketch entities are named by their position in a profile, and those names end up in the ids of the faces they
create, so reordering a released profile would break references to its faces in documents using it. `Profile`
takes an `order` to keep the order a profile was released with.

## Releasing

`fs release NAME` releases a FeatureScript, or a part set with its Part Studios (see [docs/featurescripts/parts.md](parts.md)), to its
frontend document, as a soft release (see [Soft and hard releases](#soft-and-hard-releases)). NAME is a part set's name in `[parts]`, or
else a FeatureScript, by name or file (a part set's own FeatureScript is released with its part set, so naming it is
refused).

```
npm run fs -- release robotFrame --minor -d "Added a thing"   # 1.2.3 -> 1.3.0
npm run fs -- release robotFrame --minor --dry-run            # show the plan without changing anything
npm run fs -- release fasteners --minor                       # a part set, to its own frontend document
```

The frontend document is what users import. It isn't mirrored into the repo: each of its Feature Studios is a
small generated file re-exporting a version of the backend studio, and `fs release` keeps it up to date.

A release pushes what it releases over Onshape's (see [Branches](#branches)), so the version holds it as it is in the
repo, then creates a version named e.g. `Robot frame - v1.3.0` in the backend document, and points the frontend studio
of the same name at it (creating the studio if needed). It asks for confirmation since versions can't be deleted (`-y`
skips the prompt).

### Soft and hard releases

A release to a frontend is soft or hard, the same for FeatureScripts and part sets:

- A **soft release**, every release on `staging`, stops short of versioning the frontend: it updates the frontend's
  workspace (its studio, a part set's Part Studios, a new feature's example), but people's documents update
  only to the frontend's versions, so they don't get it yet. Check it in the frontend (and model a new feature's
  example).
- A **hard release** also creates the version in the frontend document (named as the backend's, `Robot frame -
  v1.3.0`), which is what people's documents update to. `fs publish` makes soft releases hard, on `main`, when the
  workflow runs there. Without a `publish_branch`, `--hard` makes one hard at once, but never a FeatureScript's first
  release, nor one whose feature has no example.

Releases aren't tagged in git: every release on `main` is hard, so `main` is what people's documents have.
`git diff origin/main -- featurescripts/Robot/` shows what's changed since, and `fs changes robotFrame` does the same for
a FeatureScript and every studio it imports, following files moved since through `fs-studios.json` on `main`, without
API calls. Without a `publish_branch`, it diffs against the backend version of the last release instead.

`fs publish` creates the release versions the backend has that their frontends don't: each FeatureScript's and part
set's newest (a version made now holds the frontend as it is, so older ones are left out), and a FeatureScript's
deprecation (see [Deprecating](#deprecating)). It holds back a FeatureScript whose example in the frontend has no
features (one anonymous call each) and that has none in code, publishes the rest, and fails, so an empty example is never in a frontend version.

```
npm run fs -- publish                # on main: version the frontends for every soft release
npm run fs -- publish robotFrame     # just one feature's (or a part set's: fs publish fasteners)
npm run fs -- changes robotFrame     # what's changed since main
```

### Holding a release

`[held]` in `fs.toml` holds a FeatureScript or part set back from its frontend, while changes to it
that aren't ready ride along on staging and main. Each key is the name `fs release` takes (a FeatureScript's file name,
without `.fs`, or a part set's), and its value says why:

```toml
[held]
robotBearingRetention = "Robot bearing hat's rework hasn't been tried in Onshape."
```

`fs release` refuses it, and a release file naming it fails `fs releases`, the pull request check. `fs publish` leaves
out a soft release of it, made before it was held, so main doesn't make it hard. Delete its line to release it.

The frontend studio's header links its source: the backend document, and with `github` set in `fs.toml`, the
repo on GitHub (the repo, not the file, so the link doesn't break when files move). It's written when the studio's
released, so each FeatureScript gets the GitHub link at its next release.

### FRCDesignApp

FRCDesignApp's FeatureScripts tab lists each feature from its [release record](#release-records), example included,
and reads nothing from Onshape. Its categories and their order are in the app's source,
`src/backend/features/featurescripts/categories.ts`: add a new feature there. A release keeps the frontend document's
side (`fs/src/cli/frontend.ts`):

- **The example**, unless it's [in code](#examples): a Part Studio named for the feature, its Feature Type Name in any case (`Multi extrude`), preferring
  one after its studio in the same folder; otherwise the first Part Studio after its studio in its folder, so features
  sharing an example sit before it in one folder. Deprecated tabs and folders are skipped. A feature with none gets an
  empty one, named for it, at the top level, and `fs publish` holds it back until the example has features, so an empty
  example is never in a frontend version. Its record names the example, with both its thumbnails unless the release just made it.
- **The icon**, which its record holds: the `.svg` its `"Icon"` imports, itself or through a studio it imports (as
  `core/robotFeature.fs` exports `RobotIcon`, the robot icon of features without their own). A feature with none
  gets `default_icon` in `fs.toml` (here `core/robotIcon.svg`, the robot icon); only with neither has it none,
  which the app shows as a generic icon.
- **What the app shows of it**, which its record holds too: the exported constant, the name, the description (the
  `"Feature Type Description"` literal, so `~ CREDIT` is cut, with each `<br>` a line break), the version, whether it
  declares parts for Auto Assembly and allows simplification (`autoAssembly` and `simplification`, from its
  `"Auto Assembly"` and `"Simplification"` annotation keys; see [auto-assembly.md](auto-assembly.md)), and with
  `github` set, the file on GitHub's `main` (the latest code people have). A studio exporting no `defineFeature` gets
  no record.
- **No file tab.** A release deletes `featurescripts.json` and the feature's `<Feature Type Name> icon.svg` where
  the document has them: the app reads neither.

The API can't make or move folders, so a first release's studio and example land at the top level until they're filed
by hand. The folders are for people browsing the document; the app doesn't read them. `fs deprecate` renames its example `DEPRECATED ...` (unless another feature's example is it too), and deletes
its icon tab and `featurescripts.json` where they're left.

### Examples

A feature's example is best in code: a scene (see [rendering.md](rendering.md#running-a-feature)) in
`<feature>.example.local.fs` beside its `.fs`. `fs release`, `fs publish` and `fs post` run the feature on it offline,
draw its two thumbnails from the isometric view, and send them in the release record. No Part Studio is made for it or
read, `fs publish` doesn't wait for one, and the app has none to open. Return any parameter the example sets from the
scene, not only selections. Being `.local`, it's never pushed. Show one use of the feature, big enough to read at 70 by
40 pixels. What the feature draws while its dialog is open is drawn too, so set `showPreview` in one that declares parts for
Auto Assembly. To see one:

```
npm run fs -- run featurescripts/released/bearing/robotBearing.fs --scene featurescripts/released/bearing/robotBearing.example.local.fs
```

`run-features.test.ts` draws every one, so a change that breaks one fails its tests. A feature using what the evaluator
doesn't model (see [rendering.md](rendering.md#how-it-works)) needs a Part Studio, made by hand in the frontend.

### Release records

A release also makes the **release record** the app is to be sent of it, which is all the app reads of a release
(see [releases.md](../architecture/releases.md)). `fs/src/cli/release-record.ts` defines it, and the app checks
one with its `parseReleaseRecord`. Each is written to a git-ignored file,
`.fs-releases/<app>/<kind>/<name>.json` (`parts/fasteners.json`, `featurescripts/robotFrame.json`), replacing the last.
Then it's posted to the app's `POST /api/releases`. `[apps]` in `fs.toml` names each app's origin, and
`RELEASE_TOKEN_STAGING` or `RELEASE_TOKEN_PRODUCTION` (in `.env`, or the workflow's secrets) its token. A project
with no `[apps]` only writes the file. Each app's records point at a different version:

- **staging**'s at the backend's version. `fs release` and `fs deprecate` write them.
- **production**'s at the frontend's. `fs publish` writes them, and a hard release writes both.

Every record has a `schemaVersion`, bumped when a field's meaning changes, and the app refuses one it doesn't know. It
names the git `commit` the release was made at. A release writes that into its backend version's description too
(`Adds hubs [commit 3f2a…]`), and `fs publish` copies it to the frontend's. So a record made later, by publishing or
posting, names the release's commit, not HEAD. A version whose description names none gets HEAD, with a warning.

Its `releasedAt` is when Onshape made the version it points at, from the response that version came in: creating
it, or listing the document's versions. So posting a release again gives the same date.

A part set's record holds, for each studio:

- its tab in the frontend, and in the version it points at;
- its configuration as Onshape stores it, read back from that version;
- the id of its feature there, which a fasten mate names its mate connector by;
- its name, feature, mate connectors and records, from the manifest.

It also holds the manifest's catalog and the render source. For staging to insert from the backend's version, a release
first builds the set's Part Studios in the backend's main workspace (see [parts.md](parts.md#releasing)).

A FeatureScript's record holds what the app shows of it (above), its Feature Studio in the frontend and in the
version, its icon's SVG, and its example: the thumbnails of one [in code](#examples), or the Part Studio's tab and microversion, and its small and large thumbnails as
Onshape renders them. Staging's example is the frontend workspace's, and production's the frontend version's, falling
back to the workspace's thumbnail where the version's fails. The empty example a first
release makes goes without thumbnails, taken from Onshape's answer to making it, as the list of tabs can lag behind.
One Onshape has no thumbnail of goes without too, and `fs` says so. `fs publish` posts each feature's record to staging again
too, so staging shows the example as modeled since its soft release. A deprecation's says `deprecated: true`, with no
example.

The release is done in Onshape before its record is made, so a record that fails to be made or posted is reported,
with the command that sends it again, and the release still succeeds. That command, `fs post`, makes the record again
from NAME's latest release (production's: the latest its frontend has), writes it, and posts it. `--all` does that for
every FeatureScript and part set the app has a release of, deprecated ones too, going on past one that fails; it's
how the apps were given the releases made before posting. It skips a FeatureScript whose Feature Studio the frontend's
workspace no longer has, under that release's name: one renamed or taken out since, even if the version it was released
at holds it. The app can't list it.

```
npm run fs -- post fasteners --to staging
npm run fs -- post robotFrame --to production
npm run fs -- post --all --to production
```

It reads from Onshape, and writes only the file and the app. Without the app's token, or when the app refuses the
record, it fails, having written the file. The app refuses a record older than the one it holds of the same feature or
set. A FeatureScript's code is read from its version. A part set's catalog,
records and render source come from the checkout, so `fs post` refuses a part set unless HEAD is the commit its version
names, and says which to check out. `--all` posts none of those, and ends by listing each one's `git checkout` and
`fs post`, by commit. A version naming no commit, from before records, is built from HEAD. `fs publish` builds a part set's record from the checkout too, without checking.

### Released FeatureScripts

A released FeatureScript's backend tab has to keep its element id and name: Part Studios using its feature only
update to newer versions of it from the same tab, and `fs release` finds its frontend studio by its name. So
`fs-studios.json` lists the released tabs, and `fs` never deletes, recreates, or renames them: `fs push` skips
deleting the tab of a released file you deleted, and won't recreate a released tab deleted in Onshape (restore it
from the document's history). Other tabs can be deleted and recreated freely.

`fs release` marks what it releases. Otherwise:

```
npm run fs -- mark-released                  # list released FeatureScripts
npm run fs -- mark-released robotFrame       # mark one released (--remove unmarks it)
```

`npm run fs -- changes robotShaft` diffs a released FeatureScript, and every Feature Studio it imports, against `main`
(`--stat` lists only the files which changed; see [Soft and hard releases](#soft-and-hard-releases)). See [docs/featurescripts/feature-writeups.md](feature-writeups.md)
for how it's used.

### Deprecating

Deleting a released FeatureScript would break documents using it as soon as they update to a newer version of
the frontend document, so retire it instead:

```
npm run fs -- deprecate robotTube -d "Use Robot frame"
```

This renames its feature "DEPRECATED Robot tube" and pushes it, creates a version named `DEPRECATED Robot tube` in
the backend document, points the frontend studio at it and renames that tab `DEPRECATED robotTube.fs`. Publishing,
on `main`, creates the version in the frontend document. The frontend studio keeps its element id, so documents
using the feature keep working and keep updating. Then, since the frontend studio imports a version, the backend tab
and the file are deleted (`--keep-backend` keeps them, renaming the tab too, e.g. if other studios still import
it). The API can't rename folders, so rename any folders holding its tabs by hand. `--dry-run` shows the steps
first.

## Onshape's FeatureScript guide

`docs/featurescripts/fsdoc/` is a copy of [Onshape's FeatureScript guide](https://cad.onshape.com/FsDoc/) as Markdown: the guide, the
language reference, and the tutorials, each page at its path there (`uispec.html` is `docs/featurescripts/fsdoc/uispec.md`), linking
to each other. `npm run fs -- fsdoc` copies it again (it makes no Onshape API calls). The standard library's documentation
(`library.html`) is left out, as it's generated from std's doc comments in `fs/std/` (see `fs doc`), and images are linked
on Onshape rather than copied.

## The std library

`fs/std/` holds a copy of the Onshape std library ([MIT](../../fs/std/LICENSE.txt)); `fs/std/std.json` records its version. To
move to the latest std:

```
npm run fs -- pull-std           # update fs/std/ (and the language server's index of it)
npm run fs -- update-std --push  # move your FeatureScripts to that version and push them
```

`fs pull-std` uses the [std library mirror on GitHub](https://github.com/javawizard/onshape-std-library-mirror),
which costs no Onshape API calls. If the mirror lags behind Onshape, `fs pull-std --from-onshape` pulls from
Onshape instead. That records each std file's microversion and only downloads files whose microversion changed,
but note that every std release bumps the version numbers in every std file, so pulling a new release from
Onshape still downloads all ~265 files (1 API call each). `npx tsx fs/src/lsp/tools/update-stdlib.ts` just
regenerates the language server's index from `fs/std/`.

## The Onshape API

`fs/src/onshape-api/reference/openapi.json` is a trimmed, committed copy of Onshape's API definition (the one behind the
[Glassworks API explorer](https://cad.onshape.com/glassworks/explorer)), covering just the endpoints we call.
`fs/src/onshape-api/types.ts` hand-types the parts of those responses we read. See the
[onshape-api README](../../fs/src/onshape-api/README.md) for how to add an endpoint.
