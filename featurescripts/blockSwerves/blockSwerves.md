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
- `sdsShapes.fs`, `sdsAccessories.fs` and `lib/sdsAccessories.ts`: what SDS's modules share.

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
| `revMaxSwerveBlock` | Block MAXSwerve | A low-detail MAXSwerve module. |
| `thriftySwerveBlock` | Block Thrifty Swerve | A low-detail Thrifty Swerve module. |
| `thriftySwerveNarrowBlock` | Block Thrifty Swerve Narrow | A low-detail Thrifty Swerve Narrow module. |

Each description ends with the credit. Each SDS part is named `<module> Swerve Module`, and its vendor is Swerve Drive
Specialties.

## SDS modules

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
