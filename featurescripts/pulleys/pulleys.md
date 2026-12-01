# Pulleys

## Summary

FRCDesign's library pulleys, generated for FRCDesignApp: `libraryPulley`, WCP's aluminum HTD 5 mm timing pulleys with
SplineXS and 1/2 in. hex bores, built in one Part Studio whose configuration sets every parameter. Files: `pulleys.fs`
(the feature), `pulleyTables.ts` (the catalog and every pulley's dimensions: the enums and data in
`pulleyTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `pulleys.gen.json`), and `vendor/`
(WCP's STEP files, gzipped, and drawings).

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
| Pulley | WCP's: `24t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2" Hex Bore)` |

Each is Aluminum - 6061 (`ALUMINUM`; WCP's are 6061-T6), black (`BLACK`) as WCP anodizes them, with West Coast Products
as its Vendor and its part number.

## How it works

The configuration asks Vendor (WCP alone, so it's fixed), Bore (SplineXS or 1/2 in hex), Teeth and Width (9 mm or 15
mm), laid out by `LookupTable` as the bearings' are. Teeth offers only what WCP makes with the bore: 12T to 36T in
SplineXS, 15T to 36T in hex. The default is FRCDesign's most used, the 24T, 9 mm wide, hex pulley (WCP-0564).

Each pulley is centered on the origin, along Z:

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
   placed round the circle (`arcText`), in a band as tall as WCP's. The evaluator draws no text, so pulleys `fs render`
   builds have none.
7. A `mateConnector` is at the origin, Z along the axis; a `topMateConnector` and `bottomMateConnector` are on its ends,
   pointing out of it.

Every dimension is measured from WCP's STEP files, and `pulleys.test.ts` builds four (hex and SplineXS, with and
without a boss, pocketed, both widths) and checks each is WCP's size, and within 3% of its volume.

## Issues found

- The teeth are Robot pulley's profile, not WCP's. WCP's 12T and 15T grooves are the same shape (1.499 mm arcs with
  0.432 mm fillets) a little deeper, and its other sizes are spline fits of it. So parts are up to 3% heavier.
- WCP-2576's flange rims are cut square to their 15° flare; here they're cylinders.
- WCP-1017 and WCP-1018, WCP's older 12T SplineXS motor pinions with longer teeth, are left out: each configuration
  is one part, and WCP-2576 and WCP-2577 match the rest of the family.
- WCP-1634 (18T, 9 mm, SplineXS) also has a notch on its -Z end; only the +Z one is cut.
- Letter widths, and so the engraving's spacing, are Onshape's Open Sans, not WCP's font.
- None of the geometry has run in Onshape.
