# Thumbnails

## Purpose

Every picture of a part the app shows is served from our own R2 bucket, never
from Onshape per page view: Onshape renders slowly, and each fetch spends the
account's API allocation. There are three kinds:

- **Insertable thumbnails** — an insertable in its default configuration,
  stored by the load.
- **Generated parts' thumbnails** — every configuration of a generated part,
  rendered by the app's own renderer, never Onshape: copied by the load from
  the parts cache, or rendered by the browser on a miss.
- **Group thumbnails** — the document's thumbnail tab, stored by the load. A
  generated studio's tab shows its render instead.
- **Configuration thumbnails** — one configuration of an insertable, rendered on
  demand the first time someone picks it.

## Code map

| Path                                                        | Role                                                                        |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| `src/backend/features/thumbnails/keys.ts`                   | R2 keys and app urls; shared with the client so both build the same url     |
| `src/backend/features/thumbnails/store.ts`                  | `putThumbnail`, `uploadThumbnails` (both sizes of an insertable's default)  |
| `src/backend/features/thumbnails/routes.ts`                 | Serving stored thumbnails, starting a render, **Reload thumbnail**          |
| `src/backend/features/thumbnails/render.ts`                 | `requestRender`: starts one configuration's render, at most once            |
| `src/backend/features/thumbnails/render-workflow.ts`        | `RenderThumbnailWorkflow`: waits out Onshape's render and stores both sizes |
| `src/backend/features/thumbnails/reload.ts`                 | The **Reload thumbnail** action for one insertable or group                 |
| `src/backend/features/thumbnails/reconcile.ts`              | `deleteStaleThumbnails`: removes objects nothing points at                  |
| `src/backend/features/generated-parts/parts-cache.ts`       | `serveCachedFile`, `renderedThumbnailUrls`: a generated part's thumbnails   |
| `src/backend/features/releases/place.ts`                    | `placeGroupThumbnail`: a group's thumbnail from a placed studio's render    |
| `src/backend/lib/onshape/endpoints/thumbnails.ts`           | Onshape calls: element thumbnail, thumbnail id, thumbnail by id             |
| `src/frontend/features/thumbnails/components/thumbnail.tsx` | `CardThumbnail` (rows) and `PreviewImageCard` (insert menu)                 |
| `src/frontend/features/thumbnails/render-wait.ts`           | `loadRenderedImage`: starts a render on a miss, waits for its push          |

## Storage

**R2 (`BLOB`)**, under `thumbnails/`:

```
thumbnails/default/{elementId}/{microversionId}/{size}
thumbnails/config/{elementId}/{microversionId}/{encodeURIComponent(configurationKey)}/{size}
```

A generated part's thumbnails also name the renderer that drew them, after the
microversion: `{microversionId}~r{RENDERER_VERSION}`. Their urls carry it as
`r`. So a new renderer's land on new keys and urls, which no browser has
cached.

Each object carries `microversionId` and `configurationKey` as custom metadata,
and is stored with an immutable one-year cache header. Nothing expires on a
timer; see cleanup below.

Generated parts' thumbnails are PNGs copied from **R2 (`PARTS`)**, the
environment's parts cache (see [generated-parts.md](./generated-parts.md)).
Once copied, they are stored, served and cleaned up as any other.

**D1**: `insertables.small_thumbnail_url` / `large_thumbnail_url` and the same on
`groups` hold the app urls of the default thumbnails.

## Flows

### Insertable and group thumbnails, during a load

1. `loadInsertable` (see [loading.md](./loading.md)) calls `uploadThumbnails` for
   the insertable's tab, keyed by the version's microversion. A part studio with
   no parts is skipped.
2. `uploadThumbnails` fetches each size that is not already stored, from the
   version first and the document's own workspace when the version won't give
   one up, and throws when neither does.
3. The step runs under its own limiter (`THUMBNAIL_CONCURRENCY`) with
   `THUMBNAIL_RETRIES` (`src/backend/features/load/steps.ts`): three retries,
   10, 20 and 40 seconds apart. Exhausted, it records `THUMBNAIL_FAILED` and the
   load carries on.
4. The group's thumbnail comes from the document's designated thumbnail tab, or
   its first tab without one (`NO_THUMBNAIL_TAB`). When that tab is a released
   studio's, the group points at the studio's default render, at this renderer,
   and nothing is asked of Onshape.

### Generated parts' thumbnails, during placement

A placed studio asks Onshape for no thumbnail:

1. One step lists the parts cache for the studio, at the current
   renderer version (`cachedConfigurations`).
2. Steps of `PART_FILES_BATCH` (100) configurations each copy both sizes to
   `thumbnailKey`, and the STEP file to `exportKey`, by the cached key
   (`serveCachedFile`). Each configuration costs up to six R2 calls, so a step
   stays inside the 10,000 subrequests a Preview gets by default.
3. The insertable's urls point at the default's keys, at this renderer,
   whether it's cached or not. A row whose urls name another renderer, or none,
   is placed again, even when its release hasn't changed.
4. A group with no thumbnail, or one a render gave it, points at a placed
   studio's current default render: the same studio's, else its first by tab
   order (`placeGroupThumbnail`). One a load took from Onshape stays.

A configuration the cache lacks misses; the browser renders it, uploads it, and
it's served from then on (see
[generated-parts.md](./generated-parts.md#rendering-in-the-browser)).

### Serving

`GET /api/thumbnail/:size/:elementId?v={microversionId}&r={renderer}&configurationKey=`
only serves what is stored:

- **Hit**: streamed from R2, cacheable for a year.
- **Miss**: 404, uncached, so a render landing later is not shadowed. A
  configuration miss is never answered with the insertable's default.

### Rendering a configuration

A render is started explicitly, by a client that got a configuration miss and
can wait for it: the insert menu's preview, and favorite and recent rows. Search rows never
start one, so a cold search cannot start a render per row.

1. The client calls `POST /api/render-thumbnail/insertable/:insertableId` with
   the selection. It must be signed in: the render calls Onshape as
   the caller.
2. `requestRender` makes the selection whole against the insertable's
   parameters and settles it as the insert menu does (`normalizeSelection`),
   then derives its key itself: the key matches the one the menu shows, and a
   caller can't store one configuration's picture under another's key. The
   element's default is refused with a 400.
3. It asks the insertables endpoint, on the insertable's version, for the
   configuration's `predictableThumbnailId`, sending `renderOverrides`: the
   selection's values, escaped once (`encodeQueryConfiguration`). No insertables
   answers `no-part`, which the client shows as a configuration that failed to
   regenerate; otherwise it answers `rendering`.
4. The instance id is `version-render-` plus a SHA-256 of
   `elementId/microversionId/configurationKey`, so every request for one render
   finds the same instance. A running instance is left alone; a finished one is
   restarted, and returns at once if its bytes are already stored.
5. `RenderThumbnailWorkflow` fetches the sizes by thumbnail id one at a time,
   the preview's first: the first ask starts Onshape's render and it answers 404
   until done, and asking for another meanwhile abandons it. Each size is retried
   every two seconds for about a minute (`RENDER_RETRIES`), and stored as it
   lands. It asks under the requester's session while that works, then an
   admin's of the insertable's library: a restart reruns with the first
   requester's.
6. Each stored size pushes a `thumbnail` message (`src/backend/features/push/`).

On the client, `loadRenderedImage` fetches; on the first miss it starts the
render and fetches again at once, then waits for the push (or its 60-second
deadline) before fetching once more. The row shows the insertable's default
meanwhile. For a generated part, starting the render is the browser's own
render and upload (`renderMissing`), never this workflow. A row shows the file
this browser rendered, which it can't upload signed out (`loadRenderedHere`).
A library row renders a generated part's missing default too, but no search
hit's configuration.

### Reload thumbnail

Editors can refetch one insertable's or group's thumbnail from its menu
(`POST /api/reload-thumbnail/library/:libraryId`, naming the group or insertable
in the body). A generated part copies its default's again from the parts
cache, asking Onshape nothing, and points at this renderer's urls whether or
not the cache has them. A group whose thumbnail tab is a released studio's
points at that studio's render. It fetches again as a load does (the version, then the
document's workspace), overwriting each stored size only once its new image is
in hand, clears `THUMBNAIL_FAILED` and bumps the library version. Onshape still
rendering answers 503 and leaves what was stored. A group's tab is picked as a
load picks it (`documentThumbnailElement`, deprecated tabs left out), and a
group that has never loaded is refused.

### Cleanup

`deleteStaleThumbnails` runs after each load saves its group, and when a group
is deleted. For each element of the document, past and present, it lists both
prefixes and deletes objects whose `(elementId, microversionId)` no insertable
row in **any** library names and no group thumbnail url points at. A generated
part's thumbnails count only at the current renderer, so an older renderer's
go. It cleans generated parts' STEP files under `exports/` by the same rule,
by microversion alone. A forced
reload also deletes every configuration render of the document
(`dropRenders`), so bad ones are redone. It keeps thumbnails copied from a
release's files (custom metadata `source: part-files`), which the same reload
has just copied again.

### Onshape calls

| Flow            | Call                                                                                                | Retries                             |
| --------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Load, reload    | `GET /thumbnails/d/{did}/v/{vid}/e/{eid}/s/{size}`, then `/w/{wid}/` on failure, per size           | `THUMBNAIL_RETRIES`; none on reload |
| Render request  | `GET /documents/d/{did}/v/{vid}/insertables?elementId=&configuration=` for `predictableThumbnailId` | none: the route answers             |
| Render workflow | `GET /thumbnails/{thumbnailId}/s/{size}`, one size at a time                                        | `RENDER_RETRIES`                    |

A render workflow calls Onshape as the session that requested it
(`getOnshapeApiFromSessionId`), so a render outlives the request but not a
revoked session.

### When a thumbnail isn't there yet

How long the app keeps trying in each situation, and what the person sees
meanwhile and when it gives up. Every call to Onshape gives up after 60 s. A
rate limit waits however long Onshape asks, up to 10 minutes; a longer one
fails the step at once (see [platform.md](./platform.md#rate-limits)).

**A library loads a document.** Each part's default picture is read from the
version, or from the document's own workspace when the version has none. A
load tries four times over about 70 s (`THUMBNAIL_RETRIES`), and then moves on
without it. The part shows a question mark in the library, and editors see
"Thumbnail failed to render" in its build status until a **Reload thumbnail**
or the next version's load.

**Someone browses the library, a group, search results or favorites.** Each row
shows a picture we already have. If it won't load, the row asks once more after
a second, then shows a question mark. A search result that matched a
configuration shows that configuration's picture if someone has rendered it,
and the part's default otherwise; it never starts a render, so a search can't
start one per row.

**Someone picks a configuration in the insert menu.** The preview keeps the
previous picture up with a small spinner while the new one renders.

- The server asks Onshape for it, large size first, every 2 s for about a
  minute (`RENDER_RETRIES`).
- The menu swaps the picture in the moment the server says it has landed, and
  gives up a minute after it started waiting (`RENDER_TIMEOUT_MS`).
- After 15 s of waiting inside Onshape, a tip says the part can be inserted
  anyway. It closes after 8 s.
- On giving up, the preview says "The thumbnail could not be loaded." A
  configuration that produces no part says "Part failed to regenerate." at once.
- Picking the configuration again tries again.
- Signed out, a part Onshape renders keeps its default's picture, and a tip
  offers sign-in. A generated part's is rendered in the browser all the same.

**A favorite was saved, or a part inserted, with a configuration.** Its favorite
or recent row starts the same render,
showing the part's default until it lands. The row's small picture is rendered
after the large one, so it can arrive after the row has stopped waiting; the
row still picks it up when the server says it landed.

**An editor reloads a thumbnail.** One attempt, no retry. A toast says
"Reloading thumbnail..." until the answer, then "Thumbnail reloaded." If
Onshape has nothing yet it says "Onshape has not rendered this thumbnail yet.
Try again in a few minutes.", and any other failure "Failed to reload
thumbnail. Onshape may not have one yet."

**The app loses its connection to the server's updates.** It reconnects after
1 s, then waits twice as long each time, up to 30 s. A render that lands while
it is disconnected is still picked up by the insert menu when its minute is up.

## Invariants

- A stored object is overwritten only by **Reload thumbnail**, and only with a
  new image in hand: its key contains the microversion, so a changed element
  lands on new keys.
- A configuration url never serves the insertable's default, and a miss is never
  cached.
- Serving never starts a render; only `POST /api/render-thumbnail/...` does, for
  a signed-in caller, and at most one instance runs per key.
- A generated part's thumbnails come from the parts cache, at the release its
  record names. None comes from Onshape.
- A generated part's thumbnail keys and urls name the renderer that drew them.
  Its row, and a group showing it, point at the current renderer's.
- A group whose thumbnail tab is a released studio's shows that studio's
  render.
- Configuration renders are resolved and fetched on the version. Element and
  group thumbnails Onshape renders are read from the version, and from the
  document's own workspace only when the version won't give one up.
- A render workflow asks Onshape for one size at a time.
- Configuration thumbnails are named by `ConfigurationKey`, and keys are used for
  nothing else (see [configurations.md](./configurations.md)).
- Cleanup keeps anything younger than `STALE_THUMBNAIL_GRACE_MS` (one hour): a
  load stores thumbnails before the rows naming them.

## Failure and recovery

| Failure                                             | Result                                        | Recovery                                                      |
| --------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------- |
| Neither instance gives up an insertable's thumbnail | `THUMBNAIL_FAILED` on the insertable or group | **Reload thumbnail**, or the next version's load              |
| A configuration never renders within ~1 min         | Client keeps showing the default              | Picking it again restarts the finished instance               |
| A bad configuration render was stored               | Wrong picture, immutably cached               | Owner's **Reload all documents** drops the document's renders |
| A load crashes between storing and saving           | Orphaned objects                              | Next cleanup, after the grace period                          |

## Decisions

- **The version, falling back to the document's workspace.** The version is
  what the library shows, but Onshape's version form of the element thumbnail
  endpoint is unreliable and its workspace form isn't. Stored under the
  version's microversion either way, since that is what the rows hold.
- **Renders by thumbnail id, on the version.** The id insertables reports for a
  configuration is fetched through `/thumbnails/{id}`, whose first ask starts
  the render. The documented configured-thumbnail endpoint (`/ac/`) returned
  the default image, and in a workspace insertables reports one id for every
  configuration.
- **One size at a time, in a workflow per configuration.** Asking Onshape for a
  second render abandons the first (observed, not documented), so a workflow
  never asks for both sizes at once. Two configurations rendering for one user
  at the same moment can still disturb each other; the insert menu renders one
  at a time.
- **Generated parts' thumbnails are copied at load.** The parts cache holds
  each configuration once rendered, so a picked configuration shows at once,
  without a render workflow. Copying into `BLOB` keeps serving, search,
  favorites, recents and cleanup unchanged. They don't match Onshape's
  renders pixel for pixel.
- **The renderer in the key, not only in the parts cache.** Thumbnails are
  served immutably for a year. A new renderer under the same url would leave
  browsers, and the copies in `BLOB`, showing the old one's.
- **A group takes its studio's render.** A group of generated parts often
  never loads, so placement gives it one. A loaded group whose thumbnail tab is
  a studio shows the same picture its row does.
- **No R2 lifecycle rule.** Renders are meant to last; cleanup deletes what is
  orphaned instead of expiring what might still be shown.

_Last reviewed: 2026-11-30_
