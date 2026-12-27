# Shaft hardware

## Summary

The hubs, shaft collars, spacers and blocks that go on or in a shaft, generated for FRCDesignApp, each one part built
from its vendor's drawing. So far it's what WCP sells for HXL, its 1-1/8 in hex tube; another vendor's join its tables.
Files: `shaftHardware.fs` (the features), `shaftHardwareTables.ts` (the catalog and its dimensions: the enums and data in
`shaftHardwareTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `shaftHardware.gen.json`).

Unreleased. It's a part set (`[parts.shaftHardware]`, see docs/featurescripts/parts.md), with no frontend document yet.

| Studio | Feature | Inputs after Vendor |
| --- | --- | --- |
| `hub` | `libraryShaftHub` | Type, Bore, Outside, Holes |
| `collar` | `libraryShaftCollar` | Bore, Outside |
| `spacer` | `libraryShaftSpacer` | Bore, Outside, Width |
| `block` | `libraryShaftBlock` | Type, Bore |

An input with one option is hidden, as in every part set: Vendor, until another vendor joins.

HXL tube itself is in Robot shaft. HXL gears, sprockets, pulleys and plastic sleeves are in their own sets.

## Strings

Its labels, descriptions and messages are in [shaftHardware.strings.txt](shaftHardware.strings.txt), which `fs gen`
writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configurations only offer what's sold, so this shows only in the features' own dialogs.

## Parts

Every part is WCP's, its Description `https://wcproducts.com/products/<part number>`. Sizes are in inches.

| Part number | Part | Bore | Outside | Length | Holes |
| --- | --- | --- | --- | --- | --- |
| WCP-2011 | MotionX hub | 0.159 round | HXL | 0.625 | 8 clearance |
| WCP-2012 | MotionX hub | 1/2 hex | HXL | 0.625 | 8 clearance |
| WCP-2013 | MotionX hub | 1/2 hex | HXL | 0.750 | 8 tapped |
| WCP-2014 | MotionX hub | 1/2 hex | 1 hex | 0.750 | 8 tapped |
| WCP-2015 | MotionX hub | HXL | 1.5 round | 0.750 | 8 tapped |
| WCP-2095 | Roller hub | 1/2 hex | HXL | 0.563 | 2 tapped, 4 counterbored |
| WCP-2097 | Roller hub | 1/2 hex | 1 hex | 0.563 | none |
| WCP-2099 | Roller sleeve | 0.875 bearing | 1 hex | 0.688 | 2 tapped, in its sides |
| WCP-2100 | Roller sleeve | 1.125 bearing | 1 hex | 0.813 | 2 tapped, in its sides |
| WCP-2207 | Shaft collar | HXL | 2 round | 0.5 | 2 tapped |
| WCP-2208 | Shaft collar | HXL | 2.5 round | 0.5 | 6 tapped |
| WCP-2186 to WCP-2190 | Spacer | HXL | 35 mm round | 1/32, 1/16, 1/8, 1/4, 1/2 | none |
| WCP-2191 to WCP-2195 | MotionX spacer | HXL | 2.5 round | 1/32, 1/16, 1/8, 1/4, 1/2 | 6 clearance |
| WCP-2023 | Motion block | HXL | 2 by 2.75 | 0.375 | 6 tapped, 4 clearance |
| WCP-2392 | Box tube mount | HXL | 2 by 1 by 3.25 | 1 | 22 tapped openings |

Tapped holes are #10-32 and clearance holes 0.196 in, for #10. Each is marked with its size (`markHolesAt`).

No part has a mass override: WCP's weights are on its product pages, which refused to load when this was written. A
part's mass is its volume at its material's density.

## How it works

A shaft runs along Z through the origin, an HXL's corner on X. Each part has a `mateConnector` at the origin along Z, and
a `topMateConnector` and `bottomMateConnector` at its ends, pointing out of it.

- A hub (`buildHub`) has its flange above the origin, and its boss below, in its tube. A roller hub also has a raised ring
  for a bearing's inner race; a roller sleeve has a bearing's seat, and a recess for its flange.
- A collar (`buildCollar`) and a spacer are centered on the origin. A collar is two halves, joined across their gap by the
  shanks of its two clamping screws, so it's one part. Its side is open to each screw's head on one half, and to its
  tapped hole on the other (`clampingScrewTools`).
- The motion block (`buildMotionBlock`) has its tube's face at the origin, and a pad at each corner below, past the tube's
  edges: a 2 in tube along X, or a 1 in one along Y. Its bearing's recess is in that face.
- The box tube mount (`buildTubeMount`) has its tube's end at the origin, its plug below, and its shaft along Y above. Its
  top and bottom mate connectors are on its bore.

## Sources

WCP's drawings, at `https://wcproducts.info/files/frc/drawings/`: `Web-HexTube MotionX Hubs.pdf`, and
`Web-WCP-<number>.pdf` for 2023, 2095, 2097, 2099, 2100, 2207, 2208 and 2392. The spacers have none: their bore, outside
and width are their titles'. The motion block's recess's depth is from WCP's docs (HXL Bore Bearing Blocks).

The drawings are to scale, and what they show but don't dimension was measured off their outlines:

- The MotionX hubs' hole positions and slots, and WCP-2095's hole circle and counterbores.
- The roller hubs' rings' outsides, and the roller sleeves' through bores.
- The collars' gap, and where their screws are.
- The motion block's outline, notches and corner holes.

## Issues found

Assumed (`TODO: assumed` in the source):

- The spacers' material, Plastic - SLS: WCP lists them with its black plastic washers and doesn't say which plastic. Its
  printed bushings and HXL pulleys are SLS.
- The MotionX spacers' holes: WCP says only that they have the MotionX pattern. They're put where its 2-1/2 in HXL collar
  has them.
- Where the collars' clamping screws' heads and ends are, and how wide their pockets are: WCP's drawings leave them out,
  though its pictures show them.
- The collars' and blocks' material, and the roller hubs' and sleeves' alloy (WCP says aluminum): Aluminum - 6061.
- How deep the box tube mount's holes in its narrow faces go. They stop short of the ones across it.

Left out:

- The MotionX spacers' nut pockets, whose size isn't published.
- The pockets in the motion block's back and the box tube mount's head, whose depths the drawings don't give, so both
  weigh more here than they should.
- The roller sleeves' shallow relief behind the bearing, small edge chamfers, and engraving.
- WCP-2030, WCP-2031, WCP-2033 and WCP-2034 (stub roller hubs), and WCP-2599 and WCP-2773 (SLS roller sleeves): no
  drawing of them was found.
- WCP-2024, WCP-2025 and WCP-2026 (more motion blocks): in WCP's docs, but not in its store.

None of the geometry has run in Onshape.
