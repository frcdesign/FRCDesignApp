# Studio

## Purpose

Robots designed as assembly files ([assemblies.md](./assemblies.md)), hosted for
teams at `/studio`: a page each, private to the team until it's made public or
given a view-only link. `src/backend/features/studio/` and
`src/frontend/features/studio/` hold it, `skill/src/assembly/publish.ts` the
command that publishes to it, and each side's `features/agents/` and
`skill/src/app/` the sign-in that lets a person's AI agent act for them.

## Invariants

- The server never builds, draws or checks an assembly, or opens a published
  file. The command does all of it on the computer it runs on, and sends the
  finished scenes, reports and picture.
- Only a member of a team ([teams.md](./teams.md)) adds a robot, and it's the
  team's. Its creator, while on the team, and the team's admins change it.
- The example robots come with the app: `npm run build` makes them from the
  repository's own assemblies, listed in `scripts/studio-examples.ts`, and they're
  served as static files. Nobody's account or key is behind one, and nobody
  changes one in Studio. An example's id is in its url, so it's never renamed.
- A robot is seen by its team, by everyone while it's public, and by whoever has
  its link's token. Its files are asked for by the same rule as its page. One the
  caller can't see is answered as if it didn't exist.
- Everything asks for an Onshape sign-in, public robots included, through
  `requireViewerMiddleware` alone.
- An upload key publishes to its one robot and does nothing else: it reads
  nothing back, and changes neither name nor sharing. Only its hash is kept.
- A file is stored under the SHA-256 of its bytes, which R2 checks, so its url
  never changes meaning. A manifest is saved only once all its files are there,
  and only its files are served.
- A published file is its sender's word: it's served as JSON, PNG or plain bytes with
  `nosniff`, and its links are dropped unless they're to a website.
- An assembly's own file isn't published, and neither are the comments kept beside
  it. A hosted robot's comments are its own, written there.
- A robot's comments are read and written by its team alone, and by their agents,
  even while it's public or opened by its link.
- Publishing never changes or deletes a comment. One on an assembly or a part
  that's gone is still listed. Their pictures are in R2 apart from the robot's
  files, since publishing clears those.
- A comment says only whether a person on the team or an AI wrote it. Whose it is
  is kept, and never sent: a team has no member list.
- An agent's key works on `/api/agent` and, naming a robot, on
  `/api/studio-upload`, and nowhere else. There it does what whoever connected it
  could, asked again each time, so leaving the team ends it. It never reaches
  Onshape, and has no access to a library.
- The key is made on the agent's computer. The app is sent only its hash until a
  signed-in person connects it, and keeps only that. One unused for
  `AGENT_KEY_DAYS` stops working.
- Deleting a robot deletes its files and comments. Its team can't be deleted before it.

## Decisions

- **Examples are built, not committed or uploaded.** They always match the
  parts and checks they ship with, for about a minute of each build. Each file has
  to stay under the 25 MiB Cloudflare allows a static asset.
- **Published by a command.** What builds an assembly is the plugin that wrote it.
  An agent someone connected publishes as them. An upload key needs nobody signed
  in, so a team's CI can publish too.
- **Agents sign in through the website.** The person is already signed in to
  Onshape there, and their team is known from it. The command shows a url and a
  code and ends, rather than waiting, since an agent only sees what a command
  says once it's done. The url holds the key's hash, so nothing is stored for an
  agent nobody connects.
- **Only the last version is kept.** The repository has the rest. What a new one
  replaces is deleted at the next publish an hour later, so one under way keeps
  what it has sent.
- **One file to each assembly inside, not one for the robot.** Opening one reads
  it alone, and publishing sends only those that changed.
- **Meshes are apart from the assemblies, in packs.** They're nearly all of a robot's
  size, so it's shown at once with a box for each part, and phones aren't left
  waiting. Each mesh is in one pack, whose meshes are all drawn by the same
  assemblies, so opening one reads nothing it doesn't draw. The first packs have the
  largest parts.
- **An opening is counted for the team only from its members**, as any use is.
