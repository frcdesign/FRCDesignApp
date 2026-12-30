# T-slot brackets

## Summary

80/20's corner brackets for its 10 series (1 in) T-slot extrusion, generated for FRCDesignApp, each one part:
`libraryTSlotBracket`. Files: `tslotBrackets.fs` (the feature) and `tslotBracketTables.ts` (the catalog: the enums and data
in `tslotBracketTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `tslotBrackets.gen.json`).

Unreleased. It's a part set (`[parts.tslotBrackets]`, see docs/featurescripts/parts.md), for FRCDesignLib's Structure, in
place of its 8020 Bracket.

## Strings

Its labels, descriptions and messages are in [tslotBrackets.strings.txt](tslotBrackets.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

## Parts

A size is how many extrusions wide a bracket is, then how far each leg reaches:

| Type | Parts |
| --- | --- |
| Gusset | 4132, 4136, 4134, 4138 |
| Inside corner | 4119, 4176, 4115, 4013, 4113, 4175, 4114, 4014, 4015, 4016, 4017 |

## How it works

A bracket's outer corner is at the origin, one leg along X and the other up Z, with a `mateConnector` at the origin. Its
holes are marked for 1/4 in screws (`markHoles`).

Every one is 0.188 in thick, 1/8 in narrower than its extrusions, with 0.281 in holes 1/2 in from its corner and 1 in
apart. A gusset is a hollow triangle, extruded.

## Sources

80/20's product pages give the sizes and weights. Each part weighs what its page says (`mass`), and as modeled is within
5% of it. The weights of 4113, 4114 and 4115 haven't been read, so theirs are their shapes'. The rounding of the legs'
ends and the gusset's section are FRCDesignLib's sketches of them.

## Issues found

- The opening through a gusset's slope, for the screws' heads, is assumed (`TODO: assumed` in the source): one slot for
  each two screws that cross. The weights agree with it, but no drawing or CAD of it has been seen.
- FRCDesignLib names every one 4015, and names 4119 both 4119 and 4136. These have 80/20's part numbers.

None of the geometry has run in Onshape.
