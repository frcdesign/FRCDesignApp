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

It's a part set (`[parts.blockSwerves]`, see docs/featurescripts/parts.md), with no frontend document yet. Motors are
built by `blockMotors/blockMotor.fs`.

Unreleased.

## Strings

| Feature | Name | Description |
| --- | --- | --- |
| `revMaxSwerveBlock` | Block MAXSwerve | A low-detail MAXSwerve module. |
| `thriftySwerveBlock` | Block Thrifty Swerve | A low-detail Thrifty Swerve module. |
| `thriftySwerveNarrowBlock` | Block Thrifty Swerve Narrow | A low-detail Thrifty Swerve Narrow module. |

Each description ends with the credit.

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
