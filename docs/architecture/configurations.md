# Configurations

## Purpose

Onshape parts are configurable: a part studio or assembly declares parameters
(lists, checkboxes, quantities, text) and each combination of values is a
different part. This area parses those parameters, represents what someone
picked, sends it back to Onshape on insert, and enumerates combinations so
search can find a part by any configuration's part number.

It does not own rendering a configuration's picture ([thumbnails.md](./thumbnails.md))
or the load that probes Onshape ([loading.md](./loading.md)); both consume it.

## Code map

| Path                                                                      | Role                                                                          |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `src/backend/features/configurations/contract.ts`                         | Parameter, `Selection`, `ConfigurationKey`, record and result types           |
| `src/backend/features/configurations/selection.ts`                        | The only place a selection or key is built; see the invariants                |
| `src/backend/features/configurations/utils.ts`                            | Visibility conditions, option resolution, configuration text encodings        |
| `src/backend/features/configurations/input-parser.ts`                     | Parses and evaluates typed quantity expressions (`(2 + 3) in`), and masses    |
| `src/backend/features/configurations/combinations.ts`                     | Indexing limits and bands, enumeration and counting of combinations           |
| `src/backend/features/configurations/roles.ts`                            | Recognizes parameter roles by name (derivation variable, color, ...)          |
| `src/backend/features/configurations/colors.ts`                           | `parseRgba`, `parseColor` and `colorText`: a color's one spelling             |
| `src/backend/features/configurations/instances.ts`                        | Splits a parameter by the choices that filter it, for reporting               |
| `src/backend/features/configurations/units.ts`                            | A workspace's display units, cached in KV                                     |
| `src/backend/features/configurations/part-number.ts`                      | Placeholder and meaningless part numbers                                      |
| `src/backend/features/configurations/stored-selections.ts`                | Reads a selection a saved part or recent stored against the part as it is now |
| `src/backend/features/configurations/routes.ts`                           | `GET /api/configuration/...`, `GET /api/unit-info`                            |
| `src/backend/features/load/parse-configuration.ts`                        | Onshape's configuration response to our parameters, roles attached            |
| `src/backend/features/load/parse-configuration-records.ts`                | `decideIndexing`, probing each combination into a record                      |
| `src/backend/features/search/records.ts`                                  | Records to search records, each with its thumbnail key                        |
| `src/frontend/features/insert/components/configurations.tsx`              | The parameter panel in the insert menu                                        |
| `src/frontend/components/parameter-input.tsx`                             | `ParameterInput` and `ParameterGrid`: each parameter's row, shared            |
| `src/frontend/lib/unit-info.ts`                                           | `useUnitInfo`: the document's units, which quantities show in                 |
| `src/frontend/features/insert/components/configuration-hover-card.tsx`    | A row's icon whose card lists the configuration it opens on                   |
| `src/frontend/features/build-status/components/configuration-section.tsx` | The admin card's parameter table and indexing controls                        |
| `src/frontend/features/build-status/indexing-draft.ts`                    | Indexing edits held until saved                                               |

## Storage

**D1**

- `configurations` — one row per insertable that has parameters: `parameters`
  (the parsed declarations) and `records` (one per probed combination: its
  values and the part number, name, material and vendor Onshape reported). Its
  own table, since both columns are large.
- `insertables.part_metadata` — the default configuration's part data, also the
  fallback record.
- `insertables.index_configurations` — an admin enabled indexing past the
  automatic threshold.
- `insertables.excluded_parameter_ids` — parameters an admin left out of
  indexing.

**KV**: `unit-info:` — a workspace's display units, for a week; a transient
Onshape webhook drops the entry when the units change, after answering the
delivery 200. The entry carries the mass unit and its precision too, which only
Mass Analysis reads ([mass-analysis.md](./mass-analysis.md)). An entry without
a mass unit is read from Onshape again.

**URL**: the `config` app parameter carries the selection being edited, so a
link reopens it.

## The two forms

`AGENTS.md` states the rule; this is the reasoning.

- **Selection** (`Selection`): every declared parameter, with each quantity
  **collapsed** to its value in the parameter's own unit (`collapseQuantity`):
  `(2 + 3) in` is `5 in`, and `25.4 mm` in an inch parameter is `1 in`. It keeps
  as many digits as values are compared at (`1/3 in` is `0.33333333 in`), so
  collapsing never changes a value's canonical form, its thumbnail key, or how
  analytics counts it. It is what is stored, what the url carries, and what
  Onshape is sent, so a derived feature in Onshape shows the collapsed value.
  `toSelection` makes one from anything: a search hit, a saved part, a request
  body, the url. A value that doesn't evaluate is left as given, so the input
  can say why.
- **Configuration key** (`ConfigurationKey`): derived from a selection only to
  name what is stored of a configuration: its thumbnail and, for a generated
  part, its STEP file ([download.md](./download.md)). It holds what the
  selection overrides, canonically spelled (base units, a color as its hex
  code, hidden parameters and derivation variables left out), so selections
  that render the same part share a render and a file. A parameter is hidden
  when its condition doesn't hold, or when it's a list none of whose options
  show (`appliedValues`).
  `DEFAULT_CONFIGURATION_KEY` is the empty string.

Comparing or counting values (analytics, "is this the default") goes through
`canonicalValue` / `canonicalValues`, computed where they are needed, never
stored beside the selection they came from.
`displayedValues` spells a selection for reading: what it applies, enums by
option name, quantities in their own unit, each marked when at its default.

### Showing a row's configuration

A saved, recent or search-result row of a configurable part shows a sliders
icon beside its title (`ConfigurationHoverCard`). Hovering it fetches the
part's parameters with the insert menu's own query, keyed on the microversion,
and lists `displayedValues` of the selection the row opens on: the saved part's
saved one, the recent's, or the hit's matched record, else the defaults.
Values changed from their default are bold. Browsing a group shows no icon, since
every row there opens on the defaults.

## Flows

### Parsing, during a load

1. The load fetches the element's configuration and `parse-configuration.ts`
   turns it into `ConfigurationParameter`s, visibility conditions included.
2. `withRoles` marks parameters whose names say they are a derivation variable,
   a color or its channels, or tessellation. A parameter with a role is never
   indexed; no list or checkbox in the libraries has one yet, so today that
   excludes nothing. A color or its channels can't change a part's properties
   (`affectsProperties`).
3. The parameters are stored on the `configurations` row.

### Indexing

1. `countConfigurations` enumerates the combinations of the **indexed**
   parameters: enums and booleans without a role, minus
   `excluded_parameter_ids`. Visibility is honored, so a hidden parameter keeps
   its default.
2. The count sets the band (`bandOf`): under `AUTO_INDEX_THRESHOLD` (128) indexes
   automatically; at or above it indexes only with `index_configurations`
   (`MANUAL_INDEXING_REQUIRED` otherwise); past
   `MAX_PART_NUMBER_CONFIGURATIONS` (512) never (`CONFIGURATION_LIMIT_EXCEEDED`).
3. `decideIndexing` returns the combinations; `parseConfigurationRecords` probes
   each in batches of 20, with only the values that differ from the defaults
   sent, and stores a record per combination.
4. In the admin card's Configuration section, unchecking a parameter or flipping
   the indexing switch only edits a draft (`indexing-draft.ts`), recounted as
   it changes. **Save** sends both settings in one `POST /api/indexing/...`,
   which re-runs this for the element.

The admin card counts with `countCombinations`, which runs past the cap so it
can show the true count, and bands that count with the same `bandOf`. Each
indexed parameter only multiplies the combinations, so the two counts agree
wherever enumeration doesn't stop, and the card cannot disagree with the load
about the band.

A generated part skips all of this: every configuration is indexed from
its manifest's records, whatever its count, and its indexing isn't configurable
(see [generated-parts.md](./generated-parts.md)).

### Configuring and inserting

1. The insert menu fetches `GET /api/configuration/insertable/:id?v={microversion}`,
   pinned to the microversion so it never refetches mid-edit.
2. The panel keeps a selection. `normalizeSelection` settles it after each edit:
   hidden parameters take their default and an enum lands on a visible option,
   repeated because settling one parameter can change another's options.
3. The panel gives each derivation variable still at its default a unique
   value (`fillDerivationValues`), so each derive is its own configuration.
   An insert that skips the menu leaves it at its default.
4. A color is one picker (`ColorPickerInput` in
   `src/frontend/components/color-picker-input.tsx`): Mantine's `ColorInput`,
   with FRCDesign's preset colors as swatches. Two kinds of parameter get it:
    - a Color typed in as text (`isColorText`), sent as `colorText` spells it:
      six hex digits, then two of its opacity if it has one (`4DD188`,
      `E6E6E6CC`);
    - red, green and blue parameters (`colorChannels`), shown as one row in the
      first's place and set together, counted to 255 or to 1 as the part's
      maximum says.
      A part set's part (`isGenerated`) takes an opacity, so its picker has an
      alpha slider and the see-through presets. Any other part's drops one.
      A picked swatch or color is sent at once; a typed one once the field is
      left.
5. The panel reports the selection and its key; the key drives the preview
   thumbnail.
6. On insert, the server makes the selection whole (`toSelection`) and sends
   only the overrides (`onshapeOverrides`). Onshape refuses a part studio's
   empty configuration (an assembly's is fine), so a part studio left on its
   defaults is sent its first parameter at its default
   (`partStudioInsertOverrides`, which Auto Assembly's inserts use too).

### Search

Each record becomes a search record carrying its values and key
(`search/records.ts`), so a hit on a configuration's part number opens that
configuration and shows its thumbnail. `findRecord` picks the most specific
record for a selection, since records name only what enumeration varied.

## Invariants

- An edit of a placed part lays its changes over the part's own selection
  with `applyChanges`, in `selection.ts`.
- `selection.ts` is the only place a `Selection` or `ConfigurationKey` is built,
  and there are only these two forms.
- A selection is never replaced by its key in storage, and a key is never sent
  to Onshape as a configuration, a render's included: Onshape names a render by
  the value it computes from what it is sent, which a key's base units round.
- Every boundary that receives a configuration (request body, url, stored
  saved part or recent, search hit) passes it through `toSelection`, so quantities
  are collapsed wherever a selection is held.
- Collapsing a quantity never changes its `canonicalValue`.
- Stored and shared selections omit derivation variables (`toStoredSelection`).
- Nothing derived from a person's selection is stored beside it (a saved part, a
  recent): no key, canonical values or identity column. A reload can move the
  defaults and parameters a derived value was measured against, so it is
  derived again on each read. Two stores differ for a reason: a load's records
  keep their key, since each load rewrites them with the parameters they were
  measured against, and the analytics log keeps the canonical values an insert
  applied, as a fact about that moment.
- Parameters with a role are never indexed.
- A color can't change a part's properties. A part's name and its rendered
  metadata, such as its mass, are looked up with every color at its default
  (`propertySelection`). Its key holds the color, so each color has its own
  thumbnail and STEP file.
- The load and the admin UI decide the indexing band with the same
  `combinations.ts` functions.

## Failure and recovery

| Failure                                     | Result                                                               | Recovery                                               |
| ------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------ |
| A combination doesn't regenerate in Onshape | That probe fails; the batch retries, then the load flags the element | Fix the part in Onshape; the next version reloads it   |
| Too many combinations                       | Not indexed; build issue                                             | Uncheck parameters in the card's Configuration section |
| Units change in a workspace                 | Cached units drop via webhook, or expire in a week                   | Automatic                                              |
| A parameter is added after a part was saved | Saved part's selection is short one parameter                        | `toSelection` defaults it on read                      |

## Decisions

- **A list with no options showing is hidden.** Onshape hides it, and refuses
  a configuration setting it off its default, so it's left out of what Onshape
  is sent, of keys and of counts, as a parameter hidden by its condition is.
  Its value is whatever it last held, so it can't tell two parts apart either:
  a generated studio's records leave it out, and match exactly without it.

- **Quantities collapse, in their own unit.** One configuration then has one
  spelling everywhere it is held: a saved part, a recent, the url, the insert
  menu. Onshape's derived feature shows `5 in` rather than the `(2 + 3) in`
  that was typed, which is the cost. Base units would read `0.127 m` there, so
  the parameter's own unit is used, and full precision keeps the canonical form
  unchanged.
- **Keys exist only to name stored files.** Thumbnails, and generated parts'
  STEP files, whose selections that build the same part export the same file.
  Anything else built on a key would inherit its lossy canonicalization;
  comparisons use `canonicalValues`.
- **Roles by name.** Onshape doesn't mark a parameter's purpose, so recognized
  names are stored as `role` at load.
- **A color is text in Onshape and a picker here.** Onshape's Text input
  takes any color and feeds one parsing function (`parseColor` in
  `featurescripts/color/colors.fs`), so a part needs no list of colors.
  The picker's swatches are `colorPresets.gen.json`, which `fs gen` writes
  from `featurescripts/color/colorTables.ts`, the standard colors every
  FeatureScript part takes its appearance from. The app imports the file, so
  the two can't disagree.
- **Only a generated part's color takes an opacity.** Its FeatureScript reads
  one; a library Part Studio's own Color may not.
- **A color is left out of property lookups, not out of the key.** A record
  names a part for every color, and the load renders each record at the
  default one, so a name or mass is found for any color. The picture and the
  STEP file do change, so they stay keyed by it.
- **Derivation variables are filled in the menu.** Onshape takes a repeated
  derive of the same configuration; the unique value only keeps each derive
  distinct, which is the menu's concern, not the server's.
- **Indexing edits are drafted.** Every reindex probes Onshape once per
  combination, so an admin's several edits land in one request rather than
  one each. The draft lives in memory, outside the card, so it survives the
  card closing but not a page load, after which a reload may have changed what
  it was made against. A blue dot on the element's status badge marks one
  left unsaved.
- **Assemblies index like part studios.** Their probes send overrides the same
  way, so exclusions apply to both.

_Last reviewed: 2026-09-27_
