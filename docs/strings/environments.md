# Environments: strings

What [environments.md](../architecture/environments.md) shows a person on
staging and the Previews. Messages are keyed `environment…` in
`src/frontend/messages/en.json`.

## The banner

| String         | Kind  | Where            | When                                   | Review    |
| -------------- | ----- | ---------------- | -------------------------------------- | --------- |
| "PR #{number}" | Label | Above the navbar | A pull request's Preview               | **⚑** New |
| "Seed"         | Label | Above the navbar | The seed's Preview                     | **⚑** New |
| "Staging"      | Label | Above the navbar | Staging                                | **⚑** New |
| "Pull request" | Link  | Beside the label | A pull request's Preview; opens the PR | **⚑** New |
| "Build seed"   | Link  | Beside the label | The seed's Preview; opens `/seed`      | **⚑** New |

## The banner's actions

| String                                                                                                               | Kind                       | Where               | When                                           | Review    |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------------------- | ---------------------------------------------- | --------- |
| "Switch"                                                                                                             | Link                       | The banner          | Staging and Previews; opens the picker         | **⚑** New |
| "Back to staging"                                                                                                    | Link                       | The banner          | A Preview; clears the choice                   | **⚑** New |
| "Push FeatureScripts"                                                                                                | Button                     | The banner          | A pull request's Preview                       | **⚑** New |
| "Created {created}, updated {updated}"                                                                               | Toast                      | Bottom of the panel | A push finished                                | **⚑** New |
| "Failed to push FeatureScripts"                                                                                      | Toast                      | Bottom of the panel | A push failed                                  | **⚑** New |
| "Conflicts" / "Onshape's copies of these aren't this branch's."                                                      | Dialog title, text         | Over the panel      | A push found conflicts; the studios are listed | **⚑** New |
| "{path}: edited in Onshape" / "{path}: last pushed from {branch}"                                                    | List items                 | The dialog          | One per conflict, by its reason                | **⚑** New |
| "Overwrite" / "Cancel"                                                                                               | Buttons                    | The dialog          | With it                                        | **⚑** New |
| "Can't edit your FeatureScript document" / "Choose a document you can edit in staging's settings." / "Open settings" | Dialog title, text, button | Over the panel      | The user can't edit the document               | **⚑** New |

## The picker

| String                                                                    | Kind                     | Where                | When                                                                   | Review    |
| ------------------------------------------------------------------------- | ------------------------ | -------------------- | ---------------------------------------------------------------------- | --------- |
| "Environment"                                                             | Title                    | Top of the page      | Signed in                                                              | **⚑** New |
| "Staging" / "#{number}: {title}" / "Seed"                                 | Radio labels             | The list             | Signed in; the branch is under each pull request's; Seed for the owner | **⚑** New |
| "No pull request has a Preview."                                          | Note                     | Under the list       | None is live                                                           | **⚑** New |
| "Settings"                                                                | Heading                  | Under the list       | Signed in                                                              | **⚑** New |
| "FeatureScript document" / "Where Push FeatureScripts writes."            | Input label, description | Settings             | Signed in; "The backend document" is its placeholder                   | **⚑** New |
| "Save" / "Use the backend document"                                       | Buttons                  | Settings             | Signed in                                                              | **⚑** New |
| "Not an Onshape document"                                                 | Error                    | Under the input      | It names no document                                                   | **⚑** New |
| "Loading environments..." / "Failed to load environments"                 | Loading, error           | In place of the page | Loading, failed                                                        | **⚑** New |
| "GitHub rate limit reached." / "Set GITHUB_TOKEN on staging to raise it." | Title, description       | In place of the page | GitHub refuses the picker's listing for its rate limit                 | **⚑** New |
| "Sign in to choose an environment" / "Sign in"                            | Notice, button           | In place of the page | Signed out                                                             | **⚑** New |

## The seed page

| String                                            | Kind           | Where                | When                    | Review    |
| ------------------------------------------------- | -------------- | -------------------- | ----------------------- | --------- |
| "Seed"                                            | Title          | Top of the page      | The seed's Preview      | **⚑** New |
| "Loading {count} groups..."                       | Status         | Under the title      | A reload is running     | **⚑** New |
| "{count} groups, {failed} failed"                 | Status         | Under the title      | Nothing is loading      | **⚑** New |
| "Archived. Rebuild seed exports it next."         | Status         | Under the title      | The archive is complete | **⚑** New |
| "Build seed" / "Finish and archive"               | Buttons        | Under the status     | The owner               | **⚑** New |
| "Loading the seed..." / "Failed to load the seed" | Loading, error | In place of the page | Loading, failed         | **⚑** New |

## Demo mode

Messages are keyed `demo…`.

| String                             | Kind         | Where                   | When                                                                      | Review    |
| ---------------------------------- | ------------ | ----------------------- | ------------------------------------------------------------------------- | --------- |
| "Demo document"                    | Select label | Settings                | Staging or a pull request's Preview with a demo document, outside Onshape | **⚑** New |
| "Off" / "Part Studio" / "Assembly" | Options      | The select              | With it                                                                   | **⚑** New |
| "The demo document is read-only"   | Tooltip      | A disabled write action | The panel is in the demo document                                         | **⚑** New |
