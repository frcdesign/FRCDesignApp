# Standoffs

## Summary

FRCDesign's library standoffs, generated for FRCDesignApp: `libraryStandoff`, #10-32 aluminum standoffs tapped from both
ends, built in one Part Studio whose configuration sets every parameter, in place of FRCDesign's hand-made standoffs.
Files: `standoffs.fs` (the feature), `standoffTables.ts` (the catalog, read from FRCDesign's standoffs in
`vendor/frcdesign-standoffs.json` and refreshed by `npx tsx featurescripts/standoffs/standoffTables.ts fetch`: the enums
and data in `standoffTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `standoffs.gen.json`).
`vendor/` holds REV's STEP files and drawing, which REV's are measured from.

Unreleased. It's a part set (`[parts.standoffs]`, see docs/featurescripts/parts.md), to be released into FRCDesignLib's
spacers document, its Part Studio, Standoff, built from its definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryStandoff` | Standoff | A standoff from FRCDesign's library, standing on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this standoff in this size, change the size. (error) | The vendor makes none in this size | Size | none |
| Selected vendor does not make this standoff in this length, change the length. (error) | The vendor makes none of this size in this length | Length | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Standoff | `#10-32 Aluminum Standoff (<size>, <length> L)`: `#10-32 Aluminum Standoff (3/8" Hex, 1" L)`, `#10-32 Aluminum Standoff (7mm Round, 1-1/4" L)` |

Every standoff is 6061 aluminum (`ALUMINUM`): REV's black anodized (`BLACK`), the rest plain (`MEDIUM_GRAY`). Each has
its vendor as its Vendor and its part number.

## How it works

The configuration asks Vendor (REV, WCP, McMaster-Carr, Swyft), then Size, then Length, each laid out by `LookupTable`
(see docs/featurescripts/fs-cli.md's "Configured Part Studios"): an input shows only where more than one of its options
is made with the choices before it. Size shows for REV, WCP and McMaster-Carr; Swyft makes 7 mm round alone.

What's made comes from FRCDesign's records: each library part names its vendor and size (`LIBRARY_PARTS`; McMaster-Carr's
1/4 in part by its Profile option), and each record its length and part number. Its custom length is left out. Each
vendor's size has a cross section and tap depth (`PROFILES`):

| Standoff | Cross section | Tapped | Source |
| --- | --- | --- | --- |
| REV 3/8 in hex | 3/8 in hex, corners turned to 0.4036 in | through | `REV-21-2062.STEP` (and 2066, 2068); `10-32-Standoffs-DR.pdf` calls the bore #10-32 with no depth |
| REV 1/2 in hex | 1/2 in hex, corners turned to 0.541 in | through | `REV-21-2810.STEP` (and 2809, 2813) |
| WCP 3/8 in and 1/2 in hex | hex | 1/2 in from each end | none: WCP publishes no depth |
| McMaster-Carr 3/8 in and 1/4 in hex, 1/4 in round | hex or round | 3/8 in from each end | none: read from no table |
| Swyft 7 mm round | 7 mm round | 3/4 in from each end | FRCDesign's model of it |

A standoff whose taps would meet (twice its tap depth at least its length) is tapped through.

`libraryStandoff`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Extrudes its cross section up from the origin, its length: a hexagon with a vertex on X, a circle, or the region both
   enclose where a round turns a hex's corners.
3. Bores and taps it (`cutBore`, `addStandoffThread`), from `STANDOFF_THREAD`:
   - tapped through: a bore at the tap drill diameter, 0.159 in, through, with one hole attribute and cosmetic thread
     along it;
   - tapped from each end: a bore at the thread's minor diameter, 0.1528 in, through, then each end opened to the tap
     drill diameter as deep as it's tapped. Each tapped end is then a face of its own, with its own hole attribute and
     cosmetic thread running in from that end, as std's Hole feature sets them.
4. Adds its mate connectors on the axis, as the bushings' do: at the origin pointing up (`mateConnector`); its top,
   pointing up (`topMateConnector`); and its bottom, pointing down (`bottomMateConnector`). Then it deletes the sketch
   and sets the part's properties (the bearings' `setBearingProperties`).

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- WCP's and McMaster-Carr's tap depths are assumed (1/2 in and 3/8 in): neither publishes one this could read.
- REV's are tapped through, as its drawing calls the bore #10-32 with no depth. A 12 in standoff tapped through is
  unlikely; REV may tap only its ends.
- An Onshape face holds one cosmetic thread, so a standoff tapped from both ends has its untapped middle at the thread's
  minor diameter, 0.003 in under the tap drill's radius, to keep each end's tapped face apart.
- FRCDesign gives McMaster-Carr's 1/4 in round 1/8 in and 3/4 in standoffs the same part number, 93330A474.
- Whether Swyft's and WCP's standoffs are anodized isn't known; they're plain.
