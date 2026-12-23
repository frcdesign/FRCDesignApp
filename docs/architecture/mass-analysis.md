# Mass Analysis

## Purpose

Shows where an assembly's mass is, and which parts have none. It acts
on whatever assembly Onshape launched the app from, under the caller's own
Onshape permissions; the library's access levels have no say over it.

The page has two halves, both at the level opened:

- A treemap of the level's parts and subassemblies, each tile sized by its mass.
  A subassembly's tile opens into its own parts, unless it's a library's. A
  breadcrumb climbs back out.
- A list of the parts below the level with no mass. Hovering one lights up
  every instance of it in Onshape.

It reads masses; it doesn't compute or change them. A part's mass is what the
assembly's bill of materials says, which Onshape works out from the part's
material, or takes from its mass override.

It is not a library feature, and it stores nothing. Its tab is listed
everywhere; without an assembly to act on, the page says what it needs.

## Invariants

- The feature only reads. It writes nothing to Onshape or to storage beyond
  its analytics event.
- Masses cross the API in kilograms. Only the page converts them, to the
  document's mass unit.
- Every mass in the report is Onshape's: the app never computes one from a
  material and a volume.
- A library's subassembly counts toward every total above it, but is never
  opened and its parts are never listed.
- Each report read records `MASS_REPORT`, after the read, in the background.

## Decisions

- **The BOM, not the assembly definition.** One call answers every part's mass
  at every level, already including mass overrides. The assembly
  definition has no masses, so it would cost a metadata call per Part Studio
  besides.
- **Excluded rows and subassembly BOM behavior are ignored.** A part left out
  of a team's BOM still weighs something.
- **A library's subassembly doesn't open.** Its parts are the library's to fix.
- **Read only.** A part's mass is fixed in Onshape, where the hover points.
  Setting it from the panel would rest on undocumented metadata calls, and a
  part in another document can only be changed in that document.
- **Instances come from the BOM's `relatedOccurrences`**, so lighting a part up
  costs no call beyond the BOM. The assembly definition names occurrences in a
  documented shape, but is Onshape's scarcest call.
- **The document's units, from `GET /api/unit-info`.** Its KV entry and the
  units webhook already keep a document's units; mass is one more field on
  them (see [configurations.md](./configurations.md)).
- **Masses go through the quantity parser.** `input-parser.ts` knows mass
  units beside length and angle, so a BOM cell and the page's display convert
  as a configuration's quantities do.
- **No server cache.** A cache keyed by the workspace would need a call to find
  its microversion, which saves nothing over reading the BOM again.
