# Custom pulley

## Summary

3D printed timing pulleys, generated for FRCDesignApp: `customPulley`, Robot pulley's teeth with flanges, a bore and
bosses, in one Part Studio whose configuration sets every parameter. Files: `customPulley.fs` (the feature),
`customPulleyTables.ts` (both catalogs, the generated enums in `customPulleyTables.gen.fs`, FRC's configuration, and
its manifest `customPulleys.gen.json`), and `ftcCustomPulleyTables.ts` (FTC's configuration and manifest,
`ftcCustomPulleys.gen.json`).

Unreleased. It's two part sets (`[parts.customPulleys]` and `[parts.ftcCustomPulleys]`, see
docs/featurescripts/parts.md), into FRCDesignLib's Pulleys & Belt Accessories (`frcdesignlib-pulleys`) and ConfigLib's
Pulleys & Sprockets (`configlib-pulleys`). Each studio, Custom Pulley (Custom), is built from its definition's
`STUDIOS`, never by hand.

The teeth are Robot pulley's (`released/belt/robotPulleyCommon.fs`), and the bore is `cutBores`' (`core/bore.fs`).

A pulley that can't be made says why, highlights the parameters at fault, and shows the pulley in blue with what's
wrong in red. FRCDesignApp shows all three in its insert menu.

## Strings

Its labels, descriptions and messages are in [customPulley.strings.txt](customPulley.strings.txt), which `fs gen`
writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Too few teeth for this belt type, add teeth. | The teeth have no profile even with no offset | Teeth; no bodies, as there's nothing to show | none |
| Profile offset is too large for this belt type's teeth. | The offset, either way, closes the grooves, their fillets, or the lands between them | Profile offset; the flanks of the teeth without it | Selected offset is too large, decrease the value. |
| Flanges are too narrow for their angle, widen them or reduce it. | A flange's inner face leans further than the flange is wide | Flange height, width and angle; how far they lean | none |
| Bore cuts into the teeth, shrink it or add teeth. | The bore's corners reach the grooves' bottoms, but not the outside of the teeth | The bore's size (and Bore offset, when it's over 0) and Teeth; the bore | none |
| Bore is bigger than the pulley, shrink it or add teeth. | They reach the outside of the teeth | The same | none |
| Bore offset is too large for this spline. | The spline's smallest arcs offset away | Bore offset; the bore without it | Selected offset is too large, decrease the value. |
| Bore chamfer is too big for the pulley. | The chamfer reaches the outside of an end (a flange, a boss, or the grooves' bottoms), or both ends' meet | Chamfer distance; the bore's edges | Failed to chamfer selections. |
| Unknown color, enter a hex code like 4DD188. | Color isn't a hex code or R, G, B (`parseColor`) | Color; the pulley, in blue | none |
| Bore leaves a thin wall under the teeth. | Warning: less than 1 mm (`THIN_WALL`) between the bore's corners and the grooves' bottoms | The bore's size and Teeth; the bore's faces | none |

`cutBores`' own `Failed to cut bore.`, `The bore is bigger than the part.` and `Failed to chamfer bore.` are for what
these checks miss. The tests' sweep of each input's extremes reaches none of them.

| Part | Name |
| --- | --- |
| Pulley | `<teeth>T <belt type> Pulley, <width> mm wide, <bore> (Custom)`: `24T 5mm HTD Pulley, 10 mm wide, hex bore (Custom)` |
| Record | The same without its teeth and width: `5mm HTD Pulley, hex bore (Custom)` |

A pulley with no bore leaves it out. Every pulley is the Custom vendor's and Onyx (`PLASTIC` in
`core/robotProperties.fs`), and has no part number.

## How it works

| Catalog | Belt types | Bore types | Default |
| --- | --- | --- | --- |
| FRC | 5mm HTD, 3mm GT2, RT25 | Hex, Round, SplineXS, SplineXL, MAXSpline | 24T 5mm HTD, 0.375 in hex |
| FTC | 5mm HTD, 3mm HTD, 2mm GT2, 3mm GT2 | Round, Hex | 24T 5mm HTD, 14 mm round |

Defaults and ranges are FRCDesignLib's and ConfigLib's custom pulleys', where they have the input. Lengths and angles
are typed in (`kind: "quantity"`), in inches for FRC and millimeters for FTC. The flanges' inputs show with Flanges on,
the bore's and bosses' with Bore on, Bore diameter and Hex width with their type, the chamfer's with a round or hex
bore, and each boss's with it on. The feature ignores what's hidden: Flanges off, Bore off, and a spline bore's chamfer.

FRCDesignApp shows the inputs from Flanges on in groups: Flanges, Bore, Front boss and Back boss, each headed by its
own checkbox.

A record is one belt type and bore type, or no bore, so it names every pulley of those: 18 for FRC and 12 for FTC.

Flange height is measured from the belt's pitch line, moved by Profile offset, as Robot pulley's is. The inner face's
slope starts there too.

`customPulley`:

1. Works out the teeth's profile (`getPulleyProfile`), and stops where they have none (`checkProfile`).
2. Extrudes the teeth, half the width each way along Z.
3. Adds the flanges (`addFlanges`): one profile revolved at the front, mirrored to the back, and unioned.
4. Adds the bore (`addBore`). Builds the bore's tool to measure how far out it reaches, checks that against the teeth,
   and deletes it. Adds the bosses, whose radius is the bore's reach plus their wall. Cuts the bore through everything,
   leaving off a chamfer that doesn't fit, so its error can show the edges it would be on. Then warns of a thin wall.
5. Adds a mate connector at the origin along Z (`mateConnector`), and sets the name, vendor, material and appearance.

Sizes are checked before the operation they'd break, so each error can say which input to change.

`addBore` has one `try`, around building the bore's tool: a spline offset past what its arcs take fails to sketch. It
reports that as Bore offset's error, showing the bore without the offset. It isn't a fallback: the feature fails.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there. Highlighted parameters, error entities and debug entities
  are as std documents them.
- `fs build` writes the typed lengths and angles, and conditions on a checkbox, in shapes never yet written
  (docs/ONSHAPE.md, "Configurations").
- The library's custom pulleys offer bores this doesn't, as the repo has no geometry for them: hex inserts (TTB, WCP),
  SplineXS inserts, a 20DP gear insert and Falcon's spline. ConfigLib's also have hub and D bores, bearing and hub
  recesses, tooth text, 5mm GT2, wheel hubs and stub rollers.
- A spline bore has no chamfer, though Onshape could make one: the app's renderer can't.
- The first build of a 300 tooth pulley takes about 15 seconds in the app's renderer. 60 teeth take about 1.
