# Previews and FRCDesignApp Companion: strings

What [previews.md](../architecture/previews.md) shows a person. They're
messages in `src/frontend/messages/en.json`, keyed `companion…`, with the
extension's name as a parameter (`COMPANION_NAME`). The extension's own name
and description are in its manifests (`src/extension/manifest.ts`), which the
stores and the browser's extensions page show.

## The navbar

| String                             | Kind    | Where                         | When                                                                  | Review    |
| ---------------------------------- | ------- | ----------------------------- | --------------------------------------------------------------------- | --------- |
| "Get FRCDesignApp Companion"       | Tooltip | The puzzle piece, info badge  | Inside Onshape, in Chrome, Edge, Opera or Firefox, without it running | **⚑** New |
| "FRCDesignApp Companion connected" | Tooltip | The puzzle piece, check badge | The extension answered                                                | **⚑** New |

## After an insert

| String                                                                                                            | Kind               | When                                                                                        | Review    |
| ----------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------- | --------- |
| "Tip: Get the FRCDesignApp Companion extension to preview Auto Assembly's parts in Onshape, and flip them there." | Tip toast          | A library insert or an Auto Assembly run started, once a load, three times, until connected | **⚑** New |
| "Get it"                                                                                                          | Button, in the tip | With the tip                                                                                | **⚑** New |

## Flipping

| String | Kind    | Where                                                  | When            | Review    |
| ------ | ------- | ------------------------------------------------------ | --------------- | --------- |
| "Flip" | Tooltip | A row's flip toggle, in Auto Assembly's lists          | Always          | **⚑** New |
| "Flip" | Tooltip | A flip arrow in Onshape's view, drawn by the extension | Under the mouse | **⚑** New |

The panel's "Flip" is `autoAssemblyFlip`, which the assemble dialog shares.
The arrow's is the extension's own (`src/extension/flip-handles.ts`).

## The extension

| String                                                                                             | Kind                  | Where                           | When   | Review    |
| -------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------- | ------ | --------- |
| "FRCDesignApp Companion"                                                                           | Extension name        | The stores, the extensions page | Always | **⚑** New |
| "FRCDesignApp inside Onshape: previews of parts before they're inserted, and flip arrows on them." | Extension description | The stores, the extensions page | Always | **⚑** New |
