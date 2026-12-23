# Fasteners

## Summary

FRCDesign's library fasteners, generated for FRCDesignApp, which inserts them from the library and into assemblies: `fastenerScrew`,
`fastenerWasher`, `fastenerNut`, `fastenerRivet`, and `fastenerShoulderScrew`, each built in a Part Studio of its own whose configuration sets every
parameter. Files: `fasteners.fs` (the features), `fastenerTables.ts` (the catalog, from FRCDesign's Fasteners
group in `vendor/frcdesign-fasteners.json`, read from FRCDesign's public API and refreshed by `npx tsx
featurescripts/fasteners/fastenerTables.ts fetch`, with WCP's and AndyMark's screws and WCP's, AndyMark's, and REV's
nuts and rivets from their stores, synced into `featurescripts/stores` by `fs stores sync` (docs/featurescripts/stores.md), and
McMaster-Carr's screws, nuts, and rivets from its tables, transcribed in `vendor/mcmaster-inch.json`, and its shoulder screws in `vendor/mcmaster-shoulder-screws.json`: the
enums and data in `fastenerTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest
`fasteners.gen.json`). The hole scan FRCDesignApp evaluates in the Part Studios of the parts it fastens lives in
FRCDesignApp, beside the code that reads its answer.

FTC's metric fasteners (M3 and M4, from McMaster-Carr, goBILDA, REV, and AndyMark; see docs/featurescripts/ftc-fasteners.md) are the
same features and tables, offered by Part Studios of their own: a second part set (`[parts.ftcFasteners]`),
which `ftcFastenerTables.ts` configures from `fastenerTables.ts`'s `FTC` catalog, writing its manifest,
`ftcFasteners.gen.json`, and released into ConfigLib's document. Each set's studios offer its own sizes alone, so FRC's
offer what they did before FTC's. FTC's make no rivets or shoulder screws, so its set has no studio
for either (`Catalog.kinds`).

`fastenerRetainer` (e-clips and retaining rings) is released beside the shafts it goes on, not the fasteners: its Part
Studio, Retention ring, is two more part sets. `[parts.retainers]` is FRC's, configured by `retainerTables.ts`,
writing `retainers.gen.json`, and released into FRCDesignLib's shafts document. `[parts.ftcRetainers]` is FTC's,
configured by `ftcRetainerTables.ts`, writing `ftcRetainers.gen.json`, and released into ConfigLib's shafts document.
`fastenerTables.ts`'s `FASTENER_KINDS` and `RETAINER_KINDS` say which studios each kind of set releases.

Unreleased. It's a part set (`[parts.fasteners]`, see docs/featurescripts/parts.md), not released to the frontend document:
its Part Studios (Screw, Washer, Nut, Rivet, and Shoulder screw) are built from `fastenerTables.ts`'s `STUDIOS`, never by hand. `fs build
fasteners` builds them in the backend document as `Screw (TEST)` and so on, to try a change, and `fs release fasteners`
releases them into its frontend, FRCDesignLib's Fasteners document, recording where they are in
`fastenerTables.studios.json`, which the manifest's locations come from.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `fastenerScrew` | Screw | A standard screw from FRCDesign's library, seated at the origin. |
| `fastenerWasher` | Washer | A washer from FRCDesign's library, from the origin up. |
| `fastenerNut` | Nut | A nut from FRCDesign's library, seated at the origin. |
| `fastenerRetainer` | Retention ring | An e-clip or retaining ring from FRCDesign's library, from the origin up. |
| `fastenerRivet` | Rivet | A blind rivet from FRCDesign's library, seated at the origin. |
| `fastenerShoulderScrew` | Shoulder screw | A shoulder screw from FRCDesign's library, seated at the origin. |

Each description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this screw in this finish, change the finish. (error) | The vendor makes no screw of this size and head in this finish | Finish | none |
| Selected vendor does not make this screw, change the length. (error) | The vendor makes no screw of this size, head, finish, and length | Length | none |
| Selected vendor does not make this washer, change the type. (error) | The vendor makes no washer of this size and type | Type | none |
| Selected vendor does not make this washer in this finish, change the finish. (error) | The type is made in other finishes, but not this one | Finish | none |
| Selected vendor does not make this nut, change the type. (error) | The vendor makes no nut of this size and type | Type | none |
| Selected vendor does not make this nut in this finish, change the finish. (error) | The type is made in other finishes, but not this one | Finish | none |
| Selected vendor does not make this retention ring for this shaft, change the shaft size. (error) | The vendor makes no retention ring of this type for this shaft | Shaft size | none |
| Selected vendor does not make this rivet, change the grip. (error) | The vendor makes no rivet of this size and grip | Grip | none |
| Selected vendor does not make this shoulder screw, change the shoulder length. (error) | The vendor makes no shoulder screw of this diameter, head, thread, and length | Shoulder length | none |

The configurations only offer what's made, so these show only in the features' own dialogs.

| Part | Name |
| --- | --- |
| Screw | `<size> x <length> <head> Screw`, e.g. `#10-32 x 1/2 in Button Head Screw`, with any finish but black, and fully threaded, after it: `... Socket Head Screw (Zinc plated)`, `... (Fully threaded)` |
| Washer | `<size> Washer (<type>)`, e.g. `#10 Washer (1/2 in OD x 0.049 in)`, with any finish but black after the type: `(7/16 in OD x 0.03 in, Stainless steel)`, `(3/4 in OD x 0.062 in, Zinc plated)` |
| Nut | `<size> <type> Nut`, e.g. `#10-32 Thin Nylock Nut` |
| Rivet | `<size> [Countersunk ]Rivet (<grip> grip[, Steel])`, e.g. `3/16 in Rivet (3/16 to 1/4 in grip)` or `3/16 in Countersunk Rivet (0.188 to 0.250 in grip, Steel)` |
| Shoulder screw | `<diameter> x <length> [Low Profile \|Ultra Low Profile ]Shoulder Screw (<thread>[, Stainless steel])`, e.g. `1/4 x 1/2 in Shoulder Screw (#10-32)` or `6 x 4 mm Ultra Low Profile Shoulder Screw (#8-32)` |
| FTC screw | `<size> x <length> <head> Screw (<finish>)`, by its size alone, with its finish but for Generic's stainless: `M4 x 10 mm Socket Head Screw (Stainless steel)`, `M4 x 30 mm Socket Head Screw (Black, fully threaded)`, `M3 x 8 mm Hex Head Screw (Zinc plated)` |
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
edge of that face does (`id + "topMateConnector"`), so a part fastened there sits as it would on a hole's edge. A shoulder screw has one on its
shoulder's end, pointing down out of it (`id + "bottomMateConnector"`), where it seats on the part it's threaded into.
Each studio names its connectors in the manifest (`mateConnector`, `topMateConnector`, `bottomMateConnector`), since a fasten mate names a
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
there's a choice of finish. An input with one option anywhere is fixed and left out: FRC's nuts come in one finish, so
their configuration has no Finish. A hidden input keeps whatever it was last set to, so the features resolve
each choice with `resolveChoices` to the one option made where only one is, and build from those: a screw's size and
head as well as its part. The tables hold both sets' parts, and REV makes a #10-32 screw for FRC and an M3 one for FTC,
so a hidden size resolves within its own set (imperial or metric), the only sizes its studio offers. Anything else not
made is an error.

Generic offers everything any vendor makes, which `fs gen` checks (docs/featurescripts/fs-cli.md's "Configured Part
Studios"), with no part numbers: a screw in every length and every finish any vendor sells in its size and head, besides
black and stainless, and fully threaded where one is sold both ways; every nut; and every washer, in the finishes it's
sold in, besides black for FRC and SAE's or ISO 7089's own.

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
   and its chamfers from just inside its flats (`chamferStart`): 30 degrees on both ends of a hex nut, on the top only of a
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

`fastenerRivet` makes FRC's blind rivets: 1/8, 5/32, and 3/16 in, dome headed or countersunk, aluminum or steel. Its
dialog asks Vendor, Size, Head, Material, and Grip. Each Size names the screw clearance hole it fits, as FRC names holes:
`1/8 in (#4)`, `5/32 in (#8)`, `3/16 in (#10)`.

- Generic makes every size, head, and material, with no part numbers, in grip ranges of its own, named for their longest
  grip as IFI-114's dash numbers are: from 1/32 to 1/8 in, up to the longest any vendor sells in the size (7/8 in for
  1/8 in rivets, 1/2 in for 5/32 in, and 1-1/4 in for 3/16 in). They needn't match vendors' ranges, only cover them.
- WCP, AndyMark, and REV make the dome rivets their stores list (`storeRivets`, `STORE_RIVETS`), in the sizes, grips,
  and materials they name. Grips are named in thousandths as vendors write them, like 0.126 to 0.250 in, and their ids
  are the ends in thousandths (`GRIP_126_250`). No store sells a countersunk rivet.
- McMaster-Carr makes every size, dome headed and countersunk, in aluminum (97447A) and steel (97519A), in the grips its
  tables list (`vendor/mcmaster-inch.json`). Its aluminum rivets with steel mandrels aren't offered.
- Aluminum is 5052, and steel carbon steel, zinc plated, as FRCDesignLib's are (`RIVET_MATERIALS`).
- WCP's High Strength rivets are structural rivets, and AndyMark's push rivets plastic ones: neither is offered.

The default is Generic's 3/16 in dome aluminum, 3/16 to 1/4 in grip: through a 1/8 in plate and a 1/8 in tube wall. Its
dimensions are IFI-114's nominal ones (`RIVET_SIZES`): each head's diameter, the dome's height, the drill its hole takes
(#30, #20, and #11), and the mandrel's stem. A countersunk head is a 120 degree cone (`RIVET_COUNTERSINK_ANGLE`) from
its diameter (0.220, 0.281, and 0.348 in) down to the body. It's built unset, its body one diameter longer than its
longest grip (`rivetLength`), as sold: from under a dome, or from a countersunk head's top, since its grip includes the
countersunk part.

1. Revolves its profile, in `PROFILE_PLANE`. A dome head (`rivetProfile`) is above the origin: a short rim under a dome
   (`rivetDome`, an arc centered on the axis). A countersunk head (`countersunkRivetProfile`) has its flat top at the
   origin and its cone below. The body is below the head, its tail chamfered. The mandrel's stem breaks off in a recess
   down the head, half the head's height deep.
2. Adds the mate connector at the origin, deletes the sketch, and names the part: aluminum in the aluminum finish's
   medium grey, steel in the zinc plated finish's.

`fastenerShoulderScrew` makes FRC's shoulder screws: 6 mm, 1/4, 5/16, and 3/8 in shoulders with standard, low, or ultra
low heads. Its dialog asks Vendor, Shoulder diameter, Head profile, Thread, and Shoulder length. Where its dimensions
come from, and what's left out, is in docs/featurescripts/shoulder-screws.md.

- McMaster-Carr's are its tables'. WCP's, REV's, and AndyMark's are listed in `VENDOR_SHOULDER_SCREWS`, since their
  stores' titles leave out dimensions. Generic has none.
- Its threads (`SHOULDER_THREADS`) are apart from the screws' sizes, whose every size is one FRCDesignApp fastens with.
- Each part has its own thread length: McMaster-Carr sells 1/4 in, #10-32 ones in two series, whose threads are 1/4 in
  and 5/32 in long.

The default is McMaster-Carr's 1/4 x 1/2 in, #10-32, with a standard head.

1. Revolves its profile (`shoulderScrewProfile`, in `PROFILE_PLANE`): its head above the origin, chamfered as a socket
   head's is, then its shoulder at its nominal diameter, a neck, and its thread, its tip chamfered. The neck is the
   thread's minor diameter across and 1.3 threads long (`neckLength`). It keeps the shoulder and thread apart where
   both are 1/4 in across, as REV's are.
2. Cuts its hex socket (`addSocket`): half a standard or low head's height deep, and on into an ultra low one's shoulder.
3. Threads it as a screw is (`addScrewThread`), from its tip up to its neck.
4. Adds its two mate connectors, deletes the sketches, and names the part.

Threads are cosmetic: the parts are for fit and clearance.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: shoulder screws. McMaster-Carr's and REV's match their STEP models' head diameter and overall
  length. WCP's heads are scaled from its drawing, WCP-0574's hex is assumed, and am-1617's shoulder diameter is inferred
  from its photo, hex, and weight.
- Not yet tried in Onshape: rivets. Their dimensions are IFI-114's nominal ones, checked against REV's STEP models of
  its 3/16 in rivets (REV-29-2971 and -2972): its body and mandrel match, and its dome is 0.394 in across and 0.063 in
  tall (0.375 and 0.06 in here). Its bodies are 0.16 in past their longest grip, and AndyMark lists its 3/16 in, 0.126
  to 0.250 in rivet at 0.45 in; this makes each one diameter past it, 0.1875 in.
- Countersunk heads aren't checked against a model. McMaster-Carr's tables give the same 5/32 and 3/16 in diameters, and
  0.22 or 0.233 in for 1/8 in ones, by part. Their diameters are IFI-114's (0.220, 0.281, and 0.348 in), as are every
  rivet's mandrel and POP's listed 3/16 in countersunk rivets. IFI-114 gives the head's height only as a maximum (0.051,
  0.063, and 0.071 in); a sharp 120 degree cone stays under it (0.027, 0.036, and 0.046 in). FRCDesignLib's generic
  countersunk rivet is drawn at that maximum.

- Retainers are tried in Onshape (in a scratch document, from the feature's dialog): each vendor's sizes of each type
  regenerate as one part, named.
- AndyMark's, WCP's, and FRC's Generic retainers are modeled as McMaster-Carr's, as FRCDesign's are. AndyMark's and WCP's
  have no links.
- Tried in Onshape (FeatureScript 3095, in a scratch Part Studio, not yet in the released studios): each kind of
  screw, washer, and nut regenerates as one part with its mate connector at the origin pointing up, named, and with
  its part number.
- Some of McMaster-Carr's shortest flat heads (1/4 in long and under) have an undercut head, about a third shorter than
  the standard one they're built with.
- McMaster-Carr's and Generic's thin hex nuts below 1/4-20 are its narrow ones, which are narrower as well as thinner.
- FRC's nuts take the widths and heights McMaster-Carr lists, but AndyMark's, which take its store's where it gives them.
  It gives no height for its #10-32 jam nut (am-1612), which is modeled as tall as McMaster-Carr's hex nut of its width.
  WCP gives no dimensions for its nuts. Nylocks are measured from McMaster-Carr's models in #6-32 and #10-32.
  The other sizes' nylock domes and inserts take the measured nylocks' proportions: a dome a sixth of the
  nut's height, and an insert 0.61 of its width across flats.
- Not yet tried in Onshape: the nuts' chamfers, domes, and inserts, and the configurations' hidden inputs.
- Not yet tried in Onshape: FTC's metric parts, hex heads, and the nut's finish.
- Metric nuts are measured from McMaster-Carr's, goBILDA's, and REV's models; AndyMark's, which it publishes none of,
  take McMaster-Carr's and REV's of the same type.
- Not yet tried in Onshape: the chamfers, button domes, and threads. Neither is whether Onshape's hole callouts and
  Fasten mates read the attributes as they read std's.
