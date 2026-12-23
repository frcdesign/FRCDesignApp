# Loading

## Purpose

A library is a set of groups, each pinned to a version of one Onshape document,
whose tabs are its insertables. Loading reads a document's latest version from
Onshape and writes everything the app shows about it: the group, each
insertable's metadata, configurations and records, thumbnails, build issues, and
the library's search index.

A reload is one Cloudflare Workflow per request, covering the library's groups or
the few it names, so it can take minutes, survive retries, and resume where it
stopped. One reload holds a library at a time.

## Invariants

- One reload holds a library at a time, so no two load the same group. KV has
  no compare-and-set: two reloads claiming a free library in the same instant
  both run, which is accepted.
- A reload that wrote anything rebuilds the search index once, **before**
  bumping the library version, since the bump makes the old index url immutable.
- Only the reload holding a library releases it.
- Where a library holds new versions, a new version loads only once an
  editor approves it or reloads; a webhook only holds the group. Where it
  doesn't, the webhook reloads the group.
- A hold is released only by a load that read the latest version after the
  hold was set.
- A failure writes no microversion, so a failed tab or group is always retried
  by the next plain reload (`LOAD_FAILED`, `INSERTABLES_FAILED`).
- Steps are deterministic on retry: anything random (new insertable ids) is
  generated inside a step so the persisted result is reused.
- A load reads Onshape as its requester first, and borrows an admin's session
  only when there is none.
- A load never writes an admin's choices; it reads them to decide what it
  writes.
- A load never reads a replaced part's tab, moves its version or deletes its row.

## Decisions

- **One workflow per reload, scoped by group ids.** It holds the library, so
  concurrency is bounded in one place: every group shares one Onshape budget,
  and the search index is rebuilt once. A failing group is caught and flagged,
  so it holds up nothing else.
- **Wait rather than replace.** A reload asked for while another runs sleeps
  until the library is free, so nothing is lost and no group is written twice
  at once.
- **Load state in KV, not D1.** It is ephemeral and apart from the library's
  data; the rare simultaneous claim it can't prevent is accepted.
- **New versions are held by default, as a mark on the group.** A webhook can
  come from any edit, and an editor decides when it reaches the library; an
  admin can turn this off for a library whose documents are ready whenever
  they are versioned, and the version then loads as Onshape reports it. A mark rather than a workflow waiting on an approval
  event: nothing runs for a version nobody approves, repeated versions collapse
  into one hold, and the approved load runs as the approver.
- **"Deprecated" in a name deletes the tab.** Authors retire a part by
  renaming it or moving it into a deprecated folder, keeping it in the
  document for anything that still references it; the library drops it as it
  would a deleted tab, unless an editor replaced the part first. Configuration options are not filtered.
- **Fastening is on wherever there is a mate connector.** An author adds one
  to say where the part attaches, so finding it is the signal, for part
  studios and assemblies alike; an admin only ever turns it off. That costs
  each changed element one more call per load, an assembly's definition being
  the larger, for one flag in place of a default per element type.
- **Stability from the default's feature list.** Whether a configuration
  decides a feature's suppression is in the one features response, where
  checking each configuration would cost a call per configuration.
- **Loads skip unchanged versions.** Reloading spends the Onshape allocation;
  only the owner can force it.
- **Every load stores folders; showing them is an admin's choice.** Moving a
  tab between folders changes no microversion, so the save writes each row's
  folder as it writes its order. A group switched to folders before any load
  stored them gets one load, which reloads no unchanged tab
  (`groups.folders_loaded`).
