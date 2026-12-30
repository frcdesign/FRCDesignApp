# Bevel gears

## Summary

FRCDesign's library bevel gears, generated for FRCDesignApp: `libraryBevelGear`, each vendor's straight bevel gears.
Files: `bevelGears.fs` (the feature), `bevelGearTables.ts` (the catalog: the enums and data in `bevelGearTables.gen.fs`,
the Part Studio's configuration, and FRCDesign's manifest `bevelGears.gen.json`), `vendor/bevel-gears.json` (each gear's
teeth and outline, measured off its STEP file) and `lib/bodies.ts` (each gear's bore and holes, likewise).

Unreleased. It's a part set (see docs/featurescripts/parts.md) for FRCDesignLib's Gears document.

- WCP: its 12 DP gears (15T 1:1 on 3/8 in. and 1/2 in. hex; the 2:1 and 3:1 pairs on 1/2 in. hex, steel and aluminum),
  its 1.5 module 3:1 pair (the 15T on 3/8 in. hex, the 45T in steel and aluminum on 1 in. round), and its 45T 1.25
  module gear on 3/4 in. round.
- AndyMark: am-4869, its 20T 3/8 in. hex gear; am-2620 and am-2621, its 2:1 pair; and its miter gears am-3772 and
  am-3776. FRCDesignLib calls am-4869 1.25 module; AndyMark's page and STEP file make it 1.5 module (30 mm pitch
  diameter), which it is here. The other four are discontinued, and their part numbers say so.
- The Thrifty Bot: its v1 15T and 45T 1.25 module pair (TTB-S-015, TTB-S-016), and its v2 pair (TTB-S-08, TTB-S-07) from
  Thrifty Swerve's STEP file. Both 15Ts have a 3/8 in. rounded hex bore (0.202 in. to its corners), where FRCDesignLib says
  3/8 in. hex.

FRCDesignLib also has a VEX bevel gear, left out: VEX publishes no CAD for it.

## Strings

Its labels, descriptions and messages are in [bevelGears.strings.txt](bevelGears.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

Its mass is its vendor's published weight where there is one: AndyMark's, and The Thrifty Bot's v1 pair's. WCP's and the
v2 pair's weigh what their material does. Two of AndyMark's are published at well over what their models weigh in steel:
am-2620 at 0.4 lb (its model 0.2 lb), and am-2621 at 0.3 lb (its model 0.1 lb).

## How it works

A Teeth option names a gear's material, pitch and ratio, and The Thrifty Bot's revision: `15T Steel (12 DP, 3:1)`. The
ratio is the pair's, so one gear can come in several.

1. Its outline through a tooth's middle, its bore filled in, is revolved, and turned so the revolve's seam is in a tooth.
2. `cutTeeth` cuts its gaps, as Robot gear cuts a bevel gear's: a gap of `bevelGearForm` (gearCommon.fs's
   `sphericalBevelForm`, with its vendor's pressure angle and thickness), lofted to the same gap scaled toward its apex,
   and patterned once per tooth. Unlike Robot gear's, each flank is four flats, within about 0.001 in. of its curve, and its
   root is flat: brepkit can't cut the curved gaps from the blank's cones.
3. `cutBore` cuts its bore, and WCP's notch marking a tooth. `cutUp` cuts its holes. Those tapped #10-32 are marked.
4. A mate connector at its apex pointing up its axis, as Robot gear's bevel gears have; one on its top, pointing up; and
   one on its back, pointing down.

`fs/tests/featurescript/bevel-gears.test.ts` compares each shape with its STEP file: its size within 0.002 in., its volume
within 2%.

## Issues found

- Engraved text, chamfers under 0.02 in. on bores' edges, and root fillets aren't modeled.
- None of the geometry has run in Onshape.
- AndyMark's teeth fit spherical involutes of 18.75 to 20.75 degrees best, where its pages say 20, and The Thrifty Bot's
  16.25 to 16.5: their flanks aren't quite spherical involutes. They're built as measured; each pair's agree.
