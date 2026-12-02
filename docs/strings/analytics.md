# Analytics and the dashboard: strings

What [analytics.md](../architecture/analytics.md) shows on the public
dashboard. Messages are keyed `dashboard…` in `src/frontend/messages/en.json`;
the reports' own strings are in [feedback.md](./feedback.md). Listed so far: the
usage numbers, charts and tables; the rest join as their strings move into the
catalog. A **use** is an insert or a download.

## Headline tiles

| String                                    | Kind           | Where                          | When                                                                | Review                                      |
| ----------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------------- | ------------------------------------------- |
| "Total uses"                              | Tile label     | First headline tile            | Always; inserts and downloads                                       | **⚑** Now counts downloads                  |
| "Total users"                             | Tile label     | Beside it                      | Always                                                              |                                             |
| "Uses per user"                           | Tile label     | Beside it                      | Always                                                              |                                             |
| "App sessions"                            | Tile label     | Beside it                      | The overview only                                                   |                                             |
| "vs last season" / "vs previous {n} days" | Change caption | Under a headline tile's change | All time / any shorter range; built in `growth.ts`, not the catalog | **⚑** New: shorter ranges now show a change |
| "Uses over time"                          | Card title     | Under the tiles                | Always                                                              |                                             |

## How people use the app

On the overview: where uses started and where they went, over the range.

| String                                                                                                                                                                                               | Kind          | Where                                                                      | When                                                    | Review                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| "How people use the app"                                                                                                                                                                             | Section title |                                                                            | Always                                                  |                                                  |
| "Search results" / "Search within a group" / "Browsing a group" / "Favorites list" / "Recently used list" / "Team favorites" / "Team's recently used list" / "Auto Assembly" / "FeatureScript parts" | Bar labels    | The source breakdown                                                       | Always; uses by where they started                      |                                                  |
| "Not recorded (legacy data)"                                                                                                                                                                         | Bar label     | The source breakdown                                                       | The range reaches imported history                      | **⚑** Was "Not recorded (before September 2026)" |
| "No uses recorded yet."                                                                                                                                                                              | Empty notice  | In place of the bars                                                       | No use in the range                                     | **⚑** Was "No inserts recorded yet."             |
| "Into an assembly"                                                                                                                                                                                   | Card label    | A part's page                                                              | Always                                                  | **⚑** No longer a tile on the overview           |
| "Where parts go"                                                                                                                                                                                     | Card title    | Under the source breakdown, and a library's page under "How people use it" | Always                                                  | **⚑** New                                        |
| "Part Studio" / "Assembly" / "Download"                                                                                                                                                              | Bar labels    | That card                                                                  | Always; every use by where it went, each listed at zero | **⚑** New                                        |
| "How parts are inserted"                                                                                                                                                                             | Card title    | Beside it                                                                  | Always                                                  |                                                  |
| "Insert menu" / "Quick insert" / "Auto Assembly"                                                                                                                                                     | Bar labels    | That card                                                                  | Always; every insert by how it was made                 |                                                  |
| "How insert and fasten parts are placed"                                                                                                                                                             | Card title    | Beside it                                                                  | Always                                                  |                                                  |
| "Inserted normally" / "Fastened to preselected edges" / "Auto Assembly"                                                                                                                              | Bar labels    | That card                                                                  | Always                                                  |                                                  |
| "None recorded yet."                                                                                                                                                                                 | Empty notice  | In place of a card's bars                                                  | Nothing to split in the range                           |                                                  |
| "How people use it"                                                                                                                                                                                  | Section title | A library's page, holding the three cards                                  | Always                                                  |                                                  |

## Parts

| String                                                   | Kind           | Where                       | When                          | Review                                                         |
| -------------------------------------------------------- | -------------- | --------------------------- | ----------------------------- | -------------------------------------------------------------- |
| "Most used parts"                                        | Card title     | A library's page            | Always                        |                                                                |
| "Part" / "Group" / "Uses per month" / "Uses"             | Column headers | The parts table             | Always                        |                                                                |
| "Hidden"                                                 | Badge          | Beside a hidden part's name | The part is hidden from users |                                                                |
| "No parts from this library have been used yet."         | Empty notice   | In place of the table       | Nothing used in the range     | **⚑** Was "No parts have been inserted from this library yet." |
| "No matching part."                                      | Empty notice   | Same                        | The search matches nothing    |                                                                |
| "Search parts…"                                          | Placeholder    | A part's page, the picker   | Always                        |                                                                |
| "This library has no parts."                             | Empty notice   | Under the picker            | The library is empty          |                                                                |
| "Uses per month" / "Uses" / "Unique users" / "Favorites" | Card labels    | A part's page               | Always                        |                                                                |
| "Configuration values"                                   | Heading        | A part's page               | Always                        |                                                                |
| "Usage breakdown"                                        | Card title     | The treemap                 | Always                        |                                                                |
| "All libraries"                                          | Breadcrumb     | Above the treemap           | On the overview               |                                                                |
| "Nothing was used in this range."                        | Empty notice   | In place of the treemap     | No use in the range           | **⚑** Was "Nothing was inserted in this range."                |

## Health

What a library holds and how clean it is, standing now: on a library's page,
and every library's together on the overview.

| String                                  | Kind          | Where                             | When                       | Review                                    |
| --------------------------------------- | ------------- | --------------------------------- | -------------------------- | ----------------------------------------- |
| "Libraries"                             | Section title | The overview                      | Always                     | **⚑** New                                 |
| "Parts" / "Part Studios" / "Assemblies" | Tile labels   | First row                         | Always; visible parts only | **⚑** Part Studios and Assemblies are new |
| "{share} of parts"                      | Tile caption  | Under Part Studios and Assemblies | Always                     | **⚑** New                                 |
| "Healthy" / "Errors" / "Warnings"       | Tile labels   | Second row                        | Always                     |                                           |

## Every section

| String                                    | Kind                   | Where                           | When                                                        | Review    |
| ----------------------------------------- | ---------------------- | ------------------------------- | ----------------------------------------------------------- | --------- |
| "Failed to load analytics."               | Zero state title       | In place of a section's content | Its query failed after two retries; the section title stays | **⚑** New |
| "If the problem persists, send a report." | Zero state description | Under it                        | Same; shared with the app's other section errors            |           |
| "Try again" / "Send a report"             | Buttons                | Under it                        | Same; Try again refetches that section alone                | **⚑** New |

## Overview ranges

| String                            | Kind              | Where                                                                                   | When                          | Review                                                                    |
| --------------------------------- | ----------------- | --------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| "All time" / "Last {days} days"   | Caption           | Beside Overall / every other overview section's title but the two charts' and Libraries | Always; 30 days               | **⚑** New                                                                 |
| "All time" / "1 year" / "90 days" | Segmented control | Beside Uses over time; under Feature usage's title                                      | Always; 90 days unless chosen | **⚑** New; not yet in the catalog, as the navbar's picker's labels aren't |

## Feature usage

On the overview: one small chart per feature but the default configuration,
each day's or week's share of active users who used it, with its releases and
nudges marked. Reports, and a feature whose share reaches 85%, chart the times
used instead.

| String                                                                                                                                                                                                                                                                                                          | Kind          | Where                                                                 | When                                                                                                                                    | Review                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| "Feature usage"                                                                                                                                                                                                                                                                                                 | Section title |                                                                       | Always                                                                                                                                  | **⚑** New; code calls it feature reach           |
| "Version Manager" / "Insert location" / "Report an issue" / "Quick insert" / "Search" / "Favorites list" / "Recently used list" / "Insert and fasten" / "Fasten to preselected edges" / "Auto Assembly" / "STEP download" / "FeatureScripts" / "Mass Analysis" / "Team favorites" / "Team's recently used list" | Chart titles  | Each feature's card                                                   | Always                                                                                                                                  | **⚑** New                                        |
| "Latest week: {value}" / "Latest day: {value}", the value "18.0%", or "{count} report(s)" / "{count} run(s)" / "{count} add(s)" / "{count} view(s)" / "{count} use(s)"                                                                                                                                          | Caption       | Beside a card's title                                                 | The feature has a recorded use                                                                                                          | **⚑** New                                        |
| "No recorded use yet."                                                                                                                                                                                                                                                                                          | Empty notice  | In place of a card's chart                                            | Nobody has used the feature, all time                                                                                                   | **⚑** New                                        |
| "Created" / "Button" / "Context menu" / "Preselection" for a release; "Blue dot" / "Blue dot removed" / "Tip" / "Tip removed" / "Suggestions" / "Suggestions removed" / "Splash screen" / "Splash screen removed", or a named one: "Suggested links", "{name} removed" for a nudge                              | Marker labels | On a dashed line in a chart                                           | A release or nudge for the feature shipped, or a nudge was withdrawn, that day or week; the release alone where a nudge changed with it | **⚑** New; a week with two joins them with " · " |
| "Week of {week}", or the day alone                                                                                                                                                                                                                                                                              | Tooltip title | Hovering a chart                                                      | Always                                                                                                                                  | **⚑** New                                        |
| "{users} of {activeUsers} active user(s)"                                                                                                                                                                                                                                                                       | Tooltip line  | Under a share                                                         | A chart of shares                                                                                                                       | **⚑** New                                        |
| "Existing users" / "New users"                                                                                                                                                                                                                                                                                  | Legend        | Under the section's title; also the line names                        | Always                                                                                                                                  | **⚑** New                                        |
| "Existing users: {value}" / "New users: {value}"                                                                                                                                                                                                                                                                | Tooltip lines | Hovering a chart; a share's each above its "{users} of {activeUsers}" | A day or week the split is known                                                                                                        | **⚑** New                                        |
| "Loading feature usage..."                                                                                                                                                                                                                                                                                      | Loading       | Under the section's controls                                          | Loading                                                                                                                                 | **⚑** New                                        |

## Version Manager

On the overview.

| String                                                 | Kind          | Where       | When   | Review                      |
| ------------------------------------------------------ | ------------- | ----------- | ------ | --------------------------- |
| "Version Manager"                                      | Section title |             | Always | **⚑** Was "Version manager" |
| "Runs" / "Tabs updated" / "Versions created" / "Links" | Tile labels   |             | Always |                             |
| "Right now"                                            | Tile caption  | Under Links | Always |                             |

## Auto Assembly

Its own dashboard, over the navbar's range. Messages are keyed `dashboardAssembly…`; the page title is "Auto Assembly" (`dashboardAutoAssembly`).

| String                                                                                                                                                                                              | Kind             | Where                      | When                                  | Review    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------------- | ------------------------------------- | --------- |
| "Runs" / "What went in" / "Vendors" / "Validation errors"                                                                                                                                           | Section titles   | The page                   | Always                                | **⚑** New |
| "Each pick once a day per person"                                                                                                                                                                   | Section caption  | Beside "Validation errors" | Always                                | **⚑** New |
| "Runs" / "Users" / "Parts inserted" / "Screws updated" / "Holes with a warning"                                                                                                                     | Tile labels      | Runs                       | Always; runs with something to fasten | **⚑** New |
| "How runs ended"                                                                                                                                                                                    | Card title       | Runs                       | Always                                | **⚑** New |
| "Finished" / "Partly done" / "Failed"                                                                                                                                                               | Bar labels       | That card                  | Always                                | **⚑** New |
| "How holes are picked"                                                                                                                                                                              | Card title       | Runs                       | Always                                | **⚑** New |
| "Faces" / "Faces, with edges excluded" / "Circular edges" / "Existing screws"                                                                                                                       | Bar labels       | That card                  | Always                                | **⚑** New |
| "How screws are sized"                                                                                                                                                                              | Card title       | Runs                       | Always                                | **⚑** New |
| "Automatic, all holes" / "Automatic, max length" / "Automatic, to a face" / "Manual"                                                                                                                | Bar labels       | That card                  | Always                                | **⚑** New |
| "Flipping"                                                                                                                                                                                          | Card title       | Runs                       | Always                                | **⚑** New |
| "Not flipped" / "Holes flipped" / "Screws flipped"                                                                                                                                                  | Bar labels       | That card                  | Always                                | **⚑** New |
| "Max thread depth" / "Max length"                                                                                                                                                                   | Card titles      | Runs                       | Always                                | **⚑** New |
| "{value} in" / "{value} in (default)"                                                                                                                                                               | Bar labels       | Those cards                | Each value set; the default marked    | **⚑** New |
| "Insertion results"                                                                                                                                                                                 | Card title       | What went in               | Always                                | **⚑** New |
| "Through hole" / "Tapped hole" / "Blind hole" / "Not inserted"                                                                                                                                      | Bar labels       | That card                  | Always; holes a screw went into       | **⚑** New |
| "Stack-ups inserted"                                                                                                                                                                                | Card title       | What went in               | Always                                | **⚑** New |
| "Screw" / "Screw and screw washer" / "Screw and nut" / "Screw, screw washer and nut" / "Screw, nut and nut washer" / "Screw, both washers and nut"                                                  | Bar labels       | That card                  | Always; a screw each                  | **⚑** New |
| "Parts by kind"                                                                                                                                                                                     | Card title       | What went in               | Always                                | **⚑** New |
| "Screws" / "Screw washers" / "Nuts" / "Nut washers"                                                                                                                                                 | Bar labels       | That card                  | Always                                | **⚑** New |
| "Screw vendors" / "Vendor match"                                                                                                                                                                    | Card titles      | Vendors                    | Always                                | **⚑** New |
| "All from the screw's vendor" / "Mixed vendors" / "Screw alone"                                                                                                                                     | Bar labels       | Vendor match               | Always                                | **⚑** New |
| "Part configurations"                                                                                                                                                                               | Card title       | Vendors                    | The fasteners are loaded              | **⚑** New |
| "Each part's vendors, sizes and types, on its own dashboard."                                                                                                                                       | Card description | Under that title           | The fasteners are loaded              | **⚑** New |
| "Screws" / "Washers" / "Nuts"                                                                                                                                                                       | Links            | That card                  | The fasteners are loaded              | **⚑** New |
| "Runs with nothing to fasten" / "Picks with an error" / "People with an error"                                                                                                                      | Tile labels      | Validation errors          | Always                                | **⚑** New |
| "Problems while picking"                                                                                                                                                                            | Card title       | Validation errors          | Always                                | **⚑** New |
| "Not a hole" / "No hole fits the screw" / "Nothing fits" / "Fits with a warning" / "Already has a screw" / "Not in the faces picked" / "Face to stop at" / "Not a screw" / "Screw's hole won't fit" | Bar labels       | That card                  | Always                                | **⚑** New |
| "Holes left out"                                                                                                                                                                                    | Card title       | Validation errors          | Always                                | **⚑** New |
| "Nothing fits" / "Already had a screw" / "Made for another size"                                                                                                                                    | Bar labels       | That card                  | Always; holes a run gave no screw     | **⚑** New |
| "Loading Auto Assembly..."                                                                                                                                                                          | Loading          | In place of the page       | The page's query is loading           | **⚑** New |

## A part's configuration values

| String                                       | Kind         | Where                        | When                       | Review                                                       |
| -------------------------------------------- | ------------ | ---------------------------- | -------------------------- | ------------------------------------------------------------ |
| "{n} recorded"                               | Caption      | Beside each parameter's name | Always                     |                                                              |
| "Default"                                    | Badge        | Beside the default value     | Always                     |                                                              |
| "This part has no configuration parameters." | Empty notice | In place of the cards        | The part has no parameters | **⚑** Was "This insertable has no configuration parameters." |

## How usage spreads

On the overview, all time.

| String                                     | Kind          | Where        | When    | Review    |
| ------------------------------------------ | ------------- | ------------ | ------- | --------- |
| "How usage spreads"                        | Section title | The overview | Always  | **⚑** New |
| "Uses per person" / "Favorites per person" | Card titles   | Under it     | Always  | **⚑** New |
| "People" / "Uses" / "Favorites"            | Axis labels   | Each chart   | Always  |           |
| "{from}–{to}"                              | Bin labels    | The x axis   | Always  |           |
| "Loading distributions..."                 | Loading       | The section  | Loading |           |
