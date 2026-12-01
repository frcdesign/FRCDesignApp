# Environments

**Last reviewed:** 2026-11-30

## Purpose

Where the app runs besides production, and how a pull request is tried in
Onshape without giving its code anything worth stealing.

- **Production** (`app.frcdesign.org`) deploys from `main`.
- **Staging** (`staging.frcdesign.org`) deploys from `staging`, holds every
  non-production Onshape token, and is what the panel opens by default.
- **Previews** are Worker Previews of one base Worker in a separate Cloudflare
  account: one per pull request from this repository, and one for the seed.
- **Development** is `npm run dev`.

It is not a way to try a fork's pull request: forks get no Preview.

The owner's one-time setup is [staging-runbook.md](../staging-runbook.md).

## Code map

`src/backend/features/environments/environment.ts`

```ts
function toEnvironmentKind(value: string | undefined): EnvironmentKind;

enum EnvironmentKind {
    PRODUCTION = "production",
    /** staging.frcdesign.org: the picker, and the backend holding every non-production token. */
    STAGING = "staging",
    /** One Worker Preview: a pull request's, or the seed's. */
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
function prNumberOf(name: PreviewName): number | undefined;

/** `pr-<number>` for a pull request's Preview, or the seed's. */
type PreviewName = `pr-${number}` | typeof SEED_PREVIEW;
```

`src/backend/features/environments/routes.ts`

```text
GET /api/environment
```

`src/backend/features/environments/contract.ts`

```ts
/** GET /api/environment: which deployment this is, for the banner and demo mode. */
interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A Preview's pull request; undefined for the seed's Preview. */
    pr?: {
        number: number;
        url: string;
    };
    /** In a pull request's Preview, once every `DEMO_*` id is set. */
    demo?: DemoDocument;
}

/** A real document the panel can open in outside Onshape; staging's proxy refuses every write to it. */
interface DemoDocument {
    documentId: string;
    workspaceId: string;
    partStudioId: string;
    assemblyId: string;
}
```

`src/frontend/lib/onshape-emulation.ts` holds `useDeploymentDemo`, which
`useEnvironmentInfo` keeps current. `toEmulatedLaunch` opens the demo
document's tabs when there is one.

`src/frontend/lib/onshape-params.ts`

```ts
/** Why an action that writes is off: the panel is in the demo document. */
function useDemoReadOnly(): string | undefined;
```

`src/backend/features/proxy/routes.ts`

```text
GET  /auth/connect?preview=&redirectUrl=   staging: signs the chosen Preview in as this user
GET  /auth/staging?code=&redirectUrl=      a Preview: trades staging's code for a handle
POST /api/proxy/exchange                   staging: a code for a handle, server to server
ANY  /api/proxy/onshape/api/...            staging: a Preview's Onshape call, as its user
```

`src/backend/features/proxy/rules.ts`

```ts
function checkProxyCall(
    call: ProxyCall,
    grant: ProxyGrant,
    readOnlyDocumentId?: string
): ProxyVerdict;

/** What a handle was granted for: one user, one Preview. */
interface ProxyGrant {
    userId: string;
    preview: PreviewName;
    /** The document the panel was opened in, which it may write to. */
    documentId?: string;
    /** The user's FeatureScript document, which Push FeatureScripts writes to. */
    featureScriptDocumentId?: string;
    /** When set, the only documents it may read: the seed's grant. */
    readDocumentIds?: string[];
}

interface ProxyCall {
    method: string;
    /** Onshape's API path, with or without its `/api/v<n>` prefix. */
    path: string;
    /** The body asks Onshape to store a result in the document, as a translation can. */
    storesInDocument?: boolean;
}

type ProxyVerdict = { allowed: true } | { allowed: false; reason: string };
```

`src/backend/features/proxy/grants.ts`

```ts
function mintCode(kv: KVNamespace, stored: StoredGrant): Promise<string>;
function exchangeCode(
    kv: KVNamespace,
    code: string,
    preview: string
): Promise<ProxyHandle | undefined>;
function resolveHandle(
    kv: KVNamespace,
    handle: string
): Promise<StoredGrant | undefined>;
```

`src/backend/features/proxy/proxy-api.ts`

```ts
/** A Preview's Onshape client: every call goes to staging's proxy with the handle. */
class ProxyApi extends OAuthApi {}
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

`src/backend/features/environments/preview-routes.ts`

```text
POST /api/preview/restore-seed?cursor=   a Preview: copies a page of the seed's thumbnails in
POST /api/preview/teardown               a Preview: empties a page of its bucket
GET  /api/seed/status                    the seed's Preview: how far the build has got
POST /api/seed/build                     the seed's Preview, the owner: loads seed.toml's groups
POST /api/seed/finalize                  the seed's Preview, the owner: strips people's data, adds made-up usage
POST /api/seed/archive?cursor=           the seed's Preview, the owner: copies a page of thumbnails to the archive
```

`src/backend/features/environments/seed.ts`

```ts
function startSeedBuild(
    env: AppBindings,
    manifest: Manifest,
    ownerSessionId: string
): Promise<void>;
function getSeedStatus(env: AppBindings): Promise<SeedStatus>;
function finalizeSeed(
    env: AppBindings,
    pins: ManifestGroup[],
    now?: number
): Promise<SeedFinalized>;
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
```

`scripts/environments/cloudflare.ts` makes and deletes a Preview's D1, KV and R2.
`scripts/environments/preview-config.ts` writes its wrangler configs.

`src/backend/features/environments/picker-routes.ts`

```text
GET  /api/environments              staging: the live Previews, this browser's choice, the settings
POST /api/environments/choice       staging: which build this browser's panel opens
PUT  /api/environments/settings     staging: the FeatureScript document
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

interface PreviewSettings {
    /** The document Push FeatureScripts writes to. */
    featureScriptDocumentId: string;
    /** It's fs.toml's backend document, chosen by nobody. */
    isBackendDocument: boolean;
}

/** GET /api/environments */
interface EnvironmentList {
    previews: LivePreview[];
    /** The Preview this browser opens; undefined for staging. */
    chosen?: PreviewName;
    /** The seed's Preview is offered to the owner alone. */
    canOpenSeed: boolean;
    settings: PreviewSettings;
}
```

`src/backend/features/featurescript-push/routes.ts`

```text
GET  /api/featurescripts/push-target   a Preview: the FeatureScript document, and whether the user can edit it
POST /api/featurescripts/push-branch   a Preview: Push FeatureScripts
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
}
```

`scripts/featurescripts-bundle.ts` serves `virtual:featurescripts-bundle` to the
build: the branch's name, from `FS_BRANCH` in CI, and the FeatureScripts it
changed since its merge-base with staging. Each carries its `contentHash` at the
merge-base. On staging and main it carries every FeatureScript.

`src/frontend/routes/_pages/environments.tsx` is the picker;
`src/frontend/features/environments/components/push-featurescripts-button.tsx`
is the button.

`src/frontend/features/environments/components/environment-banner.tsx`

```ts
function EnvironmentBanner(): ReactNode;
```

The seed's tooling:

- `seed.toml` lists the test documents the seed loads, by fs.toml's names.
- `scripts/environments/seed-manifest.ts` resolves it to document ids.
- `src/backend/features/environments/synthetic-analytics.ts` makes up 90 days
  of usage for the seed's dashboard.
- `scripts/environments/match-staging-groups.ts` gives staging production's
  groups, unloaded, as SQL.
- `scripts/environments/restore-seed-local.sh` restores the seed into local D1.

## Storage

| Store                                                      | Where                              | Holds                                                            | Lifetime                      |
| ---------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------- | ----------------------------- |
| `proxy-code` (`kvStore`)                                   | Staging's KV                       | A grant and the staging session it's for                         | 60 s, spent once              |
| `proxy-handle` (`kvStore`)                                 | Staging's KV                       | The same, by handle                                              | 8 hours                       |
| `session` (`kvStore`)                                      | A Preview's KV                     | The handle as `accessToken`, with `proxied: true`                | 30 days                       |
| `seed-state` (`kvStore`)                                   | The seed Preview's KV              | Whether the seed is finalized and archived                       | Until the next build          |
| `step:*`, `events`, `meta`                                 | `PreviewWorkflowRunner` storage    | One Workflow instance's step results, queued events and status   | The Preview's life            |
| A Preview's D1, KV, R2                                     | The account, one set per Preview   | `previewResources(name)`, made by `cloudflare.ts`                | Until the pull request closes |
| The seed archive                                           | The account, `SEED_ARCHIVE_BUCKET` | `d1.sql`, and thumbnails under `blob/`                           | Until the next Rebuild seed   |
| `preview_settings` (D1, `features/environments/schema.ts`) | Staging's D1                       | Each user's FeatureScript document; none is the backend document | Until changed                 |
| `live-previews` (`kvStore`)                                | Staging's KV                       | The open pull requests with a live Preview                       | 60 s                          |
| `__Host-frc-design-app-preview`                            | Staging's cookie                   | The Preview this browser's panel opens                           | 30 days                       |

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
4. Staging mints a one-time code for a `ProxyGrant`: the user, the Preview,
   and the document the launch named. It redirects to the Preview's
   `/auth/staging` with the code.
5. The Preview posts the code to staging's `/api/proxy/exchange` and gets a
   handle, which it keeps as its session's `accessToken`.

### A Preview's Onshape call

1. `ProxyApi` sends the call to staging's `/api/proxy/onshape/...`, with the
   handle as its bearer token.
2. Staging resolves the handle, and checks the call with `checkProxyCall`.
3. A refused call answers 403 with the reason, and never reaches Onshape.
4. An allowed one is sent with the staging session's token, refreshed there.
   Onshape's status, body and rate-limit headers go back as they came.

An expired handle answers 401. The Preview's session then ends, and the
panel's next open mints another through staging.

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
   its `BLOB`, and its parts cache, `PARTS`.
6. `preview-config.ts` writes the whole `wrangler.preview.jsonc` itself: the
   artifact's bundle as `main` with `no_bundle`, its assets, no Workflows, and
   a `previews` block pointing at this Preview's resources. The artifact's own
   wrangler config is never read. It also sets a random `RENDER_TICKET_SECRET`
   for this deploy, and uploads OpenCascade's WebAssembly to the parts cache,
   for the browser's renderer.
7. A new D1 gets the seed's `d1.sql`. Then the artifact's migrations are
   applied; they reach only this Preview's D1.
8. `wrangler preview` deploys the bundle as `pr-<number>`, and the job posts
   its url on the pull request.
9. A new Preview copies the seed's thumbnails in, a page per call.

`preview-closed.yml` is trusted the same way: on `workflow_run` of the build's
close event, from the default branch. It empties the bucket, deletes the
Preview, then its D1, KV and R2.

### A Preview's Workflows

A Preview's Workflow binding would run the base Worker's code, so
`withPreviewWorkflows` swaps each of the five for `previewWorkflowBinding`.

1. `create` starts a `PreviewWorkflowRunner` named for the instance, which
   sets an alarm.
2. Each alarm replays the Workflow's `run` through `runOnce`. A finished
   `step.do` returns its stored result.
3. A step that has to wait (a sleep, a retry, an event not yet sent) suspends
   the run. The runner sets an alarm for when it can go on.
4. `sendEvent` queues the event and wakes a waiting run at once.

### The seed

1. The owner runs **Rebuild seed** on `staging`. It makes the seed Preview's
   resources afresh and deploys it.
2. The owner picks **Seed** in staging's picker. Staging grants the seed
   Preview the owner's session, reading `seedDocumentIds()` alone.
3. On the seed Preview's `/seed` page, **Build seed** loads `seed.toml`'s
   groups, forced, as the owner.
4. **Finish and archive** finalizes the seed and copies its thumbnails to the
   archive. That marks it `archived`.
5. Rebuild seed sees `archived`, exports the D1 and puts it in the archive as
   `d1.sql`.

### The picker

1. Staging's banner links **Switch** to `/environments`, keeping the launch.
2. The picker lists staging, the live Previews, and **Seed** for the owner.
   A Preview is live when its pull request is open on this repository and its
   `/api/environment` answers as a Preview.
3. Choosing one sets this browser's choice and reopens the panel through
   `/init`.
4. A Preview's banner has **Back to staging**, which clears the choice.
5. When `/init` finds the chosen pull request closed, it drops the choice and
   opens staging.

The picker's **Settings** hold the **FeatureScript document**, by url or id.
Staging keeps it in `preview_settings` and puts it in each grant, so the proxy
lets Push FeatureScripts write there.

### Push FeatureScripts

1. In a pull request's Preview, the banner's **Push FeatureScripts** first asks
   `push-target` whether the user can edit their FeatureScript document. If not,
   it offers the picker's settings.
2. `pushFeatureScripts` lists the main workspace's tabs. Each file the branch
   changed is paired with the tab of its file name.
3. For each paired file, it compares Onshape's copy (O), without its push
   record, with the file (L) and the file at the merge-base (B), as
   [`fs push` does](../featurescripts/fs-cli.md#how-conflicts-are-detected):
    - O equals L: unchanged;
    - O's record names this branch and matches O: overwritten;
    - O equals B: overwritten;
    - anything else: a conflict, "edited in Onshape" or "last pushed from"
      another branch.
4. With any conflict, nothing is written. The button lists them with their
   reasons and asks; **Overwrite** pushes again with them allowed.
5. It creates a tab for each file without one, then writes the files in
   import order. Each wave imports the versions the waves before it made.
   Each write ends with the push record: this branch and the file's hash.

It deletes nothing and commits nothing. After the merge, `onshape.yml` runs
`fs push` on staging. That pairs each new tab with its file by name, commits
its element id, and deletes the tabs of deleted files.

### Demo mode

1. A pull request's Preview sends `demo` from its `DEMO_*` vars.
2. Settings' **Demo document** offers it to anyone signed in outside Onshape.
3. Choosing **Part Studio** or **Assembly** opens the panel as if Onshape had
   launched it in that tab. Reads reach Onshape for real.
4. While the panel is in the demo document, each write action is disabled,
   with "The demo document is read-only" as its reason.
5. A write that gets past the client is refused by the proxy, with the same
   reason.

## User-facing strings

[environments.md](../strings/environments.md).

## Invariants

- Production shows no banner; staging and every Preview do.
- A Preview's name is `pr-<number>` or `seed`, and its origin is
  `previewOrigin(name)`. Nothing else is taken as a Preview's origin.

- No Onshape token, refresh token or OAuth secret is ever sent to a Preview.
  Every non-production sign-in finishes on staging.
- A Preview's call reaches Onshape only through `checkProxyCall`:
    - reads are allowed;
    - writes only to the grant's `documentId` and `featureScriptDocumentId`;
    - never deleting a document, tab or workspace;
    - never sharing, permissions, teams, webhooks or the account;
    - never a write to `DEMO_DOCUMENT_ID`.
- Demo mode is offered only in a pull request's Preview, where the proxy
  guards it. The client only explains the guard.
- Staging mints a code only for the Preview this browser's picker chose.
- A code is spent once, by the Preview it names.

- A Preview's D1, KV and R2 are its own. No two Previews bind the same one,
  but for the read-only seed archive.
- Only jobs running from the default branch can read the Cloudflare token: the
  `pr` environment's deployment branches are the default branch alone.
- No job that holds the token runs code from a pull request. It uploads the
  pull request's bundle and applies its migrations to that Preview's D1.
- A Preview's bindings come from `preview-config.ts`, never from the build.
- Forks get no Preview: every Preview job checks the head repository.
- In a Preview, every Workflow binding runs in `PreviewWorkflowRunner`.
- A `step.do` that finished never runs again in the same instance.
- The seed's grant reads only `seed.toml`'s documents, and is the owner's alone.

- Push FeatureScripts writes only to the main workspace of the user's
  FeatureScript document, through the proxy.
- It overwrites a studio only when Onshape's copy is this branch's last push or
  what the branch started from, or the user says so.
- Every studio it writes ends with a push record in the same call.
- It never deletes a tab and never commits.
- The picker's choice is per person and per browser; a closed pull request's
  choice is dropped at the next `/init`.

## Failure and recovery

| What                                    | What happens                                                | Put right by                                   |
| --------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| A handle expires                        | The proxy answers 401; the Preview signs out                | Open the panel again                           |
| The staging session can't refresh       | The proxy's call fails with a 401                           | Sign in on staging again                       |
| A call breaks a rule                    | 403 with the reason, logged on staging                      | Change the call, or the rules                  |
| GitHub refuses the picker's listing     | The picker fails to load; `/init` keeps the choice          | Set `GITHUB_TOKEN` on staging                  |
| A file imports a tab its document lacks | The push fails naming it                                    | Push it with `fs push NAME --to` that document |
| A Preview's step fails past its retries | The instance is `errored`, as a Workflow's would be         | Fix the step; start another                    |
| Rebuild seed waits forever              | The job times out after four hours                          | Build and finish the seed, then run it again   |
| A Preview's bucket won't empty          | `preview-closed.yml` goes on, and the bucket's delete fails | Empty and delete it by hand                    |

## Decisions

- **No workspace per pull request.** As with git branches, two pull requests
  shouldn't change one studio at once; the push record catches it.
- **Conflicts are decided from a record in Onshape, not git history.** Every
  push ends a studio with its branch and hash, in the same call, so it costs
  nothing and can't race. Push FeatureScripts and `fs push` read the same
  record, so they agree. Studios with no record conflict until a push writes
  one.
- **Push FeatureScripts records no analytics.** It's a contributor's tool in
  Previews, which have no event log.
- **Push FeatureScripts runs in a request, not a Workflow.** A pull request
  changes a few studios; a first push to an empty document creates every tab
  and may need several presses.
- **One Cloudflare account, with CI split in two.** The pull request's code
  is built where no secret is readable. Only a `workflow_run` job from the
  default branch holds the token, and it runs nothing from the build. A second
  account would add setup without protecting more.
- **A Preview's parts cache is its own, and starts empty.** It binds no
  renderer Container, so its browsers render what it shows and fill it. A
  staging copy would need staging's bucket bound to CI.
- **The workers.dev subdomain is a staging var,** `WORKERS_SUBDOMAIN`. Staging
  and the deploy job both need it, and the dashboard is its only source.
- **Workflows run in a Durable Object in Previews.** Cloudflare doesn't make
  Workflows per Preview yet; its docs say it's planned. The runner goes then.
- **The Preview upkeep routes need no secret.** A Preview holds disposable
  test data, and its routes only copy in the seed or empty its own bucket.
- **The seed loads through staging's proxy,** as the owner, read-only. No
  token is handed to CI.

- **Staging enforces the limits, not Onshape.** Onshape's OAuth scopes cover
  the whole account, so no token can be narrowed to one document.
- **The demo document's guard is in the proxy,** where a pull request's code
  can't remove it.
- **A Preview names its demo document in its own vars.** The client needs the
  workspace and tab ids too, and a Preview's `/api/environment` asks nothing
  of staging.
- **A launch's `documentId` is trusted for the grant.** Staging can't tell a
  launch from Onshape from a crafted link, but only the picker's choice gets a
  grant at all.

- **Previews are named by pull request number,** not branch. A number needs
  no escaping into a hostname, and survives a branch rename.
