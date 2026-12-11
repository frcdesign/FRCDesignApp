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

Files: `sprockets.fs` (the feature), `sprocketPockets.fs` (pockets), `lib/` (the kinds, below), `sprocketTables.ts` (the catalog, the enums and data in `sprocketTables.gen.fs`,
the Part Studio's configuration, and FRCDesign's manifest `sprockets.gen.json`). `vendor/` holds WCP's drawings,
`wcp-sprockets.json`, what's read from WCP's STEP files, and `measured-sprockets.json`, what's read from the other
vendors' (below).

Unreleased. It's a part set (`[parts.sprockets]`, see docs/featurescripts/parts.md) with no frontend document yet, so
it can be built and test-released to a library, but not released. Its Part Studio, Sprocket, is built from its
definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySprocket` | Sprocket | A sprocket from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this sprocket for this chain, change the chain. (error) | The vendor makes no sprocket for this chain | Chain | none |
| Selected vendor does not make this sprocket with this bore, change the bore. (error) | It makes none for this chain with this bore | Bore | none |
| Selected vendor does not make this sprocket with these teeth, change the teeth. (error) | It makes none for this chain on this bore with these teeth | Teeth | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Sprocket | The vendor's own: `16t Aluminum Double Hub Sprocket (#25 Chain, 1/2" Hex Bore)`, `#25 Billet Sprocket - 48T`, `50T 25 Chain 1.125 in. Bearing Bore Plate Sprocket` |

Each has its vendor (WCP, AndyMark, REV or ThriftyBot), its vendor's part number, and a search of its vendor's site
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

What's made is `CATALOG`. Its sprockets are built one of two ways.

### WCP's

WCP's (but WCP-0582) are as before: each belongs to a family (`STYLES`), whose plate, hub and chamfers are the same in
each of WCP's STEP files. The three 3/8 in hex hub sprockets WCP sells under VEX's part numbers are built this way too.

| Family | Plate | Hub | Teeth's chamfer (in from the face, down from the tip) | Source |
| --- | --- | --- | --- | --- |
| #25 hub | 0.110 in | 0.75 in (0.5625 in SplineXS and keyed, 0.6875 in rounded hex), 0.375 in long, through | 0.03 in, 0.125 in | WCP-0558, WCP-1019 |
| #35 hub | 0.169 in | 0.75 in (0.6875 in rounded hex), 0.531 in long, through | 0.0469 in, 0.1876 in | WCP-0973 |
| #25 hub, 3/8 in hex (VEX's) | 0.110 in | 1 in, 0.2512 in long, on one side | 0.0312 in, 0.125 in | 217-5833 |
| #25 plate | 0.118 in (3 mm) | none | 0.0279 in, 0.2646 in | WCP-1990 |
| #35 plate | 0.157 in (4 mm) | none | 0.0411 in, 0.1644 in | WCP-2001 |

A through hub's ends are chamfered 0.02 in, it's filleted 1 mm into the plate (but the 10 tooth and rounded hex
sprockets', which WCP leaves square), and its top end has a 1/16 in wide, 1/32 in deep slot across it along +Y. Each
bore is as WCP's STEP files have it (`BORES`): 1/2 in hex 0.502 in across its flats, 1/2 in
rounded hex 0.502 in rounded to 0.543 in, 3/8 in hex 0.376 in, SplineXS at its close fit, 8 mm with a 2 mm key 5 mm from
the axis, SplineXL, and HXL (core/bore.fs's `hxlBore`).

`vendor/wcp-sprockets.json` holds what `npx tsx featurescripts/sprockets/sprocketTables.ts measure <folder>` reads from
WCP's STEP files, downloaded into a folder from `https://wcproducts.info/files/frc/cad/<part number>.step` (1 to 4 MB
each, so they aren't kept):

- Each sprocket's clocking: the angle of a roller's seat, so its teeth line up with its pockets and engraving.
- Its engraving: the face it's on, the radii its letters lie between, and each letter with the angle of its center.
  WCP engraves `<teeth>T - #<chain>` and `WCP` 0.001 in deep, around the axis, the letters' tops facing out; the
  16 to 24 tooth #25 hub sprockets have only the first, on the plate, the SplineXS, keyed and 9 tooth ones both, on the hub's
  end, and the 3/8 in hex and 12 and 14 tooth steel ones none. Each letter's outline is kept once, from
  the sprocket engraving it largest (`SPROCKET_GLYPHS`); every face of the engraving is checked against the letter it's
  read as by its holes.
- A plate sprocket's pockets: every hole in its plate's bottom face but the bore, each outline kept once, turned so its
  centroid is on +X, with the angles each is turned to. The `wcpPlate` kind (below) reads them as shapes; no outline
  is kept in the tables.

### Measured

The rest are built from what `npx tsx featurescripts/sprockets/sprocketTables.ts layers <folder> [part numbers]`
(`measureLayers`) reads from each vendor's STEP file, `<part number>.step` in the folder, into
`vendor/measured-sprockets.json`. The files come from each vendor's site, and aren't kept (up to 4 MB each):

- AndyMark's: its product pages' STEP links, on `documents.andymark.com`.
- REV's: `https://www.revrobotics.com/content/cad/<part number>.STEP`, from its ION #25 and #35 Sprockets pages.
- The Thrifty Bot's: the Google Drive folders its #25 and #35 Small Drive, Flat Plate and Billet Sprockets pages link.
- WCP's Falcon pinion, WCP-0582: WCP's, as above.

`measureLayers`, for each:

1. Fuses its bodies (a few vendors model a sprocket in two), and turns it so its narrowest way across is along Z.
2. Finds its rows of teeth: the slices between the heights of its faces across the axis whose cut reaches halfway up
   its teeth. A row's ends are where its cut stops reaching that far, found by halving, so teeth narrowing into a hub
   with no face between them end there.
3. Centers it on the circle through its seats' bottoms (fitted again until it settles, as an odd number of teeth's
   bounds are off the axis), and its rows' middle on the origin, its hub along -Z where it has more on one side.
4. Reads its clocking from a row's outline: the angle of the point nearest the axis. Its core is that point's distance
   less 0.01 in.
5. Reads each row's chamfer from how far its cut reaches at heights in from each face: how far in from the tips it
   starts at the face, and how far in from the face it reaches the tips. Conical or rounded, it's cut as a cone, from
   ANSI's tips.
6. Finds its coaxial cones beside its rows, at least 0.003 in tall: chamfers on its hub and bore, and countersinks.
   Each is read as its heights, its radii there, and whether material is inside it, by most of a dozen points round it.
7. Cuts it in layers between the heights of its faces across the axis, less than 0.012 in apart taken as one (which
   leaves out engraving), and its rows' and cones' ends. Each is cut within its core in a row, and out to halfway up
   its teeth elsewhere:
   at its middle, or at its fuller end where it's beside a cone. Its bore, the hole round the axis, is filled and
   measured (its nearest and furthest from the axis, and the angle of the furthest). Slices whose sections are the
   same are one layer.

The measurements run one STEP file to a process: OpenCascade runs out of memory, or crashes, over many in one.

### Kinds

A measured sprocket, and a WCP plate's pockets, are built by its kind: a builder from a few dimensions, measured off
what's read of its STEP file when `fs gen` writes the tables. `lib/kinds.ts` lists the kinds, and each kind's file in
`lib/` lists its sprockets:

| Kind | Sprockets | Built as | Tolerance |
| --- | --- | --- | --- |
| `wcpPlate` | WCP's #25 and #35 plates | Its family's plate, cut by hole rings, slots and windows clipped round bosses | 0.5% |
| `hub` | AndyMark's, REV's and The Thrifty Bot's hub sprockets, and WCP-0582 | Turned | 11% |
| `double` | The doubles: two rows of teeth and a spacer | Turned | 3% |
| `plate` | AndyMark's, REV's and The Thrifty Bot's plates | Turned, cut by hole rings, slots, windows and bands | 3% |
| `billet` | REV's and The Thrifty Bot's billets, pocketed from both faces | Turned, cut by its pockets: hexes, windows, bands, holes and outlines | 7% |

A turned sprocket (`lib/turned.ts`, `buildTurned`) is its rows of ANSI teeth, each out from a little inside its core
(`sketchAnsiSprocketProfile` with a `core`), and a section revolved about the axis, united. The section is each
layer's outer radius, from bottom to top, sloped down each cone on it that isn't a countersink. A cone reaching into
the teeth stops at its layer's radius: the teeth are the rows'.

Its pockets are read off each layer's holes (`lib/pockets.ts`'s `readLoop`), each as the first shape it fits. Arcs
of one circle are joined first, as a measured loop splits a circle where it crosses an axis.

- a hole: a circle;
- a slot: the hull of two circles, where holes overlap;
- a hex: a hexagon, its corners filleted, as The Thrifty Bot's hub pockets;
- a window: one of a ring between spokes of one width, its corners filleted (`windowSection`, `core/windows.fs`);
- a band: a window with parallel sides, between circles about the axis, its corners filleted;
- an outline: any other loop, kept as its entities.

Pockets at one angle in touching layers are one pocket, cut between the lowest and highest. Pockets cut the same
heights are one group, each shape drawn at every angle it's at (`cutPockets`, `sprocketPockets.fs`). A pocket reaching
a face is cut from past it. A hub's marking groove, where a layer's edge reaches in to its bore, is a slot from the
axis out past the hub.

Then it cuts the bore, and revolves away its rows' chamfers and what's past each of its bore's countersinks
(`coneTriangle`), one by one, so a countersink is smooth. The bore is its `BoreSpec`: hexes turned to the vendor's
corner, 1.125 in round 1.126 in, MAXSpline at no fit, and the Falcon spline WCP-0582's own outline (`SPROCKET_BORES`).

A WCP plate (`lib/wcp.ts`) is its family's plate, cut by the pockets read off WCP's outlines: 0.196 in hole rings,
slots where two overlap, and windows. A window clipped round the 0.25 in bosses on the holes 1.118 in out is
`clippedWindowSection` (`core/windows.fs`): the boss's arc stands in for the window's edge, filleted into the rest. Its
inner edge and fillets are the others' in its ring.

Every measured sprocket has a kind: none is built from its layers.

The geometry tests (`fs/tests/featurescript/sprockets-*.test.ts`) build every sprocket a kind lists, a few kinds to a
file; REV's #35 billets, the slowest to build, have one of their own. Each must be one part with its part number and published weight, a turned one its STEP file's width to
0.002 in, and its STEP file's volume to the kind's tolerance.

### The feature

`librarySprocket`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Sketches its plate's teeth with ANSI B29.1's tooth form (`sketchAnsiSprocketProfile`, `ansiToothForm`), clocked as
   the vendor's are, and extrudes it through the plate. Per gap: a seating curve, then each side's working curve, a line
   tangent to it and to the topping curve, and the topping curve out to the outside diameter, `P (0.6 + cot(180°/N))`.
   WCP's sprockets have this form: their seats, working and topping curves' centers, and tips measure it. A measured
   sprocket has a row of these for each of its rows, and its section or layers (above).
3. Revolves a WCP hub's half section (`SPROCKET_HUBS`), and unions it and the plate.
4. Cuts its teeth's chamfers: a wedge revolved past each face of each row (`chamferSections`). A chamfer whose edge
   on the face would be within 0.002 in of a corner of the tooth form is made smaller, at its angle, so its edge is
   0.002 in out past the corner (`clearOfCorners`).
5. Cuts its bore with core/bore.fs's `boreTool`, turned as its vendor's is, and a keyway where it has one; or a
   measured bore's outline.
6. Cuts the slot across a WCP hub's top, its pockets (`cutPockets`), and its engraving 0.001 in deep into its face.
7. Adds its mate connectors on the axis: at the origin pointing up (`mateConnector`); its top, pointing up
   (`topMateConnector`); and its bottom, pointing down (`bottomMateConnector`). Then it deletes the sketches and sets
   the part's properties (`setPartProperties`, in `core/libraryPart.fs`).

Every operation is one the offline renderer models (see docs/featurescripts/rendering.md): the bore is cut with
`boreTool` rather than `cutBores`, which tracks its edges for a chamfer.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- The Thrifty Bot's 22 tooth aluminum 1/2 in hex hub sprocket (ELEV-DRIVE-003), in FRCDesignLib, isn't made: The
  Thrifty Bot publishes no STEP file for it.
- FRCDesignLib's legacy AndyMark plates (32, 38 and 66 tooth #25; 22 and 24 tooth #35) and its 40 tooth #35 black
  AndyMark plate aren't made.
- A turned sprocket is a revolved section, its rows of teeth, and pockets cut straight through between two heights.
  Its hub's chamfers are cones; fillets (tori) where a hub meets a plate are steps, as are countersinks on pockets and
  bolt holes. Anything across the axis (set screw holes) is left out, and engraving less than 0.012 in deep too. Its
  teeth are ANSI's, not its vendor's.
- Built offline, each kind's sprockets are within its tolerance of their STEP files' volumes. The furthest:
  - `wcpPlate`: WCP-2002, 0.36% heavy.
  - `hub`: REV-21-3706 and REV-21-3707, 11 tooth #35, 10.8% and 10.5% light; REV-21-2015 and REV-21-3714, 6% light.
    Their teeth flare into their hubs past their rows, which the measurements don't reach. The rest are within 5%.
  - `double`: TTB-0258, 2.6% light.
  - `plate`: am-4792, 2.6% light.
  - `billet`: REV-21-3731, the 80 tooth #35, 6.2% heavy; REV's other #35 billets up to 5.5% heavy.
- Pockets that fit none of the shapes are kept as outlines: each one loop of lines and arcs, its exact edge in one
  layer, cut between two heights.
  - REV-21-1972: its six windows. Two have a straight inner edge, and four wrap round a boss with straight runs
    where WCP's have fillets.
  - REV's billets (REV-21-3370 to REV-21-3386, REV-21-3718 to REV-21-3731): truss pockets between slanted spokes, pockets
    bounded by a chord beside the bore, and bands notched by a step in their inner edge. Each has its own angles and
    fillets, so no one shape fits a ring of them.
  - The Thrifty Bot's #35 billets (TTB-0245, TTB-0249, TTB-0285): windows whose sides are arcs.
- Published weights: the rest of AndyMark's sprockets, The Thrifty Bot's and WCP-0582 have none, so they weigh what
  their material does. AndyMark's and The Thrifty Bot's stores list shipping weights only.
- Just inside a corner of the tooth form, a chamfer's edge takes OpenCascade minutes to cut: TTB-0247's and TTB-0283's
  (84 tooth #35) was 0.0007 in inside the working curve's end, and took 113 s. `clearOfCorners` moves such an edge
  out past the corner, making their chamfers 0.0027 in narrower than measured.
- The offline evaluator's OpenCascade (wasm) fails or crashes now and then after building many sprockets in one
  process: "memory access out of bounds", or Node dying while compiling it. Each such sprocket builds alone.
- Every measured 8 mm keyed bore is WCP's: 8 mm, with a 2 mm key 5 mm from the axis.
- WCP's 16 to 18 tooth #25 hub sprockets' older models place their seats a few thousandths off ANSI's; they're built
  to ANSI.
- WCP-1019's and WCP-1020's SplineXS bores are none of std's fits: their volumes are 1.7% and 0.8% more than at the
  close fit, the nearest.
- WCP's working curves measure 0.0003 in smaller in radius than ANSI's.
- The letters are WCP's outlines, each placed rigidly at its angle, so a letter's baseline is straight where WCP's
  follows the arc. They stay outlines (`SPROCKET_GLYPHS`): a letter is a font's shape, with no dimensions to measure,
  and the offline evaluator doesn't draw sketch text.
