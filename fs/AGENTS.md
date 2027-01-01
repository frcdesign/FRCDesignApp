# FeatureScript instructions

These cover the FeatureScripts (`featurescripts/`), the tooling (`fs/`), and their docs (`docs/featurescripts/`).
The tooling is TypeScript, in `fs/src/`. Run `npm run fs -- <command>` and `npm run test:fs` from the repo root, where
`fs.toml` configures them.

See `docs/featurescripts/fs-cli.md` for how the `fs` CLI works, and `docs/featurescripts/featurescript-style.md` for how to write
FeatureScript here (including selections, editing logic, and manipulator change functions).

## Onshape API calls

Ask before anything that calls Onshape, and run it only once the user says yes, every time: the Onshape FeatureScript
MCP's tools, and every `fs` command that talks to Onshape (`push`, `pull`, `sync`, `status`, `release`, `build`,
`publish`, `deprecate`, `post`, `releases --run`, `configuration`, `features`, `pull-std`, `update-std`, and the rest). Each call
spends the user's Onshape API allocation, and a write to a released document can't be undone. Offline work needs no
asking: `fs gen`, `check`, `format`, `audit`, `ui`, `eval`, `table`, `render`, `run`, and the tests, which run against fakes. Nor does
`fs stores`, which reads vendors' stores, not Onshape: find vendors' products with `fs stores search`, and refresh them
with `fs stores sync`, rather than browsing their sites (`docs/featurescripts/stores.md`). Nor does regenerating the API reference (`npx tsx fs/src/onshape-api/reference/generate.ts`): it downloads Onshape's
OpenAPI definition unsigned, which spends no allocation. When the
user runs a command themselves, say exactly what to run.

`fs/README.md` is for users: an overview of the repo, setup, and links. How the tools work, and anything else written for
agents, goes in `docs/featurescripts/`, a skill, or here.

The tooling runs on Windows too: write files with `\n` line endings, and keep paths as posix-style strings
(`fs/src/util/path.ts`). The renderer (`ui.ts`, `live-dialog.ts`, `configurations.ts` and `audit.ts` in `fs/src/cli/`),
the evaluator and the language server's core also run in a Worker and the browser. They import no `node:*` module, and
read files through the `Files` interface (`fs/src/util/files.ts`). Node-only code goes in its own module, like
`ui-node.ts`.

What the tooling writes to Onshape (file tabs like manifests, and generated Feature Studios) is formatted for people
reading it there: JSON indented by 4 (`dumpJson(value, 4)`), code laid out as by hand. Only for what's written from
now on: don't rewrite what Onshape already holds just to reformat it.

Test FeatureScript which computes values (math, lookup tables, editing logic, manipulator change functions,
sketches) with the evaluator: FeatureScript tests in `fs/tests/featurescript`, or Vitest tests using the evaluator
(`fs/src/eval/`) beside them; see `docs/featurescripts/testing.md`. `npx vitest run --project fs fs/tests/featurescript` runs
them, after changing only FeatureScript; after changing the tooling, `npm run test:fs` runs every test.

After changing a feature, check, test, and show it as `.claude/skills/feature-audit/SKILL.md` says: it ends with its
`fs audit` page, shown to the user (in VS Code, in its feature preview; elsewhere, published as an Artifact they can
comment on).

`docs/featurescripts/using-onshape.md` is for driving Onshape from Chrome: opening tabs, reading FeatureScript notices, monitoring and
profiling, the logging variable, and trying changes without `fs push`.

`docs/featurescripts/std-functions.md` lists useful std functions, many of which std marks `@internal` (they work; use them).

`docs/featurescripts/fsdoc/` is a copy of Onshape's FeatureScript guide (`uispec.md` for feature dialogs, manipulator change and
editing logic functions; `syntax.md`, `type-tags.md`, and the rest for the language). Check it, then std's source,
before stating how FeatureScript or Onshape behaves, or adding a rule here or to `fs check` about it.

For FeatureScript names, `fs doc NAME` shows a std or project symbol's signature and documentation, `fs refs NAME`
where it's used, and `fs rename NAME NEW` renames it everywhere; `fs check --fix` fixes problems with one right answer.

fs works with the documents named in `fs.toml`'s `[documents.<name>]` tables, each a backend (FeatureScripts' and part sets' source, to
try them in) or a frontend (user facing: what releases go to); see
`docs/featurescripts/fs-cli.md#documents`. Commands name them with `--to DOC`; don't write to documents not listed there.

FeatureScript-backed parts (FRCDesign's fasteners) are part sets, built by `fs build SET` and released by
`fs release SET`, each into its own frontend document; see `docs/featurescripts/parts.md`.

A detailed part has decals where the real one has markings, and reuses the library's motors and connectors rather than
copying them: see `docs/featurescripts/parts.md#detailed-models`.

Name a part's sketch entities and operations by what they make (`"outer"`, `"topChamfer"`), never by a number another
configuration would shift, so mates last when a configuration changes: see `docs/featurescripts/featurescript-style.md#ids`.

Give every new part set its `frontend` in `fs.toml` as you make it: the FRCDesignLib or ConfigLib group its parts belong
in. Choose it yourself, as `docs/featurescripts/parts.md#choosing-its-group` says, and tell the user which. Naming one
releases nothing. Before moving or splitting a released set, read `docs/featurescripts/parts.md#moving-parts-between-sets`,
so no tab is left behind. When you delete a FeatureScript, leave its entry in `fs-studios.json`: staging's push deletes the
tab by it. `fs libraries` lists the groups in `fs.toml`, from FRCDesign's public API rather than Onshape.

To try a change in Onshape, push from its branch with plain `fs push`, which writes the contributor's own document; see
below. To try just some FeatureScripts elsewhere, push them (they bring what they import) to another backend with
`fs push NAME --to enterprise` (FRCDesign's Enterprise document, with its own keys); see
`docs/featurescripts/fs-cli.md#pushing-to-another-backend`. Either needs the user's yes like any push. A backend reached with the usual
keys must be public or link-shared (link sharing is enough), as fs refuses others: it lists tabs anonymously, which only
works for documents anyone with the link can open. To try a change in FRCDesignApp, use its pull request's Preview:
Push FeatureScripts writes the branch to the contributor's document, builds its part sets there, and places them in
that document's group (see `docs/architecture/releases.md`).

Releases to a frontend are soft or hard (see `docs/featurescripts/fs-cli.md#soft-and-hard-releases`): a soft release
updates the frontend's workspace but doesn't version it; a hard release versions it too, which is what people's
documents update to. Use these terms, not "publish a release" or "finalize".

A git branch pushes to its contributor's document, which `FS_DOCUMENT` in the git-ignored `.env` names: the one their
FeatureScript document under **Testing** in the app's settings, which a Preview's Push FeatureScripts also writes. With it unset, a branch's `fs push` and
`fs build` refuse, as does `--to backend` (see `docs/featurescripts/fs-cli.md#your-own-document`). Only the Onshape
workflow on staging and main writes the backend. Releases are asked for in `releases/` files, which the Onshape
workflow runs on staging once they're merged, as soft releases: each pushes what it releases over Onshape's, as it is on
GitHub, then versions the backend. When they reach main, the workflow's `fs publish` makes them hard, holding back a
feature whose example is still empty (see `docs/featurescripts/fs-cli.md#branches`). Write a new feature's example in
code, in `<feature>.example.local.fs` beside it (see `docs/featurescripts/fs-cli.md#examples`). So pushing to main publishes
every soft release on staging. A feature whose changes aren't ready to release is held in `[held]` in `fs.toml`, which every
release and `fs publish` refuse (see `docs/featurescripts/fs-cli.md#holding-a-release`).

FeatureScript the app sends Onshape to evaluate is a script: one lambda per `.fs` file, as it's sent, in a folder `scripts`
in `fs.toml` lists. `fs check` and `fs format` cover scripts; see `docs/featurescripts/fs-cli.md#scripts-onshape-evaluates`.

A "top level option" means a horizontal enum at the top of the feature (see `docs/featurescripts/featurescript-style.md`'s
"Horizontal enums go at the top").

Feature icons are drawn in TypeScript and generated by `fs gen`; see `docs/featurescripts/icons.md` and `.claude/skills/feature-icon/SKILL.md`.

`fs gen` writes each feature's strings file (`robotShaft.strings.txt`), which the user reviews wording in: run it after
changing any label, description or message. In your reply, quote every description, error, warning and info message you
add or reword (but a part set's messages, which nobody should see), with any notes `fs check --wording` has on them. The notes are for the user to review: don't reword other
strings for them unasked. See `docs/featurescripts/fs-cli.md#strings-files`.

Features with a writeup (a `.md` beside the `.fs`, like `frame/robotFrame.md`) need it updated when they change; see
`docs/featurescripts/feature-writeups.md`.

## Backwards compatibility

Before adding anything for compatibility, see what a released document can hold: `fs changes NAME` (or
`git diff origin/main -- <its folder>`) shows what's changed since main, where every release is hard. Don't consider older versions of
features or documents made with them: renaming or removing parameters, changing
defaults, or changing what's built is fine, with no migration or fallback for old values. Don't add code to handle
values saved by an older version.

Never rename a released feature's constant (the name `defineFeature` is exported as, like `frcBeltCalculator`):
documents store it as the feature's type, and lose the feature if it changes. Rename its Feature Type Name and its file
instead (see `docs/featurescripts/featurescript-style.md`'s "Released feature constants").

FRCDesign's library fasteners' configured Part Studios are an exception too: FRCDesign inserts them with configurations of their
option ids, and recognizes the fasteners already in assemblies by them, so never rename or remove a released option
id (see `featurescripts/fasteners/fastenerTables.ts`); add new ones.

The other exception is attributes, which other features and documents read back. When an attribute's format changes, either
handle old attributes or report them as an error; either is fine.
