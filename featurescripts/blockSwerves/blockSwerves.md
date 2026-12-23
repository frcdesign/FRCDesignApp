# Block swerves

## Summary

FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models for block CAD. Each module is
one part, in a Part Studio whose configuration sets every parameter. Each is modeled after the tab of the same module
in FRCDesignLib's Block document.

Files:

- `blockSwerves.fs`: one feature per module, each only its dialog and a call to its builder.
- `blockSwerveTables.ts`: lists the modules' Part Studios, from `lib/`, and writes `blockSwerves.gen.json`.
- `<module>.fs` and `lib/<module>.ts`: a module's builder, and its Part Studio's configuration.
- `plateOutline.fs`: what REV's and The Thrifty Bot's modules share.
- `wcpShapes.fs`: what WCP's modules share.
- `sdsShapes.fs`, `sdsAccessories.fs` and `lib/sdsAccessories.ts`: what SDS's modules share.
- `sdsMk5.fs` and `lib/sdsMk5.ts`: what the MK5i and MK5n share.

It's a part set (`[parts.blockSwerves]`, see docs/featurescripts/parts.md), with no frontend document yet. Motors are
built by `blockMotors/blockMotor.fs`.

Unreleased.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `sdsMk4iBlock` | Block MK4i | A low-detail MK4i swerve module. |
| `sdsMk4nBlock` | Block MK4n | A low-detail MK4n swerve module. |
| `sdsMk4cBlock` | Block MK4c | A low-detail MK4c swerve module. |
| `sdsMk4Block` | Block MK4 | A low-detail MK4 swerve module. |
| `sdsMk5iBlock` | Block MK5i | A low-detail MK5i swerve module. |
| `sdsMk5nBlock` | Block MK5n | A low-detail MK5n swerve module. |
| `revMaxSwerveBlock` | Block MAXSwerve | A low-detail MAXSwerve module. |
| `thriftySwerveBlock` | Block Thrifty Swerve | A low-detail Thrifty Swerve module. |
| `thriftySwerveNarrowBlock` | Block Thrifty Swerve Narrow | A low-detail Thrifty Swerve Narrow module. |
| `wcpX2Block` | Block Swerve X2 | A low-detail Swerve X2, X2i, X2t or X2c module. |
| `wcpX2sBlock` | Block Swerve X2S | A low-detail Swerve X2S or X2St module. |

Each description ends with the credit. Each SDS part is named `<module> Swerve Module`, and its vendor is Swerve Drive
Specialties.

## MK4 modules

Each builder places everything from its module's frame corner: the outside corner of its plate, on top of the frame.
The module is at negative X and positive Y of it. It builds, in order:

1. The plate on the frame, its step down inside the frame, and its holes.
2. The housing or gearbox, with what shows of its bearing, gears and encoder.
3. The motors, the wheel in its fork, and the L plate with what goes with it.

Then `finishSdsModule` joins it all into one part. It adds a mate connector at the origin (`mateConnector`), and one
on the frame corner pointing down into the frame (`frameMateConnector`).

Drive motor and Steer motor each take a Kraken X60, NEO Vortex, NEO, NEO 2.0, Falcon 500 V1/V2 or Falcon 500 V3.

L plate, with 2 in. between the module's plate and the L plate:

| Option | What it adds |
| --- | --- |
| Below frame | The L plate and its standoff |
| Below frame + TTB corner block | The Thrifty Bot's corner block too |
| Below frame + lowering kit | The kit's 7/8 in. blocks, the L plate lower by as much |
| Above frame | The L plate and its standoff above the module's plate. MK4i only |
| Below frame custom | The L plate at Custom L plate spacing |
| None | Nothing |

Custom L plate spacing always shows, as typed inputs do, and only sets Below frame custom's.

Some cylinders are slightly smaller than what they meet: the motors' pads, and the MK4i's housing over its motors.
`fs render`'s modeler can't join cylinders that nearly coincide.

### MK4i

Both motors hang beside the wheel, one along each leg of the frame. Each has a powerpole board option, for a Kraken
X60. The origin is on top of the plate, 3/16 in. above the frame. In the other SDS modules it's on the frame.

### MK4n

Both motors hang along one leg of the frame. Module type B is type A's mirror image. Each motor has a powerpole board
option, for a Kraken X60.

### MK4c

Both motors stand on the gearbox.

### MK4

Both motors stand on the gearbox. It has no L plate.

## MK5i and MK5n

`buildMk5` builds both, on one mounting pattern, wheel and turret. It measures from the module's frame corner: the
outside corner of its plate, on top of the frame. It builds, in order:

1. The plate and its pad inside the frame, with the housing over them. Both are cut away around the motors.
2. What's raised on the housing's top, and the turret with its sloped corner.
3. The wheel in its fork.
4. The L plate, with a standoff to it at the frame's corner.
5. The motors, by `blockMotors/blockMotor.fs`.

Then `finishSdsModule` joins it all into one part. It adds a mate connector at the origin (`mateConnector`), and one
on the frame corner pointing down into the frame (`frameMateConnector`).

| L plate | Where |
| --- | --- |
| Below frame | 2 in. below the frame's top face |
| Below frame custom | Custom L plate spacing below it |
| Above frame | On the housing's top |
| None | No L plate |

Custom L plate spacing always shows, as typed inputs do, and only sets Below frame custom's.

Some faces are 0.01 in. apart where the real ones are flush: `fs render`'s modeler can't join faces that nearly
coincide.

### MK5i

The motors are either side of the wheel, one along each leg of the frame. The origin is on the ground under the frame
corner, 3.75 in. below the frame's top face.

- Drive motor: Kraken X60, NEO Vortex, NEO V1.1 or None.
- Steer motor: Kraken X60, Kraken X44, NEO Vortex, NEO V1.1 or None.

### MK5n

Both motors are along one leg of the frame. Module type B is type A's mirror image. The origin is on the L plate's
corner hole, level with the bottom of the pad inside the frame.

- Drive motor: Kraken X60, NEO Vortex, NEO V1.1 or None. A Kraken X60 can have a powerpole board.
- Steer motor: Kraken X44 or None. Its powerpole board is on by default.

### Differences from the reference

- Built offline, the MK5i's volume is within 0.5% of the reference's, and the MK5n's within 2%.
- These details are left out: the MK5n plate's small fillets, the electronics cover's notch, the fork's groove, and
  the turret's draft and edge chamfer.
- The slopes on the MK5n's fork are inferred: the MK5i's, lowered as far as the fork's ends are.
- Neither has run in Onshape. The housing's walls lean in by `opDraft`, whose direction is only checked offline.

## REV and Thrifty Bot modules

Each is drawn as one hand, its arms along negative X and positive Y from its frame corner. The other hand mirrors it
across the diagonal through that corner. Each has a mate connector at the origin (`mateConnector`), and one on the
frame's top at the frame corner, pointing down into the frame (`frameMateConnector`).

### MAXSwerve

The origin is the frame corner, on the bottom of the lower plate. Right is Left's mirror image.

- **Drive motor**: a NEO Vortex, NEO, Kraken X60 or Falcon 500 V1/V2. Only the Kraken stands on a 2 mm riser. The steer
  motor is always a NEO 550.
- **Motor controller bracket**: the sheet metal bracket on one arm, on the X arm for Left.

### Thrifty Swerve

The origin is below the frame plate's corner, on the bottom of the bottom plate. The bottom plate and corner block
stand 0.02 in. outside it.

- **Drive motor** and **Steer motor**: 60 mm motors, and a Kraken X44 or Thrifty Pulsar 775 to steer. NEO 1.0 and
  NEO 1.1 are the same shape.
- **Corner block**: the billet block under the frame plate. Without it, a bottom plate stands on three spacers.
- **Bottom plate**: the plate under the frame.

It differs from the reference where parts overlap there:

- The drive motor is centered on its opening. The reference's is 0.045 in. off.
- The frame plate and housing are notched round a steer Kraken X60's bump.
- The bottom plate's wheel cutout has a 2.1875 in. radius, not 2.125 in., to clear the wheel.

### Thrifty Swerve Narrow

The origin is the reference's, away from the module: the frame corner is at (-1.4017, -5.9895) in. Side B is side A's
mirror image.

- **Steer motor**: a Kraken X44 or Thrifty Pulsar 775.
- **Bottom plate**: the plate under the frame, with its corner spacer.
- **Encoder cover**: the cover over the encoder, on the top plate.

## WCP Swerve X2 (`wcpX2`)

### Summary

WCP's Swerve X2, X2i, X2t and X2c, from the block document's tab Block Swerve - WCP Swerve X2. The X2's motors stand on
the module. The others' hang beside it.

### Strings

It reports no message.

| Input | Options (the default in bold) | Shown |
| --- | --- | --- |
| Configuration | **X2**, X2 Right, X2 Left, X2i, X2t Right, X2t Left, X2c Right, X2c Left | Always |
| Mount | **Corner**, Tube | Always |
| Bottom Support Plate | **On**, off | Corner |
| Plate Offset | A length from 0 to 12 in, **2 in** | Always |
| Drive Motor | **Kraken X60**, NEO V2.0, NEO Vortex, Falcon 500 V1/2, Falcon 500 V3, NEO V1.1, NEO V1.0 | Always |
| Steer Motor | **Kraken X60**, Kraken X44, NEO V2.0, NEO Vortex, Falcon 500 V1/2, Falcon 500 V3, NEO V1.1, NEO V1.0, Thrifty Pulsar, CTRE Minion | Always; an X2c has only the X44, Pulsar and Minion |
| Encoder Orientation | Straight, **Diagonal** | X2i, X2t, X2c |

The part is named for its configuration, like Swerve X2t Left Module, by West Coast Products. It's black aluminum.

### How it works

The origin is the plate's outside corner, on top of the frame. The module is at -X and +Y. On a tube, the origin is on
the tube's center line. A left is its right's mirror image across y = -x.

1. The plate and housing are outlines, extruded and joined. A symmetric one is drawn as one side and its mirror image.
2. Hanging motors get a deck round both, and the plate and lower housing are cut back round them.
3. The encoder, screw heads, support plate, fork and wheel are added.
4. The motors are placed on their pads or under the deck, and everything is joined.

| Mate connector | Where | Z |
| --- | --- | --- |
| `mateConnector` | The origin | Up |
| `frameMateConnector` | Under the plate, on a hole over the frame | Into the frame |

### Issues found

- CTRE Minion builds a Kraken X44, as the block document's looks the same.
- Plate Offset always shows, as a typed length can't be hidden. It does nothing without the support plate.
- The X2t's and X2c's upper housings are measured from renders, to about 0.02 in.
- The post between the X2t's deck and its gusset is inferred.
- The deck's screw holes stop 0.05 in above the motors, and the round spacer is 0.36 in, where the block document's is
  0.375 in. The offline evaluator can't join them otherwise.
- At a Plate Offset of 0, the support plate is 0.005 in below the plate.
- The motor pads are square to the module. The block document's are turned about a degree.
- Aluminum is the solid block's weight, not the module's.
- None has run in Onshape.

## WCP Swerve X2S (`wcpX2s`)

### Summary

WCP's Swerve X2S and X2St, from the block document's tab Block Swerve - WCP Swerve X2S. The frame's tubes go between the
module's two plates. The X2S's motors stand on it, and the X2St's hang from it.

### Strings

It reports no message.

| Input | Options (the default in bold) |
| --- | --- |
| Style | **X2S (Left)**, X2S (Right), X2St (Left), X2St (Right) |
| Drive Motor | **Kraken X60**, NEO Vortex, Falcon 500 V1/V2, Falcon 500 V3, NEO |
| Steer Motor | **Kraken X44** |
| Mounting | **Standard**, Lower Support |

The part is named for its style, like Swerve X2St Left Module, by West Coast Products. It's black aluminum.

### How it works

The origin is on the swerve's axis, on the floor. A right is its left's mirror image across y = -x.

1. The lower plate and housing are extruded, and the housing's corner is cut out by the steer motor.
2. The X2S gets a top plate with an opening round its motors. The X2St gets a deck round both motors and a belt cover.
3. The lower support is a plate below the frame, on a spacer.
4. The fork, wheel and motors are added, and everything is joined.

| Mate connector | Where | Z |
| --- | --- | --- |
| `mateConnector` | The origin | Up |
| `frameMateConnector` | The lower plate's top, on a hole under the frame | Into the frame |

### Issues found

- The lower support's wheel hole is 3.75 in, where the block document's is about 3.56 in. Its wheel cuts into the plate.
- The X2St's nut pockets are 0.125 in deep and its encoder's marks 0.05 in: neither depth is measured.
- The X2St's outline is measured from renders, to about 0.02 in.
- Aluminum is the solid block's weight, not the module's.
- None has run in Onshape.
