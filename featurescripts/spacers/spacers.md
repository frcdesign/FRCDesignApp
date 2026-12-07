# Spacers

## Summary

FRCDesign's library spacers, generated for FRCDesignApp: `librarySpacer`, built in one Part Studio whose configuration
sets every parameter, in place of FRCDesign's hand-made spacers. Files: `spacers.fs` (the feature), `spacerTables.ts`
(the catalog, read from FRCDesign's spacers in `vendor/frcdesign-spacers.json` and refreshed by
`npx tsx featurescripts/spacers/spacerTables.ts fetch`: the enums and data in `spacerTables.gen.fs`, the Part Studio's
configuration, and FRCDesign's manifest `spacers.gen.json`).

Unreleased. It's a part set (`[parts.spacers]`, see docs/featurescripts/parts.md), to be released into FRCDesignLib's
spacers document, its Part Studio, Spacer, built from its definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySpacer` | Spacer | A spacer from FRCDesign's library, standing on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this spacer with this bore, change the bore. (error) | The vendor makes none with this bore | Bore | none |
| Selected vendor does not make this spacer in this size, change the size. (error) | The vendor makes none of this bore in this size | Size | none |
| Selected vendor does not make this spacer in this material, change the material. (error) | None of this bore and size in this material | Material | none |
| Selected vendor does not make this spacer with this outer diameter, change the outer diameter. (error) | None of these in this outer diameter | Outer diameter | none |
| Selected vendor does not make this spacer in this length, change the length. (error) | None of these in this length | Length | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Spacer | `<bore> <material> Spacer (<length> L, <OD> OD)`: `#10 Aluminum Spacer (1/2 in L, 3/8 in OD)`, `1/4 in ID Aluminum Spacer (0.594 in L, 3/8 in OD)`, `1/2 in Hex Acetal Spacer (1/4 in L, 3/4 in OD)`, `1/2 in Hex Acetal Spacer (1 in L, 0.770 in OD)` |

Each has its vendor as its Vendor and its part number where FRCDesign's record has one. Materials and appearances:

| Material | FeatureScript material | Appearance |
| --- | --- | --- |
| Aluminum | Aluminum - 6061 | medium gray |
| Steel | Steel | zinc-coated steel |
| Brass | Brass, 8.5 g/cm³ (`SPACER_BRASS`) | brass yellow |
| Nylon | Nylon 6/6 | white |
| Acetal | Acetal | black |
| Polycarbonate | Polycarbonate, 1.2 g/cm³ | clear (`CLEAR`) |
| Polypropylene | Polypropylene, 0.905 g/cm³ | black |

## How it works

The configuration asks Vendor, then Bore (Round or Hex), Size (#8, #10, 1/4, 3/8, or 1/2 in), Material,
Outer diameter, and Length, each laid out by `LookupTable` (see docs/featurescripts/fs-cli.md's "Configured Part
Studios") as the bushings' are: an input shows only where more than one of its options is made with the choices
before it. The dialog is a flat list of the same enums, with no conditions.

What's made comes from FRCDesign's records (`LIBRARY_PARTS`). Each library part gives its vendor, bore, and size. Each
record's name gives its length, outer diameter, and material (`parse`). Lengths and diameters keep the record's
spelling, so `0.100 in` and `20 mm` stay as the vendor names them. Of two records the same, the first is kept.

Each spacer carries its own bore (`boreShape`). Round bores go by size (`SIZES`):

| Size | Bore | Source |
| --- | --- | --- |
| #10 | 0.196 in round | FRCDesign's WCP #10 spacer Part Studio |
| #8 | 0.170 in round | guessed: a #8 close-fit clearance |
| 1/4, 3/8, 1/2 in ID | nominal round | their names |

Hex bores go by vendor and size (`HEX_BORES`), each with the corners its CAD has. Each is measured from its Profile
sketch in FRCDesignLib's spacers document:

| Vendor | Size | Across flats | Corners | Source |
| --- | --- | --- | --- | --- |
| AndyMark | 1/2 in | 0.501 in | sharp | 1/2" Hex Shaft Spacer (AM) |
| AndyMark | 3/8 in | 0.376 in | sharp | 3/8" Hex Shaft Spacer (AM) |
| WCP | 1/2 in | 0.510 in | sharp | 1/2" Hex Shaft Spacer (WCP) |
| WCP | 3/8 in | 0.385 in | sharp | 3/8" Hex Shaft Spacer (WCP) |
| ThriftyBot | 1/2 in | 0.510 in | sharp | 1/2" Hex Shaft Spacer (TTB) |
| REV | 1/2 in | 0.500 in | rounded to 0.540 in | 1/2" Hex Shaft Spacer (REV) |
| Swyft | 1/2 in | 0.500 in | rounded to 13.75 mm | none: see Issues found |
| Swyft | 3/8 in | 0.375 in | rounded to 10.25 mm | none: see Issues found |

Names say "Hex" whichever corners it has.

`librarySpacer`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Revolves its half section (`spacerProfile`, in `PROFILE_PLANE`) a full turn about Z: a solid cylinder from the
   origin up to its length.
3. Cuts the bore through with the bearings' `cutBore`.
4. Adds its mate connectors on the axis, as the bushings' do: where it stands, at the origin pointing up
   (`mateConnector`); its top, pointing up (`topMateConnector`); and its bottom, pointing down (`bottomMateConnector`).
   Then it deletes the sketches and sets the part's properties (the bearings' `setBearingProperties`).

There are no `try`s.

## Left out

- VEX's 1/2 in and 3/8 in hex shaft spacers: FRCDesign's records name them 3/8 in OD, which can't hold a 1/2 in hex.
  They're offered once their outer diameters are measured.
- FRCDesign's Custom spacers, spacer stock (VEX's ThunderHex and AndyMark's), motor shaft and motor mount spacers, shaft
  component spacers, and REV's MAXSpline spacer: each is configured by its own dimensions or isn't a plain spacer.
- A Generic vendor: every spacer here is one a vendor sells.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- Vendor sites refused fetching, so bores other than WCP's #10 are nominal or guessed (#8), and acetal and
  polypropylene spacers' colors are guessed black.
- REV's 1/8 in and 1/4 in #10 nylon spacers both carry REV-21-2085 in FRCDesign's records.
- Swyft's hex spacers' tabs in FRCDesignLib model a round bore, and no Swyft STEP was read, so their corners are
  rounded as the bearings' and Robot shaft's are.
