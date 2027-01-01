# Tube Plugs

## Summary

FRCDesign's library tube plugs, generated for FRCDesignApp: `libraryTubePlug`, built in one Part Studio whose
configuration sets every parameter. It offers WCP's, REV's, The Thrifty Bot's, Swyft's, SDS's and Last Anvil's plugs
for the end of box tube. Files: `tubePlugs.fs` (the feature), `tubePlugTables.ts` (the catalog: the enums and data in
`tubePlugTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `tubePlugs.gen.json`).

Unreleased. It's a part set (`[parts.tubePlugs]`, see docs/featurescripts/parts.md), for FRCDesignLib's Structure. Its
Part Studio, Tube Plug, is built from its definition's `STUDIOS`, never by hand.

A second Part Studio, Tube Plug Sleeve (`libraryTubePlugSleeve`), has WCP's eight plastic sleeves, WCP-0377 to WCP-0384,
which fit its 1/8 in wall plugs to thinner tube.

A third, Tube Internal Support (`libraryTubeSupport`), has REV's nylon supports, which keep screws from crushing a tube:
REV-21-2717, 3717 and 3618 for 1 x 1 in tube, and 2715, 2716, 3619, 3620 and 3623 for 2 x 1 in.

## Strings

Its labels and descriptions are in [tubePlugs.strings.txt](tubePlugs.strings.txt), which `fs gen` writes.

Its configuration only offers what's made, so its errors shouldn't show.

| Part | Name |
| --- | --- |
| Tube Plug | `Tube Plug (<dimensions>, <wall>)`: `Tube Plug (2 x 1 in, 1/16 in Wall)`, `Tube Plug (1 x 1 in, MAXTube Classic)` |
| Sleeved | `Tube Plug with Sleeve (2 x 1 in, VersaTube 0.08 in)` |
| Swyft's lightened | `Lightened Tube Plug (2 x 1 in, 0.035 in Wall)` |

Every plug is 6061 aluminum, at `ALUMINUM`'s density. REV's have REV's published weight (`publishedMass`) as their
mass override, since the block leaves out their pockets. No other vendor publishes a weight, so the rest weigh what
their aluminum does. A sleeved plug is `Aluminum - 6061 and PLA`, at the density of the sections of a 1/8 in wall plug
and its PLA sleeve together (`plugMaterial`).

REV's, The Thrifty Bot's and Swyft's are black anodized (`BLACK`); WCP's, SDS's and Last Anvil's are bare aluminum
(`LIGHT_GRAY`). Each has its vendor's full name as its Vendor (`West Coast Products`, from `fs/src/cli/vendors.ts`), and
its part number where the vendor has one.

## How it works

The configuration asks Vendor, Dimensions and Wall, each laid out by `LookupTable` (see docs/featurescripts/fs-cli.md's
"Configured Part Studios"): an input offers only what's made with the choices before it, and shows only where that's
more than one. SDS makes plugs for 1/16 in wall only, so its Wall never shows. The dialog is a flat list of the same
enums, with no conditions.

No vendor's plug has a cap: each is a block 0.75 in long, but for REV's, flush with the tube's end, tapped #10-32. Holes go down its end
face, and across it 0.5 in into the tube, 0.5 in apart. Each is modeled from what its
vendor publishes (`PLUGS`), not from its model:

| Vendor | Source | Section | End face holes |
| --- | --- | --- | --- |
| WCP | Its tube plug docs and drawing | As drawn: the tube's inside less 0.01 in | 5 on 1 x 1 and 1.5 x 1.5 and 2 x 2, 7 on 2 x 1 |
| REV | Each part's drawing and STEP file | As drawn, 0.74 in long, with its bottom pocket. A MAXTube Classic's is notched at its corners, to clear the tube's screw channels | 1 on 1 x 1, 3 on 2 x 1 |
| The Thrifty Bot | TTB-0259-61's drawing | As drawn, for 1/8 in wall | 3 tapped and 2 clearance on 1 x 1, 3 on 2 x 1, 9 on 2 x 2 |
| Swyft | Its store page and photos | Not published: the tube's inside less 0.015 in | 5 on 1 x 1, 3 on 2 x 1 |
| SDS | Its store page and Chief Delphi | Not published: the tube's inside less 0.015 in | 1 on 1 x 1, 3 on 2 x 1, its side holes along the 1 in direction only |
| Last Anvil | Each part's drawing | As drawn | 5 on 1 x 1, 3 on 2 x 1 |

The Thrifty Bot and Swyft machine their plugs for 1/8 in wall and offer printed sleeves for thinner ones. A sleeved plug
is one block filling the thinner tube's inside, less the same clearance. Classic MAXTube's walls are 0.04 in, but for the
normal 2 x 1's broad sides, which are 1/8 in (`inside`).

`libraryTubePlug`:

1. Resolves each choice with `resolveChoices` (`core/choices.fs`): a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Extrudes its section down from the origin, its corners rounded 0.06 in (`skRoundedRectangle`). REV's are built with `blockShapes.fs` instead (`machinedOutline`).
3. Cuts its holes (`cutHoles`): one sketch for each way they're drilled (`holeGroups`), each extruded, then one
   subtraction.
   - Holes down the end and along Y go through.
   - Holes along X are tapped in from each side, stopping 0.1 in short of the axis of the outermost hole along Y, or in
     REV's pockets. The
     outside is the same as a through hole's.
   - A through hole's faces are found by axis and diameter, since holes cross, and a blind one's by its start.
   - Each is marked as the std Hole feature would: tapped #10-32, with a cosmetic thread, or a #10 clearance hole.
4. Adds a mate connector at the origin pointing up out of the tube (`mateConnector`), and one on its bottom pointing down
   (`bottomMateConnector`). Then it deletes the sketches and sets the part's properties.

There are no `try`s.

All but its mate connectors is `buildTubePlug`, which Robot tube plug
([robotTubePlug.md](../released/tubePlug/robotTubePlug.md)) puts in tubes too.

`libraryTubePlugSleeve` builds a sleeve from its STEP file's sizes (`SLEEVES`) with `blockShapes.fs`: open at the tube's end,
0.75 in deep to a 1/16 in lip, with 1/4 in holes over its plug's side holes. Its connectors are where a plug's are. The
tests check each against its STEP file's volume, within 5%.

`libraryTubeSupport` builds a support from its STEP file's sizes, and the tests check its volume against it, within 5%. Its
weight is REV's.

## Issues found

- REV's drawing calls the 1/16 in wall 1 x 1 in support REV-21-3617, but its store sells it as REV-21-3717, as here.
- FRCDesignLib has REV-21-3619 and REV-21-3620 the wrong way round: 3619 is for 1/16 in wall and 3620 for 1/8 in.
- The supports' density is assumed to be glass-filled nylon's, 1.36 g/cm³. Their weight doesn't depend on it.

- The sleeves' material is assumed to be ABS: WCP says plastic. The 0.03 in chamfer round their lip is left out, and their
  holes aren't marked, as no screw threads or seats in them. WCP sells them in pairs, and each here is one.
- WCP lists WCP-0384 for 0.04 in wall, so it's under MAXTube Classic, the 1 x 1 in tube with that wall.
- Every configuration builds offline as one solid (`fs/tests/featurescript/tube-plugs.test.ts`).
- The real plugs' holes along X go through. They stop short here because brepkit can't cut three holes crossing at one
  point, so a plug without a published weight weighs a little more than it would.
- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- Pockets aren't modeled, but for REV's: WCP's 2 x 2 pockets, Last Anvil's 2 x 1 recess, and Swyft's lightened
  plugs are solid blocks here.
- The 0.04 in chamfer round the bottom of REV's plugs, and their engraved names, are left out.
- Swyft's page lists one SKU, SR-ENDCAP-01, not the SR-TUBEBLOCK part numbers here, and its printed adapters are
  for teams to print, not sold with the plug.
- `skRoundedRectangle` draws what the elevator blocks' `roundedRect` does; a shared builder should replace both.
- Hole depths aren't published by WCP, The Thrifty Bot or Swyft, so their end face holes go through.
- REV lists REV-21-2711 as the 2 x 1 Light and REV-21-2710 as the normal, the reverse of FRCDesignLib's records; this
  follows REV.
- WCP's 2 x 1 corner holes' ±0.25 in spacing is scaled from its diagram, and Swyft's holes are read from photos.
