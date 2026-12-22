# Replacing parts

## Purpose

An editor can replace library parts with another part of the same library, such
as fifteen hand-made bolts and nuts with three generated ones. The replaced
parts are hidden, everyone's saved parts move to the replacement where it has
their configuration, and the usage they had stays on the dashboard.

It changes nothing in Onshape. A part already in someone's document keeps
working for as long as its tab and versions exist.

## Code map

`src/backend/features/replacements/routes.ts`

```text
GET  /api/replacement-preview/library/:libraryId?insertableIds=a,b&replacementId=c   what would move; writes nothing
POST /api/replace-insertables/library/:libraryId
```

`src/backend/features/replacements/store.ts`

```ts
// Reads only, so a preview and the replacement agree on what moves.
function planReplacement(
    db: Db,
    libraryId: LibraryId,
    { insertableIds, replacementId }: ReplacementIn
): Promise<ReplacementPlan>;
// One D1 batch: hides the parts, names what replaced them, moves the saves that match.
function applyReplacement(db: Db, plan: ReplacementPlan): Promise<void>;
```

`src/backend/features/replacements/match.ts`

```ts
// The replacement's configuration that is the part saved; undefined when none is.
function matchSelection(
    stored: PartialSelection | undefined,
    replaced: InsertableConfiguration,
    replacement: InsertableConfiguration
): Selection | undefined;
```

`src/backend/features/replacements/contract.ts`

```ts
interface ReplacementIn {
    /** The parts being replaced. */
    insertableIds: string[];
    replacementId: string;
}

/** What replacing the parts would do to everyone's saves of them. */
interface ReplacementPreviewOut {
    savedCount: number;
    /** Of those, the ones whose configuration the replacement has. */
    movingCount: number;
}
```

`src/frontend/features/replacements/queries.ts` and
`src/frontend/features/replacements/open-replace-menu.tsx`, whose content is
`components/replace-menu.tsx`

```ts
// Idle until both sides are picked.
function useReplacementPreviewQuery(replacement: ReplacementIn | undefined);
function useReplacePartsMutation();
function openReplaceMenu(insertableId: string): void;
```

## Storage

**D1** `insertables.replaced_by_id`: the insertable that replaced this one,
null for none. It is indexed, and set to null when the replacement is deleted.
Clients get it as `replacedById`, on the library's insertables and on the
build status.

## Flows

### Replacing

1. In a part's admin card, **Replace with...** opens the menu on that part. It
   closes the card, which would sit over the menu.
2. The editor adds any other **Parts to replace**, up to `MAX_REPLACED_PARTS`
   (100), and picks the **Replacement**. Only visible parts are offered as one.
3. The menu shows how many saved parts will move, from the preview.
4. **Replace** posts both. The server plans again, then in one D1 batch:
    - hides each part and sets its `replaced_by_id`;
    - deletes its recents, as hiding does;
    - moves the saves that match, with the configuration found for each.
5. It rechecks each group's visibility, rebuilds the search index, then bumps
   the library version.

A part that had replaced others hands them on. They are named as replaced by
the new part, and their remaining saves are matched against it.

### Matching a saved part

`matchSelection` tries two things in order:

1. **The part number.** The saved configuration's part number, when exactly one
   configuration of the replacement has it. Values both parts have a parameter
   for are kept. A typed value, such as a length, that would be lost stops the
   match.
2. **The values.** Every value the saved configuration applies, when the
   replacement has a parameter with that id, of that type, that offers it.
   Parameters only the replacement has take their defaults.

A derivation variable is ignored. Both parts must be indexed for the first,
since a part number comes from a configuration's record
([configurations.md](./configurations.md)).

### Saves that don't match

They stay on the replaced part. The **Saved** list still shows them, marked
"Replaced by {name}" beside their old part number, without quick insert.

1. Clicking one opens the replacement at its defaults, titled with the save.
2. **Update** in the bookmark's popover saves the configuration on screen. The
   request names the replacement, and the server moves the save to it. It
   answers 409 when the part named is neither the save's nor its replacement:
   an insert menu left open while the save moved.

### Loading

A replaced part is frozen: its row stays as it was when it was replaced.

- A load never reads its tab from Onshape again, not even a forced one.
- It keeps its version, which still holds the tab.
- Its row stays when its tab is deleted or named "deprecated", which deletes
  any other part's ([loading.md](./loading.md)). So its tab needs no renaming.
- Placement neither updates nor deletes it ([releases.md](./releases.md)).

### Undoing

Showing a replaced part clears its `replaced_by_id`. Saves that moved stay with
the replacement. Loads read the part again from its document's next version. If
its tab is gone or deprecated by then, that load deletes it. A group's **Show
all elements** skips replaced parts.

## User-facing strings

In [strings/build-issues.md](../strings/build-issues.md), and the Saved row's in
[strings/saved-parts.md](../strings/saved-parts.md).

## Invariants

- A part with a `replaced_by_id` is hidden.
- A replacement is in the same library, is visible, and isn't itself replaced
  when it is picked.
- A save moves only to a configuration that is certainly the same part. One
  that is ambiguous, or would lose a typed value, stays.
- A save changed between the plan and the write isn't moved: the write
  compares the stored selection.
- A load or a placement never reads, updates or deletes a replaced part, but for
  its order and folder. So its usage stays in the parts table and the usage
  breakdown.

## Failure and recovery

| Failure                                   | Result                                               | Recovery                                                  |
| ----------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------- |
| The wrong replacement is picked           | The preview says few or no saves will move           | Pick another; once replaced, show the part and do it over |
| The write fails                           | Nothing changed, since it is one batch               | Replace again                                             |
| The replacement is hidden later           | The replaced parts' remaining saves aren't listed    | Show it, or replace it                                    |
| The replacement is deleted                | What it replaced stays hidden, naming no replacement | Show or replace those parts                               |
| A tab is deprecated before it is replaced | The load deletes the row, with its saves             | Replace first                                             |

## Decisions

- **Part number before parameters.** A redesigned part names its options
  differently, and the part number is what both designs share.
- **The vendor isn't compared.** The editor names the pair, and a vendor's part
  numbers aren't found on another vendor's configurations of one part.
- **Leftovers are listed, not guessed.** Moving a save to something close would
  insert the wrong part without saying so.
- **The tab isn't renamed.** The app ignores a replaced part's tab whatever its
  name, so writing to the library's document would gain nothing here.
- **Documents aren't touched.** Swapping parts in people's documents would need
  write access to each, and could break their mates.
- **It isn't tracked.** It is an editor's setting, like hiding, not a use of
  the library.

_Last reviewed: 2026-12-22_
