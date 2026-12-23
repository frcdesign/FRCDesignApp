# Block swerves

## Summary

FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models for block CAD. Each module is
one part, in a Part Studio whose configuration sets every parameter. Each is modeled after the tab of the same module
in FRCDesignLib's Block document (document `5e3874e07384706ec3840340`, version `02eddefbbbe47c0aa22dae87`).

- `sdsMk5.fs` and `lib/sdsMk5.ts`: what the MK5i and MK5n share.
- `sdsMk5i.fs` and `sdsMk5n.fs`, with the same names in `lib/`: each module's builder, and its Part Studio's
  configuration.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `sdsMk5iBlock` | Block MK5i | A low-detail MK5i swerve module. |
| `sdsMk5nBlock` | Block MK5n | A low-detail MK5n swerve module. |

Each description ends with the credit. The parts are named `MK5i Swerve Module` and `MK5n Swerve Module`.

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
- Neither has run in Onshape. The housing's walls lean in by `opDraft`, whose direction is only checked offline.
