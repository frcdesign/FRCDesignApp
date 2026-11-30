# Testbench: strings

What [testbench.md](../architecture/testbench.md) shows the owner at
`/testbench`. Every string is a message in `src/frontend/messages/en.json`,
keyed `testbench…`. Labels that only name an input are left out.

## The page

| String                                  | Kind        | Where           | When                     | Review    |
| --------------------------------------- | ----------- | --------------- | ------------------------ | --------- |
| "Only the owner can use the testbench." | Alert       | Instead of tabs | Anyone below owner       | **⚑** New |
| "That isn't valid JSON."                | Error toast |                 | A JSON field won't parse | **⚑** New |

## Rate limits

| String                                                                        | Kind              | Where                 | When                              | Review    |
| ----------------------------------------------------------------------------- | ----------------- | --------------------- | --------------------------------- | --------- |
| "Makes each call once and shows the rate-limit headers Onshape answers with." | Description       | Top of the tab        | Always                            | **⚑** New |
| "An Onshape url, copied from the address bar with the tab open."              | Field description | Part Studio, Assembly | Always                            | **⚑** New |
| "That url doesn't name a tab in a document."                                  | Field error       | Same                  | The url names no element          | **⚑** New |
| "Needs the url above"                                                         | Row note          | A call's row          | Its url isn't pasted              | **⚑** New |
| "No rate-limit headers; every header"                                         | Disclosure        | A checked row         | Onshape sent no limit-like header | **⚑** New |

## Custom toolbar

| String                                                                                                                                                                                 | Kind        | Where                     | When        | Review          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------- | ----------- | --------------- |
| "Reads, adds to and removes from your custom toolbar through the internal endpoints Onshape's web client calls. They don't work with the app's token; the tab stays for trying again." | Description | Top of the tab            | Always      | **⚑** New, long |
| "{total} tools, {own} of them yours"                                                                                                                                                   | Count       | Beside the list's heading | Once listed | **⚑** New       |
| "Copy to create" / "Remove"                                                                                                                                                            | Buttons     | Each of the owner's tools | Once listed | **⚑** New       |

## Copy tab

| String                                                                  | Kind              | Where                 | When                              | Review    |
| ----------------------------------------------------------------------- | ----------------- | --------------------- | --------------------------------- | --------- |
| "Copies a tab into another document with each endpoint Onshape offers." | Description       | Top of the tab        | Always                            | **⚑** New |
| "A workspace url; with a tab open, the copy goes after it."             | Field description | Document to copy into | Always                            | **⚑** New |
| "That url doesn't name a workspace."                                    | Field error       | Same                  | The url names no workspace        | **⚑** New |
| "Without isCopy, Move element moves the tab out of its document."       | Warning           | Under the checkboxes  | isCopy is unchecked               | **⚑** New |
| "Move element" / "Copy element"                                         | Call headings     | Each call             | Always                            | **⚑** New |
| "Needs both urls above"                                                 | Call note         | Each call             | A url is missing or invalid       | **⚑** New |
| "Needs a tab in a workspace or version"                                 | Call note         | Move element          | The tab to copy is a microversion | **⚑** New |
| "Needs a tab in a workspace"                                            | Call note         | Copy element          | The tab to copy isn't a workspace | **⚑** New |
| "Edit in Raw request"                                                   | Button            | Each call             | Always                            | **⚑** New |

## Webhooks

| String                                                                                                                                                              | Kind          | Where                           | When                        | Review    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------- | --------------------------- | --------- |
| "Registers a webhook under your Onshape token, pointed back here, and lists what Onshape sends it. Deliveries are kept for a day; delete a probe to unregister it." | Description   | Top of the tab                  | Always                      | **⚑** New |
| "Onshape refused: {error}"                                                                                                                                          | Result        | Beside Register, and on a probe | Onshape refused the webhook |           |
| "{createdAt}: webhook {webhookId}" / "{createdAt}: not registered"                                                                                                  | Probe heading | Each probe                      | Always                      |           |
