# Get FRCShaper: strings

What [frcshaper.md](../architecture/frcshaper.md) shows a person. The tab's
name and its heading are messages in `src/frontend/messages/en.json`,
`frcShaperTabName` and `pagePickerExtensions`. The page's own words are
FRCShaper's homepage, in `public/frcshaper/index.html`.

## Getting there

| String                                                                    | Kind                    | Where                            | When                                   | Review    |
| ------------------------------------------------------------------------- | ----------------------- | -------------------------------- | -------------------------------------- | --------- |
| "Extensions"                                                              | Menu heading            | Page picker, after the libraries | Always                                 | **⚑** New |
| "Get FRCShaper"                                                           | Menu item               | Page picker, Extensions          | Always                                 | **⚑** New |
| "Get FRCShaper" / "An Onshape extension that inserts and mates FRC parts" | Card title, description | Splash screen                    | Always; see [library.md](./library.md) | **⚑** New |
| "New"                                                                     | Badge                   | Beside the menu item             | Signed in, until first opened          | **⚑** New |

## The page

| String                                                               | Kind       | Where                    | When                              | Review                                 |
| -------------------------------------------------------------------- | ---------- | ------------------------ | --------------------------------- | -------------------------------------- |
| "FRCShaper"                                                          | Title      | The hero                 | Always                            | **⚑** New; the site's                  |
| "Select a hole, press Enter, and the right FRC part goes in, mated." | Lead       | Under the title          | Always                            | **⚑** New; the site's                  |
| "A free extension for Onshape, for Chromium browsers."               | Subtitle   | Under the lead           | Always                            | **⚑** New; the site's                  |
| "Add to Chrome" / "Add to Firefox"                                   | Button     | Under the subtitle       | The browser picked from its arrow | **⚑** New; the site's                  |
| "Chrome" with "Edge, Opera GX" / "Firefox"                           | Menu items | The store button's arrow | Opened                            | **⚑** New; the site's                  |
| "Learn More"                                                         | Button     | Beside the store button  | Always                            | **⚑** New; the site's is "See it work" |
| "Assemble Shift A" / "Add part A" / "Gravity G"                      | Buttons    | The pill at the foot     | Always                            | **⚑** New; the site's                  |
