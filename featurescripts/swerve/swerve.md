# Swerve modules

## Summary

FRCDesign's library swerve modules, generated for FRCDesignApp: `librarySwerveModule`, each module one part, in one
Part Studio whose configuration sets every parameter. Files:

- `swerve.fs`: the feature.
- `swerveParts.fs`: the part builders.
- `swerveTables.ts`: the configuration and FRCDesign's manifest, `swerve.gen.json`.
- `lib/parts.ts`: the kinds of part.
- `models/<vendor>-<model>.json`: each model's options and placements.
- `parts/<vendor>.json`: each vendor's parts.

Unreleased. It's a part set (`[parts.swerve]`, see docs/featurescripts/parts.md) with no frontend document yet.

It holds:

- SDS's MK5n, MK5i, MK4 and MK4i, in the table below.
- REV's MAXSwerve, in all 48 of the configurations FRCDesign's studio offers: layout A or B, a NEO Vortex, Kraken X60,
  NEO or Falcon 500 driving, a NEO 550 steering, the spiky, treaded or molded wheel, and the motor controller bracket
  or not.
- The Thrifty Bot's Thrifty Swerve, below.
- WCP's X2 family: the X2 (Center, Left, Right), the X2i, and the X2t and X2c (Left, Right). Each offers its corner
  mount, with either support plate, and its tube mount, and its Molded, Treaded and Colson wheels. Their gear ratios,
  gear material and encoder aren't offered: they change no outside geometry.
- WCP's X2S and X2St (Left, Right), with the standard or lower support mount and the Molded or Billet wheel; the X and
  X Flipped, with the tube or corner mount and the Billet or Colson wheel; and the XS. Each drives with a Kraken X60,
  NEO Vortex, Falcon 500 or NEO, as WCP's assemblies offer. The X2S family steers with a Kraken X44, the X and X Flipped
  with any of the four, and the XS with a 775pro.

| Model | Options |
| --- | --- |
| MK5n | Layout A or B; drive motor Kraken X60, NEO Vortex, NEO or none; steering motor Kraken X44 or none; molded spike grip or billet with neoprene wheel; lift kit; L plate below the frame, below with lowering blocks, above or none; corner blocks below, above, both or none |
| MK5i | As the MK5n, with one layout, and a steering motor of Kraken X60, Kraken X44, NEO Vortex, NEO or none |
| MK4 | Drive and steering motors Kraken X60, NEO Vortex, NEO, Falcon 500, Falcon 500 (V3) or none; billet with nitrile or Colson wheel |
| MK4i | As the MK4, with an L plate below the frame, lowered, above or none, and corner blocks below the frame or none |

The MK4's Griplock wheel and the NEO V1.0 are left out. The Griplock's STEP didn't measure. The NEO V1.0 is the same
motor part set option as the NEO.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `librarySwerveModule` | Swerve module | A swerve module from FRCDesign's library, in the corner of a frame at the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this model, change the model. (error) | The vendor makes no such model | Model | none |
| Selected model does not offer this option, change it. (error) | The model has no such layout, motor, wheel, lift kit, L plate, corner blocks, mount or motor controller bracket | That option | none |
| Module's parts don't make one part. (error) | A model's parts for these options don't all touch | none | none |

The configuration only offers what each model has, so the first two show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Module | The model's name, and its layout where it has more than one: `MK5n Swerve Module (A)` |

Its vendor is the module's vendor's full name. It has no material: its parts are of several. Its part number is the
model's `partNumbers`, and its mass is overridden to the model's `weights`, the vendor's published weight without
motors, plus each chosen motor's published mass.

## How it works

A module is built from parts, each a kind `lib/parts.ts` describes and `buildSwervePart` builds:

- `layers`: a plate or block, its exact section between each two heights.
- `cylinder`: a gear, pulley, bearing or standoff.
- `belt`: the band round two pulleys.
- `revolve`: a turned profile.
- `wheel`: one of the library's wheels (`buildWheel`).
- `motor`: the module's chosen drive or steering motor, from the motor part set (`buildMotor`).

Each part but a wheel or motor has its color, set on its faces so it survives the union.

Gears, pulleys and belts are simplified to cylinders and bands. Plates and blocks keep their outline, pockets and holes.

A model places its vendor's parts, each with a rigid transform: rows of `[R | t]`, `t` in inches, from the part's frame
into the feature's. That frame has the frame's outer corner at the origin, the frame's top at z = 0 and the module in
+X +Y. A placement with `when` is built only with the options it names, as the motor part set's operations are. So a
layout, a lift kit or an L plate is a set of placements, not code. The frame's face and the floor are heights with
`when` too: the first that meets the options holds.

Where the vendor makes one model, the feature takes it, whatever Model holds: the configuration hides Model there, and
can only fix a hidden input to one value. It resolves each hidden option to the one the model offers (`resolveOption`),
then:

1. Builds each placement its options meet, places it, and unites it with all built before it.
2. Fails unless that makes one part.
3. Adds mate connectors: where the frame meets the module, at the frame's outer corner, pointing up, and on the floor
   under the steering axis, pointing down.

## Measuring

Nothing here reads a STEP file. A vendor's parts are measured once, while writing `parts/<vendor>.json`:

1. `npx tsx fs/src/cli/export-step.ts list <documentId> <versionId>` lists a version's Part Studios and Assemblies.
2. `npx tsx fs/src/cli/export-step.ts <documentId> <versionId> <elementId> <name>.step [configuration]` exports
   one. Both call Onshape: ask before running them.
3. `npx tsx fs/src/cli/measure-solids.ts <name>.step` lists its solids. Give it solid indices to measure
   them: each solid's axis, its exact section layers between its flat faces, and its envelope cylinder.

The exports aren't kept: each model's `source` names the document and version they came from.

An index may name the axis to measure along, `<index>@x,y,z`. A plate standing on edge, such as a fork's side, is
measured across its face this way: along Z its section splits at its slots.

### SDS

`models/sds-*.json` and `parts/sds.json`. The MK5n and MK5i are FRCDesignLib's SDS Part Studios, each one united
solid, so a plate is read from the layer at its heights. The MK4 and MK4i are FRCDesign's Swerve assembly's, exported
with a solid per part, so each solid's flat runs are a `layers` part and its round faces cylinders. All are placed as
that assembly places them, its 45 degree steering undone.

- Each plate, housing or block is one `layers` part of at most 3 layers. A housing taller than that is split at its
  flat faces into parts stacked on each other.
- Each layer is a run of the measured layers, its section the fullest of theirs. So a pocket that stops short is
  filled, never cut through. The runs are chosen to fill the least, which keeps a pocket's floor as a layer of its own.
- Gears, hubs and standoffs end at the faces of what holds them, but for the union's sink below.
- The MK5's L plate clamps the frame through a spacer in its corner. A corner block on the same side stands in its
  place. With lowering blocks and a corner block below, a 0.875 in spacer joins the L plate to the block.
- The turret's fork is its sections across Z: its legs are each a `layers` part, its rounded edges stepped.
- Wheels are revolves of their measured profile, spokes filled. The wheel part set has none of SDS's wheels.
- Screw heads and the MK5's bevel pinion shaft are left out: they touch nothing else firmly enough to unite.
- The MK5 bearing's outer race is its own part, placed with and without the lift kit. The lift kit's turret has none.
- The MK4i's encoder bracket legs are 1 mm longer at each end, and its above-frame L plate's standoff reaches the
  bottom plate. Their exports leave out what joins them.
- The MK4's double gear on the steering axis (25T-50T in L1) is its two gears and the neck between them. FRCDesign's
  model has no fillet where they meet.

SDS publishes no part number for a module: its store's variants have none, and nor do its parts lists. Their weights,
without motors:

| Model | Weight (lb) | As SDS publishes it |
| --- | --- | --- |
| MK5n | 3.9 | Without the encoder and motors |
| MK5i | 4.1 | Without the encoder and motors |
| MK4 | 3.024 | 4.9 lb with two NEOs, less two NEOs at the motor part set's 0.4255 kg |
| MK4i | 4.124 | 6.0 lb with two NEOs, less two NEOs; it includes the encoder, lower mounting plate, hardware and wires |

The MK4's and MK4i's Falcon figures, 5.2 and 6.3 lb, give about the same.

Offline, OpenCascade's union drops bodies that only touch or whose faces coincide, so the measured parts overlap:

- Each cylinder is 0.02 mm thinner, and 0.5 mm longer at each end.
- A ring standing on a plate whose hole matches its bore has its bore filled.
- A boss whose outline runs within 0.1 mm of a plate's hole is 0.15 mm smaller.
- The MK5's lifted turret disc is 0.05 mm inside the MK5i housing's bore.
- The MK4's motor plates leave out the boss under them. They're solid from 0.25 mm into the top plate to 0.25 mm
  above it, their outline 0.15 mm smaller.
- The MK4's and MK4i's motors sink 0.25 mm into the plate they mount to.
- A model lists its parts so each touches one before it, motors last: the feature unites them one at a time.

Built, each default has the measured module's box to within 5 mm. Its volume, without motors:

| Model | Measured (cm³) | Built (cm³) |
| --- | --- | --- |
| MK5n | 1280 | 1265 |
| MK5i | 1436 | 1448 |
| MK4 | 536 | 642 |
| MK4i | 731 | 790 |

The MK4's is larger: its billet wheel's spokes are filled. The MK4i's export, SDS's simplified module, fills them too.
`fs/tests/featurescript/swerve-geometry.test.ts` checks these, and that a few variants make one part.

### REV's MAXSwerve

Measured from FRCDesign's Swerve document's REV MAXSwerve (Full Detail) assembly (`698e922b5304f1d6a2b06339`, version
`e2be45d7a7b04de7af674d87`, element `4dcccc6d387b373282509c0c`), whose STEP export has each part as its own solid. Its
frame turns -90° about Z into the feature's. Its default configuration is layout A, a NEO Vortex, the spiky wheel and
the bracket.

- Its two L plates, its fork's two sides, the cover under the top plate and the SPARK MAX are `layers`. Each solid's
  measured layers are folded into at most three, each run taking one of its sections. That's the one nearest the run's
  area, or for the fork's sides the largest, so their pieces stay joined.
- The motor controller bracket is a bent sheet, built as its flat legs, each a `layers` part in its own plane:
  - its two flanges, one layer each;
  - its fin's two sheets and the hem between them, three layers;
  - its two webs, one layer.

  Each leg is its exact section, holes included, and the bends are left square. It builds to 21,979 mm³ against REV's
  21,772 mm³.
- Standoffs, gears, bearings and the steering gearbox are cylinders, with a bore where every layer has one round the
  axis.
- Two turned parts are `revolve`s of their measured radii, with the fillet where a gear meets its narrower neck:
  - the drive's bevel pinion on its shaft, under the spur gear, with a 1 mm fillet;
  - the steering gear between its hubs, with 0.38 mm fillets.

  A scan of every solid's toroidal faces finds no other such fillet on a turned part.
- The wheel is a 3 in cylinder on the hub, as wide as each wheel's tread, read from the Swerve document's REV MAXSwerve
  (Simplified) Part Studio: the library has no MAXSwerve wheel. Its axle runs along the module's diagonal, as the
  assembly has it.
- The drive motor stands on the top plate over the steering axis, the NEO Vortex with its MAXSwerve shaft. The NEO 550
  stands on its gearbox. Both are the motor part set's, their bodies up.
- Layout B is layout A mirrored across the module's diagonal. A part that isn't symmetric across it has a mirrored copy,
  `<part>-b`, placed in B.

Screws, nuts and what's hidden inside the fork and wheel (bearings, the bevel gears, the drive shaft) are left out.

Its part number is REV-21-3005 for every option: REV sells the wheels and motors apart, and the kit holds the bracket.
REV publishes its weight only with a motor: 1720 g (3.80 lb) with a NEO. Its weight is that less the NEO's published
425.5 g, 2.853884 lb. REV doesn't say whether it counts the NEO 550, the wheel or the bracket, so it's the same for
every option.

Built, layout A with a NEO Vortex, the spiky wheel and the bracket is 781 cm³ against the export's 635 cm³: the gears
and the gearbox are solid cylinders. `fs/tests/featurescript/swerve-rev-geometry.test.ts` checks its bounds and
volume, and that a few variants make one part.

### The Thrifty Swerve

`models/ttb-thrifty-swerve.json` and `parts/ttb.json`, measured from FRCDesignLib's Thrifty Swerve Parts Part Studio
(version `d524f8760c41d6625026a6ec`), each of whose parts is its own solid. Its STEP export (14.5 MB) isn't kept in
`vendor/`.

The Part Studio has the frame's outer corner at (0.5, 0.5) mm, the module in -X -Y and the frame's top at
z = 58.737 mm. Its fixed parts turn 180 degrees about Z into the feature's frame. The turret and wheel turn 225
degrees about the steering axis, so the wheel rolls along X.

| Option | Offers |
| --- | --- |
| Drive motor | Kraken X60, NEO Vortex, NEO, None |
| Steering motor | Kraken X60, Kraken X44, NEO Vortex, NEO, None |
| Wheel | Billet, Colson, Griplock |
| L plate | Below frame (TTB-S-03 and its three 2 in. spacers), None |
| Corner blocks | None, Below frame (the corner billet block, in place of the spacers) |

What each part is built as:

- Plates and blocks, as `layers`: the main plate (TTB-S-01) and its 1/16 in. lip, the top plate (TTB-S-02), the bottom L plate (TTB-S-03),
  the turret plate (TTB-S-15), the fork's sides (TTB-S-04 and TTB-S-05) and the motor spacers (TTB-S-21, and TTB-S-21B
  under a Kraken X44). The corner block is its L outline and five holes.
- Cylinders: the standoffs and spacers, the shafts, the axle, the other gears (the 12T azimuth pinion, the azimuth ring, the
  idler gears and bevels) and the turret's X-contact bearing.
- Wheels, as `revolve`s with the measured tread and hub: no library wheel is the Thrifty Swerve's. Billet is the billet
  hub with its 4 in. by 1.25 in. tread; Colson is the 4 in. by 1.5 in. Colson with its hub; Griplock is the two hubs
  with a 4 in. by 1.5 in. tread. The hubs take VEX's Grip Lock wheel, sold for 1.5 in. wide forks such as SDS's MK4.
  Each wheel's hub reaches the bevel gear bolted to it: offline, uniting faces that lie on each other fails.
- Motors stand on the top plate, shaft down: the drive motor at (5.846, 2.25) in., the steering motor at (2.25, 5.846)
  in. The steering motor turns the azimuth pinion through its idler gear; the drive motor turns the turret's drive gear.
- The turret's compound drive gear is one `revolve`: its two gears, the neck between them with its 1 mm fillet into
  each, and the upper gear's recess round its hub. Its bore is filled to inside the shaft. The idler gears are single
  gears, cylinders like the rest.
- The main plate's lip is a part of its own: the plate already has three layers. It reaches 0.76 mm up into the plate
  to unite. It's placed last: united with the plate before the corner block, the block's union loses the plate. Its
  sides continue the plate's pocket walls and corner. Where they share a circle, its outline uses the plate's own arcs:
  arcs through different rounded points miss by microns, and the exact union then loses the plate.

The part number is TTB's SKU for the motor pinions chosen, from
[its product page](https://www.thethriftybot.com/products/thrifty-swerve): Kraken X60 and X44
`TTB-KRAKENX60-KRAKENX44`, Kraken X60 driving and 8 mm keyed (NEO or NEO Vortex) steering
`TTB-SWERVE-KRAKEN-DRIVE-8MM-ROTATION`, 8 mm keyed both `TTB-SWERVE-8MM-8MM`, and otherwise
`TTB-SWERVE-KRAKENX60-KRAKENX60`. The wheels don't change it: the Colson and Griplock hubs are kits of their own
(`TTB-SWERVE-COLSON-HUB-KIT`, `TTB-SWERVE-GRIP-LOCK-HUB-KIT`).

TTB publishes the weight only with motors: NEO and NEO 5.6 lb, NEO and Kraken 6.04 lb, Kraken and Kraken 6.28 lb.
Each weight here is that less the motor part set's masses for those motors: 3.7239 lb, 3.902 lb and 3.88 lb. Other
motors take the Krakens' 3.88 lb. TTB doesn't say which wheel or tread its weights include.

Left out: the bearings but the X-contact (inside the plates and wheel), the 16T alternative to the 18T drive pinion,
and the plates' thinnest pocket steps, each joined into the layer below.

### WCP

FRCDesign's WCP Swerve X2 assembly, not simplified, is exported in five configurations that between them hold every
style group, mount and wheel: X2 Center, X2 Left with the top support plate and treaded wheel, X2 Right with the tube
mount, X2i with the bottom support plate and Colson wheel, and X2t Left with the tube mount. Its parts are separate
solids, so each plate is measured on its own. A part in every export is in every model; the rest are placed by the
option that brings them.

The other models come from their own assemblies in the same document:

- The X2c from WCP's X2 assembly, which FRCDesign's places: Onshape rejects that assembly's X2c configuration ("Invalid
  configuration input for visibility conditions"). WCP's frame is FRCDesign's turned a quarter about Z and 98.425 mm
  lower, and the X2c's own parts are turned into the X2's frame. Its fork and wheel are the X2's.
- The X2S assembly as the X2S Left, and as the X2St Left with its lower support and billet wheel.
- The X and X Flipped assemblies with their tube mount and billet wheel, and with their corner mount and Colson wheel.
- The XS assembly as it opens.

- Plates and blocks are `layers`. Where one measures more than 3 layers (chamfers and countersinks), the neighbors
  whose merging changes its volume least merge until 3 are left, covering its full height. Each merge keeps the
  section of the thicker. The tube mount's main plate is one layer.
- The fork arm with the axle bosses is two parts: the bosses, and the arm above them, since its layers don't overlap.
- The turret hub, rotation gear, shafts, idlers, motor rings and standoffs are cylinders, from their bounds.
  Standoffs are 0.05 mm thinner and their ends sink 0.25 mm into the plates, motors sink 0.25 mm into their plates, and
  the rotation gear sits 0.25 mm higher: OpenCascade drops bodies that only touch.
- The bearing plate is left out: its bore is the main plate's.
- The wheel is a cylinder on the axle, with a hidden axle through the fork arms that joins it to the module. WCP's 4,
  3.5 and 3 in swerve wheels aren't in the wheel part set. A wheel's hub and the bevel gears inside the fork are left
  out.
- Screws, nuts, bearings inside the wheel and the CANcoder are left out.
- Right hand parts are the Left's mirrored across the module's diagonal, as the X2's Right is its Left's. The X2t's,
  X2c's, X2S's and X2St's Right are built so: they weren't exported.
- Which of the X2i's and X2t's hanging motors steers is read from the assembly's mates, named for the motor they hold.
  The X2c's steering motor is its Kraken X44. The X's, X Flipped's and XS's is the one whose gears reach the turret.
- The X2S assembly holds two drive motors where one goes, one of them 4.8 mm too low. The motor part set's motor takes
  their place, its face on the motor plate.

## Issues found

- SDS's modules aren't checked in every configuration offline: each would take a minute. A set covering every pair of
  options (153 configurations, every MK4's) is built one at a time, and every configuration's parts are checked to
  touch.
- The Thrifty Swerve's main plate leaves out its 1/16 in. lip below the frame's top, inside the plate's outline.
  Offline, uniting it with the plate above loses the plate, whatever the overlap.
- The Part Studio has no Griplock tread: its width is unverified.
- A `layers` part whose layers don't make one body leaves the rest unplaced. A fork side's strips, joined only by its
  flange, are parts of their own for this.
- None of it has run in Onshape.
- Offline, building a module can crash Node (a segmentation fault, an illegal instruction, or "Fatal error:
  unreachable code"), and passes when run again. Node's `--liftoff-only` makes it far rarer: V8's optimized
  WebAssembly is what crashes.
- WCP's bounds are within 0.2 in of the exports: the hanging motors' shaft collars and the CANcoder are left out.
