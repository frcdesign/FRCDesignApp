# Swerves

## Summary

Swerve modules in full detail, generated for FRCDesignApp: `mk5nSwerve`, SDS's MK5n, sides A and B. Each is one part, each
piece in its own color, with SDS's logo on its cap and its motors' own decals. Each sits where its block swerve
(`blockSwerves/`) does, and has the same mate connectors, so one can stand in for the other.

| File | Holds |
| --- | --- |
| `swerves.fs` | The feature: its dialog, mate connectors and properties |
| `mk5n.fs` | `buildMk5n`, which builds the module from its dimensions |
| `swerveTables.ts` | Its studios, from the block swerve's. It generates `swerveTables.gen.fs`, the manifest `swerves.gen.json` and the logo's PNG |
| `lib/mk5nArt.ts` | The outlines the logo is drawn from |

The dimensions and the logo's outlines are read from SDS's own `MK5n-Layout-A.x_t`, from
<https://www.swervedrivespecialties.com/products/mk5n-swerve-module>. The logo is SDS's. Its accessories, such as its L
plates, are the block swerve's (`blockSwerves/sdsAccessories.fs`).

Unreleased. It's a part set (`[parts.swerves]`, see docs/featurescripts/parts.md).

## Strings

Its labels, descriptions and messages are in [swerves.strings.txt](swerves.strings.txt), which `fs gen` writes.

## How it works

Side B is side A's mirror image across the module's diagonal, but for its motors and wheel, which are only moved: a mirrored
motor would have its logos backward.

The motors are `motors/`' own, built `mounted`, and offered by its shared choice: any that bolts on a 2 in circle to drive, and
a Kraken X44 or Thrifty Pulsar to steer. SDS sells the MK5n's pinions for a Kraken X60, NEO Vortex or NEO to drive and a
Kraken X44 to steer. The rest are there for teams that make their own. A Falcon 500 and a Thrifty Pulsar are block motors.

Every piece runs into the next rather than only touching it. Faces that only touch, such as the turret's on its plate, made
uniting the module take minutes.

A module takes about 15 seconds to build where a block one takes two, so lay a robot out with `blockSwerves/`.

## Issues found

- Its gears are only where they can be seen from outside.
- Its weight is unknown, as the block swerve's is.
- Not tried in Onshape.
