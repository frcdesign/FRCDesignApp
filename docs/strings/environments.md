# Environments: strings

What [environments.md](../architecture/environments.md) shows a person on
staging and the Previews. Messages are keyed `environment…` in
`src/frontend/messages/en.json`.

## The build menu

| String            | Kind        | Where      | When                                   | Review    |
| ----------------- | ----------- | ---------- | -------------------------------------- | --------- |
| "Staging"         | Menu button | The navbar | Staging                                | **⚑** New |
| "PR #{number}"    | Menu button | The navbar | A pull request's Preview               | **⚑** New |
| "Seed"            | Menu button | The navbar | The seed's Preview                     | **⚑** New |
| "Pull request"    | Menu item   | The menu   | A pull request's Preview; opens the PR | **⚑** New |
| "Build seed"      | Menu item   | The menu   | The seed's Preview; opens `/seed`      | **⚑** New |
| "Back to staging" | Menu item   | The menu   | A Preview; clears the choice           | **⚑** New |

## Staging's builds

| String                                                         | Kind                     | Where                | When                                                                  | Review    |
| -------------------------------------------------------------- | ------------------------ | -------------------- | --------------------------------------------------------------------- | --------- |
| "Open in this panel"                                           | Menu section             | Staging's menu       | Signed in                                                             | **⚑** New |
| "Staging" / "#{number}: {title}"                               | Menu items               | Under it             | Signed in; the branch under each pull request's; the open one checked | **⚑** New |
| "No pull request has a Preview"                                | Disabled item            | Under it             | None is live                                                          | **⚑** New |
| "Owner" / "Seed"                                               | Menu section, item       | Under the builds     | The owner, while the seed's Preview answers                           | **⚑** New |
| "Loading builds..." / "Failed to load builds"                  | Disabled item            | In place of the list | Loading, failed                                                       | **⚑** New |
| "GitHub rate limit reached"                                    | Disabled item            | In place of the list | GitHub refuses the listing for its rate limit                         | **⚑** New |
| "Sign in to choose a build"                                    | Menu item                | In place of the list | Signed out                                                            | **⚑** New |
| "Preview settings"                                             | Menu item, dialog title  | The menu's foot      | Always on staging                                                     | **⚑** New |
| "FeatureScript document" / "Where Push FeatureScripts writes." | Input label, description | The dialog           | Always                                                                | **⚑** New |
| "Save"                                                         | Button                   | The dialog           | Always; saving it empty clears it                                     | **⚑** New |
| "Loading settings..." / "Failed to load settings"              | Dialog body              | The dialog           | Loading, failed                                                       | **⚑** New |
| "Not an Onshape document"                                      | Error                    | Under the input      | It names no document                                                  | **⚑** New |
| "Create document"                                              | Button                   | The dialog           | Always                                                                | **⚑** New |
| "Failed to create a document"                                  | Error                    | Under the input      | Onshape refused the new document                                      | **⚑** New |

## Push FeatureScripts

| String                                                                                                                                         | Kind                       | Where               | When                                                                                          | Review    |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------------------- | --------------------------------------------------------------------------------------------- | --------- |
| "Push FeatureScripts"                                                                                                                          | Menu item                  | A Preview's menu    | A pull request's Preview                                                                      | **⚑** New |
| "Created {created}, updated {updated}"                                                                                                         | Toast                      | Bottom of the panel | A push finished                                                                               | **⚑** New |
| "Failed to push FeatureScripts"                                                                                                                | Toast                      | Bottom of the panel | A push failed                                                                                 | **⚑** New |
| "Conflicts" / "Onshape's copies of these aren't this branch's."                                                                                | Dialog title, text         | Over the panel      | A push found conflicts; the studios are listed                                                | **⚑** New |
| "{path}: edited in Onshape" / "{path}: last pushed from {branch}"                                                                              | List items                 | The dialog          | One per conflict, by its reason                                                               | **⚑** New |
| "Building {count} part set(s)..." / "Versioning your document..."                                                                              | Loading toast              | Bottom of the panel | After a push, while the branch's sets build; "Versioning" when it changed only FeatureScripts | **⚑** New |
| "Pushed to your document's group"                                                                                                              | Toast                      | Bottom of the panel | The build finished and placed the sets                                                        | **⚑** New |
| "Failed to build: {error}"                                                                                                                     | Toast                      | Bottom of the panel | The build failed; the error names the studio                                                  | **⚑** New |
| "Overwrite" / "Cancel"                                                                                                                         | Buttons                    | The dialog          | With it                                                                                       | **⚑** New |
| "Can't edit your FeatureScript document" / "Choose a document you can edit in Preview settings, under Staging on staging." / "Back to staging" | Dialog title, text, button | Over the panel      | The user can't edit the document                                                              | **⚑** New |
| "No FeatureScript document" / "Create or choose one in Preview settings, under Staging on staging." / "Back to staging"                        | Dialog title, text, button | Over the panel      | The user chose no document                                                                    | **⚑** New |

## The seed page

| String                                            | Kind           | Where                | When                    | Review    |
| ------------------------------------------------- | -------------- | -------------------- | ----------------------- | --------- |
| "Seed"                                            | Title          | Top of the page      | The seed's Preview      | **⚑** New |
| "Loading {count} groups..."                       | Status         | Under the title      | A reload is running     | **⚑** New |
| "{count} groups, {failed} failed"                 | Status         | Under the title      | Nothing is loading      | **⚑** New |
| "Archived. Rebuild seed exports it next."         | Status         | Under the title      | The archive is complete | **⚑** New |
| "Build seed" / "Finish and archive"               | Buttons        | Under the status     | The owner               | **⚑** New |
| "Loading the seed..." / "Failed to load the seed" | Loading, error | In place of the page | Loading, failed         | **⚑** New |

## Emulate Onshape

Messages are keyed `settingsEmulateOnshape…`.

| String                             | Kind         | Where      | When                                                       | Review    |
| ---------------------------------- | ------------ | ---------- | ---------------------------------------------------------- | --------- |
| "Emulate Onshape"                  | Select label | Settings   | Signed in outside Onshape, on staging, a Preview or in dev | **⚑** New |
| "Off" / "Part Studio" / "Assembly" | Options      | The select | With it                                                    | **⚑** New |
