# Custom spacer

## Summary

Round spacers of any size, generated for FRCDesignApp: `customSpacer`, with a round, hex or spline bore, in one Part
Studio whose configuration sets every parameter. Files: `customSpacer.fs` (the feature) and `customSpacerTables.ts` (the
configuration, the enums in `customSpacerTables.gen.fs`, and the manifest `customSpacers.gen.json`).

Unreleased. It's a part set (`[parts.customSpacers]`, see docs/featurescripts/parts.md), for FRCDesignLib's Spacers &
Standoffs, in place of its Custom Spacer, Custom Round ID Spacer and Custom Snap-On Hex Shaft
Spacer, and the Falcon 500 motor shaft spacers VEX no longer sells.

## Strings

Its labels and descriptions are in [customSpacer.strings.txt](customSpacer.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Bore is bigger than the spacer, shrink it or widen the outside. | The bore's corners reach the outside | The bore's size, or its type where that sets it (and Clearance, with a Custom fit over 0), and Outside; the bore | none |
| Clearance is too large for this spline. | The spline's smallest arcs offset away | Clearance; the bore without it | Selected offset is too large, decrease the value. |
| Gap is wider than the spacer, shrink it. | Snap-on gap reaches across the outside | Snap-on gap; the slot | none |
| Unknown color, enter a hex code like 4DD188. | Color isn't a hex code or R, G, B (`parseColor`) | Color; the spacer, in blue | none |

## How it works

A spacer runs from the origin up along Z, with a `mateConnector` at the origin, and a `topMateConnector` and
`bottomMateConnector` at its ends, pointing out of it. A hex bore's corner is on X.

Fit shows for the bores which are a shaft's size (the standard hexes and splines). A bore whose size is typed in is cut at
that size. The Falcon spline, which the Kraken shares, is the pulleys' (`falconOutline`), which has its clearance.

A Snap-on gap over 0 cuts a slot that wide from the bore out through the +Y side, square to a hex bore's flat.

A spacer is named for its material and bore, `PLA Spacer, 1/2 in. hex bore (Custom)`, and is the Custom vendor's.

## Issues found

- Left out: FRCDesignLib's infill, walls and wall thickness, which set only its weight. A printed spacer weighs what a
  solid one does.
- Its Custom Spacer Stack isn't made.

None of the geometry has run in Onshape.
