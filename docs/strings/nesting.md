# Nesting: strings

What [nesting.md](../architecture/nesting.md) shows a person. The page's
strings are messages in `src/frontend/messages/en.json`, keyed `nesting…`.
Part ids and feature names are Onshape's.

## Getting there

| String                                                 | Kind                    | Where                  | When                                   | Review    |
| ------------------------------------------------------ | ----------------------- | ---------------------- | -------------------------------------- | --------- |
| "Nesting"                                              | Menu item               | Page picker, Utilities | Always                                 | **⚑** New |
| "Nesting" / "Lay out flat parts on sheets for cutting" | Card title, description | Splash screen          | Always; see [library.md](./library.md) | **⚑** New |

## The page

| String                                                                                       | Kind                 | Where              | When                                  | Review    |
| -------------------------------------------------------------------------------------------- | -------------------- | ------------------ | ------------------------------------- | --------- |
| "Nesting is not available"                                                                   | Notice title         | In place of a page | Standalone                            | **⚑** New |
| "To use Nesting, open FRCDesignApp in an Onshape Part Studio."                               | Notice description   | In place of a page | Standalone                            | **⚑** New |
| "Open a Part Studio to lay out its parts"                                                    | Notice title         | In place of a page | Inside Onshape, outside a Part Studio | **⚑** New |
| "Nesting lays a Part Studio's flat parts out on sheets. Open it from a Part Studio's panel." | Notice description   | In place of a page | Inside Onshape, outside a Part Studio | **⚑** New |
| "Sign in to lay out your parts" / "Sign in"                                                  | Notice title, button | In place of a page | Signed out                            | **⚑** New |
| "Nesting reads your Part Studio and writes the layout into it as you."                       | Notice description   | In place of a page | Signed out                            | **⚑** New |
| "Reading the Part Studio..."                                                                 | Loading              | In place of a page | The features and exports are read     | **⚑** New |
| "Failed to read the Part Studio"                                                             | Error                | In place of a page | That read failed                      | **⚑** New |

## Adding Sheet layout

| String                                                                             | Kind                 | Where              | When                                | Review    |
| ---------------------------------------------------------------------------------- | -------------------- | ------------------ | ----------------------------------- | --------- |
| "Add a Sheet layout" / "Add Sheet layout"                                          | Notice title, button | In place of a page | The Part Studio has no Sheet layout | **⚑** New |
| "Sheet layout holds the parts to cut, and moves them where the layout says."       | Notice description   | In place of a page | No Sheet layout, and no Nest        | **⚑** New |
| "This Part Studio uses Nest. Add a Sheet layout for Nesting to lay out its parts." | Notice description   | In place of a page | No Sheet layout, but a Nest         | **⚑** New |
| "Adding Sheet layout..." / "Added Sheet layout. Pick its parts, then refresh."     | Toast                | Bottom             | Adding it / added                   | **⚑** New |
| "Failed to add Sheet layout"                                                       | Toast                | Bottom             | The insert failed                   | **⚑** New |

## A Sheet layout

| String                                                                                      | Kind                   | Where             | When                                           | Review    |
| ------------------------------------------------------------------------------------------- | ---------------------- | ----------------- | ---------------------------------------------- | --------- |
| "Sheet layout"                                                                              | Select label           | Top of the page   | More than one Sheet layout                     | **⚑** New |
| "This Sheet layout is suppressed" / "Unsuppress it in Onshape, then refresh."               | Notice                 | In place of a run | It is suppressed                               | **⚑** New |
| "This Sheet layout has no parts" / "Pick the parts in its dialog in Onshape, then refresh." | Notice                 | In place of a run | It has no parts yet                            | **⚑** New |
| "Open in Onshape"                                                                           | Button                 | That notice       | Always                                         | **⚑** New |
| "Can't read this Sheet layout"                                                              | Notice title           | In place of a run | Its export doesn't parse; nest-pack says why   | **⚑** New |
| "Layout" / "{width} × {height} mm sheets, {distance} mm between parts"                      | Section title, caption | The run           | Always                                         | **⚑** New |
| "Lay out" / "Lay out again" / "Stop" / "Apply"                                              | Buttons                | The run           | Before a run / after one / during one / always | **⚑** New |
| "{n} parts to lay out." / "{placed} of {total} parts on {n} sheets." / "{n} tries"          | Status                 | Under the buttons | Before a layout / with one / during a run      | **⚑** New |
| "This layout is too long for Sheet layout."                                                 | Alert                  | Under the status  | Its text exceeds the parameter                 | **⚑** New |
| "Too big for the sheet at every angle they may take: {parts}"                               | Alert                  | Under the status  | Some part never fits                           | **⚑** New |
| "Sheet {n}"                                                                                 | Caption, image label   | Over each sheet   | A layout is found                              | **⚑** New |

## Applying

| String                                                                                            | Kind  | Where            | When                            | Review    |
| ------------------------------------------------------------------------------------------------- | ----- | ---------------- | ------------------------------- | --------- |
| "Onshape is rebuilding the Part Studio with the layout. This takes about 20 seconds."             | Alert | Under the status | Applying                        | **⚑** New |
| "Applied the layout"                                                                              | Toast | Bottom           | Sheet layout rebuilt OK or INFO | **⚑** New |
| "Failed to apply the layout"                                                                      | Toast | Bottom           | The write failed                | **⚑** New |
| "Sheet layout placed the parts."                                                                  | Alert | Under the status | OK or INFO                      | **⚑** New |
| "Sheet layout warns about this layout: the parts or settings changed. Refresh and lay out again." | Alert | Under the status | WARNING                         | **⚑** New |
| "Sheet layout failed with this layout. Check it in Onshape."                                      | Alert | Under the status | ERROR                           | **⚑** New |
| "Onshape didn't say how Sheet layout rebuilt."                                                    | Alert | Under the status | No feature state                | **⚑** New |
