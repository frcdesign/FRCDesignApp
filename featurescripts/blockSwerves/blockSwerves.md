# Block swerves

## Summary

FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models for block CAD. Each module is
one part, in a Part Studio whose configuration sets every parameter. Each is modeled after the tab of the same module
in FRCDesignLib's Block document.

Files:

- `blockSwerves.fs`: one feature per module, each only its dialog and a call to its builder.
- `blockSwerveTables.ts`: lists the modules' Part Studios, from `lib/`, and writes `blockSwerves.gen.json`.
- `<module>.fs` and `lib/<module>.ts`: a module's builder, and its Part Studio's configuration.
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

Each description ends with the credit. Each part is named `<module> Swerve Module`, and its vendor is Swerve Drive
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
