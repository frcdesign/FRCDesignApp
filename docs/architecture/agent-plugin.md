# Agent plugin

## Purpose

Lets an AI agent (Claude, Codex, ChatGPT and others) use the library's generated
parts outside Onshape and the app: a skill that finds a part, and builds its STEP file, picture, mass and mate
connectors on the person's own computer. `skill/` holds it, and
`npm run skill:build` builds the whole plugin. The app serves it, and is where people
install and update it from.

It holds only generated parts ([generated-parts.md](./generated-parts.md)). A
part modeled by hand needs Onshape to export it, so it isn't there: for an admin building the library, `library download` gets one through the app
([download.md](./download.md)).

## Invariants

- The plugin runs offline, but for `assembly publish`, `login`, `logout`, `robots`,
  `robot` and `proven`, which reach the app's hosted robots ([aster.md](./aster.md)), and `library`, which reaches
  its libraries, when someone asks for it. It never calls Onshape itself, and needs nothing installed but
  Node.
- It keeps its key to the app in the person's home folder, never in the project,
  and shows it to nobody.
- `robot pull` never replaces a file with changes that aren't published, unless
  it's told to with `--force`.
- What `parts.mjs` takes and answers is public: people's designs and scripts
  hold its part ids, input and option ids, and JSON fields. Add to them, but
  never rename or remove one. Assembly files, and what a team's checks can read, are
  public too ([assemblies.md](./assemblies.md)).
- The manual is split by when it's read, since an agent pays for all of a file it
  opens: `references/assemblies.md` is only what building a design needs, and
  names the rest.
- Lengths it answers are in millimeters, in the STEP file's own axes, and a
  field's name says its unit.
- A choice is honored or refused, never ignored, and every input left at its
  default is named in `defaulted`.
- A mass nobody knows is left out, never 0. A block part's is too, unless its
  vendor publishes one, since a solid block's own mass is far from the real one.
- The skill teaches first: that it's for students to learn is at the top of
  `SKILL.md`, before any command, and nothing below it tells an agent to decide
  for them.
- The skill's folder is whole by itself, since claude.ai can take it without
  the rest of the plugin.
- The skill is the open Agent Skills format (agentskills.io) alone: nothing in
  `SKILL.md` names one agent, or uses a variable or tool only one has.
- One plugin folder serves every agent: `plugin.json` is the open Agent Plugins
  manifest (agent-plugins.org), and `.claude-plugin/` says the same to Claude.
  Change them together.
- The plugin has no top-level `bin/`: claude.ai refuses a plugin with one.
- The urls it installs from (`PLUGIN_MARKETPLACE_PATH`, `PLUGIN_ZIP_PATH`), and the names `frcdesign`
  in its list, never change: people's agents update from them. Both are open to anyone, signed in or not.

## Decisions

- **The engine ships in the plugin.** A build takes under a second on the
  person's computer. Rendering on Cloudflare would cost us for every part, and
  could not build a team's own FeatureScript.
- **A command, not an MCP server.** A skill can run a script, and nothing here
  has to keep running but the assembly viewer, which a command starts too. Aster itself has an MCP server, for agents
  with nothing installed ([aster.md](./aster.md)), which is meant to take the plugin's place. Until it does all the plugin does, both are kept.
- **Installed from the app, not a repository.** Teams use the one we run, always at the version the site
  is. A team that wants its own forks this repository. Claude Code takes a list of plugins by url. Codex
  takes only Git or npm, so it and other agents are asked to unpack the zip themselves.
- **Its version is a hash of what's in it, and is only in the list.** Claude Code updates whenever that
  changes, so a deploy that leaves the plugin alone has nobody download it again.
- **The app's tokenizer reads names.** `1/2`, `.5` and `0.50` are one size here
  as in the app's search ([search.md](./search.md)).
- **Major work is proposed first.** An agent can redesign a robot in minutes, and a team
  that didn't choose it can't explain it. The skill has it model the idea apart from the design
  and wait for a person, but for an early robot or a clear request, where asking again
  would only slow them.
- **AGPL-3.0 as a whole.** It includes brepkit, which is.
