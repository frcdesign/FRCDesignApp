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
- REV's ION compliant and flap wheels.
- The Thrifty Bot's squish wheels.
- Swyft's compliant intake wheels.

From the Hard Rubber Wheels folder:

- AndyMark's Stealth wheels and its Sushi rollers.
- REV's 2 in ION grip wheels on hex.
- The Thrifty Bot's 2 in and 3 in solid urethane wheels.

From the Flywheels and Polybelt folders:

- SDS's 4 in. brass flywheel, AndyMark's for its 3 in. and 4 in. Stealth wheels, The Thrifty Bot's for its 3 in. solid
  rubber wheel, and Swyft's 72 mm, 96 mm and 4 in. steel ones. Those that mount to a wheel have that wheel's hub as
  their bore.
- AndyMark's polybelt rollers, and The Thrifty Bot's crowned roller pulley on 1-1/4 in. tube.

From the Omni/Mecanum folder:

- REV's 4 and 6 in ION omni wheels on MAXSpline.
- AndyMark's 4 in HD mecanum wheels (left on 1/2 in. hex, right on 3/8 in. hex), its 6 in SR mecanum wheels, and its
  2.25 in vectored intake wheels.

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

Each has its vendor's name as its Vendor and its part number, where the vendor gives one; the Entrapption Star,
Swyft's wheels and The Thrifty Bot's flywheel have none. Each is at its material's usual density, since no vendor
publishes one:

- TPU for WCP's flex wheels and AndyMark's.
- TPE for REV's and The Thrifty Bot's squish wheels.
- Urethane for The Thrifty Bot's solid wheels.
- Polycarbonate, its hub's, for a tread wheel, and for a polybelt pulley.
- Its metal for a flywheel.

Its appearance is its model's main colour, or its durometer's where one model serves every durometer: AndyMark's (35A
green, 40A orange, 50A blue, 60A black, 80A gray).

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
| `flywheel` | `buildFlywheel` | A flat disc with a bolt circle, windows and nut pockets |
| `molded` | `buildMoldedWheel` | A bearing hub and a grooved or chamfered rim, cut by windows, slots, holes and nut pockets |
| `omni` | `buildOmniWheel` | Hub plates and two rows of barrel rollers |
| `mecanum` | `buildMecanumWheel` | One row of rollers at 45° |
| `molded` | `buildMoldedWheel` | AndyMark's molded wheels: a bearing hub, a windowed web, a grooved rim |
| `omni` | `buildOmniWheel` | Two rows of barrel rollers across a hub, one turned from the other |
| `mecanum` | `buildMecanumWheel` | One row of barrel rollers at 45°, left or right handed |

`revolved` and `flex` build wheels so far. The other builders throw, and list no models.

`flex` lists WCP's straight flex wheels, AndyMark's compliant wheels, The Thrifty Bot's squish wheels, and Swyft's
1.5, 3.5 and 4.5 in wheels. `buildFlexWheel` revolves the model's outline, simplified to 0.05 mm. Then it cuts:

- each ring of windows: one window, a loop of lines and arcs with its corners filleted (`flexWindowSection`),
  patterned round the axis;
- each groove round the axis in a face, and the recess round WCP's 4 in wheels' windows, as an annulus of its area;
- the bore.

`lib/flex.ts` measures a ring's window off the layers it runs through. Where those layers' windows are alike, as
AndyMark's drafted ones are, it averages them. Each wheel builds within 1.7% of its model's volume.
Only `revolved` and `star` build wheels so far. The other builders throw, and list no models.

A star's teeth are measured off its model's thickest layer of cuts, by sampling the section there:

- The teeth's count and angle, from the material round a circle.
- The flanks' straight middle, fitted as a line, and the root, along the gap's axis.
- Its fillets: the longest arcs at each end of the teeth.

Its thickness along the axis comes from the outline. The teeth's is fitted beyond the hub. The hub radius holds the
hub's volume, less pockets and lettering cut from it. A taper under 0.3 mm is built flat: OpenCascade fails
intersecting a cone so nearly flat. With an even count a tooth points along X; with an odd one, two teeth straddle X,
as the vendors' models have them.
Only `revolved` and `stealth` build wheels so far. The other builders throw, and list no models.

A kind measures each model's dimensions from `vendor/models/<model>.json` when `fs gen` writes the tables. The
bore's shape is the catalog's, and its size is the model's (`boreField`, in `lib/common.ts`; `nubBoreField` for AndyMark's
8 mm nub). `wheelGeometry.fs`
holds what builders share:

- `cutWheelBore` cuts a bore through `cutBores` (`core/bore.fs`).
- `cutWindows` cuts a ring of windows between spokes of one width, their corners filleted (`windowSection`).

The geometry tests build one configuration of every model a kind lists. Each must be one part, its model's diameter and
width to 0.05 mm, and its model's volume to the kind's `tolerance`.

### Roller wheels

Omni and mecanum wheels are both built by `buildRollerWheel` (`rollerWheel.fs`), measured by `lib/rollers.ts`:

1. The roller is the reduction's first kind of roller. Its barrel is an arc through its middle and its ends, fitted to
   the outline between them. Each end is where the outline first falls below half its radius, short of any nuts. Its
   axle is the narrowest the outline gets past each end. A roller with no axle of its own, as the vectored intake
   wheels' are, gets one of its bore's radius, reaching 3 mm into the hub past its pocket.
2. Its rows are the reduction's placements: their radius, height, count, and the roller's tilt from its tangent
   towards Z (0 for an omni wheel, ±45° for a mecanum one). They're turned so a roller sits on X.
3. The hub is the outline's layers, from the middle out, run together into bands while the outline's radius stays
   within 2 mm. Each band is a disc of its largest radius, the last reaching the wheel's face where rollers don't.
4. Each band gets a ring of windows, as many as a row's rollers, leaving it the model's area there less its rollers.
   Its area is sampled every 0.3 mm, less the bore and the pockets. The windows reach from the bore out to where the
   axles meet the hub. Their spokes are solved for; where even 2 mm spokes leave too much, a band holding no axle
   ends is narrowed to a solid disc of that area instead.
5. The FeatureScript revolves the bands, cuts the windows, a pocket 0.5 mm round each roller's barrel, and the bore.
   It builds a roller at the origin, patterns it to every place, and unites hub and rollers. The axles' ends lie in
   the hub, so the union is one part.

### Models no kind lists

A model no kind lists yet is built by `buildSlicedWheel` (`slicedWheel.fs`), from its vendor's model as
`reduce-model.ts` reduces it (`npx tsx featurescripts/wheels/wheelTables.ts measure <folder>`):

1. Its solids are moved onto the Z axis: the axis is the one whose two crossing extents match, through the center of
   mass, centered along it.
2. Its outline is the union of its sections through the axis at every tenth of a turn, each solid sectioned on its own.
   Where one face of the outline lies beyond another, across heights both reach, the gap between them is filled.
3. Its layers lie between the heights of its planar faces across the axis. A layer whose section's area differs at its
   ends by more than 1% is split in half, twice at most.
4. In each layer, the section at its middle is compared with the outline's: what lies inside the outline but outside
   the model is cut, and what lies outside the outline is added. The model's section is each solid's, united; the
   outline's is found from its polygons, as rings.

Rollers are round about their own tilted axes, which layers along the wheel's axis would follow poorly, so where a
model's rollers are solids of their own `reduceWithRollers` reduces them apart:

1. A solid is round where two of its moments of inertia match and the third differs; its axis is the third's.
2. Off the wheel's axis, each round solid, largest first, starts a roller unless it lies on one's axis already. Every
   other solid on a roller's axis is part of it: its core, axle and screws.
3. Rollers alike, as far out and along the axis, are a ring. A ring evenly spaced round the axis is one placement: the
   first roller's frame, and the count. Rings of rollers alike share one reduction.
4. Each kind is reduced about its own axis, as a wheel is about its own, its solids fused first. A kind under 1% of the
   model's volume is left with the rest, which is reduced as any wheel is, its solids not fused: fusing a hub's plates
   and screws pairwise takes hours, and each section fuses its faces anyway. Solids whose fuse fails stay apart.

A surface model's faces, as WCP's are, are sewn into solids first.

`buildSlicedWheel` builds the reduction:

1. Sketches the outline in the XZ plane and revolves it about Z.
2. Extrudes each layer's added faces up from its bottom, and unites them with it.
3. Extrudes each layer's cut faces the same way, and subtracts them.
4. Each sketch's regions are found by points inside its faces (`regionPoints`, in `core/lib/sections.ts`): one per
   face, or one per piece where a face's loops touch, as a hex bore's flats touch the circle inside them.
5. Builds each kind of roller the same way at the origin, patterns it to every placement's frame, turned round Z for
   each copy, and unites the copies with the wheel.

### The feature

The feature looks its wheel up in `WHEELS` (`resolveChoices`, from `core/choices.fs`), then builds it with
`buildWheel`, which picks its kind's builder. Then mate connectors: at the origin, pointing up, and on each face, pointing out. Nothing is tried and caught: a failed
operation fails the feature.

## Issues found

- Every wheel is one part: a wheel and its core, or a tire and its hub, are united, and its material is its tread's.
- A model's sections are flat layers, so a draft or a round across its faces is steps. REV's 2 in compliant wheel is
  3.9% over its model's volume.
- A section's faces thinner than 0.05 mm on average are left out: a crescent where a bore sits a hair off the axis, as
  The Thrifty Bot's roller pulley's does. So are added faces thinner than 0.2 mm: a skin where the outline was
  simplified just inside a curved face.
- Some Compliant wheels measure 2.6–3.9% over their models' volumes, where drafts and rounds become steps: WCP-2204
  to WCP-2206, and REV's REV-21-6555.
- REV's 2 in compliant wheels (REV-21-2029 to REV-21-2031) are sliced. `buildFlexWheel` builds them 3.95% over, since
  their models are 3.9% under their sections. REV's catalog says they're 1 in wide; their models measure 12.7 mm.
- Some Compliant wheels measure 2.6–3.9% over their models' volumes, where drafts and rounds become steps: WCP's
  1.625 in flex wheels and REV's REV-21-6555.
- Star wheels build within 2.6% of their models' volumes; REV's flap wheels are 2.5% over, the rest under 2%. What
  they leave out:
  - WCP's 9 and 2 tooth stars thin toward their tips in 0.3 mm terraces, built as a taper.
  - AndyMark's stars' flanks step 0.06 mm near r25, and its 5 in stars have 0.46 mm ribs across their flanks.
  - REV's flap wheels' tips are crowned, and their hubs stand 0.1 mm proud.
- Left out of the Compliant Wheels folder:
  - WCP's 6 spoke 4 in wheels on 1/2 in hex (WCP-1076 to WCP-1078) and its 3 and 4 in round stretch 6 spoke wheels
    (WCP-1412 to WCP-1417): their STEP files are flat plates 3 mm thick, and the Wheels document lacks them.
  - REV's 4 in ION Flap wheels on hex (REV-21-2704 to REV-21-2706), whose cuts fail when measured, and its 6 in Hard
    MAXSpline flap wheel (REV-21-6559), which measures 44.8 mm across.
  - Measured wheels that don't build offline as one part:
    - "The subtraction failed": WCP's 9 tooth star wheels on hex (WCP-2088 to WCP-2090) and 60A 2 tooth wheel (WCP-1813); REV's 3 in
      MAXSpline compliant wheels and 6 in Soft and Medium flap wheels (REV-21-6567, REV-21-6568).
    - "Maximum call stack size exceeded": AndyMark's 5 in compliant star on 3/8 in hex (am-5124).
    - Too many parts: WCP's 9 tooth stars on round stretch (WCP-1356, WCP-0406); AndyMark's 3 in stars (am-5740, am-5709, 11 parts) and its 5 in
      star on 1/2 in hex (am-5123); REV's 4 in MAXSpline compliant wheels (26 parts); and Swyft's 2.5 in wheel.
      `buildFlexWheel` builds that one as one part, but it's 1 mm narrow across X: its model is 1 mm wider across X
      than across Y.
    - AndyMark's 2 in compliant wheel (am-3462): its bore measures 10.8 mm across flats, matching no catalog bore.
    - "The subtraction failed": WCP's 2 in flex wheels (WCP-1290 to WCP-1292, WCP-1296, WCP-1297), its 4 in 45A
      (WCP-1303); REV's 3 in MAXSpline compliant wheels.
    - Too many parts: WCP's 1.625 in 60A flex wheel (WCP-1289); AndyMark's 2 in compliant wheel (am-3462); REV's 4 in MAXSpline compliant wheels (26 parts); The Thrifty Bot's 4 in squish
      wheels; and Swyft's 2.5 in wheel.
  - Their models stay in `vendor/models/`, for when they build.
- The flywheels' models are exported from the Wheels document.
- A section of a layer's middle can fail its cut, or lose a face, as WCP's stainless flywheel's rim is lost. One that is
  smaller than the sections on both sides of it has lost a face. Either way, a section off the middle that another agrees
  with is taken, or the largest.
- Left to do: WCP's 4 in. stainless flywheel (WCP-2818, `doc/wcp-stainless-flywheel` in the Wheels document's export).
  It measures right, but builds offline at 32 g, not 451 g. Its drafted pockets are four layers each, and adjacent
  layers' tools meet where their edges nearly coincide. OpenCascade's cut of them, all at once or united first, returns
  broken solids. A fuzzy value of 1e-6 m gives the right body, among debris. Building a layer at a time, or
  overlapping the layers by 1 µm, fails too. Whether Onshape builds it is untried.
- The steel flywheels' material is assumed: AndyMark, The Thrifty Bot and Swyft don't publish it.
- The Thrifty Bot's roller pulley's material isn't published; it's taken as polycarbonate, as AndyMark's rollers are.
- The Tread Pattern Wheels folder's models are exported from FRCDesign's Wheels document, with their hardware stripped
  (solids under 1% of the largest, 5% for the 4 in Plaction wheel). The Plaction wheels' solids are fused into one
  before measuring: unfused, OpenCascade's cuts failed on their overlapping solids.
- Model faces too thin to hold a point inside them (`regionPoints`) are dropped from the tread wheels' models, under
  0.1% of each wheel's volume.
- The tread wheels add about 370 KB to `wheelTables.gen.fs`.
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
- None of the geometry has run in Onshape, and how fast Onshape regenerates a wheel with many layers is untried.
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
- Omni and mecanum wheels are a simplified hub, with rollers like their models'. The hub's bands are discs with
  windows, not the models' plates and tabs, so they match its volume, not its shape. Each builds as one part. Against
  its model's volume:

  | Model | Volume |
  | --- | --- |
  | REV-21-2474 (4 in. ION omni) | −1.65% |
  | REV-21-2476 (6 in. ION omni) | −0.55% |
  | am-3918L (4 in. HD mecanum) | −0.90% |
  | am-4763R (4 in. HD mecanum) | 0.00% |
  | am-3479L (6 in. SR mecanum) | +4.04% |
  | am-3479R (6 in. SR mecanum) | +5.01% |
  | am-4418L (vectored intake) | +0.72% |
  | am-4418R (vectored intake) | +0.19% |

  The SR wheels are heaviest: their bands holding axle ends keep their full radius, and 2 mm spokes leave them over.

- Left out of the Omni/Mecanum folder:
  - Measured models whose rollers `reduceWithRollers` didn't find, so the reduction holds rollers and hub together:
    AndyMark's 2 in. dualie omni wheels (am-3951, am-3952, am-3902, the last on 14 mm hex), and The Thrifty Bot's
    (TTB-0010-LH, -RH) and WCP's (WCP-0353, WCP-0354) 2 in. vectored intake wheels. Their rollers' size and count
    would have to come from drawings.
  - Measured models the catalog doesn't list: REV's 2, 3 and 5 in ION omni wheels (REV-21-2472, -2473, -2475) and
    AndyMark's 8 in MK mecanum wheel (am-3340L).
- Some omni and mecanum models aren't measured:
  - am-3047 and am-3154 (DuraOmni): their hubs' layers ran over 90 minutes, or crashed.
  - am-4967 and am-4967a, am-3918R and am-3340R: OpenCascade crashed.
  - am-4763L and WCP-0355: "A cut failed" at every height tried.
  - am-4044: its outline ran over 85 minutes.
  - REV-21-2472 is measured, but reduces to 3.4% under its model.
