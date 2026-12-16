# Platform

## Purpose

The plumbing every feature shares: how the server calls Onshape, how failures
travel from Onshape to the user, every retry and timeout in one place, the
concurrency limits, toasts, pushes, and HTTP caching. Feature documents name
their Onshape calls and link here for how those calls behave.

## Code map

| Path                                              | Role                                                                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `src/backend/lib/onshape/client.ts`               | `OnshapeApi`, `OAuthApi`, `ApiKeyApi`; `OnshapeApiError`, `OnshapeRateLimitError`, `OnshapeTimeoutError`                                |
| `src/backend/lib/onshape/retry.ts`                | `retryInsert`, `INSERT_RETRY`: an insert's timeout, calling again on a 5xx, and wording a timeout                                       |
| `src/backend/lib/onshape/endpoints/`              | One wrapper per Onshape endpoint, grouped by Onshape's API category                                                                     |
| `src/backend/lib/onshape/pin.ts`                  | `pinElement`: what pins an element's content, for keying a cache of Onshape's answers                                                   |
| `src/backend/lib/kv-store.ts`                     | `kvStore`; `putQuietly`, a cache write whose failure is a later miss                                                                    |
| `src/backend/lib/api-error.ts`                    | `ApiError` and its four kinds; the body every failed `/api` response carries                                                            |
| `src/backend/lib/errors.ts`                       | `errorHandler`: turns any thrown error into that body and a status                                                                      |
| `src/backend/lib/error-text.ts`                   | `describeError`: an error's message and its causes', as one line for a log                                                              |
| `src/backend/lib/onshape/failures.ts`             | `onshapeStatus`, `isTransient`, `isRateLimited`; `OnshapeFailure` and `describeOnshapeFailure`: one wording per status                  |
| `src/backend/lib/workflow-steps.ts`               | `failFastOnLongLimits`, `isLongRateLimit`: a step fails at once on a rate limit too long to sleep through                               |
| `src/backend/lib/run-failures.ts`                 | `runFailures`: a background run's failures worded at the step and read back at the report                                               |
| `src/backend/features/load/steps.ts`              | Workflow retry policies for Onshape and thumbnail steps                                                                                 |
| `src/backend/features/load/context.ts`            | The load's limiters                                                                                                                     |
| `src/backend/lib/cache.ts`                        | `CachePolicy`, `cacheMiddleware`, `setCache`                                                                                            |
| `src/backend/lib/assets.ts`                       | `serveAsset`: a build file cached for a year, or a 404 nothing caches                                                                   |
| `src/backend/features/push/`                      | `ClientRelay` Durable Object, message contract, `notify.ts` senders                                                                     |
| `src/frontend/lib/api-client.ts`                  | `apiGet`, `apiPost`, `apiDelete`, `loadImage`; appends `?v=` for cached reads                                                           |
| `src/frontend/lib/versions.ts`                    | `getVersionsQuery`, `ensureVersions`: every cache version in one query; `setLibraryVersion` and `setFeatureScriptsVersion` apply a push |
| `src/frontend/lib/errors.ts`                      | `AppError`, `handleAppError`, `getAppErrorHandler`                                                                                      |
| `src/frontend/lib/rate-limit-holds.ts`            | `HoldScope`, `unlessHeld`, `useRateLimitHold`: a feature stops calling after a 429 until its wait is over                               |
| `src/frontend/lib/stale-build.ts`                 | `reloadOnStaleBuild`: reloads a tab whose build a deploy removed; `isFailedChunkLoad`                                                   |
| `src/frontend/lib/notifications.tsx`              | `showLoadingToast`, `showSuccessToast`, `showInfoToast`, `showErrorToast`                                                               |
| `src/frontend/lib/query-client.ts`                | TanStack Query defaults, including retry                                                                                                |
| `src/frontend/lib/push-socket.ts`, `push-sync.ts` | The client's WebSocket, and applying pushes to the cache                                                                                |

## Calling Onshape

Every call goes through `OnshapeApi._call` to
`https://cad.onshape.com/api/v17{path}`:

- **Auth.** `OAuthApi` sends `Authorization: Bearer <access token>`. On a 401 it
  calls its refresh callback once, which exchanges the refresh token, saves the
  new tokens to the session before returning, and repeats the request once. A
  second 401 is thrown. `ApiKeyApi` signs with an HMAC for scripts.
- **Timeout.** Each request aborts after 60 s (`REQUEST_TIMEOUT_MS`), well under
  a workflow step's 10-minute limit, so a hung call fails the step and it
  retries. A caller may set its own with `timeoutMs`, as an insert does. The
  abort throws `OnshapeTimeoutError`, whose message says how long it waited.
- **Query.** Built by `toQueryString` (`src/backend/lib/query-params.ts`),
  which spells a space `%20`: Onshape reads a `+` literally, and a
  configuration sent with one (`0.1524+m`) is ignored without an error.
- **Headers.** JSON in and out; images are fetched with `Accept: */*`, since
  under `image/*` a thumbnail still rendering answers 406 rather than 404.
- **Errors.** Any non-2xx throws `OnshapeApiError` with the status and the
  response text. A 429 throws `OnshapeRateLimitError` carrying `Retry-After`
  (60 s when absent), and spells it into the message, since a Workflow rebuilds
  errors and only the message survives; `readRetryAfterSeconds` in
  `failures.ts` reads it back.
- **No retry in the client.** A request is tried once (plus the 401 refresh). Retrying
  belongs to the caller: a workflow step's policy, `retryInsert` around an
  insert, or the user.

Which calls each flow makes is listed in that flow's document.

## Errors, end to end

A route throws; `errorHandler` answers with `{ kind, message }` and a status:

| Thrown                           | Kind               | Status   | Message the user sees                                                      |
| -------------------------------- | ------------------ | -------- | -------------------------------------------------------------------------- |
| `handledError(message, status)`  | `handled`          | as given | `message`                                                                  |
| `signInRequiredError(message)`   | `sign-in-required` | 401      | `message`, with a **Sign in** button                                       |
| `forbiddenError(message)`        | `forbidden`        | 403      | `message`                                                                  |
| `internalError(message, status)` | `internal`         | as given | The caller's default wording; `message` is logged                          |
| `OnshapeRateLimitError`          | `handled`          | 429      | `rateLimitedMessage(retryAfterSeconds)`; the body has `retryAfterSeconds`  |
| `OnshapeApiError` 401            | `sign-in-required` | 401      | `OnshapeFailure.SIGN_IN_EXPIRED`                                           |
| `OnshapeApiError` 403            | `forbidden`        | 403      | `OnshapeFailure.FORBIDDEN`                                                 |
| Any other `OnshapeApiError`      | `internal`         | 502      | Default wording; logged                                                    |
| `OnshapeTimeoutError`            | `internal`         | 504      | Default wording; logged. An insert's is `handled`, worded by `retryInsert` |
| A validator's `HTTPException`    | `internal`         | its own  | Default wording; logged                                                    |
| Anything else                    | `internal`         | 500      | Default wording; logged                                                    |

A logged error's body also carries an `errorId`: the request's Ray ID (`cf-ray`),
or a random id where there is none, as in tests and local dev. It is logged as
`Server error <errorId>: <describeError(error)>` beside the error itself, so a
report quoting it ([feedback.md](./feedback.md)) finds the message, its causes
and the stack in Workers Logs. The message is spelled into the line because
Workers Logs keeps an `Error` argument's stack frames and drops its
`Name: message` line, and never shows its `cause`: a failed query is a Drizzle
error whose cause is D1's. `runInBackground` and `retryInsert` log the same
way.

An Onshape refusal the user is told about in our own words (401, 403, 429) is
logged as a warning, `Onshape refused <method> <path> (<errorId>): <Onshape's message>`,
since Onshape's reason appears nowhere else; its body carries that `errorId`
too, so a report finds the line. A 429's message names the Onshape call and
its `Retry-After` and `x-rate-limit-remaining` headers as sent, and the client
also logs every 429 as `Onshape 429 on <method> <endpoint>` with those as
fields (`onshapeEndpoint` has ids as `:id`), routes and workflows alike, so
Workers Logs can group them by endpoint.

On the client, `apiGet`/`apiPost`/`apiDelete` throw an `AppError` holding that
body and the request that failed (`FailedRequest`: method, path without the
query, status). A
mutation's `onError` is `getAppErrorHandler(defaultMessage, toastId)`, which
shows the body's message for `handled` and `forbidden`, adds a **Sign in**
action for `sign-in-required`, and shows `defaultMessage` for `internal` or any
non-`AppError`. Every toast but sign-in's carries a **Report** button
(`showReportableErrorToast`), which opens a report holding what was shown and
the error behind it, `internal` message included; a failed load shown as
`SectionError` or `PageError` says "If the problem persists, send a report."
beside **Send a report**. See [feedback.md](./feedback.md). Images use
`loadImage`, which throws `ImageLoadError` with only the status.

A tab opened two deploys back fails its next lazy import, since only the
previous release's chunks are kept. Vite reports that as `vite:preloadError`, and
`reloadOnStaleBuild` reloads the tab to fetch the new build, at most once in
10 s (`sessionStorage`). A chunk still missing after the reload reaches the
crash page, which `isFailedChunkLoad` turns into "Failed to load the app." with
a Reload button. A dropped connection fails an import the same way, though the
chunk is there.

A background run (the version manager's, Auto Assembly's) has no response to
carry a body, so each feature makes a `runFailures(marker)`. A step that fails
leaves with `word(message)`, the message being `describeOnshapeFailure` with
the feature's own words for a refusal, or the feature's wording for the step;
the report reads it back with `describe`, which falls back to what the status
says and then to `UNEXPECTED_FAILURE`.

| `OnshapeFailure`  | Message                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `SIGN_IN_EXPIRED` | "Your Onshape sign-in expired. Sign in again, then try again."                                                                       |
| `FORBIDDEN`       | "Onshape rejected the operation. Make sure you have access to this document and you're signed in to the correct Onshape enterprise." |
| `RATE_LIMITED`    | "Onshape is limiting requests. Try again later." (a 429 whose wait is unknown)                                                       |
| `UNAVAILABLE`     | "Onshape is having problems. Try again shortly." (5xx)                                                                               |
| `NO_ANSWER`       | "Onshape stopped responding. Try again shortly." (no response)                                                                       |

A 429 whose wait is known says it instead, `rateLimitedMessage`: "Onshape is
limiting requests. Try again in {wait}." `describeWait` rounds the wait as
people say it: "about a minute", "about 5 minutes", "about an hour", "about 23
hours", "about 3 days".

`UNEXPECTED_FAILURE` (`src/backend/lib/api-error.ts`): "Something went wrong.
If it keeps happening, send a report."

## Rate limits

Onshape limits each user per endpoint. Running out locks them out of that
endpoint for about a day ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)), so a
429 is a bug in how much we call, not a hiccup to retry through:

- **Cache what's read.** A read on a path someone repeats is cached in KV by
  what pins it (`pinElement`), so it never goes stale and needs no
  invalidation. [auto-assembly.md](./auto-assembly.md#caching-onshapes-answers)
  covers the assembly and scan caches, and [fasten.md](./fasten.md) the insert
  location's.
- **Say the real wait.** The 429's body carries `retryAfterSeconds`, and its
  message says the wait (`rateLimitedMessage`). `fromApiErrorBody` reads it
  back on the client.
- **Stop calling.** A feature's calls go through `unlessHeld` with its
  `HoldScope`: Auto Assembly's check, prepare and run; inserting; the insert
  location. A 429 holds that scope alone until its wait is over, since other
  endpoints still answer. A held call fails at once with the wait, without a
  request, and `useRateLimitHold` gives the wait to show. Holds are kept in
  `localStorage` (`rateLimitHolds`), so they outlast the panel reopening, and
  they are per browser.
- **Don't sleep through a lockout.** A Workflow step retrying after a
  `Retry-After` of over 10 minutes (`isLongRateLimit`) would hold its run a
  day. The library reload, thumbnail render and Version Manager workflows
  wrap their steps in `failFastOnLongLimits`, which fails such a step at once,
  its message whole, so the run's report says the wait. Auto Assembly's
  `runTask` does the same for its own steps.

## Retries and timeouts

| Where                           | Setting                            | Policy                                                                                     |
| ------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Any Onshape request             | `REQUEST_TIMEOUT_MS`               | Aborts after 60 s                                                                          |
| An insert's Onshape call        | `INSERT_RETRY`                     | Aborts after 60 s; 1 retry after 1 s on a 5xx, none on a timeout, a 4xx or a 429           |
| An insert after a disconnect    | `finishEvenIfDisconnected`         | Keeps running up to 30 s past the client leaving, so Onshape's insert is still recorded    |
| Steps calling Onshape           | `ONSHAPE_STEP_RETRIES`             | 1 retry after 2 s; a 429 waits its `Retry-After` plus 0–20 s of jitter, up to 10 min       |
| Load thumbnail steps            | `THUMBNAIL_RETRIES`                | 3 retries after 10, 20, 40 s; a 429 as above                                               |
| Configuration renders           | `RENDER_RETRIES`                   | 30 retries every 2 s; a 429 waits its `Retry-After` plus jitter, up to 10 min              |
| A longer `Retry-After`          | `failFastOnLongLimits`             | No retry: the step fails at once, saying the wait                                          |
| A reload waiting its turn       | `TURN_INTERVAL`                    | Checks the library again every 30 s                                                        |
| Client queries                  | `queryClient` default              | 2 retries after 1 and 2 s, none for an `AppError` that isn't `internal`; sent even offline |
| After a 429, on the client      | `unlessHeld`                       | That feature sends nothing until the `Retry-After` is over                                 |
| The cache versions              | `VERSIONS_RETRIES`                 | 5 retries after 1, 2, 4, 8 and 16 s, none for an `AppError` that isn't `internal`          |
| D1 reads                        | D1's own                           | D1 retries a read-only query twice on a retryable error; the app adds none                 |
| Stored thumbnails on the client | `STORED_RETRIES`                   | 1 retry                                                                                    |
| Waiting on a render             | `RENDER_TIMEOUT_MS`                | Gives up after 60 s without the image                                                      |
| Push socket                     | `FIRST_RETRY_MS` → `LAST_RETRY_MS` | Reconnects after 1 s, doubling to 30 s                                                     |

Workflows multiply a retry's delay by its backoff curve, so every policy returns
its own delay from a function and sets `backoff: "constant"`.

## Concurrency

| Limit                   | Value           | Bounds                                                             |
| ----------------------- | --------------- | ------------------------------------------------------------------ |
| `LOAD_CONCURRENCY`      | 30              | A reload's insertables probed at once, across all its groups       |
| `THUMBNAIL_CONCURRENCY` | 10              | A reload's thumbnail steps at once; a slot is held through retries |
| `BATCH_SIZE` (records)  | 20              | Configurations probed per workflow step                            |
| Reloads                 | one per library | `library-reload` in KV; another waits its turn                     |
| Renders                 | one per key     | The instance id is derived from the render's key                   |

## Toasts

Mantine notifications, bottom-centre, at most 3 on screen, closing after 4 s
unless told otherwise (`__root.tsx`). `showToast` keeps the ids of the toasts
it has open, and a second call with a live id **updates** that toast in place,
which is how a loading toast turns into its result.

| Kind    | Colour        | Closes                 | Used for                                            |
| ------- | ------------- | ---------------------- | --------------------------------------------------- |
| Loading | blue, spinner | Never, no close button | Work the user is waiting on; always given an id     |
| Success | green         | 4 s                    | The same id, when the work lands                    |
| Info    | blue          | 4 s, or as given       | Background work started; tips                       |
| Error   | red           | 8 s, with **Report**   | Through `handleAppError`, on the loading toast's id |

The flows that use them:

| Action                        | Toast id                                                           | While                                                         | Then                                                            |
| ----------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------- |
| Insert                        | per insertable                                                     | "Inserting {name}...", after 15 s "Still inserting {name}. …" | "Successfully inserted {name}." (and "…created a Fasten mate.") |
| Add document                  | `add-group`                                                        | "Adding document..."                                          | "Added {name}."                                                 |
| Reload thumbnail              | `reload-thumbnail`                                                 | "Reloading thumbnail..."                                      | "Thumbnail reloaded."                                           |
| Update references             | `update-references`                                                | "Updating references..."                                      | "Updated references."                                           |
| Show or hide elements         | `set-visibility`                                                   | "Showing/Hiding part(s)..."                                   | "Part(s) shown/hidden."                                         |
| Toggle insert and fasten      | per insertable                                                     | loading                                                       | success                                                         |
| Save indexing changes         | per insertable                                                     | info: "Reindexing part..."                                    | "Successfully indexed part."                                    |
| Set or refresh the admin team | none                                                               | —                                                             | "Admin team set/refreshed: {n} members."                        |
| Reload documents / approve    | none                                                               | —                                                             | info: "Reloading {n} documents..."                              |
| Save favorite configuration   | none                                                               | —                                                             | "Favorite default configuration set."                           |
| Link a document               | none                                                               | —                                                             | "Successfully linked {document} - {workspace}."                 |
| Link all suggested parents    | none                                                               | —                                                             | "Linked {count} documents."                                     |
| Refresh the Version Manager   | none                                                               | the button's spinner                                          | "Refreshed linked documents."                                   |
| Tips                          | `thumbnail-wait-tip`, `fasten-circular-edges-tip`, sign-in preview | —                                                             | info, 8 s                                                       |

Loading toasts are for work the user watches; background work gets an info
toast and then shows its progress where it happens (a group's spinner, a job
status). A mutation that fails shows its error on the same id, replacing the
loading toast.

## Pushes

One `ClientRelay` Durable Object holds every client's WebSocket
(`GET /api/push?library=<id>`), hibernating so idle sockets cost nothing, and
tags each with the library it shows.

| Message          | Sent by                                              | To                       | The client                                                     |
| ---------------- | ---------------------------------------------------- | ------------------------ | -------------------------------------------------------------- |
| `jobs`           | A reload asked for, claiming, progressing, finishing | That library's sockets   | Sets the job status query (editors only)                       |
| `library`        | A load that wrote, a shell group, an admin team sync | That library's sockets   | Sets the library's new cache version, and refreshes the rest   |
| `thumbnail`      | Each stored render size                              | Every socket             | Refetches rows that missed that render; wakes a waiting render |
| `version-job`    | A push or pull starting, and the workflow ending it  | That workspace's sockets | Sets the run's status query                                    |
| `assembly-job`   | A fastener run starting, each step, and its end      | That workspace's sockets | Refetches the run's status, if it's this page's assembly       |
| `featurescripts` | A FeatureScript's record stored                      | Every socket             | Sets the FeatureScripts' new cache version                     |

A socket is tagged with the library it shows and, where Onshape launched the app
in one, the workspace it was launched in — which is what a `version-job` or `assembly-job` reaches.

A push says only what changed, and a `library` or `featurescripts` push
carries the new cache version, which `/versions` gives anyone. The client
refetches the rest under its own access, so nothing private travels over it.

A pushed version only moves forward, so pushes arriving out of order are
harmless. While `/versions` is being fetched, a push refetches it instead,
since the fetch in flight could land older.

A failed send is logged, not thrown. A client that reconnects refreshes the
library and refetches `/versions`, since pushes during the outage are lost.

## Caching

- **Versioned reads** (`library-data`, `search-db`, `build-status`,
  `configuration`, health, `featurescripts`, `auto-assembly/parts`) carry
  `?v=`, and `cacheMiddleware(PUBLIC_CACHE)` answers
  `public, max-age=31536000, immutable`, refusing a request without `v`. Only a
  success is cached; an error answers `private, no-store`.
- **The versions.** `GET /api/versions` answers every library's cache version
  and the FeatureScripts', `private, no-store`. Every versioned read waits on
  it, so the client fetches it once, not one version per area.
  `GET /api/library-version/library/:libraryId` answers one library's, for
  the `fs` tooling and the FeatureScript table generators.
- **Workers Caching** (`cache.enabled` in `wrangler.jsonc`) stores a `public`
  response at Cloudflare's edge, so one user's fetch of a new version serves
  everyone after. Its key is the path and query string and the Worker version,
  never `Cookie` or another header. So a `PUBLIC_CACHE` route must answer
  everyone the same. Nothing is purged: a new version is a new url.
- **Stored thumbnails** are immutable by their url (`v` is the microversion); a
  miss is `no-store`.
- **Everything else** from `/api` is `private, no-store`.
- **The bundle.** Vite names every file under `/assets/` by a hash of its
  contents, in base36. The Worker serves `/assets/*` (`serveAsset`) and
  answers a file it finds `public, max-age=31536000, immutable`, so a second
  visit asks for none of them. A file the deploy lacks is a `no-store` 404. `index.html`, which names them, keeps Cloudflare's default
  `max-age=0, must-revalidate`, so a deploy is picked up on the next load.
  Each deploy also carries the previous release's `/assets/` files; see
  **Decisions**.
- On the client, `useRefreshLibrary` invalidates the library's unversioned
  queries, and sets the version a push carried or else refetches `/versions`.
  A versioned query's old url is left alone, since refetching it would restore
  the old state.

## Failure and recovery

| Failure                               | Result                                                                               | Recovery                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| D1 reads failing for under 30 s       | The library route waits on `/versions`' retries; other queries show their own error  | The versions' retries outlast it, and the library loads |
| D1 reads failing for longer than that | The library route's loader throws, and the root error component shows the crash page | Reloading the panel once D1 answers                     |

## Invariants

- The Onshape client never retries on its own; the caller's policy decides.
- Every retry policy honours a 429's `Retry-After`.
- A failed `/api` response always carries `{ kind, message }`, and only
  `handled`, `forbidden` and `sign-in-required` messages reach the user verbatim.
- A cached `/api` url always includes its version.
- A `PUBLIC_CACHE` route answers every caller the same: the edge keys it by url
  alone.
- A client's cache versions never move back.
- A url under `/assets/` is never answered with `index.html`: what is cached
  there for a year is the file it names.
- A push carries no data a viewer isn't already allowed to fetch.

## Decisions

- **Versioned urls and one `/versions`, not ETags or purges.** One small
  uncached read pins every versioned url, which the browser and the edge then
  hold for a year with no revalidating and nothing to purge. ETags would
  revalidate each response, reading its version from D1 each time. Pushes move
  open tabs, but a cold start or a tab that was offline still needs `/versions`.
- **Retries at the step, not the request.** A workflow step's retry is durable
  and visible; a retry inside `fetch` would hide attempts inside one step's
  timeout.
- **One quick retry.** A step's Onshape calls are ones Onshape answers at
  once, waiting on no background work, so a second failure won't be followed
  by a success: one retry two seconds on, then the step fails and says why,
  rather than backing off for minutes. Thumbnails, which Onshape renders in
  the background, keep their own longer policy.
- **An insert waits 60 s and never retries a timeout.** A call Onshape is
  slow to answer can still land (see
  [ONSHAPE.md](../ONSHAPE.md#calling-the-api)), and a retry after 60 s would
  keep someone watching the toast waiting two minutes. A timeout answers
  `handled` 504 with the caller's message (`INSERT_TIMED_OUT` for a part),
  asking for a report if the part doesn't appear; the use goes unrecorded. The
  client's loading toast says Onshape is slow after 15 s (`SLOW_INSERT_MS`), so
  the wait doesn't look stuck. A 5xx is still retried, as nothing says it
  inserted.
- **The versions retry for half a minute; D1 reads aren't retried on
  the server.** The library route awaits the version, so its failure is the
  crash page, where any other query's is one section's error. D1 already
  retries a read twice, so a read that still fails is an outage longer than a
  request should wait: the client's backoff spans it without holding a Worker
  open.
- **Hashed bundle files are cached for a year, and a deploy keeps the last
  release's.** A file's name changes with its contents, so a cached one is
  never out of date. A tab opened before a deploy still lazy-loads the old
  build's chunks, so `.github/workflows/deploy.yml` ships the previous
  release's `/assets/` beside the new ones, as Cloudflare advises for version
  skew; it carries them in the Actions cache, saved only after a deploy
  succeeds. A tab two releases old, or one whose release's cache GitHub has
  evicted (seven days unused), still misses, and `reloadOnStaleBuild` reloads
  it.
- **The Worker serves `/assets/*`.** `run_worker_first` is a list, which turns
  off Cloudflare's navigation-only SPA fallback, so a missing asset would get
  `index.html` with a 200. A chunk asked for while a deploy rolls out can miss,
  and the edge and the browser cached that HTML as the chunk for a year.
  `serveAsset` turns the fallback into a `no-store` 404, which
  `reloadOnStaleBuild` recovers from. It runs before the middleware, so a chunk
  costs no auth lookup. Hashes are base36 since browsers still hold that HTML
  under base64 chunk names.
- **Client queries ignore the browser's online flag.** TanStack Query's
  default `networkMode` pauses every fetch from an `offline` event until an
  `online` one. A browser can report offline while requests still go through,
  and a paused fetch a route loader awaits leaves the page spinning until a
  reload. With `networkMode: "always"`, a request
  made offline fails and retries like any other.
- **One push hub.** Pushes are few and small; one instance keeps fan-out simple.
- **Errors by kind, not status.** The client decides wording from `kind`, so a
  status can change without changing what the user reads.

_Last reviewed: 2026-09-28_
