# Fasteners

## Summary

FRCDesign's library fasteners, generated for FRCDesignApp, which inserts them from the library and into assemblies: `fastenerScrew`,
`fastenerWasher`, `fastenerNut`, and `fastenerRivet`, each built in a Part Studio of its own whose configuration sets every
parameter. Files: `fasteners.fs` (the features), `fastenerTables.ts` (the catalog, from FRCDesign's Fasteners
group in `vendor/frcdesign-fasteners.json`, read from FRCDesign's public API, with WCP's and AndyMark's screws from
their stores in `vendor/stores.json`, and FRCDesign's rivets in `vendor/frcdesign-rivets.json`, all refreshed by `npx tsx featurescripts/fasteners/fastenerTables.ts
fetch`: the enums and data in `fastenerTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest
`fasteners.gen.json`). The hole scan FRCDesignApp evaluates in the Part Studios of the parts it fastens lives in
FRCDesignApp, beside the code that reads its answer.

FTC's metric fasteners (M3 and M4, from McMaster-Carr, goBILDA, REV, and AndyMark; see docs/featurescripts/ftc-fasteners.md) are the
same features and tables, offered by Part Studios of their own: a second part set (`[parts.ftcFasteners]`),
which `ftcFastenerTables.ts` configures from `fastenerTables.ts`'s `FTC` catalog, writing its manifest,
`ftcFasteners.gen.json`, and released into ConfigLib's document. Each set's studios offer its own sizes alone, so FRC's
offer what they did before FTC's. Rivets are FRC's alone: FTC's set has no Rivet studio.

`fastenerRetainer` (e-clips and retaining rings) is released beside the shafts it goes on, not the fasteners: its Part
Studio, Retention ring, is two more part sets. `[parts.retainers]` is FRC's, configured by `retainerTables.ts`,
writing `retainers.gen.json`, and released into FRCDesignLib's shafts document. `[parts.ftcRetainers]` is FTC's,
configured by `ftcRetainerTables.ts`, writing `ftcRetainers.gen.json`, and released into ConfigLib's shafts document.
`fastenerTables.ts`'s `FASTENER_KINDS` and `RETAINER_KINDS` say which studios each kind of set releases.

Unreleased. It's a part set (`[parts.fasteners]`, see docs/featurescripts/parts.md), not released to the frontend document:
its Part Studios (Screw, Washer, Nut, and Rivet) are built from `fastenerTables.ts`'s `STUDIOS`, never by hand. `fs build
fasteners` builds them in the backend document as `Screw (TEST)` and so on, to try a change, and `fs release fasteners`
releases them into its frontend, FRCDesignLib's Fasteners document, recording where they are in
`fastenerTables.studios.json`, which the manifest's locations come from.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `fastenerScrew` | Screw | A standard screw from FRCDesign's library, seated at the origin. |
| `fastenerWasher` | Washer | A washer from FRCDesign's library, from the origin up. |
| `fastenerNut` | Nut | A nut from FRCDesign's library, seated at the origin. |
| `fastenerRivet` | Rivet | A blind rivet from FRCDesign's library, seated at the origin. |
| `fastenerRetainer` | Retention ring | An e-clip or retaining ring from FRCDesign's library, from the origin up. |

Each description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this screw in this finish, change the finish. (error) | The vendor makes no screw of this size and head in this finish | Finish | none |
| Selected vendor does not make this screw, change the length. (error) | The vendor makes no screw of this size, head, finish, and length | Length | none |
| Selected vendor does not make this washer, change the type. (error) | The vendor makes no washer of this size and type | Type | none |
| Selected vendor does not make this washer in this finish, change the finish. (error) | The type is made in other finishes, but not this one | Finish | none |
| Selected vendor does not make this nut, change the type. (error) | The vendor makes no nut of this size and type | Type | none |
| Selected vendor does not make this nut in this finish, change the finish. (error) | The type is made in other finishes, but not this one | Finish | none |
| Selected vendor does not make this rivet, change the grip. (error) | The vendor makes no rivet of this size, head, material, mandrel, and grip | Grip | none |
| Selected vendor does not make this retention ring for this shaft, change the shaft size. (error) | The vendor makes no retention ring of this type for this shaft | Shaft size | none |

The configurations only offer what's made, so these show only in the features' own dialogs.

| Part | Name |
| --- | --- |
| Screw | `<size> x <length> <head> Screw`, e.g. `#10-32 x 1/2 in Button Head Screw`, with any finish but black, and fully threaded, after it: `... Socket Head Screw (Zinc plated)`, `... (Fully threaded)` |
| Washer | `<size> Washer (<type>)`, e.g. `#10 Washer (1/2 in OD x 0.049 in)`, with any finish but black after the type: `(7/16 in OD x 0.03 in, Stainless steel)`, `(3/4 in OD x 0.062 in, Zinc plated)` |
| Nut | `<size> <type> Nut`, e.g. `#10-32 Thin Nylock Nut` |
| Rivet | `<size> [High Strength] [Countersunk] Blind Rivet (<grip> grip, <material>[, steel mandrel])`: `3/16 in Blind Rivet (0.126-0.25 in grip, Aluminum)`, `3/16 in Countersunk Blind Rivet (0.376-0.5 in grip, Steel)`, `3/16 in Blind Rivet (0.188-0.25 in grip, Aluminum, steel mandrel)` |
| FTC screw | `<size> x <length> <head> Screw (<finish>)`, by its size alone, with its finish but for Generic's: `M4 x 10 mm Socket Head Screw (Stainless steel)`, `M4 x 30 mm Socket Head Screw (Black, fully threaded)`, `M3 x 8 mm Hex Head Screw (Zinc plated)` |
| FTC washer | As FRC's, with any finish but zinc plated after the type: `M3 Washer (7 mm OD x 0.5 mm, Stainless steel)` |
| FTC nut | `<size> <type> Nut`, with any finish but zinc plated after it: `M4 Nylock Nut (Stainless steel)` |

Each has its material (steel, stainless steel, or aluminum, as its vendor sells it) and its finish's appearance, as
FRCDesignLib's color standards give it (general black, medium grey for zinc plated and for aluminum, whose color WCP
doesn't publish, and steel grey for stainless); zinc-plated nuts are the standards' zinc-coated steel (#E1E7EC), and black and
stainless ones take their finish's. AndyMark's washer am-1027 is named for its outer diameter in FRCDesign's record; its configuration gives its
bore, 0.281 in, which it's read with. Each has its vendor as its Vendor,
its part number, and its link as its description, where the vendor has them (Generic has none). `fastenerTables.ts` names every configuration's part (its
`Record`s) and writes each into the tables, which the features set as they are, and into the manifest, which
FRCDesignApp indexes in place of asking Onshape: one record per configuration the Part Studio offers, so the two
can't disagree.

## How it works

Every part is built along the Z axis, with a mate connector at the origin pointing out of the hole, where it seats
(`id + "mateConnector"`). A washer has a second one on its top face, pointing out of it as a connector on a circular
edge of that face does (`id + "topMateConnector"`), so a part fastened there sits as it would on a hole's edge.
Each studio names its connectors in the manifest (`mateConnector`, `topMateConnector`), since a fasten mate names a
feature's connector under the feature's id.

FRCDesign fastens a washer to the hole's edge, and a screw or nut to the top connector of the washer under it, or to
the hole's edge without one. So any washer goes under any screw or nut, and none has a washer input.

Each dialog is a flat list, with no conditions: Vendor, Size, Head, Finish, one `ScrewLength` of every length any vendor
makes, and a Fully threaded checkbox, for a screw; Vendor, Size, Type, and Finish for a washer; Vendor, Size, Type, and
Finish for a nut (FRC's nuts come in zinc plating alone, so their configuration doesn't ask).
Screws, washers, and nuts have their own finish enums (`ScrewFinish`, `WasherFinish`, `NutFinish`), so no dialog offers
a finish its kind never comes in.
So each Part Studio wires every parameter to a configuration input of the same options, and the configuration's
visibility conditions, not the dialog, show only what's made, laid out by `LookupTable` (see docs/featurescripts/fs-cli.md's
"Configured Part Studios"): an input shows only where more than one of its options is made with the choices before it,
so Length shows the lengths the chosen vendor makes in the chosen size, head, and finish, and Finish shows only where
there's a choice of finish. An input with one option anywhere is fixed and left out: McMaster-Carr makes every nut, so
the nut's configuration has no Vendor. A hidden input keeps whatever it was last set to, so the features resolve
each choice with `resolveChoices` to the one option made where only one is, and build from those: a screw's size and
head as well as its part. The tables hold both sets' parts, and REV makes a #10-32 screw for FRC and an M3 one for FTC,
so a hidden size resolves within its own set (imperial or metric), the only sizes its studio offers. Anything else not
made is an error.

FRC's default screw is McMaster-Carr's black #10-32 x 1/2 in button head. Its black screws make nearly every size, head
and length, each with a part number, so the default holds when one changes. Half an inch takes a 1/8 in plate on a 1/8 in
tube wall with a nylock. The library's analytics favor whatever was already the default, so they don't decide it. The
nut is a #10-32 nylock, and the washer McMaster-Carr's #10 x 7/16 in OD stainless. FTC's
are M4 x 10 mm socket heads, M4 nylocks, and M4 washers, all Generic, ConfigLib's most
inserted; its studios list their finishes cheapest first (stainless for screws, zinc plating for nuts and washers).

Fully threaded shows only where a length is sold both ways (McMaster-Carr's long socket heads, whose standard is partly
threaded); a screw's table entry has its `standard` part and, there, its `fullThread` one, which the screw takes only
when it's chosen. A part its vendor sells threaded its whole length (`fullyThreaded`: goBILDA's and REV's, and
McMaster-Carr's metric ones it says so of) is threaded so, whatever its head's standard. In the configuration it's a List, No or Yes, not a checkbox: a checkbox shows by a single condition,
and where it's sold both ways needs several.

`fastenerScrew`:

1. Revolves its profile (`screwProfile`, in `PROFILE_PLANE`) a full turn about Z. A socket or button head is above the
   origin, from its underside; a flat head is below it, its top flush with the origin, and its length includes it, in
   its size's countersink (82 degrees imperial, 90 metric). A hex head's profile is its shank alone, its head extruded
   onto it (`addHexHead`): a hexagon up from the origin, chamfered at 30 degrees around its top as a nut is
   (`hexHeadProfile`). The
   proportions are McMaster-Carr's models': every tip has a 45 degree chamfer (`tipChamfer`), a socket head a 45 degree
   chamfer around its top, a flat head a short band above its cone (`flatHeadDepth`), and a button head a short side
   below its dome, an arc (`buttonDome`) up to a flat top 1.4 times its socket's size across.
2. Cuts a hex socket from the top of the head (`addSocket`, `socketDepth`: half a socket head's height, 0.45 of a
   button head's, 0.46 of a flat head's cone). A hex head has none.
3. Threads the shank as std's External thread does: a hole attribute on the shank and the edge above the tip
   chamfer, and on the chamfer as its chamfer face, and a cosmetic thread up the shank from that edge, at the size's
   pitch, `threadLength` long. That's up to the head, except on a standard socket head, threaded 2D plus its size's
   allowance where it's longer (1/2 in by ASTM A574, 12 mm by ISO 4762).
4. Adds the mate connector, then deletes the sketches and names the part.

`fastenerWasher` extrudes a ring up from the origin, adds the mate connector, and names the part. `fastenerNut`:

1. Extrudes a hexagon or square up from the origin, as tall as the nut.
2. Revolves its profile (`nutProfile`) and keeps what's inside both. The profile is its bore, the size's tap drill,
   and its chamfers from the circle across its flats: 30 degrees on both ends of a hex nut, on the top only of a
   square nut, 25 degrees on both ends of a nylock's hex. A nylock rises from its hex in a quarter circle
   (`nylockDome`) to a flat top, where its nylon insert sits 0.009 in down in a bore of its own.
3. Taps the bore through as std's Hole does: a hole attribute on it (which FRCDesignApp's hole scan reads as threaded), and
   a cosmetic thread up from the origin, to a nylock's insert.
4. Adds the mate connector, deletes the sketches, names the part, and colors a nylock's insert white.

`fastenerRetainer` makes e-clips and retaining rings, its Type, named for the shaft each goes on. FRC's e-clips are
FRCDesign's E-Clip's: 2 mm, 3/16 in, 3/8 in, and 1/2 in, from McMaster-Carr and from WCP (2 mm) or AndyMark (the rest); its
bowed one, unused, is left out. Its retaining rings are FRCDesign's External Retaining Ring's: 3/8 in and 1/2 in, from
McMaster-Carr and WCP. Both are measured from the models FRCDesign's derive. FTC has e-clips alone, so its studio has no
Type: goBILDA's REX shafts', 8 mm and 12 mm (docs/featurescripts/ftc-fasteners.md). Generic has every size. Its Part Studio is the
`retainers` and `ftcRetainers` part sets' (see the summary).

1. Extrudes its profile (`eClipProfile` or `retainingRingProfile`) up from the origin, opening along X, with a ring's holes
   (`retainingRingHole`): its fillets are computed (`filletToCircle`), not solved or added after.
2. Adds a mate connector on each side, as a washer's, deletes the sketch, and names the part.

`fastenerRivet` makes blind rivets, one solid, as FRCDesign models them: head, sleeve, and the mandrel, its head below the sleeve and its end in the head. The mandrel's stem is left out. Its studio asks
Vendor, Size (3/16 in, 5/32 in), Head (Dome head, Countersunk), Material (the sleeve's: Aluminum, or Zinc plated
steel), Mandrel (Aluminum, Steel), and Grip, each shown only where more than one is made. They're FRCDesign's 3/16"
Blind Rivet and Flush-Mount Blind Rivets (McMaster-Carr), 3/16" and 5/32" Aluminum Blind Rivet (WCP), and 3/16" Aluminum
Blind Rivet (REV), read from each record's name (`RIVET`); a steel rivet's mandrel is steel. Generic makes every one a
vendor does, as its first vendor does. WCP's Rivet Nut isn't offered: it's a threaded insert, not a blind rivet.

| Rivet | Source |
| --- | --- |
| McMaster-Carr's sleeve lengths and heads, each part's own (`MCMASTER_RIVETS`): domes 0.393 in x 0.063 in (97517A's 0.394 in x 0.053 in, 97447A071's 0.375 in x 0.053 in); countersunk 0.348 in x 0.071 in, 120 degrees | Each part's product page, mcmaster.com/<part number> |
| REV's: 0.25 in and 0.375 in sleeves, 0.394 in x 0.063 in dome (`REV_RIVETS`) | REV's STEP files, `vendor/<part number>.STEP` from revrobotics.com/content/cad/; their drawing gives only the diameters |
| A dome's 0.01 in band | REV's STEP, and FRCDesign's Generic Configurable Rivet |
| 3/16 in: 0.188 in sleeve, 0.114 in mandrel, its head 0.1675 in x 0.094 in | FRCDesign's Generic Configurable Rivet, which its rivets derive |
| WCP's 3/16 in dome head, 0.366 in x 0.051 in (`RIVET_HEADS`) | The same: WCP publishes none |
| WCP's sleeves: 0.175 in past the maximum grip (0.15 in for 5/32 in) | IFI-114's lengths: WCP publishes none |
| 5/32 in: 0.156 in sleeve, 0.312 in x 0.043 in dome, 0.095 in mandrel | IFI-114's size 5, its head as tall as 3/16 in's in proportion: WCP publishes none |

1. Revolves its profile (`rivetProfile`): a dome head above the origin, or a countersunk head's band and cone below it;
   the sleeve down to its chamfered end, a countersunk one's length from its top; the mandrel's head below that, flaring
   out at 45 degrees from where the sleeve's end steps in, and chamfered under; and the mandrel's end, 0.004 in below
   the head's top in a hole chamfered round its edge. A dome is an arc from that chamfer to the head's side, its highest
   point 0.0005 in above the head's height (`rivetDome`). These details are FRCDesign's, in proportion to the sleeve's
   diameter for 5/32 in.
2. Adds the mate connector at the origin pointing up, as a screw's: under a dome head, or at a countersunk head's top.
3. Deletes the sketch and sets the part's properties: aluminum is 5052 (`ALUMINUM_5052`), medium grey; steel is
   zinc-coated steel. The whole part is its sleeve's material.

Threads are cosmetic: the parts are for fit and clearance.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: rivets.
- WCP's pages give only each rivet's grip and diameter, and they have no drawing or STEP, so their sleeves, heads and
  5/32 in mandrel are nominal (IFI-114's, and FRCDesign's 3/16 in head).
- REV's STEP sleeves are only as long as their maximum grip, shorter than McMaster-Carr's for the same grip.
- No vendor dimensions a mandrel, so it is FRCDesign's 3/16 in model's: a 0.114 in stem, its head 0.1675 in x 0.094 in.
  Measured from McMaster-Carr's drawings (to about 0.004 in) and REV's STEPs, vendors' differ part to part:

  | Part | Stem | Head (diameter x length below the sleeve) |
  | --- | --- | --- |
  | 97447A050 (aluminum mandrel) | 0.093 in | 0.154 in x 0.075 in |
  | 97517A050 (steel mandrel) | 0.094 in | 0.188 in x 0.132 in |
  | 97519A050 (steel) | 0.112 in | 0.18 in x 0.094 in |
  | 97447A230 (countersunk, aluminum mandrel) | 0.110 in | 0.188 in x 0.107 in |
  | REV-29-2971 | 0.094 in | 0.185 in x 0.16 in |
- A rivet's mass takes its sleeve's material for its mandrel too, so an aluminum rivet with a steel mandrel is light.

- Retainers are tried in Onshape (in a scratch document, from the feature's dialog): each vendor's sizes of each type
  regenerate as one part, named.
- AndyMark's, WCP's, and FRC's Generic retainers are modeled as McMaster-Carr's, as FRCDesign's are. AndyMark's and WCP's
  have no links.
- Tried in Onshape (FeatureScript 3095, in a scratch Part Studio, not yet in the released studios): each kind of
  screw, washer, and nut regenerates as one part with its mate connector at the origin pointing up, named, and with
  its part number.
- Nuts are measured from McMaster-Carr's models in #6-32 and #10-32, and the 1/4-20 square nut. The rest are
  nominal, and the other sizes' nylock domes and inserts take the measured nylocks' proportions: a dome a sixth of the
  nut's height, and an insert 0.61 of its width across flats.
- Not yet tried in Onshape: the nuts' chamfers, domes, and inserts, and the configurations' hidden inputs.
- Not yet tried in Onshape: FTC's metric parts, hex heads, and the nut's finish.
- Metric nuts are measured from McMaster-Carr's, goBILDA's, and REV's models; AndyMark's, which it publishes none of,
  take McMaster-Carr's and REV's of the same type.
- Not yet tried in Onshape: the chamfers, button domes, and threads. Neither is whether Onshape's hole callouts and
  Fasten mates read the attributes as they read std's.
