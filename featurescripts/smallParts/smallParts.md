# Small parts

## Summary

Parts too unlike the library's others to share a set's dimensions, generated for FRCDesignApp: `librarySmallPart`, which
makes each from its own function. Files: `smallParts.fs` (the feature), `beltParts.fs`, `deviceParts.fs` and `pneumaticParts.fs` (more of the
parts' shapes), `smallPartShapes.fs` (what they share), `smallPartTables.ts` (the catalog: the enums and data
in `smallPartTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `smallParts.gen.json`), and
`servoTables.ts`, `chainBracketTables.ts`, `beltTensionerTables.ts`, `rollerInsertTables.ts`, `bumperHardwareTables.ts`,
`latchTables.ts`, `breakerShroudTables.ts`, `actuatorTables.ts` and `pneumaticTables.ts` (the other nine sets' studios and manifests).

Unreleased. It's ten part sets (see docs/featurescripts/parts.md), one for each FRCDesignLib document its parts belong in:

| Set | FRCDesignLib's | Studios |
| --- | --- | --- |
| `smallParts` | Shaft & Bearing Accessories | `servoAttachment`, `ratchet` |
| `servos` | Motors & Servos | `servo` |
| `chainBrackets` | Sprockets & Chain Accessories | `chainBracket`, `chainIdler` |
| `beltTensioners` | Pulleys & Belt Accessories | `beltTensioner`, `beltIdler`, `ropePulley` |
| `rollerInserts` | Wheels | `rollerInsert` |
| `bumperHardware` | Fasteners | `bumperHardware`, `zipTie` |
| `latches` | Bumper Mounting | `snapLatch` |
| `breakerShrouds` | Useful 3D Prints | `breakerShroud` |
| `actuators` | Linear Mechanism Components | `linearActuator` |
| `pneumatics` | Pneumatics | `airCylinder`, `airTank`, `compressor` |

The configuration asks Vendor, then Type, each hidden where there's one choice.

## Strings

Its labels, descriptions and messages are in [smallParts.strings.txt](smallParts.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this part, change the type. | The vendor has no such part | Type | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

## Parts

Each is sized from FRCDesignLib's CAD of it.

| Part number | Part | Its origin | Marked holes |
| --- | --- | --- | --- |
| am-4954a, 4955a, 5216, 5216a, 5217, 5217a | AndyMark's programmable servo | Its output's base | 6 for #10, and an M3 in `output` |
| none | SWYFT Nano Servo | Its spline's end | 4 of 2.6 mm |
| REV-41-1828 | Servo horn | The face on its servo | 6 for M3, and 18 M3 in `tapped` |
| REV-41-1820 | Double servo arm | The face on its servo | 2 for M3, and 2 M3 in `tapped` |
| REV-41-1558, 1328 | 5 mm hex servo adapter, aluminum and acetal | Its servo's end | none |
| REV-41-1364 | 15 tooth servo gear, 0.75 module | Its servo's end | none |
| REV-21-2892 | 1/2 in rounded hex servo shaft | Its servo's end | none |
| WCP-0405-001, 002 | Ratchet gear and pawl | Its bore's middle | none |
| WCP-0583-025, 026 | #25 chain attachment bracket, left and right | Its middle bolt | 3 for #10 |
| 240333 | LAI's continuous belt tensioner | The hole it turns on | 1 for #10, and a #10-32 in `post` |
| 240350, 240351 | LAI's open loop belt tensioner, for 9 and 18 mm belts | Between its halves | none |
| 250155, 250156 | LAI's belt clamping block, for 9 and 18 mm belts | Its bolted face | 3 #10-32, 2 across in `side`, and its lid's 4 in `clamp` |
| 250160, 250162 | LAI's idler pulley, smooth and 14 tooth | Its middle | none |
| 250161 | LAI's #25 idler sprocket, 12 tooth | Its middle | none |
| WCP-0096, 0358 | Rope pulley for 1/4 in rope, 1.625 and 2 in | Its middle | none |
| am-4594 | Tube roller insert, hex end | Where its flange meets the tube | A #10-32 across it, and a 5/16-18 in `shaft` |
| none | Bumper mounting stud and nut, 1/4 in | Its base | none |
| none | Zip tie, closed | Its loop's middle | none |
| am-5286a | Snap latch | The button it hooks, at its base | 3 for #10 |
| none | Breaker shroud, printed, for a 120 A breaker | Its button's axis, at its feet | 2 for #10, where it's screwed on |
| WCP-0407 to 0415 | Miniature linear servo actuator: 50, 100 and 140 mm strokes, 35:1, 63:1 and 150:1 | Its base's hole | 1 for M4 at its `base`, 1 at its `rod` |
| am-2034_05, 2, 4, 6, 7 | Double acting air cylinder, 3/4 in bore: 1/2, 2, 4, 6 and 7 in strokes | Its rear pivot's hole | 1 for 1/4 in at its `base` |
| am-2649 | 574 mL air reservoir | Its capped end's port | none |
| am-2005 | Viair 90C air compressor | Between its feet, at their bottoms | 4 for #10 |

What turns has its axis on Z. A servo has a `mount` connector on its tabs, an adapter one where its hex shaft stops
(`shaft`), the continuous belt tensioner one where its idler sits (`post`), what clamps a belt one where it lies (`belt`), an
idler one on its end (`end`), an actuator one at its rod's hole (`rod`), an air cylinder
one at its rod's end (`rod`) and one where its nose meets its plate (`nose`), an air tank one at its far port (`top`), and a compressor one at its `outlet`.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- **Materials assumed:** the programmable servo's case, WCP's ratchet, pawl, chain brackets and rope pulleys (nylon), the snap
  latch (zinc-plated steel) and the servo actuator's case. The servos weigh what
  their pages say, so only their material's name is a guess. REV's parts and LAI's tensioner are as their pages give.
- AndyMark's six servos are alike outside, as the CAD is one for all of them.
- WCP's chain brackets come only in its GreyT Elevator kit, WCP-0583. The left one is sized from FRCDesignLib's CAD, and the
  right is its mirror image. FRCDesignLib numbers them the other way round from WCP's kit list, which is followed here.
- SWYFT sells its Nano Servo with no part number, and McMaster-Carr's stud and nut have none in FRCDesignLib.
- The belt tensioner's page asks for #10-32 screws, which its post is taken as tapped for, though its CAD's hole is a #10-24's
  drill, 0.1495 in. The roller insert's cross hole's thread is taken from its drill's size.
- Teeth in a servo spline's bore aren't cut: it's a plain hole. The gear's teeth are a standard involute's.
- The zip tie has one size, FRCDesignLib's.
- An idler weighs as solid aluminum, so its two steel bearings' extra weight isn't counted. The open loop tensioners and
  clamping blocks weigh what LAI's pages say, and the servo actuators what a distributor lists for the same Actuonix L16.
- The open loop tensioner is drawn half closed, a servo actuator pulled in, and the snap latch hooked.
- FRCDesignLib gives LAI's idlers older part numbers (250152 to 250154): its store's are followed here.
- The idler sprocket's teeth are flat, without the bevel to their tips, which the offline modeler draws wrong.
- An air cylinder is drawn pulled in, with its nut on its nose. FRCDesignLib's second nut, for the rear pivot, is left out. Its CAD
  is of the 1/2 in and 7 in strokes, and the rest are as much longer as their strokes.
- **Weights assumed:** the air cylinders', from their volumes, and the air reservoir's, taken as nylon. AndyMark gives the compressor's.
- The compressor's hose and wires aren't modeled, as the CAD has none.
- The breaker shroud's slopes keep square edges, which FRCDesignLib's round.
- **Left out:** AndyMark's idle end insert, am-4593, whose CAD isn't at hand; and CTRE's magnetic encoder housings, which its
  store no longer sells.
