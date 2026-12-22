# Library pages: strings

The library's pages, which have no architecture document of their own; how a
document loads is in [loading.md](../architecture/loading.md). Messages are
keyed `groupPage…`, `changesBadge…`, `library…`, `insert…` and `splashScreen…` in
`src/frontend/messages/en.json`. Only what has moved into the catalog is
listed so far: the rest join as their strings move there.

## Splash screen

The modal everybody sees once on launch, until a card is picked; somebody with
a tab already can close it instead: `src/frontend/components/splash-screen.tsx`.
Each card shows the tab's name and its
navbar icon over a description. FIRST's trademark notice under the cards is
fixed wording, kept in the code.

| String                                                  | Kind             | Where                             | When   | Review    |
| ------------------------------------------------------- | ---------------- | --------------------------------- | ------ | --------- |
| "Welcome to the FRCDesignApp!"                          | Notice title     | Top of the modal                  | Always |           |
| "Parts library for FRC®" / "Parts library for FTC®"     | Card description | FRCDesignLib's card / ConfigLib's | Always | **⚑** New |
| "Add custom features to your Part Studios"              | Card description | FeatureScripts' card              | Always | **⚑** New |
| "Push and pull versions between linked documents"       | Card description | Version Manager's card            | Always | **⚑** New |
| "Quickly add hardware to an assembly"                   | Card description | Auto Assembly's card              | Always | **⚑** New |
| "Visualize the distribution of weight in an assembly"   | Card description | Mass Analysis's card              | Always | **⚑** New |
| "An Onshape extension that inserts and mates FRC parts" | Card description | FRCShaper's card                  | Always | **⚑** New |

## Navbar

| String        | Kind              | Where                                     | When   | Review    |
| ------------- | ----------------- | ----------------------------------------- | ------ | --------- |
| "FRC" / "FTC" | Segmented control | Beside the page picker                    | Always | **⚑** New |
| "Libraries"   | Menu heading      | Page picker, over the program's libraries | Always | **⚑** New |

## Menus

| String                                                                                        | Kind                | Where                                         | When                                                  | Review                                                                                                              |
| --------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| "Saved" / "Document"                                                                          | Menu sections       | A part's menu; a saved part's and a recent's  | As each applies                                       | **⚑** "Saved" was "Favorites"; "Configuration" is gone                                                              |
| "Update references"                                                                           | Menu item           | The Admin section of a part's or group's menu | An editor or above                                    | **⚑** New                                                                                                           |
| "Reorder..."                                                                                  | Menu item           | The Admin section of a group's menu           | On the library's home page                            | **⚑** New                                                                                                           |
| "Show all elements" / "Hide all elements"                                                     | Menu items          | The Admin section of a group's menu           | An editor or above                                    |                                                                                                                     |
| "Delete group" / "Are you sure you want to delete {name}? This is a very destructive action." | Confirm title, body | Modal                                         | **Delete** in a group's Admin menu                    | **⚑** Was "Are you sure you want to delete {name}? All saved parts which reference it will be permanently deleted." |
| "Updating references..."                                                                      | Loading toast       |                                               | While the update runs                                 | **⚑** New                                                                                                           |
| "Updated references."                                                                         | Success toast       |                                               | Something moved                                       | **⚑** New                                                                                                           |
| "References are already up to date."                                                          | Success toast       |                                               | Nothing was out of date                               | **⚑** New                                                                                                           |
| "Failed to update references."                                                                | Error toast         |                                               | The update failed for a reason the server didn't word | **⚑** New                                                                                                           |

## Row buttons

Every part row (a group's, Saved's, Recently Used's) carries the same
outlined button, before its bookmark and ⋯; the button is
`src/frontend/features/insert/components/quick-insert-button.tsx`. It is the
only quick insert: the menus offer none. In an assembly it fastens wherever
the part has a mate connector, whatever the insert menu's **Fasten** is set to.
The insert menu's remaining tips are in
`src/frontend/features/insert/insert-tips.ts`.

| String                                                                            | Kind              | Where                  | When                                                            | Review    |
| --------------------------------------------------------------------------------- | ----------------- | ---------------------- | --------------------------------------------------------------- | --------- |
| "Insert" / "Derive"                                                               | Outlined button   | Each part row          | In an assembly / a Part Studio; none standalone                 | **⚑** New |
| "Assemblies can't be derived into a Part Studio."                                 | Tooltip           | On the disabled button | An assembly's row, in a Part Studio                             | **⚑** New |
| "Tip: you can insert a part even while the part's thumbnail is still generating." | Tip toast         |                        | The insert menu's preview is still rendering                    |           |
| "Sign in to Onshape to see a preview of your selection." / "Sign in"              | Tip toast, button |                        | Signed out, after changing a non-generated part's configuration |           |
| "Still inserting {name}. Onshape is taking longer than usual..."                  | Loading toast     |                        | An insert has gone 15 s without an answer                       | **⚑** New |
| "Onshape timed out while inserting. If your part doesn't appear, file a report."  | Error toast       |                        | Onshape gave no answer in 60 s; worded by the server            | **⚑** New |

## Insert menu preview

The live preview of the configuration picked, at the top of the insert menu:
`PreviewImage` in `src/frontend/features/thumbnails/components/thumbnail.tsx`.

| String                                                              | Kind                | Where             | When                                           | Review |
| ------------------------------------------------------------------- | ------------------- | ----------------- | ---------------------------------------------- | ------ |
| "Part failed to regenerate." / "Your configuration may be invalid." | Notice, description | In the preview    | The configuration builds no part               |        |
| "The thumbnail could not be loaded."                                | Notice              | In the preview    | The render failed or timed out                 |        |
| "You can still insert the part." / "You can still derive the part." | Notice description  | Under that notice | Inside Onshape, in an assembly / a Part Studio |        |

## Configuration panel

The insert menu's parameters, and Auto Assembly's:
`ParameterInput` in `src/frontend/components/parameter-input.tsx`. A
parameter's own name labels its row. A color's picker shows hex codes and swatches, and no text of its own.

| String                                                                 | Kind      | Where                         | When                                                                         | Review    |
| ---------------------------------------------------------------------- | --------- | ----------------------------- | ---------------------------------------------------------------------------- | --------- |
| "Color"                                                                | Row label | A color's red, green and blue | A part spells a color out as three parameters: one picker in the first's row | **⚑** New |
| "Filled with a unique value, so each derive is its own configuration." | Tooltip   | A derivation variable's row   | A part has a derivation variable                                             |           |

## Home page

A library's sections and its list of groups:
`src/frontend/routes/app/library/$libraryId/index.tsx`. The Saved section's
strings are in [saved-parts.md](./saved-parts.md).

| String                                         | Kind                                 | Where                               | When                           | Review                       |
| ---------------------------------------------- | ------------------------------------ | ----------------------------------- | ------------------------------ | ---------------------------- |
| "Recently Used" / "Search Results"             | Section titles                       | The home page                       | Always / while searching       |                              |
| "Loading groups..." / "Failed to load groups." | Notice                               | In place of the groups              | Loading / it failed            |                              |
| "No groups found"                              | Notice, with Add group for an editor | Same                                | The library has no groups      |                              |
| "Drag to reorder" / "Save order"               | Bar label, button                    | The bar at the bottom of the screen | After a group's **Reorder...** | **⚑** New; shared with Saved |

## Group page

| String                                    | Kind                           | Where                 | When                                                      | Review                              |
| ----------------------------------------- | ------------------------------ | --------------------- | --------------------------------------------------------- | ----------------------------------- |
| "Group not found"                         | Page notice                    | In place of the group | The url names a group the library doesn't have            |                                     |
| "Loading document from Onshape..."        | Loading notice, with a spinner | In place of the list  | The group has no elements yet and its document is loading | **⚑** New                           |
| "This group failed to load."              | Notice                         | Same                  | No elements, not loading, and its last load failed        |                                     |
| "Reload outdated documents to try again." | Notice description             | Under it              | Same                                                      | **⚑** Dropped "or delete the group" |
| "This group has no visible elements"      | Notice                         | Same                  | It loaded, but every element is hidden from users         |                                     |
| "All elements are hidden by filters"      | Notice, with Clear filters     | Same                  | The vendor filters leave nothing                          |                                     |

## Insert menu list

A generated part's configurations as rows, in the insert menu:
`src/frontend/features/generated-parts/components/configuration-list.tsx` and
the toggle in `src/frontend/features/insert/components/insert-menu.tsx`,
messages keyed `catalog…` and `insertMenuView…`. The columns and filters show
their parameters' and options' names, from Onshape, and a vendor tag its code.

| String                     | Kind                       | Where                         | When                                               | Review    |
| -------------------------- | -------------------------- | ----------------------------- | -------------------------------------------------- | --------- |
| "Configure" / "List"       | Segmented control          | The top of the insert menu    | A configurable generated part some vendor sells    | **⚑** New |
| "Search"                   | Placeholder                | Top of the list               | List                                               | **⚑** New |
| "Filters"                  | Icon button's tooltip      | Beside the search box         | List                                               | **⚑** New |
| "Clear filters"            | Icon button's tooltip      | Beside the search box         | List                                               | **⚑** New |
| "Vendor"                   | Filter label, column title | First filter and first column | A Vendor parameter, or a studio made by one vendor | **⚑** New |
| "Part number"              | Column title               | Last column                   | Some row shown has a part number                   | **⚑** New |
| "1 part" / "{count} parts" | Card text                  | Each category card, last      | More than 50 parts across categories               | **⚑** New |
| "No parts match"           | Empty state                | In place of the rows          | The filters leave none                             | **⚑** New |
| "Failed to load parts"     | Notice, with report        | In place of the list          | The configurations failed to load                  | **⚑** New |

## Reloading documents

The reload buttons in a library's admin settings, and the confirmation each
opens. `{library}` is the library chosen under **Settings for**, which need not
be the one shown.

| String                                                                                         | Kind          | Where                  | When                    | Review                      |
| ---------------------------------------------------------------------------------------------- | ------------- | ---------------------- | ----------------------- | --------------------------- |
| "Reload"                                                                                       | Button        | Beside each reload row | Editor or above / owner |                             |
| "Reload outdated documents" / "Reload all documents"                                           | Modal title   | The confirmation       | Clicking the button     |                             |
| "Reload the documents in {library} with a new version or a failed load?"                       | Modal text    | Same                   | Outdated documents      | **⚑** Was "in this library" |
| "Are you sure you want to reload every document in {library}? This is an expensive operation." | Modal text    | Same                   | All documents           | **⚑** Was "in this library" |
| "Reload documents" / "Cancel"                                                                  | Modal buttons | Same                   | Always                  |                             |

## Change badges

On group and part cards in admin mode, after the build status icon, and on a
parent's row in the Version Manager; see
[version-manager.md](../architecture/version-manager.md).

| String                                                                         | Kind    | Where                             | When                                                              | Review    |
| ------------------------------------------------------------------------------ | ------- | --------------------------------- | ----------------------------------------------------------------- | --------- |
| "1 change" / "{count} changes"                                                 | Badge   | Beside a group's or parent's name | Its document's workspace has edits its last version doesn't carry |           |
| "1 change since the last version." / "{count} changes since the last version." | Tooltip | On that badge                     | Hovering it                                                       |           |
| "Changed"                                                                      | Badge   | Beside a part's name              | Its tab changed since the version the library holds               | **⚑** New |
