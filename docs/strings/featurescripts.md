# FeatureScripts: strings

What [featurescripts.md](../architecture/featurescripts.md) shows a person.
Each is a message in `src/frontend/messages/en.json`, keyed `featureScripts…`;
the section marked proposed isn't built yet. A feature's name and
description come from its release record, or the manifest, and are parameters, not
messages.

## The tab and its cards

| String                                                          | Kind            | Where                                                              | When                                                          | Review                                  |
| --------------------------------------------------------------- | --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------- | --------------------------------------- |
| "FeatureScripts"                                                | Page name       | The page picker, under Utilities                                   | Always                                                        | **⚑** New                               |
| "Search FeatureScripts..."                                      | Placeholder     | The navbar's second row                                            | Always                                                        | **⚑** New                               |
| "Get FeatureScript" / "Open example" / "View code"              | Menu items      | A card's ⋯ menu; the popup's ⋯ has Get FeatureScript and View code | Open example with an example; View code with a source         | **⚑** New: Get FeatureScript, View code |
| "Add"                                                           | Outlined button | Each row, before the heart                                         | In a Part Studio or an assembly; none standalone              | **⚑** New                               |
| "FeatureScripts can only be added to Part Studios."             | Tooltip         | On the disabled Add, row or popup                                  | In an assembly                                                | **⚑** New                               |
| "Favorites"                                                     | Section title   | Top of the list                                                    | Signed in, with a favorite, not searching                     | **⚑** New                               |
| "{folder}" / "Other"                                            | Section titles  | The list, after Favorites                                          | Each folder in the frontend document; Other for its top level | **⚑** New: Other                        |
| "Favorite" / "Unfavorite"                                       | Button title    | A card's heart; the popup's heart                                  | Signed in                                                     | **⚑** New                               |
| "Failed to favorite {name}." / "Failed to unfavorite {name}."   | Error toast     |                                                                    | The toggle failed, without a worded reason                    | **⚑** New                               |
| "Loading FeatureScripts..."                                     | Loading         | In place of the list                                               | The list is being read                                        | **⚑** New                               |
| "Failed to load FeatureScripts."                                | Page error      | In place of the list                                               | The list couldn't be read                                     | **⚑** New                               |
| "No FeatureScripts yet" / "No FeatureScripts match your search" | Empty notice    | In place of the list                                               | Nothing loaded / no match                                     | **⚑** New                               |

## The popup

| String                                                                           | Kind              | Where                      | When                                                 | Review    |
| -------------------------------------------------------------------------------- | ----------------- | -------------------------- | ---------------------------------------------------- | --------- |
| "{name}"                                                                         | Popup title       | Beside the feature's icon  | Opened from a row                                    |           |
| "No example yet"                                                                 | Empty state title | In place of the hero image | The feature has no example Part Studio               | **⚑** New |
| "Open example"                                                                   | Button            | The footer                 | The feature has an example                           | **⚑** New |
| "Add to Part Studio"                                                             | Button            | The footer, last           | In a Part Studio or an assembly                      | **⚑** New |
| "Adding {name}..."                                                               | Loading toast     |                            | The add started                                      | **⚑** New |
| "Added {name}."                                                                  | Success toast     |                            | The add landed; its dialog opens in Onshape          | **⚑** New |
| "Failed to add {name}."                                                          | Error toast       |                            | Onshape refused it, without a worded reason          | **⚑** New |
| "Onshape timed out while adding. If your feature doesn't appear, file a report." | Error toast       |                            | Onshape gave no answer in 60 s; worded by the server | **⚑** New |

## The owner's card

A status icon beside each row's name and in the popup's footer, opening a hover
card with a part's admin card's sections. The owner's alone.

| String                                                               | Kind            | Where                        | When                                       | Review                           |
| -------------------------------------------------------------------- | --------------- | ---------------------------- | ------------------------------------------ | -------------------------------- |
| "{name}"                                                             | Card title      | Beside the feature's icon    | Always                                     |                                  |
| "Build checks"                                                       | Section title   | The card                     | It has a problem                           | **⚑** New                        |
| "No example"                                                         | Callout         | In it                        | `NO_EXAMPLE`                               | **⚑** New                        |
| "Name a Part Studio \"{name}\", or put one after it in its folder."  | Callout tooltip | On it                        | Same                                       | **⚑** New                        |
| "No icon"                                                            | Callout         | In it                        | `NO_ICON`                                  | **⚑** New                        |
| "Give it an \"Icon\", then release it again."                        | Callout tooltip | On it                        | Same                                       | **⚑** Reworded                   |
| "Failed to load"                                                     | Callout         | In it                        | `LOAD_FAILED`                              | **⚑** New                        |
| "The last load of this feature failed. Reload to try again."         | Callout tooltip | On it                        | Same                                       | **⚑** New                        |
| "Settings"                                                           | Section title   | The card                     | Always                                     | **⚑** New                        |
| "Visible to users"                                                   | Switch row      | In it                        | Always                                     | **⚑** New                        |
| "Version"                                                            | Row label       | In it                        | Always                                     | **⚑** New                        |
| "v{version}" / "Unknown"                                             | Row value       | Beside it                    | The manifest gave one / didn't             | **⚑** New                        |
| "Usage"                                                              | Section title   | The card                     | Always                                     | **⚑** New                        |
| "Adds" / "Users" / "Favorites"                                       | Stat labels     | In it, under each number     | Always, all time                           | **⚑** New                        |
| "Failed to hide {name}." / "Failed to show {name}."                  | Error toast     |                              | The switch failed, without a worded reason | **⚑** New                        |
| "Reload"                                                             | Button          | Admin settings, FRCDesignApp | The owner's alone; starts a load           | **⚑** Was the header's "Refresh" |
| "Reloading FeatureScripts. The list updates when the load finishes." | Info toast      |                              | The load started                           | **⚑** New                        |
| "Failed to reload FeatureScripts."                                   | Error toast     |                              | The load couldn't start                    | **⚑** New                        |

## Load status

The owner's callout above **Reload** in the admin settings, under
FRCDesignApp. `{version}` is the frontend version's name and `{when}` the
time it ended, "5 minutes ago". A load reads a version only for a feature
with no release.

| String                                                                                                                 | Kind            | Where            | When                                          | Review    |
| ---------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------- | --------------------------------------------- | --------- |
| "Loading FeatureScripts..."                                                                                            | Callout         | Above **Reload** | A load is running                             | **⚑** New |
| "Loaded {version} {when}: 1 feature." / "...: {count} features."                                                       | Callout         | Same             | The last load wrote                           | **⚑** New |
| "Loaded {version} {when}, but its 1 feature failed to load." / "..., but {failed} of {count} features failed to load." | Warning callout | Same             | It wrote, and some features are `LOAD_FAILED` | **⚑** New |
| "Loaded {when}: 1 feature." / "...: {count} features."                                                                 | Callout         | Same             | The last load wrote, and read no version      | **⚑** New |
| "Loaded {when}, but its 1 feature failed to load." / "..., but {failed} of {count} features failed to load."           | Warning callout | Same             | Same, and some features are `LOAD_FAILED`     | **⚑** New |
| "{version} is loaded; checked {when}."                                                                                 | Callout         | Same             | Nothing changed since the last load           | **⚑** New |
| "Up to date; checked {when}."                                                                                          | Callout         | Same             | Same, and it read no version                  | **⚑** New |
| "The load of {version} failed {when}."                                                                                 | Error callout   | Same             | It failed after reading the version           | **⚑** New |
| "The last load failed {when}, before it read a version."                                                               | Error callout   | Same             | It failed before                              | **⚑** New |
| "No load on record. Reload to start one."                                                                              | Callout         | Same             | None in the last 30 days                      | **⚑** New |
| "Details"                                                                                                              | Callout button  | In a failure's   | Always                                        | **⚑** New |
| "Last FeatureScripts load"                                                                                             | Modal title     | **Details**      | Always                                        | **⚑** New |
| "Version" / "Started" / "Finished" / "Error"                                                                           | Labels          | In it            | Version and Finished once known               | **⚑** New |

## Feedback

The form itself is [feedback.md](./feedback.md)'s; these are what a
FeatureScript report adds to it.

| String                                        | Kind                | Where                                                          | When                                                       | Review    |
| --------------------------------------------- | ------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- | --------- |
| "Report an issue"                             | Menu item           | A row's ⋯ and right-click menu; the popup's ⋯, after a divider | Always                                                     |           |
| "Report issue with {name}"                    | Form title          | The feedback form                                              | Opened from a feature                                      | **⚑** New |
| "FeatureScripts"                              | Area option         | The form's About                                               | Opened from settings or `/feedback`, never from an error   | **⚑** New |
| "FeatureScript" / "None in particular"        | Select, placeholder | Under it                                                       | FeatureScripts is chosen                                   | **⚑** New |
| "Bug" / "Feature request" / "Kudos" / "Other" | Type options        | The form                                                       | A FeatureScript report, or the FeatureScripts area         |           |
| "{type}: {name}"                              | Suggested title     | The form's title field                                         | From a feature's menu, until the reporter writes their own |           |

## The dashboard

On the overview, over the picked range. Messages are keyed `dashboardFeatureScripts…`.

| String                                 | Kind           | Where                   | When                                                      | Review    |
| -------------------------------------- | -------------- | ----------------------- | --------------------------------------------------------- | --------- |
| "FeatureScripts"                       | Section title  | The overview            | Always                                                    | **⚑** New |
| "Features added" / "Users"             | Tile labels    | The section             | Always                                                    | **⚑** New |
| "Feature" / "Adds" / "Users" / "Share" | Column headers | The section's table     | Always; every feature, unused ones at zero                | **⚑** New |
| "{featureType} (removed)"              | Feature name   | A row of the table      | A feature added in the range is no longer in the document | **⚑** New |
| "No FeatureScripts are loaded."        | Empty notice   | In place of the table   | The frontend document has no features                     | **⚑** New |
| "Loading FeatureScripts..."            | Loading        | In place of the section | The section's query is loading                            | **⚑** New |
