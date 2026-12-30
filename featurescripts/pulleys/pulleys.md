# Pulleys

## Summary

FRCDesign's library pulleys, generated for FRCDesignApp: `libraryPulley`, the HTD 5mm, GT2 3mm and RT25 timing pulleys of
WCP, AndyMark, Last Anvil, REV and The Thrifty Bot that FRCDesignLib carries. They're built in one Part Studio whose
configuration sets every parameter. `libraryPlainPulley`, in a second, has the ones without teeth: WCP's belt idler
(WCP-1472) and AndyMark's winch spools (am-4647_1500 and am-4647_2000). Files:

- `pulleys.fs`: the feature.
- `pulleyBody.fs`: `buildPulley`, which builds every pulley, and `buildPlainPulley`, which turns the ones without teeth.
- `pulleyTables.ts`: the catalog and every pulley's dimensions. It makes the enums and data in `pulleyTables.gen.fs`,
  the Part Studio's configuration, and FRCDesign's manifest `pulleys.gen.json`.
- `vendor/`: WCP's drawings of its aluminum HTD pulleys.

Every dimension is measured from its vendor's STEP file, which isn't kept, but for AndyMark's 24T and 42T plastic ones, below. WCP's download from
`https://wcproducts.info/files/frc/cad/<part number>.step`, and the rest from their product pages.

It's a part set (`[parts.pulleys]`, see docs/featurescripts/parts.md), not released yet. Its Part Studios, Pulley and
Toothless pulley, are built from its definition's `STUDIOS`, never by hand.

## Strings

Its labels, descriptions and messages are in [pulleys.strings.txt](pulleys.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this pulley for this belt, change the belt. | The vendor makes none for this belt | Belt | none |
| Selected vendor does not make this pulley with this bore, change the bore. | None for this belt with this bore | Bore | none |
| Selected vendor does not make this pulley with these teeth, change the teeth. | None with this many teeth in this bore | Teeth | none |
| Selected vendor does not make this pulley in this width, change the width. | None this wide | Width | none |
| Selected vendor does not sell this combination, change the highlighted input. | A toothless pulley the vendor doesn't sell | The first input nothing is sold with | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Pulley | Its vendor's name for it: WCP's `24t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2" Hex Bore)`, REV's `GT2 3mm NEO Pinion Pulley - 8mm Keyed - 16T`, AndyMark's `24 Tooth 0.5 in. Hex Bore 5 mm HTD 9 mm Wide Aluminum Pulley` |

An aluminum one is Aluminum - 6061 (`ALUMINUM`). AndyMark's plastic ones are Polycarbonate (`POLYCARBONATE`), as its
pages say, REV's Nylon 6/6 (`NYLON`), and WCP's HXL ones Nylon 12 (`NYLON_12`): WCP lists them as 3D printed (SLS). Each is black (`BLACK`) but
AndyMark's aluminum ones, which are clear anodized (`MEDIUM_GRAY`).

Where its vendor publishes its weight, that is its mass override (`PUBLISHED_WEIGHTS`), exactly as published: WCP's and
AndyMark's in pounds, Last Anvil's in ounces. Its Vendor is its vendor's full name, as the bearings' is, with its part
number, and its product page as its Description. Bores are labeled and ordered as every part set's are
(`core/lib/bores.ts`).

## How it works

The configuration asks Vendor, Belt, Bore, Teeth and Width, laid out by `LookupTable` as the bearings' are, so each
offers only what's made with the choices before it, and is shown only where more than one is. Teeth names the
material, as `24T Aluminum`. Where a vendor makes two alike, the other says how it differs (`VARIANT_NAMES`): Last
Anvil's reinforced ones, as `24T Aluminum (Reinforced)`, AndyMark's 42T without flanges that goes
beside its flanged one, as `42T Plastic (Extension)`, and WCP's older 12T SplineXS pinions, with longer teeth, as
`12T Aluminum (Long)`. The default is FRCDesign's most used, WCP's 24T, 9 mm wide, hex pulley (WCP-0564).

What each vendor makes:

- WCP, HTD 5mm: SplineXS 12T to 36T and 1/2 in hex 15T to 36T, each 9 mm or 15 mm wide, and the 12T SplineXS Long
  (WCP-1017 and WCP-1018), its teeth 14.9 mm and 27.5 mm long; HXL 30T to 72T, 9 mm wide or a
  5/16 in slice; 8 mm keyed 12T (9 and 15 mm) and 18T (9 mm); Falcon spline 12T, 15 mm.
- WCP, GT2 3mm: 1/2 in hex 24T, 36T, 48T and 60T, 9 mm; SplineXS and Falcon spline 16T, 9 and 15 mm; 550 and 775
  motor 12T, 9 mm.
- AndyMark, HTD 5mm: 1/2 in hex 24T aluminum, 9 and 18 mm; 39T plastic (its kit, two halves) for two 15 mm belts, its
  bore taking AndyMark's hubs (Hub); 3/8 in hex 14T plastic, 9 mm; 3/8 in and
  1/2 in hex 24T plastic, 9 mm; 42T plastic with a 1.125 in bearing's pocket in each end, 15 mm, and its extension.
- Last Anvil (LAI), HTD 5mm: 1/2 in hex 18T to 36T, 9 mm, and reinforced (thicker flanges) 24T to 36T, 9 mm.
- REV, GT2 3mm: 550 motor 12T, 9 mm; 8 mm keyed 16T, 15 mm.
- REV, RT25: 1/2 in hex 12T, 1/2 in wide, and 16T, 1/2 in and 1 in wide; its MAXSpline plastic kits, 24T to 64T, each of which
  makes a 1/2 in or 1 in wide pulley under one part number.
- The Thrifty Bot, HTD 5mm: 11T 8 mm keyed, Falcon spline and SplineXS, and 48T with a 1.125 in bearing bore, each
  18.5 mm.

Each pulley is centered on the origin, along Z, and the same each side of its middle. `buildPulley` makes it from its
`Shape`:

1. Its hub and flanges are one profile (`hubProfile`), revolved. Its `faces`, from the axis out, are each a diameter
   and a height: a boss, a pocket's floor, the hub. Outside them is its `flange`: flat, or flared away from the teeth
   by `rise` from `flatDiameter` to its rim.
2. Its bore is cut through:
   - a hex across its flats, or WCP's HXL (`hxlBore`);
   - a SplineXS or MAXSpline shaft's profile;
   - the Falcon's spline, its 14 teeth drawn with straight flanks (`falconOutline`);
   - a round bore, with a keyway toward +Y where it has one (`keyedOutline`).
3. Its `holes` (rings of a bolt circle's clearance holes) and `windows` (sectors of an annulus) are cut, windows
   through or from each side down to `floor`. A hole may have a
   hex pocket for a nut in each end, down to `nutFloor`.
4. Its teeth are Robot pulley's grooves for its belt, without the clearance it adds for printing
   (`sketchPulleyGrooves`), as a ring united with the hub. The ring
   reaches 0.25 mm into the hub and halfway into each flange, so they overlap rather than meet face to face, which
   brepkit can't unite. They go on last, as cutting a part with so many faces is slow offline.
5. Its `holes` are marked as a #10 screw's clearance, which all are.
6. A `mateConnector` is at the origin, Z along the axis. A `topMateConnector` and `bottomMateConnector` are on its ends,
   pointing out of it.

WCP's aluminum HTD pulleys share a shape per tooth count (`HTD_SHAPES`), at both widths and bores. A hex one has a
bigger boss, but the 15T, which has none. Its molded HXL ones (`HXL_SHAPES`) are 9 mm wide with flanges, or a 5/16 in.
slice without. Every other pulley has its own entry in `SHAPES`.

`pulleys.test.ts` builds one of each shape and checks its size and volume against its vendor's model.
`npm run fs -- render pulleys --check-all` builds them all.

## Issues found

- FRCDesignLib also carries these, which aren't here: their vendors' sites have no STEP file of them.
  - The Thrifty Bot's 1/2 in hex (15T to 36T) and SplineXS (18T to 48T) pulleys: their pages have a drawing only.
  - AndyMark's 24T plastic pulley with a nub bore (am-3401) and its extension (am-3404): its page doesn't give their bores.
- AndyMark's 24T and 42T plastic pulleys (am-3402, am-3403, am-2234b and am-2813) are its pages' tooth count, flange, width, bore
  and bolt circle. Their flanges' thickness, the 42T's bearing pockets' depth and all their windows are assumed from its photos.
- FRCDesignLib's Width options for AndyMark's plastic pulleys (single and double) aren't AndyMark's: here each is the
  kit AndyMark sells.
- WCP sells its Falcon spline HTD 12T 15 mm wide (WCP-0319), not 9 mm as FRCDesignLib lists it.
- Detail too fine to matter on a robot is left out:
  - engraving, the notch in a hub's end, and fillets;
  - countersinks at a bore's ends, and a molded flange's rim's chamfer and round;
  - Last Anvil's reinforced pulleys' screw holes, and the molded pulleys' screw holes, pins and sockets;
  - the cavities inside WCP's 9 mm molded pulleys, so their solids are bigger than WCP's. Their mass is WCP's.
- A slice's windows are one even ring of 12, where WCP's from 48T up are two uneven rows.
- The teeth are Robot pulley's grooves (goBILDA's HTD, Gates' GT2), not each vendor's own. Most parts are within 5% of their models' volume. The
  others are:
  - Last Anvil's reinforced 24T (240328) and AndyMark's 39T (am-2361a), 7% over, as their small holes are left out;
  - The Thrifty Bot's 11T keyed and Falcon ones (TTB-0061, TTB-0062), 10% under;
  - WCP's molded ones, over by more, as their cavities are left out.
- Robot pulley's GT2 12T teeth's tips are only 0.013 mm wide, which brepkit can't unite, so those pulleys' are cut back
  to 10.6 mm (`tipDiameter`).
- WCP's flanges on its 14T, 16T, 18T, 20T, 30T and 36T HTD pulleys bend right at the teeth's tips. Here they bend 0.5 mm
  past them, as brepkit can't unite a flange grazing the teeth. Their rims are as wide.
- REV's RT25 pulleys' lands are 0.31 mm inside the pitch circle, where the shared groove's are 0.56 mm. Their volumes are 3%
  under their models', and the 12T's 6%.
- AndyMark's winch spools' small cuts round their hubs are left out, so they're 3% over their models' volume.
- These publish no weight, so their mass is their material's: REV's (REV-21-1908, REV-21-1909, and its RT25 ones), The Thrifty Bot's
  (TTB-0061, TTB-0062, TTB-0125, TTB-0128), and AndyMark's 14T (am-4960).
- AndyMark's 39T kit's weight, 0.32 lb, is the kit's as sold, its screws included.
- AndyMark's aluminum pulleys have steel flanges formed onto a 2024 aluminum body; here they're one part of 6061, and
  their published weight is what they weigh.
- Some of WCP's published weights don't follow their sizes: its 24T GT2 hex pulley (WCP-0662) weighs 0.016 lb, a
  third of its 36T, and its 30T SplineXS ones less than its 24T (pocketed, so maybe so). They're used as published.
- WCP-1017's and WCP-1018's names follow WCP's pattern: its page couldn't be read when they were added. Check them
  against it.
- REV's plastic pulleys (REV-25-2224 to REV-25-2284) are its drawings' size, and solid, where the real ones are two hollow halves:
  - Their mass is estimated: their halves' and spacer's volume in REV's models, at 1.36 g/cm³ for glass-filled nylon, without screws.
    Weigh one to confirm it.
  - Left out: their screws, the two notches in each face, and the seams between their pieces.
  - Their holes are turned 30° from REV's drawings, so their bore is placed as other MAXSpline parts' are.
- None of the geometry has run in Onshape.
