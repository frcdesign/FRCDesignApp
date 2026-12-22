# Printed belt

## Summary

3D printed timing belts, generated for FRCDesignApp: `printedBelt`, a closed loop of belt with Robot belt's teeth,
built flat in one Part Studio whose configuration sets every parameter. Files: `printedBelt.fs` (the feature),
`printedBeltTables.ts` (FRC's catalog and the generated enums and widths in `printedBeltTables.gen.fs`, the
Part Studio's configuration, and FRCDesign's manifest `printedBelts.gen.json`), and `ftcPrintedBeltTables.ts` (FTC's
configuration and manifest, `ftcPrintedBelts.gen.json`).

Unreleased. It's two part sets (`[parts.printedBelts]` and `[parts.ftcPrintedBelts]`, see docs/featurescripts/parts.md),
released beside the pulleys: into FRCDesignLib's Pulleys & Belt Accessories (`frcdesignlib-pulleys`) and ConfigLib's
Pulleys & Sprockets (`configlib-pulleys`). Each studio, Printed Belt (Custom), is built from its definition's
`STUDIOS`, never by hand.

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
| Unknown color, enter a hex code like 4DD188. (error) | Color isn't a hex code or R, G, B (`parseColor`) | Color | none |

The configuration takes 10 teeth and up, so 3mm GT2 shows this at 10 and 11 teeth; every other type builds from 10.

| Part | Name |
| --- | --- |
| Printed belt | `<teeth>T <belt type> Printed Belt, <width> mm wide, <back thickness> mm back (Custom)`: `60T 5mm HTD Printed Belt, 9 mm wide, 2.8 mm back (Custom)` |
| Record | The same without its teeth: `5mm HTD Printed Belt, 9 mm wide, 2.8 mm back (Custom)` |

Every belt is the Custom vendor's (`PRINTED_BELT_VENDOR`), set as its Vendor property and in its records. It's TPU 95A
(`TPU` in `core/robotProperties.fs`), and has no part number.

## How it works

The configuration asks Belt type, Width, Teeth, Back thickness and Color. Belt type, Width and Back thickness are laid
out by `LookupTable` (see docs/featurescripts/fs-cli.md's "Configured Part Studios"). Each catalog offers its own belt
types, most used first:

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
only for FRC's 5mm HTD.

Teeth is typed in, any whole number from 10 to 500: a configuration variable (`kind: "variable"`), which the feature's
parameter reads as `#teeth`.

Back thickness runs from the land between the teeth to the back. It's Thin, Standard (the default) or Thick
(`PrintedBeltBack`), and the belt type decides how thick each is (`PRINTED_BELT_BACKS`). The part's name gives it in
millimeters.

| Belt type | Molded back | Thin | Standard | Thick |
| --- | --- | --- | --- | --- |
| 2mm GT2 | 0.63 mm | 1.2 mm | 1.6 mm | 2 mm |
| 3mm GT2 | 1.19 mm | 1.6 mm | 2 mm | 2.4 mm |
| 3mm HTD | 1.08 mm | 1.6 mm | 2 mm | 2.4 mm |
| RT25 | 1.27 mm | 2 mm | 2.4 mm | 2.8 mm |
| 5mm HTD | 1.73 mm | 2.4 mm | 2.8 mm | 3.2 mm |

Each is a multiple of a 0.4 mm nozzle's line. Thin is the first at least 0.4 mm thicker than the molded belt's back
(Robot belt's `insideThickness` plus `outsideThickness`), and 3 lines at least: a printed belt has no cords to take the
load. Standard and Thick are a line and two thicker.

Color is typed in as text, `4DD188` (printed green) by default: a configuration variable (`kind: "text"`), which the
feature's `isAnything` parameter reads as `#color`. The feature reads it with `parseColor` (`color/colors.fs`): a
hex code, with or without its `#` and with an optional opacity, or red, green and blue from 0 to 255 and an optional
opacity from 0 to 1. The default is `PRINTED_GREEN`'s, from `color/colorTables.ts`. FRCDesign offers a color picker
with the preset colors as swatches, opacity included (docs/architecture/configurations.md), and sends a hex code.

A record is one belt type, width and back thickness, with no teeth or color, so it names every belt of those: 12 for
FRC and 12 for FTC. FRCDesign never indexes a parameter named Color, and keys a thumbnail by it but not a name.

The catalog is a fixed input, `PrintedBeltCatalog`, as the bearings' is. It's there for width: the width input is hidden
where the catalog prints a type in one width, and a hidden input keeps whatever it was set to before.

Print tolerance isn't an option: a slicer's XY compensation does that for every part alike. Material isn't either: no
belt or pulley in FRCDesignLib or ConfigLib offers one, and TPU is what belts print in.

`printedBelt`:

1. Maps the belt type to Robot belt's (`BELT_TYPES`) and resolves the width (`printedBeltWidth`): the one width the
   catalog prints the type in, else the width given. A type the catalog doesn't print takes any width, so the
   feature's own dialog builds any belt. Looks up the back's thickness for the type (`PRINTED_BELT_BACKS`).
2. Works out the section (`printedBeltProfile`). The pitch circle is `teeth * pitch / 2π` round. The lands are
   `insideThickness` inside it, and the back that thickness outside the lands. Each tooth is a circle of
   `toothRadius`, centered `toothOffset` inside the pitch circle. A fillet of `toothFilletRadius` joins it to the land
   on each side: its center is inside the land circle and outside the tooth, tangent to both. It throws where the
   fillets of neighboring teeth would meet. The first tooth's points are found along X, then turned round the origin
   for each tooth, and each land ends at the next tooth's first point, so the loop closes exactly.
3. Sketches the back as a circle and the inside as one loop of arcs, four a tooth: fillet, tooth, fillet, and land.
   One sketch with no pattern or fillet operation builds the same in Onshape and in the evaluator, which has neither.
4. Extrudes the region between them (`qSketchRegion` with inner loops filtered out), half the width each way along Z.
5. Adds a mate connector at the origin along Z (`mateConnector`), deletes the sketch, and sets the part's name
   (`printedBeltName`), vendor, material and appearance.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there. A 500 tooth belt sketches 2,000 arcs, which may be slow
  to regenerate.
- `fs build` writes the Teeth and Color variables in shapes read from ConfigLib's pulleys, never yet written, and
  Color's `#color` assumes a Text input is a variable an expression reads (docs/ONSHAPE.md, "Configurations").
- The part's name formats its width and back thickness with FeatureScript's number formatting (`12.7`, `2`), as the
  evaluator does. Onshape's could differ from the records' names.
