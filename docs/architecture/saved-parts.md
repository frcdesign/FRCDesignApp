# Saved parts

## Purpose

A signed-in user can save a part of a library under a name, with the
configuration it opens with. A part can be saved any number of times, in
different configurations. The **Saved** list holds them in the user's own
order. Saved parts are per user and per library.

## Code map

| Path                                                                     | Role                                                              |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `src/backend/features/saved-parts/contract.ts`                           | `SavedPart`, `SavedPartsData`, `MAX_SAVED_PARTS`, name rules      |
| `src/backend/features/saved-parts/routes.ts`                             | List, create, update (name or configuration), delete, reorder     |
| `src/backend/features/configurations/stored-selections.ts`               | Reading a stored selection back, with its key and record          |
| `src/frontend/features/saved-parts/queries.ts`                           | Query, optimistic mutations, duplicating, delete with undo        |
| `src/frontend/features/saved-parts/editing.ts`                           | Which row is being renamed                                        |
| `src/frontend/features/saved-parts/components/saved-parts-list.tsx`      | The **Saved** section, its search, and reordering by drag         |
| `src/frontend/features/saved-parts/components/saved-part-card.tsx`       | A saved part's row, its menu, and its row while reordering        |
| `src/frontend/features/saved-parts/components/save-button.tsx`           | A part row's bookmark and **Save** item, and the bookmark icon    |
| `src/frontend/features/saved-parts/components/save-popover.tsx`          | The insert menu's bookmark: **Save** and **Update**               |
| `src/frontend/features/saved-parts/saved-configuration.ts`               | Whether the configuration on screen is the one the menu opened on |
| `src/frontend/features/insert/insert-menu-mode.ts`                       | `InsertMenuMode`: the insert menu inserts, or saves               |
| `src/frontend/features/insert/components/reset-configuration-button.tsx` | Back to the configuration the menu opened on                      |
| `src/frontend/components/editable-name.tsx`                              | A name edited where it is shown, on Mantine's `Editable`          |
| `src/frontend/components/sortable-list.tsx`                              | A list dragged into order, shared with the groups                 |
| `src/frontend/components/reorder-bar.tsx`                                | The bar that confirms or cancels a new order                      |
| `src/frontend/lib/reordering.ts`                                         | Which list, if any, is being dragged into order                   |

## Storage

**D1** `saved_parts`:

- `id`, `user_id`, `library_id`, `insertable_id` (cascade on delete);
- `name`, trimmed, at most `MAX_SAVED_PART_NAME_LENGTH` (100) characters;
- `selection`: a stored selection, or null for the element's defaults;
- `sort_order`, `created_at`.

It is indexed on user and library, which every route reads by, and on
`insertable_id`, which the dashboard counts by.

`users` holds a row per person, created by their first tracked event (see
[analytics.md](./analytics.md)). A saved part references it, so saving one
inserts the user first if they have no row yet.

## Flows

### Reading

`GET /api/saved-parts/library/:libraryId` returns the caller's saved parts in
order. It leaves out those of a hidden insertable, unless what replaced it is
shown (see [replacements.md](./replacements.md)). For each it makes the stored
selection whole against the insertable's current parameters (`toSelection`).
It **derives** the configuration key and matching record rather than storing
them: a reload can move the defaults a key is measured against, and the record
must match the saved configuration's part number.

### Saving

A part row's bookmark is filled once the part is saved, with a count at its
bottom corner once it is saved twice. On a part row it only ever saves: clicking it, or **Save** in
the row's menu, opens the insert menu in `InsertMenuMode.SAVE`.

- The menu opens on the row's configuration, its title set to the part's name.
- The pencil beside the title edits the name in place.
- **Save**, with a floppy disk, where **Insert** would be, saves the
  configuration on screen and closes the menu.

In the insert menu, the bookmark opens a popover instead. It takes a name and
saves the configuration on screen. The menu is then open on the new saved part.

`POST /api/saved-parts/library/:libraryId` takes the id, part, name and
selection.

- The client picks the id, so the optimistic entry and the server row agree.
- The optimistic entry carries the selection as saved (`namedValues`) and its
  key, so the row opens in that configuration before the refetch.
- The server stores the selection with `toStoredSelection` (whole, derivation
  variables removed).
- `before` places it in front of another of the caller's saved parts, moving
  the rest down. Without one, or naming someone else's, it goes last.
- Past `MAX_SAVED_PARTS` (250) it answers 409. The cap counts only the saved parts
  the list would show.

### Opening a saved part

Clicking a row opens the insert menu on its selection, and its thumbnail row
asks for that configuration's render (see [thumbnails.md](./thumbnails.md)).
The icon beside the row's title lists that configuration on hover (see
[configurations.md](./configurations.md)).

The menu is titled with the saved part's name, and its pencil renames it. The
reset button returns to the saved configuration, and is off while it is on
screen. The bookmark's popover adds **Update**, which saves the configuration
on screen to this saved part. It records a `SAVED_SELECTION` event
(`default_selection` in the log) for the dashboard's Feature usage (see
[analytics.md](./analytics.md)). A saved part of a replaced insertable opens
its replacement instead, and **Update** moves it there. Until the user first opens the popover from a
saved part, a blue dot marks it (`Hint.OPENED_SAVE_MENU`, see
[auth.md](./auth.md)).

### Changing the list

Every write is scoped to the caller's user id, so another user's id matches
nothing. The frontend applies each change optimistically and refetches on
settle.

- **Rename**: from a row's menu, or right-click. The name is edited in the row;
  Enter or leaving keeps it, Escape drops it. `POST /api/saved-part/:id` with a
  name.
- **Duplicate**: a copy named "{name} copy" goes just beneath the original
  (`before`), and starts being renamed.
- **Delete**: the filled bookmark on a Saved row, or **Delete** in its menu.
  The toast's **Undo** saves it again with its id, name and selection, in front
  of the one that followed it.
- **Reorder**: **Move up**, **Move down** and the rest in a row's menu, or
  **Reorder...**, which turns the list into rows dragged anywhere
  (`@dnd-kit`). A bar at the bottom of the screen (Mantine's `ActionBar`)
  saves the new order or cancels it. The groups on a library's home page
  reorder the same way, from **Reorder...** in a group's Admin menu. A
  search or vendor filter shows part of the list, so neither is offered then.
- A reorder posts the whole order as one D1 batch. It puts the saved parts the
  client never saw, those of hidden insertables, after the posted order,
  keeping their own order.

## User-facing strings

In [strings/saved-parts.md](../strings/saved-parts.md).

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

## Failure and recovery

| Failure                              | Result                                                                                                     | Recovery                |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------- |
| A reload changes a part's parameters | A new parameter is defaulted on read; a saved option that is gone opens oddly, accepted since this is rare | Update the saved part   |
| A write fails                        | A toast names it; the refetch on settle drops the optimistic change                                        | Try again               |
| Signed out                           | No Saved section, and no bookmarks                                                                         | Sign in from the navbar |

## Decisions

- **Client-chosen ids.** The optimistic row and the stored one share an id, so
  a follow-up edit before the refetch hits the right row, and Undo can put a
  deleted one back as it was.
- **Derived keys.** Storing a key would go stale the moment a reload changed the
  element's defaults.
- **A part row's bookmark never deletes.** A part can be saved many times, so
  its row can't say which one a click would delete. The Saved row is one saved
  part, so its bookmark can.
- **A floppy disk saves, a bookmark marks.** The bookmark shows that a part is
  saved; the button that writes a save carries the floppy disk.
- **Reordering confirms.** Dragging rows that also open on a click is easy to
  set off; a mode with a bar to save or cancel keeps the list still otherwise.
- **The log keeps its old names.** `source = "favorites"`, `is_favorite` and
  `default_selection` still mean what they did: the use started from this
  list, the part was saved, a saved configuration was written. Renaming them
  would split the history.
- **Hiding keeps saved parts.** The rows stay so a part can be shown again, or
  its saved parts moved to a replacement, without losing them. Hidden ones go
  after the visible ones on a reorder, so a part shown again lands at the end
  of the list.

_Last reviewed: 2026-12-13_
