# Team libraries: strings

What [team-libraries.md](../architecture/team-libraries.md) shows a person.
The strings are messages in `src/frontend/messages/en.json`, keyed
`teamLibrary…`, `teamLibraries…`, `teamEditLibrary` and `addGroup…`. A
library's name is its team's label, as [teams.md](./teams.md) shows it.

## The page picker

| String                      | Kind          | Where                   | When                                    | Review    |
| --------------------------- | ------------- | ----------------------- | --------------------------------------- | --------- |
| "Your teams"                | Section label | Page picker             | One of the caller's teams has a library | **⚑** New |
| "{program} {number} {name}" | Menu item     | Page picker, Your teams | One per library of the caller's teams   | **⚑** New |
| "Team library"              | Page title    | Page picker             | The team's name isn't loaded yet        | **⚑** New |

## The Team panel's Library section

| String                                                                 | Kind            | Where           | When                    | Review    |
| ---------------------------------------------------------------------- | --------------- | --------------- | ----------------------- | --------- |
| "Library"                                                              | Section title   | Team panel      | A team admin            | **⚑** New |
| "Share your team's parts with everyone on it."                         | Description     | Library section | The team has no library | **⚑** New |
| "Create library"                                                       | Button          | Library section | The team has no library | **⚑** New |
| "Edit library" / "Everyone" / "Admins only"                            | Select, options | Library section | The team has a library  | **⚑** New |
| "Open library" / "Delete library"                                      | Buttons         | Library section | The team has a library  | **⚑** New |
| "Delete its groups first"                                              | Tooltip         | Delete library  | The library has groups  | **⚑** New |
| "Delete library?" / "Its parts will be gone for everyone on the team." | Confirm dialog  | Over the panel  | Delete library pressed  | **⚑** New |
| "Deleted library."                                                     | Toast           | Toast           | Deleted                 | **⚑** New |
| "Failed to create library" / "Failed to delete library"                | Error toast     | Toast           | Those requests failed   | **⚑** New |

## An empty team library

| String                                                       | Kind               | Where              | When                    | Review    |
| ------------------------------------------------------------ | ------------------ | ------------------ | ----------------------- | --------- |
| "No documents yet."                                          | Notice title       | In place of groups | No groups               | **⚑** New |
| "Each document you add becomes a group of insertable parts." | Notice description | In place of groups | An editor               | **⚑** New |
| "Your team's admins add documents here."                     | Notice description | In place of groups | A member who can't edit | **⚑** New |
| "Add this document"                                          | Button             | Under the notice   | Launched in a document  | **⚑** New |
| "Add another document"                                       | Button             | Under the notice   | Launched in a document  | **⚑** New |

## Adding a group, in every library

| String                                                             | Kind                   | Where           | When                   | Review               |
| ------------------------------------------------------------------ | ---------------------- | --------------- | ---------------------- | -------------------- |
| "Add group"                                                        | Modal title, button    | Library         | An editor              | Moved to the catalog |
| "Add this document" / "or"                                         | Button, divider        | Add group modal | Launched in a document | **⚑** New            |
| "Document url..." / "Add"                                          | Placeholder, button    | Add group modal | Always                 | Moved to the catalog |
| "Loading groups..." / "Failed to load groups." / "No groups found" | Loading, error, notice | Library home    | As the library loads   | Moved to the catalog |

## The dashboard

| String           | Kind                  | Where                          | When   | Review    |
| ---------------- | --------------------- | ------------------------------ | ------ | --------- |
| "Team libraries" | Chart series, feature | Uses by library; Feature usage | Always | **⚑** New |
