# Platform

## Purpose

The plumbing every feature shares: how the server calls Onshape, how failures
travel from Onshape to the user, every retry and timeout in one place, the
concurrency limits, toasts, pushes, and HTTP caching. Feature documents name
their Onshape calls and link here for how those calls behave.

## Rate limits

Onshape limits each user per endpoint. Running out locks them out of that
endpoint for about a day ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)), so a
429 is a bug in how much we call, not a hiccup to retry through:

- **Cache what's read.** A read on a path someone repeats is cached in KV by
  what pins it (`pinElement`), so it never goes stale and needs no
  invalidation.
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

## Invariants

- The Onshape client never retries on its own; the caller's policy decides.
- Every retry policy honours a 429's `Retry-After`.
- A failed `/api` response always carries `{ kind, message }`, and only
  `handled`, `forbidden` and `sign-in-required` messages reach the user verbatim.
- A cached `/api` url always includes its version.
- An answer that names no `Cache-Control` is sent as `private, no-store`
  (`uncachedUnlessSaid`): Workers Caching keeps one without it for two hours.
- A `PUBLIC_CACHE` route answers every caller the same: the edge keys it by url
  alone.
- A client's cache versions never move back.
- A url under `/assets/` is never answered with `index.html`: what is cached
  there for a year is the file it names.
- A push carries no data a viewer isn't already allowed to fetch.
- **What someone reads as themselves, in Aster and of their own and their teams' parts, is kept for good under a version,
  and only by whoever it's for**, in their own browser. The server says an answer may be kept only if its url has
  the caller's own current version (`keepWhileCurrent`), read before the answer is, so none outlasts its caller's access. A visitor to a shared robot keeps nothing.
- **A version goes up in the same write as what it covers**, by a trigger in D1 and never by a route. Every table that
  these reads come from has its triggers, but for the library's, whose own version is in the url beside it. It goes up to
  the time, as a library's does, so none comes up again after a database is restored. A migration that
  rebuilds a table drops its triggers, so it makes them again.
- Joining or leaving a team, or a new role on it, raises the person's own version as well as the team's.

## Decisions

- **Versioned urls and one `/versions`, not ETags or purges.** One small
  uncached read pins every versioned url, which the browser and the edge then
  hold for a year with no revalidating and nothing to purge. ETags would
  revalidate each response, reading its version from D1 each time. Pushes move
  open tabs, but a cold start or a tab that was offline still needs `/versions`.
- **Cache versions have a scope**: the wiki, the robots shared with everyone, each team and each person
  (`features/cache-versions/`). A team has one version for all it reads in Aster, so a change to one robot has its members
  read again only what their page shows, and nobody has to work out what a change touched. Saved parts and recents have
  one each, a person's and a team's, since every insert raises one and nothing else should be read again for it.
- **Versions are pushed after any write**, whatever raised them, to the sockets of the people they're for. The
  next write sends any that none pushed, such as a nightly job's. They're also read at each visit, on returning to
  the page and once a lost socket is back, and a socket is asked every 30 s whether it's still there.
- **A query's key has no version.** What's shown stays, with what was just added to it, until the next has come.
- **A team's data isn't kept on Cloudflare's edge.** The edge knows a url and not its caller, and an answer there is given
  before the Worker can check who's asking.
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
- **Errors by kind, not status.** The client decides wording from `kind`, so a
  status can change without changing what the user reads.
