# Elevator hardware

## Summary

What an elevator kit has besides its bearing blocks (`elevatorBlocks`), generated for FRCDesignApp, each one part. So far
it's The Thrifty Bot's: its plates, gussets, chain attachment, cable pulleys and constant force spring. Files:
`elevatorHardware.fs` (the feature), `elevatorHardwareTables.ts` (the catalog: the enums and data in
`elevatorHardwareTables.gen.fs`, the Part Studio's configurations, and FRCDesign's manifest `elevatorHardware.gen.json`),
and `elevatorPlateTables.ts` and `chainAttachmentTables.ts` (the other two sets' studios and manifests).

Unreleased. It's three part sets (see docs/featurescripts/parts.md), one for each FRCDesignLib document its parts belong
in:

| Set | FRCDesignLib's | Studio | Parts |
| --- | --- | --- | --- |
| `elevatorHardware` | Linear Mechanism Components | `elevatorHardware` | ELEV-PULLEY and ELEV-SPRING |
| `elevatorPlates` | Structure | `elevatorPlate` | ELEV-GUSSETS, and ELEV-DRIVE but for the chain attachment |
| `chainAttachments` | Sprockets & Chain Accessories | `chainAttachment` | ELEV-DRIVE-001 |

The configuration asks Vendor, hidden until another vendor joins, then Type, hidden for the one chain attachment.

The rest of the kits is in other sets: its bearing blocks in `elevatorBlocks`, the 22 tooth sprocket (ELEV-DRIVE-003) in
`sprockets`, the chain tensioner (ELEV-DRIVE-007) in `tensioners`, and its bearings and fasteners in theirs.

## Strings

Its labels, descriptions and messages are in [elevatorHardware.strings.txt](elevatorHardware.strings.txt), which `fs gen`
writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this part, change the type. | The vendor has no such part | Type | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

## Parts

Sizes are in inches, from The Thrifty Bot's 2024 elevator CAD, which each kit's page links. WCP's belt in tube hardstop,
WCP-2169, is its STEP file's, its black finish assumed.

| Part number | Part | Size | Marked holes |
| --- | --- | --- | --- |
| ELEV-DRIVE-001 | #25 chain attachment | 1.375 by 0.55 by 1.203 | 3 tapped |
| ELEV-DRIVE-002 | Top bearing plate | 4.5 by 1.5 by 0.25 | 9, and 2 #8-32 in `retention` |
| ELEV-DRIVE-004 | Planetary mount plate | 4.5 by 2.875 by 0.236 | 15, and 28 in `gearbox` |
| ELEV-DRIVE-005 | Planetary mount spacer | 0.315 round, 0.394 long | none |
| ELEV-DRIVE-008 | Crossbar spacer | 0.375 round, 1.375 long | none |
| ELEV-GUSSETS-001 | Gusset | 2.438 by 2.438 by 0.098 | 9 |
| ELEV-GUSSETS-002 | Thin gusset | 2.438 by 2.438 by 0.098 | 9 |
| ELEV-PULLEY-001 | Cable pulley bracket | 1 by 2 by 1.063 | 2 tapped, and 2 in `axleHoles` |
| ELEV-PULLEY-002 | Cable pulley | 1.15 round, 0.564 wide | none |
| ELEV-PULLEY-003 | Cable tensioning cam | 1.125 round, 1 long | 1 tapped |
| ELEV-PULLEY-004 | Cable clamp base | 2 by 2 by 0.188 | 4 tapped, and 6 in `clamp` |
| ELEV-PULLEY-005 | Cable clamp top | 2 by 2 by 0.125 | 6 |
| ELEV-SPRING-001 | Spring bracket | 1 by 1.188 by 1.438 | 2 tapped, and 1 in `axleHoles` |
| ELEV-SPRING-002 | Constant force spring | 1.9 round, 1.25 wide | 1 in `end` |
| ELEV-SPRING-003 | Spring spool | 1.395 round, 1.3 long | none |
| ELEV-SPRING-004 | Spring retainer | 1.925 round, 0.15 thick | none |

Colors are what the kits' photos show, since the CAD is gray all over: black, but for the bare aluminum gussets and
spacers, the bare steel chain attachment, and the gold spring.

## How it works

`resolveChoices` finds the part in `ELEVATOR_HARDWARE`, which names its builder. The builder draws it with
`elevatorBlocks/blockShapes.fs`, and returns its holes, to mark, and any mate connectors besides `mateConnector`.

What bolts to a tube sits on the tube's face at the origin, out along +Z. What turns or slides on a bolt has its axis on
Z. A gusset's corner hole is at the origin.

## Issues found

- Not yet tried in Onshape: none of it has regenerated there.
- The Thrifty Bot names only the chain attachment's steel and the spring bracket's aluminum. The other materials are as they
  look. Its photos show a 3D printer's layers on the spool and retainers, so they're Onyx, as other printed parts are.
- No weight is published for a part alone, so a part's mass is its volume at its material's density.
- The top bearing plate's page says it's 6 mm thick. Its CAD is 0.25 in, as this is.
- The spring's strip is drawn wound in, with only its end hanging.
- The half inch hex coupler (TTB-0055), which joins a VersaPlanetary's shaft to the elevator's, isn't made: it isn't in the
  CAD.
