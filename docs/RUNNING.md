# Running the app

Onshape launches the app at `/init`, which needs a real Onshape session and
https. Standalone mode is the same SPA without either, and is how to drive the
app locally — including headless. Don't build a stub server for the API; run the
real one.

Put this in `.env` (git-ignored). It is the whole set needed to get a signed-in
admin; the OAuth keys in the README are only for talking to Onshape itself:

```
FORCE_SIGNED_IN=true             # a fake user, so no OAuth round trip
VITE_ACCESS_LEVEL_OVERRIDE=admin # granted by the server, and viewed by the client
```

Then `npm run dev` (applies local D1 migrations, then serves
http://localhost:3000). A headless browser uses that url directly; the tunnel in
the README is only for Onshape.

The test Worker ignores `.env` (`vitest.config.ts` turns that off), so leaving
one in place does not rewrite what the auth tests assert.

Where to point it:

- `/` — redirects to the last tab used, from `localStorage`.
- `/app/library/<library-id>` — a library; ids are in `library-id.ts`.
- `/app/library/<library-id>/groups/<group-id>` — one group.
- `/app/<utility-id>` — a tab that is not a library, from `app-tab.ts`;
  `getTabPath` is what turns either kind into its path.

Insert and derive key off a full element path in the search params, which is
what `useIsConnectedToOnshape` tests, so standalone hides them. Append what
Onshape would send to exercise that UI:
`?elementType=PARTSTUDIO&documentId=…&instanceType=w&instanceId=…&elementId=…`

Or pick a Part Studio or Assembly under **Testing**, **Emulate Onshape**, in
the settings (`lib/onshape-emulation.ts`); no `FORCE_SIGNED_IN` needed. It stands in for a launch in that browser tab,
in a generated document the Worker answers for without calling Onshape
(`lib/onshape/emulated/` in the backend), so the guarded pages work: the
Version Manager, Auto Assembly, Mass Analysis, insert and derive. A call it
doesn't cover fails naming the endpoint; add a function for it in
`endpoints.ts`. A real launch always wins. **Add links** links the emulated
document to a parent and a child, for the Version Manager.

To try Aster as somebody without Onshape, leave out `FORCE_SIGNED_IN` and sign
in by email at `/aster`: the code is printed in the dev server's log.

Aster's examples are missing until `npm run aster:examples`, which takes a few
minutes, and articles' thumbnails until `npm run aster:pictures` after it. The plugin that **Connect AI** installs is missing until
`npm run skill:build`, and the CAD add-ins that `/solidworks` and `/fusion` offer
until `npm run cad:build`, which needs the .NET SDK and NSIS. An add-in opens
another address than its own when `FRCDESIGN_APP_ORIGIN` is set.

Local D1 starts empty, so a library renders "No groups found". Copy staging's
in, as a new Preview's is, rather than reloading from Onshape, which spends the
account's API allocation. It needs `npx wrangler login`:

```
scripts/environments/restore-staging-local.sh
```
