# FeatureScripts: strings

What [featurescripts.md](../architecture/featurescripts.md) shows a person, listed so
its wording can be reviewed. Update it in the same commit as the messages it
lists, and mark a new or reworded one **⚑** until it's been reviewed.
Each is a message in `src/frontend/messages/en.json`, keyed `featureScripts…`;
the section marked proposed isn't built yet. A feature's name and
description come from its release record, or the manifest, and are parameters, not
messages.

## The tab and its cards

| String                                                                | Kind            | Where                                                              | When                                                             | Review                                  |
| --------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------- |
| "FeatureScripts"                                                      | Page name       | The page picker, under Utilities                                   | Always                                                           | **⚑** New                               |
| "Search FeatureScripts..."                                            | Placeholder     | The navbar's second row                                            | Always                                                           | **⚑** New                               |
| "Get FeatureScript" / "Open example" / "View code"                    | Menu items      | A card's ⋯ menu; the popup's ⋯ has Get FeatureScript and View code | Open example with an example; View code with a source            | **⚑** New: Get FeatureScript, View code |
| "Add"                                                                 | Outlined button | Each row, before the bookmark                                      | In a Part Studio or an assembly; none standalone                 | **⚑** New                               |
| "FeatureScripts can only be added to Part Studios."                   | Tooltip         | On the disabled Add, row or popup                                  | In an assembly                                                   | **⚑** New                               |
| "Auto Assembly can place its parts."                                  | Tooltip         | On the Auto Assembly icon after a card's name                      | The feature declares parts for Auto Assembly                     | **⚑** New                               |
| "Saved"                                                               | Section title   | Top of the list                                                    | Signed in, with a saved feature, not searching                   | **⚑** New                               |
| "Lightening" / "Parts" / "Profiles" / "Belts" / "Utilities" / "Other" | Section titles  | The list, after Saved                                              | Each category in `categories.ts`; Other for what it doesn't list | **⚑** New                               |
| "Save" / "Unsave"                                                     | Button title    | A card's bookmark; the popup's bookmark                            | Signed in                                                        | **⚑** New                               |
| "Failed to save {name}." / "Failed to unsave {name}."                 | Error toast     |                                                                    | The toggle failed, without a worded reason                       | **⚑** New                               |
| "Loading FeatureScripts..."                                           | Loading         | In place of the list                                               | The list is being read                                           | **⚑** New                               |
| "Failed to load FeatureScripts."                                      | Page error      | In place of the list                                               | The list couldn't be read                                        | **⚑** New                               |
| "No FeatureScripts yet" / "No FeatureScripts match your search"       | Empty notice    | In place of the list                                               | Nothing loaded / no match                                        | **⚑** New                               |

## The popup

| String                                                                                                                                                        | Kind              | Where                                                            | When                                                                  | Review    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- | --------- |
| "{name}"                                                                                                                                                      | Popup title       | Beside the feature's icon                                        | Opened from a row                                                     |           |
| "No example yet"                                                                                                                                              | Empty state title | In place of the hero image                                       | The feature has no example Part Studio                                | **⚑** New |
| "Auto assembly enabled"                                                                                                                                       | Notice title      | Under the description                                            | The feature declares parts for Auto Assembly                          | **⚑** New |
| "This FeatureScript can define parts that can be placed automatically in an assembly using the Assemble FeatureScript parts button in the Auto Assembly tab." | Notice            | Under it                                                         | Same                                                                  | **⚑** New |
| "Auto Assembly"                                                                                                                                               | Button            | Under that                                                       | Same, in an assembly; opens the tab                                   |           |
| "Tips"                                                                                                                                                        | Section title     | Under that                                                       | The feature has tips: Robot frame                                     | **⚑** New |
| "Move the frame"                                                                                                                                              | Tip title         | In Tips                                                          | Robot frame                                                           | **⚑** New |
| "Click one of its nine points."                                                                                                                               | Tip               | Under it, over an animation of them                              | Same                                                                  | **⚑** New |
| "Place it another way"                                                                                                                                        | Tip title         | In Tips                                                          | Robot frame                                                           | **⚑** New |
| "Change \<parameter>."                                                                                                                                        | Tip               | Under it, over a picture of each: Edge, Face, Holes, Point       | Same; \<parameter> is Selection type, which shows the dialog on hover | **⚑** New |
| "Keep parts at the end"                                                                                                                                       | Tip title         | In Tips                                                          | Robot frame                                                           | **⚑** New |
| "\<parameter> makes the blue holes follow it."                                                                                                                | Tip               | Under it, over an animation of a bracket stretching with a frame | Same; Tie holes to end                                                | **⚑** New |
| "Hide the blue"                                                                                                                                               | Tip title         | In Tips                                                          | Robot frame                                                           | **⚑** New |
| "Turn off \<parameter>."                                                                                                                                      | Tip               | Under it, over a picture of each: "On", "Off"                    | Same; Color tied holes                                                | **⚑** New |
| "Open example"                                                                                                                                                | Button            | The footer                                                       | The feature has an example                                            | **⚑** New |
| "Add to Part Studio"                                                                                                                                          | Button            | The footer, last                                                 | In a Part Studio or an assembly                                       | **⚑** New |
| "Adding {name}..."                                                                                                                                            | Loading toast     |                                                                  | The add started                                                       | **⚑** New |
| "Added {name}."                                                                                                                                               | Success toast     |                                                                  | The add landed; its dialog opens in Onshape                           | **⚑** New |
| "Failed to add {name}."                                                                                                                                       | Error toast       |                                                                  | Onshape refused it, without a worded reason                           | **⚑** New |
| "Onshape timed out while adding. If your feature doesn't appear, file a report."                                                                              | Error toast       |                                                                  | Onshape gave no answer in 60 s; worded by the server                  | **⚑** New |

## A part's insert menu

| String                                                       | Kind           | Where                       | When                                  | Review    |
| ------------------------------------------------------------ | -------------- | --------------------------- | ------------------------------------- | --------- |
| "This part can also be made using the {name} FeatureScript." | Callout        | Top of a part's insert menu | An admin suggested a released feature | **⚑** New |
| "Open"                                                       | Callout button | In it, with the launch icon | Same; opens the feature's popup       | **⚑** New |

## The owner's card

A status icon beside each row's name and in the popup's footer, opening a hover
card with a part's admin card's sections. The owner's alone.

| String                                                                                     | Kind            | Where                     | When                                       | Review         |
| ------------------------------------------------------------------------------------------ | --------------- | ------------------------- | ------------------------------------------ | -------------- |
| "{name}"                                                                                   | Card title      | Beside the feature's icon | Always                                     |                |
| "Build checks"                                                                             | Section title   | The card                  | It has a problem                           | **⚑** New      |
| "No example"                                                                               | Callout         | In it                     | `NO_EXAMPLE`                               | **⚑** New      |
| "Name a Part Studio \"{name}\", or put one after it in its folder, then release it again." | Callout tooltip | On it                     | Same                                       | **⚑** Reworded |
| "No icon"                                                                                  | Callout         | In it                     | `NO_ICON`                                  | **⚑** New      |
| "Give it an \"Icon\", then release it again."                                              | Callout tooltip | On it                     | Same                                       | **⚑** Reworded |
| "No category"                                                                              | Callout         | In it                     | `NO_CATEGORY`                              | **⚑** New      |
| "Add it to a category in categories.ts."                                                   | Callout tooltip | On it                     | Same                                       | **⚑** New      |
| "Settings"                                                                                 | Section title   | The card                  | Always                                     | **⚑** New      |
| "Visible to users"                                                                         | Switch row      | In it                     | Always                                     | **⚑** New      |
| "Version"                                                                                  | Row label       | In it                     | Always                                     | **⚑** New      |
| "v{version}" / "Unknown"                                                                   | Row value       | Beside it                 | The manifest gave one / didn't             | **⚑** New      |
| "Usage"                                                                                    | Section title   | The card                  | Always                                     | **⚑** New      |
| "Adds" / "Users" / "Saved by"                                                              | Stat labels     | In it, under each number  | Always, all time                           | **⚑** New      |
| "Failed to hide {name}." / "Failed to show {name}."                                        | Error toast     |                           | The switch failed, without a worded reason | **⚑** New      |

## Feedback

The form itself is [feedback.md](../architecture/feedback.md)'s; these are what a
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
