# Bearings

## Summary

FRCDesign's library bearings, generated for FRCDesignApp: `libraryBearing`, built in one Part Studio whose
configuration sets every parameter, in place of FRCDesign's hand-made Flanged Radial Bearing, Radial Bearing, Thrust
Bearing, X-Contact Bearing, Needle Roller Bearing, V-Groove Bearing and Linear Bearing, and of
ConfigLib's goBILDA Radial Bearing and V-Groove Bearing for FTC. Files: `bearings.fs` (the feature), `bearingTables.ts` (the catalog, read
from FRCDesign's two bearings in `vendor/frcdesign-bearings.json` and refreshed by `npx tsx
featurescripts/bearings/bearingTables.ts fetch`, and FTC's vendors' bearings: the enums and data in
`bearingTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `bearings.gen.json`). `vendor/` holds
the vendors' STEP files and drawings (AndyMark's, REV's, and goBILDA's) and AndyMark's listed specifications, which the
flanges and bores are measured from.

FTC's bearings are the same feature and tables, offered by a Part Studio of their own, a second part set
(`[parts.ftcBearings]`), which `ftcBearingTables.ts` configures from `bearingTables.ts`'s `FTC` catalog, writing
its manifest, `ftcBearings.gen.json`, and released into ConfigLib's shafts document. They're goBILDA's (the only bearings in
ConfigLib), REV's from its FTC catalog, and AndyMark's its store tags for FTC. Each set's studio offers its own
vendors' bearings alone.

Unreleased. They're part sets (`[parts.bearings]` and `[parts.ftcBearings]`, see docs/featurescripts/parts.md), not
released to the frontend document: each Part Studio is built from its definition's `STUDIOS`, never by hand. FRC's set
has two, Bearing and Thrust Bearing (below), FTC's one, Bearing.

Each Part Studio fixes the feature's Catalog (FRC, FRC thrust, or FTC) to its own. The feature looks its bearing
up in that catalog's alone (`catalogBearings`, by each bearing's `catalogs` in `BEARINGS`). A configuration hides an
input where its studio makes one option, and the feature resolves it to that one, which it couldn't from every
studio's bearings, where another studio can make more there.

FRC's is released into FRCDesignLib's bearings and bushings document, FTC's into ConfigLib's shafts document.

## Strings

Its labels, descriptions and messages are in [bearings.strings.txt](bearings.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of bearing, change the type. | The vendor makes no bearing of this type | Type | none |
| Selected vendor does not make this bearing with this bore, change the bore. | The vendor makes none of this type with this bore | Bore | none |
| Selected vendor does not make this bearing in this size, change the size. | The vendor makes none of this type and bore in this size | Size | none |
| Selected vendor does not make this bearing, change the dimensions. | The vendor makes none of these dimensions in this type, bore, and size | Dimensions | none |
| Selected vendor does not make this bearing with this seal, change the seal. | The vendor makes these dimensions with another seal alone | Seal | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Bearing | `<size> <bore> <type> Bearing (<OD> OD x <width>)`, with any seal but shields after its dimensions: `1/2 in Rounded Hex Flanged Bearing (1.125 in OD x 0.313 in)`, `3/8 in Round Radial Bearing (0.875 in OD x 0.281 in, Sealed)`, `8 mm Round Flanged Bearing (16 mm OD x 5 mm)`, `8 mm REX Flanged Bearing (14 mm OD x 5 mm)`, `8 mm Round Thrust Ball Bearing (16 mm OD x 5 mm)`, `5/16 in Round Thrust Needle Roller Bearing (0.75 in OD x 0.078 in)`, `3 1/2 in Round X-Contact Bearing (4 in OD x 0.25 in, Sealed)`, `3/4 in Round Needle Roller Bearing (1 in OD x 0.375 in)`, `4 mm Round V-Groove Bearing (13 mm OD x 6 mm)`, `1/2 in Round Linear Bearing (0.875 in OD x 1.25 in)`; R166ZZEE's dimensions are `0.375 in OD x 0.156 in (extended inner race)` |

Every ball bearing has the same colors, whatever its vendor's model has or it's made of: its races in the standards' steel grey
(#B3B3B3), with bearing recess (#CAC1A4) shields or black seals between them. Each is steel, but some of McMaster-Carr's, which are 440C stainless.
Each has its vendor
as its Vendor, its part number, and its link as its description, where the vendor has them; Generic has no vendor or
link, and its part number is the bearing's designation (`FR8ZZ-HexHD`) where FRCDesign gives one.

## How it works

Each set's flanged and radial bearings are all in one Part Studio, so a size is found in one place however rarely it's used.
FRCDesignApp's list groups each studio's bearings by size and bore. A group holding one of the bearings used most
(`FRC_COMMON`: 1,000 uses a year or more; `FTC_COMMON`: ConfigLib's two 8 x 14 x 5 mm flanged ones) goes under Common,
which each of their records says (`common`), as each says what its configuration hides (`locked`).

Thrust bearings, which take a load along a shaft, are a studio of their own, Thrust Bearing, and in FTC's Bearing. A thrust
ball bearing is sold with its two washers, and built with them, as one part: WCP-0040, goBILDA's 1613 series, and
McMaster-Carr's 6655K and 7806K. A thrust needle roller bearing is its cage alone, as its washers are sold separately:
AndyMark's am-2345 and McMaster-Carr's 5909K. Neither is in Robot bearing's list, as neither sits in a bore. WCP's and
AndyMark's sizes are from their stores.

X-contact, needle roller, V-groove, and linear bearings are in the same studio as the flanged and radial ones (`FRC_ROWS`, and
`GOBILDA_MOTION` for FTC). An X-contact bearing is built as a radial one is. The others aren't two plain races, so each
has a section of its own (`SECTIONS`), measured from its vendor's STEP file: a needle roller bearing's rollers inside its
shell, a V-groove bearing's groove, and a linear bearing's seals and retaining ring grooves. Their sizes are from their
vendors' stores. Robot bearing offers none of the four, only flanged and radial ones.

Each configuration asks Vendor, then Type (Flanged, Radial, X-contact, Needle roller, V-groove, Linear, Thrust ball, or Thrust needle roller), Bore (Hex, Rounded hex, Round, or REX), Size
(1/2 in and 3/8 in, then the rest from smallest), Dimensions (outer diameter by width), and Seal (Shielded, Sealed,
or Open), each laid out by `LookupTable` (see docs/featurescripts/fs-cli.md's "Configured Part Studios"): an
input shows only where the vendor makes more than one of its options with the choices before it, so Dimensions shows
only where a size comes in more than one, and Seal only where those dimensions come both shielded and sealed. An open
bearing is narrower than its shielded one (FR6 is 0.219 in wide, FR6ZZ 0.281 in), so it's chosen by its dimensions and
its Seal is hidden. The dialog is a flat list of the same enums, with no conditions.

What FRC's vendors make comes from FRCDesign's records, by each record's Dimensions option, which names its bore, outer
diameter, width, and seal (its record names disagree with it in places, such as WCP-2058's width), but for parts their
vendors no longer sell (`DISCONTINUED`): those AndyMark's store tags Discontinued, WCP-0782 and 217-5830, which WCP's
store no longer lists, and every VEX bearing, since VEX sells none. Generic makes every bearing any of them does, and
every standard one FRCDesign's Generic records name by its designation, so a standard bearing only a discontinued part
was (1621ZZ, say) is still Generic's. A Generic record with no designation is a vendor's own bearing (a rounded hex,
say), Generic's only while some vendor sells it: VEX's ThunderSquare bearing and the 3/4 in flanged bearing WCP and VEX
sold are gone. FRCDesign has F126ZZ 8 mm
wide; it's 4 mm (am-3377's model).

McMaster-Carr's bearings come from `vendor/mcmaster-bearings.json`, transcribed from its tables by hand, since its pages
refuse automated reads: its flanged steel bearings with 5, 6, and 8 mm bores (5 mm clears a #10 screw), shielded and
open, each with its flange; its open radial R3, R4, R6, R8, 635, 608, 6805,
and 6806; its 5 and 7 mm radial bearings, shielded, sealed, and open; and its shielded radial bearings in the sizes the
catalog's other vendors sell (R3, R4, R4A, R6, R8, 608, 6000, 6001, 6702, 6703, 6801 to 6803, 6805 to 6807, and
6902). Where it sells a bearing more than one way (steel or 440C stainless, or another ABEC rating), the cheapest is
offered, and is steel or stainless as that one is. One costing more than $20 (`MCMASTER_MAX_PRICE`) is offered only
where another vendor sells the same bearing (its 6703, 6806 flanged, and 6807, as WCP, REV, and ThriftyBot do): a size
no one else sells at that price is one teams don't buy, so its flanged 6805 and its sealed 607 aren't
offered. Nor are its bearings with no ABEC rating, rated to 5,000 rpm at most, or its 316 stainless ones, to 2,300 rpm. Each joins both sets' catalogs, FTC's its metric ones alone. A flange only McMaster-Carr's table gives is
Generic's too, as Generic offers every bearing a vendor does.

FTC's are goBILDA's flanged and radial ball bearings (from its store and STEP files), REV's 8 x 12 x 3.5 mm flanged
bearing, and AndyMark's bearings its store tags for FTC (All FTC Parts, and its Robits line): MF115ZZ, F126ZZ, F6702ZZ, 695ZZ, and
its 3/8 in hex sealed flanged bearing. Both vendors' pulley bearings (REV-41-1368, am-4836) are V-grooved, and REV's Through Bore
Bearings are acetal bushings, so none is offered: bushings are a part of their own.

The defaults are what's inserted most: from FRCDesign's library, Generic's 1/2 in rounded hex flanged bearing, 1.125 in
OD x 0.313 in, shielded; from ConfigLib, goBILDA's 8 mm round flanged bearing, 14 mm OD x 5 mm. FTC's vendors are
goBILDA, REV, AndyMark, then McMaster-Carr. goBILDA names only its 12 mm radial bearing sealed, and the rest are taken as shielded.

Flanges are each vendor's where its model or drawing has them (`VENDOR_FLANGES`), and otherwise by size and dimensions
(`FLANGES`): REV's drawings, AndyMark's specifications, goBILDA's, WCP's, Swyft's, and ThriftyBot's STEP files, or the
designation's standard. None is assumed.

`libraryBearing`:

1. Resolves each choice with `resolveChoices`: a hidden input keeps whatever it was last set to, so it stands for the
   one option made there. Anything else not made is an error.
2. Revolves the bearing's half section (`bearingProfile`, in `PROFILE_PLANE`) a full turn about Z: a solid from the
   axis, with the shields between its races recessed a sixteenth of its width from each face. Each race is 0.3 of the
   way from the bore's corners (`boreRadius`) to the outer diameter, as REV's and AndyMark's models have them. A
   flanged bearing's flange is above the origin and the rest below it, so the origin is the flange's underside; a
   radial, X-contact, needle roller, V-groove, or linear bearing is below the origin, its top face there. R166ZZEE's inner race (0.156 in) stands out of both faces of
   its outer race (0.125 in).
   A bearing with a section of its own is revolved around its bore (`sectionProfile`): its table gives the half above its
   middle, which is the same below.
   A thrust bearing is above the origin, its bottom face there, as it lies on a face: its section (`thrustProfile`)
   is around its bore, a ball one's cage recessed between its washers, each 0.26 of its width, as goBILDA's models have
   them, and a needle roller one's rims recessed from its rollers. Their cage or rollers are bearing recess.
3. Cuts the bore through (`cutBore`), but for the sections already around it: a circle, or a hexagon across its flats, with a round of `diameter` where its
   corners are rounded (13.75 mm for a 1/2 in rounded hex, 10.25 mm for 3/8 in, as Robot shaft rounds its shafts); the
   bore is the sketch region around the axis. goBILDA's 8 mm REX bore
   is a 7 mm hex with sharp corners, as its STEP file has it.
4. Adds its mate connectors on the axis, each pointing out of the part it's on: where it seats, at the origin pointing
   up (`id + "mateConnector"`); a flanged bearing's top, on its flange's top face, pointing up
   (`id + "topMateConnector"`); and its bottom, on its bottom face, pointing down (`id + "bottomMateConnector"`). What's
   stacked on its shaft (a spacer, a collar, another bearing) sits against these. An unflanged bearing's top is where it
   seats, so it makes no top connector: its records in the manifest name `mateConnector` as their `topMateConnector`,
   in place of the studio's (see docs/featurescripts/parts.md). Then it deletes the sketches, sets the part's properties
   (`setBearingProperties`), and colors a shielded bearing's shields and a sealed one's seals.

Bores are their shafts' nominal sizes, with no clearance, as the vendors' models have them. Balls aren't modeled: the
parts are for fit and clearance.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- AndyMark's FR82RS model (am-4465) is 0.375 in wide; AndyMark lists it, and FRCDesign has it, 0.313 in, as built.
- No vendor's model gives a needle roller cage's rims, so their width is assumed (`NEEDLE_RIM_FRACTION`); its overall
  size is as listed.
- FRCDesign has TTB-0081 0.375 in wide; its model and ThriftyBot's store have it 0.5 in, as built.
- goBILDA's 1612 series is built as plain sleeves in its listed sizes, with no seals; its models are up to 0.16 mm shorter.
- goBILDA lists 1613-0516-0008 15.5 mm OD, as built; its model's washers are 15.72 mm.
- goBILDA's 12 x 32 x 10 mm flanged bearing (1601-1032-0012) narrows between its body and its 2.3 mm flange in its STEP
  file, and the vendors' 1.125 in OD flanged bearings are undercut under their flanges; both are built as a plain step.
- McMaster-Carr's shielded radial bearings are transcribed for 5 and 7 mm bores and the sizes the other vendors sell;
  its other sizes (3 and 4 mm bores, its 6200 and 6300 series, R10 and up) aren't offered.
- ThriftyBot's, Swyft's, and SDS's availability is unchecked: only AndyMark's, WCP's, REV's, and goBILDA's stores
  were checked for discontinued parts.
- FRCDesignApp reads no part set's manifest yet, so nothing there uses `bearings.gen.json`.
