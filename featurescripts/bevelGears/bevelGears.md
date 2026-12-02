# Bevel gears

## Summary

FRCDesign's library bevel gears, generated for FRCDesignApp: `libraryBevelGear`, each vendor's straight bevel gears,
built in one Part Studio whose configuration sets every parameter. Files: `bevelGears.fs` (the feature) and
`bevelGearTables.ts` (the catalog, the measuring of each gear's STEP file into `vendor/bevel-gears.json`, the enums and
data in `bevelGearTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `bevelGears.gen.json`).

Unreleased. It's a part set (`[parts.bevelGears]`, see docs/featurescripts/parts.md) with no frontend document yet: build
it, or release it to a library, to try it. Its Part Studio, Bevel Gear, is built from its definition's `STUDIOS`, never
by hand.

The gears are FRCDesignLib's (its Gears document's Bevel Gear Part Studios), each built from its vendor's STEP file:

- WCP: its 12 DP gears (15T 1:1 on 3/8 in. and 1/2 in. hex; the 2:1 and 3:1 pairs on 1/2 in. hex, steel and aluminum),
  and its 1.5 module 3:1 pair: the 15T on 3/8 in. hex, the 45T in steel and aluminum on 1 in. round.
- AndyMark: am-4869, its 20T 3/8 in. hex gear; am-2620 and am-2621, its 2:1 pair; and its miter gears am-3772 and
  am-3776. FRCDesignLib calls am-4869 1.25 module; AndyMark's page and STEP file make it 1.5 module (30 mm pitch
  diameter), which it is here.
- The Thrifty Bot: its v1 15T and 45T 1.25 module pair (TTB-S-015, TTB-S-016), from the STEP files its pair's page
  links, and its v2 pair (TTB-S-07, TTB-S-08, Thrifty Swerve's), cut out of Thrifty Swerve's STEP file. Both 15Ts have a 3/8 in.
  rounded hex bore (0.202 in. to its corners), where FRCDesignLib says 3/8 in. hex.

FRCDesignLib also has a VEX bevel gear, left out: VEX publishes no CAD for it.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryBevelGear` | Bevel gear | A bevel gear from FRCDesign's library, standing on its back on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this bevel gear with this bore, change the bore. (error) | The vendor makes no bevel gear with this bore | Bore | none |
| Selected vendor does not make this bevel gear with these teeth, change the teeth. (error) | No gear of these teeth has this bore | Teeth | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Bevel gear | The vendor's listing: `15t 3:1 Steel Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)` |

Each has its vendor's short name as its Vendor, its part number, and where it's sold as its Description (WCP's bevel
gears page, or a search of AndyMark's or ThriftyBot's site for its part number), set by `setPartProperties`. Aluminum gears are Aluminum - 7075 (`ALUMINUM_7075`;
WCP's are 7075-T6), #DED3B5; steel ones Steel, black.

## How it works

The configuration asks Vendor (WCP, AndyMark or ThriftyBot), Bore and Teeth, each laid out by `LookupTable` as the bearings' are: an
input shows only where more than one of its options is made with the choices before it. A Teeth option names a gear's
material, pitch and ratio, and The Thrifty Bot's revision: `15T Steel (12 DP, 3:1)`, `30T Aluminum (12 DP, 2:1)`,
`15T Steel (1.25 Module, 3:1, v2)`. The ratio is the pair's, so one gear can come in several: WCP's 15T steel 1/2 in.
hex gear is in its 1:1, 2:1 and 3:1 pairs. The default is WCP's 15T steel pinion of its 3:1 pair, on 1/2 in. hex
(WCP-2440).

`bevelGearTables.ts measure` reads each STEP file on OpenCascade (`measureBevelGear`). It turns the gear to stand on its
back, its axis up the Z axis toward its apex, then:

1. Two cuts through its teeth give each tooth's angular width at each point. A gear whose teeth point up its axis is cut
   across it twice. A flat one is cut across it once, and round it once, on a cylinder: across it, only one cut finds its
   teeth whole. The cuts are sections, not booleans, which OpenCascade faults on for some files.
2. Its apex: where its gaps' roots are cones, one per gap, theirs (straight bevel gears' roots run to the apex), which
   also tells which way its teeth face. They're the cones nearest its pitch cone, found from points on them: a chamfer on
   its tips is a cone a little further from it, and a mirrored placement misplaces `Cone()`'s apex. Else (WCP's 12 DP roots are filleted), its flanks are cones through its apex,
   so a tooth is as wide at the same angle from it: the apex is the height at which the two cuts agree.
3. From the apex: the pressure angle whose spherical involutes fit its flanks best is its own, and with it, the tooth
   thickness on its pitch cone (from its teeth and its mate's, at a right angle) that fits them. Its tips' angle from
   its axis, and where its gaps end along its pitch cone (`gapReach`, over the cone distance), come from its outline.
   Its roots' angle is where its outline through a gap's middle runs straight toward its apex: the bottom of a
   filleted root, which the cuts can't find. Without such a run, it's where the cuts find its teeth apart.
4. Cuts through its axis, at a tooth's middle and at a gap's, give its turned outlines (`outline`, `gapOutline`): `[r,
   z]` points, its bore and its bore's chamfers filled in. Engraved text, 0.001 in. deep, is smoothed away.
5. Cuts across its axis, between the heights of its flat faces, give its bore and holes (`layers`, as lines, arcs,
   circles and splines): what a disk as wide as the cut has that the gear doesn't (`voidsAt`). Its bore is the void
   round the axis, notch and all: a notch running from the bore out through a hub's wall leaves the bore no hole of
   its own in the section. Its holes are the others. Voids reaching the rim are its teeth's gaps, and others round the
   axis air between a hub and a rim, so neither is kept.
6. Its bore's chamfers and countersinks (`chamfers`): cones about its axis at its bore, with air inside them and the gear
   outside, each as the `[r, z]` ends of a line along it. A layer whose middle is in one takes the bore beside it.

The feature looks its gear up in `BEVEL_GEARS` (`resolveChoices`, from bearings.fs), then:

1. `revolveOutline` revolves its outlines through a tooth's middle (its blank) and through a gap's.
2. `cutTeeth` cuts its gaps, as Robot gear cuts a bevel gear's: `sketchToothGap` sketches a gap of `bevelGearForm`
   (gearCommon.fs's `sphericalBevelForm`, with its vendor's pressure angle and thickness, and its roots and tips a little
   past its vendor's), on the plane square to its pitch cone at its back. It's lofted to the same gap scaled toward its
   apex, past both ends of its vendor's gaps, and patterned once per tooth.
3. The gaps, less its outline through a gap's middle, are cut from the blank: they leave its roots, hub, back and front
   as its vendor's are where they reach past them.
4. `cutLayer` cuts each layer's loops through it, from its bottom to its top: its bore and holes. The layers run end
   to end from its back to its top (`throughLayers`): one too thin to measure, under engraved text, is filled by the
   one below it.
5. `cutChamfer` cuts away what's inside each chamfer's cone, revolved about its axis.
6. A mate connector at its apex pointing up its axis, as Robot gear's bevel gears have; one on its top, pointing up; and
   one on its back, pointing down. Then its properties.

Nothing is tried and caught: a failed operation fails the feature.

## Issues found

- Engraved text isn't modeled.
- None of the geometry has run in Onshape.
- AndyMark's teeth fit spherical involutes of 18.75 to 20.75 degrees best, where its pages say 20, and The Thrifty Bot's
  16.25 to 16.5: their flanks aren't quite spherical involutes. They're built as measured; each pair's agree.
- Measuring takes a minute or several a gear. Up to four at once is fine on a machine with room to spare.
