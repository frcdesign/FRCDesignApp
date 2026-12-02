# Sprockets

## Summary

Every vendor's sprockets FRCDesignLib carries, generated for FRCDesignApp: `librarySprocket`, built in one Part
Studio whose configuration sets every parameter. It makes:

- WCP's: every #25 and #35 sprocket on WCP's #25 Sprockets, #35 Sprockets and HXL Plate Sprockets pages but the chain
  in tube ones, and WCP's Falcon spline pinion (WCP-0582);
- AndyMark's, REV's, VEX's and The Thrifty Bot's: every sprocket in FRCDesignLib's Sprockets & Chain Accessories
  document, but The Thrifty Bot's 22 tooth aluminum hub sprocket (below).

Files: `sprockets.fs` (the feature), `sprocketTables.ts` (the catalog, the enums and data in `sprocketTables.gen.fs`,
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
| Selected vendor does not make this bore, change the bore. (error) | The vendor makes no sprocket with this bore | Bore | none |
| Selected vendor does not make this sprocket with this many teeth, change the teeth. (error) | It makes none on this bore with these teeth | Teeth | none |
| Selected vendor does not make this sprocket for this chain, change the chain. (error) | It makes none on this bore with these teeth for this chain | Chain | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Sprocket | The vendor's own: `16t Aluminum Double Hub Sprocket (#25 Chain, 1/2" Hex Bore)`, `#25 Billet Sprocket - 48T`, `50T 25 Chain 1.125 in. Bearing Bore Plate Sprocket` |

Each has its vendor (West Coast Products, AndyMark, REV Robotics, VEX Robotics or The Thrifty Bot) and its vendor's
part number. Steel is `STEEL`. Aluminum is 7075 (`ALUMINUM_7075`) for WCP's, VEX's and REV's MAXSpline #25 hub
sprockets, and 6061 (`ALUMINUM`) for the rest, as each vendor lists it. Every one is general black (`BLACK`).

## How it works

The configuration asks Vendor, Bore, Teeth and Chain, in that order, each laid out by `LookupTable` (see
docs/featurescripts/fs-cli.md's "Configured Part Studios"): an input shows only where more than one of its options is
made with the choices before it. Vendor is WCP, AM, REV, VEX or TTB. Bore is SplineXS, 1/2 in hex, HXL, 1/2 in rounded
hex, 3/8 in hex, 8 mm keyed (CIM and NEO), SplineXL, MAXSpline, 1.125 in round (a bearing's seat) or Falcon spline.

A Teeth option names the material too, as `16T Aluminum` and `16T Steel`. Where a vendor makes two of a kind on a bore,
it names which too: `16T Aluminum (Single Hub)` and `16T Aluminum (Double)`, a double sprocket, two rows of teeth for
chain in tube; `48T Aluminum (Plate)` and `48T Aluminum (Billet)`. Chain shows where a vendor makes a tooth count for
both. The dialog is a flat list of the same enums, with no conditions.

What's made is `CATALOG`. Its sprockets are built one of two ways.

### WCP's

WCP's (but WCP-0582) are as before: each belongs to a family (`STYLES`), whose plate, hub and chamfers are the same in
each of WCP's STEP files. VEX's three 3/8 in hex hub sprockets, which WCP sells, are built this way too.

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
  centroid is on +X (`SPROCKET_POCKETS`), with the angles each is turned to.

### Measured in layers

The rest are built from what `npx tsx featurescripts/sprockets/sprocketTables.ts layers <folder> [part numbers]`
(`measureLayers`) reads from each vendor's STEP file, `<part number>.step` in the folder, into
`vendor/measured-sprockets.json`. The files come from each vendor's site, and aren't kept (up to 4 MB each):

- AndyMark's: its product pages' STEP links, on `documents.andymark.com`.
- REV's: `https://www.revrobotics.com/content/cad/<part number>.STEP`, from its ION #25 and #35 Sprockets pages.
- VEX's, which WCP sells now: `https://wcproducts.info/files/frc/cad/<part number>.step`, and those missing there from
  VEX's #25 Sprockets CAD archive (`vexrobotics.com/cadmodels/archive/download/product_id/2332`, as the Internet
  Archive keeps it).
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

`librarySprocket` builds it as its rows of ANSI teeth, each out from a little inside its core
(`sketchAnsiSprocketProfile` with a `core`), and each layer extruded from its section (`sketchSection`), united.
It cuts its bore, then revolves away its rows' chamfers and what's past each of its bore's countersinks
(`coneTriangle`), one by one, so a countersink is smooth. A hub's chamfers (cones facing out) are left square: the
offline evaluator fails cutting some (REV-21-2019's and REV-21-3706's). The bore is its `BoreSpec`: hexes turned to the vendor's corner, 1.125 in round 1.126 in, MAXSpline at no fit,
and the Falcon spline WCP-0582's own outline (`SPROCKET_BORES`).

The measurements run one STEP file to a process: OpenCascade runs out of memory, or crashes, over many in one.

### The feature

`librarySprocket`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Sketches its plate's teeth with ANSI B29.1's tooth form (`sketchAnsiSprocketProfile`, `ansiToothForm`), clocked as
   the vendor's are, and extrudes it through the plate. Per gap: a seating curve, then each side's working curve, a line
   tangent to it and to the topping curve, and the topping curve out to the outside diameter, `P (0.6 + cot(180°/N))`.
   WCP's sprockets have this form: their seats, working and topping curves' centers, and tips measure it. A measured
   sprocket has a row of these for each of its rows, and its layers (above).
3. Revolves a WCP hub's half section (`SPROCKET_HUBS`), and unions it and the plate.
4. Cuts its teeth's chamfers: a wedge revolved past each face of each row (`chamferSections`).
5. Cuts its bore with core/bore.fs's `boreTool`, turned as its vendor's is, and a keyway where it has one; or a
   measured bore's outline.
6. Cuts the slot across a WCP hub's top, its pockets through it, and its engraving 0.001 in deep into its face.
7. Adds its mate connectors on the axis: at the origin pointing up (`mateConnector`); its top, pointing up
   (`topMateConnector`); and its bottom, pointing down (`bottomMateConnector`). Then it deletes the sketches and sets
   the part's properties (the bearings' `setBearingProperties`).

Every operation is one the offline renderer models (see docs/featurescripts/rendering.md): the bore is cut with
`boreTool` rather than `cutBores`, which tracks its edges for a chamfer.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- The Thrifty Bot's 22 tooth aluminum 1/2 in hex hub sprocket (ELEV-DRIVE-003), in FRCDesignLib, isn't made: The
  Thrifty Bot publishes no STEP file for it.
- FRCDesignLib has no #35 1.125 in round VEX Part Studio, so VEX's #35 plate sprockets (217-2644 to 217-2688) aren't
  made. Its legacy AndyMark plates (32, 38 and 66 tooth #25; 22 and 24 tooth #35), its 40 tooth #35 black AndyMark
  plate, and VEX's 66 tooth #25 plate (217-2628) aren't either.
- A measured sprocket's layers are prismatic but for its bore's countersinks. Its hub's chamfers are square corners. Slopes that aren't coaxial cones are steps,
  each layer cut at its middle: fillets (tori) where a hub meets a plate, and countersinks on pockets and bolt holes.
  Anything across the axis (set screw holes) is left out, and engraving less than 0.012 in deep too. Its teeth are
  ANSI's, not its vendor's.
- Built offline, every measured sprocket is within 11% of its STEP file's volume: half within 1.5%, 119 of 126
  within 5%. The furthest are REV's small steel and MAXSpline hub sprockets (REV-21-2014, -2015, -3706, -3707, -3714),
  6 to 11% light, whose teeth narrow into their hubs; and REV's #35 billet sprockets of 76 and 80 teeth, 5 to 6% heavy.
- REV-21-3374 and REV-21-3386 build as three bodies offline: the sprocket and two slivers 0.25 in or more across.
- Every measured 8 mm keyed bore is WCP's: 8 mm, with a 2 mm key 5 mm from the axis.
- WCP's 16 to 18 tooth #25 hub sprockets' older models place their seats a few thousandths off ANSI's; they're built
  to ANSI.
- WCP-1019's and WCP-1020's SplineXS bores are none of std's fits: their volumes are 1.7% and 0.8% more than at the
  close fit, the nearest.
- WCP's working curves measure 0.0003 in smaller in radius than ANSI's.
- The letters are WCP's outlines, each placed rigidly at its angle, so a letter's baseline is straight where WCP's
  follows the arc.
