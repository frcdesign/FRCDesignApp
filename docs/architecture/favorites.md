# Favorites

## Purpose

A signed-in user can favorite insertables in a library, order them, and save the
configuration each one opens with. Favorites are per user and per library.

## Code map

| Path                                                                            | Role                                                        |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `src/backend/features/favorites/contract.ts`                                    | `Favorite`, `FavoritesData`, `MAX_FAVORITES`                |
| `src/backend/features/favorites/routes.ts`                                      | List, add, delete, reorder, and set the saved configuration |
| `src/backend/features/configurations/stored-selections.ts`                      | Reading a stored selection back, with its key and record    |
| `src/frontend/features/favorites/queries.ts`                                    | Query and optimistic mutations                              |
| `src/frontend/features/favorites/components/favorites-list.tsx`                 | The Favorites tab, searched by `searchList` (see search.md) |
| `src/frontend/features/favorites/components/favorite-button.tsx`                | Toggling a favorite                                         |
| `src/frontend/features/favorites/components/set-default-configuration-item.tsx` | **Set default configuration**, in the insert menu's ⋯ menu  |
| `src/frontend/features/favorites/default-configuration.ts`                      | Whether the configuration on screen is the default          |
| `src/frontend/features/insert/components/reset-configuration-button.tsx`        | Back to the default configuration                           |

## Storage

**D1** `favorites`: `id`, `user_id`, `library_id`, `insertable_id` (cascade on
delete), `default_selection` (a stored selection, or null for the defaults),
`sort_order`, `created_at`. Unique on user, library and insertable.

`users` holds a row per person, created by their first tracked event (see
[analytics.md](./analytics.md)). A favorite references it, so adding one
inserts the user first if they have no row yet.

## Flows

### Reading

`GET /api/favorites/library/:libraryId` returns the caller's favorites in order.
It leaves out a favorite of a hidden insertable. For each it makes the stored selection whole against the insertable's current
parameters (`toSelection`), and **derives** its configuration key and matching
record, rather than storing them: a reload can move the defaults a key is
measured against, and the record must match the saved configuration's part
number.

### Writing

- **Add**: the client picks the favorite's id, so the optimistic entry and the
  server row agree. The optimistic entry carries the selection as favorited
  (`namedValues`) and its key, so the row opens in that configuration before
  the refetch. The server stores the selection with `toStoredSelection`
  (whole, derivation variables removed). Past `MAX_FAVORITES` (250) answers 409.
  The cap counts only favorites of visible insertables.
- **Delete**, **reorder** and **set configuration**: every write is scoped to the
  caller's user id, so another user's favorite id matches nothing. A reorder is
  one D1 batch. It puts the favorites the client never saw, those of hidden
  insertables, after the posted order, keeping their own order.
- The frontend applies each change optimistically and refetches on settle.

### Opening a favorite

The insert menu opens on the favorite's saved selection, and its thumbnail row
asks for that configuration's render (see [thumbnails.md](./thumbnails.md)).
The icon beside the row's title lists that configuration on hover (see
[configurations.md](./configurations.md)).
That selection is the favorite's default configuration; a favorite without one
has the element's own defaults. The reset button returns to the default, and is
off while it is on screen. **Set default configuration**, in the ⋯ menu,
saves the configuration on screen as the default, and records a
`default_selection` event for the dashboard's Feature usage (see
[analytics.md](./analytics.md)). Until the user first opens a
menu offering it, a blue dot marks the ⋯ button and the item
(`Hint.OPENED_SET_DEFAULT_CONFIGURATION`, see [auth.md](./auth.md)).

## Invariants

- A favorite is only ever read or written by its owner: every query filters by
  the caller's user id.
- What is stored is a selection, never a key; the key and record are derived per
  response.
- A stored selection never holds a derivation variable.
- Deleting an insertable deletes its favorites.
- Hiding an insertable keeps its favorites. They are never sent while it is
  hidden, and return when it is shown.

## Failure and recovery

| Failure                              | Result                                                                                                     | Recovery                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| A reload changes a part's parameters | A new parameter is defaulted on read; a saved option that is gone opens oddly, accepted since this is rare | Set the default configuration again |
| Signed out                           | No Favorites section                                                                                       | Sign in from the navbar             |

## Decisions

- **Client-chosen ids.** The optimistic row and the stored one share an id, so
  a follow-up edit before the refetch hits the right row.
- **Derived keys.** Storing a key would go stale the moment a reload changed the
  element's defaults.
- **Hiding keeps favorites.** The rows stay so a part can be shown again, or its
  favorites moved to a replacement, without losing them. Hidden favorites go
  after the visible ones on a reorder, so a part shown again lands at the end
  of the list.

_Last reviewed: 2026-09-27_
