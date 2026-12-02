# User-facing strings

One file per feature area, beside its document in
[`docs/architecture/`](../architecture/README.md), listing the strings the area
shows a user that are worth a reviewer's read: titles, labels, descriptions,
placeholders, toasts, tips, and errors written for the
user.

| File                                       | Area                                                            |
| ------------------------------------------ | --------------------------------------------------------------- |
| [build-issues.md](./build-issues.md)       | Build issues, the admin card, and the Admin settings            |
| [library.md](./library.md)                 | The splash screen, and the library pages                        |
| [feedback.md](./feedback.md)               | Reports, the access page, and the dashboard's counts            |
| [download.md](./download.md)               | STEP downloads from the standalone app                          |
| [version-manager.md](./version-manager.md) | The Version Manager's page, welcome and suggested links         |
| [analytics.md](./analytics.md)             | The dashboard's usage numbers, charts and tables                |
| [featurescripts.md](./featurescripts.md)   | The FeatureScripts tab, its cards and details (proposed)        |
| [testbench.md](./testbench.md)             | The owner's testbench page                                      |
| [edit-parts.md](./edit-parts.md)           | Edit parts: picking the parts, and the menu                     |
| [auto-assembly.md](./auto-assembly.md)     | Auto Assembly's page, its runs, and pick problems               |
| [fasten.md](./fasten.md)                   | Insert and fasten's card, toasts and tip                        |
| [mass-analysis.md](./mass-analysis.md)     | Mass Analysis's page, its chart and parts without a mass        |
| [environments.md](./environments.md)       | Staging and Previews: the build menu                            |
| [teams.md](./teams.md)                     | Team switching, registering, settings, the team page            |
| [team-libraries.md](./team-libraries.md)   | A team's library: the picker, the empty library, the Team panel |

## Shape of a file

- A short opening line: the area's document, and where its strings live in the
  code.
- One section per place a person meets them — a card section, a menu, a
  dialog — each a table with these columns:
    - **String**, word for word, in quotes. A string built from values shows
      them as `{name}`; variants of one string share a row, split by `/`.
    - **Kind**: what it is on screen — badge, tooltip, switch label, row
      description, section title, confirm title or body, loading, success or
      error toast.
    - **Where** it appears; blank for a toast.
    - **When** it shows: the state or action that brings it up, so a reviewer
      can judge it without opening the app.
    - **Review**: **⚑** and a few words for a string that particularly wants
      attention — one that may not need to exist at all, depending on
      preference; one that is long; one that repeats another; or one that is
      new or reworded and has likely not been reviewed before. Blank otherwise.
- A set of strings with a shape of its own, such as build issues' title,
  description, severity and trigger, gets a table in that shape instead.

Leave out trivial, uncontroversial strings: a "Save" or "Cancel" button, a
column heading that only names its column.

The text itself lives in the message catalog, `src/frontend/messages/en.json`
(`AGENTS.md` covers it); these files are where it is reviewed. Update a file in
the same commit as the messages it lists.
