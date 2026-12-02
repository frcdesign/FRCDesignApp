# Teams: strings

What [teams.md](../architecture/teams.md) shows a person. They are messages
in `src/frontend/messages/en.json`, keyed `team…`, and the dashboard's
`dashboardFeatureTeam…` and `dashboardSourceTeam…`. The errors are written by
the backend (`features/teams/`), and the app shows them as they come.

## Team panel

Opened by **Team**, beside settings in the navbar.

| String                                  | Kind                        | Where                        | When                                                     | Review    |
| --------------------------------------- | --------------------------- | ---------------------------- | -------------------------------------------------------- | --------- |
| "Team"                                  | Button tooltip, modal title | The navbar                   | Signed in                                                | **⚑** New |
| "Team"                                  | Select label                | The Team panel               | On a team                                                | **⚑** New |
| "FRC 254 The Cheesy Poofs" / "Personal" | Options                     | Team                         | Personal only outside a team's document                  | **⚑** New |
| "Set by this document"                  | Description                 | Under Team, disabled         | The document's organization registered one of your teams | **⚑** New |
| "Team dashboard" / "Open dashboard"     | Row label, button           | The Team panel               | On a team                                                | **⚑** New |
| "Organization" / "Register team"        | Row label, button           | The Team panel               | Launched from a company's document                       | **⚑** New |
| "FIRST teams" / "Refresh"               | Row label, button           | Admin settings, FRCDesignApp | The owner                                                | **⚑** New |
| "FIRST teams refreshed"                 | Success toast               |                              | The refresh finished                                     |           |
| "Failed to switch team"                 | Error toast                 |                              | Choosing a team failed                                   |           |

## Register team

| String                                                                          | Kind                   | Where            | When                                                         | Review          |
| ------------------------------------------------------------------------------- | ---------------------- | ---------------- | ------------------------------------------------------------ | --------------- |
| "Register team"                                                                 | Modal title, button    |                  | From the Team panel, or by Team itself for a company's admin | **⚑** New       |
| "Links {organization} to a FIRST team."                                         | Description            | Top of the modal | The organization has a name on record                        | **⚑** New       |
| "Team" / "Number or name"                                                       | Select label, hint     |                  | Always                                                       | **⚑** New       |
| "Your teams" / "FIRST teams"                                                    | Option groups          | Team             | Both groups have teams                                       | **⚑** New       |
| "No team found"                                                                 | Empty dropdown         | Team             | The search matched nothing                                   |                 |
| "Onshape team"                                                                  | Input label            |                  | Always                                                       | **⚑** New       |
| "Only its members join. Leave empty for everyone in the organization."          | Description            | Onshape team     | Always                                                       | **⚑** Two ideas |
| "Invalid Onshape team link"                                                     | Input error            | Onshape team     | No team id in what was typed                                 | **⚑** New       |
| "Team registered" / "Failed to register team"                                   | Success, error toast   |                  | After Register                                               |                 |
| "Only an admin of {company} can register it to a team."                         | Error, from the server |                  | The caller doesn't administer the company                    | **⚑** New       |
| "{company} is already registered." / "That Onshape team is already registered." | Error, from the server |                  | The company or subteam has a team                            | **⚑** New       |
| "FIRST doesn't list that team."                                                 | Error, from the server |                  | The number isn't in FIRST's list                             | **⚑** New       |
| "That Onshape team isn't in this organization."                                 | Error, from the server |                  | Another company owns the Onshape team                        | **⚑** New       |

## Team settings

In the Team panel, for an admin of the current team.

| String                                                                                                                | Kind                                          | Where                 | When                                                 | Review    |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------- | ---------------------------------------------------- | --------- |
| "Team settings"                                                                                                       | Section header                                | The Team panel        | Always                                               | **⚑** New |
| "Edit favorites" / "Everyone" / "Admins only"                                                                         | Row label, options                            | Team settings         | Always                                               | **⚑** New |
| "Generic vendor"                                                                                                      | Row label                                     | Team settings         | Always                                               | **⚑** New |
| "Require" / "Prefer" / "No preference" / "Avoid" / "Ban"                                                              | Options                                       | Generic vendor        | Always                                               | **⚑** New |
| "Preferred vendors"                                                                                                   | Multi-select label                            | Team settings         | Always                                               | **⚑** New |
| "Team colors" / "Name" / "Hex or RGB" / "Add" / "Remove color"                                                        | Section header, placeholders, button, tooltip | The Team panel        | Add while under six colors                           | **⚑** New |
| "Organizations"                                                                                                       | Section header                                | The Team panel        | Always                                               | **⚑** New |
| "{organization}, one Onshape team"                                                                                    | Row                                           | Under Organizations   | A subteam registration                               | **⚑** New |
| "Remove"                                                                                                              | Tooltip                                       | An organization's row | Always                                               | **⚑** New |
| "Admin team" / "Its members are the admins. Leave empty for the organizations' admins." / "Onshape team link" / "Set" | Input label, description, placeholder, button | Under Organizations   | No admin team                                        | **⚑** New |
| "Admin team" / "{name}" / "Clear admin team"                                                                          | Row label, value, tooltip                     | Under Organizations   | An admin team                                        | **⚑** New |
| "Sync members"                                                                                                        | Button                                        | Under Organizations   | Always                                               | **⚑** New |
| "Failed to sync members"                                                                                              | Error toast                                   |                       | A roster Onshape wouldn't list                       | **⚑** New |
| "Onshape wouldn't list {names}." / "You aren't in {name}."                                                            | Errors, from the server                       |                       | A sync that failed; an admin team without the caller | **⚑** New |
| "Failed to save team settings" / "Failed to update team"                                                              | Error toasts                                  |                       | A setting or organization edit failed                |           |

## Favorites, recents and color

| String                                                 | Kind                   | Where                       | When                                       | Review    |
| ------------------------------------------------------ | ---------------------- | --------------------------- | ------------------------------------------ | --------- |
| "Team favorite"                                        | Tooltip                | The team icon on a favorite | A team favorite                            | **⚑** New |
| "Add to team favorites" / "Remove from team favorites" | Menu item              | A part's menu, Favorites    | Allowed to edit team favorites             | **⚑** New |
| "Team favorites"                                       | Menu section           | A team favorite's menu      | Allowed to edit team favorites             | **⚑** New |
| "Your team's admins manage its favorites."             | Error, from the server |                             | A member edits while members can't         | **⚑** New |
| "Failed to update team favorites"                      | Error toast            |                             | An edit failed                             |           |
| "Mine" / "Team"                                        | Segmented control      | Top of Recently Used        | On a team                                  | **⚑** New |
| "Color"                                                | Row label              | Configuration inputs        | A part with color channels or a text color | **⚑** New |
| "Custom"                                               | Option                 | Color                       | On a team with colors                      | **⚑** New |
| "Hex or RGB"                                           | Placeholder            | Color's input               | Custom, or off a team                      | **⚑** New |

## Team page

At `/dashboard/teams/:teamId`.

| String                                         | Kind                   | Where                            | When                                     | Review    |
| ---------------------------------------------- | ---------------------- | -------------------------------- | ---------------------------------------- | --------- |
| "Sign in to see your team" / "Sign in"         | Notice, button         | The page                         | Signed out                               | **⚑** New |
| "Loading team..." / "Failed to load team"      | Loading, error         | The page                         |                                          |           |
| "{year}, September to August"                  | Subtitle               | Under the team's name            | Always                                   | **⚑** New |
| "Uses" / "Active members"                      | Tile labels            | Top row                          | Always                                   |           |
| "All uses"                                     | Card title             | Top row                          | Always                                   | **⚑** New |
| "Top {percent}%"                               | Card value             | Each category                    | Ten or more teams used it                | **⚑** New |
| "Ranked once {count} teams use it"             | Card value             | Each category                    | Fewer than ten teams used it             | **⚑** New |
| "Not used yet"                                 | Card value             | Each category                    | The team never used it this year         | **⚑** New |
| "{n} use(s), {perMember} per member"           | Card caption           | Each category                    | Always                                   | **⚑** New |
| "Gold" / "Silver" / "Bronze"                   | Medal icon tooltip     | A category card's corner         | Top 10%, 25%, 50%                        | **⚑** New |
| "Your team" / "Others"                         | Chart legend           | A ranked category's distribution | Ranked                                   | **⚑** New |
| "Teams" / "Uses per member"                    | Chart tooltip          | A ranked category's distribution | Hovering a bar                           | **⚑** New |
| "Team favorites" / "Team's recently used list" | Feature, source labels | The public dashboard             | Feature usage and How people use the app | **⚑** New |
