# Bearing hats

## Summary

FRCDesign's library bearing hats, generated for FRCDesignApp: `libraryBearingHat`, every bearing hat WCP and The Thrifty
Bot sell, built in one Part Studio whose configuration sets every parameter. Files: `bearingHats.fs` (the feature),
`hatTables.ts` (the catalog: the enums and data in `hatTables.gen.fs`, the Part Studio's configuration, and FRCDesign's
manifest `bearingHats.gen.json`).

Sources, in `vendor/`:

- `store-hats.json`: each vendor's store and WCP's docs, listing every hat sold.
- `frcdesign-hats.json`: FRCDesign's hand-made Bearing Retention Hat (WCP)'s records, which name WCP's plates
  (`npx tsx featurescripts/bearingHats/hatTables.ts fetch` refreshes it).
- `TTB-0059.stp`, `TTB-0101.stp`: TTB's STEP files, which TTB's hats are measured from.

Unreleased: it has no release file until it offers WCP's roller plates (see Issues found). It's a part set
(`[parts.bearingHats]`, see docs/featurescripts/parts.md), released into FRCDesignLib's shafts document. Its Part
Studio, Bearing Hat, is built from its definition's `STUDIOS`, never by hand. Robot bearing retention's COTS hats
choose from it and declare it for Auto Assembly, with their screws seated on it (`featurescripts/released/bearing/`).

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryBearingHat` | Bearing hat | A bearing hat from FRCDesign's library, seated at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this style of hat, change the style. (error) | The vendor makes none of this style | Style | none |
| Selected vendor does not make this hat in this size, change the size. (error) | The vendor makes none of this style for this bearing | Bearing size | none |
| Selected vendor does not make this hat with these centers, change the centers. (error) | The vendor makes none of this size at these centers | Center to center | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| WCP's | FRCDesign's record's name: `1.125" OD Bearing Retention Plate (2" C-C)` |
| TTB's | `1.125" OD Bearing Retention Hat (2" C-C)`, `1.125" OD Inline Bearing Hat` |

Each is Aluminum - 6061 (`ALUMINUM`), light grey as uncoated aluminum is, with its vendor's name as its Vendor and its
part number (WCP-0487, WCP-0327, WCP-0488, WCP-0328, TTB-0059, TTB-0101).

## How it works

The configuration asks, in order, each shown by `LookupTable` only where more than one of its options is made with the
choices before it:

1. Vendor: WCP or ThriftyBot.
2. Style: Center (the bearing between its mounting holes) or End (both holes to one side of it).
3. Bearing size: the bearing's outer diameter, 1.125 in or 0.875 in.
4. Center to center: the mounting holes' spacing (2 in, 1.5 in, 1.25 in, or 0.5 in for TTB's end hat).

Each plate lies on the XY plane, above it:

1. Its outline is a circle about the bore, a rim past the bearing's outer diameter, and a lobe round each lobed
   mounting hole, joined by tangents (`core/boundary.fs`), drawn in one sketch whose region is extruded. A center
   hat lobes both holes. An end hat lobes only its far hole, so it tapers to it.
2. It's extruded up by its thickness.
3. Its bore and its mounting holes are cut through. A hat with a counterbore (TTB's) has it cut up from the face it sits
   on, for the bearing's flange.
4. A `mateConnector` at the origin points up, out of the face it sits on, with X toward a mounting hole; a
   `topMateConnector` is on its top.

| Vendor | Style | Thickness | Bore | Counterbore | Holes from the bore | Hole |
| --- | --- | --- | --- | --- | --- | --- |
| WCP | Center | 0.09 in | 0.125 in under the bearing | none | ± half the centers | 0.201 in |
| TTB-0059 | Center | 0.125 in | 1.126 in | 1.235 × 0.065 in | ±1 in | 0.191 in |
| TTB-0101 | End | 0.125 in | 1.126 in | 1.235 × 0.065 in | 1 in, 1.5 in | 0.1969 in |

Robot bearing retention's COTS hats choose by vendor, then bore, style and centers, each level left out where it has
one option. Each hat gives its two holes' places along X (`holeNear`, `holeFar`), so an end hat's screws go to one
side.

## Issues found

- WCP's dimensions are estimates: WCP publishes none. The thickness is the one that gives WCP-0328's listed 0.012 lb of
  6061 with this outline. Confirm each against FRCDesignLib's model, and fix `wcpShape` in `hatTables.ts`.
- WCP's Bearing Roller End Plate (WCP-0475) and Roller Center Plate (WCP-0476) aren't offered yet. WCP publishes
  neither's hole spacing, and FRCDesignLib has no model of either.
- `npm run fs -- render bearingHats --check-all` builds every configuration offline (docs/featurescripts/rendering.md),
  but none has run in Onshape.
