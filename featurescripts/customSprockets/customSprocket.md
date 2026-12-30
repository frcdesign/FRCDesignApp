# Custom sprocket

## Summary

#25 and #35 sprockets with any number of teeth, generated for FRCDesignApp: `customSprocket`, with a round, hex or spline
bore, a hub and a circle of holes, in one Part Studio whose configuration sets every parameter. Files: `customSprocket.fs`
(the feature) and `customSprocketTables.ts` (the configuration, the enums in `customSprocketTables.gen.fs`, and the manifest
`customSprockets.gen.json`).

Unreleased. It's a part set (`[parts.customSprockets]`, see docs/featurescripts/parts.md), for FRCDesignLib's Sprockets &
Chain Accessories, in place of its custom sprocket.

## Strings

Its labels and descriptions are in [customSprocket.strings.txt](customSprocket.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Hub reaches the teeth, shrink it or add teeth. | The hub is as wide as the bottoms of the teeth's gaps | Hub diameter and Teeth; the hub | none |
| Bore reaches the teeth, shrink it or add teeth. | The bore's corners reach the bottoms of the gaps | The bore's size, or its type where that sets it (and Clearance, with a Custom fit over 0), and Teeth; the bore | none |
| Bore is bigger than the hub, shrink it or widen the hub. | The bore's corners reach the hub's outside | As above, with Hub diameter in place of Teeth; the bore | none |
| Clearance is too large for this spline. | The spline's smallest arcs offset away | Clearance; the bore without it | Selected offset is too large, decrease the value. |
| Holes reach the teeth, shrink their circle or add teeth. | A hole reaches the bottoms of the gaps | Hole circle, Hole diameter and Teeth; the holes | none |
| Holes reach the bore, widen their circle. | A hole reaches the circle around the bore's corners | Hole circle and Hole diameter; the holes | none |
| Holes overlap, use fewer or widen their circle. | Two holes touch | Hole count, Hole circle and Hole diameter; the holes | none |
| Unknown color, enter a hex code like 4DD188. | Color isn't a hex code or R, G, B (`parseColor`) | Color; the sprocket, in blue | none |

## How it works

The teeth are the vendors' sprockets' (`skAnsiSprocketProfile` in `sprockets/sprockets.fs`), a gap on X, extruded evenly
about the origin along Z: 0.11 in thick for #25 and 0.169 in for #35, as FRCDesignLib's are.

The hub is centered on the teeth, so it stands out of both faces, and one no longer than the teeth are thick adds nothing.
FRCDesignLib's stands out of one. The first hole is on Y, and holes go through a hub they meet.

Fit shows for the bores which are a shaft's size (the standard hexes and splines). A bore whose size is typed in is cut at
that size.

A `mateConnector` is at the origin, and a `topMateConnector` and `bottomMateConnector` at its ends, pointing out of it.

A sprocket is named for its teeth, chain, material and bore, `24T #25 PLA Sprocket, 1/2 in. hex bore (Custom)`, and is the
Custom vendor's.

## Issues found

- The teeth have no chamfer, where FRCDesignLib's has a checkbox for one: the offline kernel leaves stray edges from cutting
  it, and fails on 120 teeth.

None of the geometry has run in Onshape.
