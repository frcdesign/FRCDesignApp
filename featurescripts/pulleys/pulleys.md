# Pulleys

## Summary

FRCDesign's library pulleys, generated for FRCDesignApp: `libraryPulley`, the HTD 5mm and GT2 3mm timing pulleys of
WCP, AndyMark, Last Anvil, REV and The Thrifty Bot that FRCDesignLib carries, built in one Part Studio whose configuration sets
every parameter. Files:

- `pulleys.fs`: the feature.
- `turnedPulley.fs`: `buildTurnedPulley`, which builds every pulley a kind measures.
- `lib/`: the kinds (`lib/kinds.ts`), each measuring its pulleys' dimensions from their layers: `lib/turned.ts` and
  `lib/molded.ts`.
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

Every other pulley is centered too, and built by its kind (`lib/kinds.ts`) from what's measured of its vendor's model.
Both kinds are built by `buildTurnedPulley`:

1. Its teeth, Robot pulley's profile for its belt (`sketchPulleyProfile`), from `teethBottom` to `teethTop`: where
   its vendor's teeth are. Their middle is cut out to 0.025 mm inside its `coreRadius`, so the rest overlaps them.
2. Its `profile` revolved about the axis: its hub, flanges and their flares, chamfers, counterbores, pockets turned
   about the axis, and a round bore. Each loop is revolved on its own, and the bodies united.
3. Its `posts` added: round bosses parallel to the axis, each its own profile revolved about its own axis.
4. Its `holes` cut, the same way: screw holes, countersunk and counterbored ones included; its `pockets`, each a
   sector of an annulus; and its countersinks about the axis (`cones`).
5. Its bore cut through, where it isn't round: a hex across its flats (an HXL one with its corners filleted), a
   SplineXS shaft's profile with its tips cut back, or its outline (8 mm keyed, Falcon).
6. A molded one's engraving, as below; then its mate connectors, as an aluminum one's.

The kinds measure each from its layers (`turnedFields`):

1. Each layer's faces are spans out from the axis: a face round the axis spans from its hole to its outside, its
   outside taken as a circle as big. A round hole is the profile's; any other (a bore, a recess with lobes) leaves the
   biggest circle about the axis it holds, and is cut on its own. A face beside the axis spanning most of its annulus
   (a hub its notch cuts open) spans from the axis; a round one is a post; any other (lettering) is left out.
2. The profile is these spans' outline, layer on layer, a sloped layer's spans straight from its bottom's to its top's.
   A stair of layers up to 0.3 mm tall and 1 mm deep, a slope cut in layers, is straightened through each riser's
   middle.
3. Round holes and posts off the axis, followed up through the layers, each outlined as the profile is; those alike as
   far out are one entry, with each one's angle.
4. Other holes in a face are pockets: each its nearest and farthest from the axis, as wide as gives its area, centered
   on its centroid, joined up through layers where they're alike. Ones under 1 mm² or 0.1 mm deep are lettering, left
   out.
5. Its `coreRadius` is how far its layers reach within its teeth, and its bore is the narrowest hole about the axis that
   isn't round.

The turned kind (`lib/turned.ts`) is every measured pulley but AndyMark's 39T kit: WCP's GT2, keyed and Falcon
pulleys, their flanges pressed on; REV's, AndyMark's aluminum ones, Last Anvil's and The Thrifty Bot's, each machined
from one piece; and AndyMark's 14T plastic pulley, its halves' pins and sockets its posts and holes. The molded kind
(`lib/molded.ts`) is WCP's HXL pulleys, measured from `hxl-sections.json` the same way:

1. Its teeth across 7/16 in. (WCP-2042's 0.444 in.), or a slice's 5/16 in.
2. On a 9 mm one, a flat flange each side, 1.5 mm thick, from the core to the drawing's Outer Diameter, chamfered
   toward the teeth and rounded on its face (`MOLDED_SHAPES`), revolved with its profile.
3. Its core is WCP's: the recess in each face, the screws' counterbores, clearance and pilot holes, the bosses each half
   stands in the other's sockets (on a slice, standing out of its faces), and the pockets between its ribs.
4. WCP's engraving, cut 0.3 mm into each flange's face as above, each reading from its own side (`arcTextFacing`).

AndyMark's 39T kit is still built from its vendor's model in layers (`layeredBody`):

1. Its teeth, as above, their middle cut out to 0.025 mm inside its core radius (0.25 mm inside their roots).
2. The rest, in layers: each is its vendor's model cut between two heights, within the core radius between the teeth's
   ends and whole beyond them, extruded between those heights (`extrudeLayers`, each section drawn by `skSection`). A
   layer whose section slopes between its ends is lofted from its bottom's section to its top's instead (`loftLayer`),
   each loop on its own and its holes cut from its outline: a loop alike at both ends is extruded. The bodies are united
   eight at a time (`uniteBodies`).
3. Its bore, cut once through the layers (`cutBores`, with its measured outline), where `pulleyTables.ts`
   (`throughBore`) could take it out of them.

`measurePulley` (in `pulleyTables.ts`) measures each pulley but WCP's molded ones:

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

`measureSections` measures WCP's molded pulleys the same way, between the heights of their faces across the axis,
within their core radius: inside their teeth's roots and their engraving.

Every dimension is measured from its vendor's STEP file. `pulleys.test.ts` builds WCP's aluminum HTD ones (hex and
SplineXS, with and without a boss, pocketed, both widths) and checks each is WCP's size and within 3% of its volume
(`WCP_MODELS`, as OpenCascade read their STEP files). It builds every pulley a kind lists, and checks it's one part,
its model's width and size across within 0.05 mm (a molded one's across its flanges, the drawing's; a slice's no wider
than its teeth's lands), and its volume within its kind's tolerance: 4% for both, 8% for The Thrifty Bot's 11T, whose
teeth are fuller than Robot pulley's. It checks AndyMark's 24T aluminum pulley's countersunk bore is cones, not steps,
and within 1% of its model's volume. AndyMark's 39T kit, slow to build offline, is left to `fs render`.

## Issues found

- FRCDesignLib also carries these, which aren't here: their vendors' sites have no STEP file of them.
  - The Thrifty Bot's 1/2 in hex (15T to 36T) and SplineXS (18T to 48T) pulleys: their pages have a drawing only.
  - AndyMark's 24T plastic pulleys come as separate halves and an extension, with a STEP file of each, and its 42T
    only as the extension: neither is one model to measure.
- FRCDesignLib's Width options for AndyMark's plastic pulleys (single and double) aren't AndyMark's: here each is the
  kit AndyMark sells.
- WCP sells its Falcon spline HTD 12T 15 mm wide (WCP-0319), not 9 mm as FRCDesignLib lists it.
- A kind's pulley is its model approximated, from the sections the model was measured in:
  - its outline is straightened where steps between sections stand in for a slope: a draft or fillet is its chord;
  - a pocket is a ring sector, as long round as it is wide where the model's is a kidney or a triangle;
  - engraving, and a notch in a hub's end, are left out: pockets under 1 mm² are taken for lettering;
  - a boss and the socket it sits in are revolved alike, so a gap between them closes.
- AndyMark's 39T kit (am-2361a) alone is still layered. Its halves are each 15 mm, with drafted kidney windows, and
  sections with nothing between its core and teeth, so its outline doesn't close. Its layers are most of
  `pulleyTables.gen.fs` (0.4 MB of 0.56 MB). How fast Onshape regenerates them is untried.
- The Thrifty Bot's 48T bearing bore pulley's part number isn't on its page. `TTB-48T` stands in, and is the part
  number the app shows for it. Replace it once The Thrifty Bot publishes the real one.

- The teeth are Robot pulley's profile, not WCP's. WCP's 12T and 15T grooves are the same shape (1.499 mm arcs with
  0.432 mm fillets) a little deeper, and its other sizes are spline fits of it. So parts are up to 3% heavier.
- WCP-2576's flange rims are cut square to their 15° flare; here they're cylinders.
- WCP-1017 and WCP-1018, WCP's older 12T SplineXS motor pinions with longer teeth, are left out: each configuration
  is one part, and WCP-2576 and WCP-2577 match the rest of the family.
- WCP-1634 (18T, 9 mm, SplineXS) also has a notch on its -Z end; only the +Z one is cut.
- Letter widths, and so the engraving's spacing, are Onshape's Open Sans, not WCP's font.
- The Thrifty Bot's 11T pulleys (TTB-0061, TTB-0062, TTB-0125) are 7% lighter than their models, the most
  of any kind's pulley; the rest are within 2.5%.
- Robot pulley's grooves are shallower than WCP's HXL pulleys': they are up to 3.5% heavy.
- Offline, a 9 mm molded pulley takes 15 to 30 seconds to build, as do WCP-1178, WCP-1179 and TTB-0125; the rest
  take under 6. OpenCascade doesn't give its
  memory back: every kind's pulley in one process runs it out, so each kind's tests are their own file.
- WCP's molded pulleys' material, Nylon 6/6, is a guess: WCP calls them plastic. Check it against a weight WCP publishes.
- WCP's models of its molded pulleys include thread-forming screws, three (six on the 60T and 72T), which hold
  a 9 mm one's halves together: Torx pan heads 4.06 mm across, threads about 2 mm across and 9.7 mm long. They aren't
  modeled: the fasteners set has only machine screws.
- None of the geometry has run in Onshape.
