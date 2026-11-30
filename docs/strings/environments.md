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

## The seed page

| String                                            | Kind           | Where                | When                    | Review    |
| ------------------------------------------------- | -------------- | -------------------- | ----------------------- | --------- |
| "Seed"                                            | Title          | Top of the page      | The seed's Preview      | **⚑** New |
| "Loading {count} groups..."                       | Status         | Under the title      | A reload is running     | **⚑** New |
| "{count} groups, {failed} failed"                 | Status         | Under the title      | Nothing is loading      | **⚑** New |
| "Archived. Rebuild seed exports it next."         | Status         | Under the title      | The archive is complete | **⚑** New |
| "Build seed" / "Finish and archive"               | Buttons        | Under the status     | The owner               | **⚑** New |
| "Loading the seed..." / "Failed to load the seed" | Loading, error | In place of the page | Loading, failed         | **⚑** New |
