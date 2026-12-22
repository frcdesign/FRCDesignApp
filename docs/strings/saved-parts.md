# Saved parts: strings

How saving works is in [saved-parts.md](../architecture/saved-parts.md).
Messages are keyed `savedParts…`, `reorderBar…`, `menuTitle…` and
`insertMenuReset…` in `src/frontend/messages/en.json`.

## Saving

A part row's bookmark, its menu's **Save**, and the insert menu's footer
(`src/frontend/features/saved-parts/components/`).

| String                                                            | Kind                    | Where                                     | When                                             | Review                               |
| ----------------------------------------------------------------- | ----------------------- | ----------------------------------------- | ------------------------------------------------ | ------------------------------------ |
| "Save" / "Save another"                                           | Button title, menu item | A part row's bookmark and menu            | Signed in; "Save another" once the part is saved | **⚑** New; replaces the heart        |
| "Name"                                                            | Input label             | The insert menu's save popover            | Opening the bookmark in the insert menu          | **⚑** New                            |
| "Update "{name}""                                                 | Button                  | Under **Save** in the popover             | The menu was opened from a saved part            | **⚑** New; replaces "Set as default" |
| "Rename"                                                          | Tooltip                 | The pencil beside the insert menu's title | Saving, or opened from a saved part              | **⚑** New                            |
| "Reset to saved configuration" / "Reset to default configuration" | Tooltip                 | The insert menu's reset button            | Opened from a saved part / otherwise             | **⚑** New                            |
| "Saved {name}."                                                   | Success toast           |                                           | A save went through                              | **⚑** New                            |
| "Saved part updated."                                             | Success toast           |                                           | **Update** went through                          | **⚑** New                            |
| "Cannot save a hidden part."                                      | Error toast             |                                           | Saving a part hidden from users                  | **⚑** New                            |
| "This saved part has moved. Open it again to update it."          | Error toast             |                                           | **Update**, after an editor replaced the part    | **⚑** New                            |
| "Failed to save {name}." / "Failed to update saved part."         | Error toast             |                                           | The write failed without a worded reason         | **⚑** New                            |

## The Saved list

The **Saved** section of a library
(`src/frontend/features/saved-parts/components/saved-parts-list.tsx`).

| String                                                                                         | Kind               | Where                                  | When                                         | Review                |
| ---------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------- | -------------------------------------------- | --------------------- |
| "Saved"                                                                                        | Section title      | Top of a library                       | Signed in, with a saved part                 | **⚑** Was "Favorites" |
| "Loading saved parts..." / "Failed to load saved parts."                                       | Notice             | In place of the list                   | Loading / it failed                          | **⚑** New             |
| "Delete"                                                                                       | Button title       | A saved row's filled bookmark          | Always                                       | **⚑** New             |
| "Replaced by {name}"                                                                           | Text               | Under a saved row's name               | Its part was replaced, and it didn't move    | **⚑** New             |
| "Rename" / "Duplicate" / "Reorder..." / "Delete"                                               | Menu items         | A saved row's menu, under **Saved**    | Always                                       | **⚑** New             |
| "{name} copy"                                                                                  | Default name       | The row **Duplicate** adds             | Duplicating                                  | **⚑** New             |
| "Deleted {name}." / "Undo"                                                                     | Info toast, button |                                        | A delete went through                        | **⚑** New             |
| "Drag to reorder" / "Save order"                                                               | Bar label, button  | The bar at the bottom while reordering | After **Reorder...**                         | **⚑** New             |
| "Cannot reorder saved parts" / "Clear the search and filters to reorder saved parts."          | Alert title, body  | A modal                                | **Move up** or **Move down** while searching | **⚑** New             |
| "Failed to rename saved part." / "Failed to delete {name}." / "Failed to reorder saved parts." | Error toast        |                                        | The write failed without a worded reason     | **⚑** New             |
