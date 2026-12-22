# Environments

**Last reviewed:** 2026-12-21

## Purpose

Where the app runs besides production, and how a pull request is tried in
Onshape.

- **Production** (`app.frcdesign.org`) deploys from `main`.
- **Staging** (`staging.frcdesign.org`) deploys from `staging`, signs every
  non-production session in, keeps their refresh tokens, and is what the panel
  opens by default.
- **Previews** are Worker Previews of one base Worker, one per pull request
  from this repository. Each starts with a copy of staging's D1.
- **Development** is `npm run dev`.

It is not a way to try a fork's pull request: forks get no Preview.

## Code map

`src/backend/features/environments/environment.ts`

```ts
function toEnvironmentKind(value: string | undefined): EnvironmentKind;

enum EnvironmentKind {
    PRODUCTION = "production",
    /** staging.frcdesign.org: the picker, and the backend holding every non-production token. */
    STAGING = "staging",
    /** One pull request's Worker Preview. */
    PREVIEW = "preview",
    /** `npm run dev`. */
    DEVELOPMENT = "development"
}
```

`src/backend/features/environments/names.ts`

```ts
function prPreviewName(prNumber: number): PreviewName;
function previewOrigin(name: PreviewName): string;
function previewOfOrigin(origin: string): PreviewName | undefined;
function prNumberOf(name: PreviewName): number;

/** `pr-<number>`: a pull request's Preview. */
type PreviewName = `pr-${number}`;
```

`src/backend/features/environments/routes.ts`

```text
GET /api/environment
```

`src/backend/features/environments/contract.ts`

```ts
/** GET /api/environment: which deployment this is, for the build menu and Emulate Onshape. */
interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A Preview's pull request; undefined elsewhere. */
    pr?: {
        number: number;
        url: string;
    };
    /** Whether the Worker answers for the emulated document. */
    emulatesOnshape: boolean;
}
```

`src/backend/features/environments/environment.ts`

```ts
/** Everywhere but production, which is for people's own documents. */
function emulatesOnshape(kind: EnvironmentKind): boolean;
```

`src/frontend/lib/onshape-emulation.ts` holds the emulated launch's element
type. `toEmulatedLaunch` opens the emulated document's Part Studio or
Assembly. While the app emulates, `src/frontend/lib/api-client.ts` sends
`EMULATION_HEADER` on every call.

`src/frontend/features/settings/components/settings-menu.tsx` holds the
**Testing** section, shown where `/api/environment` says `emulatesOnshape`.
`src/frontend/features/environments/components/featurescript-document-setting.tsx`
is its FeatureScript document.

`src/backend/features/auth/request-auth.ts`

```ts
/** Signed in with no Onshape session: FORCE_SIGNED_IN, or an emulated launch signed out of Onshape. */
function isSessionless(c: AppContext): Promise<boolean>;
```

`src/backend/features/auth/guards.ts`

```ts
/** For a route that acts in Onshape as the caller, which a sessionless caller can't. */
const requireOnshapeSessionMiddleware: MiddlewareHandler<AppContextEnv>;
```

`src/backend/lib/onshape/client.ts`

```ts
/** Answers calls in Onshape's place: `EmulatedOnshape`. */
interface OnshapeEmulator {
    /** Undefined for a call it leaves to Onshape. */
    answer(call: OnshapeCall): Response | undefined;
}
/** Set once, by the Worker's entry, outside production; unset, every call goes to Onshape. */
function setOnshapeEmulator(value: OnshapeEmulator | undefined): void;
```

`src/backend/lib/onshape/emulated/`:

- `ids.ts`: the ids of `EMULATED_DOCUMENT`, `EMULATED_PARENT` and
  `EMULATED_CHILD`, which the frontend imports, `EMULATION_HEADER`, and
  `namesEmulatedDocument`.
- `document.ts`: the model. The emulated robot is a Part Studio of three parts
  configured by length and material, and an Assembly of six instances of
  them. A parent with one Part Studio and a child with one Assembly are there
  for **Add links**.
- `endpoints.ts`: one function per Onshape endpoint, building its response
  from the model, typed by `lib/onshape/types.ts`.
- `emulated-onshape.ts`: `EmulatedOnshape`, routing each call to its
  function.

`src/backend/features/preview-auth/routes.ts`

```text
GET  /auth/connect?preview=&redirectUrl=   staging: signs the chosen Preview in as this user
GET  /auth/staging?code=&redirectUrl=      a Preview: trades staging's code for a handle and a token
POST /api/preview-auth/exchange            staging: a code for a handle and an access token, server to server
POST /api/preview-auth/token               staging: a fresh access token for a handle
PUT  /api/preview-auth/settings            staging: a handle's user's FeatureScript document, server to server
```

`src/backend/features/preview-auth/grants.ts`

```ts
function mintCode(kv: KVNamespace, stored: StoredGrant): Promise<string>;
function exchangeCode(
    kv: KVNamespace,
    code: string,
    preview: string
): Promise<{ handle: PreviewHandle; sessionId: string } | undefined>;
function resolveHandle(
    kv: KVNamespace,
    handle: string
): Promise<StoredGrant | undefined>;

/** Who a code or handle signs in, and where. */
interface PreviewGrant {
    userId: string;
    preview: PreviewName;
    /** The user's FeatureScript document, which Push FeatureScripts writes to. */
    featureScriptDocumentId?: string;
}
```

`src/backend/features/preview-auth/staging-token.ts`

```ts
/** A fresh access token for the handle's user; a 401 once staging's grant has lapsed, so the app signs in again. */
function tokenFromStaging(handle: string): Promise<StagingToken>;
/** Saves the handle's user's FeatureScript document on staging, which grants it to every Preview; undefined clears it. */
function saveSettingsOnStaging(
    handle: string,
    featureScriptDocumentId: string | undefined
): Promise<void>;
```

`src/backend/features/environments/choice.ts`

```ts
function getChosenPreview(c: AppContext): PreviewName | undefined;
function setChosenPreview(
    c: AppContext,
    preview: PreviewName | undefined
): void;
```

`src/backend/lib/preview-workflows/engine.ts`

```ts
function runOnce<E>(
    run: (event: E, step: RunnerStep) => Promise<unknown>,
    event: E,
    store: RunStore,
    now?: number
): Promise<RunOutcome>;
function queueEvent(
    store: RunStore,
    event: { type: string; payload: unknown },
    now?: number
): Promise<void>;

type RunOutcome =
    | { kind: "complete"; output: unknown }
    /** `waiting` on a sleep or an event; `retrying` after a failed step. */
    | { kind: "suspended"; wakeAt: number; waiting: boolean }
    | { kind: "errored"; error: { name: string; message: string } };
```

`src/backend/lib/preview-workflows/runner.ts`

```ts
/** One Durable Object per Workflow instance, named `<workflow>:<instance id>`. */
class PreviewWorkflowRunner extends DurableObject<AppBindings> {}
function previewWorkflowBinding<P>(
    namespace: DurableObjectNamespace<PreviewWorkflowRunner>,
    workflow: PreviewWorkflowName
): Workflow<P>;
function withPreviewWorkflows(env: AppBindings): AppBindings;
```

`src/backend/lib/staging-reads.ts`

```ts
/** Reads `own`, then `fallback` for a key `own` lacks; every write, delete and list is `own`'s. */
function readThrough(own: R2Bucket, fallback: R2Bucket): R2Bucket;
/** In a Preview, `BLOB` and `PARTS` read through to staging's; as they are anywhere else. */
function withStagingReads(env: AppBindings): AppBindings;
```

`src/backend/features/environments/preview-routes.ts`

```text
POST /api/preview/teardown   a Preview: empties a page of its own buckets
```

`scripts/environments/preview-resources.ts`

```ts
function previewResources(name: PreviewName): PreviewResources;
function previewConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds
): PreviewConfig;
function previewMigrationsConfig(
    base: Json,
    name: PreviewName,
    ids: PreviewIds
): MigrationsConfig;
/** The Preview a D1, KV namespace or bucket is one of `previewResources`; undefined for anything else. */
function previewOfResource(resource: string): PreviewName | undefined;
```

`scripts/environments/cloudflare.ts`

```ts
function provision(
    cloudflare: Cloudflare,
    name: PreviewName
): Promise<Provisioned>;
function teardown(cloudflare: Cloudflare, name: PreviewName): Promise<TornDown>;
/** Every Preview with a D1, KV namespace or bucket in the account. */
function previewsWithResources(cloudflare: Cloudflare): Promise<PreviewName[]>;
/** The Previews whose pull requests aren't open. */
function stalePreviews(
    previews: PreviewName[],
    openPullRequests: number[]
): PreviewName[];
```

`scripts/environments/preview-config.ts` writes a Preview's wrangler configs.
`scripts/environments/strip-staging.sql` deletes what a Preview's copy of
staging's D1 doesn't keep.

`src/backend/features/environments/picker-routes.ts`

```text
GET  /api/environments              staging: the live Previews and this browser's choice
POST /api/environments/choice       staging: which build this browser's panel opens
GET  /api/environments/settings     staging and a Preview: the FeatureScript document
PUT  /api/environments/settings     staging and a Preview: the FeatureScript document
POST /api/environments/document     staging and a Preview: Create document, chosen as the FeatureScript document
GET  /api/environments/back         staging: Back to staging, then `/init`
```

`src/backend/features/environments/previews.ts`

```ts
function listLivePreviews(
    kv: KVNamespace,
    githubToken?: string,
    fetcher?: typeof fetch
): Promise<LivePreview[]>;
```

`src/backend/features/environments/settings.ts`

```ts
function getPreviewSettings(
    db: D1Database,
    userId: string
): Promise<PreviewSettings>;
function saveFeatureScriptDocument(
    db: D1Database,
    userId: string,
    documentId: string | undefined
): Promise<void>;
function contributorDocumentName(userName: string | undefined): string;
```

`src/backend/features/environments/picker-contract.ts`

```ts
/** A pull request whose Preview is up. */
interface LivePreview {
    name: PreviewName;
    number: number;
    title: string;
    branch: string;
    /** The Preview's origin. */
    url: string;
    pullRequestUrl: string;
}

/** GET and PUT /api/environments/settings, on staging and in a Preview. */
interface PreviewSettings {
    /** The document Push FeatureScripts writes to; undefined until one is chosen. */
    featureScriptDocumentId?: string;
}

/** GET /api/environments */
interface EnvironmentList {
    previews: LivePreview[];
    /** The Preview this browser opens; undefined for staging. */
    chosen?: PreviewName;
}
```

`src/backend/features/featurescript-push/routes.ts`

```text
GET  /api/featurescripts/push-target   a Preview: the FeatureScript document, and whether the user can edit it
POST /api/featurescripts/push-branch   a Preview: Push FeatureScripts
GET  /api/featurescripts/push-branch/:id  a Preview: the push's build
```

`src/backend/features/featurescript-push/push.ts`

```ts
function pushFeatureScripts(
    api: PushApi,
    bundle: FeatureScriptBundle,
    documentId: string,
    overwrite: ReadonlySet<string>
): Promise<PushResult>;

/** A FeatureScript the branch changed, as the build bundled it. */
interface BundledFile {
    /** Relative to the code folder, using /. */
    path: string;
    code: string;
    /** `contentHash` of the file at the merge-base; undefined if it wasn't there. */
    base?: string;
}
```

`src/backend/features/featurescript-push/imports.ts`

```ts
function idImportsToPaths(
    code: string,
    pathOf: ReadonlyMap<string, string>
): string;
function pathImportsToIds(
    code: string,
    targets: ReadonlyMap<string, { elementId: string; version: string }>
): string;
function contentHash(
    code: string,
    pathOf?: ReadonlyMap<string, string>
): Promise<string>;
function withRecord(code: string, record: PushRecord): string;
function splitRecord(code: string): {
    code: string;
    record: PushRecord | undefined;
};
```

`src/backend/features/featurescript-push/contract.ts`

```ts
interface PushConflict {
    path: string;
    /** The other branch whose push Onshape holds; undefined when it was edited in Onshape. */
    lastPushedFrom?: string;
}

interface PushResult {
    /** Nothing was written while there are any. */
    conflicts: PushConflict[];
    created: string[];
    updated: string[];
    unchanged: number;
    /** The Workflow building the branch's part sets and FeatureScripts' records. */
    building?: PushBuild;
}

interface PushBuild {
    id: string;
    partSets: string[];
    features: number;
}

enum PushBuildState {
    RUNNING = "running",
    COMPLETE = "complete",
    FAILED = "failed"
}

interface PushBuildStatus {
    state: PushBuildState;
    error?: string;
}
```

`src/backend/features/featurescript-push/workflow.ts` is the push's second
half, `PushBranchWorkflow` ([releases.md](./releases.md#pushing-from-a-preview)).
`bundle.ts` holds the bundle's types, and `fs-api.ts` runs `fs`'s build
code on the app's Onshape client.

`scripts/featurescripts-bundle.ts` serves `virtual:featurescripts-bundle` to the
build: the branch's name, from `FS_BRANCH` in CI, and the FeatureScripts it
changed since its merge-base with staging. Each carries its `contentHash` at the
merge-base. On staging and main it carries every FeatureScript. It also
carries the commit, and the records of the part sets and FeatureScripts the
branch changed, from `scripts/branch-records.ts`.
The part sets' source files are carried once each, in `sourceFiles`. The
backend tests get a bundle with nothing in it, and build their own.

`src/frontend/features/environments/components/environment-menu.tsx` is the
navbar's build menu, and the picker on staging.
`src/frontend/features/environments/components/push-featurescripts.tsx`
is its **Push FeatureScripts**.

```ts
function EnvironmentMenu(): ReactNode;
function startPushFeatureScripts(launchQuery: string): Promise<void>;
```

`scripts/environments/restore-staging-local.sh` copies staging's D1 into local
D1, as a new Preview's is.

## Storage

| Store                                                      | Where                                                       | Holds                                                                                          | Lifetime                      |
| ---------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------- |
| `preview-code` (`kvStore`)                                 | Staging's KV                                                | A grant and the staging session it's for                                                       | 60 s, spent once              |
| `preview-handle` (`kvStore`)                               | Staging's KV                                                | The same, by handle                                                                            | 8 hours                       |
| `session` (`kvStore`)                                      | A Preview's KV                                              | An access token, the handle as `stagingHandle`, and a copy of the FeatureScript document       | 30 days                       |
| `step:*`, `events`, `meta`                                 | `PreviewWorkflowRunner` storage                             | One Workflow instance's step results, queued events and status                                 | The Preview's life            |
| A Preview's D1, KV, R2                                     | The account, one set per Preview                            | `previewResources(name)`, made by `cloudflare.ts`; the D1 starts as a copy of staging's        | Until the pull request closes |
| Staging's `BLOB` and `PARTS`                               | Bound in each Preview as `STAGING_BLOB` and `STAGING_PARTS` | Staging's thumbnails, search indexes and render sources, read for a key the Preview's own lack | Staging's                     |
| `preview_settings` (D1, `features/environments/schema.ts`) | Staging's D1                                                | Each user's FeatureScript document                                                             | Until changed                 |
| `live-previews` (`kvStore`)                                | Staging's KV                                                | The open pull requests with a live Preview                                                     | 60 s                          |
| `__Host-frc-design-app-preview`                            | Staging's cookie                                            | The Preview this browser's panel opens                                                         | 30 days                       |

Each deployment's vars say which it is: `ENVIRONMENT` (`staging`,
`production` or `preview`) and, in a Preview, `PREVIEW_NAME`.

## Flows

### Opening a Preview

1. Onshape opens staging's `/init`. With a Preview chosen in this browser,
   staging redirects to that Preview's `/init` with the same query.
2. The Preview has no session, so its `/auth/sign-in` redirects to staging's
   `/auth/connect`, naming itself and the path to return to.
3. Staging signs the user in itself if needed, through its own OAuth callback.
   It refuses any Preview but the chosen one.
4. Staging mints a one-time code for a `PreviewGrant`: the user, the Preview,
   and the user's FeatureScript document. It redirects to the Preview's
   `/auth/staging` with the code.
5. The Preview posts the code to staging's `/api/preview-auth/exchange`. It
   gets a handle and the staging session's access token, and keeps both in
   its session, the handle as `stagingHandle`.

### A Preview's Onshape call

1. The Preview calls Onshape directly with its access token, as production
   does.
2. When the token has expired, or Onshape answers 401, `tokenFromStaging`
   posts the handle to staging's `/api/preview-auth/token`.
3. Staging resolves the handle, refreshes its session's token if it has less
   than 5 minutes left, and answers the access token and its expiry.

An expired handle answers 401. The Preview's request then fails as signed out,
and its sign-in goes through staging's `/auth/connect` again, which mints
another.

### A pull request's Preview

CI is split in two, so the pull request's code never runs where the
Cloudflare token can be read.

1. `preview-build.yml` runs on the pull request, with no environment and no
   secrets. It runs `npm ci` and `npm run build`, with `FS_BRANCH` naming the
   branch for the FeatureScripts bundle.
2. It uploads the built Worker, its assets and `drizzle/` as the `preview`
   artifact, and the pull request's number as `pull-request`.
3. When it finishes, `preview.yml` runs on `workflow_run`, from the default
   branch. `pull-request.ts` checks the number with GitHub: this repository's
   pull request, still open, at the commit that was built.
4. Its deploy job runs in the `pr` environment. It checks out the default
   branch for its scripts and `wrangler`, and runs nothing from the artifact.
5. `cloudflare.ts provision` makes the Preview's D1, KV and R2 if they're new:
   its `BLOB`, and its parts cache, `PARTS`. A D1 holding no group is
   deleted and made again.
6. `preview-config.ts` writes the whole `wrangler.preview.jsonc` itself: the
   artifact's bundle as `main` with `no_bundle`, its assets, no Workflows, and
   a `previews` block pointing at this Preview's resources. The artifact's own
   wrangler config is never read. It also sets a random `RENDER_TICKET_SECRET`
   for this deploy, and uploads OpenCascade's WebAssembly to the parts cache,
   for the browser's renderer.
7. A new D1 gets a copy of staging's: `wrangler d1 export` of staging's, run
   into the new one, then `strip-staging.sql`. That deletes staging's
   webhooks and `preview_settings`. If the copy fails, the job deletes the new
   D1, KV and R2, so the next deploy copies afresh.
8. The artifact's migrations are applied. They reach only this Preview's D1.
9. `wrangler preview` deploys the bundle as `pr-<number>`, and the job posts
   its url on the pull request.

A later deploy keeps the Preview's D1 once it holds a group; only a new one
is copied.

### A Preview's buckets

A Preview's D1 names staging's thumbnails, search indexes and render sources,
which its own buckets don't hold.

1. `preview-config.ts` binds staging's `BLOB` and `PARTS` in every Preview, as
   `STAGING_BLOB` and `STAGING_PARTS`.
2. The Worker's entry and `PreviewWorkflowRunner` wrap the Preview's `BLOB` and
   `PARTS` with `withStagingReads`.
3. A `get` or `head` reads the Preview's own bucket, then staging's for a key
   it lacks.
4. Every `put`, `delete` and `list` is the Preview's own bucket's.

### Cleaning up Previews

`preview-cleanup.yml` runs when a pull request into the default branch
closes, and daily. It runs from the default branch, and checks out nothing of
the pull request's. GitHub blocks `pull_request_target` in a public
repository unless an Actions event policy allows it, so the repository's
policy allows it for this workflow.

1. `cloudflare.ts stale` lists every Preview with a D1, KV namespace or bucket
   in the account, and the repository's open pull requests. Each Preview whose
   pull request isn't open is stale.
2. For each, the job empties its buckets through its teardown route, then
   deletes the Preview with `wrangler preview delete`.
3. `cloudflare.ts teardown` deletes its D1, KV and buckets. A bucket still
   holding objects is set to expire them after a day, and a later run deletes
   it.

### A Preview's Workflows

A Preview's Workflow binding would run the base Worker's code, so
`withPreviewWorkflows` swaps each for `previewWorkflowBinding`. It also binds
`PUSH_BRANCH_WORKFLOW`, which only a Preview has.

1. `create` starts a `PreviewWorkflowRunner` named for the instance, which
   sets an alarm.
2. Each alarm replays the Workflow's `run` through `runOnce`. A finished
   `step.do` returns its stored result.
3. A step that has to wait (a sleep, a retry, an event not yet sent) suspends
   the run. The runner sets an alarm for when it can go on.
4. `sendEvent` queues the event and wakes a waiting run at once.

### The picker

1. The navbar names the build, **Staging** or **PR #n**, in a menu.
   Production has none.
2. On staging, opening it lists staging and the live Previews under **Open in
   this panel**. A Preview is live when its pull request is open on this
   repository and its `/api/environment` answers as a Preview.
3. Choosing one sets this browser's choice and reopens the panel through
   `/init`.
4. A Preview's menu has **Back to staging**, which clears the choice. Staging's
   menu then offers the other builds.
5. When `/init` finds the chosen pull request closed, it drops the choice and
   opens staging.

### The FeatureScript document

1. Settings' **Testing** section holds the **FeatureScript document**, by url
   or id, on staging and in a Preview. It needs an Onshape session
   (`requireOnshapeSessionMiddleware`); without one it offers **Sign in**.
2. **Create document** makes an empty private document in the user's account,
   named "FRCDesign FeatureScripts (<name>)", and chooses it. In a Preview it
   is made with the Preview's own access token.
3. **Save** and **Create document** confirm in a toast.
4. Staging keeps the choice in `preview_settings`, by user, and puts it in
   each grant.
5. A Preview reads the copy in its session. It saves through staging's
   `/api/preview-auth/settings` with its handle, then updates that copy.

### Push FeatureScripts

1. In a pull request's Preview, the build menu's **Push FeatureScripts** first
   asks `push-target` whether the user can edit their FeatureScript document.
   Signed out, it offers **Sign in**. If they chose none, or can't edit it, it
   offers **Open settings**, which opens **Testing**. The backend counts as
   none. Any other failure is a "Failed to push FeatureScripts" toast.
2. `pushFeatureScripts` lists the main workspace's tabs, and pairs every
   FeatureScript and image in the code folder with the tab of its file name
   (`pairTabs`).
3. For each file the branch changed, it compares Onshape's copy (O), without
   its push record, with the file (L) and the file at the merge-base (B), as
   [`fs push` does](../featurescripts/fs-cli.md#how-conflicts-are-detected):
    - O equals L: unchanged;
    - O's record names this branch and matches O: overwritten;
    - O equals B: overwritten;
    - anything else: a conflict, "edited in Onshape" or "last pushed from"
      another branch.
4. With any conflict, nothing is written. The button lists them with their
   reasons and asks; **Overwrite** pushes again with them allowed.
   O's imports read as paths through every paired tab, so a file importing
   one the branch didn't change compares as git's.
5. It creates a tab for each file without one, then writes the files in
   import order. Each import names its tab's current version, the waves
   before included. Each write ends with the push record: this branch and the
   file's hash.

6. When the branch changed a part set or a FeatureScript, it starts `PushBranchWorkflow`. The button follows it
   in a toast until it builds the sets, stores their records and places them
   ([releases.md](./releases.md#pushing-from-a-preview)).

It deletes nothing. After the merge, `onshape.yml` runs
`fs push` on staging. That pairs each new tab with its file by name, commits
its element id, and deletes the tabs of deleted files.

### Emulating Onshape

1. Settings' **Testing** section offers **Emulate Onshape**, Part Studio or
   Assembly, to anyone outside Onshape where `/api/environment` says
   `emulatesOnshape`: staging, every Preview and development.
2. Choosing one opens the panel as if Onshape had launched it in that tab of
   the emulated document (`toEmulatedLaunch`). A real launch always wins.
   Every query is asked again.
3. Every API call then carries `EMULATION_HEADER`. Outside production, a
   caller with it and no Onshape session is sessionless (`isSessionless`):
   signed in as one fixed fake user, at user access, with a client that sends
   nothing.
4. Every Onshape call passes `OnshapeApi._call` or `OnshapeApi.send`. Outside
   production the Worker's entry sets `EmulatedOnshape`, which takes each call
   whose path, query or body names an emulated id (`EMULATED_ID_PREFIX`).
5. It routes the call to its function in `endpoints.ts`, which builds
   Onshape's response from the model. A tab or document the model lacks
   answers 404.
6. A write, such as an insert, a fasten, a version or a webhook, answers as
   Onshape would and changes nothing.
7. A call no function covers is a handled error naming the endpoint, "Emulated
   Onshape has no answer for GET /drawings/d/:id/…", so a gap shows.

A signed-in caller keeps their own session while emulating. A sessionless
caller's calls to anything but the emulated documents fail as Onshape's 401.

In development, `FORCE_SIGNED_IN` makes every caller sessionless, emulating or
not, so the pages run on the emulated document with no Onshape session.

### Testing

Beside **Emulate Onshape**, the **Testing** section holds:

- **Add links**, while emulating: `POST /api/workspace-links/emulated` links
  the emulated robot to its parent and child, leaving a link already there.
  The links are real rows, shared by everyone on that deployment. Unlinking
  both in the Version Manager brings back its welcome page.
- **Add example** under **Group folders**, in a Preview or development:
  `POST /api/emulated-folder-group/library/:libraryId` writes a made-up group
  shown by folder into the library shown, once, and opens it
  (`addEmulatedFolderGroup`). Its tabs sit in folders and at the top level, so
  the group page shows both. Its document is emulated and holds none of its
  tabs, so nothing loads it: a reload of it fails, and flags it
  `LOAD_FAILED`.
- **Show again** for the splash screen (`showSplashScreenAgain`, `components/splash-screen-again.ts`). It opens
  until closed, whatever this user has seen; a new screen shown once adds its
  own row.
- **FeatureScript document**, on staging and in a Preview
  ([above](#the-featurescript-document)).

## User-facing strings

[environments.md](../strings/environments.md).

## Invariants

- Production shows no build menu; staging and every Preview do.
- A Preview's name is `pr-<number>`, and its origin is
  `previewOrigin(name)`. Nothing else is taken as a Preview's origin.

- No refresh token or OAuth client secret is ever sent to a Preview. It gets
  access tokens alone, from staging, and only while its handle lasts.
  Every non-production sign-in finishes on staging.
- Production never offers Emulate Onshape or Testing, and never answers a
  call from the emulated document: its Worker sets no `EmulatedOnshape`.
  Elsewhere an emulated call never reaches Onshape.
- Production signs no caller in without an Onshape session. Elsewhere a
  sessionless caller sends nothing to Onshape, and is refused what needs a
  session (`requireOnshapeSessionMiddleware`).
- Staging mints a code only for the Preview this browser's picker chose.
- A code is spent once, by the Preview it names.

- A Preview writes only its own D1, KV and R2. No two Previews bind the same
  one. It reads staging's buckets, and never writes them.
- A new Preview's D1 is staging's, less its webhooks and `preview_settings`.
- A Preview whose pull request isn't open is deleted by the next cleanup, at
  most a day later.
- Only jobs running from the default branch can read the Cloudflare token: the
  `pr` environment's deployment branches are the default branch alone.
- No job that holds the token runs code from a pull request. It uploads the
  pull request's bundle and applies its migrations to that Preview's D1.
- A Preview's bindings come from `preview-config.ts`, never from the build.
- Forks get no Preview: every Preview job checks the head repository.
- In a Preview, every Workflow binding runs in `PreviewWorkflowRunner`.
- A `step.do` that finished never runs again in the same instance.

- Push FeatureScripts writes only to the main workspace of the user's
  FeatureScript document. With none chosen, it writes nothing, and never
  the backend.
- It resolves every import, of studios the branch changed or not, to the tab
  `pairTabs` pairs it with.
- It overwrites a studio only when Onshape's copy is this branch's last push or
  what the branch started from, or the user says so.
- Every studio it writes ends with a push record in the same call.
- It never deletes a tab. It versions only the user's own document.
- The picker's choice is per person and per browser; a closed pull request's
  choice is dropped at the next `/init`. No choice leaves the panel on a build
  that isn't there.

## Failure and recovery

| What                                                                        | What happens                                                                                | Put right by                                                                      |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A handle expires                                                            | Staging's token route answers 401; the Preview signs in again through staging               | Open the panel again                                                              |
| The staging session can't refresh                                           | Staging's token route fails with a 401                                                      | Sign in on staging again                                                          |
| Staging is down                                                             | A Preview can't sign in, refresh once its token expires, or save its FeatureScript document | Wait for staging                                                                  |
| GitHub rate-limits the picker's listing                                     | The menu says "GitHub rate limit reached"; `/init` keeps the choice                         | Set `GITHUB_TOKEN` on staging                                                     |
| A file imports a tab its document lacks                                     | The push fails naming it                                                                    | Push it with `fs push NAME --to` that document                                    |
| A Preview's step fails past its retries                                     | The instance is `errored`, as a Workflow's would be                                         | Fix the step; start another                                                       |
| Copying staging's D1 fails                                                  | The deploy fails, and deletes the new D1, KV and R2                                         | Run the deploy again                                                              |
| A closed pull request's cleanup didn't run                                  | Its Preview stays up until the daily cleanup                                                | Nothing; or run Preview cleanup                                                   |
| GitHub blocks the close's run: no event policy allows `pull_request_target` | The run ends in a startup failure; the daily cleanup deletes the Preview                    | Allow `pull_request_target` for `preview-cleanup.yml` in the Actions event policy |
| A Preview's bucket won't empty                                              | Cleanup sets its objects to expire after a day                                              | Nothing; a later cleanup deletes it                                               |
| A thumbnail or search index named by the copied D1 is gone from staging     | The Preview shows it missing                                                                | Reload the group in the Preview                                                   |

## Decisions

- **The picker is the navbar's menu, not a page.** It sits beside the app's
  own controls, in the same UI. A Preview can't list the builds, which needs
  staging's cookies, so its menu goes back to staging instead.
- **Only a Preview that answers is offered.** A choice of a Preview that
  isn't up sends every launch of the panel to nothing, with no menu to leave by.
- **No workspace per pull request.** As with git branches, two pull requests
  shouldn't change one studio at once; the push record catches it.
- **Conflicts are decided from a record in Onshape, not git history.** Every
  push ends a studio with its branch and hash, in the same call, so it costs
  nothing and can't race. Push FeatureScripts and `fs push` read the same
  record, so they agree. Studios with no record conflict until a push writes
  one.
- **Push FeatureScripts records no analytics.** It's a contributor's tool in
  Previews, which have no event log.
- **Push FeatureScripts writes in a request, and builds in a Workflow.** A
  pull request changes a few studios; a first push to an empty document
  creates every tab and may need several presses. Building a part set takes
  many calls, so it runs in a Workflow after the write.
- **One Cloudflare account, with CI split in two.** The pull request's code
  is built where no secret is readable. Only jobs from the default branch
  hold the token, and they run nothing from the pull request. A second
  account would add setup without protecting more.
- **A new Preview copies staging's D1.** It then shows what staging shows,
  with no Onshape calls and no one building it by hand. The export blocks
  staging's D1 for its length, once per new pull request, which a test
  environment can take. Copying at deploy keeps the copy current and needs no
  archive.
- **The copy keeps staging's users, favorites, recents and analytics.**
  Staging holds contributors' test data, and a person sees their own in a
  Preview. Only staging's webhooks and `preview_settings` go: the webhooks
  are registered to staging with its tokens, and staging grants each Preview
  session its FeatureScript document.
- **A Preview reads staging's buckets; it doesn't copy them.** Copying every
  thumbnail would slow each deploy by the bucket's size. Reads fall through
  per key, and writes stay in the Preview's own buckets. The Preview binds no
  renderer Container, so its browsers render what neither bucket holds.
- **Cleanup sweeps the account.** GitHub runs no `pull_request` workflow for a
  pull request with a merge conflict, closing included. A sweep of what the
  account holds, against the open pull requests, also catches a failed or
  missed run. The daily run covers pull requests into other branches, which
  the `pr` environment refuses.
- **The workers.dev subdomain is a staging var,** `WORKERS_SUBDOMAIN`. Staging
  and the deploy job both need it, and the dashboard is its only source.
- **Workflows run in a Durable Object in Previews.** Cloudflare doesn't make
  Workflows per Preview yet; its docs say it's planned. The runner goes then.
- **The Preview upkeep routes need no secret.** A Preview holds disposable
  test data, and its route only empties its own buckets.

- **Staging hands Previews access tokens; it doesn't proxy their calls.** The
  pull requests are this repository's own, from people with write access, and
  the app holds no financial or personal data worth stealing. So a Preview
  acts as its signed-in user while they use it, as production does. Keeping
  the refresh token and client secret on staging stops it keeping access after.
  Limits on what a Preview may ask of Onshape can be added on staging later.
- **Emulation over a real demo document.** A document someone keeps in
  Onshape only shows its reads, and needs recording again when the app asks
  for something new. A generated one shows writes too, changes with the code,
  and spends no Onshape calls. A new endpoint is a function in `endpoints.ts`.
- **Signed out, an emulated launch is a fake user.** Anybody can try the
  guarded pages on staging or a Preview without an Onshape account. The fake
  user can only reach the emulated documents and the app's own storage, which
  outside production is test data.
- **The FeatureScript document is set where it's used.** A Preview can't read
  staging's cookies, so it saves through its handle, as it gets tokens. One
  setting serves every Preview, since staging grants it to each.
- **Add links writes real link rows.** The Version Manager then runs
  unchanged, and unlinking returns its welcome page with no switch of its own.
- **The emulator is answered in `OnshapeApi`,** below every route and
  Workflow, so a page needs no change to run on it. The client holds only the
  hook; the Worker's entry sets it, so production's never does.

- **Previews are named by pull request number,** not branch. A number needs
  no escaping into a hostname, and survives a branch rename.
