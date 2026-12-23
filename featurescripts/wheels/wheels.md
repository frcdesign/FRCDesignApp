# Wheels

## Summary

FRCDesign's library wheels, generated for FRCDesignApp: `libraryWheel`, each vendor's wheels built from its own model,
in one Part Studio whose configuration sets every parameter. Files:

- `wheels.fs`: the feature.
- `wheelTables.ts`: the catalog. It holds each wheel, its configuration and properties, the enums and data in
  `wheelTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `wheels.gen.json`.
- A builder per kind of wheel (`revolvedWheel.fs`, `flexWheel.fs` and the rest), with what they share in
  `wheelGeometry.fs`.
- `lib/`: each kind's models and their dimensions (`lib/kinds.ts`).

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
- REV's ION grip wheels: 1 and 2 in on hex, and 2, 3, 4, 5 and 6 in on MAXSpline.
- The Thrifty Bot's 1, 2, 3 and 4 in solid urethane wheels.
- WCP's 3, 5 and 6 in Colson Performa wheels.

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

- The 4 and 6 in HiGrip wheels, and the 6 and 8 in SmoothGrip wheels.
- The 4, 6 and 8 in Plaction wheels, each with no tread, a Wedgetop tread or a blue nitrile tread.
- The 4 in Performance wheels, on 1/2 in. hex and on a 1-1/8 in. bearing.
- The 6 in pneumatic wheel, on its plastic hub.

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
- Rubber for WCP's Colson Performas, core and all.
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
| `flex` | `buildFlexWheel` | Windows between straight, tapered, swept or curved spokes; fins round the rim |
| `star` | `buildStarWheel` | Tapered teeth round a hub |
| `stealth` | `buildStealthWheel` | A crowned tread over a recessed, pocketed hub |
| `colson` | `buildColsonWheel` | A rounded tread on a wider core, recessed round its hub, with ribs |
| `flywheel` | `buildFlywheel` | A flat disc with a bolt circle, windows, nut pockets and recesses round the hub |
| `molded` | `buildMoldedWheel` | A bearing hub and a grooved, chamfered or treaded rim, cut by windows, slots, holes and nut pockets |
| `performance` | `buildPerformanceWheel` | A hub dished from below, with windows, a plain tread, and a boss or a bearing's flange seat |
| `pneumatic` | `buildPneumaticWheel` | A solid round tire on a flared rim, with nut pockets and windows |
| `omni` | `buildRollerWheel` | One or two rows of barrel rollers across a hub, one row turned from the other |
| `mecanum` | `buildRollerWheel` | A ring of rollers tilted 45° round a hub, or between two side plates |

Every model the catalog lists is built by its kind: `fs gen` fails on one no kind lists.

`flex` lists WCP's straight flex wheels, AndyMark's compliant wheels, The Thrifty Bot's squish wheels, Swyft's wheels
and REV's ION compliant wheels. `lib/flex.ts` holds each one's dimensions, measured once off its vendor's STEP file.
Wheels that differ only in durometer share one shape. `buildFlexWheel`:

1. Revolves a disc (`flexProfile`). Its hub is a step, as REV's are, or slopes to a narrower rim, as WCP's do.
   Swyft's wheels are extruded instead, from the outline of a disc with fins round it (`finnedSection`).
2. Cuts the counterbore in one face of AndyMark's 4 in wheels.
3. Cuts each ring of windows, sketched together and extruded past the faces. Straight spokes' windows are
   `windowSection`'s. The rest name their sides, lines and arcs, with a fillet between each two (`flexWindowSection`).
4. Cuts the bore.

What the flex wheels leave out:

- Lettering raised off the faces. REV's 3 and 4 in wheels' mate connectors are on the faces themselves.
- Edge rounds and chamfers under 1 mm, and REV's crown, 0.2 mm at most.
- The 5° draft of REV's windows: each is its size halfway from its middle to a face.

A cut edge that nearly touches another surface can't be modeled offline. So a WCP hub's slope starts up to 2 mm in from
where it's measured, inside the spokes.

Each builds within 0.5% of its model's volume, but REV's: its 2 in hex, and 3 and 4 in wheels build 1.2 to 1.6% over,
without their edge rounds, crowns and windows' draft.

`star` lists WCP's, AndyMark's and the Entrapption star wheels, and REV's flap wheels. `lib/star.ts` holds each one's
dimensions, measured once off its vendor's STEP file:

- The teeth's count, and their flanks: straight, from one width at the root to another at the tip.
- The fillets at the teeth's roots and tips.
- The teeth's thickness along the axis, at the hub and at the tip.
- The hub's radius, out to which the wheel is its full width, and a recess round the bore where it has one.

With an even count a tooth points along X; with an odd one, two teeth straddle X, as the vendors' models have them.

`stealth` lists AndyMark's Stealth wheels, The Thrifty Bot's 3 and 4 in solid wheels and REV's ION grip wheels.
`lib/stealth.ts` holds each size's rim, recess, pockets and holes, and each model's bore. `buildStealthWheel` revolves
the rim and hub, recess and all. Then it cuts the pockets, leaving a boss round each hole they reach, then the holes and
the bore. The recess's walls are straight, and stay clear of the pockets' edges: brepkit can't cut a filleted pocket
beside a drafted wall.

REV's MAXSpline grip wheels have rings of pockets in both faces, down to a web, and the 5 and 6 in ones have windows and
holes through the web. Each ring is of windows between spokes, or of slots with parallel sides (`slotSection`).

`colson` lists WCP's Colson Performas (`lib/colson.ts`). `buildColsonWheel` revolves the whole section, its recess's
walls drafted, then joins the ribs across the recess and cuts the bore.

`revolved`, `flywheel` and `molded` hold their wheels' dimensions written out, in `lib/revolved.ts`, `lib/flywheel.ts`
and `lib/molded.ts`: each was measured once off its model, whose size and volume are beside it for the geometry test.

- `buildFlywheel` revolves a disc and cuts its bore, bolt circles, recesses, windows and nut pockets. `cutRecess`
  revolves a recess's profile, its walls drafted and filleted at the floor, as in both faces of WCP's 4 in stainless
  flywheel.
- A flywheel's `triangle` bore is a hex with every other side bowed out to an arc (`triangleBore`).
- `buildMoldedWheel` revolves a wheel's profile and cuts it. Both faces are alike, so each cut is listed once: through
  the wheel, or down to its `floor` in each face. A window can leave a `boss` round a screw on each spoke.

`lib/common.ts` writes a wheel's bore:

- `hexBore`, `roundBore`, `maxSplineBore` and `nubBore`: a bore from its dimensions, for a kind that writes them out.
  `nubBore` is AndyMark's 8 mm nub, with the nub's holes.
- `outlineBoreField`: any loop of the model's.

`wheelGeometry.fs` holds what builders share:

- `cutWheelBore` cuts a bore through `cutBores` (`core/bore.fs`).
- `cutWindows` cuts a ring of windows between spokes of one width, their corners filleted (`windowSection`).

The geometry tests build wheels of each kind, one of each construction for `flex`. Each must be
one part, its model's diameter and width to 0.05 mm, and its model's volume to the kind's `tolerance`.

### Roller wheels

Omni, mecanum and vectored intake wheels are built by `buildRollerWheel` (`rollerWheel.fs`). Their dimensions are
written out in `lib/omni.ts` and `lib/mecanum.ts`, as a `RollerWheel` (`lib/rollers.ts`), and nothing is read from a
model. Each is simplified to its hub, its rollers, and what holds them:

1. The hub is a profile revolved, less a ring of windows where it has room for one.
2. AndyMark's mecanum and 2.25 in vectored intake wheels have a side plate on each face, a flat ring. The hub between
   them is `molded`: `moldedColor` in the catalog, black, as in AndyMark's photos.
3. An arm holds each end of a roller's axle, a flat slab square to the axle. It reaches in to the hub, or up to the side
   plate as the vendor's bent tab does. The 2 in dualies' hub is too narrow for arms to reach, so a post stands between
   each two rollers.
4. A roller is one profile revolved, axle and all: a barrel with an arc for its side, or The Thrifty Bot's and WCP's
   straight, chamfered one. It's built at the origin, then patterned to every place in its rows.
5. A row is a radius, a height, a count, and the rollers' tilt from their tangent towards Z: 0° on an omni wheel, 45° or
   -45° on a mecanum one. The two hands differ only in that sign.
6. The hub's parts are united, the bore is cut, and the rollers join last. Their axles' ends lie in the arms, so the
   wheel is one part.
7. The rollers' faces are the wheel's color, and the rest is its hub's (`hubColor` in the catalog).

Rollers are never pocketed into the hub: brepkit can't cut a tilted barrel out of a round hub exactly.

### The feature

The feature looks its wheel up in `WHEELS` (`resolveChoices`, from `core/choices.fs`), then builds it with
`buildWheel`, which picks its kind's builder. Then mate connectors: at the origin, pointing up, and on each face, pointing out. Nothing is tried and caught: a failed
operation fails the feature.

## Issues found

- Every wheel is one part: a wheel and its core, or a tire and its hub, are united, and its material is its tread's.
  AndyMark's tread wheels are of their hub's instead, but for the pneumatic one.
- REV's catalog says its 2 in compliant wheels on hex are 1 in wide; their models measure 12.7 mm.
- REV-21-6555's spline bore measures r 12.6 to 16.0 mm, smaller than the MAXSpline bore it's built with, which REV's 3
  and 4 in wheels match.
- Star wheels build within 2.6% of their models' volumes; REV's 6 in flap wheels are 2.5% over, its 4 in ones 1.7%
  over, the rest under 2%. Stealth, solid, grip and Colson wheels build within 1%. What they leave out:
  - WCP's 9 and 2 tooth stars thin toward their tips in 0.3 mm terraces, built as a taper.
  - AndyMark's stars' flanks step 0.06 mm near r25, and its 5 in stars have 0.46 mm ribs across their flanks.
  - REV's flap wheels' tips are crowned, and their hubs stand 0.1 mm proud.
  - REV's 4 in flap wheels' hubs hold a seam 0.02 mm wide round the bore, and six slots as thin. Their rows of ribs
    0.25 mm proud of each flap are built as the flap's thickness.
  - Stealth wheels' recesses have walls drafted about 2°, built straight at their middle radius. A fillet at their
    pockets' floors is folded into the pockets' depth.
  - The Thrifty Bot's 3 in wheel's recesses are drafted too, across its pockets' edges. They're built straight, with the
    pockets 0.2 mm inside them.
  - AndyMark's Stealth wheels' hubs are flush with their treads, built 0.02 mm below them (`HUB_STEP`): flush faces merge
    into one, of one color.
  - REV's MAXSpline grip wheels' lettering, 0.1 mm proud of each face. Their pockets' walls are drafted, built straight at
    the radius halfway up, and the slots' pointed inner ends are arcs.
  - The Colson Performas' fillets round the core, ribs and hub, and the 0.04 mm gap round WCP-1532's Delrin bushing.
  - The pockets' outer corners are square on The Thrifty Bot's 3 in wheel (filleted to 1 mm) and AndyMark's 3 in Stealth
    wheels (filleted to 0.5 mm).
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
- Revolved wheels build within 1% of their models' volumes, and flywheels, molded, Performance and
  pneumatic wheels within 1.4%. What they leave
  out:
  - The chamfer round SDS's brass flywheel's recess. Its windows are 0.2 mm short of the recess's walls: brepkit can't
    cut both on one cylinder.
  - AndyMark's Sushi rollers' hubs are flush with their treads, built 0.02 mm below them (`HUB_STEP`): flush faces merge
    into one, of one color.
  - AndyMark's Sushi roller on 5 mm hex (am-4592) is one color: its hub's diameter hasn't been measured.
  - The rounded corners of the nut pockets in The Thrifty Bot's 3 in flywheel.
  - The crown of the Plaction wheels' tread groove, 0.4 mm on its radius, and the ring under each of its lips.
  - The drafted walls of the HiGrip and SmoothGrip wheels' pockets, built straight at about their middle radius.
  - The Wedgetop treads' pattern, two rows of wedges, built as straight grooves of the same volume.
  - The thin gaps sealed under the Plaction wheels' treads, about 1 to 2% of the wheel, built solid.
  - The Plaction hubs' small holes under the tread, 3.4 mm across.
  - The 6 in HiGrip's crown, 0.4 mm on its radius.
  - The Performance wheels' rounded rims, and the 0.3 mm gaps beside their treads.
  - The pneumatic wheel's air, 8% of its volume, built solid, with its tire's 1.4 mm grooves, its valve hole and the
    small screw holes in its spokes. Its hub's two halves are one.
- Wheels whose vendor publishes no weight, so they have no mass override:
  - AndyMark's 4 in compliant wheels (am-3480, am-3562, am-3563): AndyMark gives a range, 0.228 to 0.269 lb.
  - AndyMark's compliant stars (am-5740, am-5123, am-5709, am-5124): AndyMark gives one weight, 0.085 lb, for its 3
    and 5 in stars.
  - AndyMark's Plaction, HiGrip, Performance and 6 in pneumatic wheels, its 8 in SmoothGrip wheel, and its polybelt
    rollers.
  - The Thrifty Bot's 3 in flywheel (TTB-0336): its kit holds two discs, and The Thrifty Bot gives only the wheel's
    weight with and without them.
  - The Thrifty Bot's crowned roller pulley (TTB-0096).
  - The Entrapption Star, which no vendor sells.
- WCP's Colson Performas, The Thrifty Bot's 1 and 4 in solid wheels, and REV's 1 in and MAXSpline grip wheels have no mass
  override yet: their vendors' pages haven't been checked for a weight.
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
- The Performance and pneumatic wheels are one color each: no source gives their treads' or hubs' own.
- None of the geometry has run in Onshape.
- Left out of the Hard Rubber Wheels folder:
  - WCP's aluminum wheels (WCP-0074, WCP-0075, WCP-0213): their models are hubs without their tread, 2.75, 3.5 and
    5.5 in across where their listings say 3.25, 4 and 6 in.
  - WCP's Colson Wheel Hub, a hub; the tab named Solid Rubber Wheel (WCP), whose product isn't identified; and the
    Fairlane and MCM Fairlane-style solid rubber wheels, which have no STEP file to download.
- Omni, mecanum and vectored intake wheels keep their vendors' diameter, width, bore, and their rollers' count, size,
  place and tilt. The rest is simplified:
  - Hubs, plates and arms have no lightening holes, ribs or fillets, only a ring of windows.
  - Screws, nuts, rivets, pins and bearings are left out. AndyMark's 6 in SR wheel's side plates sit 0.8 mm further out,
    where its rivets' heads are, to keep its width.
  - A roller is solid, one color with its axle.
  - Volumes differ from the vendors' models: by up to 9% for AndyMark's and WCP's wheels, up to 18% under for REV's, and
    24% under for The Thrifty Bot's. Weights don't, as they're the vendors' published ones.
- WCP publishes no weight for its vectored intake wheels (WCP-0353, WCP-0354), so they have no mass override.

- Left out of the Omni/Mecanum folder: WCP's 2 in omni-directional intake wheel (WCP-0355). WCP publishes no CAD and no
  drawing for it.
