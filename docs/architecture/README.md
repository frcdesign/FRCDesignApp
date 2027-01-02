# Architecture

One short document per feature area, holding what the code can't tell you:

- **Purpose**: what the area is for, and what it deliberately is not.
- **Invariants**: rules that must keep holding. A test is worth more than a line
  here, so give a rule a test where it can have one.
- **Decisions**: choices that look wrong or have a tempting alternative, each
  with its reason.

Leave out what the code shows: signatures, tables and keys, the steps of a flow,
and the strings a person sees. Change a document only when a change breaks or
adds an invariant, or reverses a decision. Most changes touch none.

`npm run check:docs` fails when a document names a path that doesn't exist.

| Document                                   | Covers                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| [thumbnails.md](./thumbnails.md)           | Element, group and configuration thumbnails: rendering, R2 storage, cleanup        |
| [configurations.md](./configurations.md)   | Parameters, selections, configuration keys, indexing and enumeration               |
| [loading.md](./loading.md)                 | Loading a document into the library: jobs, the load workflow, webhooks             |
| [saved-parts.md](./saved-parts.md)         | Per-user saved parts: names, configurations, order                                 |
| [replacements.md](./replacements.md)       | Replacing library parts with another: moving saved parts, keeping their usage      |
| [recents.md](./recents.md)                 | Per-user recently inserted parts, and the configuration each was inserted with     |
| [fasten.md](./fasten.md)                   | Insert and fasten: fasten mates to picked circular edges or faces                  |
| [auth.md](./auth.md)                       | Onshape OAuth, sessions, access levels, and the environment variables              |
| [environments.md](./environments.md)       | Staging, the Previews, how staging signs them in and copies them, and the picker   |
| [search.md](./search.md)                   | Building, serving and querying each library's search index                         |
| [analytics.md](./analytics.md)             | Usage tracking, rollups, and the public dashboard                                  |
| [build-issues.md](./build-issues.md)       | Build issues, the checks that raise them, and the admin card editors fix them from |
| [version-manager.md](./version-manager.md) | Links between Onshape workspaces, and the pushes and pulls along them              |
| [feedback.md](./feedback.md)               | Reports to Discord: the feedback form, part reports, error reports                 |
| [auto-assembly.md](./auto-assembly.md)     | Auto Assembly: sizing fasteners to holes, scanning and caching, inserting, picking |
| [edit-parts.md](./edit-parts.md)           | Editing copies of a library part already in an assembly                            |
| [generated-parts.md](./generated-parts.md) | Library parts FeatureScript generates: syncing their records, loading, the badge   |
| [releases.md](./releases.md)               | How `fs` sends part set and FeatureScript releases to the app                      |
| [download.md](./download.md)               | STEP downloads from the standalone app, and why they need sign-in                  |
| [cad.md](./cad.md)                         | The SOLIDWORKS and Fusion add-ins, and the app inside them                         |
| [testbench.md](./testbench.md)             | The owner's page for probing Onshape: raw calls, rate limits, toolbar, webhooks    |
| [featurescripts.md](./featurescripts.md)   | The FeatureScripts tab: release records, categories, examples, adding a feature    |
| [mass-analysis.md](./mass-analysis.md)     | Mass Analysis: an assembly's mass by part, and the parts with none                 |
| [frcshaper.md](./frcshaper.md)             | FRCShaper: the extension's homepage in a tab of its own, and its store clicks      |
| [agent-plugin.md](./agent-plugin.md)       | The plugin for AI agents: the parts skill, its command, and what of it is public   |
| [assemblies.md](./assemblies.md)           | Assembly files, their checks, and the viewer                                       |
| [fields.md](./fields.md)                   | Game field elements that robots are posed on                                       |
| [aster.md](./aster.md)                     | Aster: teams' robots hosted at `/aster`, their sharing, and publishing them        |
| [teams.md](./teams.md)                     | FIRST teams: organizations, membership, team context, settings, medals             |
| [performance.md](./performance.md)         | Timings, Cloudflare's bill, and the hourly alerts on both                          |
| [platform.md](./platform.md)               | Onshape client, errors, retries and timeouts, concurrency, toasts, pushes, caching |

[REFERENCE.md](../REFERENCE.md) is the tour of the whole system,
[GUIDE.md](../GUIDE.md) holds recipes, [UTILITIES.md](../UTILITIES.md) is the one
for adding a utility tab, and [ONSHAPE.md](../ONSHAPE.md) holds what we know of
Onshape itself.
