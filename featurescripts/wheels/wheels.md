# Wheels

## Summary

FRCDesign's library wheels, generated for FRCDesignApp: `libraryWheel`, each vendor's wheels built from its own model,
in one Part Studio whose configuration sets every parameter. Files:

- `wheels.fs`: the feature.
- `wheelTables.ts`: the catalog. It holds each wheel, its configuration and properties, the enums and data in
  `wheelTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `wheels.gen.json`.
- A builder per kind of wheel (`revolvedWheel.fs`, `flexWheel.fs` and the rest), with what they share in
  `wheelGeometry.fs`.
- `lib/`: each kind's models, and how its dimensions are measured (`lib/kinds.ts`).
- `vendor/models/`: what's read of each vendor's STEP file, by `fs/src/cli/reduce-model.ts`.

Unreleased. It's a part set (`[parts.wheels]`, see docs/featurescripts/parts.md) with no frontend document yet: build
it, or release it to a library, to try it. Its Part Studio, Wheel, is built from its definition's `STUDIOS`, never by
hand.

So far it holds these wheels from FRCDesign's Wheels document, less VEX's. Issues found lists the rest. From the
Compliant Wheels folder:

- WCP's straight flex wheels (solid core on 1/2 in. hex, 1/2 in. hex stretch and 1-1/4 in. round stretch cores, and
  6 spoke ones), its 6 and 9 tooth star flex wheels and its 2 tooth flex wheels.
- AndyMark's compliant wheels and compliant stars, and its Entrapption Star.
- REV's ION compliant wheels, on 1/2 in. hex and MAXSpline, its 4 in. flap wheels on hex, and its 6 in. MAXSpline
  flap wheels.
- The Thrifty Bot's squish wheels.
- Swyft's compliant intake wheels.
- AndyMark's 2 in. compliant wheel (am-3462), whose bore is its model's 10.8 mm hex, as the Entrapption Star's is.

From the Hard Rubber Wheels folder:

- AndyMark's Stealth wheels and its Sushi rollers.
- REV's 2 in ION grip wheels on hex.
- The Thrifty Bot's 2 in and 3 in solid urethane wheels.

From the Flywheels and Polybelt folders:

- WCP's 4 in. stainless flywheel, SDS's 4 in. brass flywheel, AndyMark's for its 3 in. and 4 in. Stealth wheels, The Thrifty Bot's for its 3 in. solid
  rubber wheel, and Swyft's 72 mm, 96 mm and 4 in. steel ones. Those that mount to a wheel have that wheel's hub as
  their bore.
- AndyMark's polybelt rollers, and The Thrifty Bot's crowned roller pulley on 1-1/4 in. tube.

From the Omni/Mecanum folder:

- REV's 2, 3, 4, 5 and 6 in ION omni wheels, the 2 in on 1/2 in. hex and the rest on MAXSpline.
- AndyMark's 2 in dualie omni wheels, on 5 mm, 3/8 in., 1/2 in. and 14 mm hex, each in 35A, 50A and 80A; its 3 in
  omni wheels, aluminum and plastic, on 3/8 in. hex; and its 4 and 6 in DuraOmni wheels.

From their vendors' own STEP files (their product pages' CAD downloads), each hand:

- AndyMark's 4 in HD mecanum wheels, on 1/2 in. and 3/8 in. hex, and its 6 in SR and 8 in MK mecanum wheels.
- The 2 in vectored intake wheels: AndyMark's 2.25 in, The Thrifty Bot's and WCP's.

From the Tread Pattern Wheels folder, AndyMark's:

- The 6 in SmoothGrip wheel.
- The 4, 6 and 8 in Plaction wheels, with no tread.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `libraryWheel` | Wheel | A wheel from FRCDesign's library, centered on the origin. |

The description ends with the credit.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not make this type of wheel, change the type. (error) | The vendor makes no wheel of this type | Type | none |
| Selected vendor does not make this wheel with this bore, change the bore. (error) | None of this type with this bore | Bore | none |
| Selected vendor does not make this wheel in this size, change the size. (error) | None this size | Size | none |
| Selected vendor does not make this wheel in this durometer, change the durometer. (error) | None this durometer | Durometer | none |

The configuration only offers what's made, so these show only in the feature's own dialog.

| Part | Name |
| --- | --- |
| Wheel | The vendor's listing: `4" OD x 1" Wide Straight Flex Wheel (1/2" Hex, 30A)`, `3 in. Compliant Wheel, 1/2 in. Hex Bore, 40A Durometer`, `ION Compliant Wheel - 2in - 1/2in Hex - Hard` |

Each has its vendor's name as its Vendor and its vendor's part number; the Entrapption Star, sold by no vendor, has
none. A wheel sold in packs has the pack's part number. Where its vendor publishes its weight, that weight is its mass
override, exactly as published (`lib/weights.ts`). Issues found lists the wheels whose vendor publishes none.

Its material is its own, at that material's usual density, since no vendor publishes one:

- Silicone rubber for WCP's flex wheels, as WCP's CAD tables name it.
- TPU for AndyMark's.
- TPE for REV's and The Thrifty Bot's squish wheels.
- Urethane for The Thrifty Bot's solid wheels.
- Polycarbonate, its hub's, for a tread wheel, and for a polybelt pulley.
- Its metal for a flywheel.

Its appearance is its model's main colour, or its durometer's where one model serves every durometer: AndyMark's (35A
green, 40A orange, 50A blue, 60A black, 80A gray). A model's black is the standards' general black (#373737), WCP's
#4C4C4C its lighter black (#404040), and WCP's stainless flywheel steel grey (#B3B3B3) (`STANDARD_COLORS`).

AndyMark's Stealth wheels and Sushi rollers are a TPU tread, in the durometer's colour, over a black polycarbonate hub.
The part is the hub's colour, and the tread's faces are the durometer's: its crown, and the ring on each face.
`lib/treads.ts` gives each model's hub diameter and colour, both read off the hub solid in AndyMark's STEP file. Each
face then has an edge where tread meets hub (`treadDiameter`).

## How it works

The configuration asks Vendor, Type, Bore, Size and Durometer, laid out by `LookupTable` as the bearings' are: each input
offers only what the vendor makes with the choices above it, and shows only where that's more than one option. A vendor's wheels of one kind share
a Type, whatever the vendor calls them: AndyMark's compliant wheels and Swyft's compliant intake wheels are Flex Wheels.
A Size names the diameter and width, and what tells wheels that size apart (`3 in x 1 in, 6 spoke`, `5 in x 1/2 in, 9
teeth`). The default is WCP's 4 in x 1 in, 30A flex wheel on 1/2 in. hex.

### Kinds

Each wheel is built by its model's kind: a FeatureScript builder for one shape of wheel, from a few dimensions.
`lib/kinds.ts` lists the kinds, and each kind's file in `lib/` lists its models and measures them:

| Kind | Builder | Shape |
| --- | --- | --- |
| `revolved` | `buildRevolvedWheel` | A solid disc or roller, crowned, with its bore |
| `flex` | `buildFlexWheel` | Windows between straight or curved spokes; notches round the rim |
| `star` | `buildStarWheel` | Tapered teeth round a hub |
| `stealth` | `buildStealthWheel` | A crowned tread over a recessed, pocketed hub |
| `flywheel` | `buildFlywheel` | A flat disc with a bolt circle, windows, nut pockets and recesses round the hub |
| `molded` | `buildMoldedWheel` | A bearing hub and a grooved or chamfered rim, cut by windows, slots, holes and nut pockets |
| `omni` | `buildOmniWheel` | Two rows of barrel rollers across a hub, one turned from the other |
| `mecanum` | `buildMecanumWheel` | Every solid of the vendor's model, each an exact revolve or extrude |

Every model the catalog lists is built by its kind: `fs gen` fails on one no kind lists.

`flex` lists WCP's straight flex wheels, AndyMark's compliant wheels, The Thrifty Bot's squish wheels, Swyft's wheels
and REV's ION compliant wheels. `buildFlexWheel` revolves the model's outline, simplified to 0.05 mm, short of any
lettering. Then it:

- cuts each ring of windows: one window, a loop of lines and arcs with its corners filleted (`flexWindowSection`),
  patterned round the axis;
- cuts each groove round the axis in a face, and the recess round WCP's 4 in wheels' windows, as an annulus of its area;
- adds the lettering raised off each face, as an annulus of its area, as thick as its layer;
- cuts the bore.

`lib/flex.ts` measures a ring's window off the layers it runs through, each layer's loop started where it matches the
first layer's:

- Where the window is narrowest in a middle layer and wider in every layer either side, as REV's molded wheels' are,
  the window is drafted: the middle layer's, its sides moved out `draft` mm a mm off the middle. It's lofted from there
  to each face. A middle layer whose ends match isn't split, so its one section is the window at its narrowest.
- Where the windows are otherwise alike, as AndyMark's drafted ones are, it averages them.

REV's 3 and 4 in windows both measure a draft of 0.088 mm a mm (5.0°). Its 2 in wheels' windows lie in one layer,
which shows no draft, so they're given that one (`MOLDED_DRAFTS`): it brings REV-21-2029 from 3.95% over its model's
volume to 0.24%.

A window's side drawn as two arcs round the axis is one circle. A short arc running on from the side before it is
part of that side. Circles meeting at a corner with no fillet, which measure a hair apart, are sized to touch. Each
wheel builds within 1.7% of its model's volume.

`star` lists WCP's, AndyMark's and the Entrapption star wheels, and REV's flap wheels. A star's teeth are measured
off its model's thickest layer of cuts, by sampling the section there:

- The teeth's count and angle, from the material round a circle.
- The flanks' straight middle, fitted as a line, and the root, along the gap's axis.
- Its fillets: the longest arcs at each end of the teeth.

The teeth's thickness along the axis is measured through the layers. It's sampled at five places across a tooth, so
a rib or groove on its faces counts by its share of the tooth's width, as REV's 4 in flap wheels' ribs do. Samples
under 80% of the thickest, where a rounded tip falls away, are left out, and a line is fitted to the rest. The hub's
thickness comes from the outline. The hub radius holds the hub's volume, less pockets and lettering cut from it. A
taper under 0.3 mm is built flat: OpenCascade fails intersecting a cone so nearly flat. With an even count a tooth
points along X; with an odd one, two teeth straddle X, as the vendors' models have them.

`revolved`, `flywheel` and `molded` hold their wheels' dimensions written out, in `lib/revolved.ts`, `lib/flywheel.ts`
and `lib/molded.ts`: each was measured once off its model, whose size and volume are beside it for the geometry test.

- `buildFlywheel` revolves a disc and cuts its bore, bolt circles, recesses, windows and nut pockets. `cutRecess`
  revolves a recess's profile, its walls drafted and filleted at the floor, as in both faces of WCP's 4 in stainless
  flywheel.
- A flywheel's `triangle` bore is a hex with every other side bowed out to an arc (`triangleBore`).
- `buildMoldedWheel` revolves a wheel's profile and cuts it. Both faces are alike, so each cut is listed once: through
  the wheel, or down to its `floor` in each face. A window can leave a `boss` round a screw on each spoke.

Every other kind measures each model's dimensions from `vendor/models/<model>.json` when `fs gen` writes the tables. The
bore's shape is the catalog's, and its size is the model's (`boreField`, in `lib/common.ts`). `lib/common.ts` also
writes the bores `boreField` doesn't:

- `nubBoreField`: AndyMark's 8 mm nub, with the nub's holes, for a wheel whose builder doesn't cut them.
- `roundNubBoreField`: the nub's round bore alone, for the Stealth wheels, which cut the holes themselves.
- `outlineBoreField`: any loop of the model's.

`wheelGeometry.fs` holds what builders share:

- `cutWheelBore` cuts a bore through `cutBores` (`core/bore.fs`).
- `cutWindows` cuts a ring of windows between spokes of one width, their corners filleted (`windowSection`).

The geometry tests build one configuration of every model a kind lists. Each must be one part, its model's diameter and
width to 0.05 mm, and its model's volume to the kind's `tolerance`.

### Roller wheels

Omni wheels are built by `buildRollerWheel` (`rollerWheel.fs`), measured by `lib/rollers.ts`:

1. The roller is the reduction's first kind of roller. Its barrel is an arc through its middle and its ends, fitted to
   the outline between them. Each end is where the outline first falls below half its radius, short of any nuts. Its
   axle is the narrowest the outline gets past each end. A roller with no axle of its own gets one of its bore's
   radius, reaching 3 mm into the hub past its pocket.
2. Its rows are the reduction's placements: their radius, height, count, and the roller's tilt from its tangent
   towards Z. They're turned so a roller sits on X.
3. The hub is the outline's layers, from the middle out, run together into bands while the outline's radius stays
   within 2 mm. Each band is a disc of its largest radius, the last reaching the wheel's face where rollers don't.
4. Each band gets a ring of windows, as many as a row's rollers, leaving it the model's area there less its rollers.
   Its area is sampled on a 0.3 mm grid at heights 0.5 mm apart, less the bore and the pockets. The windows reach from the bore out to where the
   axles meet the hub. Their spokes are solved for; where even 2 mm spokes leave too much, a band holding no axle
   ends is narrowed to a solid disc of that area instead.
5. The FeatureScript revolves the bands, cuts the windows, a pocket 0.5 mm round each roller's barrel, and the bore.
   It builds a roller at the origin, patterns it to every place, and unites hub and rollers. The axles' ends lie in
   the hub, so the union is one part.
6. The rollers' faces are the wheel's color, and the rest is its hub's (`hubColor` in the catalog).

A model whose reduction holds rollers and hub together, as the dualies' does, has a
`RollerLayout` in its kind's file: its roller, rows and hub discs, read off its sections. Its windows are still solved
to its layers' area less the rollers. A hub disc too small to hold that area even solid is widened until it does.

AndyMark's 3 in omni wheels and DuraOmni wheels are too slow to reduce whole, so their solids are measured one at a
time (`fs/src/cli/measure-solids.ts`). Their layouts give each hub disc its solids' volume, and their model files hold
only their size, bore and volume.

### Mecanum wheels

Mecanum and vectored intake wheels are built by `buildMecanumWheel` (`mecanumWheel.fs`) from every solid of their
vendor's STEP file, each hand from its own:

1. `lib/measureMecanum.ts` reads the file's solids into the wheel's frame: its axis on Z, its middle at the origin.
   Solids alike in volume and area, as far out and as high, evenly round the axis, are one solid with its `copies`.
2. It measures each solid once, exactly. A solid every face of which is turned about one axis is the revolve of its
   profile through that axis (`measure-solids.ts`'s `~`). A prism, every face flat across one axis or along it, is the
   extrude of its sections between its flat faces. It writes both to `vendor/mecanum/`, with the file's size and volume
   to `vendor/models/`.
   Turned solids on one axis, such as a roller's core, tire and caps, are fused first and measured as one: measured
   apart, their shared faces nearly coincide, and the union drops solids there or takes minutes.
3. A solid that's neither is measured by hand into `lib/mecanumHand/`, a family of wheels to a file, as a CAD drawing
   would build it. A bent plate is its flat prism, each bend a partial revolve, each tab a prism in its own plane. A
   molded hub is its turned profile less its pockets. A nut is its hex prism common its chamfered profile.
4. The FeatureScript builds each solid in its frame, cuts it, copies it round the axis, and unites them all into one
   part in one union. It deletes slivers under 0.01 mm³, left where copies a vendor placed off their pattern nearly meet.
   Where a vendor leaves a clearance, as round a roller's axle, the hand-measured solid closes it. Where two lie flush
   over a broad face, as a plate on a hub's flange, one reaches a fraction of a millimeter into the other, hidden.
5. Turned solids tilted from the axis, as wide as a tenth of the wheel's radius or more, are its rollers: the wheel's
   color. A molded hub held between metal plates, as on AndyMark's HD, MK and 2.25 in wheels, is `molded` in its hand
   data, and its color is `moldedColor` in the catalog: black, as in AndyMark's photos. The rest is its hub's.

Nothing is sliced: each solid is one revolve or one extrude, less its cuts, and stacked prisms only where the solid is
one.

### The feature

The feature looks its wheel up in `WHEELS` (`resolveChoices`, from `core/choices.fs`), then builds it with
`buildWheel`, which picks its kind's builder. Then mate connectors: at the origin, pointing up, and on each face, pointing out. Nothing is tried and caught: a failed
operation fails the feature.

## Issues found

- Every wheel is one part: a wheel and its core, or a tire and its hub, are united, and its material is its tread's.
- REV's catalog says its 2 in compliant wheels on hex are 1 in wide; their models measure 12.7 mm.
- REV-21-6555's spline bore measures r 12.6 to 16.0 mm, smaller than the MAXSpline bore it's built with, which REV's 3
  and 4 in wheels match. It builds 1.0% under its model's volume.
- Star wheels build within 2.6% of their models' volumes; REV's 6 in flap wheels are 2.5% over, its 4 in ones 1.7%
  over, the rest under 2%. What they leave out:
  - WCP's 9 and 2 tooth stars thin toward their tips in 0.3 mm terraces, built as a taper.
  - AndyMark's stars' flanks step 0.06 mm near r25, and its 5 in stars have 0.46 mm ribs across their flanks.
  - REV's flap wheels' tips are crowned, and their hubs stand 0.1 mm proud.
  - REV's 4 in flap wheels' hubs hold a seam 0.02 mm wide round the bore, and six slots as thin. Their rows of ribs
    0.25 mm proud of each flap are built as the flap's thickness.
- Left out of the Compliant Wheels folder:
  - WCP's 6 spoke 4 in wheels on 1/2 in hex (WCP-1076 to WCP-1078) and its 3 and 4 in round stretch 6 spoke wheels
    (WCP-1412 to WCP-1417): their STEP files are flat plates 3 mm thick, the Wheels document lacks them, and WCP
    publishes only their diameter, width and bore.
- REV's STEP file for its 6 in Hard MAXSpline flap wheel (REV-21-6559) measures 44.8 mm across. The soft and medium
  wheels' models are the same mold, so the hard one is built from the soft one's (`rev/REV-21-6567`).
- REV's 4 in flap wheels on hex (REV-21-2704 to REV-21-2706) and WCP's stainless flywheel are measured from STEP files
  off their vendors' sites.
- The flywheels' models are exported from the Wheels document, but WCP's 4 in stainless flywheel's, which is WCP's
  STEP file.
- Revolved wheels build within 1% of their models' volumes, and flywheels and molded wheels within 1.2%. What they leave
  out:
  - The chamfer round SDS's brass flywheel's recess. Its windows are 0.2 mm short of the recess's walls: brepkit can't
    cut both on one cylinder.
  - AndyMark's Sushi rollers' hubs are flush with their treads, built 0.02 mm below them (`HUB_STEP`): flush faces merge
    into one, of one color.
  - The rounded corners of the nut pockets in The Thrifty Bot's 3 in flywheel.
  - The crown of the Plaction wheels' tread groove, 0.4 mm on its radius, and the ring under each of its lips.
  - The taper at the mouths of the SmoothGrip's pockets.
- Wheels whose vendor publishes no weight, so they have no mass override:
  - AndyMark's 4 in compliant wheels (am-3480, am-3562, am-3563): AndyMark gives a range, 0.228 to 0.269 lb.
  - AndyMark's compliant stars (am-5740, am-5123, am-5709, am-5124): AndyMark gives one weight, 0.085 lb, for its 3
    and 5 in stars.
  - AndyMark's Plaction wheels and polybelt rollers.
  - The Thrifty Bot's 3 in flywheel (TTB-0336): its kit holds two discs, and The Thrifty Bot gives only the wheel's
    weight with and without them.
  - The Thrifty Bot's crowned roller pulley (TTB-0096).
  - The Entrapption Star, which no vendor sells.
- REV gives its 4 in flap wheels' weight as 9.07 g (0.03 lb); the grams are used.
- AndyMark's Stealth and Sushi Wheels list one weight per diameter, in the diameters' order (1, 2, 3 and 4 in); each
  is read as that diameter's.
- The steel flywheels' material is assumed: AndyMark, The Thrifty Bot and Swyft don't publish it.
- The Thrifty Bot's roller pulley's material isn't published; it's taken as polycarbonate, as AndyMark's rollers are.
- The Tread Pattern Wheels folder's models are exported from FRCDesign's Wheels document, with their hardware stripped
  (solids under 1% of the largest, 5% for the 4 in Plaction wheel). The Plaction wheels were measured
  with their solids fused into one.
- Left to do from the Tread Pattern Wheels folder:
  - REV's ION Traction wheels: their treads are thousands of B-spline faces, which `reduce-model.ts` can't section,
    and models reduced from a mesh of them have edges OpenCascade's booleans can't cut.
  - WCP's 6 in Centipede and 8 in Diamond tires, and its 8 in SmoothGrip pneumatic wheel: measuring the first
    crashed, the second's STEP is open shells, and the third's cuts failed.
  - AndyMark's 6 in Performance wheels and its 8 in pneumatic wheels: their cuts failed, and the heavy duty
    pneumatics' solids fuse into an invalid one.
  - AndyMark wheels that measure within 0.25% of their model but don't build offline:
    - "The subtraction failed": the 4 in HiGrip, and the 4 and 6 in Wedgetop Plaction wheels.
    - "The union failed": the 6 in HiGrip.
    - No solid left to cut: the 8 in SmoothGrip.
    - Timed out: the 8 in Wedgetop Plaction.
    - Builds as more than one part: the blue nitrile Plaction wheels.
    - About 70% over the model: the 4 in Performance wheels.
    - No faces to extrude: the 6 in plastic hub pneumatic wheel.
- Building the tread wheels offline segfaults at random, about one run in two. A wheel counts as building once a run
  writes it.
- None of the geometry has run in Onshape. Whether Onshape's loft of two profiles is ruled, as the drafted windows
  need, is untried; the evaluator's is.
- Left out of the Hard Rubber Wheels folder:
  - Wheels measured within 0.2% of their models' volumes, which don't build offline as one part near them:
    - "The subtraction failed": REV's 3 and 5 in MAXSpline grip wheels.
    - OpenCascade crashes building REV's 2 in MAXSpline grip wheel.
    - Too many parts: WCP's Colson Performas WCP-1532 (3 parts) and WCP-1535 (4), REV's 4 and
      6 in MAXSpline grip wheels (4 and 68, nearly empty), and The Thrifty Bot's 1 in solid wheel (2, 99% short).
    - The Thrifty Bot's 4 in solid wheel builds nearly empty.
    - Under volume: WCP's WCP-1536 builds 3.5% under, and REV's 1 in ION grip wheels on hex (REV-21-2048, -2047,
      -2024) 4% under.
  - WCP's aluminum wheels (WCP-0074, WCP-0075, WCP-0213): their models are hubs without their tread, 2.75, 3.5 and
    5.5 in across where their listings say 3.25, 4 and 6 in.
  - AndyMark's 1 in Sushi roller on 5 mm hex (am-4592): its barrel profile takes more layers than `SPLITS` allows, so
    it measures 9% over its model's volume.
  - WCP's Colson Wheel Hub, a hub; the tab named Solid Rubber Wheel (WCP), whose product isn't identified; and the
    Fairlane and MCM Fairlane-style solid rubber wheels, which have no STEP file to download.
- Omni wheels are a simplified hub, with rollers like their models'. The hub's bands are discs with windows, not the
  models' plates and tabs, so they match its volume, not its shape. Each builds as one part. Against its model's
  volume:

  | Model | Volume |
  | --- | --- |
  | REV-21-2472 (2 in. ION omni) | −1.62% |
  | REV-21-2473 (3 in. ION omni) | +2.57% |
  | REV-21-2474 (4 in. ION omni) | −2.06% |
  | REV-21-2475 (5 in. ION omni) | −0.84% |
  | REV-21-2476 (6 in. ION omni) | −0.73% |
  | am-3951 (2 in. dualie, 1/2 in. hex) | −2.37% |
  | am-3952 (2 in. dualie, 3/8 in. hex) | −4.10% |
  | am-3902 (2 in. dualie, 14 mm hex) | −2.58% |
  | am-4044 (2 in. dualie, 5 mm hex) | −2.14% |
  | am-4967 (3 in. aluminum omni) | −3.28% |
  | am-4967a (3 in. plastic omni) | −3.92% |
  | am-3047 (4 in. DuraOmni) | −4.79% |
  | am-3154 (6 in. DuraOmni) | −3.99% |

  The hand-read layouts are lightest: their hubs build lighter than their windows are solved for.
- Mecanum and vectored intake wheels are their models' solids, each built once from its STEP file. Each builds as one
  part, its model's size within 0.05 mm. Against its model's volume:

  | Model | Volume |
  | --- | --- |
  | am-3918L (4 in. HD mecanum) | +0.02% |
  | am-3918R (4 in. HD mecanum) | +0.12% |
  | am-4763L (4 in. HD mecanum) | −0.08% |
  | am-4763R (4 in. HD mecanum) | −0.10% |
  | am-3479L (6 in. SR mecanum) | +0.20% |
  | am-3479R (6 in. SR mecanum) | −0.04% |
  | am-3340L (8 in. MK mecanum) | −0.16% |
  | am-3340R (8 in. MK mecanum) | −0.24% |
  | am-4418L (vectored intake) | −0.88% |
  | am-4418R (vectored intake) | +0.05% |
  | TTB-0010-LH (vectored intake) | +0.20% |
  | TTB-0010-RH (vectored intake) | +0.20% |
  | WCP-0353 (vectored intake) | −1.14% |
  | WCP-0354 (vectored intake) | −1.27% |

  What the hand-measured solids leave out:
  - Threads are plain cylinders at their minor diameter.
  - A drafted pocket is a prism of its middle section.
  - Fillets under a millimeter are square corners or short polylines.
  - Clearances under 0.15 mm are closed, and flush faces overlap by up to 0.175 mm (step 4 above).
  - WCP's plates fill the lofted rim they sit in.
- Building a mecanum wheel offline takes from 7 s (The Thrifty Bot's) to 15 minutes (AndyMark's 8 in MK), almost all
  of it OpenCascade's union of its solids.
- WCP publishes no weight for its vectored intake wheels (WCP-0353, WCP-0354), so they have no mass override.

- Left out of the Omni/Mecanum folder: WCP's 2 in omni-directional intake wheel (WCP-0355). WCP publishes no CAD and no
  drawing for it.
