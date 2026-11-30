# Environments

## Purpose

Where the app runs besides production, and how a pull request gets a working
copy of it. Production is `app.frcdesign.org`. Staging, behind
`staging.frcdesign.org`, is what `staging` holds, the branch pull requests
merge into. Every same-repo pull request gets its own Worker, with its own
data, so a reviewer can open the change itself.

It is infrastructure, not a feature people use, so it records no analytics.

## Code map

`src/backend/features/environments/names.ts`, a leaf the scripts import:

```ts
function prEnvironmentName(prNumber: number): EnvironmentName;
function environmentResources(name: EnvironmentName): EnvironmentResources;
```

```ts
/** `pr-<number>` for a pull request's environment; `seed` for the one the seed is built in. */
type EnvironmentName = `pr-${number}` | "seed";

/** The names of an environment's Worker and the resources it owns alone. */
interface EnvironmentResources {
    worker: string;
    d1: string;
    kv: string;
    blob: string;
    /** A Workflow's name in this environment, from its name in `wrangler.jsonc`'s top level. */
    workflow: (baseName: string) => string;
    origin: string;
}
```

`src/backend/features/environments/environment.ts`, a leaf:

```ts
function toEnvironmentKind(value: string | undefined): EnvironmentKind;
```

```ts
enum EnvironmentKind {
    PRODUCTION = "production",
    /** The default build behind staging.frcdesign.org, and the selector and OAuth broker. */
    STAGING = "staging",
    /** One pull request's own Worker. */
    PR = "pr",
    /** Where the PR environments' seed is built. */
    SEED = "seed",
    /** `npm run dev`. */
    DEVELOPMENT = "development"
}
```

`src/backend/features/environments/ci-auth.ts`:

```ts
const requireCiMiddleware: MiddlewareHandler<AppContextEnv>;
```

`src/backend/features/environments/teardown.ts`:

```ts
function tearDown(env: AppBindings): Promise<TeardownResult>;
function emptyBucketPage(bucket: R2Bucket): Promise<boolean>;
```

```ts
interface TeardownResult {
    /** Webhooks unregistered from Onshape. */
    unregistered: number;
    /** Webhooks left for Onshape to drop once their deliveries fail. */
    abandoned: number;
    /** False while the bucket still holds objects; CI calls again. */
    emptied: boolean;
}
```

`src/backend/features/auth/broker.ts`, the OAuth broker:

```ts
function usesBroker(environment: string | undefined): boolean;
function oauthRedirectUri(
    environment: string | undefined,
    appUrl: string
): string;
function makeState(random: string, origin?: string): string;
function stateOrigin(state: string | undefined): string | undefined;
function decideCallback(query: URLSearchParams, appUrl: string): BrokerDecision;
function isBrokeredOrigin(origin: string, brokerOrigin: string): boolean; // names.ts
```

```ts
type BrokerDecision =
    /** This environment started the sign-in: finish it here. */
    | { action: "finish" }
    /** Another of ours did: send the callback's query on to it. */
    | { action: "forward"; url: string }
    /** The state names an origin that isn't ours. */
    | { action: "refuse"; origin: string };
```

`src/backend/features/environments/owner-token.ts`:

```ts
function getOwnerToken(env: AppBindings): Promise<OwnerToken | undefined>;
```

```ts
interface OwnerToken {
    accessToken: string;
    /** Epoch ms. */
    expiresAt: number;
}
```

`src/backend/features/environments/registry.ts` and `choice.ts`, staging's
selector:

```ts
function registerEnvironment(
    kv: KVNamespace,
    environment: PrEnvironment
): Promise<void>;
function unregisterEnvironment(
    kv: KVNamespace,
    prNumber: number
): Promise<void>;
function listEnvironments(kv: KVNamespace): Promise<PrEnvironment[]>;
function setChosenEnvironment(c: AppContext, prNumber: number | null): void;
function chosenInitUrl(c: AppContext): Promise<string | undefined>;
```

`src/backend/features/environments/contract.ts`, a leaf:

```ts
/** One pull request's environment, as CI registers it on staging. */
type PrEnvironment = {
    number: number;
    title: string;
    branch: string;
    /** The commit deployed. */
    commit: string;
    /** The PR Worker's origin. */
    url: string;
    /** Its backend workspace in Onshape, once it has one. */
    backendWorkspaceUrl?: string;
    /** Epoch ms, when CI last registered it. */
    updatedAt: number;
};

interface EnvironmentList {
    environments: PrEnvironment[];
    /** The pull request this browser opens; undefined for staging itself. */
    chosen?: number;
}

/** GET /api/environment: which deployment this is, for the banner and demo mode. */
interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A PR environment's pull request. */
    pr?: { number: number; url: string; backendWorkspaceUrl?: string };
    /** Staging's selector, from any environment that has one. */
    selectorUrl?: string;
}
```

`src/backend/features/environments/routes.ts`:

```text
GET    /api/environment
GET    /api/environments                 staging; signed in
POST   /api/environments/choice          staging; signed in
PUT    /api/ci/environments/:number      staging; CI
DELETE /api/ci/environments/:number      staging; CI
POST   /api/ci/onshape-token             staging; CI
POST   /api/ci/teardown                  a PR or seed environment; CI
POST   /api/ci/seed/build                the seed environment; CI
GET    /api/ci/seed/status               the seed environment; CI
POST   /api/ci/seed/finalize             the seed environment; CI
POST   /api/ci/seed/archive/clear        the seed environment; CI
POST   /api/ci/seed/archive              the seed environment; CI
POST   /api/ci/seed/restore              a PR environment; CI
```

The frontend: `src/frontend/features/environments/queries.ts`,
`components/environment-banner.tsx` (`EnvironmentBanner`, above the navbar),
and the selector page, `src/frontend/routes/_pages/environments.tsx`.

`scripts/environments/wrangler-env.ts` (run by CI):

```ts
function addEnvironment(
    config: WranglerConfig,
    options: EnvironmentOptions
): WranglerConfig;
```

`scripts/environments/cloudflare.ts` (run by CI):

```ts
function provision(
    cloudflare: Cloudflare,
    name: EnvironmentName
): Promise<Provisioned>;
function teardown(
    cloudflare: Cloudflare,
    name: EnvironmentName,
    workflowNames?: string[]
): Promise<string[]>;
function prsWithWorkers(cloudflare: Cloudflare): Promise<number[]>;
```

`fs/src/cli/pr-workspace.ts`, a pull request's backend workspace
([fs-cli.md](../featurescripts/fs-cli.md#branches)):

```ts
function prWorkspaceName(prNumber: number, branch: string): string;
function ensurePrWorkspace(
    remote: Remote,
    config: Config,
    prNumber: number,
    branch: string
): Promise<{ workspace: RemoteWorkspace; created: boolean }>;
function deletePrWorkspaces(
    remote: Remote,
    config: Config,
    prNumber: number
): Promise<string[]>;
function checkVersionable(config: Config, instance: InstancePath): void;
function guardVersions(remote: Remote, config: Config): Remote;
```

`scripts/environments/onshape-token.sh` writes the owner's token from staging
as `ONSHAPE_ACCESS_TOKEN`, for `fs`.

`src/backend/features/environments/seed.ts` and `synthetic-analytics.ts`, the
seed:

```ts
function startSeedBuild(env: AppBindings, input: SeedBuildIn): Promise<void>;
function getSeedStatus(env: AppBindings): Promise<SeedStatus>;
function finalizeSeed(
    env: AppBindings,
    pins: SeedGroup[],
    now?: number
): Promise<SeedFinalized>;
function syntheticEvents(
    parts: SeedPart[],
    now: number,
    featureTypes?: string[]
): LoggedEvent[];
function copyObjectsPage(
    from: R2Bucket,
    to: R2Bucket,
    fromPrefix: string,
    toPrefix: string,
    cursor?: string
): Promise<{ copied: number; cursor?: string }>;
```

```ts
type SeedGroup = {
    libraryId: LibraryId;
    documentId: string;
    /** The version it's pinned to; absent takes the latest, which the build reports. */
    versionId?: string;
};

interface SeedStatus {
    /** A reload is still running or waiting. */
    busy: boolean;
    groups: SeedGroupStatus[];
}
```

`seed.toml` is the manifest, read by `scripts/environments/seed-manifest.ts`
(`readManifest`). `scripts/environments/restore-seed-local.sh` restores the
seed into local D1, and `scripts/environments/match-staging-groups.ts` writes
the SQL giving staging production's groups.

Demo document mode: `src/backend/features/environments/demo.ts`
(`demoDocumentOf`), the guard in `src/backend/lib/onshape/read-only.ts`, and on
the client `useDemoDocument` (`src/frontend/lib/onshape-emulation.ts`) and
`useDemoReadOnly` (`src/frontend/lib/onshape-params.ts`):

```ts
function demoDocumentOf(env: DemoBindings): DemoDocument | undefined;
function setReadOnlyDocument(resolve: () => string | undefined): void;
function refuseReadOnlyWrite(method: string, path: string): void;
function toEmulatedLaunch(
    elementType: ElementType,
    demo?: DemoDocument
): OnshapeLaunch;
function useDemoReadOnly(): string | undefined;
```

```ts
/** Demo document mode's document: a real one, opened as if Onshape launched the app in it, and never written. */
interface DemoDocument {
    documentId: string;
    workspaceId: string;
    partStudioId: string;
    assemblyId: string;
}
```

The workflows: `.github/workflows/ci.yml` calls `pr-environment.yml`;
`pr-closed.yml` and `pr-sweep.yml` call `pr-teardown.yml`;
`rebuild-seed.yml` rebuilds the seed.

## Storage

| Environment | Worker                      | D1                         | KV                      | R2 `BLOB`                    |
| ----------- | --------------------------- | -------------------------- | ----------------------- | ---------------------------- |
| Production  | `frc-design-app-production` | `frc-design-app-prod-db`   | its own                 | `frc-design-app-prod-blob`   |
| Staging     | `frc-design-app-staging`    | `frc-design-app-cert-db`   | dev's id                | `frc-design-app-cert-blob`   |
| PR `<n>`    | `frc-design-app-pr-<n>`     | `frc-design-app-pr-<n>-db` | `frc-design-app-pr-<n>` | `frc-design-app-pr-<n>-blob` |

- Staging keeps the D1 and R2 it had as cert, by id and name.
- A PR environment's Workflows are `<name>-pr-<n>`, from the top level's
  names. Its `ClientRelay` Durable Object comes with its Worker.
- PR environments have no `EVENT_LOG`, as dev hasn't.
- A PR environment lives until its pull request closes. Nothing else expires
  it, but the sweep.

The seed environment, `frc-design-app-seed`, has a D1, KV and bucket of its
own, named as a PR environment's are, and is deleted and made again by each
rebuild. The **seed archive**, the R2 bucket `frc-design-app-seed`, holds the
last good seed: `d1.sql`, its D1 export, and its bucket's objects
(thumbnails, search indexes) under `blob/`. PR and seed environments bind it
as `SEED`; only the seed environment writes it. It is replaced whole by each
rebuild, and kept otherwise.

During a build, the seed's KV holds `session:seed-owner`, the owner's access
token from staging, and the owner's `background-session:` pointing at it.
Finalizing deletes both.

Staging also keeps:

- **KV** `pr-environment:` — by pull request number, the `PrEnvironment` CI
  registered on its last deploy. No expiry: teardown deletes it, and a lost
  one comes back with the next push.
- **Cookie** `__Host-frc-design-app-environment` — the pull request this
  browser's panel opens, for 30 days; partitioned, as the auth cookies are.
- The owner's `background-session:` and `session:` entries
  ([auth.md](./auth.md)), which CI's token is read from.

## Flows

### Configuring a PR environment

`wrangler.jsonc` declares production, staging and dev. A PR environment is
never committed: `wrangler-env.ts` copies staging's env into the checkout's
`wrangler.jsonc` as `pr-<n>`, and CI builds with `CLOUDFLARE_ENV=pr-<n>`.
`addEnvironment`:

1. Points `DB`, `KV` and `BLOB` at the environment's own, by the ids
   `provision` returns.
2. Renames each Workflow `<top-level name>-pr-<n>`.
3. Drops staging's custom domain and its `EVENT_LOG`, and serves it on
   workers.dev.
4. Keeps staging's vars, `NODE_ENV: "production"` among them, and sets
   `APP_URL` to the Worker's origin and `ENVIRONMENT` to `pr`, plus
   `PR_NUMBER` and `PR_URL`.

### A push to a pull request

`ci.yml` runs `npm run check`. Once it passes, for a pull request from this
repository, it calls `pr-environment.yml`, one run at a time per pull request
(`concurrency: pr-environment-<n>`). Its `app` job, in the `pr` GitHub
Environment:

1. Decides whether to deploy, with `deploy.yml`'s `paths-ignore`:
    - no app changes in the whole pull request: no environment;
    - no environment yet, and `MAX_ENVIRONMENTS` (10) Workers already: none
      for now;
    - an environment, and no app changes in this push: it stays as it is.
2. Makes the D1, KV and R2 if they're missing (`provision`).
3. Adds the environment to `wrangler.jsonc`.
4. Applies migrations, builds and deploys.
5. Sets the Worker's secrets: prod's `OAUTH_CLIENT_ID` and
   `OAUTH_CLIENT_SECRET`, and `CI_SECRET`.

6. Registers the environment on staging (`PUT /api/ci/environments/:n`):
   its pull request's title, branch and commit, and its url.

Before the `app` job, the `backend` job, in the same environment:

1. Gets the owner's Onshape token from staging (`onshape-token.sh`).
2. Makes the pull request's workspace in the backend document, if it has
   none (`fs workspace create`), branched from the main workspace's current
   microversion. Its url is the job's output.
3. When the pull request changes FeatureScripts, pushes them there
   (`fs push`, with `FS_BRANCH` naming the branch).

The `app` job runs whether or not the backend job succeeded, and passes the
workspace's url to the environment as `BACKEND_WORKSPACE_URL`, for its banner.

Then the `comment` job posts or updates one comment on the pull request,
found by its `<!-- pr-environment -->` marker, linking the environment and
the backend workspace.

### Closing a pull request

`pr-closed.yml` calls `pr-teardown.yml`, which:

1. Calls the Worker's `POST /api/ci/teardown` until it answers `emptied`.
   `tearDown` unregisters the environment's webhooks under a background
   session, if one works, and deletes a page of its bucket's objects.
2. Takes the environment off staging's selector.
3. Deletes the Worker first, then its Workflows, D1, KV and bucket
   (`teardown`). Each is skipped once gone.

Beside it, the `backend` job deletes the pull request's backend workspace
(`fs workspace delete`), with the owner's token. Then the comment says the
environment is gone.

`pr-sweep.yml` runs daily, lists the PR Workers (`prsWithWorkers`), and tears
down each whose pull request isn't open.

### Backend branches

[fs-cli.md](../featurescripts/fs-cli.md#branches) has the detail:

- A pull request's workspace, `pr-<n> <branch>`, is made when its workflow
  first runs and deleted at teardown.
- CI pushes what the pull request changed there, matched by name.
- On merge, the Onshape workflow pushes `staging` to the main workspace
  before any release, so it holds what `staging` holds.
- Nothing versions a pull request's workspace: `fs` refuses a version of any
  backend workspace but the main one (`guardVersions`).

A PR environment's app doesn't read FeatureScripts from its workspace. Its
FeatureScripts tab loads the frontend document (`FEATURESCRIPTS_DOCUMENT_ID`),
as everywhere; the banner and the comment link the workspace.

### Signing in outside production

Onshape takes only redirect uris registered on the OAuth app beforehand, and a
PR environment's origin is new with each pull request. So staging, PR and seed
environments sign in through prod's OAuth app, with staging's callback
registered on it (`usesBroker`):

1. `/auth/sign-in` names `https://staging.frcdesign.org/auth/callback` as its
   redirect uri (`oauthRedirectUri`), and puts its own origin in the state
   after the random part (`makeState`). The login cookie holds the whole
   state, as always.
2. Onshape returns to staging's callback. `decideCallback` reads the origin
   from the state:
    - none, or staging's own: staging finishes the sign-in itself;
    - staging or a PR Worker's origin (`isBrokeredOrigin`): a 302 sends the
      callback's whole query, code, state and any `error`, on to
      `<origin>/auth/callback`;
    - any other: `/sign-in-error` with `unknown_origin`. Nothing is forwarded.
3. The PR environment's callback checks its login cookie's state as usual,
   and exchanges the code naming the same redirect uri.

Production and dev name their own `APP_URL`, as before, and put no origin in
the state. A session is per origin, so a person signs in once on each PR
environment.

### CI's Onshape token

CI acts on Onshape as the owner, through prod's OAuth app, with no user there:

1. A workflow calls staging's `POST /api/ci/onshape-token` with `CI_SECRET`.
2. `getOwnerToken` reads the owner's latest session
   (`background-session:<OWNER_USER_ID>`), refreshing it first if it would
   expire within 20 minutes, as a request's session refreshes.
3. It answers the access token and its expiry. With no session, or one that
   can't refresh, it answers 409, which fails the workflow saying to sign in
   on staging again, as the owner.

`fs` sends it as a bearer token, read from `ONSHAPE_ACCESS_TOKEN`, in place
of API keys ([fs-cli.md](../featurescripts/fs-cli.md#api-usage)). The
refresh token never leaves staging.

### The selector

1. Staging's banner, and every PR environment's, links to
   `https://staging.frcdesign.org/environments`, carrying the panel's launch
   query (`useLaunchQuery`).
2. The page, for a signed-in caller, lists staging and the registered PR
   environments, newest first.
3. Choosing one sets the choice cookie (`POST /api/environments/choice`), then
   goes to `/init` with the launch query, or, opened outside Onshape, to the
   chosen environment itself.
4. Staging's `/init` sends the panel to the chosen environment's own `/init`,
   with the same query (`chosenInitUrl`), before anything else. A choice
   whose environment is no longer registered is cleared, and staging opens.

A PR environment's banner names its pull request, and links to it and to its
backend workspace.

### Staging's library

Staging keeps every library document production has, loaded and kept current
by the normal flows: reloads, and its own documents' webhooks. It isn't
seeded. `match-staging-groups.ts` writes the SQL giving staging each group
production has and staging lacks, unloaded, with production's names, order,
sorting and **Hold new versions**; it reads no user data. The owner's
**Reload all** on staging then loads them (`docs/staging-runbook.md`).

### The seed

PR environments start from a snapshot of a few test documents, so a deploy
makes no Onshape call for data. `seed.toml` lists them: each a library's
group, named as `fs.toml`'s `[documents]` names it or by url, and pinned to a
version. Its `featurescripts` names the FeatureScripts frontend document.
Every library needs at least one group.

The owner runs **Rebuild seed** (`rebuild-seed.yml`), on `staging`:

1. Checks the manifest (`seed-manifest.ts check`), and stops on a problem,
   such as a library with no group.
2. Deletes the last seed environment, then makes and deploys it again, as a
   PR environment is made.
3. Gets the owner's token from staging, and posts the manifest's groups with
   it (`POST /api/ci/seed/build`). `startSeedBuild` keeps the token as the
   owner's session, adds each group and starts a forced reload of each
   library under it, and loads the FeatureScripts document.
4. Polls `GET /api/ci/seed/status` until no reload is busy.
5. Finalizes it (`finalizeSeed`):
    - compares each loaded version with its pin;
    - unregisters the seed's webhooks, and deletes the session;
    - deletes every webhook row, user, favorite, recent, workspace link and
      rollup;
    - makes the owner each library's only admin, under a placeholder team
      (`SEED_ADMIN_TEAM_ID`);
    - rolls up made-up usage (`syntheticEvents`) with the rollups' own
      `rollupWrites`: 90 days of inserts, downloads, opens, version runs,
      Auto Assembly runs and checks, reports, FeatureScript adds, default
      selections and mass reports, by 24 made-up users, spread over the
      seed's visible parts.
6. Writes a summary of what loaded, and stops if a group failed or loaded
   another version than its pin.
7. Exports the D1 to the archive's `d1.sql`, then replaces the archive's
   `blob/` with the seed's bucket, a page at a time.

A new PR environment (`provision`'s `fresh`) restores it: before migrations,
it executes `d1.sql` on its D1; after deploying, it copies the archive's
`blob/` into its bucket (`POST /api/ci/seed/restore`). The export's
migrations table brings it up to date with the pull request's migrations.

Locally, `restore-seed-local.sh` replaces local D1 with `d1.sql` and applies
migrations. Thumbnails stay in the archive.

### Webhooks in PR environments

Every webhook is registered lazily, by the work that needs it, under that
work's session, at the environment's own `APP_URL`:

- a group's load registers its document's version webhook (`ensureWebhook`);
- setting an admin team registers the team's webhook, under the owner's
  session;
- the Version Manager registers a transient webhook on a linked workspace
  when it's used.

So a PR environment starts with none. The seed has no `onshape_webhooks`
row, since those pointed at the seed environment. A load in a PR environment
registers fresh ones, under whoever ran it, signed in through prod's app.

Work a webhook starts borrows the owner's or an admin's background session
([auth.md](./auth.md)). A PR environment has none until one of them signs in
there, so a delivery before that does nothing. The seed's documents are
pinned and get no new versions, so nothing is lost.

At teardown, `tearDown` unregisters the environment's webhooks under a
background session, if one works. Otherwise Onshape drops them once their
deliveries fail ([ONSHAPE.md](../ONSHAPE.md#webhooks)).

### Demo document mode

A plain browser, outside Onshape, opens the app as if Onshape had launched it
in one real document, for the dashboard, Mass Analysis and the like. It reads
the document from Onshape for real, and never writes to it.

1. The demo document is four vars: `DEMO_DOCUMENT_ID`, `DEMO_WORKSPACE_ID`,
   `DEMO_PART_STUDIO_ID` and `DEMO_ASSEMBLY_ID`, set in dev and staging, and
   copied to PR environments. The owner keeps the document, with at least a
   Part Studio and an Assembly; it may be one of the seed's.
2. `demoDocumentOf` offers it once all four are set, in staging, PR
   environments and dev, and never in production or the seed.
   `GET /api/environment` carries it as `demo`.
3. The settings menu shows **Demo document** to anyone signed in, outside
   Onshape, where it's offered. Picking a Part Studio or Assembly sets the
   tab's emulation, and `toEmulatedLaunch` stands in for a launch at that
   tab's real ids. A real launch always wins. Without a demo document, an
   admin's **Emulate Onshape** uses placeholder ids instead.
4. In the client, `useDemoReadOnly` gives the reason, "The demo document is
   read-only", while the app stands in for a launch in it. Insert, derive,
   Auto Assembly's run and assemble, and the Version Manager's runs stay
   visible, disabled, with it.
5. On the server, every Onshape call passes `refuseReadOnlyWrite` in
   `OnshapeApi._call` (and `send`). A call naming the demo document (`/d/<id>/`)
   that isn't a GET, or a POST on the allowlist (FeatureScript evaluation,
   translations), throws that same reason as a handled error. The Worker's
   entry sets the document from its environment (`setReadOnlyDocument`), so
   routes and Workflows alike are guarded.

Sign-in goes through prod's app, as everywhere. The dashboard needs no
Onshape at all: it reads the seed's made-up usage.

## Invariants

- A fork's pull request never deploys and never sees a secret: every job that
  does checks the head repository is this one.
- Every deployed environment sets `NODE_ENV` to `production`, so
  `FORCE_SIGNED_IN` and `VITE_ACCESS_LEVEL_OVERRIDE` stay off. PR urls are
  public.
- A PR environment binds no resource staging or production writes. It shares
  only `PARTS`, which nothing writes.
- `/api/ci/*` answers only a request carrying `CI_SECRET`, and doesn't exist
  where it's unset.
- Teardown deletes the Worker before its resources.- The seed holds no real person's data: no session, webhook, user, favorite,
  recent, workspace link or real usage. Its usage is made up, by users whose
  ids are never Onshape's.
- The archive holds only a seed that loaded every group at its pin.
- A PR deploy makes no Onshape call for data: it restores the seed.
- Nothing copies production's data to staging but its groups and library
  settings.
- No Onshape call changes the demo document: the guard sits where every
  call passes, and allows only reads.
- Demo document mode is never offered in production.
- Staging's callback forwards a code only to staging itself or a PR Worker's
  origin (`frc-design-app-pr-<n>.frcdesign-org.workers.dev`, https). Production
  and dev never broker.
- A brokered sign-in is finished only by the origin that started it: its login
  cookie holds the state, origin included.
- Nothing versions a pull request's backend workspace.
- A pull request's FeatureScripts reach only its own workspace; only the
  Onshape workflow on `staging` and releases write the main one.
- The owner's refresh token never leaves staging; CI gets only an access
  token.
- Staging's `/init` sends the panel only to a registered environment's url,
  which only CI writes.

## Failure and recovery

| Failure                                                     | Result                                                                                | Recovery                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| A deploy fails partway                                      | The comment says so; what was made stays                                              | Push again: every step finds what's there              |
| `MAX_ENVIRONMENTS` reached                                  | The check runs; no environment                                                        | Push again once another pull request closes            |
| Teardown fails, or a closed event was missed                | The Worker and its resources stay                                                     | `pr-sweep.yml` deletes them, daily or by hand          |
| The owner's staging session can't refresh                   | CI's token request answers 409; the workflow fails saying to sign in on staging again | The owner signs in on staging                          |
| The backend job fails                                       | The comment says the workspace couldn't be made; the app still deploys                | Push again, or rerun the job                           |
| A seed group fails to load, or a pin is behind its document | Rebuild seed stops before the archive; the summary says which                         | Fix the document, or pin the version the summary shows |
| No seed in the archive yet                                  | A new PR environment starts empty, with a warning                                     | Run Rebuild seed                                       |
| A first deploy fails after restoring D1                     | Later pushes find the environment and skip the restore: no thumbnails                 | Close and reopen the pull request                      |
| The owner's token expires mid-build                         | Loads fail; Rebuild seed stops                                                        | Run it again                                           |
| Staging is down                                             | PR environments can't sign in; CI can't get a token or register                       | Wait for staging; push again                           |
| The chosen environment was torn down                        | Staging's `/init` clears the choice and opens staging                                 | Automatic                                              |
| No session works at teardown                                | Webhooks stay registered at the deleted Worker's url                                  | Onshape drops them once deliveries fail                |

## Decisions

- **One Worker per pull request, not Worker Previews.** A Preview's Workflow
  bindings use the existing Workflows, and it gets no copies of its own
  (Cloudflare's `/workers/previews/resources/`, Limitations, read
  2026-11-30). The app runs five Workflows, so a Preview would run staging's
  code against staging's data.
- **The environment is generated, not committed.** Each pull request's names
  and ids are known only once its resources exist, and committing them would
  leave a `wrangler.jsonc` entry per pull request ever opened.
- **A cap of ten.** Each environment is a Worker, five Workflows, a D1, a KV
  namespace and a bucket. Ten bounds them while leaving room for every pull
  request open at once in practice.
- **No app changes, no environment.** A pull request of FeatureScripts alone
  deploys the same app staging runs.

- **Redirect, not proxy.** Staging's `/init` sends the panel to the PR
  Worker's own origin. Its cookies, webhooks (`APP_URL`) and `ClientRelay`
  WebSocket then work as they do anywhere, with no proxy layer to keep
  correct. Signing in once per environment is the cost.
- **The origin rides in the state.** The state is the one value Onshape
  hands back untouched, and the login cookie already binds it to the browser
  that started the sign-in. Staging needs no storage of its own for a sign-in
  in flight.
- **The selector is for anyone signed in.** Editors and up would leave out
  testers and reviewers on no library's team, and PR environments are public
  anyway. The choice only changes the chooser's own panel.
- **Staging shows a banner too.** It is the selector's way in from the panel.
- **CI's token comes from the owner's staging session, not API keys.** Calls
  through the public App Store app don't count toward the annual limits; API
  keys get 2,500 a year on Standard and Free plans.
- **`onshape.yml`'s releases keep their API keys.** A release spends tens of
  calls, a few times a month, well inside the allocation. On the token, every
  release would wait on staging being up and the owner's session refreshing,
  and a release half made is costly to finish by hand.

- **A workspace for every pull request.** It costs one call, made once, and
  gives a pull request somewhere to push the moment it touches a
  FeatureScript.
- **Push what changed since the branch left `staging`.** Every studio would be
  91 calls a push, as the owner, against per-endpoint limits that lock a user
  out for a day. What changed, with what it imports, is what differs from the
  main workspace the pull request's was branched from.
- **A branch with no workspace can't push.** The main workspace mirrors
  `staging`; a push from any branch would leave it holding unmerged work that
  the next merge overwrites. Opening a draft pull request gets a workspace.
- **CI pushes the main workspace on merge.** Releases only push what they
  release, so without it a merged change that no release imports never
  reaches Onshape, and new files never get their tabs.
- **A test release from a pull request's branch versions the main workspace.**
  Nothing versions a pull request's workspace, and a release pushes what it
  releases first, so the version holds the branch's code either way.
- **The PR environment only links its backend workspace.** Its FeatureScripts
  tab reads the frontend document's released FeatureScripts; reading a
  workspace that's never versioned would show code nobody can insert.

- **Pins are checked, not loaded at.** A load always reads a document's
  latest version. Rather than teach loads to read an older one, the build
  compares what loaded with the pin, and stops when they differ: the seed is
  rebuilt the same way, or not at all.
- **Made-up usage goes through `rollupWrites`.** The same writes tracking
  makes, so every dashboard panel reads it as it reads real usage, and a new
  rollup fills itself. Nothing reaches an event log: PR environments have
  none.
- **The seed environment is rebuilt from nothing.** A build never inherits
  the last one's sessions, webhooks or groups.
- **Thumbnails go through the Workers, not CI.** Wrangler has no command to
  copy objects between buckets, and the Workers already bind both.
- **Local restores D1 only.** Thumbnails would take one wrangler call each;
  cards without them still work.
- **Staging matches production's groups by SQL, then loads them itself.**
  Copying production's D1 would copy its users' data too.

- **Demo mode builds on Emulate Onshape.** The pages already guard on a
  launch, and emulation already stands in for one per tab; a real document's
  ids make every read work.
- **The guard is an allowlist of reads.** A call naming the demo document is
  refused unless it's a GET or a known read-only POST, so a new write is
  refused before anyone thinks to list it.
- **Demo mode is for anyone signed in.** A reviewer opens a PR environment
  from its link and reaches it from the settings menu; nothing it allows
  changes anything.

_Last reviewed: 2026-11-30_
