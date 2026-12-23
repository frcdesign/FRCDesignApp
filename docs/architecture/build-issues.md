# Build issues and the admin card

## Purpose

A load checks each group and element it saves, and stores what it finds as
**build issues**: a thumbnail that failed, a part studio with two parts, a mate
connector a configuration can suppress. Editors see them in the **admin card**,
the hover card on the status icon beside every group and element, which is also
where they change what the issues are about: visibility, insert and fasten,
indexing, the part's suggested FeatureScript, a group's sort order and folders.

It is not the load ([loading.md](./loading.md)), which decides when checks run,
nor indexing itself ([configurations.md](./configurations.md)). Users never see
an issue or the card; the library's health on the dashboard counts issues by
severity ([analytics.md](./analytics.md)).

## Invariants

- Issues are stored, never computed on read. A load writes them, and a write
  re-runs only the checks it can change.
- A row holds at most one issue of each type (`addBuildIssue`).
- A re-run replaces every type it owns (`replaceBuildIssues`), so an issue the
  new check no longer finds is cleared, not left behind.
- Severity follows from the type alone (`getIssueSeverity`); it is not stored.
- A read drops types this deploy doesn't know (`knownBuildIssues`), so removing
  a check needs no migration.
- A configuration issue stores the first offender's values, as a selection,
  and its link is built from them with `toSelection`; never from a
  configuration key.
- Only editors see the card and the build status: the route sits behind
  `requireEditorMiddleware`, the card behind `RequireAccessLevel`, and the
  writes behind the same guard.
- A card section is open or closed on every card at once, and a closed one is
  unmounted, so it fetches nothing.
- Indexing edits are a draft until **Save**, which sends both settings in one
  reindex. Every other setting writes at once.
- Each write patches the cached status, then refetches when it settles; a
  failed write's patch is discarded.

## Decisions

- **Issues are stored rather than derived on read.** Most need an Onshape
  probe, which only a load can afford, and the card must open instantly.
- **A write re-runs only its own checks.** Rerunning every check would need a
  full probe; each write owns the issue types its setting can change.
- **Indexing edits are a draft; the other settings save at once.** A reindex
  probes Onshape and can take a while, so several checkbox changes should
  cost one; a switch is cheap and expected to act.
- **Public, not link sharing.** Inserts and downloads run as the user, through
  the API: an insert needs link permission and a download export permission
  on the source document. A public document is the only sharing that reaches
  every Onshape user (export from it is undocumented, and unverified);
  "Anyone with the link" gives view-only access through the link, which an API
  call by another user doesn't go through. An enterprise's documents can't be
  public, so a library of one would carry the issue on every group.
