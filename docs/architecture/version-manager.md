# Version Manager

## Purpose

Linking Onshape workspaces to one another and moving external references along
those links: **pushing** a version of the workspace the app was launched in out
to the workspaces that reference it, and **pulling** the workspaces it
references onto their latest versions.

It is not part of a library. It acts on whatever document Onshape launched the
app from, under the caller's own Onshape permissions, and the library's access
levels have no say over it. A library borrows two things from it: the change
count, which in admin mode shows on each group and part what its document has
changed since a version, read through the same route; and updating a
document's references, which **Update references** in its Admin menu runs.

## Terms

From the workspace the panel is open in:

- A **parent** is a workspace this one references. You **pull** from it.
- A **child** is a workspace that references this one. You **push** to it.

A change starts in a parent and flows down to its children. This is the opposite
of an assembly tree's sense, where the assembly is the parent of the parts in
it.

## Invariants

- A link is stored once, as one row. Both directions are read off it.
- Only a workspace is ever linked, pushed to or pulled into. A version is a
  snapshot with no references to update, and a microversion cannot be written to.
- Onshape decides what may be done, not the app's access levels. A route that
  asks Onshape about a document is refused by Onshape; one that answers from
  our own storage checks the caller may read the document first (`canRead`).
- A push or pull checks every workspace it would write to before it cuts
  anything.
- One run at a time per workspace, and no run versions one document twice.
- A retried step never cuts a second version.
- A run is recorded once, after it has finished, and never fails the run.
- A recursive push or pull versions, in topological order, every workspace it
  passes through that a later one references, and no other: the workspace a
  pull ends on, and a push's leaves, are only moved.
- Nothing about a workspace the caller cannot read, as of the permission
  cache, reaches them: no name, no thumbnail, and no run status. The socket says only that a status changed.
- Onshape checks the caller's permissions on every call, and that is what
  protects a document. The app's own checks are best effort.
- A suggestion is a document the workspace references, linked to it neither
  way, that the caller may read. Nothing about any other referenced document
  reaches them.
- Only parents are suggested, and a suggestion is never linked without
  somebody choosing **Link** or **Link all**.
- The library's change badges show only in admin mode, and ask nothing
  outside it.
- A push or pull always cuts its versions; only an update-only run cuts none.
- A run that finished, or stopped, says so: its status is stored whichever way
  it ended, step by step.
- A failure is a document's, never a tab's, and fails only its own step: the
  run goes on to everything that did not need it.
- Only a transient Onshape failure is retried, and only our own wording of a
  failure reaches the person who ran it.

## Decisions

- **One webhook per linked workspace, named in its url.** Registering on every
  cache miss, with an edit dropping the names, added a webhook to a workspace
  each time it was edited and viewed. Each one delivers every event, and the
  dozens of deliveries arriving together each deleted the same KV keys, which
  KV refuses past one write per key per second. Onshape gives no way to find a
  workspace's webhooks by url, so the url carries the registration's id, and a
  delivery through any other is refused until Onshape deactivates it.
- **Its own table, no foreign keys.** A link is between two Onshape workspaces.
  Neither has to be in a library, so nothing in the rest of the schema can be
  pointed at.
- **A workflow, not the request.** Both operations are chains of Onshape writes;
  a rate limit partway through would otherwise leave a version cut and half the
  references moved, with nothing to resume from.
- **Direct push by default.** Cutting versions in somebody else's document is
  the opt-in, not the default.
- **Only the versions a run needs.** A version is cut only where a reference
  will point at it. The documents a run ends on are moved and left for their
  owners to version, which is what a direct push already did to its children.
- **Pulling can recurse, by request.** A pull that carries on upstream
  versions documents beyond the parents it names, as a recursive push does
  downstream, so it is asked for by name — **Quick recursive pull**, or the
  form's **Recursive** — and never the default.
- **Failures are per document, and runs push on past them.** Permissions are
  per document, and nothing observed fails one tab and not the rest. A run
  aimed at several documents finishes every one it can, and the report names
  each step that failed and why, in our words.
- **The socket says that, not what.** Everybody in a document shares its
  socket, not its permissions, so a push names the workspace alone and each
  client asks for the status under its own access.
- **A version is found before it is cut.** A step can be retried after Onshape
  created the version but before the answer arrived; looking it up by name and
  time is what keeps a retry from cutting two.
- **The result is stored, not read off the workflow run.** Its output is
  lost when the run throws, and a failed run is the one whose report matters.
- **Permissions are cached for reads, and checked only where Onshape isn't.**
  An explicit check before a call Onshape guards anyway doubles the cost of
  every request. Reads from our own storage — names, change counts, run status
  — still need one, and asking Onshape for each linked document on every open
  made the list slow, so the set is cached per caller and dropped by the
  `shared` webhook. The worst a stale answer does is show a name to
  somebody who has just lost access, which is accepted. Runs and links ask
  Onshape before they start, so one that would be refused stops early.
- **A part is compared with the library's version, a group with its own.**
  Onshape counts edits per workspace and has no count per tab, so a part can
  only say whether its tab moved, and the version it is measured from is the
  one the library would have to load again to pick the edit up. A group's
  count is Onshape's own, since its last version. With a version held for
  approval, a part edited before it shows **Changed** while its group counts
  nothing new: the held version is what carries the edit.
- **Only parents are suggested.** `externalreferences` answers what a
  workspace references; Onshape has no call we know of for what references it.
  Linking a parent from the child's page fills in the parent's list of
  children too, a link being one row.
- **A library's reference update runs in the request.** It cuts no version,
  so a failure partway leaves nothing to resume: clicking again plans afresh
  and moves only what is still out of date. Its caller is the library page,
  whose socket is not tagged with the document's workspace, so a workflow's
  status would never reach it.
- **Thumbnails are proxied.** `GET /api/workspace-thumbnail` fetches the
  workspace's own thumbnail under the caller's OAuth token. Letting the image
  element fetch Onshape directly was tried; Onshape serves a thumbnail only to
  an OAuth caller, which the browser is not.

## Unverified against Onshape

Nothing in this feature has run against real Onshape. `externalreferences` and
`updatereferences` are hand-authored from the Flask app this was ported from —
`externalreferences` is absent from Onshape's OpenAPI spec, and appears to be
OAuth-only. Everything
else was checked against the spec, and the counts and
permissions came back as modelled, but a live push is what would prove it.
