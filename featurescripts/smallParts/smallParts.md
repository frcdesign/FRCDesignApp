# Small parts

## Summary

Parts too unlike the library's others to share a set's dimensions, generated for FRCDesignApp: `librarySmallPart`, which
makes each from its own function. Files: `smallParts.fs` (the feature), `smallPartTables.ts` (the catalog: the enums and data
in `smallPartTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `smallParts.gen.json`), and
`servoTables.ts`, `chainBracketTables.ts`, `beltTensionerTables.ts`, `rollerInsertTables.ts` and `bumperHardwareTables.ts`
(the other five sets' studios and manifests).

Unreleased. It's six part sets (see docs/featurescripts/parts.md), one for each FRCDesignLib document its parts belong in:

| Set | FRCDesignLib's | Studios |
| --- | --- | --- |
| `smallParts` | Shaft & Bearing Accessories | `servoAttachment`, `ratchet` |
| `servos` | Motors & Servos | `servo` |
| `chainBrackets` | Sprockets & Chain Accessories | `chainBracket` |
| `beltTensioners` | Pulleys & Belt Accessories | `beltTensioner` |
| `rollerInserts` | Wheels | `rollerInsert` |
| `bumperHardware` | Fasteners | `bumperHardware`, `zipTie` |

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
| WCP-0405-001, 002 | Ratchet gear and pawl | Its bore's middle | none |
| WCP-0583-025, 026 | #25 chain attachment bracket, left and right | Its middle bolt | 3 for #10 |
| 240333 | LAI's continuous belt tensioner | The hole it turns on | 1 for #10, and a #10-32 in `post` |
| am-4594 | Tube roller insert, hex end | Where its flange meets the tube | A #10-32 across it, and a 5/16-18 in `shaft` |
| none | Bumper mounting stud and nut, 1/4 in | Its base | none |
| none | Zip tie, closed | Its loop's middle | none |

What turns has its axis on Z. A servo has a `mount` connector on its tabs, an adapter one where its hex shaft stops
(`shaft`), and the belt tensioner one where its idler sits (`post`).

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- **Materials assumed:** the programmable servo's case, and WCP's ratchet, pawl and chain brackets. The servos weigh what
  their pages say, so only their material's name is a guess. REV's parts and LAI's tensioner are as their pages give.
- AndyMark's six servos are alike outside, as the CAD is one for all of them.
- WCP's chain brackets come only in its GreyT Elevator kit, WCP-0583. The left one is sized from FRCDesignLib's CAD, and the
  right is its mirror image. FRCDesignLib numbers them the other way round from WCP's kit list, which is followed here.
- SWYFT sells its Nano Servo with no part number, and McMaster-Carr's stud and nut have none in FRCDesignLib.
- The belt tensioner's page asks for #10-32 screws, which its post is taken as tapped for, though its CAD's hole is a #10-24's
  drill, 0.1495 in. The roller insert's cross hole's thread is taken from its drill's size.
- Teeth in a servo spline's bore aren't cut: it's a plain hole. The gear's teeth are a standard involute's.
- The zip tie has one size, FRCDesignLib's.
- **Left out:** REV-21-2892, the 1/2 in hex servo shaft, and AndyMark's idle end insert, am-4593, whose CAD isn't at hand; and
  CTRE's magnetic encoder housings, which its store no longer sells.
