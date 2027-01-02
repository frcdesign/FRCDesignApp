# Block CAD

A new robot starts as blocks, to settle its layout: does it reach, does it fit, and is it legal? A round should take minutes.
Everything else waits, since most first layouts are changed or dropped once the team sees them.

The team chooses the layout. Your part is to show them what each one gains and costs, quickly enough that they can try several.

## Marking it

Put `"stage": "block"` in the robot's file. It goes for every assembly in it, so nothing else needs marking:

```json
{
    "format": 1,
    "name": "Robot",
    "units": "in",
    "kind": "robot",
    "stage": "block",
    "parts": {}
}
```

`check` then only looks at the layout:

- what overlaps in a pose, and what hits on the way to one, which is `on-the-way`;
- what the game piece and field hit;
- along each of the robot's [sequences](assemblies.md#sequences), what the game piece hits, where nothing drives it, and which wheels
  squeeze it too much or miss it;
- the frame perimeter, starting configuration, height, reach, bumper gap and weight;
- whether it tips over, and what metal is outside the frame, where it gets hit;
- how much an elevator's or telescoping arm's stages still overlap at the end of their travel, which is `slide-overlap`;
- travel that an elevator's stages leave unused, and what stops them short of it, which is `unused-travel`;
- what's too low to clear the floor or the field's ramps, and whether the battery comes out.

Its answer has `blockCad` while any of it is blocks: `isWhole` says whether all of it is, but for the `others`. Tell the person
that the rest hasn't been checked. A clean block robot is a layout that works, not a robot that's ready to build.

A team's own checks wait too, unless one has `inBlocks: true`: see [checks.md](checks.md).

## What to put in

- **Everything that touches the game piece**: each wheel and roller, as a `cylinder` of its real diameter and width, with
  `"acts": { "as": "wheel" }`.
- **The game piece, and each field element it's scored on or picked up from**, with `"gamePiece": true`. `check` can't tell that a
  robot misses a goal that isn't in the file.
- **Every tube**: the frame, uprights, stages and arms, at their real size. Make each a `tube` with `"mockup": true`.
- **A rough plate** wherever plates will hold wheels, rollers or a pivot: a `plate` with `"mockup": true` and a simple `outline`
  around what it holds. It has no pockets, and no holes but for what goes through it.
- **Block swerves, and bumpers at their real size.** The example robot's `Drivetrain` and `Bumpers` are a place to start. Give it
  block swerves in place of its real ones, as [below](#block-swerves).
- **A `massLb` for each**, as a guess that counts the motors and gears that will go there. Say that it's a guess. A swerve needs one too.

A `box` does for anything else that takes up room, such as the battery, which also needs `"electrical": "battery"`. Any other shape can be a mockup with `"mockup": true`. Name
each for what it'll be: `Climber Winch`, not `Box 3`. Give one `connectors` where other things mount.

**Leave out** motors, gears, belts, chains, bearings, screws, pockets, exact plate edges, and all electronics but the battery.

## Going round quickly

1. **Start from the goals**, as agreed in the [brief](brief.md). List where it picks up and where it scores. Put those field elements and the game piece in first, with a
   pose for each: `Loading`, `Score High`, `Climbed`.
2. **Reuse a drivetrain and bumpers**, from the example or the team's last robot.
   For each mechanism, start from [one that's proven](brief.md#4-start-from-something-proven), and say what you changed.
3. **Draw the game piece's path, then what touches it**: its wheels and rollers, the tubes that carry them, then rough plates. Give
   what pivots or slides a joint. Write the path as a [sequence](assemblies.md#sequences), so that `check` follows it and the team
   can play it.
4. **Show a picture after the first pass**, before you tidy anything, in each pose that matters. Ask the one question that decides the
   most, such as where the arm pivots.
5. **Change one thing a round**, `check` it, and show it again. Say what it did to the reach, height and weight. Give a number you
   keep changing, such as an arm's length, a name under [`sizes`](assemblies.md#sizes), so the next change is one number.
6. **Try 2 or 3 layouts where they really differ**, each a copy or a [workspace](publishing.md#workspaces) of its own. Compare what they
   score, their weight, how many things move, and the hardest part to build.
7. **Get these right before any plate or gearbox starts.** Each is cheap to fix now and means starting over later:
    - It reaches every place it picks up and scores, in a pose for each, and nothing blocks the game piece along its [sequence](assemblies.md#sequences).
    - It doesn't tip over where its weight is highest or reaches furthest out. Give every block a `massLb`, or this means little.
    - Every slide has a `range`, and its stages still overlap at the end of it.
    - It clears the field's ramps, with `ramp` in `limits` if there are any, and the battery comes out in some pose.
    - There's room for a hard stop at both ends of whatever moves.
8. **Stop once the layout is settled.** Don't refine blocks that might be thrown away.

`assembly ratio --motor KRAKEN_X60` says how fast an arm or lift of blocks could move, if the team asks, with no motor in the file.

## Block swerves

Use `blockSwerves/` while it's blocks. Pick the module the team will buy, or the closest there is. Leave its `wheelAngle` at the
default, which points the wheels round the robot's center.

An MK5n or MK4i has a full-detail version that mounts at the same place, so swapping one moves nothing. On its entry, change:

|                  | Block                                          | Full detail                        |
| ---------------- | ---------------------------------------------- | ---------------------------------- |
| `part`           | `blockSwerves/sdsMk5n`, `blockSwerves/sdsMk4i` | `swerves/mk5n`, `swerves/mk4i`     |
| Powerpole boards | `"drivePowerpoleBoard": "true"`                | `"driveWiring": "POWERPOLE_BOARD"` |
| Ring terminals   | `"drivePowerpoleBoard": "false"`               | `"driveWiring": "RING_TERMINALS"`  |

Steering is the same, with `steer`. Everything else stays: `at`, `turn`, `on`, `connectors`, and the other choices. The block MK4i has
`drivePowerpoleBoard` only for a Kraken X60. The library has the other modules only as blocks, so those stay.

## Moving on

One mechanism at a time, when a person says its layout is settled. Suggest it, but never decide it for them:

1. Put `"stage": "detailed"` in that mechanism's own file. It then gets every check, while the rest stays blocks. What joins it
   to one that's still blocks waits for both.
2. **Never start over.** Swap each block for a library part, a shape to make or an assembly of its own, under the same name, so
   what's mounted on it stays put. A real part keeps the `connectors` you list on its entry. Give rough plates their holes and
   final edges, then add motors, gears and gearboxes, bearings and screws. Swap the swerves with the drivetrain.
3. `check` after each. Its new findings are what the blocks left open, so go through them as choices, not as mistakes.
4. Once every mechanism is detailed, take `stage` out of the robot's file. A `stage` finding says so if it's left with no blocks.
   The design is done when `mockups` is empty too.

Never mark something as block CAD to make findings go away. It goes back to blocks only if a person decides to lay it out again.
