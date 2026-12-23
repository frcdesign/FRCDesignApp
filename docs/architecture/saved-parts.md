# Saved parts

## Purpose

A signed-in user can save a part of a library under a name, with the
configuration it opens with. A part can be saved any number of times, in
different configurations. The **Saved** list holds them in the user's own
order. Saved parts are per user and per library.

## Invariants

- A saved part is only ever read or written by its owner: every query filters by
  the caller's user id.
- What is stored is a selection, never a key; the key and record are derived per
  response.
- A stored selection never holds a derivation variable.
- A name is never blank: the server trims it and refuses an empty one.
- On a part row the bookmark saves; only a Saved row's bookmark deletes.
- Deleting an insertable deletes its saved parts.
- Hiding an insertable keeps its saved parts. They are sent only while it, or
  what replaced it, is shown.
- A saved part moves to another insertable only when an editor replaces its
  own, or its owner updates it from the replacement.

## Decisions

- **Client-chosen ids.** The optimistic row and the stored one share an id, so
  a follow-up edit before the refetch hits the right row, and Undo can put a
  deleted one back as it was.
- **Derived keys.** Storing a key would go stale the moment a reload changed the
  element's defaults.
- **A part row's bookmark never deletes.** A part can be saved many times, so
  its row can't say which one a click would delete. The Saved row is one saved
  part, so its bookmark can.
- **The log keeps its old names.** `source = "favorites"`, `is_favorite` and
  `default_selection` still mean what they did: the use started from this
  list, the part was saved, a saved configuration was written. Renaming them
  would split the history.
- **Hiding keeps saved parts.** The rows stay so a part can be shown again, or
  its saved parts moved to a replacement, without losing them. Hidden ones go
  after the visible ones on a reorder, so a part shown again lands at the end
  of the list.
