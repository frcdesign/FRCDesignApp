# Pulleys

## Summary

FRCDesign's library pulleys, generated for FRCDesignApp: `libraryPulley`, WCP's HTD 5 mm timing pulleys, aluminum with
SplineXS and 1/2 in. hex bores and molded plastic with HXL bores, built in one Part Studio whose configuration sets
every parameter. Files: `pulleys.fs` (the feature), `pulleyTables.ts` (the catalog and every pulley's dimensions: the
enums and data in `pulleyTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest
`pulleys.gen.json`), and `vendor/` (WCP's drawings, its aluminum pulleys' STEP files gzipped, and
`hxl-sections.json`, its molded pulleys' sections, measured from their STEP files by
`npx tsx featurescripts/pulleys/pulleyTables.ts sections <folder>`).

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
| Selected vendor does not make this pulley with this bore, change the bore. (error) | The vendor makes none with this bore | Bore | none |
| Selected vendor does not make this pulley with these teeth, change the teeth. (error) | None with this many teeth in this bore | Teeth | none |
| Selected vendor does not make this pulley in this width, change the width. (error) | None this wide | Width | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Pulley | WCP's: `24t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2" Hex Bore)`, `30t x 5/16" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)` |

An aluminum one is Aluminum - 6061 (`ALUMINUM`; WCP's are 6061-T6), a molded one Nylon 6/6 (`NYLON`), each black
(`BLACK`) as WCP's are, with West Coast Products as its Vendor and its part number.

## How it works

The configuration asks Vendor (WCP alone, so it's fixed), Bore (SplineXS, 1/2 in hex or HXL), Teeth and Width, laid out
by `LookupTable` as the bearings' are, so each offers only what WCP makes with the choices before it: 12T to 36T in
SplineXS, 15T to 36T in hex, each 9 mm or 15 mm wide; 30T to 72T in HXL, 9 mm wide or a 5/16 in slice. The default is
FRCDesign's most used, the 24T, 9 mm wide, hex pulley (WCP-0564).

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

A molded (HXL) pulley is centered too, and built from WCP's own model (`moldedBody`):

1. Its teeth, Robot pulley's profile again, across 7/16 in. (WCP-2042's 0.444 in., or a slice's 5/16 in.), with their
   middle cut out to its core radius: inside their roots and the engraving.
2. On a 9 mm one, a flat flange each side, 1.5 mm thick, from the core to the drawing's Outer Diameter, chamfered
   toward the teeth and rounded on its face.
3. Its core, in layers: each is WCP's model (its halves, the screws left out) cut between two heights of its faces
   across the axis, within the core radius, and extruded between them. They hold its HXL bore, the pockets inside it
   (molded from where its halves meet, so they're closed inside a 9 mm one), its ribs and screw bosses, and the holes
   and nut pockets through it. Each layer is a sketch of its section (`sketchSection`, from numbers in millimeters,
   which keep the Feature Studio small), its faces found by a point in each. Each loop's pieces are joined end to end,
   and arcs too short to be arcs drawn as lines, as `joined` does when it's generated.
4. WCP's engraving, cut 0.3 mm into each flange's face as above, each reading from its own side (`arcTextFacing`).

Every dimension is measured from WCP's STEP files. `pulleys.test.ts` builds aluminum ones (hex and SplineXS, with and
without a boss, pocketed, both widths) and checks each is WCP's size and within 3% of its volume, and two molded slices
against WCP's volumes, screws left out. A 9 mm molded one takes two to three minutes to build offline, so the tests
leave them to `fs render`.

## Issues found

- The teeth are Robot pulley's profile, not WCP's. WCP's 12T and 15T grooves are the same shape (1.499 mm arcs with
  0.432 mm fillets) a little deeper, and its other sizes are spline fits of it. So parts are up to 3% heavier.
- WCP-2576's flange rims are cut square to their 15° flare; here they're cylinders.
- WCP-1017 and WCP-1018, WCP's older 12T SplineXS motor pinions with longer teeth, are left out: each configuration
  is one part, and WCP-2576 and WCP-2577 match the rest of the family.
- WCP-1634 (18T, 9 mm, SplineXS) also has a notch on its -Z end; only the +Z one is cut.
- Letter widths, and so the engraving's spacing, are Onshape's Open Sans, not WCP's font.
- A molded pulley's sections are flat layers, so its molds' drafts are steps.
- The molded pulleys' data is most of `pulleyTables.gen.fs` (about 2 MB): whether Onshape takes a Feature Studio that
  big, and how fast it regenerates 20-odd layers, is untried.
- Offline, a 9 mm molded pulley takes 2½ to 8 minutes to build (the 72T longest) and up to 750 MB of OpenCascade's
  memory, which it doesn't give back: `fs render` building several in one process (`--check-all`, `--all`, or a page of
  them all) crashes, and so do several such processes at once. Build them a few to a process, a process at a time.
- A molded pulley's bore is WCP's, from its sections, not `core/bore.fs`'s `hxlBore` (from WCP's HXL sprockets).
- Their material, Nylon 6/6, is a guess: WCP calls them plastic. Check it against a weight WCP publishes.
- WCP's models of its molded pulleys include thread-forming screws, three (six on the 60T and 72T), which hold
  a 9 mm one's halves together: Torx pan heads 4.06 mm across, threads about 2 mm across and 9.7 mm long. They aren't
  modeled: the fasteners set has only machine screws.
- None of the geometry has run in Onshape.
