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
  The library serves its row's, and those of a group showing it, at the current
  renderer, whichever one placed them.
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
  saved parts, recents and cleanup unchanged. They don't match Onshape's
  renders pixel for pixel.
- **The renderer in the key, not only in the parts cache.** Thumbnails are
  served immutably for a year. A new renderer under the same url would leave
  browsers, and the copies in `BLOB`, showing the old one's.
- **A group takes its studio's render.** A group of generated parts often
  never loads, so placement gives it one. A loaded group whose thumbnail tab is
  a studio shows the same picture its row does.
- **No R2 lifecycle rule.** Renders are meant to last; cleanup deletes what is
  orphaned instead of expiring what might still be shown.
