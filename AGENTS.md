# Code style

## Comments

Default to none. A good name and type say what a thing is; a comment is for the
_why_ a reader cannot get from the code: a workaround, a constraint from
Onshape or Cloudflare, a choice that looks wrong but isn't.

Keep it to one line, two at most. If it needs more, the code probably wants
restructuring or the detail belongs in the commit message. The exception is a
genuinely obscure protocol, and even then aim for a short paragraph.

Write it plainly and with confidence:

- **Say what is true now.** No history ("used to", "no longer", "was moved
  here"), and no alternatives you didn't take ("rather than X"). Those go in
  the commit message.
- **Don't hedge.** If you are unsure, check — read the docs, run it, write a
  test — then state the result. Leave uncertainty in only where it cannot be
  checked, such as undocumented Onshape behavior, and say so in a few words.
- **Don't restate the code.** No narrating steps, re-deriving a signature, or
  listing every caller.

Update or delete a comment in the same change as the code it describes: a
stale comment is worse than none.

## Absent values

Prefer `undefined` to `null` for a value that is not there: an optional field
(`name?: string`), a function that finds nothing, an unset state. Where a
boundary hands us `null` — a D1 column, KV's `get`, a DOM API, an Onshape
response — convert it where it enters (`?? undefined`) rather than carrying it
inward.

`null` stays only where it has to:

- the boundary's own shape: a Drizzle column type, a row straight from a query;
- where `undefined` cannot go: a TanStack Query result, a Workflow step's
  result, a JSON field that must be sent to say "clear this";
- where it means something `undefined` cannot, next to it: `null` for "none at
  all" beside `undefined` for "the default".

## Components

A component's props are a named `interface <Component>Props` declared just above
it, never an inline object type — the name is what error messages and editors
show at the call site.

A function declared inside a component is a `const` arrow, never a `function`
declaration.

Keep hook calls where the next person will see them: at the top of the body,
one per `const`.

This is fine — the hook is the first and only thing the function does:

```ts
function useIsDashboard(): boolean {
    return useMatch({ from: "/dashboard", shouldThrow: false }) !== undefined;
}
```

## Mantine

Build UI from Mantine before writing it by hand: a component (`Alert`, not a
tinted `Group`), a prop, or the theme's `components` defaults in
`src/frontend/theme.ts`, which is where an app-wide look belongs. A component
of our own wraps Mantine's to fix what the app repeats, not to restyle it.
Custom CSS uses Mantine's semantic variables (`docs/GUIDE.md`, "SCSS in this
project"). Check Mantine's docs, through its MCP server, for what a version
offers before building around a gap.

Mantine is on a 10.0 alpha, pinned to an exact version: move every
`@mantine/*` package together.

## Accessibility

Not a goal. Don't add `aria-*` attributes, screen-reader labels or keyboard
handling for their own sake; the app runs in Onshape's mouse-driven panel.

## Layout

The app is `src/`. Beside it are the FeatureScripts and their tooling, which
`fs/AGENTS.md` covers:

- `featurescripts/` — the FeatureScripts, mirrored from Onshape's backend
  document.
- `fs/` — the `fs` command, the evaluator, the language server, the VS Code
  extension and their tests, in TypeScript (`fs/src/`, `fs/tests/`). The root
  `fs.toml` configures them.
- `docs/featurescripts/` — how the tooling works, and how to write
  FeatureScripts.

`src/` has two sides, `backend/` (the Worker) and `frontend/` (the SPA). There
is no shared directory: the backend owns the contract, and the frontend imports
it through the `@backend/*` alias. Imports within a side stay relative.

Both sides are organized the same way:

- `features/<feature>/` — everything one feature owns. Backend features hold
  `routes.ts` plus their storage, models and DTOs; frontend features hold
  `queries.ts` and `components/`.
- `lib/` — cross-cutting plumbing that belongs to no single feature.
- `components/` (frontend only) — UI used by more than one feature.

Anything the frontend imports from a backend feature should be a leaf module —
pure types and functions, no Worker-only imports — or it lands in the client
bundle.

D1 tables live in `db/schema.ts`, except a feature's own: tracking's are in
`features/analytics/schema.ts`, workspace links in
`features/version-manager/schema.ts`, and the picker's settings in
`features/environments/schema.ts`, since nothing outside those features reads
them and they hold no foreign key into the rest. `drizzle.config.ts` lists every schema
file, so a new one has to be added there or its tables generate no migration.

A branch adds one migration, however many schema changes it makes: when it
changes the schema again, fold the change into the branch's migration rather
than generating another. Delete the branch's `.sql`, its snapshot and its
`_journal.json` entry, run `npx drizzle-kit generate --name <feature>`, and
carry over anything written by hand, such as a backfill; `npm run
check:migrations` checks it applies, with data and without. Never edit a
migration another branch added, or one already applied to staging or production.

KV is for what may expire or be lost: sessions, and caches that save Onshape
calls. Every key belongs to a `kvStore` (`lib/kv-store.ts`) declared beside the
code that owns it, with its prefix, value type and lifetime; don't read or
write `KV` directly. Anything that must last goes in D1, but for the analytics
event log, which goes to R2 through Pipelines (`event-log.ts`).

## Configurations

A configuration takes exactly two forms, and `features/configurations/selection.ts`
is the only place either is built:

- A **selection** (`Selection`) is what someone picked: every parameter the
  insertable declares. A quantity is **collapsed** to its value in the
  parameter's own unit, to the precision values are compared at — `(2 + 3) in`
  is `5 in`, `1/3 in` is `0.33333333 in`, never `0.127 m` — so one
  configuration has one spelling. `toSelection` makes one out of whatever
  arrived — a search hit's values, a stored saved part, a request body, the url —
  and every boundary calls it. The selection is what is stored, what the url
  carries, and what Onshape is sent (`onshapeOverrides`), so a derived feature
  shows the collapsed value.
- A **`ConfigurationKey`** is derived from a selection for one purpose: naming
  what is stored of a configuration, its thumbnail and, for a generated part,
  its STEP file. It holds what the selection overrides, canonically spelled
  (base units, hidden parameters left out), so selections rendering the same
  part share a render and a file. `DEFAULT_CONFIGURATION_KEY` (the empty
  string) overrides nothing. Never store a key in place of the selection it
  came from, and never send one to Onshape as a configuration, not even for a
  thumbnail.

`docs/architecture/configurations.md` covers the rest of the area.

Anything that needs values compared or counted — analytics, "is this the
default" — goes through `canonicalValue`/`canonicalValues`, never through a key.
Don't add a third form: if something needs a different view of a selection, it
wants a function in `selection.ts`, not a new shape.

A part's vendor is the first thing asked of it, as in the FeatureScripts'
lookup tables, dialogs and generated Part Studios
(`docs/featurescripts/featurescript-style.md`, "Vendor goes first"). Where the app lays a part's choices out itself — a form
such as Auto Assembly's, a filter, a list of options — Vendor comes first; a
configuration's own parameters keep the order Onshape gives them.

# Feedback

Every utility tab (`UtilityTab` in `src/frontend/lib/app-tab.ts`) is a topic in
the feedback form: a new tab adds a `FeedbackTopic` and `FeedbackArea` in
`src/backend/features/feedback/contract.ts`, and passes its topic to its
errors' **Send a report**. A utility posts to the app's forum, and gets no
Discord tag of its own: the post's **Topic** line names it. FRCShaper, a
link out to another tool, has no topic.
`docs/architecture/feedback.md` covers the area.

# User-facing strings

Text the app shows is a message in `src/frontend/messages/en.json`, compiled by
Paraglide into typed functions: `m.adminCardUnsaved()`,
`m.adminCardShowing({ count })`. Import `m` from `src/frontend/paraglide/messages`.
`npm run messages` compiles it, and runs before `tsc`, `test` and `build` and
after install; the Vite plugin recompiles in dev. `src/frontend/paraglide/` is
generated and git-ignored: never edit it.

- Keys are camelCase, prefixed by area: `buildIssue…`, `adminCard…`.
- A count goes through a `plural` selector and a number through `: number`,
  never `count === 1 ? … : …` or `toLocaleString` in code.
- A sentence is one message with parameters, never pieces joined in code.
- Text from Onshape — a part, parameter or option name — is a parameter, not a
  message.
- A value with a known set of cases maps to its message in an exhaustive
  `switch`, so a new case without one fails `tsc`; never index `m` by a built
  key.

## Wording

Users read in a narrow panel, mid-task. Keep it short and plain:

- **Labels are a few words.** A button names its action ("Insert", "Clear"),
  an input its value ("Max length"), a list what it holds ("Edges to
  exclude").
- **A description is one sentence saying what the control does.** Leave out
  side effects, consequences and results unless they're critical and not
  obvious.
- **An error names what went wrong, in a few words.** "Invalid manifest",
  "Failed to find manifest's part studio". Leave the technical detail for the
  console.
- **Say it once.** No restating the label in the description, and no "so",
  "which" or "rather than" clauses tacking a second idea onto a sentence.
- **Prefer the plain word.** "Delete" over "remove the replaced parts",
  "screw" over "fastener" when it's a screw.

The build-status feature is migrated. The rest moves over as it is worked on:
a new string goes in the catalog, and a component you change has its strings
moved there in the same change. `docs/strings/` lists them for review.

# Onshape API calls

Ask before anything that calls Onshape, and run it only once the user says yes,
every time: the Onshape FeatureScript MCP's tools, a load or anything else run
against a real Onshape session, and the `fs` commands that talk to Onshape
(`fs/AGENTS.md` lists them). Each call spends the user's Onshape API allocation, and a write to a
library document can't be undone. Tests mock Onshape and need no asking. When
the user runs a command themselves, say exactly what to run.

# Feature tracking

Every new or major feature records its use in analytics, in the same change:
an `EventType`, its columns decided in `logged-event.ts`, the rollups it adds
to, and a place on the dashboard. `docs/architecture/analytics.md` covers the
area. Record it on the server, once the work has happened, through
`runInBackground`, so tracking never slows or fails what was asked for.

A way of using a part — inserting it, downloading it — is a **use**: one of
`USE_EVENT_TYPES`. A use is one part, so an action that places several, such
as an Auto Assembly run, records one use per part, and the headline numbers
count every one. A use counts toward the same totals, users, part counts and
configuration counts as every other, and is told apart by its `UseTarget`, so
the dashboard can show it on its own. Say "uses" for these, on the dashboard
and in code; "inserts" means only the ones that went into Onshape.

# Architecture docs

`docs/architecture/` holds one document per feature area, indexed in its
`README.md`: thumbnails, configurations, loading, saved parts, recents, insert and
fasten, auth (with access levels and environment variables), search,
analytics, build issues and the admin card, the Version Manager, Auto Assembly,
Mass Analysis, editing parts, and generated parts. Each states the area's
flows, storage, **invariants**, failure modes and decisions. Read the area's
document before changing it, and check the change against its invariants.

Update the document in the same commit when a change:

- adds, removes or reorders a step of a flow it describes;
- adds, moves or drops storage — a table or column, a `kvStore`, an R2 prefix,
  a browser store — or changes a lifetime, limit, retry policy or concurrency;
- adds, renames or removes an environment variable or binding;
- changes who may do something (a guard);
- moves or renames a file a document names (`npm run check:docs` fails on these);
- adds, rewords or removes a string the user sees that the area's file in
  `docs/strings/` lists or should list, or a function, interface, type or
  enum its code map lists;
- breaks or replaces an invariant. That is a design change: say so in the
  commit message, rewrite the invariant, and add the reason under **Decisions**.

A new feature area that stores data, calls Onshape or runs in the background
gets its own document, in the shape `docs/architecture/README.md` sets out, and
a row in its index. `docs/REFERENCE.md` stays a short tour that links to these
rather than repeating them.

Write them as comments are written: what is true now, no history, no hedging.
Name code by path and symbol in backticks; describe behavior and point at the
code rather than pasting it.

Keep sentences short: one idea each, about 25 words at most. When a sentence
lists three or more things, or chains clauses with colons, semicolons and
parentheses, make it a list or split it.

When a document and the code disagree and it isn't clear which is intended,
ask rather than quietly changing either. After reading a whole document against
the code and fixing what disagrees, bump its **Last reviewed** date.

# Onshape

`docs/ONSHAPE.md` holds what we know about how Onshape behaves: microversions,
configurations, accounts and companies, permissions, webhooks, thumbnails.
Read the section you are relying on before writing code that calls Onshape,
and trust it over your own memory of Onshape. Each fact is marked documented,
observed or unverified; build on an unverified one only knowing it may be
wrong. When you learn something new, or find an entry wrong, update the file
in the same change.

# Checking a change

`npm run check` runs everything CI does: type-check, lint, every test, the docs
check and the migrations check. A pull request and every deploy run that same
script, so it passing locally means CI's checks pass. Run it before pushing.

Its tests include `fs`'s and the FeatureScript tests (`npm run test:fs` runs
just those). A change to the FeatureScripts or `fs` also runs `npm run fs --
check` and `npm run fs -- releases`, as the FeatureScripts workflow does.

Type-check with `npm run tsc`, which is `tsc -b`. The root `tsconfig.json` only
references the frontend, backend, test, tooling and `fs` projects, so `tsc -p .`
checks no files and passes whatever is wrong.

# Pushing to main

`staging` is where pull requests merge, and it deploys to staging. Pushing it to
`main` deploys production and publishes every soft FeatureScript release on
`staging` (`fs/AGENTS.md`). So before pushing to `main`, list what would move with
`git log origin/main..origin/staging`.

If that holds non-trivial work from another branch than the one being shipped,
stop and ask before pushing, naming those commits. That's a feature, a
migration, or a soft FeatureScript release. Ask even when told to push: a
hotfix headed for production may sweep a feature along with it.

`main` holds nothing `staging` lacks, so `staging` reaches it by fast-forward:
`git push origin origin/staging:main`. Never force-push `main`.

An emergency fix that can't wait for the rest of `staging` goes onto `main` alone,
committed or cherry-picked there. The Sync staging workflow
(`.github/workflows/sync-staging.yml`) then merges `main` into `staging`. If that
conflicts, it fails: merge `main` into `staging` by hand before anything else
reaches `main`.

# Tests

`npm test` runs four Vitest projects; `fs` holds the FeatureScript tooling's
tests (`docs/featurescripts/testing.md`). A backend test that needs bindings (D1,
R2, KV, Workflows) is named `*.worker.test.ts` and runs in the Workers runtime
(the `backend` project). Its files share a runtime per Vitest worker, module
state included, but every test starts with D1, KV and R2 empty
(`__test_utils__/apply-migrations.ts`); Durable Objects and Workflow instances
carry over. That runtime costs far more than most tests, so everything else —
pure backend logic and the frontend — runs in Node.

Every test must pass alone, in any order, beside any other. The tests in a
file run shuffled, and a run prints its seed: reproduce a failure with
`--sequence.seed=<seed>`, and shuffle files too with
`--sequence.shuffle.files`. A test that leaves something running or subscribed
cleans it up in `afterEach`. Component tests start with every Zustand store at
its initial state and storage empty (`__test_utils__/dom-setup.ts`).

Most of a run is starting each file, not the tests in it: add a case to an
existing file rather than a file of one or two cases.

Component tests are `*.test.tsx` and run in jsdom (the `dom` project).
`renderWithProviders` in `__test_utils__/render.tsx` renders the way the app
does, with a query cache that never fetches: seed what a component reads with
`setQueryData`. Test what a person does and sees — type, click, read the
screen — rather than a component's internals.

# Running the app

Onshape launches the app at `/init`, which needs a real Onshape session and
https. Standalone mode is the same SPA without either, and is how to drive the
app locally — including headless. Don't build a stub server for the API; run the
real one.

Put this in `.env` (git-ignored). It is the whole set needed to get a signed-in
admin; the OAuth keys in the README are only for talking to Onshape itself:

```
FORCE_SIGNED_IN=true             # a fake user, so no OAuth round trip
VITE_ACCESS_LEVEL_OVERRIDE=admin # granted by the server, and viewed by the client
```

Then `npm run dev` (applies local D1 migrations, then serves
http://localhost:3000). A headless browser uses that url directly; the tunnel in
the README is only for Onshape.

The test Worker ignores `.env` (`vitest.config.ts` turns that off), so leaving
one in place does not rewrite what the auth tests assert.

Where to point it:

- `/` — redirects to the last tab used, from `localStorage`.
- `/app/library/<library-id>` — a library; ids are in `library-id.ts`.
- `/app/library/<library-id>/groups/<group-id>` — one group.
- `/app/<utility-id>` — a tab that is not a library, from `app-tab.ts`;
  `getTabPath` is what turns either kind into its path.

Insert and derive key off a full element path in the search params, which is
what `useIsConnectedToOnshape` tests, so standalone hides them. Append what
Onshape would send to exercise that UI:
`?elementType=PARTSTUDIO&documentId=…&instanceType=w&instanceId=…&elementId=…`

Or pick a Part Studio or Assembly under **Testing**, **Emulate Onshape**, in
the settings (`lib/onshape-emulation.ts`); no `FORCE_SIGNED_IN` needed. It stands in for a launch in that browser tab,
in a generated document the Worker answers for without calling Onshape
(`lib/onshape/emulated/` in the backend), so the guarded pages work: the
Version Manager, Auto Assembly, Mass Analysis, insert and derive. A call it
doesn't cover fails naming the endpoint; add a function for it in
`endpoints.ts`. A real launch always wins. **Add links** links the emulated
document to a parent and a child, for the Version Manager.

Local D1 starts empty, so a library renders "No groups found". Copy staging's
in, as a new Preview's is, rather than reloading from Onshape, which spends the
account's API allocation. It needs `npx wrangler login`:

```
scripts/environments/restore-staging-local.sh
```

# Cloudflare Workers

Beware your knowledge of Cloudflare Workers APIs and limits may be outdated. Always retrieve current documentation before any Workers, KV, R2, D1, Durable Objects, Queues, Vectorize, AI, or Agents SDK task.

## Docs

- https://developers.cloudflare.com/workers/
- MCP: `https://docs.mcp.cloudflare.com/mcp`

## Commands

| Command               | Purpose                   |
| --------------------- | ------------------------- |
| `npx wrangler dev`    | Local development         |
| `npx wrangler deploy` | Deploy to Cloudflare      |
| `npx wrangler types`  | Generate TypeScript types |

Run `wrangler types` after changing bindings in wrangler.jsonc.

## Node.js Compatibility

https://developers.cloudflare.com/workers/runtime-apis/nodejs/

## Errors

- **Error 1102** (CPU/Memory exceeded): Retrieve limits from `/workers/platform/limits/`
- **All errors**: https://developers.cloudflare.com/workers/observability/errors/

## Product Docs

Retrieve API references and limits from:
`/kv/` · `/r2/` · `/d1/` · `/durable-objects/` · `/queues/` · `/vectorize/` · `/workers-ai/` · `/agents/`

## Best Practices (conditional)

If the application uses Durable Objects or Workflows, refer to the relevant best practices:

- Durable Objects: https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/
- Workflows: https://developers.cloudflare.com/workflows/build/rules-of-workflows/
