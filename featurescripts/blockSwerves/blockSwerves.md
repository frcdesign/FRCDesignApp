# Block swerves

FRCDesign's simplified swerve modules, generated for FRCDesignApp. Each is one Part Studio, whose configuration sets
every parameter, and one solid part with its motors and wheel.

Each module's feature is in `blockSwerves.fs`, its builder in the `.fs` file of its name, and its options in the `.ts`
file of its name in `lib/`. `blockSwerveTables.ts` lists them, and generates `blockSwerveTables.gen.fs` and the manifest
`blockSwerves.gen.json`.

Sizes are measured from FRCDesignLib's block document
(https://cad.onshape.com/documents/5e3874e07384706ec3840340/v/02eddefbbbe47c0aa22dae87). Inputs and options have the
names it shows, without its `Differentiation` variable. Motors come from `blockMotors/blockMotor.fs`.

It's a part set (`[parts.blockSwerves]`, see docs/featurescripts/parts.md). It has no frontend, so it can't be released
yet.

## WCP Swerve X2 (`wcpX2`)

### Summary

WCP's Swerve X2, X2i, X2t and X2c, from the block document's tab Block Swerve - WCP Swerve X2. The X2's motors stand on
the module. The others' hang beside it.

### Strings

The feature is **Block Swerve X2**: "A low-detail Swerve X2, X2i, X2t or X2c module.", then the credit. It reports no
message.

| Input | Options (the default in bold) | Shown |
| --- | --- | --- |
| Configuration | **X2**, X2 Right, X2 Left, X2i, X2t Right, X2t Left, X2c Right, X2c Left | Always |
| Mount | **Corner**, Tube | Always |
| Bottom Support Plate | **On**, off | Corner |
| Plate Offset | A length from 0 to 12 in, **2 in** | Always |
| Drive Motor | **Kraken X60**, NEO V2.0, NEO Vortex, Falcon 500 V1/2, Falcon 500 V3, NEO V1.1, NEO V1.0 | Always |
| Steer Motor | **Kraken X60**, Kraken X44, NEO V2.0, NEO Vortex, Falcon 500 V1/2, Falcon 500 V3, NEO V1.1, NEO V1.0, Thrifty Pulsar, CTRE Minion | Always; an X2c has only the X44, Pulsar and Minion |
| Encoder Orientation | Straight, **Diagonal** | X2i, X2t, X2c |

The part is named for its configuration, like Swerve X2t Left (Block), by West Coast Products. It's black aluminum.

### How it works

The origin is the plate's outside corner, on top of the frame. The module is at -X and +Y. On a tube, the origin is on
the tube's center line. A left is its right's mirror image across y = -x.

1. The plate and housing are outlines, extruded and joined. A symmetric one is drawn as one side and its mirror image.
2. Hanging motors get a deck round both, and the plate and lower housing are cut back round them.
3. The encoder, screw heads, support plate, fork and wheel are added.
4. The motors are placed on their pads or under the deck, and everything is joined.

| Mate connector | Where | Z |
| --- | --- | --- |
| `mateConnector` | Under the plate, on a hole over the frame | Into the frame |
| `originMateConnector` | The block document's origin | Up |

### Issues found

- CTRE Minion builds a Kraken X44, as the block document's looks the same.
- Plate Offset always shows, as a typed length can't be hidden. It does nothing without the support plate.
- The X2t's and X2c's upper housings are measured from renders, to about 0.02 in.
- The post between the X2t's deck and its gusset is inferred.
- The deck's screw holes stop 0.05 in above the motors, and the round spacer is 0.36 in, where the block document's is
  0.375 in. The offline evaluator can't join them otherwise.
- The motor pads are square to the module. The block document's are turned about a degree.
- Aluminum is the solid block's weight, not the module's.
- None has run in Onshape.

## WCP Swerve X2S (`wcpX2s`)

### Summary

WCP's Swerve X2S and X2St, from the block document's tab Block Swerve - WCP Swerve X2S. The frame's tubes go between the
module's two plates. The X2S's motors stand on it, and the X2St's hang from it.

### Strings

The feature is **Block Swerve X2S**: "A low-detail Swerve X2S or X2St module.", then the credit. It reports no message.

| Input | Options (the default in bold) |
| --- | --- |
| Style | **X2S (Left)**, X2S (Right), X2St (Left), X2St (Right) |
| Drive Motor | **Kraken X60**, NEO Vortex, Falcon 500 V1/V2, Falcon 500 V3, NEO |
| Steer Motor | **Kraken X44** |
| Mounting | **Standard**, Lower Support |

The part is named for its style, like Swerve X2St Left (Block), by West Coast Products. It's black aluminum.

### How it works

The origin is on the swerve's axis, on the floor. A right is its left's mirror image across y = -x.

1. The lower plate and housing are extruded, and the housing's corner is cut out by the steer motor.
2. The X2S gets a top plate with an opening round its motors. The X2St gets a deck round both motors and a belt cover.
3. The lower support is a plate below the frame, on a spacer.
4. The fork, wheel and motors are added, and everything is joined.

| Mate connector | Where | Z |
| --- | --- | --- |
| `mateConnector` | The lower plate's top, on a hole under the frame | Into the frame |
| `originMateConnector` | The block document's origin | Up |

### Issues found

- The lower support's wheel hole is 3.75 in, where the block document's is about 3.56 in. Its wheel cuts into the plate.
- The X2St's nut pockets are 0.125 in deep and its encoder's marks 0.05 in: neither depth is measured.
- The X2St's outline is measured from renders, to about 0.02 in.
- Aluminum is the solid block's weight, not the module's.
- None has run in Onshape.
