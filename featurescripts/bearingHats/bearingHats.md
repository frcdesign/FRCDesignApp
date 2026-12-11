# Bearing hats

## Summary

FRCDesign's library bearing hats, generated for FRCDesignApp: `libraryBearingHat`, every bearing retention and mount
plate WCP, The Thrifty Bot, AndyMark and REV sell, built in one Part Studio whose configuration sets every parameter.
Files: `bearingHats.fs` (the feature), `hatTables.ts` (the catalog: the enums and data in `hatTables.gen.fs`, the Part
Studio's configuration, and FRCDesign's manifest `bearingHats.gen.json`).

Sources, in `vendor/`:

- `store-hats.json`: each vendor's store, listing every plate sold, with its STEP file's and drawing's links.
- Each plate's STEP file, named by its part number (`WCP-0328.step`, `am-5273a.step`, `TTB-0059.stp`,
  `REV-21-2286.step`). Every dimension in `hatTables.ts` is measured from these.

It's a part set (`[parts.bearingHats]`, see docs/featurescripts/parts.md), released into FRCDesignLib's shafts
document. Its Part Studio, Bearing Hat, is built from its definition's `STUDIOS`, never by hand. Robot bearing
retention's COTS hats choose from its retention plates and declare them for Auto Assembly, with their screws seated on
them (`featurescripts/released/bearing/`).

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryBearingHat` | Bearing hat | A bearing hat from FRCDesign's library, seated at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of plate, change the type. (error) | The vendor makes none of this type | Type | none |
| Selected vendor does not make this style of hat, change the style. (error) | The vendor makes none of this type in this style | Style | none |
| Selected vendor does not make this hat in this size, change the size. (error) | The vendor makes none of this style for this bearing | Bearing size | none |
| Selected vendor does not make this hat with these centers, change the centers. (error) | The vendor makes none of this size at these centers | Center to center | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Vendor | Names |
| --- | --- |
| WCP | `1.125" OD Bearing Retention Plate (2" C-C)`, `1.125" OD Bearing Roller Center Plate`, `0.875" OD Bearing Roller End Plate` |
| TTB | `1.125" OD Bearing Retention Hat (2" C-C)`, `1.125" OD Inline Bearing Hat` |
| AndyMark | `1.125" OD Bearing Symmetric Retention Plate`, `0.875" OD Bearing Inline Retention Plate`, `1.125" OD Bearing Symmetric Mount Plate` |
| REV | `Bearing Retaining Plate` |

Each has its vendor's name as its Vendor and its part number. Each is Aluminum - 6061 (`ALUMINUM`), but REV's, which is
glass-filled nylon (`NYLON`). TTB's and REV's are black; the rest are light grey, as uncoated aluminum is.

## How it works

The configuration asks, in order, each shown by `LookupTable` only where more than one of its options is made with the
choices before it:

1. Vendor: WCP, ThriftyBot, AndyMark or REV.
2. Type (`plateType`): Retention (it holds a bearing's flange against what the bearing presses into) or Mount (the
   bearing presses into it).
3. Style: Center (the bearing between its mounting holes) or End (both holes to one side of it).
4. Bearing size: the bearing's outer diameter, 1.125 in or 0.875 in.
5. Center to center: the mounting holes' spacing (2, 1.5, 1.25, 1 or 0.5 in).

Each plate lies on the XY plane, above it:

1. Its outline is drawn in one sketch whose region is extruded by its thickness. It's a circle about the bore, a rim
   past the bearing, and a lobe round each lobed hole, joined by tangents (`core/boundary.fs`). An end plate lobes only
   its far hole, so it tapers to it. REV's is its rounded corners, joined the same way.
2. Its bore, the bearing's outer diameter, and its mounting holes are cut through. REV's holes are slots, running
   outward. WCP's roller plates' holes are tapped #10-32 (`core/tappedHole.fs`), at the tap drill's 0.159 in.
3. A plate with a counterbore has it cut up from the face it sits on, for the bearing's flange.
4. A `mateConnector` at the origin points up, out of the face it sits on, with X toward a mounting hole; a
   `topMateConnector` is on its top.

| Plates | Thickness | Counterbore | Holes from the bore | Hole |
| --- | --- | --- | --- | --- |
| WCP's retention | 0.118 in | the flange's, 0.0625 in | ± half the centers | 0.196 in |
| WCP's roller (mount) | 0.236 in (0.875 in), 0.25 in (1.125 in) | none | ±1 in; end: 1 and 1.5 in (0.875 in), 1 and 2 in (1.125 in) | #10-32 tapped |
| TTB's | 0.125 in | 1.235 × 0.065 in | ±1 in; end: 1 and 1.5 in | 0.191 in, 0.1969 in |
| AndyMark's retention | 0.125 in | the flange's, 0.0625 in | ±1 and ±0.707 in; inline: 1 and 1.5 in | 0.196 in |
| AndyMark's mount | 0.25 in | the flange's, 0.0625 in | ±1 and ±0.707 in | 0.196 in |
| REV's | 0.125 in | 1.25 × 0.0625 in | ±1 in, slotted 0.118 in outward | 0.1969 in |

The flange is 1.25 in for a 1.125 in bearing, 1 in for a 0.875 in one. AndyMark's symmetric plates' holes at ±0.707 in
are spares: each hole says whether it's a `screw` hole.

Robot bearing retention's COTS hats are the retention plates. They choose by vendor, then bore, style and centers,
each level left out where it has one option. Each gives its two screw holes' places along X (`holeNear`, `holeFar`),
so an end plate's screws go to one side.

## Issues found

- The parts match their STEP files: `npm run fs -- render bearingHats --all` builds every configuration offline
  (docs/featurescripts/rendering.md), each within 0.3% of its STEP file's volume, with the same bounding box. WCP's
  roller plates' STEP files draw their tapped holes 0.165 in or 0.159 in; all are cut at #10-32's tap drill.
- None has run in Onshape.
