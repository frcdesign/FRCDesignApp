# Sprockets

## Summary

WCP's sprockets, generated for FRCDesignApp: `librarySprocket`, built in one Part Studio whose configuration sets every
parameter. It makes every #25 and #35 sprocket on WCP's #25 Sprockets, #35 Sprockets and HXL Plate Sprockets pages: hub
sprockets, plate sprockets (SplineXL and HXL bore), and #25 chain in tube sprockets. Files: `sprockets.fs` (the
feature), `sprocketTables.ts` (the catalog, the enums and data in `sprocketTables.gen.fs`, the Part Studio's
configuration, and FRCDesign's manifest `sprockets.gen.json`). `vendor/` holds WCP's drawings, and
`wcp-sprockets.json`, what's read from WCP's STEP files (below).

Unreleased. It's a part set (`[parts.sprockets]`, see docs/featurescripts/parts.md) with no frontend document yet, so
it can be built and test-released to a library, but not released. Its Part Studio, Sprocket, is built from its
definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySprocket` | Sprocket | A sprocket from WCP, centered at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| WCP does not make this sprocket with this many teeth, change the teeth. (error) | WCP makes none on this bore with these teeth | Teeth | none |
| WCP does not make this sprocket for this chain, change the chain. (error) | WCP makes none on this bore with these teeth for this chain | Chain | none |
| WCP does not make this sprocket in this material, change the material. (error) | WCP makes none of these in this material | Material | none |
| WCP does not make this sprocket in this type, change the type. (error) | WCP makes none of these in this type | Type | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Sprocket | WCP's own: `16t Aluminum Double Hub Sprocket (#25 Chain, 1/2" Hex Bore)`, `60t Aluminum Plate Sprocket (#25 Chain, HXL Bore)` |

Each has West Coast Products as its Vendor and WCP's part number (VEX's, `217-5833`, for the three 3/8 in hex hub
sprockets WCP sells). Aluminum ones are 7075 (`ALUMINUM_7075`), steel ones 4140 (`STEEL`); every one is black
anodized or black oxide, so general black (`BLACK`).

## How it works

The configuration asks Bore, Teeth, Chain, Material and Type, in that order, each laid out by `LookupTable` (see
docs/featurescripts/fs-cli.md's "Configured Part Studios"): an input shows only where more than one of its options is
made with the choices before it. Bore is SplineXS, 1/2 in hex, HXL, 1/2 in rounded hex, 3/8 in hex, 8 mm keyed or
SplineXL; HXL and SplineXL bores are plate sprockets. Chain shows where WCP makes a tooth count for both. Material
shows for the #25 16 tooth and #35 12, 15 and 18 tooth hex hub sprockets, which WCP sells in steel and aluminum. Type
shows for the #25 16, 17 and 18 tooth aluminum hex sprockets, which WCP also sells as chain in tube sprockets. The
dialog is a flat list of the same enums, with no conditions.

What's made is `CATALOG`: every sprocket on WCP's pages, with its name and weight as WCP lists them. Each belongs to a
family (`STYLES`), whose plates, hub and chamfers are the same in each of WCP's STEP files:

| Family | Plates | Hub | Teeth's chamfer (in from the face, down from the tip) | Source |
| --- | --- | --- | --- | --- |
| #25 hub | 0.110 in | 0.75 in (0.5625 in SplineXS and keyed, 0.6875 in rounded hex), 0.375 in long, through | 0.03 in, 0.125 in | WCP-0558, WCP-1019 |
| #35 hub | 0.169 in | 0.75 in (0.6875 in rounded hex), 0.531 in long, through | 0.0469 in, 0.1876 in | WCP-0973 |
| #25 hub, 3/8 in hex (VEX's) | 0.110 in | 1 in, 0.2512 in long, on one side | 0.0312 in, 0.125 in | 217-5833 |
| #25 chain in tube | two 0.095 in, 0.25 in apart | 20 mm, 0.49 in long, through both | 0.0225 in, 0.125 in | WCP-0087 |
| #25 plate | 0.118 in (3 mm) | none | 0.0279 in, 0.2646 in | WCP-1990 |
| #35 plate | 0.157 in (4 mm) | none | 0.0411 in, 0.1644 in | WCP-2001 |

A through hub's ends are chamfered 0.02 in, it's filleted 1 mm into the plate (but the 10 tooth and rounded hex
sprockets', which WCP leaves square), and its top end has a 1/16 in wide, 1/32 in deep slot across it along +Y. Each
bore is as WCP's STEP files have it (`BORES`): 1/2 in hex 0.502 in across its flats (0.504 in for chain in tube), 1/2 in
rounded hex 0.502 in rounded to 0.543 in, 3/8 in hex 0.376 in, SplineXS at its close fit, 8 mm with a 2 mm key 5 mm from
the axis, SplineXL, and HXL (core/bore.fs's `hxlBore`).

`vendor/wcp-sprockets.json` holds what `npx tsx featurescripts/sprockets/sprocketTables.ts measure <folder>` reads from
WCP's STEP files, downloaded into a folder from `https://wcproducts.info/files/frc/cad/<part number>.step` (1 to 4 MB
each, so they aren't kept):

- Each sprocket's clocking: the angle of a roller's seat, so its teeth line up with its pockets and engraving.
- Its engraving: the face it's on, the radii its letters lie between, and each letter with the angle of its center.
  WCP engraves `<teeth>T - #<chain>` and `WCP` 0.001 in deep, around the axis, the letters' tops facing out; the
  16 to 24 tooth #25 hub sprockets have only the first, on the plate, the SplineXS, keyed and 9 tooth ones both, on the hub's
  end, and the chain in tube, 3/8 in hex and 12 and 14 tooth steel ones none. Each letter's outline is kept once, from
  the sprocket engraving it largest (`SPROCKET_GLYPHS`); every face of the engraving is checked against the letter it's
  read as by its holes.
- A plate sprocket's pockets: every hole in its plate's bottom face but the bore, each outline kept once, turned so its
  centroid is on +X (`SPROCKET_POCKETS`), with the angles each is turned to.

`librarySprocket`:

1. Resolves each choice with the bearings' `resolveChoices`: a hidden input keeps whatever it was last set to, so it
   stands for the one option made there. Anything else not made is an error.
2. Sketches each plate's teeth with ANSI B29.1's tooth form (`sketchAnsiSprocketProfile`, `ansiToothForm`), clocked as
   WCP's are, and extrudes it through the plate. Per gap: a seating curve, then each side's working curve, a line
   tangent to it and to the topping curve, and the topping curve out to the outside diameter, `P (0.6 + cot(180°/N))`.
   WCP's sprockets have this form: their seats, working and topping curves' centers, and tips measure it.
3. Revolves its hub's half section (`SPROCKET_HUBS`), and unions it and the plates.
4. Cuts its teeth's chamfers: a wedge revolved past each face of each plate (`chamferSections`).
5. Cuts its bore with core/bore.fs's `boreTool`, turned as WCP's is, and a keyway where it has one.
6. Cuts the slot across its hub's top, its pockets through it, and its engraving 0.001 in deep into its face.
7. Adds its mate connectors on the axis: at the origin pointing up (`mateConnector`); its top, pointing up
   (`topMateConnector`); and its bottom, pointing down (`bottomMateConnector`). Then it deletes the sketches and sets
   the part's properties (the bearings' `setBearingProperties`).

Every operation is one the offline renderer models (see docs/featurescripts/rendering.md): the bore is cut with
`boreTool` rather than `cutBores`, which tracks its edges for a chamfer.

There are no `try`s.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there, and no connector has been fastened to.
- WCP's 16 to 18 tooth #25 hub and chain in tube sprockets' older models place their seats a few thousandths off ANSI's,
  and WCP-0089's tips are 0.027 in larger than ANSI's outside diameter; they're built to ANSI.
- WCP's working curves measure 0.0003 in smaller in radius than ANSI's.
- The letters are WCP's outlines, each placed rigidly at its angle, so a letter's baseline is straight where WCP's
  follows the arc.
