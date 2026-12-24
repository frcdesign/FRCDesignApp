# Bushings

## Summary

FRCDesign's library bushings, generated for FRCDesignApp: `libraryBushing`, flanged, sleeve, thrust, and drill bushings, and the
two REV's V-groove bearings turn on, built in one Part Studio whose configuration sets every parameter, in place of
FRCDesign's hand-made Flanged Bushing, Thrust Bushing, Drill Bushing (WCP and TTB) and Specialty Bushing. Files: `bushings.fs` (the feature), `bushingTables.ts` (the catalog: the enums and data in
`bushingTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `bushings.gen.json`), and `vendor/`
(FRCDesign's records, refreshed by `npx tsx featurescripts/bushings/bushingTables.ts fetch`, McMaster-Carr's tables,
and the vendors' models and drawings).

It's a part set (`[parts.bushings]`, see docs/featurescripts/parts.md), released into FRCDesignLib's bearings and
bushings document, its Part Studio, Bushing, built from its definition's `STUDIOS`, never by hand. Robot
bushing chooses from it and declares its bushings for Auto Assembly (`featurescripts/released/bushing/`).

## Strings

Its labels, descriptions and messages are in [bushings.strings.txt](bushings.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of bushing, change the type. | The vendor makes no bushing of this type | Type | none |
| Selected vendor does not make this bushing with this bore, change the bore. | The vendor makes none with this bore | Bore | none |
| Selected vendor does not make this bushing in this size, change the size. | The vendor makes none of this bore in this size | Size | none |
| Selected vendor does not make this bushing in this material, change the material. | The vendor makes none of this bore and size in this material | Material | none |
| Selected vendor does not make this bushing, change the dimensions. | The vendor makes none of these dimensions in this bore, size, and material | Dimensions | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Flanged | `<size> <bore> Flanged <material> Bushing (<OD> OD x <width>)`: `1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.313 in)`, `3/8 in Round Flanged Bronze Bushing (0.5 in hex OD x 0.313 in)`, `3/4 in Round Flanged Bronze Bushing (1 in OD x 0.563 in (1.125 in OD step))` |
| Sleeve | `1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)` |
| Thrust | `1/4 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)` |
| Drill | `0.159 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)` |
| Concentric, eccentric | `0.257 in Round Aluminum Concentric Bushing (0.375 in OD x 0.812 in)` |

| Material | Whose | Color |
| --- | --- | --- |
| Bronze: SAE 841, oil-impregnated | WCP, ThriftyBot, REV, McMaster-Carr | Machined brass yellow |
| Nylon: Nylon 6/6 | ThriftyBot, McMaster-Carr | Black; McMaster-Carr's plain nylon (6389K) white |
| Plastic: WCP's drawing says only Printed (SLS); its density is what WCP's listed weights give | WCP | Black |
| Acetal | AndyMark's am-5021 | Black |
| Iron-copper: SAE 863, its density from AndyMark's listed weight | AndyMark's am-1725 | Uncoated steel |
| Steel | AndyMark's am-0603, the drill bushings | Steel grey |
| Aluminum: 6061 | REV-21-1030, REV-21-1029 | Medium grey |

Each has its vendor as its Vendor and its part number, and its link as its description; Generic has none.

## How it works

The configuration asks Vendor, then Type (Flanged, Sleeve, Thrust, Drill, Concentric, or Eccentric), Bore (Rounded hex or Round), Size (1/2 in and
3/8 in, then the rest from smallest), Material, and Dimensions (outer diameter by overall width), each laid out by
`LookupTable` (see docs/featurescripts/fs-cli.md's "Configured Part Studios") as the bearings' are: an input shows only
where more than one of its options is made with the choices before it. A configuration saved before Type was asked takes
its default, Flanged, which is what it made. The dialog is a flat list of the same enums, with no conditions.

| Vendor | What | From |
| --- | --- | --- |
| WCP, ThriftyBot, REV | Bronze and nylon flanged, WCP-0567's 1/2 in hex outside and REV-21-2396's step among them | FRCDesign's records (`parse`), each flange from the vendor's model or drawing (`FLANGES`) |
| WCP | 18 printed flanged ones, 9 with a 1 in or 1.125 in hex outside | WCP's Plastic Bushings drawing, 2026-11-12 (`WCP_PLASTIC`) |
| AndyMark | am-5021, am-1725, am-0603 | Its drawings and store (`ANDYMARK`) |
| WCP, ThriftyBot | Drill bushings: WCP-0320 to WCP-0322, TTB-0016 | Their STEP files (`SPECIALTY`) |
| REV | REV-21-1030, concentric, and REV-21-1029, its bore 0.04 in off its axis, for its V-groove bearings | Its STEP files (`SPECIALTY`) |
| McMaster-Carr | Bronze and nylon flanged, bronze sleeve, and bronze thrust, 3/16 to 1 in, up to 1 in long; metric bronze thrust, 5 to 12 mm | Its tables, transcribed on 2026-12-23 (`vendor/mcmaster-bushings.json`) |

Where only their flanges tell two of McMaster-Carr's apart, the cheapest is offered. Generic makes every bushing a
vendor does. Those used 100 times a year or more (`COMMON`) go under Common in FRCDesignApp's list.

Not offered:

- VEX's, which it no longer sells.
- AndyMark's am-1371, am-2333, am-0253, am-1349, am-3335, and am-1289, tagged Discontinued; am-1490, whose page gives two
  outer diameters and no flange; am-1779, whose page gives no material; and am-3866's steel bushing, with no outer diameter.
- REV's Through Bore Bearings (REV-41-1326 and REV-41-1329), acetal bushings for FTC: this set is FRC's.

`libraryBushing`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Revolves its half section (`bushingProfile`, in `PROFILE_PLANE`) a full turn about Z: a flanged one's flange above
   the origin and its body, with any step, below; a sleeve below; a thrust bushing, which lies on a face, above. A hex
   outside is extruded under its flange and joined to it (`addHex`), its corners rounded to the flange's diameter
   where they'd pass it (WCP's 1.125 in hexes), and a concentric or eccentric bushing's hex is extruded above its body.
3. Cuts the bore through with the bearings' `cutBore`: a circle, or a hexagon across its flats rounded to 13.75 mm for
   1/2 in, 10.25 mm for 3/8 in (`BUSHING_BORES`), as Robot shaft rounds its shafts. An
   eccentric one's is cut off its axis, along X; its connectors stay on its axis, the bearing's.
4. Adds its mate connectors on the axis, each pointing out of the part it's on, as the bearings' do: where it seats, the
   flange's underside at the origin pointing up (`mateConnector`); its flange's top, pointing up (`topMateConnector`);
   and its bottom, pointing down (`bottomMateConnector`). A sleeve's top is where it seats, so it has no top connector: its
   records name `mateConnector` as theirs. Then it deletes the sketches and sets the part's properties
   (the bearings' `setBearingProperties`).

Bores are their shafts' nominal sizes, with no clearance, as the vendors' models have them.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- WCP's drawing shows its 1.125 in hexes sharp, past their 1.25 in flanges; they're built with those corners rounded.
- FRCDesign's Thrust Bushing gives some sizes another size's part number (5906K515 for 5/8 x 1 1/2 in, which McMaster-Carr
  lists as 5/8 x 1 in): these are McMaster-Carr's own.
- FRCDesign names ThriftyBot's 3/8 in rounded hex bushing 0.333 in wide in its record, and 0.375 in in its option;
  TTB-0266's model is 0.375 in, as built.
- TTB-0268 to TTB-0270 measure 1.124 in OD in their models; they're built 1.125 in, as FRCDesign and ThriftyBot list them.
