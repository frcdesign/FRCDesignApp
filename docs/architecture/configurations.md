# Configurations

## Purpose

Onshape parts are configurable: a part studio or assembly declares parameters
(lists, checkboxes, quantities, text) and each combination of values is a
different part. This area parses those parameters, represents what someone
picked, sends it back to Onshape on insert, and enumerates combinations so
search can find a part by any configuration's part number.

It does not own rendering a configuration's picture ([thumbnails.md](./thumbnails.md))
or the load that probes Onshape ([loading.md](./loading.md)); both consume it.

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
- **Assemblies index like part studios.** Their probes send overrides the same
  way, so exclusions apply to both.
