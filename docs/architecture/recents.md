# Recents

## Purpose

A signed-in user sees the configurations they last inserted from a library,
most recent first, each opening on that configuration. Two configurations of
one part are two rows. Recents are per user and per library, and recorded only
by inserting: opening the insert menu without inserting records nothing.

It is not usage tracking: [analytics.md](./analytics.md) logs every insert for
the dashboard, and never reads back per user. Recents keep one row per
configuration and are read only by their owner.

## Invariants

- A recent is only ever read or written by its owner: every query filters by the
  caller's user id.
- A user has at most `MAX_RECENTS` rows per library after any insert.
- A user has one row per stored selection of a part, enforced by D1.
- A row stores only the selection, never a key or anything else derived from
  it; the key and record are derived per response.
- A stored selection never holds a derivation variable.
- Deleting an insertable deletes its recents; hiding one deletes them too.
- Recording a recent never fails an insert.

## Decisions

- **Written by the insert route.** The server already knows the insert
  succeeded and the whole selection it applied, so the client sends nothing
  extra and cannot record an insert that did not happen.
- **Awaited, unlike tracking.** Tracking runs after the response; a recent
  written that late could miss the refetch the client makes on settle.
- **One row per configuration.** A part used in two sizes is two things to
  reach for, so each configuration keeps its own row; inserting one again
  moves it up.
- **Unique on the selection.** Collapsing gives a configuration one
  spelling, so the stored selection is its own identity and D1 enforces one
  row per configuration in a single upsert. Selections that differ only in a
  parameter a condition hides are two rows; the insert menu settles hidden
  parameters to their defaults, so this does not arise from it.
- **A part's configuration changing is not defended against.** Configurations
  change rarely, and the cost is a row that opens oddly until it is pushed out
  or removed, so the read does no reconciling.
- **Not derived from the analytics log.** Analytics never returns anything about
  one user, and its log is append-only and unbounded; a small table of its own
  keeps the read one indexed query.
