# Feedback and reports: strings

What [feedback.md](../architecture/feedback.md) shows a person, and the access
page [auth.md](../architecture/auth.md) sends a launch to. App text is a message
in `src/frontend/messages/en.json`, keyed `feedback…`, `documentAccess…` and
`dashboardReports…`; topics and types map to theirs in
`src/frontend/features/feedback/labels.ts`. The server's own errors and the
Discord post are written in `src/backend/features/feedback/`.

## Where a report starts

| String                                    | Kind               | Where                                                                      | When                                                    | Review |
| ----------------------------------------- | ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------- | ------ |
| "Feedback"                                | Setting label      | The top of settings                                                        | Always                                                  |        |
| "Leave feedback"                          | Button             | Beside it                                                                  | Always; opens the form                                  |        |
| "Feedback"                                | Menu section       | A part's menu, on its card or in the insert menu                           | Always                                                  |        |
| "Report an issue"                         | Menu item, dotted  | Under it                                                                   | Always; dotted until a menu offering it has been closed |        |
| "Report"                                  | Toast button       | On an error toast                                                          | Any error toast but sign-in's                           |        |
| "If the problem persists, send a report." | Notice description | Under a section or page error                                              | A load failed                                           |        |
| "Send a report"                           | Button             | Beside it; under a failed version run; on the cookie error and access page | Same                                                    |        |

## The form

| String                                                                                                     | Kind           | Where                       | When                                                                                                                        | Review                                           |
| ---------------------------------------------------------------------------------------------------------- | -------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| "Leave feedback" / "Report issue with {part}" / "Send a report"                                            | Modal title    | The form                    | Opened from settings / a part's menu / an error                                                                             | **⚑** Was "Report an issue" from a part's menu   |
| "Report issue with {name}"                                                                                 | Modal title    | The form                    | Opened from a FeatureScript's menu                                                                                          | **⚑** New                                        |
| "Leave feedback"                                                                                           | Page title     | `/feedback`, above the form | Always                                                                                                                      | **⚑** New                                        |
| "The report includes this error: {error}"                                                                  | Error callout  | Top of the form             | Opened from an error                                                                                                        |                                                  |
| "About"                                                                                                    | Select label   | Top of the form             | Opened from settings, an error or `/feedback`                                                                               |                                                  |
| "Part Library" / "FRCDesignApp" / "Version Manager" / "Auto Assembly" / "Mass Analysis" / "FeatureScripts" | Select options | In it                       | Same; Part Library to start from settings or `/feedback`; FeatureScripts not from an error                                  | **⚑** Auto Assembly and Mass Analysis are new    |
| "Library"                                                                                                  | Select label   | Under it                    | Part Library is chosen                                                                                                      | **⚑** New                                        |
| "FRCDesignLib" / "MKCad" / "ConfigLib"                                                                     | Select options | In it                       | Same; FRCDesignLib to start                                                                                                 |                                                  |
| "FeatureScript"                                                                                            | Select label   | Under About                 | FeatureScripts is chosen; optional                                                                                          | **⚑** New                                        |
| "None in particular"                                                                                       | Placeholder    | In it                       | While none is picked                                                                                                        | **⚑** New                                        |
| "{name}"                                                                                                   | Select options | In it                       | Each FeatureScript the reporter can see                                                                                     |                                                  |
| "To report an issue with a specific part, use the Report an issue button in the configuration menu."       | Info callout   | Under it                    | A library is chosen                                                                                                         | **⚑** New wording                                |
| "Type"                                                                                                     | Select label   | Next                        | Always                                                                                                                      |                                                  |
| "Bug" / "Feature request" / "Kudos" / "Other"                                                              | Select options | In it                       | An app topic, FeatureScripts, or a FeatureScript's menu                                                                     | **⚑** Kudos is new                               |
| "New part request" / "Search or organization" / "Bug" / "Kudos" / "Other"                                  | Select options | Same                        | A library topic                                                                                                             | **⚑** Kudos is new                               |
| "Missing or incorrect metadata" / "Incorrect geometry" / "Broken configuration" / "Bug" / "Other"          | Select options | Same                        | Opened from a part's menu                                                                                                   | **⚑** Wrong or missing thumbnail removed         |
| "Title"                                                                                                    | Field label    | Next                        | Always                                                                                                                      |                                                  |
| "{type}: {about}"                                                                                          | Field value    | In it                       | A part or FeatureScript report, until the reporter writes their own; an error's message instead; empty for general feedback |                                                  |
| "What is this request about?"                                                                              | Placeholder    | Same                        | While it is empty                                                                                                           | **⚑** New                                        |
| "Description"                                                                                              | Field label    | Next                        | Always; required unless from an error                                                                                       | **⚑** Was "Details"                              |
| "What did you do, what happened, and what did you expect?"                                                 | Placeholder    | In it                       | Bug                                                                                                                         |                                                  |
| "What would you like the app to do?"                                                                       | Placeholder    | Same                        | Feature request                                                                                                             |                                                  |
| "Which part would you like added? Include a link if possible."                                             | Placeholder    | Same                        | New part request                                                                                                            | **⚑** New wording                                |
| "Which field is wrong or missing, and what should it be?"                                                  | Placeholder    | Same                        | Missing or incorrect metadata                                                                                               |                                                  |
| "What doesn't match the real part?"                                                                        | Placeholder    | Same                        | Incorrect geometry                                                                                                          |                                                  |
| "Which options break, and how?"                                                                            | Placeholder    | Same                        | Broken configuration                                                                                                        |                                                  |
| "What would you like to thank the team for?"                                                               | Placeholder    | Same                        | Kudos                                                                                                                       | **⚑** New                                        |
| "Tell us more."                                                                                            | Placeholder    | Same                        | Any other type                                                                                                              |                                                  |
| "Include configuration"                                                                                    | Checkbox       | Next                        | Opened from a configurable part's insert menu; on by default                                                                | **⚑** Was "Include the configuration"            |
| "Discord username (optional)"                                                                              | Field label    | Next                        | Always; optional                                                                                                            | **⚑** Was "Discord username", with a description |
| "Team number (optional)"                                                                                   | Field label    | Under it                    | Always; optional, a whole number                                                                                            | **⚑** New                                        |
| "Failed to send the report."                                                                               | Error toast    |                             | The send failed for a reason the server didn't word                                                                         |                                                  |

## Once sent

| String                                                                        | Kind               | Where                | When                                    | Review                |
| ----------------------------------------------------------------------------- | ------------------ | -------------------- | --------------------------------------- | --------------------- |
| "Report sent!"                                                                | Success notice     | In place of the form | The report is in Discord                |                       |
| "You can find your report in #{channel} if you want to follow up in Discord." | Notice description | Under it             | Same                                    |                       |
| "Open Discord"                                                                | Button             | Under it             | Same; opens the forum's invite          |                       |
| "Close"                                                                       | Button             | Footer, bottom right | Same                                    | **⚑** Was bottom left |
| "Send another"                                                                | Button             | Footer, bottom right | Same, on `/feedback`, in place of Close | **⚑** New             |

## From the server

Worded on the server, so they aren't in the catalog.

| String                                                                           | Kind         | When                                           | Review |
| -------------------------------------------------------------------------------- | ------------ | ---------------------------------------------- | ------ |
| "Reports can't be sent right now. Please post in the FRCDesign Discord instead." | Error toast  | The topic's webhook isn't set                  |        |
| "You've sent a lot of reports recently. Please try again in an hour."            | Error toast  | More than 10 reports in an hour                |        |
| "Something went wrong. If it keeps happening, send a report."                    | Step failure | A version run step failed for no worded reason |        |

## Elsewhere in the app

| String                                                                                                                                                                                                      | Kind                     | Where                | When                            | Review |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------- | ------------------------------- | ------ |
| "Failed to find page."                                                                                                                                                                                      | Page notice              | In place of the page | The url matches no page         |        |
| "Go home"                                                                                                                                                                                                   | Button                   | Beside Send a report | Same                            |        |
| "Cannot Set Authentication Cookie"                                                                                                                                                                          | Page title               | `/cookie-error`      | Sign-in couldn't set its cookie |        |
| "The FRCDesignApp could not set an authentication cookie. Please try clearing your cookies and ensure your browser is set to allow cookies from third-party sites. If the problem persists, send a report." | Page description         | Under it             | Same                            |        |
| "Unexpectedly failed to reorder group." / "Failed to set the default configuration."                                                                                                                        | Error toast, with Report |                      | The reorder / the save failed   |        |

## The crash pages

`RootCrash` when the root itself failed, which is plain text and buttons, and
`RootAppError` under `/app`. **Send report** sends at once, with no form. A
lazy import that failed even after a reload (`isFailedChunkLoad`) shows the
load failure instead: a Reload button, and under `/app` a Report that opens
the form.

| String                                                                                         | Kind                    | Where                       | When                                                                                                         | Review                                              |
| ---------------------------------------------------------------------------------------------- | ----------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| "The app has crashed due to an unexpected error."                                              | Page notice; crash text | In place of the app         | Rendering failed                                                                                             |                                                     |
| "Please send a report."                                                                        | Notice description      | Under it                    | Until a report is sent                                                                                       | **⚑** New                                           |
| "Send report"                                                                                  | Button                  | Under it                    | Same                                                                                                         | **⚑** New; "Send a report" elsewhere opens the form |
| "Sending…"                                                                                     | Button                  | In its place                | The report is on its way, on the root's page                                                                 | **⚑** New                                           |
| "Report sent!" + "You can find your report in #{channel} if you want to follow up in Discord." | Notice                  | In place of the description | The report is in Discord                                                                                     |                                                     |
| "Try again"                                                                                    | Button                  | In place of Send report     | The send failed; the server's reason, or "Failed to send the report.", replaces the description              | **⚑** New                                           |
| "Open Discord"                                                                                 | Link / button           | Under it                    | Sent, or the send failed                                                                                     |                                                     |
| "Crash: {error}"                                                                               | Discord thread title    | `#frcdesignapp-feedback`    | Every crash report                                                                                           | **⚑** New; the error's name and message             |
| "Failed to load the app."                                                                      | Page notice; crash text | In place of the app         | A lazy import failed after a reload; under `/app`, with "If the problem persists, send a report." and Report | **⚑** New                                           |
| "Reload"                                                                                       | Button                  | Under it                    | Same; reloads the page                                                                                       | **⚑** New                                           |

## The access page

`/document-access`, where `/init` sends a launch whose Onshape grant can't edit
the document: one notice per cause, chosen by why `/init` says it can't.

| String                                                                                                                                                                                           | Kind             | Where                        | When                                                    | Review    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ---------------------------- | ------------------------------------------------------- | --------- |
| "The FRCDesignApp can't edit this document."                                                                                                                                                     | Page title       | `/document-access`           | Always                                                  | **⚑** New |
| "Sign in and choose your personal account, cad.onshape.com. If the problem persists, send a report."                                                                                             | Page description | Under it                     | The grant is a company's, for a personal document       | **⚑** New |
| "Onshape signed you in to your enterprise again. Sign in and choose cad.onshape.com. If the problem persists, send a report."                                                                    | Page description | Under it                     | Same, after that Sign in                                | **⚑** New |
| "Sign in"                                                                                                                                                                                        | Button           | Under it, with Send a report | Either                                                  | **⚑** New |
| "Verify the document has been shared with you. If the problem persists, send a report."                                                                                                          | Page description | Under the title              | Any other launch the app can't edit                     | **⚑** New |
| "This document belongs to a classroom. Check that the FRCDesignApp has access to the classroom on Onshape's Applications page, then open the app again. If the problem persists, send a report." | Page description | Under the title              | A classroom's document the grant can't edit             | **⚑** New |
| "Open Applications page"                                                                                                                                                                         | Button           | Under it, with Send a report | Same; opens `/user/applications` on the launch's server | **⚑** New |

## The sign-in error page

`/sign-in-error`, where the OAuth callback sends a sign-in Onshape refused or
answered with nothing to use.

| String                                                                                                     | Kind             | Where                        | When                                                                 | Review                         |
| ---------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------- | -------------------------------------------------------------------- | ------------------------------ |
| "Onshape couldn't sign you in."                                                                            | Page title       | `/sign-in-error`             | Always                                                               | **⚑** New                      |
| "Sign in again and choose your account. If the problem persists, send a report."                           | Page description | Under it                     | Onshape gave no description                                          | **⚑** New                      |
| "Onshape said: "{reason}". Sign in again and choose your account. If the problem persists, send a report." | Page description | Under it                     | Onshape described the refusal; `{reason}` is its `error_description` | **⚑** New; Onshape's own words |
| "Sign in again"                                                                                            | Button           | Under it, with Send a report | Always; names no company                                             | **⚑** New                      |

## The dashboard

| String                         | Kind                | Where                            | When                             | Review |
| ------------------------------ | ------------------- | -------------------------------- | -------------------------------- | ------ |
| "Reports"                      | Section title; tile | Overview and each library's page | Always                           |        |
| "From errors" / "About a part" | Tiles               | Beside it                        | Always                           |        |
| "Most reported parts"          | Table title         | A library's page                 | A part was reported in the range |        |
