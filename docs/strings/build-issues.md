# Build issues and the admin card: strings

What [build-issues.md](../architecture/build-issues.md) shows an editor. Every
string is a message in `src/frontend/messages/en.json`, keyed
`buildIssue…` for the checks and `adminCard…` for the rest.

## Build checks

One callout per issue in the card's **Build checks** section. The description
sits in an info tooltip at the callout's end.

| Title                                                                                           | Description                                                                                            | Severity | On                | Raised when                                                                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------- | ----------------- | -------------------------------------------------------------------------------------------------- |
| "Thumbnail failed to render"                                                                    | "Use Reload thumbnail to try again."                                                                   | Error    | Document, element | The load's render never landed                                                                     |
| "No document thumbnail set"                                                                     | —                                                                                                      | Warning  | Document          | The Onshape document has no thumbnail tab                                                          |
| "No vendors found"                                                                              | —                                                                                                      | Info     | Element           | No vendor in its name or configuration options                                                     |
| "Part studio has no parts"                                                                      | —                                                                                                      | Error    | Element           | The part studio's default configuration has no parts                                               |
| "Every element is hidden"                                                                       | —                                                                                                      | Error    | Document          | No element of the document is visible to users                                                     |
| "Too many configurations to index"                                                              | "Stop indexing parameters to get under {512}."                                                         | Warning  | Element           | The indexed parameters make over 512 configurations                                                |
| "Indexing is off"                                                                               | "Elements with {128}+ configurations must be enabled manually."                                        | Warning  | Element           | 128 to 512 configurations, and indexing not switched on                                            |
| "Part studio has more than one part"                                                            | —                                                                                                      | Error    | Element           | The default configuration has more than one part                                                   |
| "A configuration has more than one part" / "{n} configurations have more than one part"         | —                                                                                                      | Error    | Element           | The default has one part, but some indexed configurations have more. Links to the first            |
| "A configuration has no open composite part" / "{n} configurations have no open composite part" | "Composite parts must be consistent across all configurations."                                        | Error    | Element           | The default is an open composite, but some indexed configurations aren't. Links to the first       |
| "First mate connector is unstable"                                                              | "The first mate connector must be stable across all configurations."                                   | Error    | Element           | A configuration can suppress the first mate connector, or one before it, or it fails to regenerate |
| "Some elements failed to load"                                                                  | —                                                                                                      | Error    | Document          | One or more of its tabs failed in the last load                                                    |
| "Document isn't public"                                                                         | "Only people it's shared with can insert or download its parts. Make it public from Share in Onshape." | Error    | Document          | Onshape doesn't report the document as public. **⚑** New                                           |
| "Document failed to load"                                                                       | —                                                                                                      | Error    | Document          | The last load threw before saving                                                                  |
| "Document not loaded yet"                                                                       | "Use Reload if it doesn't start loading."                                                              | Warning  | Document          | Added, and its first load hasn't saved                                                             |

## Card header

| String                                                  | Kind           | Where                                                 | When                                                                                                | Review                                  |
| ------------------------------------------------------- | -------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------- |
| "All checks pass"                                       | Badge          | Under the name                                        | No issues                                                                                           |                                         |
| "{n} error(s)" / "{n} warning(s)" / "{n} info"          | Badges         | Under the name                                        | One per severity present                                                                            | **⚑** "Info" never pluralizes: "2 info" |
| "Part studio" / "Assembly"                              | Tooltip        | The element-type icon beside the name                 | An element's card                                                                                   |                                         |
| "Generated by FeatureScript."                           | Tooltip        | The badge beside the version age                      | A generated part's card                                                                             |                                         |
| "Unknown"                                               | Label          | Version age, top right                                | No pinned version yet                                                                               |                                         |
| "Being loaded from Onshape in the background."          | Tooltip        | The spinner in place of the version age               | Its document is loading                                                                             |                                         |
| "Awaiting approval"                                     | Badge          | Beside a document's name in the list, not in the card | A new version is held for an editor                                                                 |                                         |
| "Build checks" / "Settings" / "Configuration" / "Usage" | Section titles | The card's folding sections                           | Build checks only with issues; Configuration only with parameters; Configuration only on an element |                                         |

## Settings section

| String                                                                                     | Kind               | Where             | When                                                               | Review                |
| ------------------------------------------------------------------------------------------ | ------------------ | ----------------- | ------------------------------------------------------------------ | --------------------- |
| "Visible to users"                                                                         | Switch label       | Element settings  | Always                                                             |                       |
| "Hide elements"                                                                            | Confirm title      | Modal             | Switching an element off, or hiding a whole document from its menu |                       |
| "Hide these elements from users? Their saved parts are kept for when they're shown again." | Confirm body       | Modal             | Same                                                               | **⚑** Was "favorites" |
| "Showing part(s)..." / "Hiding part(s)..."                                                 | Loading toast      |                   | While the write runs; singular for one part                        |                       |
| "Part(s) shown." / "Part(s) hidden."                                                       | Success toast      |                   | The write landed                                                   |                       |
| "Unexpectedly failed to modify visibility."                                                | Error toast        |                   | The write failed                                                   |                       |
| "Insert and fasten"                                                                        | Switch label       | Element settings  | Always                                                             |                       |
| "No mate connector found"                                                                  | Switch description | Under the label   | The load found no connector, so the switch is disabled             |                       |
| "Enabling insert and fasten..." / "Disabling insert and fasten..."                         | Loading toast      |                   | While the write runs                                               |                       |
| "Enabled insert and fasten." / "Disabled insert and fasten."                               | Success toast      |                   | The write landed                                                   |                       |
| "Unexpectedly failed to update insert and fasten."                                         | Error toast        |                   | The write failed                                                   |                       |
| "Vendors"                                                                                  | Row label          | Element settings  | Always                                                             |                       |
| "None found"                                                                               | Row value          | Beside Vendors    | No vendors parsed                                                  |                       |
| "Suggested FeatureScript"                                                                  | Row label          | Element settings  | A part that isn't generated                                        | **⚑** New             |
| "None"                                                                                     | Select placeholder | Beside it         | No suggestion set                                                  | **⚑** New             |
| "Failed to set the suggested FeatureScript."                                               | Error toast        |                   | The write failed                                                   | **⚑** New             |
| "Replacement" / "Replace with..."                                                          | Row label, button  | Element settings  | A part not replaced                                                | **⚑** New             |
| "Replaced by"                                                                              | Row label          | Element settings  | A replaced part, beside its replacement's name                     | **⚑** New             |
| "Sort alphabetically"                                                                      | Switch label       | Document settings | Always                                                             |                       |
| "Unexpectedly failed to update sort order."                                                | Error toast        |                   | The write failed                                                   |                       |
| "Show folders"                                                                             | Switch label       | Document settings | Always                                                             |                       |
| "Divides the group by the document's top-level folders."                                   | Switch description | Under the label   | Always                                                             |                       |
| "Unexpectedly failed to update folders."                                                   | Error toast        |                   | The write failed                                                   |                       |

## Replace menu

Opened by **Replace with...**
(`src/frontend/features/replacements/components/replace-menu.tsx`).

| String                                                                                     | Kind                   | Where            | When                                         | Review    |
| ------------------------------------------------------------------------------------------ | ---------------------- | ---------------- | -------------------------------------------- | --------- |
| "Replace parts"                                                                            | Modal title            |                  | Always                                       | **⚑** New |
| "Parts to replace" / "Replacement"                                                         | Input labels           |                  | Always                                       | **⚑** New |
| "No matching part."                                                                        | Dropdown notice        | Either input     | The search matches no part                   | **⚑** New |
| "{1,627} of {1,632} saved part(s) will move to {name}."                                    | Text                   | Under the inputs | Both are picked; singular for one saved part | **⚑** New |
| "The rest are marked as replaced, for people to configure again."                          | Text                   | After it         | Some won't move                              | **⚑** New |
| "Nobody has saved these parts."                                                            | Text                   | Under the inputs | There is nothing to move                     | **⚑** New |
| "Failed to count saved parts."                                                             | Error text             | Under the inputs | The preview failed                           | **⚑** New |
| "Replace"                                                                                  | Button                 | Footer           | Always; off until both are picked            | **⚑** New |
| "Replacing part(s)..." / "Part(s) replaced."                                               | Loading, success toast |                  | The write runs / landed; singular for one    | **⚑** New |
| "Failed to replace parts."                                                                 | Error toast            |                  | The write failed without a worded reason     | **⚑** New |
| "A part can't replace itself." / "The replacement must be a visible part of this library." | Error toast            |                  | The library changed since the menu opened    | **⚑** New |

## Configuration section

| String                                                                                         | Kind            | Where                                         | When                                        | Review                                                    |
| ---------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------- | ------------------------------------------- | --------------------------------------------------------- |
| "Unsaved"                                                                                      | Badge           | Section header, before the chevron            | Indexing edits not yet saved                |                                                           |
| "Index configurations"                                                                         | Row label       | Top of the section                            | Always                                      |                                                           |
| "Over {100,000} configurations"                                                                | Row description | Under Index configurations                    | Too many to count                           |                                                           |
| "Nothing to index"                                                                             | Row description | Same                                          | No enum or boolean parameter left checked   |                                                           |
| "{n} configurations, indexed automatically"                                                    | Row description | Same                                          | Under 128, so no switch                     |                                                           |
| "{n} configurations"                                                                           | Row description | Same                                          | 128 to 512: the switch is the editor's call |                                                           |
| "{n} configurations, over the limit of {512}"                                                  | Row description | Same                                          | Over 512                                    |                                                           |
| "At most {512} configurations can be indexed. Uncheck parameters until it is under the limit." | Tooltip         | The error icon in place of the switch         | Over 512                                    | **⚑** Repeats the row's description and the build check's |
| "{Type} parameters cannot be indexed."                                                         | Tooltip         | A parameter's disabled checkbox               | A text or quantity parameter                |                                                           |
| "Enum · {n}"                                                                                   | Badge           | A parameter's Type column                     | An enum parameter                           |                                                           |
| "Default"                                                                                      | Tooltip         | A star beside an option, in the enum's bubble | The parameter's default option              | **⚑** Was a label beside the option                       |
| "Reindexing part..."                                                                           | Info toast      |                                               | Save clicked                                |                                                           |
| "Successfully indexed part."                                                                   | Success toast   |                                               | The reindex landed                          |                                                           |
| "Unexpectedly failed to update indexing."                                                      | Error toast     |                                               | The reindex failed; the edits are discarded |                                                           |

## Usage section

| String                            | Kind        | Where                          | When                                                  | Review                                                    |
| --------------------------------- | ----------- | ------------------------------ | ----------------------------------------------------- | --------------------------------------------------------- |
| "Open in dashboard"               | Tooltip     | The chart button in the header | Always; a part's report, or the library's for a group | **⚑** Was a link under the numbers                        |
| "Uses" / "Per month" / "Saved by" | Stat labels | Under each number              | Always; uses count inserts and downloads              | **⚑** "Uses" was "Inserts"; "Favorites" is now "Saved by" |

## Settings menu

| String                                  | Kind               | Where                                  | When                                         | Review    |
| --------------------------------------- | ------------------ | -------------------------------------- | -------------------------------------------- | --------- |
| "Admin settings"                        | Section title      | Below the user settings, folding       | The user's highest access is editor or above |           |
| "Open outside Onshape" / "Open app"     | Row label / button | User settings                          | Inside Onshape's panel                       |           |
| "Usage dashboard" / "Open dashboard"    | Row label / button | User settings                          | Outside the dashboard                        |           |
| "Main app" / "Open app"                 | Row label / button | User settings                          | On the dashboard                             |           |
| "Get the FRCDesignApp" / "Instructions" | Row label / button | User settings                          | Standalone                                   |           |
| "Onshape account" / "Sign out"          | Row label / button | User settings                          | Standalone and signed in                     |           |
| "Access level"                          | Select label       | Admin settings                         | Always                                       |           |
| "Testing"                               | Section            | Below the user settings                | See [environments.md](./environments.md)     | **⚑** New |
| "Settings for"                          | Select label       | Admin settings, under the access level | Editor or above in some library              | **⚑** New |
| "FRCDesignApp"                          | Select option      | "Settings for", after the libraries    | Owner                                        | **⚑** New |
| "Outdated documents" / "All documents"  | Row labels         | A library's admin settings             | Editor or above / owner                      |           |
| "FeatureScripts"                        | Row label          | FRCDesignApp's admin settings          | Owner; beside **Reload**                     | **⚑** New |
| "Testbench" / "Open testbench"          | Row label / button | FRCDesignApp's admin settings          | Owner; opens `/testbench`                    | **⚑** New |
| "Admin team members"                    | Row label          | A library's admin settings             | Admin or above                               |           |
