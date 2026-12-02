# Pulleys

## Summary

FRCDesign's library pulleys, generated for FRCDesignApp: `libraryPulley`, the HTD 5mm and GT2 3mm timing pulleys of
WCP, AndyMark, Last Anvil, REV and The Thrifty Bot that FRCDesignLib carries, built in one Part Studio whose configuration sets
every parameter. Files:

- `pulleys.fs`: the feature.
- `pulleyTables.ts`: the catalog and every pulley's dimensions, which make the enums and data in
  `pulleyTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `pulleys.gen.json`. Run as
  `npx tsx featurescripts/pulleys/pulleyTables.ts measure <folder of STEP files> [part number...]`, it measures
  vendors' models into `vendor/measured.json`.
- `vendor/`: WCP's drawings; `hxl-sections.json`, WCP's molded pulleys' sections (`pulleyTables.ts sections
  <folder>`); and `measured.json`, every other pulley's measurements. The STEP files these were measured from aren't
  kept: WCP's download from `https://wcproducts.info/files/frc/cad/<part number>.step`, and the rest from their
  product pages.

Unreleased. It's a part set (`[parts.pulleys]`, see docs/featurescripts/parts.md) with no frontend document yet, so it
can be built (`fs build pulleys`) and test-released to a library, but not released. Its Part Studio, Pulley, is built
from its definition's `STUDIOS`, never by hand.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryPulley` | Pulley | A pulley from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this pulley for this belt, change the belt. (error) | The vendor makes none for this belt | Belt | none |
| Selected vendor does not make this pulley with this bore, change the bore. (error) | None for this belt with this bore | Bore | none |
| Selected vendor does not make this pulley with these teeth, change the teeth. (error) | None with this many teeth in this bore | Teeth | none |
| Selected vendor does not make this pulley in this width, change the width. (error) | None this wide | Width | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Pulley | Its vendor's name for it: WCP's `24t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2" Hex Bore)`, REV's `GT2 3mm NEO Pinion Pulley - 8mm Keyed - 16T`, AndyMark's `24 Tooth 0.5 in. Hex Bore 5 mm HTD 9 mm Wide Aluminum Pulley` |

An aluminum one is Aluminum - 6061 (`ALUMINUM`), a plastic one Nylon 6/6 (`NYLON`). Each is black (`BLACK`) but
AndyMark's aluminum ones, which are clear anodized (`MEDIUM_GRAY`). Its Vendor is its vendor's short name (WCP,
AndyMark, LAI, REV, ThriftyBot), with its part number, and its product page as its Description, set by
`setPartProperties`. Bores are labeled and ordered as every part set's are (`core/lib/bores.ts`).

## How it works

The configuration asks Vendor, Belt, Bore, Teeth and Width, laid out by `LookupTable` as the bearings' are, so each
offers only what's made with the choices before it, and is shown only where more than one is. Teeth names the
material, as `24T Aluminum`, as the gears' and sprockets' do, and Last Anvil's reinforced ones say so, as
`24T Aluminum (Reinforced)`. The default is FRCDesign's most used, WCP's 24T, 9 mm wide, hex pulley (WCP-0564).
What each vendor makes:

- WCP, HTD 5mm: SplineXS 12T to 36T and 1/2 in hex 15T to 36T, each 9 mm or 15 mm wide; HXL 30T to 72T, 9 mm wide or a
  5/16 in slice; 8 mm keyed 12T (9 and 15 mm) and 18T (9 mm); Falcon spline 12T, 15 mm.
- WCP, GT2 3mm: 1/2 in hex 24T, 36T, 48T and 60T, 9 mm; SplineXS and Falcon spline 16T, 9 and 15 mm; 550 and 775
  motor 12T, 9 mm.
- AndyMark, HTD 5mm: 1/2 in hex 24T aluminum, 9 and 18 mm; 39T plastic (its kit, two halves) for two 15 mm belts, its
  bore taking AndyMark's hubs (Hub); 3/8 in hex 14T plastic, 9 mm.
- Last Anvil (LAI), HTD 5mm: 1/2 in hex 18T to 36T, 9 mm, and reinforced (thicker flanges) 24T to 36T, 9 mm.
- REV, GT2 3mm: 550 motor 12T, 9 mm; 8 mm keyed 16T, 15 mm.
- The Thrifty Bot, HTD 5mm: 11T 8 mm keyed, Falcon spline and SplineXS, and 48T with a 1.125 in bearing bore, each
  18.5 mm.

Each aluminum pulley is centered on the origin, along Z:

1. Its teeth are Robot pulley's HTD 5 mm profile (`sketchPulleyProfile`), extruded both ways across its inner width:
   0.405 in. at 9 mm, 0.7175 in. at 15 mm.
2. Its hub, and its boss where it has one, are revolved beyond the teeth: the hub reaches 1.75 mm past them (0.75 mm
   past the flanges), and the boss (7/16 in. on SplineXS, 3/4 in. on hex) to the pulley's ends. Pulleys with no boss
   (12T SplineXS, 15T hex) have their hub reach their ends. The 30T and 36T are pocketed from the boss out, down to a
   1/8 in. web, the pocket's floor filleted 1 mm.
3. A flange each side: a 1 mm ring on the hub, flat to its flat diameter, then flared away from the teeth (9.5° to
   15°) to its rim, as WCP's pressed flanges are. It's united with the pulley, which is one part.
4. Its bore is cut through: WCP's 1/2 in. hex, 0.05 mm over across its flats, or a SplineXS shaft's profile at no fit
   (`SPLINE_XS_BORES`), with its teeth's tips cut back to WCP's 7.134 mm circle.
5. A 1/16 in. notch is cut across its +Z end, toward +Y, from the bore through the boss (or 1 mm into a hub without
   one).
6. WCP's engraving is etched 0.001 in. deep into the +Z flange's flat: `24T - HTD 5mm` round the top, centered on +Y,
   and `WCP` round the bottom, each reading clockwise with its letters' tops outward. Each letter is its own sketch,
   placed round the circle (`arcText`), in a band as tall as WCP's.
7. A `mateConnector` is at the origin, Z along the axis; a `topMateConnector` and `bottomMateConnector` are on its ends,
   pointing out of it.

Every other pulley is centered too, and built from its vendor's own model (`layeredBody`):

1. Its teeth, Robot pulley's profile for its belt (`sketchPulleyProfile`), from `teethBottom` to `teethTop`: where
   its vendor's teeth are. Their middle is cut out to 0.025 mm inside its core radius (0.25 mm inside their roots), so
   the layers overlap them.
2. The rest, in layers: each is its vendor's model cut between two heights, within the core radius between the teeth's
   ends and whole beyond them, extruded between those heights (`extrudeLayers`, each section drawn by `skSection`). Its
   hub, flanges, pockets and holes are in them. A layer whose section slopes between its ends is lofted from its
   bottom's section to its top's instead (`loftLayer`), each loop on its own and its holes cut from its outline: a loop
   alike at both ends is extruded. The bodies are united eight at a time (`uniteBodies`).
3. Its bore, cut once through the layers (`cutBores`, with its measured outline), where `pulleyTables.ts`
   (`throughBore`) could take it out of them: the narrowest hole about the axis, inside every other. A layer with a
   wider hole there (a counterbore, a bearing's seat) keeps its own.
4. Its cones about its axis (countersinks, chamfers, flanges' flares) cut smooth: each layer across one is its section
   at the cone's fuller end, and what's between the cone and that end (a hole's whole inside, a rim's to 0.05 mm past
   it), revolved about the axis, is cut away.
5. Its mate connectors, as an aluminum one's.

`measurePulley` (in `pulleyTables.ts`) measures each:

1. It reads the model's solids but its screws and nuts: those under 3% of its biggest's volume (5% for AndyMark's 39T
   kit, whose screws are bigger). It fuses them into one where OpenCascade can.
2. It finds its axis, the line its cylinders and cones turn about, weighted by their area, and moves the model so the
   axis is Z, centered along it.
3. Its teeth are where most faces between their roots and lands, neither planes across Z nor turned about it, reach.
4. Its cones about the axis (`axialCones`) are found, each where its sliver is empty all the way round (16 angles), so
   cutting it cuts nothing else. A hole's cone is fuller where it's narrower; a rim's where it's wider.
5. Layers are cut between every height where a face lies across Z, the teeth's ends, and the ends of its cones and
   every other curved face. A layer across a cone takes its section at the cone's fuller end, its arcs on the cone moved
   to the cone there. Any other layer takes its sections at both its ends: one layer if they're the same, a loft if
   they match loop for loop (as many loops, each within 1.5 mm in place and size), else steps at most 0.25 mm tall.
   Sections are cut at a layer's end, which its neighbor shares, but 0.003 mm inside it where a face lies across Z
   there.
6. A layer thinner than 0.08 mm, an edge's sliver, takes the one below's section, but not across the teeth's ends; a
   vendor's engraving, 0.001 in. deep, is a layer of its own. Layers with the same section are joined.
7. Generating the tables (`builtLayers`), each spline is drawn as lines and arcs within 0.005 mm of its samples. A
   sloped layer thinner than 0.3 mm, or whose ends don't match edge for edge, is two flat halves: its bottom's section,
   then its top's.
8. It records the model's volume and size, which `pulleys.test.ts` checks the built pulley against.

A molded (HXL) pulley is built the same way, from WCP's model (`layeredBody`):

1. Its teeth, Robot pulley's profile again, across 7/16 in. (WCP-2042's 0.444 in., or a slice's 5/16 in.), with their
   middle cut out to its core radius: inside their roots and the engraving.
2. On a 9 mm one, a flat flange each side, 1.5 mm thick, from the core to the drawing's Outer Diameter, chamfered
   toward the teeth and rounded on its face.
3. Its core, in layers: each is WCP's model (its halves, the screws left out) cut between two heights of its faces
   across the axis, within the core radius, and extruded between them. They hold the pockets inside its bore (molded
   from where its halves meet, so they're closed inside a 9 mm one), its ribs and screw bosses, and the holes and nut
   pockets through it. Each layer is a sketch of its section (`skSection`, from numbers in millimeters, which keep the
   Feature Studio small), its faces found by a point in each. Each loop's pieces are joined end to end, and arcs too
   short to be arcs drawn as lines, as `joined` does when it's generated. Its HXL bore is WCP's, cut once through them,
   as a measured pulley's is.
4. WCP's engraving, cut 0.3 mm into each flange's face as above, each reading from its own side (`arcTextFacing`).

Every dimension is measured from its vendor's STEP file. `pulleys.test.ts` builds WCP's aluminum HTD ones (hex and
SplineXS, with and without a boss, pocketed, both widths) and checks each is WCP's size and within 3% of its volume
(`WCP_MODELS`, as OpenCascade read their STEP files); two molded slices against WCP's volumes, screws left out; and
one measured pulley of each vendor and belt, and each kind of bore but AndyMark's 3/8 in. hex, against its model's
width (exactly), size across (within 0.5 mm) and volume (within 4%; 8% for The Thrifty Bot's 11T, whose teeth are
fuller than Robot pulley's). It checks AndyMark's 24T aluminum pulley's countersunk bore is cones, not steps, and within
1% of its model's volume. The slowest pulleys to build offline (9 mm molded ones, AndyMark's 14T) are left to
`fs render`.

## Issues found

- FRCDesignLib also carries these, which aren't here: their vendors' sites have no STEP file of them.
  - The Thrifty Bot's 1/2 in hex (15T to 36T) and SplineXS (18T to 48T) pulleys: their pages have a drawing only.
  - AndyMark's 24T plastic pulleys come as separate halves and an extension, with a STEP file of each, and its 42T
    only as the extension: neither is one model to measure.
- FRCDesignLib's Width options for AndyMark's plastic pulleys (single and double) aren't AndyMark's: here each is the
  kit AndyMark sells.
- WCP sells its Falcon spline HTD 12T 15 mm wide (WCP-0319), not 9 mm as FRCDesignLib lists it.
- A layered pulley's sloped faces are straight from one layer's end to the other's: a fillet is its chord. Where a
  layer's ends don't match loop for loop (a draft running into a rib), it's steps at most 0.25 mm tall. A sloped layer
  thinner than 0.3 mm, or whose ends don't match edge for edge, is a step at its middle.
- Lofts are ruled, from each loop to its match: Onshape's opLoft may line the loops' vertices up differently than
  OpenCascade's, which is untried.
- Engraving is the vendor's where its model has it (WCP's keyed, Falcon HTD and GT2 SplineXS pulleys, AndyMark's 14T,
  Last Anvil's). WCP's GT2 hex, Falcon GT2 and motor pinions, REV's, The Thrifty Bot's and AndyMark's aluminum
  models have none. AndyMark's 39T kit is measured as before, engraving merged away: measuring it with engraving kept
  crashes OpenCascade every time.
- The Thrifty Bot's 48T bearing bore pulley's part number isn't on its page. `TTB-48T` stands in, and is the part
  number the app shows for it. Replace it once The Thrifty Bot publishes the real one.

- The teeth are Robot pulley's profile, not WCP's. WCP's 12T and 15T grooves are the same shape (1.499 mm arcs with
  0.432 mm fillets) a little deeper, and its other sizes are spline fits of it. So parts are up to 3% heavier.
- WCP-2576's flange rims are cut square to their 15° flare; here they're cylinders.
- WCP-1017 and WCP-1018, WCP's older 12T SplineXS motor pinions with longer teeth, are left out: each configuration
  is one part, and WCP-2576 and WCP-2577 match the rest of the family.
- WCP-1634 (18T, 9 mm, SplineXS) also has a notch on its -Z end; only the +Z one is cut.
- Letter widths, and so the engraving's spacing, are Onshape's Open Sans, not WCP's font.
- WCP's molded pulleys' sections are measured between the heights of their flat faces, never lofted, so their molds'
  drafts are steps.
- Layers are most of `pulleyTables.gen.fs` (about 2.8 MB: WCP's molded pulleys most of it, AndyMark's 39T kit 0.4 MB):
  whether Onshape takes a Feature Studio that big, and how fast it regenerates 20 to 90 layers, is untried.
- Offline, a 9 mm molded pulley took 2½ to 8 minutes to build (the 72T longest) and up to 750 MB of OpenCascade's
  memory, which it doesn't give back: `fs render` building several in one process (`--check-all`, `--all`, or a page of
  them all) crashes, and so do several such processes at once. Build them a few to a process, a process at a time.
  These times are from before bores were cut once and splines drawn as arcs, which isn't yet timed.
- A molded pulley's bore is WCP's, from its sections, not `core/bore.fs`'s `hxlBore` (from WCP's HXL sprockets).
- Their material, Nylon 6/6, is a guess: WCP calls them plastic. Check it against a weight WCP publishes.
- WCP's models of its molded pulleys include thread-forming screws, three (six on the 60T and 72T), which hold
  a 9 mm one's halves together: Torx pan heads 4.06 mm across, threads about 2 mm across and 9.7 mm long. They aren't
  modeled: the fasteners set has only machine screws.
- None of the geometry has run in Onshape.
