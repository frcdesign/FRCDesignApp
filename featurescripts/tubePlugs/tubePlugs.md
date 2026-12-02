# Tube Plugs

## Summary

FRCDesign's library tube plugs, generated for FRCDesignApp: `libraryTubePlug`, built in one Part Studio whose
configuration sets every parameter. It offers WCP's, REV's, The Thrifty Bot's, Swyft's, SDS's and Last Anvil's plugs
for the end of box tube. Files: `tubePlugs.fs` (the feature), `tubePlugTables.ts` (the catalog: the enums and data in
`tubePlugTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `tubePlugs.gen.json`).

Unreleased. It's a part set (`[parts.tubePlugs]`, see docs/featurescripts/parts.md), its Part Studio, Tube Plug, built
from its definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryTubePlug` | Tube plug | A tube plug from FRCDesign's library, flush with the tube's end at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this tube plug in these dimensions, change the dimensions. (error) | The vendor makes no plug for this tube | Dimensions | none |
| Selected vendor does not make this tube plug for this wall, change the wall. (error) | The vendor makes no plug for this tube's wall | Wall | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Tube Plug | `Tube Plug (<dimensions>, <wall>)`: `Tube Plug (2 x 1 in, 1/16 in Wall)`, `Tube Plug (1 x 1 in, MAXTube Classic)` |
| Sleeved | `Tube Plug with Sleeve (2 x 1 in, VersaTube 0.08 in)` |
| Swyft's lightened | `Lightened Tube Plug (2 x 1 in, 0.035 in Wall)` |

Every plug is 6061 aluminum. REV's weigh what REV publishes (`publishedMass`): their material is `Aluminum - 6061` at
the density that gives that weight, since the block leaves out their pockets. No other vendor publishes a weight, so
the rest take `ALUMINUM`'s density. A sleeved plug is `Aluminum - 6061 and PLA`, at the density of a 1/8 in wall plug
in a PLA sleeve (`plugMaterial`).

REV's, The Thrifty Bot's and Swyft's are black anodized (sRGB 55, 55, 55); WCP's, SDS's and Last Anvil's are clear
aluminum (230, 230, 230). Each has its vendor's short name as its Vendor, and its part number where the vendor has one.

## How it works

The configuration asks Vendor, Dimensions and Wall, each laid out by `LookupTable` (see docs/featurescripts/fs-cli.md's
"Configured Part Studios"): an input offers only what's made with the choices before it, and shows only where that's
more than one. SDS makes plugs for 1/16 in wall only, so its Wall never shows. The dialog is a flat list of the same
enums, with no conditions.

No vendor's plug has a cap: each is a block 0.75 in long, flush with the tube's end, tapped #10-32. Holes go down its end
face, and across it 0.5 in into the tube, through the tube's walls at 0.5 in apart. Each is modeled from what its
vendor publishes (`PLUGS`), not from its model:

| Vendor | Source | Section | End face holes |
| --- | --- | --- | --- |
| WCP | Its tube plug docs | Not published: the tube's inside less 0.005 in | 5 on 1 x 1 and 1.5 x 1.5 and 2 x 2, 7 on 2 x 1 |
| REV | Each part's drawing | As drawn | 1 on 1 x 1, 3 on 2 x 1 |
| The Thrifty Bot | TTB-0259-61's drawing | As drawn, for 1/8 in wall | 3 tapped and 2 clearance on 1 x 1, 3 on 2 x 1, 9 on 2 x 2 |
| Swyft | Its store page and photos | Not published: the tube's inside less 0.015 in | 5 on 1 x 1, 3 on 2 x 1 |
| SDS | Its store page and Chief Delphi | Not published: the tube's inside less 0.015 in | 1 on 1 x 1, 3 on 2 x 1, its side holes along the 1 in direction only |
| Last Anvil | Each part's drawing | As drawn | 5 on 1 x 1, 3 on 2 x 1 |

The Thrifty Bot and Swyft machine their plugs for 1/8 in wall and offer printed sleeves for thinner ones. A sleeved plug
is one block filling the thinner tube's inside, less the same clearance. Classic MAXTube's walls are 0.04 in, but for the
normal 2 x 1's broad sides, which are 1/8 in (`inside`).

`libraryTubePlug`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Extrudes its section down from the origin, its corners rounded 0.06 in (`skRoundedRectangle`).
3. Cuts its holes through the block (`cutHoles`): one sketch of every hole for each way they're drilled (down the end,
   across along X, across along Y), each extruded, then one subtraction. It finds each hole's faces among the
   cylinders the group made, by axis and diameter, since holes cross. It marks them as the std Hole feature would:
   tapped #10-32 through, with a cosmetic thread, or a #10 clearance hole.
4. Adds a mate connector at the origin pointing up out of the tube (`mateConnector`), and one on its bottom pointing down
   (`bottomMateConnector`). Then it deletes the sketches and sets the part's properties.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- Pockets aren't modeled: REV's end face pockets, WCP's 2 x 2 pockets, Last Anvil's 2 x 1 recess, and Swyft's lightened
  plugs are solid blocks here.
- REV's Classic MAXTube plugs' notched corners are rounded corners here.
- Swyft's page lists one SKU, SR-ENDCAP-01, not the SR-TUBEBLOCK part numbers here, and its printed adapters are
  for teams to print, not sold with the plug.
- `skRoundedRectangle` draws what the elevator blocks' `roundedRect` does; a shared builder should replace both.
- Hole depths aren't published by WCP, The Thrifty Bot or Swyft, so every hole goes through.
- REV lists REV-21-2711 as the 2 x 1 Light and REV-21-2710 as the normal, the reverse of FRCDesignLib's records; this
  follows REV.
- WCP's 2 x 1 corner holes' ±0.25 in spacing is scaled from its diagram, and Swyft's holes are read from photos.
