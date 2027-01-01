FRCDesignApp is a Cloudflare Worker (`src/backend/`) and a React SPA
(`src/frontend/`) that runs in Onshape's narrow right-hand panel.

**FIRST is for students to learn, and robots are how.** Whatever we build, above
all for AI agents, helps students understand a design and make its decisions,
and never only hands them a finished one. Prefer what explains why, shows the
trade-offs and leaves the choice to them. The plugin's skill
(`skill/plugin/frcdesign/skills/frc-parts/SKILL.md`) holds agents to it: keep
that at its top.

**Before touching `featurescripts/`, `fs/` or `docs/featurescripts/`, read
`fs/AGENTS.md`.**

# Ask first

- **Onshape API calls.** Ask every time before anything that calls Onshape, and
  run it only once the user says yes: the Onshape FeatureScript MCP's tools, a
  load or anything else against a real Onshape session, and the `fs` commands
  `fs/AGENTS.md` lists. Each spends the user's limited allocation, and a write
  to a library document can't be undone. Tests mock Onshape and need no asking.
- **Pushing to `main`.** See **Shipping**.

# Code style

- **Comments: default to none.** Write one only for a _why_ the code can't show:
  a workaround, or a constraint from Onshape or Cloudflare. One line, two at
  most. Say what is true now: no history, no alternatives not taken, no hedging.
- **`undefined`, not `null`**, for an absent value. Convert at the boundary that
  hands us `null` (`?? undefined`). `null` stays in D1 rows, TanStack Query and
  Workflow results, JSON that must say "clear this", and where it means
  something `undefined` can't.
- **Components**: props are a named `interface <Component>Props` just above.
  Functions inside a component are `const` arrows. Hook calls go at the top of
  the body, one per `const`.
- **Mantine first**: a component, a prop, or the theme's defaults
  (`src/frontend/theme.ts`) before anything by hand. Check its docs through its
  MCP server. It is a pinned 10.0 alpha: move every `@mantine/*` together.
- **Accessibility is not a goal.** Add no `aria-*` or keyboard handling for its
  own sake.

# Layout

- `src/backend/` and `src/frontend/` each hold `features/<feature>/` and `lib/`.
  The backend owns the contract, and the frontend imports it through
  `@backend/*`. What it imports must be a leaf module, with no Worker-only
  imports. Imports within a side stay relative.
- D1 tables live in `db/schema.ts`, or a feature's own `schema.ts` when nothing
  else reads them. `drizzle.config.ts` lists every schema file.
- **One migration per branch.** To change the schema again, delete the branch's
  `.sql`, snapshot and `_journal.json` entry, run
  `npx drizzle-kit generate --name <feature>`, and carry over anything written
  by hand. Never edit another
  branch's migration, or one already applied to staging or production.
- KV is for what may be lost, always through a `kvStore` (`lib/kv-store.ts`).
  What must last goes in D1.
- `skill/` is the plugin for AI agents: the library's generated parts, built offline by
  `npm run skill:build`. Its command's ids and JSON are public
  (`docs/architecture/agent-plugin.md`).
- `docs/architecture/` holds each area's invariants and decisions. Read an
  area's before changing it. Update it only when you break or add an invariant,
  or reverse a decision, and say so in the commit message. Don't describe flows,
  signatures, tables or strings there.
- `docs/ONSHAPE.md` holds how Onshape really behaves. Read the section you rely
  on before writing code that calls Onshape, trust it over your memory, and add
  what you learn.
- `docs/RUNNING.md`: running the app locally, signed in, with no Onshape.
  `docs/UTILITIES.md`: adding a utility tab.

# Rules that are easy to break

- **Configurations have two forms**, both built only in
  `features/configurations/selection.ts`. A `Selection` is what someone picked,
  and is what's stored, put in urls and sent to Onshape; every boundary calls
  `toSelection`. A `ConfigurationKey` only names stored files. Never store a key
  in place of a selection, or send one to Onshape. Compare and count with
  `canonicalValue`. `docs/architecture/configurations.md` has the rest.
- **Vendor comes first** wherever the app lays out a part's choices itself. A
  configuration's own parameters keep Onshape's order.
- **New features record their use** in analytics, in the same change, on the
  server, after the work succeeds, through `runInBackground`. One part inserted
  or downloaded is one **use**; "inserts" means only those that went into
  Onshape. See `docs/architecture/analytics.md`.
- **What's marked green in the wiki is good as it is.** An admin marks articles, sections and cards on staging.
  Green changes only where a person asked for that very change, or for a technical fix or formatting that leaves what it
  says and shows alone. So leave green out of sweeps and rewrites. `npm run wiki:green` lists what a branch changes, and CI
  fails it until the pull request's description has a line for each: `Green: shafts#ends, why`. It can't see a change to
  how every card is drawn: compare some green ones before and after, and show the pictures in the pull request.
- **Every utility tab is a feedback topic**, but for FRCShaper.

# User-facing strings

Text the app shows is a message in `src/frontend/messages/en.json`, used as
`m.adminCardShowing({ count })`. `npm run messages` compiles it;
`src/frontend/paraglide/` is generated. Some components still hold their own:
move a component's strings over when you change it.

- Keys are camelCase, prefixed by area. A sentence is one message with
  parameters, never joined in code. Counts use `plural` and `: number`.
- Onshape's own text (a part or option name) is a parameter, not a message.
- Map a known set of cases in an exhaustive `switch`; never index `m` by a built
  key.

Users read in a narrow panel, mid-task. Keep it short and plain:

- **Labels are a few words.** A button names its action, an input its value.
- **A description is one sentence saying what the control does.** No side
  effects or results unless they're critical and not obvious.
- **An error names what went wrong, in a few words.** Technical detail goes to
  the console.
- **Say it once**, in the plain word: "delete", not "remove the replaced parts".

The user reviews wording. Quote the strings you add or reword in your reply. The
FeatureScripts tab's are also listed in `docs/strings/featurescripts.md`: keep
it current.

# Tests

`npm run check` is everything CI runs: run it before pushing. Type-check with
`npm run tsc`, since plain `tsc -p .` checks nothing.

- Files named `*.worker.test.ts` run in the slow Workers runtime, for tests that
  need bindings. Everything else runs in Node, and `*.test.tsx` in jsdom.
- Every test passes alone and in any order. Tests run shuffled: reproduce with
  `--sequence.seed=<seed>`. Clean up what a test leaves running in `afterEach`.
- Add cases to an existing file; starting a file costs more than its tests. Split
  one only once it takes over a minute, as a file never runs in parallel.
- Building a part takes seconds. Build a configuration once per file, and compare
  with a vendor's measurements written down rather than reading its STEP file.
- Component tests use `renderWithProviders` and `setQueryData`, and check what a
  person does and sees.
- A rule whose breaking would lose data or break someone's document gets a test,
  not only a line in a document.

# Shipping

Pull requests merge into `staging`, which deploys to staging. Pushing `staging`
to `main` deploys production and publishes every soft FeatureScript release on
it.

Staging merges through GitHub's merge queue, which tests a pull request with the
newest `staging` and what's ahead of it, then merges it. Add one with
"Merge when ready", or
`gh api -X PUT repos/frcdesign/frcdesignapp/pulls/<n>/ccr/auto_merge -f merge_method=squash`,
which waits for its checks first. The queue makes a merge commit whatever the
method says. One that fails there leaves the queue: merge `staging` in and fix it.

- Before pushing to `main`, list what moves:
  `git log origin/main..origin/staging`. If it holds a feature, migration or soft release
  from other work, stop and ask, naming the commits, even when told to push.
- Then fast-forward: `git push origin origin/staging:main`. Never force-push
  `main`.
- An emergency fix may go onto `main` alone. The Sync staging workflow merges it
  back into `staging`; if that conflicts, merge by hand first.

In a pull request's description, say in a few lines what changes for users,
what's risky, and which strings are new. Add screenshots of UI changes.

# Cloudflare

Your knowledge of Cloudflare's APIs and limits may be out of date. Check the
docs (https://docs.mcp.cloudflare.com/mcp) before Workers, D1, KV, R2, Durable
Objects or Workflows work. Run `npx wrangler types` after changing bindings.
