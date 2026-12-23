# FeatureScripts

**Status: built, but for the dashboard's own FeatureScripts page**, which is
still the design below.

## Purpose

A tab of the app, beside the libraries, that lists the released FeatureScripts
in the public frontend document (`frontend` in `fs.toml`),
grouped by category, such as Lightening or Parts. It shows each one by its icon and name, lets a
signed-in person save it, opens it onto
its example Part Studio's thumbnail as a hero image, adds its feature to the
open Part Studio in one click, opens its Feature Studio or its source on
GitHub, and takes feedback on it, as a part's **Report an issue** does. A
library part an admin links to a released feature points at that feature
from its insert menu. What it
knows of each feature comes from its release record, which `fs` posts to the
app ([releases.md](./releases.md)). A released feature is added from its
record's `source`, and shows the example its record names. Its category and
place come from `src/backend/features/featurescripts/categories.ts`, in the
app's own source. A feature with no stored release isn't listed. The app reads
Onshape for none of it.

It is its own area, not a library. A library is many documents of parts,
curated by an admin team, with configurations, and is measured in uses of
parts. FeatureScripts are one document, released by the owner with `fs release`,
with no configurations, and are measured in features added. They share the
infrastructure underneath, made generic where it is library-shaped today (see
[Shared infrastructure](#shared-infrastructure)), and none of the library's
tables, metrics or pages.

It is not:

- **Documentation.** A feature shows its own `"Feature Type Description"`,
  without its credit line. Documentation in the app is a later project, and
  `featurescripts.description` is where it would hang from.
- **The custom toolbar.** Onshape refuses every toolbar call from the app's
  token ([ONSHAPE.md](../ONSHAPE.md#custom-toolbar)), so the app adds a feature
  to a Part Studio rather than a tool to someone's toolbar.
- **Beta releases.** Only `frontend`'s records are taken, never `frontend_beta`'s.
- **Assembly features.** Every released feature is a Part Studio feature.

## Code map

`src/backend/features/featurescripts/routes.ts`

```text
GET    /api/featurescripts?v=                every feature, the same for every caller, immutable under its version
GET    /api/featurescripts/icons/:hash       a feature's icon from R2, by its SVG's SHA-256, sandboxed
GET    /api/featurescripts/favorites         the caller's favorites, oldest first
POST   /api/featurescripts/:featureId/favorite
DELETE /api/featurescripts/:featureId/favorite
POST   /api/featurescripts/:featureId/visibility    owner: shows or hides it, bumping the cache version
POST   /api/featurescripts/:featureId/add    adds it to the Part Studio in the body
GET    /api/featurescripts/stats             owner: each feature's adds, users and favorites, all time
```

`src/backend/features/featurescripts/store.ts`

```ts
// In `categories.ts`'s order, then by name; problems and thumbnail urls derived from the row.
function getFeatureScriptsOut(db: Db): Promise<FeatureScriptsOut>;
function getCacheVersion(db: Db): Promise<number>;
function iconKey(hash: string): string;
function iconUrl(hash: string): string;
```

`src/backend/features/featurescripts/release.ts`

```ts
// Stores the icon and the example's thumbnails, then the record and the feature's row,
// bumping the cache version; deprecated deletes the row.
function storeFeatureScript(
    env: AppBindings,
    documentId: string,
    record: FeatureScriptRecord
): Promise<void>;
// A released feature's row: the record's fields, and the example it shows.
function releasedValues(
    record: StoredFeatureScript,
    example: ShownExample | undefined
): FeatureScriptValues;
// The SHA-256 hex of an icon's SVG, which names it in R2.
function iconHash(svg: string): Promise<string>;
```

`src/backend/features/featurescripts/categories.ts`

```ts
// The categories in order, each with its features' types in order.
const CATEGORIES: readonly CategoryFeatures[];
// Where a feature goes: its category and place; an unlisted one goes last, with none.
function placementOf(featureType: string): Placement;
```

`src/backend/lib/onshape/objects/custom-feature.ts`

```ts
// A custom feature at its defaults; the client opens its dialog for the rest.
class CustomFeature {
    constructor(
        featureType: string,
        featureName: string,
        sourcePath: ElementPath,
        microversionId: string
    );
    getFeature(): object;
}
```

`src/backend/features/featurescripts/contract.ts`

```ts
interface FeatureScriptsOut {
    /** Absent before the first record. */
    documentId?: string;
    /** The frontend workspace **Open example** opens; absent before a record names an example. */
    workspaceId?: string;
    /** In `categories.ts`'s order, the features it doesn't list last. */
    features: FeatureScriptOut[];
}

interface FeatureScriptOut {
    id: string;
    /** Its Feature Studio in the frontend document. */
    elementId: string;
    /** What a Part Studio adds and **Get FeatureScript** opens: its release's `source`. */
    addedFrom: VersionedStudio;
    name: string;
    description: string;
    /** Absent for a feature no category lists. */
    category?: FeatureScriptCategory;
    /** Shown to everyone; the owner sees a hidden one too, marked. */
    isVisible: boolean;
    /** Absent without an icon. */
    iconUrl?: string;
    exampleElementId?: string;
    /** Absent without an example, or until a record brings its thumbnails. */
    thumbnailUrls?: ThumbnailUrls;
    /** e.g. "1.3.0"; shown to the owner alone. */
    releaseVersion?: string;
    /** The file on GitHub's main branch, the latest code people have. */
    sourceUrl?: string;
    /** Shown to the owner alone. */
    problems: FeatureScriptProblem[];
}

interface VersionedStudio {
    documentId: string;
    versionId: string;
    elementId: string;
}

enum FeatureScriptProblem {
    NO_EXAMPLE = "no-example",
    NO_ICON = "no-icon",
    NO_CATEGORY = "no-category"
}

enum FeatureScriptCategory {
    LIGHTENING = "lightening",
    PARTS = "parts",
    PROFILES = "profiles",
    BELTS = "belts",
    UTILITIES = "utilities"
}

// Left out of everyone's list but the owner's.
function isHidden(feature: FeatureScriptOut): boolean;

const featureScriptVisibilityBody: ZodObject; // isVisible

const addFeatureScriptBody: ZodObject; // targetPath, a Part Studio in a workspace

interface AddFeatureScriptOut {
    /** The feature to open in the Part Studio. */
    featureId?: string;
}
```

`src/frontend/features/featurescripts/queries.ts`

```ts
function useFeatureScriptsQuery(): UseQueryResult<FeatureScriptsOut>;
// The released feature an admin suggested for a part, if the caller sees it; fetched only for such a part.
function useSuggestedFeatureScript(
    featureScriptId: string | undefined
): FeatureScriptOut | undefined;
// Posts the add, then sends Onshape `openFeatureDialog` for the new feature.
function useAddFeatureScriptMutation(
    feature: FeatureScriptOut
): UseMutationResult<AddFeatureScriptOut>;
// Not offered standalone; disabled, saying why, in an assembly.
function useAddAvailability(): AddAvailability;
function useExampleUrl(feature: FeatureScriptOut): string | undefined;
function useIsOwner(): boolean;
function useFeatureScriptFavoritesQuery(): UseQueryResult<FeatureScriptFavoritesOut>;
// Shown at once, and put right by the refetch either way.
function useToggleFavoriteMutation(
    feature: FeatureScriptOut
): UseMutationResult<unknown, Error, boolean>;

type AddAvailability =
    | { offered: false }
    | { offered: true; disabledReason?: string };
```

`src/frontend/features/featurescripts/open-featurescript-menu.tsx`

```ts
// The popup, opened as the insert menu is, titled with the icon and name.
function openFeatureScriptMenu(feature: FeatureScriptOut): void;
```

`src/frontend/features/featurescripts/categories.ts`

```ts
// In the order the features come, the uncategorized last.
function groupByCategory(features: FeatureScriptOut[]): FeatureScriptSection[];
// Each category's name, from its message.
function categoryName(category: FeatureScriptCategory): string;

interface FeatureScriptSection {
    /** Undefined for the features no category lists. */
    category?: FeatureScriptCategory;
    features: FeatureScriptOut[];
}
```

Under `src/frontend/features/featurescripts/components/`:

- `featurescript-list.tsx` — **Saved** and the category sections, filtered
  by `featurescript-search-bar.tsx`, the navbar's search, through the
  `useFeatureScriptsSearch` store (`src/frontend/features/featurescripts/search.ts`).
- `featurescript-save-button.tsx` — `FeatureScriptSaveButton`, the bookmark,
  filled once saved. Saving has no menu item: the bookmark is on every row and
  in the popup.
- `featurescript-menu-items.tsx` — `FeatureScriptMenuItems`, the one menu a
  row's ⋯ and right-click and the popup's ⋯ share: only what no button beside
  it does, **Get FeatureScript**, **Open example** and **View code**, the
  popup's leaving out **Open example**, its own button. Adding and saving
  are the buttons'.
- `featurescript-card.tsx` — a row: the icon inline before the name and the
  owner's card, then, in `ItemRow`'s `actions`, an outlined **Add** and the
  bookmark, and last the ⋯ menu.
- `featurescript-menu.tsx` — the popup a row opens: the example's thumbnail
  as a hero image across the top, the whole description, and a footer with
  the bookmark, the owner's card and a ⋯, as the insert menu's has, then **Open
  example** and **Add to Part Studio**.
- `featurescript-add-button.tsx` — the row's outlined **Add**
  (`RowActionButton`, in `src/frontend/components/row-action-button.tsx`) or
  the popup's filled **Add to Part Studio**.
- `featurescript-status.tsx` — the owner's card, built from a part's admin
  card's own pieces (`CardSections`, `CardSection`, `SwitchRow`, `Stat`): a
  status icon beside the name (an eye struck through when hidden, else a
  warning when it has a problem) opening a hover card with the same sections: **Build
  checks**, each problem as a tinted callout with how to fix it, shown only
  when there is one; **Settings**, with **Visible to users** and the
  **Version**; and **Usage**, with adds, users and saves from
  `GET /api/featurescripts/stats`, fetched only while it is open. The sections
  open and close with the admin card's, as one setting. Nothing for anyone
  else.
- `suggested-featurescript-callout.tsx` — `SuggestedFeatureScriptCallout`,
  the callout at the top of a part's insert menu naming the feature an admin
  suggested for it, with an **Open** button.
- `featurescript-icon.tsx` — the icon as an `<img>`, or the generic puzzle
  piece.

The tab is `UtilityTab.FEATURESCRIPTS`: `src/frontend/routes/app/featurescripts/route.tsx`
loads the version and the list, and `index.tsx` under it shows
`FeatureScriptList`.

## Storage

**D1**, in `src/backend/features/featurescripts/schema.ts` (nothing outside the area reads
them, and they hold no foreign key into the rest; added to
`drizzle.config.ts`):

- `featurescripts_document` — one row: `document_id`, the `workspace_id` of
  the last record's example (null until one names it), and `cache_version`
  (bumped by every record and every visibility change).
- `featurescripts` — one row per released feature not deprecated:

| Column                    | What it holds                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| `id`                      | Random, kept across records for the same `element_id`, so analytics and urls stay stable |
| `element_id`              | The frontend Feature Studio's tab                                                        |
| `source_document_id`      | The document it is added from: the record's `source`                                     |
| `source_version_id`       | The version it is added from: the record's `source`                                      |
| `source_element_id`       | Its Feature Studio there: the record's `elementId`                                       |
| `microversion_id`         | Its microversion there, which goes into the namespace a Part Studio imports it by        |
| `feature_type`            | From the record: the exported constant, e.g. `robotFrame`, a Part Studio's type          |
| `name`                    | From the record: the Feature Type Name, e.g. `Robot frame`, never the tab name           |
| `description`             | From the record, its credit already cut by `fs`                                          |
| `release_version`         | From the record, e.g. `1.3.0`; shown to the owner alone                                  |
| `source_url`              | From the record: the file on GitHub's main branch                                        |
| `example_element_id`      | Its example Part Studio in the frontend, from the record; null without one               |
| `example_microversion_id` | The microversion its thumbnails are stored under; null without any                       |
| `icon_hash`               | The SHA-256 hex of its icon's SVG, which names its R2 object; null without an icon       |
| `is_visible`              | The owner's choice, true for a new feature; a record never writes it                     |

- `featurescript_favorites` — `user_id`, `featurescript_id` (referencing
  `featurescripts.id`, cascading, so a feature gone from the document takes
  its favorites with it) and `created_at`; one row per person and feature,
  kept until unfavorited.

**R2**:

- the example's thumbnails, under the existing
  `thumbnails/default/{elementId}/{microversionId}/{size}`, with the example's
  element and microversion;
- the icon, `featurescript-icons/{hash}.svg`, by its SVG's SHA-256 hex.

Both are written by the record that brings them. After each record, those no
row names are deleted, past an hour's grace.

**D1** `releases`: each feature's last record, keyed by its
`frontendElementId`, its icon replaced by `iconHash` and its example's
thumbnails left out ([releases.md](./releases.md#storage)).

**Source**: `categories.ts`, the categories and each one's features in order,
bundled with the Worker. Each environment shows its own branch's arrangement.

**D1** `insertables.suggested_featurescript_id`: the feature an admin suggested
for a library part, referencing `featurescripts.id`. `ON DELETE SET NULL`, so
deleting a feature's row clears every link to it.

**Configuration**: `FEATURESCRIPTS_DOCUMENT_ID`, the frontend document, in
`wrangler.jsonc`'s vars.

## Flows

### Releasing (`fs release`)

`fs release` posts the feature's record ([Storing a release](#storing-a-release--post-apireleases)),
and keeps only its example in the frontend document:

1. `fs check` requires a released feature's Feature Type Name to be the name
   `featureNameFor` makes of its tab (`robotFrame.fs` → `Robot frame`), so
   the version names and the example's name agree with the feature's.
2. After pushing the frontend studio, the release looks for the feature's
   example in the frontend workspace
   ([Finding the example](#finding-the-example)), and creates an empty Part
   Studio named `<Feature Type Name>` if there is none, saying so: "Created
   Robot frame; model an example in it before its release is hard (`fs publish`)."
3. The record names the example: its tab, its microversion, and both
   thumbnails as Onshape renders them. Staging's record takes them from the
   frontend workspace; production's from the frontend version it adds from.
   An example the release just made is empty, so the record names it without
   thumbnails. So does one Onshape has no thumbnail of.
4. A release on staging is soft. Once it reaches main, `fs publish` versions the
   frontend, holding back a feature whose example has no features, so an
   empty example is never in a frontend version. It posts each feature's
   record to staging again too, so staging shows the example as it was modeled
   after the soft release.
5. It deletes `featurescripts.json` and the feature's
   `<Feature Type Name> icon.svg` where the frontend has them. The app reads
   neither: the record holds the feature's text and icon.
6. `fs deprecate` renames the example `DEPRECATED <Feature Type Name>` when it
   is named for the feature and no other released feature's example is it,
   and deletes the same files.

A new feature shows under **Other**, with `NO_CATEGORY`, until a change adds it
to a category in `categories.ts`. The frontend document's folders are for people
browsing it in Onshape, and the app reads none of them.

### Storing a release — `POST /api/releases`

`fs` posts each feature's release record ([releases.md](./releases.md)).
`storeFeatureScript` stores it:

1. The icon, under its SVG's hash, unless that object is there already.
2. The example's thumbnails, if the record has them, under its element and
   microversion.
3. One batch:
    - the `releases` row, less the icon and the thumbnails, with its `iconHash`;
    - the feature's `featurescripts` row, upserted by `element_id`;
    - the document row, with the example's workspace and the cache version bumped.
4. `featurescripts-changed` to every client.
5. For a deprecated record, the cache version of each library with a part
   linked to it is bumped. Deleting the row cleared those links, so no
   cached library still names it.
6. Thumbnails and icons no row names, past an hour's grace. Never fatal.

The row takes the record's fields, and keeps its `id` and `is_visible`. A
`branch` record, which names no example, keeps the example the row shows. An
example with no thumbnails keeps those the row has of the same Part Studio. A
record with `deprecated: true` deletes the row instead. Posting calls Onshape
for nothing.

### Finding the example

`fs`'s `findExample` (`fs/src/cli/frontend.ts`) reads the frontend's contents, whose folder tree is in tab-bar
order, and skips any Part Studio named or foldered `DEPRECATED`:

1. A Part Studio named the feature's Feature Type Name, in any case
   ("Multi extrude" for Multi extrude). With more than one, the first after
   the Feature Studio in its folder, else the first in tab order.
2. Otherwise, the first Part Studio after the Feature Studio in its folder:
   features sharing one example sit before it, as Multi extrude and Multi
   revolve before "Multi extrude". The folder is the tab's own, and the top
   level counts as one.
3. Otherwise, none: `NO_EXAMPLE`.

A Feature Studio missing from the tree (see `docs/ONSHAPE.md`, Contents) has no
place, so only step 1 can find its example.

### Browsing

1. **FeatureScripts** sits in the page picker under Utilities, offered
   everywhere: browsing needs no document. Its page has no library search row
   or insert location, and themes the app in `AppColor.FEATURESCRIPTS`.
2. The route reads the FeatureScripts' cache version from `GET /api/versions`
   (see [platform.md](./platform.md#caching)), then `GET /api/featurescripts?v=`. The list answers every feature in
   `categories.ts`'s order, an unlisted one last, with its problems:
   `NO_EXAMPLE`, `NO_ICON` and `NO_CATEGORY`. It is the same for every caller, so it is cached as a
   library is. Hovering the page picker fetches the versions ahead, so picking
   the tab has nothing to wait for.
   The client leaves out the features the owner hid (`isHidden`) unless the
   owner is looking. A save of a hidden feature is kept, and left out of
   the list with it.
3. `FeatureScriptList` shows **Saved** first, when the signed-in caller
   has any, then one section per category (`groupByCategory`), in
   `categories.ts`'s order, and **Other** last for the features it doesn't
   list. Each section opens and closes on its own; a new one starts open.
4. The search box, in the navbar's second row where a library's is, filters
   the list on the client, every word against the name and the description,
   which the rows don't show but the popup does: it is a few dozen features,
   not an index's worth.
   While searching, Saved is left out, so each match shows once, in its
   category.
5. The bookmark on a row and in the popup saves or unsaves the feature, shown
   at once and put right by the refetch of
   `GET /api/featurescripts/favorites`. Signed out, there is no bookmark and no
   Saved.
6. Each card shows the feature's icon inline before its name, at the size
   of a line of text. `/api/featurescripts/icons/:hash` serves it from R2
   as `image/svg+xml`, immutable under its hash, with
   `Content-Security-Policy: sandbox`, and the client shows it in an `<img>`,
   so nothing in it runs.
7. Each row's outlined **Add** adds the feature in one click, as below. Its
   ⋯ menu also opens the Feature Studio it is added from (**Get
   FeatureScript**), for anyone who would rather add it to their toolbar
   Onshape's own way, and its source on GitHub (**View code**).
8. To the owner, each row and the popup carry the status card
   (`FeatureScriptStatus`), in the admin card's sections: **Build checks**,
   **Settings** (**Visible to users**, which posts to the visibility route,
   and the release's **Version**) and **Usage**.
9. A click on the row opens the popup (`openFeatureScriptMenu`), sized and
   titled as the insert menu is: the example's large thumbnail as a hero
   image across the top, then the whole description, and the footer. Without
   an example, a `SectionNotice` with the theme's puzzle piece stands in for
   the image. An example with no thumbnail yet shows neither. **Add to Part Studio** there closes the popup once sent, so the
   feature's dialog in Onshape is what shows.

### Adding a feature — `POST /api/featurescripts/:featureId/add`

1. Signed in; the body names the Part Studio (`targetPath`, a workspace).
2. Reads the feature, with the version it is added from.
3. Posts a `CustomFeature` to the Part Studio's features
   (`addPartStudioFeature`, under `retryInsert`, finished by
   `finishEvenIfDisconnected`): `featureType` the constant, `namespace`
   `d{did}::v{vid}::e{eid}::m{mvid}` of its `source_*` columns, no
   parameters.
4. Answers with the new feature's id. The client sends Onshape's
   `openFeatureDialog` client message for it (`sendOpenFeatureMessage`, as an
   insert does for its derive), so the feature's dialog opens for its
   selections, and toasts that it was added.
5. In the background, records a `FEATURE_ADD` event.

Standalone, where there is nothing to add to, no add is offered, as no insert
is. In an assembly the row's **Add**, the popup's **Add to Part Studio** and the
menu item are disabled, the buttons saying on hover that FeatureScripts can only
be added to Part Studios.

### Suggesting a feature for a part

An admin can link a library part to a released feature that makes it, such as
a custom spacer to Robot spacer or a box tube to Robot frame. The part's insert
menu then points at that feature.

1. In the part's admin card, **Suggested FeatureScript** lists every released
   feature. Choosing one, or clearing it, posts
   `POST /api/suggested-featurescript/library/:libraryId/insertable/:insertableId`
   with `featureScriptId`, null to clear. The route needs an editor, refuses a
   feature with no row, and bumps the library's cache version.
2. A link is kept across reloads, as the card's other settings are. Deleting a
   feature's row, as deprecating it does, clears its links.
3. The library response carries the link as the part's
   `suggestedFeatureScriptId`. The insert menu's
   `SuggestedFeatureScriptCallout` reads the FeatureScripts list, under its
   cache version, only for a part with one.
4. It shows "This part can also be made using the {name} FeatureScript." with
   an **Open** button. **Open** closes the insert menu and opens the
   feature's popup (`openFeatureScriptMenu`), where it can be added.
5. Nothing shows for a feature hidden from the caller. It shows in an assembly
   too, where the popup's **Add to Part Studio** is disabled.

The migration that added the column linked FRCDesign Lib's and Config Lib's
parts that a feature makes as the library does: box tube, channel, angle and
extrusion to Robot frame; hex and spline shafts to Robot shaft; the custom
spacers and pulleys to Robot spacer and Robot pulley; nut strips; and
bearing hats. Robot gear builds only custom gears, which the libraries have
none of.

Every entry point to a part (browsing, search, favorites, recents) opens the
same insert menu, so each shows the callout.

### Opening the example

**Open example** opens the example Part Studio in the frontend workspace the
last record named, in a new browser tab. It calls nothing.

### Feedback

A FeatureScript report is a source of the one feedback form
([feedback.md](./feedback.md)), as a part report is, posted to Discord by
`POST /api/feedback` with the same rate limit and diagnostics.

1. **Report an issue**, last in a row's ⋯ and right-click menu and in the
   popup's ⋯, opens the form (`openFeatureScriptReport`) titled **Report issue
   with** the feature, with the topic `FeedbackTopic.FEATURESCRIPTS` fixed.
2. It offers bug (a feature that won't add, or builds wrong, is one), feature
   request, kudos and other, as the app's topics do
   ([feedback.md](./feedback.md)). `suggestTitle` fills the
   title as for a part: "Bug: Robot frame".
3. The body carries `featureScript: { featureScriptId }`. The server reads the
   feature (`findReportedFeatureScript`), refusing one that isn't loaded, and
   the post names it with its version, links its Feature Studio in the loaded
   version, and links its source.
4. General feedback offers **FeatureScripts** as an area too, with an optional
   **FeatureScript** under it, for a report about one feature or none.
5. The post goes to `DiscordForum.FEATURESCRIPTS`, whose webhook secret is
   `DISCORD_FEATURESCRIPTS_WEBHOOK_URL`; unset, the topic refuses reports as
   any other does. The forum holds one topic and takes no errors, so a
   thread's one tag is its type's. A failed add's **Report** goes to the
   app's forum, as any error's does.

## Analytics

Adding a feature is not a use: it isn't a part, so it counts toward no
library's uses, users or part counts. It is its own event,
`EventType.FEATURE_ADD`, with `libraryId` null, as a version run is.

- **Columns**, decided in `logged-event.ts` beside `NOT_A_USE`:
  `featureType`, the feature's constant, and in the element columns its
  Feature Studio's path in the loaded version. `NOT_A_FEATURE_ADD` nulls
  `featureType` for every other event. `trackFeatureAdd` records one once
  Onshape accepted the feature. A report naming a FeatureScript is a `REPORT`
  event that sets `featureType` too, so reports can be counted per feature.
- **Reports** roll up into `daily_report_metrics` as every report does, under
  the FeatureScripts topic.
- **Rollups**, in `rollupWrites`: `daily_featurescript_metrics` (day, feature
  type → adds) and `daily_featurescript_users` (day, feature type, user), in
  `src/backend/features/analytics/schema.ts`, so distinct users
  per feature and in total come from rollups, never from scanning events.
  Keyed by feature type, which never changes for a released feature, so a
  feature's history survives its row being replaced.
- **The owner's card** reads them, and the favorites table, through
  `GET /api/featurescripts/stats`: each feature's adds, distinct users and
  favorites, all time.
- **Dashboard**: a **FeatureScripts** section on the overview
  (`GET /api/analytics/overview/featurescripts`, drawn by
  `src/frontend/features/dashboard/featurescript-usage.tsx`): adds and distinct
  users over the range, and a row per feature in the document with its adds,
  users and share of adds, unused ones at zero. The table scrolls past about
  ten rows and sorts by name, adds or users, most added first until a heading
  is clicked. A feature added in the range
  but since removed is listed by its constant. Still to come: a comparison
  against the previous season, adds per day, and a **FeatureScripts** page that
  adds each feature's reports.

## User-facing strings

[strings/featurescripts.md](../strings/featurescripts.md).

## Shared infrastructure

What this area reuses, and what each needed to stop assuming a library.

| Piece                                                             | What it does for FeatureScripts                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `thumbnailKey`, `putThumbnail`, `thumbnailUrls`, serving          | Used as they are, keyed by element and microversion                                      |
| `deleteStaleThumbnails`                                           | Takes `alsoLive`, the subjects its caller points at beyond the libraries' rows           |
| `retryInsert`, `addPartStudioFeature`, `finishEvenIfDisconnected` | Used as they are                                                                         |
| `ClientRelay`                                                     | One more message, `PushType.FEATURESCRIPTS`, sent to every client                        |
| `record` in analytics                                             | `FEATURE_ADD`, with its own columns and rollups                                          |
| The feedback form, `POST /api/feedback`                           | A `FEATURESCRIPT` source, topic and forum, and `featureScript` beside `part` in the body |

Saves are the area's own, since a library's reference insertables and
carry a configuration a feature doesn't have; they reuse the library's bookmark
(`SavedIcon`). The UI says "Saved", never "saved parts"; storage and routes
keep the name favorites. Recents stay the library's: a list this
short has little use for them.

## Invariants

- A feature is added from a version, never from a workspace, so what's added
  is what was released: its record's `source`.
- The list is the records not deprecated. The app calls Onshape for none of
  it.
- An example is a Part Studio in the **frontend**, found by `findExample` alone,
  and named by the feature's record. A `branch` record keeps the example the
  row shows.
- An icon is stored under its SVG's hash, so its url never changes and one
  stored is never rewritten.
- The credit line is never shown: `fs release` cuts it before writing the
  description.
- An icon is only ever shown as an image, never inlined into the page.
- An example's thumbnail is stored under the example's element and
  microversion, and is live while a `featurescripts` row names it.
- A feature add is never a use: it writes no library rollup, and a use never
  writes a FeatureScripts rollup.
- A feature add is recorded once, in the background, after Onshape accepted
  it.
- A feature's category and place are its `categories.ts` entry's; nothing
  else sets them.
- A part suggests at most one feature, and only one with a `featurescripts`
  row: the foreign key clears a link when its row is deleted.
- Only an editor sets a part's suggestion, and no load writes it.
- Favorites are a person's own: every favorite route answers for the caller
  alone, and the list is never cached.
- Only the owner shows or hides a feature, and no record writes
  `is_visible`, so a choice outlasts every release. Hiding
  one bumps the cache version, so no cached list still shows it.

## Failure and recovery

| What goes wrong                                 | What happens                                        | What puts it right                                          |
| ----------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------- |
| An example is renamed, moved or deleted         | `NO_EXAMPLE`, or the next Part Studio in its folder | Name it for the feature, or move it after it; release again |
| An example is left empty                        | `fs publish` holds the feature back                 | Model it                                                    |
| An example is modeled after its release         | The old thumbnail                                   | Release again, or `fs post`                                 |
| An example is empty, or has no thumbnail        | The popup shows no picture, or the last one it had  | `fs publish`, or `fs post`                                  |
| A record has no icon                            | `NO_ICON`; the generic icon                         | Its next release writes it                                  |
| A feature is new to the list                    | Last, under **Other**, with `NO_CATEGORY`           | Add it to `categories.ts`                                   |
| A library tab with a suggestion is remade       | Its new part has no suggestion                      | Set it in the part's admin card                             |
| A record is posted before examples were in them | The row keeps no example: `NO_EXAMPLE`              | `fs post --all`                                             |
| Onshape refuses the feature at its defaults     | The add fails, toasted                              | Unverified; see the open questions                          |

## Decisions

- **Records, not tabs.** `fs` posts each release to the app
  ([releases.md](./releases.md)), so the app reads none of what `fs` writes.
  A feature with no record isn't listed: every released feature has one.
- **Each feature carries its source.** Staging adds a feature from the
  backend's version, and production from the frontend's. So the version is the row's, not the
  document's, and **Get FeatureScript** opens what a Part Studio adds.
- **Icons by hash.** A record brings its icon's SVG, not a tab. Its hash names
  it, so the same icon is stored once, and a changed one gets a new url
  without a version to key it by.
- **The arrangement is in source.** Onshape's API can't make folders or
  reorder tabs ([ONSHAPE.md](../ONSHAPE.md#documents-workspaces-versions-and-microversions)), so folders couldn't be
  kept from code. `categories.ts` is reviewed like any change and needs no
  load: a category is a message, so its name is translated as the rest are.
- **The example in the record.** `fs` already reads the frontend to find the
  example, so it renders the thumbnails and posts them. The app calls Onshape
  for nothing, and has no load to run, claim or report.
- **A thumbnail is never required.** A first release makes its example empty,
  to be modeled before it is hard, so its picture is worth nothing yet. The
  feature is listed without one, and `fs publish` brings the modeled one.
- **Its own area, on shared plumbing.** A library's tables, metrics and pages
  assume parts: configurations, admin teams, uses. FeatureScripts are measured
  and shown differently, so they get their own tables, event and pages, and the
  plumbing both need is made generic once rather than built twice.
- **No webhook.** A release is posted, so a new frontend version has
  nothing to load. The webhook's `onshape_webhooks` row is deleted, so
  Onshape deactivates the webhook at its next delivery.
- **An example's edit waits for a record.** Modeling an example is many
  edits; its thumbnail changes when the feature is released again, or
  `fs publish` posts staging's record again.
- **Examples found by name and place.** An example is named for its feature,
  and one shared by several sits after them in their folder; the owner sets
  both by hand in Onshape. Each release finds it again, so a remade or swapped
  example needs no id written down anywhere.
- **The version to the owner alone.** The panel shows users what a feature
  does, not which release is loaded; the owner checks it in the card.
- **The description, for now, without the credit, in the popup.** `"Feature
Type Description"` is already written for every released feature, and is
  what Onshape shows in its own tooltip. Its credit line is for Onshape's
  tooltip, where a feature sits among everyone's; in the app every feature has
  the same author. Rows show the name alone, so a list reads at a glance.
- **A thumbnail as the hero, an icon in the list.** A list of features reads
  by name, and the icon is what Onshape's own toolbar shows beside one; the
  example is what a feature does, worth the space only once one is chosen.
- **A menu holds what no button does.** Adding and saving each have a
  button on the row and in the popup, so their menus leave them out rather
  than offer the same action twice.
- **Feedback through the one form.** A FeatureScript report differs from a
  part's only in what it names, so it is a source of the same form and route,
  and is rate limited and counted with every other report.
- **Added at defaults, then opened.** The API can add a feature only whole,
  so it is added at its defaults, failing until its selections are made, and
  the client then opens its dialog with `openFeatureDialog`, which leaves the
  person where clicking the feature in Onshape's toolbar would.
- **Filtered on the client.** A few dozen features need no search index.
- **A suggestion is an admin's setting, linked to the feature.** Which parts
  a feature replaces is a judgment about the library, like its other admin
  settings. A foreign key, not the feature's type, so deprecating a feature
  takes its links with it rather than leaving names nothing resolves.
- **Suggested, not converted.** The library parts a feature makes stay as
  they are, modeled by hand. The callout points at the feature instead of
  backing those parts with it.
- **A callout in an assembly too.** It tells someone the feature exists
  wherever they meet the part, though it can only be added to a Part Studio.
- **A suggestion's add is a plain add.** Opening the popup from a part isn't
  counted, as no open is; an add from it records `FEATURE_ADD` like any
  other.
- **Categories from the document's folders.** The frontend document is what
  people browse in Onshape too, and its folders already sort it; reading them
  keeps one arrangement for both, with no list of categories to keep in step in
  either repo. Filing a new feature is a step by hand, since the API can't
  move tabs into folders.
- **The owner's controls in a card, not a menu.** A part's admin card already
  gathers what an editor can see and change about it behind one icon; the
  same shape keeps the switch, the version and the problems together, and
  out of a user's way.
- **Hiding keeps saves.** A hidden feature's saves are left out of the
  list while it is hidden, so showing it again loses nothing. A library's hide
  does the same. A new feature starts shown: a
  release is already reviewed in its pull request.
- **One save per feature, without a configuration or an order.** A feature
  has nothing to configure, and a list this short is ordered well enough by
  when each was saved. Should features take default options, a save can take
  a saved part's shape: a name, a selection and an order
  ([saved-parts.md](./saved-parts.md)).
- **Opens aren't counted.** Only an add is recorded; counting how often a
  feature's popup is opened would need a call from the client for each,
  and can be added beside `FEATURE_ADD` if adds alone don't say enough.

## Open questions

Each wants a check from the testbench before building on it, and an entry in
[ONSHAPE.md](../ONSHAPE.md) once answered:

- Whether `POST /partstudios/.../features` accepts a custom feature with no
  parameters, filling its defaults, as it does for std features.
- Whether adding a feature this way puts it in the document's or the user's
  toolbar.
- That `openFeatureDialog` opens a custom feature added at its defaults, as it
  does a derive.

_Last reviewed: 2026-11-12_
