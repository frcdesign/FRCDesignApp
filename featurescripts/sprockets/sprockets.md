# Sprockets

## Summary

Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp: `librarySprocket`, built in one Part
Studio whose configuration sets every parameter. It makes:

- WCP's: every #25 and #35 sprocket on WCP's #25 Sprockets, #35 Sprockets and HXL Plate Sprockets pages but the chain
  in tube ones, and WCP's Falcon spline pinion (WCP-0582);
- AndyMark's, REV's and The Thrifty Bot's: every sprocket in FRCDesignLib's Sprockets & Chain Accessories document, but
  The Thrifty Bot's 22 tooth aluminum hub sprocket (below).

VEX's sprockets aren't made, but the three 3/8 in hex hub sprockets WCP sells under VEX's part numbers, as WCP's.

Each has its vendor's part number. Where its vendor publishes its weight, that is its mass override, exactly as
published; its material stays its own, at its density:

- WCP's: from WCP's drawings, in pounds, in the catalog (`sprocketTables.ts`).
- REV's: every one, in grams, from REV's ION #25 Sprockets and ION #35 Sprockets pages (`lib/weights.ts`).
- AndyMark's: am-0505 and am-3630, in pounds, from their product pages (`lib/weights.ts`).

Files:

- `sprockets.fs`: the feature.
- `sprocketCutouts.fs`: the shapes cut from a sprocket.
- `sprocketTables.ts`: the catalog and each sprocket's dimensions. It generates `sprocketTables.gen.fs`, the Part
  Studio's configuration, and FRCDesign's manifest, `sprockets.gen.json`.
- `lib/shapes.ts`: each vendor's patterns of holes, windows and pockets.
- `lib/weights.ts`: published weights.
- `vendor/`: WCP's drawings, and the volumes of every vendor's STEP file (`volumes.json`), which the tests compare.

Unreleased. It's a part set (`[parts.sprockets]`, see docs/featurescripts/parts.md) with no frontend document yet, so
it can be built and test-released to a library, but not released. Its Part Studio, Sprocket, is built from its
definition's `STUDIOS`, never by hand.

## Strings

Its labels, descriptions and messages are in [sprockets.strings.txt](sprockets.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this sprocket for this chain, change the chain. | The vendor makes no sprocket for this chain | Chain | none |
| Selected vendor does not make this sprocket with this bore, change the bore. | It makes none for this chain with this bore | Bore | none |
| Selected vendor does not make this sprocket with these teeth, change the teeth. | It makes none for this chain on this bore with these teeth | Teeth | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Sprocket | The vendor's own: `16t Aluminum Double Hub Sprocket (#25 Chain, 1/2" Hex Bore)`, `#25 Billet Sprocket - 48T`, `50T 25 Chain 1.125 in. Bearing Bore Plate Sprocket` |

Each has its vendor (West Coast Products, AndyMark, REV Robotics or The Thrifty Bot), its vendor's part number, and a search of its vendor's site
for it as its Description.
Steel is `STEEL`. Aluminum is 7075 (`ALUMINUM_7075`) for WCP's and REV's MAXSpline #25 hub
sprockets, and 6061 (`ALUMINUM`) for the rest, as each vendor lists it. Every one is general black (`BLACK`).

## How it works

The configuration asks Vendor, Chain, Bore and Teeth, in that order, each laid out by `LookupTable` (see
docs/featurescripts/fs-cli.md's "Configured Part Studios"): an input shows only where more than one of its options is
made with the choices before it. Vendor is WCP, AM, REV or TTB. Bore is SplineXS, 1/2 in hex, 1/2 in rounded
hex, HXL, 3/8 in hex, SplineXL, MAXSpline, 1.125 in bearing (a bearing's seat), Falcon spline or 8 mm keyed (CIM and
NEO), labeled and ordered as every part set's are (`core/lib/bores.ts`).

A Teeth option names the material too, as `16T Aluminum` and `16T Steel`. Where a vendor makes two of a kind on a bore,
it names which too: `16T Aluminum (Single Hub)` and `16T Aluminum (Double)`, a double sprocket, two rows of teeth for
chain in tube; `48T Aluminum (Plate)` and `48T Aluminum (Billet)`. Chain shows where a vendor makes a tooth count for
both. The dialog is a flat list of the same enums, with no conditions.

What's made is `CATALOG`. Each sprocket is built from a few dimensions (`Build`), taken from its vendor's STEP file:

- its toothed plates' thickness (`THICKNESSES`), and their heights where it's a double;
- its hubs, plain cylinders on the axis;
- its bore (`BORES`);
- the holes and windows through it, and a billet's pockets (`lib/shapes.ts`).

### Families

| Sprockets | Plate | Hub |
| --- | --- | --- |
| WCP #25 hub | 0.110 in | 0.75 in (0.5625 in SplineXS, keyed and Falcon, 0.6875 in rounded hex), 0.375 in long |
| WCP #35 hub | 0.169 in | 0.75 in (0.6875 in rounded hex), 0.531 in long |
| WCP #25 hub, 3/8 in hex (VEX's) | 0.110 in | 1 in, on one side |
| WCP plates | 0.118 in (#25), 0.157 in (#35) | none |
| AndyMark symmetrical hub | 0.102 in (#25), 0.154 in (#35) | 0.495 in long |
| AndyMark plates | 0.118 in (#25), 0.157 in (#35) | none |
| REV hub | 0.118 in (#25), 0.188 in (#35) | 0.375 in or 0.5 in long |
| REV billets | 0.0625 in (#25), 0.125 in (#35) | the billet, 0.5 in thick |
| The Thrifty Bot's | 0.110 in (#25), 0.170 in (#35) | 0.45 in long, or the billet, as thick |

A roller's seat is on +Y, but AndyMark's have a tooth on -Y. A hex bore has a corner on X for AndyMark and The Thrifty
Bot, and a flat facing X for WCP and REV. A keyway is on +Y.

### Cutouts

`skCutouts` sketches each shape, repeated evenly about the axis: a hole, a round-ended slot, a square-ended channel, a
hexagon, or a window between two spokes (`windowSection`). Every vendor's windows are between six spokes.

- WCP's plates have twelve holes round the bore, with the bolts' beside four of them. Larger ones add rings of holes
  and windows. The #35 plates whose teeth aren't a multiple of 4 have the pattern turned a quarter turn.
- AndyMark's plates have holes only. The Thrifty Bot's larger plates have windows too.
- The Thrifty Bot's billets have nut pockets on each face, windows, and a channel down each spoke.

Every round hole is a #10 screw's clearance, and marked as one (`markCutoutHoles`): the 1.875 in and 2 in circles, the
rings every half inch or inch, and the bolts' at (±1, ±0.5) in. WCP's bolts' holes run into its ring's as slots, so each
end of a slot is marked as a hole.
- REV's billets have channels, nut pockets, and windows down to a thin web, which larger ones cut away inside.

### The feature

`librarySprocket`:

1. Resolves each choice with `resolveChoices`: a hidden input keeps whatever it was last set to, so it stands for the
   one option made there. Anything else not made is an error.
2. Extrudes its hubs and its toothed plates, their cutouts already in the profile, and unites them. The teeth are ANSI
   B29.1's (`skAnsiSprocketProfile`, `ansiToothForm`), out to the outside diameter, `P (0.6 + cot(180°/N))`.
3. Cuts its bore with `boreTool` (`core/bore.fs`). The keyed and Falcon bores are outlines.
4. Cuts a billet's pockets from both faces, then unites its toothed rim with it. Cutting a billet with its teeth on
   takes the offline evaluator several times as long.
5. Adds its mate connectors on the axis: at the origin pointing up (`mateConnector`), at its top pointing up
   (`topMateConnector`), and at its bottom pointing down (`bottomMateConnector`). Then it sets the part's properties.

There are no `try`s.

`fs/tests/featurescript/sprockets.test.ts` builds every sprocket but most billets, and
`npm run fs -- render sprockets --check-all` builds them all.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- Left out, as too fine to matter in a robot model: engraving, the teeth's chamfers, chamfers and fillets on hubs,
  countersinks, and WCP's marking slot across a hub.
- The teeth's missing chamfers make a sprocket heavier than its vendor's model: up to 7% over 30 teeth, and up to 17%
  under. This only shows in its mass where its vendor publishes no weight.
- Windows clipped round bolt holes start further out, as whole windows. The small triangular pockets beside the bolts
  on REV's billets are left solid.
- AndyMark's other sprockets, The Thrifty Bot's and WCP-0582 have no published weight, so they weigh what their
  material does. AndyMark's and The Thrifty Bot's stores list shipping weights only.
- The Thrifty Bot's 22 tooth 1/2 in hex hub sprocket (ELEV-DRIVE-003) is sized from the 2024 elevator CAD its
  elevator kit's page links, which doesn't name its alloy.
- FRCDesignLib's legacy AndyMark plates (32, 38 and 66 tooth #25; 22 and 24 tooth #35) and its 40 tooth #35 black
  AndyMark plate aren't made.
- WCP-1019's and WCP-1020's SplineXS bores are none of std's fits. The close fit is the nearest.
