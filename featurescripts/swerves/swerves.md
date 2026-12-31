# Swerves

## Summary

Swerve modules in full detail, generated for FRCDesignApp: `mk5nSwerve`, SDS's MK5n, sides A and B, and `mk4iSwerve`,
SDS's MK4i. Each is one part, each piece in its own color, with its motors' own decals and the logo on the MK5n's cap. Each sits where its block swerve
(`blockSwerves/`) does, and has the same mate connectors, so one can stand in for the other.

| File | Holds |
| --- | --- |
| `swerves.fs` | The features: their dialogs, mate connectors and properties |
| `mk5n.fs` | `buildMk5n`, which builds the module from its dimensions |
| `mk4i.fs` | `buildMk4i`, which builds the MK4i |
| `mk4iOutlines.fs` | The outlines of its plates, forks and wheel |
| `moduleParts.fs` | What the two share: placing their motors, and their screws |
| `swerveTables.ts` | Its studios, from the block swerve's. It generates `swerveTables.gen.fs`, the manifest `swerves.gen.json` and the logo's PNG |
| `lib/mk5nArt.ts` | The outlines the logo is drawn from |

The MK5n's dimensions and logo are read from SDS's own `MK5n-Layout-A.x_t`, from
<https://www.swervedrivespecialties.com/products/mk5n-swerve-module>. The logo is SDS's. The
MK4i's are read from the SDS CAD in Citrus Circuits' 2022 robot (`1678-22-A-0000.step`, "SDS MK4i Swerve Module, Falcons"),
linked from <https://www.citruscircuits.org/our-robots>. Their accessories, such as its L
plates, are the block swerve's (`blockSwerves/sdsAccessories.fs`).

Unreleased. It's a part set (`[parts.swerves]`, see docs/featurescripts/parts.md).

## Strings

Its labels, descriptions and messages are in [swerves.strings.txt](swerves.strings.txt), which `fs gen` writes.

## How it works

Side B is side A's mirror image across the module's diagonal, but for its motors and wheel, which are only moved: a mirrored
motor would have its logos backward.

The motors are `motors/`' own, built `mounted`, and offered by its shared choice: any that bolts on a 2 in circle to drive, and
a Kraken X44 or Thrifty Pulsar to steer. SDS sells the MK5n's pinions for a Kraken X60, NEO Vortex or NEO to drive and a
Kraken X44 to steer. The rest are there for teams that make their own. A Thrifty Pulsar is a block motor.

The MK4i's motors are offered as the block one's are: any that bolts on a 2 in circle, to drive or to steer. From its CAD's
gears, the motor along the frame's X side drives, and the one along its Y side steers.

**Wheel angle** is from the module's X to the way its wheel rolls, 45° by default, as on the block swerves
(`blockSwerves/blockSwerves.md`). The turret, forks, wheel and the gear the turret carries turn together.

On the MK4i, what turns is joined before it's turned, so only its joins with the rest depend on the angle. Its L plate is
joined last, and its tread is turned so many of its knobs' width: other ways, joining never finished at some L plate spacings,
3 in one of them.

Every piece runs into the next rather than only touching it. Faces that only touch, such as the turret's on its plate, made
uniting the module take minutes.

An MK5n takes about 10 seconds to build and an MK4i about 35, a third of it its tread, where a block one takes two, so lay a robot out with `blockSwerves/`.

## Issues found

- The MK5n's gears are only where they can be seen from outside.
- The MK4i's gears are an L2's, 6.75 to 1, as Citrus's are. SDS's other ratios differ only in a few gears' sizes.
- Their weights are unknown, as the block swerves' are.
- The MK4i has no decals but its motors': its CAD has no markings.
- The MK4i's offline build never finishes at an L plate spacing of 1 in. 1.5, 2, 2.5, 2.98, 3, 3.01 and 3.05 in build.
- Offline, some wheel angles fail after minutes, as the turned pieces can't be joined with the rest: 60° for both, 30° for the
  MK4i, and -45° and -135° for the MK5n. 0°, 45° and 90° build. The block swerves build at every angle tried.
- Not tried in Onshape.
