# FeatureScripts

The source of truth for FRCDesign's Onshape FeatureScripts. Every FeatureScript lives in the Robot backend document in
Onshape, and is checked in here as a `.fs` file. They're edited locally in VS Code (with real language support),
pushed to the backend document with the `fs` command, and released to the public frontend document with
`fs release`.

They came from [robot-code](https://github.com/robot-education/robot-code), whose history is part of this repo's. The
Robot Manager Onshape app lived there; its final state is preserved at its
[`robot-manager-final`](https://github.com/robot-education/robot-code/tree/robot-manager-final) tag.

## Layout

| Path                       | What it is                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `featurescripts/`          | The backend document's Feature Studios, plus the TypeScript definitions `fs gen` generates lookup tables, profiles and icons from |
| `featurescripts/released/` | Released FeatureScripts, each with its own files                                     |
| `featurescripts/core/`     | Modules shared between FeatureScripts                                                |
| `fs/src/cli/`              | The `fs` command                                                                     |
| `fs/src/eval/`             | A FeatureScript evaluator, for testing FeatureScript without Onshape                 |
| `fs/src/lsp/`              | The FeatureScript language server, which the VS Code extension runs                  |
| `fs/src/onshape-api/`      | A small Onshape REST API client; see [its README](src/onshape-api/README.md)         |
| `fs/std/`                  | A read-only copy of the Onshape std library, for reference                           |
| `fs/onshape_icons/`        | Onshape's UI icons, for `fs ui`; browse them with its `index.html`                   |
| `docs/featurescripts/`     | How the tools work, conventions for writing FeatureScripts, their writeups and icons |
| `fs/tests/`                | Tests of the tools, and FeatureScript tests                                          |
| `fs/vscode-extension/`     | The VS Code extension; see [its README](vscode-extension/README.md)                  |
| `fs.toml`                  | The configuration: the folders, documents and part sets `fs` works with              |

## Setup

1. Install [Node.js](https://nodejs.org/) (which includes npm).

    On Windows, in PowerShell:

    ```
    winget install --id OpenJS.NodeJS.LTS
    Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
    ```

    The execution policy lets PowerShell run `npm`. Then close and reopen VS Code and its terminals, so they see the new
    `PATH`.

    On macOS or Linux, install it from [nodejs.org](https://nodejs.org/) or your package manager.

2. Install the dependencies, in the root of the repo:

    ```
    npm ci
    ```

3. Create an API key in the [Onshape developer portal](https://dev-portal.onshape.com/keys) and add it to a
   `.env` file in the root of the repo (it's gitignored):

    ```
    API_ACCESS_KEY=<Your API Access Key>
    API_SECRET_KEY=<Your API Secret Key>

    # Optional
    API_LOGGING=false            # Log every request

    # For the documents in FRCDesign's Enterprise (`keys = "FRCDESIGN"` in fs.toml), like the `enterprise`
    # backend `fs push NAME --to enterprise` pushes to: its own API keys
    FRCDESIGN_API_ACCESS_KEY=<Its API Access Key>
    FRCDESIGN_API_SECRET_KEY=<Its API Secret Key>
    ```

    The same variables can be set directly in the environment instead (e.g. in CI). Which Onshape each document is on
    comes from its url in `fs.toml`'s `[documents.<name>]` tables.

4. Install the FeatureScript VS Code extension, then reload VS Code:

    ```
    cd fs/vscode-extension
    npm ci
    npm run install-extension
    ```

5. Check it all works:

    ```
    npm run test:fs
    npm run fs -- status
    ```

### VS Code

Open the repo's root folder. VS Code offers the extensions it recommends (`.vscode/extensions.json`):

- **FeatureScript** (step 4): highlighting, navigation, completions, diagnostics, formatting, a live preview of a
  feature's dialog, and push/pull commands. See [its README](vscode-extension/README.md).
- **Vitest** (`vitest.explorer`): running the tests, `fs`'s included, from the Testing view.
- **Prettier** (`esbenp.prettier-vscode`): formats JSON, Markdown, and TypeScript on save.
- **Code Spell Checker** (`streetsidesoftware.code-spell-checker`): optional.

`fs ui` (screenshots of a feature's dialog) needs Chrome, Edge, or Chromium.

## Using it

```
npm run fs -- push               # push local changes to the backend document (and commit them)
npm run fs -- push NAME --to enterprise   # push a FeatureScript, with what it imports, to another backend to try it
npm run fs -- status             # what differs between the repo and Onshape
npm run fs -- pull               # bring changes made in Onshape into the repo
npm run fs -- check              # find problems in the FeatureScripts (--fix fixes the obvious ones)
npm run fs -- format             # format them like the std library
npm run fs -- gen                # regenerate lookup tables, profiles, and icons from their TypeScript definitions
npm run fs -- build SET          # build a part set's Part Studios in the backend, to try them
npm run fs -- release NAME --minor -d "What changed"   # soft release a FeatureScript or part set to its frontend document
npm run fs -- publish            # on main: make the soft releases hard (the Onshape workflow does)
npm run test:fs                  # run the tests
```

`npm run fs --` runs the command from source, with `tsx`. Every command takes `--help`. More:

- [docs/featurescripts/fs-cli.md](../docs/featurescripts/fs-cli.md): the `fs` command: syncing with Onshape, checking, generated files, releasing,
  and the std library
- [docs/featurescripts/testing.md](../docs/featurescripts/testing.md): testing FeatureScript with the evaluator, and running the tests
- [docs/featurescripts/featurescript-style.md](../docs/featurescripts/featurescript-style.md): conventions for writing FeatureScripts
- [docs/featurescripts/stores.md](../docs/featurescripts/stores.md): vendors' stores, synced for part tables and searched offline
- [docs/featurescripts/feature-writeups.md](../docs/featurescripts/feature-writeups.md) and [docs/featurescripts/icons.md](../docs/featurescripts/icons.md): features' writeups and
  icons
- [fs/vscode-extension/README.md](vscode-extension/README.md): the extension's features, and developing it
