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

The teeth, standard widths and flange sizes are Robot pulley's (`released/belt/robotPulleyCommon.fs`), as is what
builds and checks the flanges (`released/belt/pulleyFlange.fs`). The bore is `cutBores`' (`core/bore.fs`), with its fits
(`core/fit.fs`).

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
| Bore cuts into the teeth, shrink it or add teeth. | The bore's corners reach the grooves' bottoms, but not the outside of the teeth | The bore's size, or its type where that sets it (and Clearance, with a Custom fit over 0), and Teeth; the bore | none |
| Bore is bigger than the pulley, shrink it or add teeth. | They reach the outside of the teeth | The same | none |
| Clearance is too large for this spline. | The spline's smallest arcs offset away | Clearance; the bore without it | Selected offset is too large, decrease the value. |
| Bore chamfer is too big for the pulley. | The chamfer reaches the outside of an end (a flange, a boss, or the grooves' bottoms), or both ends' meet | Chamfer distance; the bore's edges | Failed to chamfer selections. |
| Unknown color, enter a hex code like 4DD188. | Color isn't a hex code or R, G, B (`parseColor`) | Color; the pulley, in blue | none |
| Bore leaves a thin wall under the teeth. | Warning: less than 1 mm (`THIN_WALL`) between the bore's corners and the grooves' bottoms | The bore's size and Teeth; the bore's faces | none |

`cutBores`' own `Failed to cut bore.`, `The bore is bigger than the part.` and `Failed to chamfer bore.` are for what
these checks miss. The tests' sweep of each input's extremes reaches none of them.

| Part | Name |
| --- | --- |
| Pulley | `<teeth>T <belt type> Pulley, <width> mm wide, <bore> (Custom)`: `24T 5mm HTD Pulley, 11.11 mm wide, 3/8 in. hex bore (Custom)` |
| Record | The same without its teeth and width: `5mm HTD Pulley, 3/8 in. hex bore (Custom)` |

A pulley with no bore leaves it out. Every pulley is the Custom vendor's and Onyx (`PLASTIC` in
`core/robotProperties.fs`), and has no part number.

## How it works

| Catalog | Belt types | Bore types | Default |
| --- | --- | --- | --- |
| FRC | 5mm HTD, 3mm GT2, RT25 | 1/2 in. hex, 3/8 in. hex, SplineXS, SplineXL, MAXSpline, Round, Custom hex | 24T 5mm HTD, 3/8 in. hex |
| FTC | 5mm HTD, 3mm HTD, 2mm GT2, 3mm GT2 | Round, Custom hex | 24T 5mm HTD, 14 mm round |

Belt width offers each type's belts, as Robot pulley's lookup table does, and sets the width between the flanges;
Custom shows Width. Flange size offers Robot pulley's three, in inches for FRC and millimeters for FTC, sloped at 45
degrees; Custom shows the flange's height, width and angle.

Fit shows for the bores which are a shaft's size (the standard hexes and splines). A bore whose size is typed in is cut
at that size. Bore type is one list, as Onshape shows a typed input by one condition, so Clearance couldn't show for both a
hex's size and a spline's type. FTC's bores are all typed in, so its fit is fixed at None.

The other ranges and defaults are FRCDesignLib's and ConfigLib's custom pulleys', where they have the input. Lengths and
angles are typed in (`kind: "quantity"`), in inches for FRC and millimeters for FTC. The feature ignores what's hidden:
Flanges off, Bore off, and a spline bore's chamfer.

FRCDesignApp shows the inputs from Flanges on in groups: Flanges, Bore, Entrance chamfer, Front boss and Back boss, each
headed by its own checkbox. All but Flanges show with Bore on, and Entrance chamfer with a round or hex one.

A record is one belt type and bore type, or no bore, so it names every pulley of those: 24 for FRC and 12 for FTC.

Flange height is measured from the belt's pitch line, moved by Profile offset, as Robot pulley's is. The inner face's
slope starts there too.

`customPulley`:

1. Works out the teeth's profile (`getPulleyProfile`), and stops where they have none (`checkProfile`).
2. Extrudes the teeth, half the width each way along Z.
3. Adds the flanges (`addPulleyFlanges`): one profile revolved at the front, mirrored to the back, and unioned.
4. Adds the bore (`addBore`). Builds the bore's tool to measure how far out it reaches, checks that against the teeth,
   and deletes it. Adds the bosses, whose radius is the bore's reach plus their wall. Cuts the bore through everything,
   leaving off a chamfer that doesn't fit, so its error can show the edges it would be on. Then warns of a thin wall.
5. Adds a mate connector at the origin along Z (`mateConnector`), and sets the name, vendor, material and appearance.

Sizes are checked before the operation they'd break, so each error can say which input to change.

`addBore` has one `try`, around building the bore's tool: a spline with more clearance than its arcs take fails to
sketch. It reports that as Clearance's error, showing the bore without it. It isn't a fallback: the feature fails.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there. Highlighted parameters, error entities and debug entities
  are as std documents them.
- `fs build` writes the typed lengths and angles, and conditions on a checkbox, in shapes never yet written
  (docs/ONSHAPE.md, "Configurations").
- The library's custom pulleys offer bores this doesn't, as the repo has no geometry for them: hex inserts (TTB, WCP),
  SplineXS inserts, a 20DP gear insert and Falcon's spline. ConfigLib's also have hub and D bores, bearing and hub
  recesses, tooth text, 5mm GT2, wheel hubs and stub rollers.
- A spline bore has no chamfer, though Onshape could make one: the app's renderer can't.
- A SplineXS bore with a Custom fit takes about 10 seconds in the app's renderer, as its faces are offset. Its standard
  fits are sketched, and take about 1.
- The first build of a 300 tooth pulley takes about 15 seconds in the app's renderer. 60 teeth take about 1.
