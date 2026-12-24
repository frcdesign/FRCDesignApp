# Hardware

## Summary

FRCDesign's library hardware the fasteners set doesn't make, generated for FRCDesignApp: shaft end screws
(`hardwareShaftEndScrew`), threaded inserts and rivet nuts (`hardwareInsert`), tube nuts (`hardwareTubeNut`), rod ends
(`hardwareRodEnd`), and cam followers (`hardwareCamFollower`), each built in a Part Studio whose configuration sets every
parameter. Files: `hardware.fs` (the features), `hardwareTables.ts` (what each vendor makes, and its shape: the enums and
data in `hardwareTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `hardware.gen.json`),
`camFollowerTables.ts` (the cam followers' set and manifest, `camFollowers.gen.json`), and `vendor/` (the vendors' STEP
files).

They're two part sets (see docs/featurescripts/parts.md) sharing the Feature Studio and tables: `[parts.hardware]`,
released into FRCDesignLib's fasteners document, and `[parts.camFollowers]`, into its bearings document. Neither is
released. They replace FRCDesign's hand-made Shaft End Screw (REV and WCP), Heat Set Insert (WCP), Screw to Expand
Insert (WCP and TTB), Rivet Nut (WCP), Tube Connecting Nut (REV and WCP), Ball Joint Rod End (REV) and Cam Follower.

## Strings

Its labels, descriptions and messages are in [hardware.strings.txt](hardware.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of screw, change the type. | The vendor makes no shaft end screw of this type | Type | none |
| Selected vendor does not make this screw in this length, change the length. | The vendor makes none of this type in this length | Length | none |
| Selected vendor does not make this type of insert, change the type. | The vendor makes no insert of this type | Type | none |
| Selected vendor does not make this insert with this thread, change the thread. | The vendor makes none of this type with this thread | Thread | none |
| Selected vendor does not make tube nuts with this thread, change the thread. | The vendor makes no tube nut with this thread | Thread | none |
| Selected vendor does not make this tube nut for this tube, change the tube ID. | The vendor makes none with this thread for this tube | Tube ID | none |
| Selected vendor does not make this tube nut in this direction, change the thread direction. | The vendor makes this one threaded the other way alone | Thread direction | none |
| Selected vendor does not make rod ends with this thread, change the thread. | The vendor makes no rod end with this thread | Thread | none |
| Selected vendor does not make this rod end in this direction, change the thread direction. | The vendor makes this one threaded the other way alone | Thread direction | none |
| Selected vendor does not make cam followers with this thread, change the thread. | The vendor makes no cam follower with this thread | Thread | none |

The configuration only offers what's made, so these show only in the features' own dialogs.

| Part | Name |
| --- | --- |
| Shaft end screw | `#10-32 x 1/2 in Shaft End Screw (V2)` |
| Threaded insert | `#10-32 x 3/8 in Heat Set Insert`, `#10-32 x 3/8 in Front Side Screw to Expand Insert`, `#10-32 Rivet Nut (0.020 to 0.165 in grip)` |
| Tube nut | `#10-32 Tube Nut (5/8 in ID tube)`, `#10-32 Tube Nut (5/8 in ID tube, left-hand)` |
| Rod end | `#10-32 Male Rod End (Right-hand)`, `1/4-28 Female Rod End` |
| Cam follower | `5/8 in OD Cam Follower (#10-32 x 11/16 in)` |

Each has its vendor as its Vendor, its part number, and its link as its description; Generic has none.

## How it works

No part here has a standard shape, so each is its vendor's, and only the cam followers offer Generic. A part is its
vendor's outline (`Outline`, in the table): points about the axis, by diameter and height, joined by lines and arcs.
Each configuration asks Vendor first, and an input shows only where more than one of its options is made with the choices
before it, as the fasteners' do. The feature resolves a hidden input to the one option made (`resolveChoices`).

`buildHardware` then makes the part from its table entry:

1. Revolves its outline (`revolveOutline`) about Z. A tube nut's two discs are outlines of their own, whose slots
   (`cutPetals`) are cut before they're joined to its body.
2. Makes a rod end's eye (`shapeEye`): REV's is cut to its faces from the body it's turned with, and WCP's stands on its
   body as a plate (`addPlate`). Its ball is added as what stands out of each face, and bored through. Then cuts any hex
   socket (`addSocket`).
3. Threads it, outside (`addScrewThread`) or in (`addTappedThread`), both `fasteners.fs`'s, then cuts an expanding
   insert's slot (`cutSlot`).
4. Adds its mate connectors: where it seats, at the origin, pointing out of the hole (`id + "mateConnector"`); any top and
   bottom, pointing out of it; and at a rod end's ball's center, along its bore
   (`id + "eye" + "mateConnector"`). Then it deletes the sketches and sets the part's properties
   (`setFastenerProperties`).

| Part | Its origin |
| --- | --- |
| Shaft end screw | Under its head |
| Insert, rivet nut | Under its flange |
| Tube nut | Its outer end |
| Male rod end, cam follower | Its stud's shoulder |
| Female rod end | Its tapped end |

There are no `try`s.

The dimensions are measured from the vendors' STEP files, all in `vendor/` but those too large to keep: WCP-0469,
WCP-0470, WCP-0297, WCP-0571, WCP-1740, WCP-2397 to WCP-2404 and TTB-0074, which their vendors' sites have.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- Generic's 1/4-28 cam follower is SDS's, whose own model isn't published: it's built to the listed dimensions of the
  McGill CF 5/8 SB, of the same size.
- The tube nuts' petals are flat, where the models' bend up in an arc, and their slots' ends are up to 0.007 in off at
  the rim.
- WCP's rod ends' eyes are plates, a little narrower at the neck than the models', which are turned with the body and cut
  flat.
- McMaster-Carr's inserts (94459A, 92395A, 94615A), tube nuts (94290A) and wing nuts (90866A), and ThriftyBot's tube nuts
  (TTB-0087, TTB-0105) aren't offered: McMaster-Carr's pages refuse automated reads, and ThriftyBot publishes no model.
