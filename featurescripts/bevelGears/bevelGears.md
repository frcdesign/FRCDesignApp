# Bevel gears

## Summary

FRCDesign's library bevel gears, generated for FRCDesignApp: `libraryBevelGear`, each vendor's straight bevel gears,
built in one Part Studio whose configuration sets every parameter. Files: `bevelGears.fs` (the feature),
`bevelGearTables.ts` (the catalog, the measuring of each gear's STEP file into `vendor/bevel-gears.json`, the enums and
data in `bevelGearTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `bevelGears.gen.json`), and
`lib/` (the dimensions each gear is built from: `teeth.ts`, `bodies.ts`, and the kinds in `kinds.ts`).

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
WCP's are 7075-T6), in the standards' WCP aluminum gear color (`WCP_ALUMINUM_GEAR`, #DFD4B6); steel ones Steel, black.

Its mass is its vendor's published weight, exactly, as a mass override (`lib/weights.ts`); its material keeps its
real density. AndyMark publishes each gear's weight, and The Thrifty Bot its v1 pair's (TTB-S-015, TTB-S-016). These
weigh what their material does, publishing none:

- WCP's: WCP publishes no weights, and its store's shipping weights are placeholders.
- The Thrifty Bot's v2 gears, TTB-S-08 and TTB-S-07, sold only in kits whose pages give none.

Two of AndyMark's are well over what their models weigh in steel, as published: am-2620 at 0.4 lb (its model 0.2 lb),
and am-2621 at 0.3 lb (its model 0.1 lb).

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
   z]` points, its bore and its bore's chamfers filled in. Engraved text, 0.001 in. deep, is smoothed away. They, and
   the layers below, are what its dimensions are read off: neither is built from.
5. Cuts across its axis, between the heights of its flat faces, give its bore and holes (`layers`, as lines, arcs,
   circles and splines): what a disk as wide as the cut has that the gear doesn't (`voidsAt`). Its bore is the void
   round the axis, notch and all: a notch running from the bore out through a hub's wall leaves the bore no hole of
   its own in the section. Its holes are the others. Voids reaching the rim are its teeth's gaps, and others round the
   axis air between a hub and a rim, so neither is kept.
6. Its bore's chamfers and countersinks (`chamfers`): cones about its axis at its bore, with air inside them and the gear
   outside, each as the `[r, z]` ends of a line along it. A layer whose middle is in one takes the bore beside it.

Each gear is built from a few dimensions read off what's measured. Its teeth's form is as measured. Where its teeth end
(`teethEnds`, lib/teeth.ts) is read off its outline through a tooth's middle:

- its heel and toe: its back and front cones, square to its pitch cone, as distances from its apex along it (`heel`,
  `toe`). A gear with no front cone ends at its top's flat.
- the cone its tips are on (`tipApex`, `tipConeAngle`): its apex and tips' angle, but for WCP's 12 DP gears, whose tips
  lean up to a degree in from them.
- the chamfers on its tips' corners (`heelChamfer`, `toeChamfer`): how far each runs from the corner along the cone,
  and along its tips. AndyMark's miter gears' heel "chamfer" is a band round their tips.
- the heights its teeth stand on (`back`) and reach (`top`).

Its body round them is in `BODIES` (lib/bodies.ts), measured by hand off its outlines and layers, in inches:

- `hubs`: cylinders about its axis added to its teeth: a pinion's hub, a ring gear's web and the boss on its back.
- `recesses`: cylinders cut from its teeth before its hubs are added: the pocket inside a ring gear's rim, its top
  edge chamfered where WCP chamfers it.
- `bore`: a hex across its flats, a circle, or both: what either encloses (am-2620's hex and 10 mm round), or what both
  do (The Thrifty Bot's rounded hex). It may have a square key (AndyMark's 8 mm keyed bores), or WCP's notch, a
  1/16 in. slot beside the bore in a 12 DP gear's front.
- `counterbores` in its front, and `holes`: circles of holes from one height up, each a radius, a count, its first
  hole's angle and a diameter. WCP-2441 and WCP-2442's pockets are four such circles overlapping: 12 holes and 6 smaller on a 2 in.
  circle, and 4 more in a 2 in. by 1 in. rectangle.

They're of two kinds (lib/kinds.ts), each tested (`fs/tests/featurescript/bevel-gears-geometry.test.ts`) to build as one part its STEP file's size, and its volume within the
kind's tolerance:

| Kind | Gears | Tolerance | Worst volume error |
| --- | --- | --- | --- |
| `hub`: pinions and miter gears on a hub | WCP-0751, WCP-2140, WCP-2141, WCP-2437, WCP-2440, WCP-0276, am-4869, am-2621, am-3772, am-3776, TTB-S-015, TTB-S-08 | 2% | +1.6% (WCP-0276) |
| `ring`: flat ring gears on a web, a hole circle through it | WCP-2438, WCP-2439, WCP-2441, WCP-2442, WCP-0233, WCP-0453, am-2620, TTB-S-016, TTB-S-07 | 1% | -0.39% (WCP-2441, WCP-2442) |

Left out, each under 0.1% of a gear's volume: chamfers under 0.02 in. on hubs' back edges, counterbores' and recesses'
edges, and am-4869's bore. WCP-0233 and WCP-0453's web stops 0.007 in. short of its recess's wall, and their hubs
overlap: OpenCascade faults on their edges meeting. Only the bore chamfers measured as `chamfers` are cut.

The feature looks its gear up in `BEVEL_GEARS` (`resolveChoices`, from bearings.fs), then:

1. `turnedBody` revolves its teeth's section (`teethSection`: between its back, top, heel and toe, under its tips' cone,
   chamfered) less its recesses, with its hubs added: its blank. It does the same through a gap's middle, under its
   roots' cone, through its apex.
2. `cutTeeth` cuts its gaps, as Robot gear cuts a bevel gear's: `sketchToothGap` sketches a gap of `bevelGearForm`
   (gearCommon.fs's `sphericalBevelForm`, with its vendor's pressure angle and thickness, and its roots and tips a little
   past its vendor's), on the plane square to its pitch cone at its back. It's lofted to the same gap scaled toward its
   apex, past both ends of its vendor's gaps, and patterned once per tooth.
3. The gaps, less its body through a gap's middle, are cut from the blank: they leave its roots, hub, back and front
   as its vendor's are where they reach past them.
4. `cutBore` cuts its bore through it, and its notch. `cutUp` cuts each counterbore from its bottom up through its
   top, and its holes, every circle in one cut: OpenCascade faults on cutting one hole over another.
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
