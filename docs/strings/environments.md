# Environments: strings

What [environments.md](../architecture/environments.md) shows a person on
staging and PR environments. Messages are keyed `environment…` in
`src/frontend/messages/en.json`.

## The banner

| String               | Kind  | Where              | When                                            | Review    |
| -------------------- | ----- | ------------------ | ----------------------------------------------- | --------- |
| "PR #{number}"       | Label | Above the navbar   | A PR environment                                | **⚑** New |
| "Staging"            | Label | Above the navbar   | Staging                                         | **⚑** New |
| "Pull request"       | Link  | Beside the label   | A PR environment; opens the pull request        | **⚑** New |
| "Backend workspace"  | Link  | Beside it          | A PR environment with a backend workspace       | **⚑** New |
| "Switch environment" | Link  | Last in the banner | Staging and PR environments; opens the selector | **⚑** New |

## The selector

| String                                                                                               | Kind                              | Where              | When                                               | Review    |
| ---------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------ | -------------------------------------------------- | --------- |
| "Environment"                                                                                        | Page title                        | Top of the page    | Signed in                                          | **⚑** New |
| "Which build opens in this browser's panel."                                                         | Description                       | Under the title    | Signed in                                          | **⚑** New |
| "Staging" / "#{number}: {title}"                                                                     | Radio labels                      | The list           | Signed in; the branch is under each pull request's | **⚑** New |
| "No pull request has an environment."                                                                | Note                              | Under the list     | No PR environments                                 | **⚑** New |
| "Loading environments..." / "Failed to load environments"                                            | Loading, error                    | In place of a page | Loading, failed                                    | **⚑** New |
| "Sign in to choose an environment" / "Environments are for people signed in to Onshape." / "Sign in" | Notice title, description, button | In place of a page | Signed out                                         | **⚑** New |

## Demo document mode

| String                             | Kind                       | Where                                                                                                  | When                                                     | Review    |
| ---------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | --------- |
| "Demo document"                    | Select label               | The settings menu                                                                                      | Signed in, outside Onshape, where a demo document is set | **⚑** New |
| "Off" / "Part Studio" / "Assembly" | Select options             | Its options                                                                                            | With it                                                  | **⚑** New |
| "The demo document is read-only"   | Tooltip, row reason, error | Insert, derive, Auto Assembly's run and assemble, the Version Manager's run buttons; any refused write | Demo document mode                                       | **⚑** New |
