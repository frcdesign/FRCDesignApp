# Printed belt

## Summary

3D printed timing belts, generated for FRCDesignApp: `printedBelt`, a closed loop of belt with Robot belt's teeth,
built flat in one Part Studio whose configuration sets every parameter. Files: `printedBelt.fs` (the feature),
`printedBeltTables.ts` (FRC's catalog and the generated enums and widths in `printedBeltTables.gen.fs`, the Part
Studio's configuration, and FRCDesign's manifest `printedBelts.gen.json`), and `ftcPrintedBeltTables.ts` (FTC's
configuration and manifest, `ftcPrintedBelts.gen.json`).

Unreleased. It's two part sets (`[parts.printedBelts]` and `[parts.ftcPrintedBelts]`, see docs/featurescripts/parts.md),
neither with a frontend document yet: FRCDesignLib's and ConfigLib's, like the bearings'. Each studio, Printed Belt, is
built from its definition's `STUDIOS`, never by hand.

The teeth are Robot belt's (`released/belt/robotBeltCommon.fs`): each belt type's pitch (`getBeltPitch`), name
(`getBeltTypeName`) and tooth shape (`getBeltModelInfo`), the same circles and fillets Robot belt models a belt's teeth
with. Robot belt's files are imported, not changed.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `printedBelt` | Printed belt | A 3D printed timing belt, its teeth inward, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Too few teeth for this belt type, add teeth. (error) | Neighboring teeth's fillets meet, leaving no land between them | Teeth | none |

The configuration offers at least 19 teeth, so this shows only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Printed belt | `<teeth>T <belt type> Printed Belt (<width> mm wide, <back thickness> mm back)`: `60T 5mm HTD Printed Belt (9 mm wide, 1.6 mm back)`, `19T RT25 Printed Belt (12.7 mm wide, 2 mm back)` |

Every belt is TPU 95A (`TPU` in `core/robotProperties.fs`), printed green. It has no vendor or part number.

## How it works

The configuration asks Belt type, Width, Teeth, and Back thickness, laid out by `LookupTable` (see
docs/featurescripts/fs-cli.md's "Configured Part Studios"). Each catalog offers its own belt types, most used first:

| Catalog | Belt type | Widths |
| --- | --- | --- |
| FRC | 5mm HTD | 9 mm, 15 mm |
| FRC | 3mm GT2 | 9 mm |
| FRC | RT25 | 1/2 in |
| FTC | 5mm HTD | 9 mm |
| FTC | 3mm HTD | 15 mm |
| FTC | 2mm GT2 | 6 mm |
| FTC | 3mm GT2 | 9 mm |

The widths are Robot belt's for each type (`robotBeltTables.ts`), so a belt fits the pulleys sold for it. Width shows
only for FRC's 5mm HTD. Teeth is every count whose pitch length is 120 to 650 mm (`teethRange`): from a loop around two
small pulleys to the largest ring that prints flat on a 256 mm bed. Back thickness is 1.2, 1.6, or 2 mm, from the land
between the teeth to the back: 3, 4, and 5 lines of a 0.4 mm nozzle. A real belt's back is thinner, but for 5mm HTD's
(1.73 mm), since its cords take the load; a printed belt has none. Each combination is a record: 1,425 for FRC and
2,181 for FTC.

Teeth is an integer input (`kind: "integer"` in `fs/src/cli/configured-studios.ts`): a List whose options each set the
parameter to a count.

The catalog is a fixed input, `PrintedBeltCatalog`, as the bearings' is. It's there for width: the width input is hidden
where the catalog prints a type in one width, and a hidden input keeps whatever it was set to before.

Print tolerance isn't an option: a slicer's XY compensation does that for every part alike.

`printedBelt`:

1. Maps the belt type to Robot belt's (`BELT_TYPES`) and resolves the width (`printedBeltWidth`): the one width the
   catalog prints the type in, else the width given. A type the catalog doesn't print takes any width, so the
   feature's own dialog builds any belt.
2. Works out the section (`printedBeltProfile`). The pitch circle is `teeth * pitch / 2π` round. The lands are
   `insideThickness` inside it, and the back `backThickness` outside the lands. Each tooth is a circle of
   `toothRadius`, centered `toothOffset` inside the pitch circle. A fillet of `toothFilletRadius` joins it to the land
   on each side: its center is inside the land circle and outside the tooth, tangent to both. It throws where the
   fillets of neighboring teeth would meet. The first tooth's points are found along X, then turned round the origin
   for each tooth, and each land ends at the next tooth's first point, so the loop closes exactly.
3. Sketches the back as a circle and the inside as one loop of arcs, four a tooth: fillet, tooth, fillet, and land.
   One sketch with no pattern or fillet operation builds the same in Onshape and in the evaluator, which has neither.
4. Extrudes the region between them (`qSketchRegion` with inner loops filtered out), half the width each way along Z.
5. Adds a mate connector at the origin along Z (`mateConnector`), deletes the sketch, and sets the part's name
   (`printedBeltName`), material and appearance.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there. A 325 tooth 2mm GT2 belt sketches 1,300 arcs, which may
  be slow to regenerate.
- The part's name formats its width and back thickness with FeatureScript's number formatting (`12.7`, `2`), as the
  evaluator does. Onshape's could differ from the records' names.
- The records are many: FRCDesignApp renders each configuration's thumbnail and STEP file. A configuration input of
  any count (an Onshape variable) would offer every count with a record per belt type, but part sets don't support one
  yet.
