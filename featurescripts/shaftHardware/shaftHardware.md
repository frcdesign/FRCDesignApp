# Shaft hardware

## Summary

The hubs, stub shafts, shaft adapters, 3D-print inserts, shaft collars, spacers and blocks that go on or in a shaft, generated for FRCDesignApp, each one
part built from its vendor's drawing, CAD or product page. The spacers are WCP's, AndyMark's, REV's and The Thrifty
Bot's, for hex, spline, 8 mm and HXL shafts, and so are the adapters, shaft collars and hubs. The rest is so far what WCP sells for HXL, its 1-1/8 in hex tube; another
vendor's join its tables. Spacers and standoffs for screws are the `spacers` set's (`featurescripts/spacers/`).
Files: `shaftHardware.fs` (the features), `shaftHardwareTables.ts` (the catalog and its dimensions: the enums and data in
`shaftHardwareTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `shaftHardware.gen.json`), and
`rollerHardwareTables.ts` and `shaftSpacerTables.ts` (the other two sets' studios and manifests).

Unreleased. It's three part sets (see docs/featurescripts/parts.md), one for each FRCDesignLib document its parts belong
in:

| Set | FRCDesignLib's | Studio | Feature | Inputs after Vendor |
| --- | --- | --- | --- | --- |
| `shaftHardware` | Shaft & Bearing Accessories | `hub` | `libraryShaftHub` | Type, Material, Bore, Outside, Holes |
| | | `adapter` | `libraryShaftAdapter` | Bore, Length |
| | | `printInsert` | `libraryPrintInsert` | Bore |
| | | `collar` | `libraryShaftCollar` | Bore, Outside, Type |
| | | `block` | `libraryShaftBlock` | Type, Bore |
| | | `coupler` | `libraryShaftCoupler` | Bore |
| `rollerHardware` | Wheels | `rollerHub` | `libraryRollerHub` | Type, Material, Bore, Outside, Other end, Holes |
| | | `stubShaft` | `libraryStubShaft` | Diameter, Length |
| `shaftSpacers` | Spacers & Standoffs | `spacer` | `libraryShaftSpacer` | Bore, Outside, Width |

An input with one option is hidden, as in every part set. Material shows only for a MAXHub or a roller sleeve, and Other end only for a stub roller hub with a 1 in hex.

HXL tube itself is in Robot shaft. HXL gears, sprockets, pulleys and plastic sleeves are in their own sets.

## Strings

Its labels, descriptions and messages are in [shaftHardware.strings.txt](shaftHardware.strings.txt), which `fs gen`
writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configurations only offer what's sold, so this shows only in the features' own dialogs.

## Parts

The parts in this table are WCP's, each one's Description `https://wcproducts.com/products/<part number>`. Sizes are in inches.

| Part number | Part | Bore | Outside | Length | Holes |
| --- | --- | --- | --- | --- | --- |
| WCP-2011 | MotionX hub | 0.159 round | HXL | 0.625 | 8 clearance |
| WCP-2012 | MotionX hub | 1/2 hex | HXL | 0.625 | 8 clearance |
| WCP-2013 | MotionX hub | 1/2 hex | HXL | 0.750 | 8 tapped |
| WCP-2014 | MotionX hub | 1/2 hex | 1 hex | 0.750 | 8 tapped |
| WCP-2015 | MotionX hub | HXL | 1.5 round | 0.750 | 8 tapped |
| WCP-1122 | MotionX hub | 0.159 round | SplineXL | 0.500 | 8 clearance |
| WCP-1124 | MotionX hub | 1/2 hex | SplineXL | 0.625 | 8 tapped |
| WCP-1388 | MotionX hub | 1/2 hex | 1.125 round | 0.500 | 8 clearance |
| WCP-2095 | Roller hub | 1/2 hex | HXL | 0.563 | 2 tapped, 4 counterbored |
| WCP-2097 | Roller hub | 1/2 hex | 1 hex | 0.563 | none |
| WCP-2030 | Stub roller hub | 0.5 round | 1 hex | 1.375 | 2 tapped, in its sides |
| WCP-2031 | Stub roller hub, 20t HTD 5mm pulley | 0.5 round | 1 hex | 1.875 | 2 tapped, in its sides |
| WCP-2033 | Stub roller hub, HXL | 0.5 round | 1 hex | 2.375 | 2 tapped, in its sides |
| WCP-2034 | Stub roller hub, HXL | 0.5 round | 1.124 round | 2.375 | 4 tapped, in its sides |
| WCP-2099 | Roller sleeve | 0.875 bearing | 1 hex | 0.688 | 2 tapped, in its sides |
| WCP-2100 | Roller sleeve | 1.125 bearing | 1 hex | 0.813 | 2 tapped, in its sides |
| WCP-2773 | SLS roller sleeve | 0.875 bearing | 1 hex | 0.375 | none |
| WCP-2599 | SLS roller sleeve | 1 bearing | 1-1/16 hex | 0.375 | none |
| WCP-1741 to WCP-1743 | Stub shaft | 0.196 round | 0.499 round | 1.75, 2.25, 2.75 | 1 clearance |
| WCP-2502 to WCP-2504 | Stub shaft | 0.196 round | 0.374 round | 1.75, 2.25, 2.75 | 1 clearance |
| WCP-2207 | Shaft collar | HXL | 2 round | 0.5 | 2 tapped |
| WCP-2208 | Shaft collar | HXL | 2.5 round | 0.5 | 6 tapped |
| WCP-2186 to WCP-2190 | Spacer | HXL | 35 mm round | 1/32, 1/16, 1/8, 1/4, 1/2 | none |
| WCP-2191 to WCP-2195 | MotionX spacer | HXL | 2.5 round | 1/32, 1/16, 1/8, 1/4, 1/2 | 8 clearance |
| WCP-2023 | Motion block | HXL | 2 by 2.75 | 0.375 | 6 tapped, 4 clearance |
| WCP-2392 | Box tube mount | HXL | 2 by 1 by 3.25 | 1 | 22 tapped openings |

Hubs that bolt on by a flange, beside WCP's MotionX ones:

| Part number | Part | Bore | Outside | Length | Holes |
| --- | --- | --- | --- | --- | --- |
| am-4124, am-4123, am-4119 | Bolt circle hub | 1/2 hex, 3/8 hex, 8 mm keyed | 0.875 round | 1 | 6 clearance on 1.875 |
| am-4118 | Bolt circle hub, blank | none | 0.875 round | 1 | 6 clearance on 1.875 |
| am-4117 | Bolt circle hub | two 1.125 bearings | 1.375 round | 1 | 6 clearance on 1.875 |
| TTB-0273 | Bolt circle hub | 1/2 hex | 1.124 round | 0.75 | 6 clearance on 1.875, 6 on 2 |
| TTB-0005 | Bolt circle hub | 1/2 hex | 1.124 round | 0.75 | 6 clearance for #8 on 1.875 |
| TTB-0272, TTB-0271 | Thin bolt circle hub | 1/2 hex, 3/8 hex | 1.124 round | 0.375 | 6 clearance on 1.875, 6 on 2 |
| REV-21-2037, REV-21-2036 | MAXHub, aluminum and plastic | 1/2 hex | MAXSpline | 0.344 | 1 tapped, 5 counterbored |
| REV-21-2376 | Structural MAXHub | none | MAXSpline | 0.188 | 1 tapped, 6 clearance |
| REV-21-2384 | Double-sided MAXHub | 1 round | MAXSpline | 0.563 | none |
| REV-21-2589, REV-21-2393 | Endcap, aluminum and plastic | 1/2 hex | inside a MAXSpline | 0.594 | none |
| TTB-0097 | Roller hub | 1/2 hex | 1.123 round | 0.739 | 2 tapped, in its sides |
| TTB-0098 | Roller hub, 24t HTD 5mm pulley | 1.126, 1.01 and 0.876 bearings | 1.1225 round | 1.768 | 2 tapped, in its sides |
| WCP-0585 | Ratchet plate | 1/2 hex | none | 0.394 | 4 clearance, 1.5 and 2 apart |

Clamping shaft collars, by outside. HXL's are above, with their holes:

| Bore | WCP | AndyMark, 1/2 in wide | AndyMark, 1/4 in wide | REV | The Thrifty Bot | SWYFT |
| --- | --- | --- | --- | --- | --- | --- |
| 1/2 in hex | WCP-0799, 1; WCP-0071, 1, split; WCP-0800, 1-1/8, split; WCP-0324, 1-1/8, balanced | am-1526, am-1634 split, 1-1/4 | am-1635, am-1636 split, 1 | REV-21-1911, REV-21-1912 split, 1-3/8, nylon; REV-21-2900, 1.1 | TTB-0002 split, TTB-0013 balanced, 1-1/8 | SR-HUB-01, 1-3/8, balanced; SR-HUB-03, 0.84 |
| 3/8 in hex | WCP-0797, 7/8 | am-1637, am-1638 split, 1 | am-1639, am-1640 split, 22 mm | | | SHC-0005, 0.87 |
| 1/2 in round | WCP-0798, 1 | am-1641, am-1642 split, 1-1/4 | am-1643, am-1644 split, 1 | | | SHC-0003, 1-1/8 |
| 3/8 in round | WCP-0796, 7/8 | | | | | SHC-0004, 0.87 |
| 8 mm round | WCP-0795, 0.709 | | | | | SR-COLLAR-8mm-SETSCREW, 0.55 |
| SplineXS | WCP-1125, 0.709, split | | | | | SR-COLLAR-HEXSPLINE-CLAMP-01, 0.52 |
| MAXSpline | | | | REV-21-2581, 2-5/8, split; REV-21-3476, 1-7/8, split | | |

Couplers, which clamp the ends of two shafts:

| Part number | Bore | Outside | Length | Screws |
| --- | --- | --- | --- | --- |
| WCP-0801 | 1/2 hex | 1 round, 0.879 across its flats | 1.5 | 8 #4-40 |
| WCP-0043 | 1/4 round | 1 round | 1 | 2 #4-40 |
| am-1560 | 1/2 hex, with a 1/8 keyway | 1.25 round | 1.5 | 4 #10-32 |
| am-1716 | 3/8 hex | 1 round | 1 | 4 #10-32 |

REV's MAXSpline bearing blocks, REV-21-2551 for a 1x1 tube and REV-21-2550 for a 2x1, are two plates and the #10-32 screws
that clamp them on the tube: two screws on the 1x1, four on the 2x1.

Adapters to a 1/2 in hex, its corners rounded to 13.75 mm, but for WCP-0794 and WCP-0063, filleted to 0.02 in:

| Bore | WCP | AndyMark | REV | The Thrifty Bot |
| --- | --- | --- | --- | --- |
| SplineXS | WCP-1118, 1 | am-5687_short, 1/2; am-5687_long, 1 | REV-21-4484, 20 mm | TTB-0130, 1 |
| 8 mm keyed | WCP-0794, 1 | am-0588_short, 1/2; am-0588_long, 1 | REV-21-1879, 20 mm | TTB-0044, 1 |
| Falcon spline | | am-4187_short, 1/2; am-4187, 1 | | TTB-0043, 1 |
| 3/8 in hex | WCP-0063, 1/2 | am-3832_short, 1/2; am-3832_long, 1 | | |
| 7 mm hex | | | | TTB-0439, 1 |

SWYFT's SR-AXLE-HEXtoSPLINE-0.5in-1in-AL6061 is a SplineXS one too, 1 in long.

3D-print inserts, 1/4 in thick, their outlines Robot print adapter's (`released/printAdapter/printAdapterProfiles.ts`):

| Bore | WCP | AndyMark | The Thrifty Bot | SWYFT | Last Anvil |
| --- | --- | --- | --- | --- | --- |
| 1/2 in hex | WCP-1121 | am-5654 | TTB-0034 | SR-HEXto3DPRINT-01 | 260161 |
| 3/8 in hex | | am-5655 | TTB-0438 | | 260160 |
| 7 mm hex | | | TTB-0437 | | |
| SplineXS | WCP-1021 | am-5657 | TTB-0356 | | |
| 8 mm keyed | | am-5656 | | | |

Plain spacers, each a round one with a bore, linked to its store's page:

| Part numbers | Bore | Outside | Widths | Material |
| --- | --- | --- | --- | --- |
| WCP-0786 to WCP-0792 | 1/2 hex | 3/4 | 1/32, 1/16, 1/8, 1/4, 1/2, 1, 2 | Acetal |
| WCP-0955 to WCP-0961 | 3/8 hex | 5/8 | 1/32, 1/16, 1/8, 1/4, 1/2, 1, 2 | Acetal |
| WCP-1403 to WCP-1405 | SplineXS | 5/8 | 1/16, 1/8, 1/4 | Acetal |
| am-3948-xxx | 1/2 hex | 0.787 | 1/16, 0.1, 1/8, 3/16, 1/4, 3/8, 1/2, 1 | Polycarbonate |
| am-3947a-xxx | 3/8 hex | 5/8 | 1/16, 0.1, 1/8, 3/16, 1/4, 3/8, 1/2, 1 | Polycarbonate |
| am-3947-xxx | 3/8 hex | 0.787 | 1/16, 0.1, 1/8, 3/16, 1/4, 3/8, 1/2, 1 | Polycarbonate |
| REV-21-2003 to REV-21-2006 | 1/2 hex | 0.72 | 1/16, 1/8, 1/4, 1/2 | Acetal |
| REV-21-2540 to REV-21-2543 | MAXSpline | 1-1/2 | 1/16, 1/8, 1/4, 1/2 | Acetal |
| REV-21-4483 | 8.4 mm round | 15 mm | 1.5 mm | Stainless Steel |
| REV-21-2078 | 8.4 mm round | 0.56 | 1/8 | Acetal |
| TTB-0017-xxx | 1/2 hex | 0.76 | 1/16, 1/8, 1/4, 1/2 | Acetal |

Tapped holes are #10-32 and clearance holes 0.196 in, for #10. Each is marked with its size (`markHolesAt`).

A part's mass is its volume at its material's density, but for:

- The collars, but HXL's: their STEP files' volume, with their screws' in steel. REV's nylon ones weigh what its store says.
- The stub roller hubs, whose bearings are steel: what WCP's store lists.
- The 1/8 in and thicker MotionX spacers and the motion block, which are lightened by pockets left out here: their STEP
  files' volumes.

A stub roller hub takes the 1/2 in stub shaft that holds both its bearings between its shoulder and its snap ring:

| Hub | Stub shaft |
| --- | --- |
| WCP-2030 | WCP-1741, 1-3/4 in |
| WCP-2031 | WCP-1742, 2-1/4 in |
| WCP-2033, WCP-2034 | WCP-1743, 2-3/4 in |

WCP's hubs come with bearings for 1/2 in stub shafts only.

## How it works

A shaft runs along Z through the origin, an HXL's corner on X. Each part has a `mateConnector` at the origin along Z, and
a `topMateConnector` and `bottomMateConnector` at its ends, pointing out of it.

- A hub (`buildHub`) has its flange above the origin, and its boss below, in its tube. A roller hub also has a raised ring
  for a bearing's inner race; a roller sleeve has a bearing's seat, and a recess for its flange.
- A bolt circle hub or MAXHub (`buildSteppedHub`) has its flange above the origin too, and is joined from that and the
  cylinders or spline along its axis. A MAXHub has a tooth on X. An endcap's spline is the inside of a MAXSpline shaft's profile, as it goes in its
  end, and a ratchet plate is only a flange, drawn out to a round end each way along X.
- A stub roller hub (`buildStubHub`) has its boss below the origin too, and above its flange an HXL with a snap ring past
  it, or a 20t pulley. Its two WCP-0777 bearings are part of it, plain rings, so it's one part whose bore takes a shaft.
- A stub shaft (`buildStubShaft`) has the face its hub's lower bearing sits on at the origin, 0.099 in up from the hub's
  bottom. Its snap ring is part of it. The #10 screw and nut it's sold with aren't, as the screw's length depends on
  the plate.
- A collar (`buildCollar`) and a spacer are centered on the origin. A collar's gap runs along X and its clamping screws along
  Y. The screws are part of it, so a split one is one part, its halves joined across the gap by their shanks. Its side is
  open to each screw's head on one half, and to its tapped hole on the other (`clampingScrewTools`); a balanced one's screws
  face opposite ways. A one-piece one's gap ends past its shaft. REV's nylon ones are a thin web around a hub, with a boss
  around each screw (`moldedCollar`). SWYFT's two light ones are wider around their screw (`widenCollar`), and its set screw
  one's two screws are shown against an 8 mm shaft.
- A coupler (`buildCoupler`) is centered on the origin, its gap along X and its screws along Y, and they're part of it, as a
  collar's are.
- A bearing block (`buildBearingBlock`) has its shaft at the origin and its tube along X, centered on both. A 2x1's shaft
  is 1/16 in off the tube's middle. Its screws are part of it, so it's one part.
- The motion block (`buildMotionBlock`) has its tube's face at the origin, and a pad at each corner below, past the tube's
  edges: a 2 in tube along X, or a 1 in one along Y. Its bearing's recess is in that face.
- The box tube mount (`buildTubeMount`) has its tube's end at the origin, its hollow plug below, and its shaft along Y above. Its
  top and bottom mate connectors are on its bore.

## Sources

The bolt circle hubs and MAXHubs are from their vendors' STEP files and drawings, on their product pages, and are within
1.5% of their STEP files' volumes. Their 0.01 in chamfers are left out, and so are the plastic MAXHub's pockets and brass insert. The Thrifty
Bot's STEP files for TTB-0271 and TTB-0272 have each other's names: its store sells TTB-0271 as the 3/8 in hex one.

The collars but HXL's are from their vendors' STEP files, and AndyMark's and REV's drawings, on their product pages.

WCP's drawings, at `https://wcproducts.info/files/frc/drawings/`: `Web-HexTube MotionX Hubs.pdf`, and
`Web-WCP-<number>.pdf` for 2023, 2095, 2097, 2099, 2100, 2207, 2208 and 2392. The motion block's recess's depth is from
WCP's docs (HXL Bore Bearing Blocks).

WCP's STEP files, at `https://wcproducts.info/files/frc/cad/WCP-<number>.step` (or `.STEP`), are where the stub roller
hubs, stub shafts, SLS roller sleeves, MotionX spacers and the box tube mount's hollow are from. The ones used are in
`vendor/`, but for WCP-2193, 2194, 2195 and 2023, at 3 to 6 MB each. Every part but WCP-2187 and WCP-2189, which have none,
was compared with its STEP file: the rest were within 4% of its volume, but where pockets
are left out.

The SplineXL MotionX hubs, and WCP-1388, are from their STEP files too, which aren't in `vendor/`. Their 0.01 in chamfers and
engraving are left out.

The drawings are to scale, and what they show but don't dimension was measured off their outlines:

- The MotionX hubs' hole positions and slots, and WCP-2095's hole circle and counterbores.
- The roller hubs' rings' outsides, and the roller sleeves' through bores.
- The HXL collars' gap, and where their screws are.
- The motion block's outline, notches and corner holes.

## Issues found

Assumed (`TODO: assumed` in the source):

- The plastic MAXHubs' density, nylon's: they're glass-filled.
- The hex spacers' bores, 0.51 in and 0.385 in across flats: only The Thrifty Bot gives its own, 0.51 in. REV's 1/2 in
  wide spacers come out 11% (hex) and 12% (MAXSpline) heavier than its pages say, so theirs may be a little bigger.
- The MAXSpline spacers' clearance, 0.01 in, and REV-21-2078's bore, REV-21-4483's.
- WCP's hex and SplineXS spacers' material, acetal: its store says only plastic, but FRCDesignLib's own say acetal.
- AndyMark's, SWYFT's and The Thrifty Bot's adapters' outside, 0.499 in across flats with rounded corners, where only
  AndyMark gives the width and The Thrifty Bot the rounding (WCP's and REV's match their STEP files within 0.002 in); the
  adapters' bores, but for AndyMark's 3/8 in hex; and WCP-1118's and WCP-0794's material, steel.
  All six whose pages give a weight are within 15% of it.
- The inserts' hex bores, where only AndyMark's drawings give theirs, and WCP's, SWYFT's and Last Anvil's material,
  aluminum. TTB-0437 and TTB-0438 are within 15% of the weights their pages give.
- The HXL spacers' material, Plastic - SLS: WCP lists them with its black plastic washers and doesn't say which plastic. Its
  printed bushings and HXL pulleys are SLS.
- Where the HXL collars' clamping screws' heads and ends are, and how wide their pockets are: WCP's drawings leave them out,
  though its pictures show them.
- The ratchet plate's material. Its ratchet, a ring round the hex in a pocket, is solid with it here, so it's 4% over its STEP
  file's volume.
- The collars' and blocks' material, and the roller hubs' and sleeves' alloy (WCP says aluminum): Aluminum - 6061.

- The beam coupler's own beam, a helix here cut as four straight slots.

Left out:

- The bearing blocks' engraving, and the shallow recesses inside their plates.
- The metahub's bearings, spacers and bolts, which its kit has for three kinds of axle.

- AndyMark's 3/8 in round collars, am-1645 to am-1648, and its 8 mm one, am-1649, which it has discontinued.
- AndyMark's 5 mm, 5/16 in and 6 mm ones, its colored ones and The Thrifty Bot's 8 mm ones and nylon pack.
- The collars' bores' entrance chamfers, and the reliefs beside the gap in REV's MAXSpline ones. Each one's volume is within
  8% of its STEP file's.
- WCP-1123 and WCP-1815, the other SplineXL MotionX hubs, which WCP has discontinued.
- WCP-0282, the Falcon spline adapter, which WCP's store doesn't list, and am-5680, the plastic 3/8 in hex one.
- REV-21-2547, its MAXSpline spacer with the MAX pattern, and AndyMark's 5 mm hex spacers, whose outside its page doesn't give.
- The 1/8 in and thicker MotionX spacers' lightening pockets, and the motion block's. The nut pockets of the 1/4 in and
  1/2 in spacers are there.
- The four grooves down the box tube mount's hollow, for its cross holes' screws.
- The second motion block of the pair WCP sells, and its four screws.
- The stub roller hubs' bearings' shields, and the slope under WCP-2031's outer flange.
- The roller sleeves' shallow relief behind the bearing, small edge chamfers, and engraving.
- WCP-1744 and WCP-2505, the stub shafts' wrenches: they aren't on a robot.
- WCP-2024, WCP-2025 and WCP-2026 (more motion blocks): in WCP's docs, but not in its store.

None of the geometry has run in Onshape.
