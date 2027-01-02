# Assembly files

An assembly is one `NAME.assembly.json` in the person's project. You and the person both edit it, so keep it tidy: names
that say what a part is, and one entry for parts that repeat. Names are capitalized words with no hyphens, such as
`Left Rail` or `Pivot Bearings`. A whole example has no problems, so copy its shape:
[`examples/robot/Robot.assembly.json`](../examples/robot/Robot.assembly.json) is a whole robot: a drivetrain, bumpers, an
intake that swings out over them, an elevator and an arm, each a file made of smaller ones. For stages that slide,
[`examples/elevator/Elevator.assembly.json`](../examples/elevator/Elevator.assembly.json) is The Thrifty Bot's two stage
elevator, with a box tube carriage and its chains, ropes and spring.
[`examples/wcp-elevator/Elevator.assembly.json`](../examples/wcp-elevator/Elevator.assembly.json) is a continuous one on WCP's
blocks, whose belts run inside its tubes, and whose tube carriage is joined with tube plugs.

```
node "<skill>/scripts/parts.mjs" assembly check robot.assembly.json
```

| Command                            | Gives                                                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `assembly check <file>`            | The problems found, screws between each pair of parts, mass, and size in each pose                          |
| `assembly fix <file>`              | What it changed in the file (`fixed`), what it undid (`putBack`), and a new check                           |
| `assembly sizes <file>`            | Its named sizes, and what each sets. `--set height=42` changes one. See [Sizes](#sizes)                     |
| `assembly wiring <file>`           | What's on each plate that wires run on, and where each wire comes to it, to draw `wirePaths` by             |
| `assembly plate <file> <plate>`    | Draws a plate around its holes, and says how. `--tube`, `--wall`, `--arc` and `--lighten` too               |
| `assembly gearing <file>`          | Each pair of gears, belt and chain, its ratio, and the spacings that suit it                                |
| `assembly joints <file> [holes]`   | What a screw there goes through, and the ways to hold it. `--hold` puts it in                               |
| `assembly plugs <file> [tube]`     | Tube ends with no plug, and the plugs that fit one. `--vendor` puts them in, with screws                    |
| `assembly hang <file> --pose NAME` | Hangs a robot from a field element in that pose, by a hook. See [Posing on the field](#posing-on-the-field) |
| `assembly show <file> [part]`      | A picture, and where every part (or one) is. `--pose`, `--view` and `--out` too                             |
| `assembly path <file>`             | How a game piece goes through the robot. See [Sequences](#sequences)                                        |
| `assembly near <file> <part>`      | What holds one part, and what it touches, meshes with and moves with                                        |
| `assembly bom <file>`              | What to order, cut, print and make, counted                                                                 |
| `assembly view <file> [--port N]`  | A web page showing it in 3D on this computer, which follows each save                                       |

The rest is in files of its own. Read one when you get to it, not before:

| When                                                                                  | Read                           |
| ------------------------------------------------------------------------------------- | ------------------------------ |
| Starting a new robot or mechanism, before you model any of it                         | [brief.md](brief.md)           |
| Sending a design to other CAD, or bringing one in and cleaning it up                  | [cad-files.md](cad-files.md)   |
| Publishing to Aster, versions, or modeling a big idea apart from the design first     | [publishing.md](publishing.md) |
| `check` counts open comments, someone asks you to look at them, or you leave your own | [comments.md](comments.md)     |
| A question about many parts of a robot too big to read                                | [querying.md](querying.md)     |
| Writing, changing or turning off a check                                              | [checks.md](checks.md)         |

## Working on one

The person should be able to explain the robot to a judge when it's done, so do this with them: say why at each step, and
leave the choices to them.

1. Agree the [brief](brief.md) with the person, and keep it in the top file's `brief`. Then the limits: frame perimeter, starting size and height, reach past the frame, and weight. Take
   them from this season's game manual, never from memory, since they change every year. Then ask how the robot folds up to
   start a match, its starting configuration, before designing anything that reaches out: each mechanism needs a way back in.
2. Start `assembly view` in the background, since it runs until stopped, and give the person its `url`.
3. Use the fewest parts and least material that do the job, and keep what's heavy low. Before adding a part, see if one that's
   there can do its job.
4. Add a few parts at a time. After each change run `check`, fix what it finds, then look at a `show` picture. A check
   can't tell that a part faces the wrong way.
5. Put screws in with [`assembly joints`](#bolting-parts-together), which works out how long they are. `check` names how far a
   screw is off after something changes.
6. Before you call it done, `check` must find nothing, or only what's in `accept` with a reason: the person's for an
   error or warning, and yours or theirs for guidance.

### From a mockup to the real thing

Most robots start as block CAD: every wheel, roller and tube, rough plates, block swerves and bumpers, with no motors or gears. Mark
one with `"stage": "block"`, and `check` only looks at its layout. The finished robot is the same file, refined one part at a time, so
good block CAD already looks much like it. **Read [block-cad.md](block-cad.md) before you start a robot or a mechanism**: it holds
what goes in, how to go round quickly, and how each mechanism moves on to every check.

A `box` or `cylinder`, or any shape with `"mockup": true`, holds the place of a part still to be designed. `check` lists them as
`mockups`, and skips how they're fastened.

The checks cover geometry, fit, what's wired to what, and what usually makes a robot last. They don't cover strength, wire
sizes, how fast a motor gets something moving, or whether the mechanism works. Say so rather than calling a design proven.

### Dividing up a robot

Divide it the way teams do, so that everyone finds things where they expect them. Use the team's own names if they have them.

1. **Mechanisms first.** The robot's file holds only those: a drivetrain, bumpers, an intake, an elevator, an arm, a climber.
   Everything on the robot is in one of them. Electronics on the belly pan go in the drivetrain, and a light on top of the
   elevator goes in the elevator.
2. **Then units.** Inside a mechanism, make an assembly of each thing that's built by itself: a gearbox, an elevator's outer and
   inner stages, a roller, a claw. Three levels are plenty.

Each holds all that's part of it:

- **A gearbox** goes from the motor to what it turns: gears, the last chain or belt with both sprockets, the shaft or pivot, and
  the encoder. Give that shaft the `moves`, and mount what it swings on it: `"on": "Pivot Gearbox/Pivot Shaft"`.
- **What mounts a mechanism** is in it: its screws, plates and braces, placed on its own parts, not on what they go into. Then
  screws that thread into another mechanism have nothing to thread into when `check` sees that file alone, so
  [`accept` that](#answering-what-check-finds) with `"alone": true`.
- **Only what joins two mechanisms**, such as wires, is in the robot's file.
- **What moves on its own** is its own assembly, even when it sits on another mechanism: a hood is apart from its shooter.
- **What the team makes more than one of** is one file used again, such as two climber arms.
- **A part's name says what it is**, such as `Left Side Plate` or `48t Gear`, never `Part 21` or only a number. After an import,
  rename those first. Say `Left`, `Right`, `Front`, `Back`, `Upper` or `Lower` where copies mirror each other, and number the rest.
- **A long list goes in `folders`**, one for each shaft with all that's on it, then each drive, the frame, guards and electronics.

Ask whether the team numbers its parts. If it does, follow that. If not, offer it: two digits for the mechanism and two for the part,
so 0201 is the arm's first. `articles citrus-2023` shows how one team did both.

Settle this with the person while the robot is still blocks. It's how the work gets shared out, too.

## The file

```json
{
    "format": 1,
    "name": "Intake",
    "units": "in",
    "limits": {
        "frame": ["Left Rail", "Right Rail"],
        "startSize": [28, 28, 42],
        "reach": 12,
        "massLb": 115
    },
    "parts": {},
    "folders": { "Frame": ["Left Rail", "Right Rail"] },
    "poses": { "Deployed": { "Pivot": -90 } },
    "accept": [
        {
            "check": "single-screw",
            "parts": ["Bracket", "Left Rail"],
            "why": "The slot keeps it from turning"
        }
    ]
}
```

The numbers in `limits` here are only an example. Lengths are in `units`, `in` or `mm`, and angles in degrees. Z is up. What the commands answer is
always in millimeters and grams.

- `limits`: `frame` (the parts whose outline is the frame perimeter), `perimeter`, `startSize` `[x, y, z]`,
  `startHeight`, `reach` (past the frame, in any pose), `height` (in any pose), `massLb` or `massKg`. Leave out any that
  don't apply. Where the field has a ramp or bump to drive over, `ramp` is `{ "slope": 15, "crest": 30 }`: how steep it is, and
  how far it bends at its top, which is twice the slope for a peak and without `crest` the same as it, for a flat top.
- `sizes`: the few numbers that decide the rest, by name. See [Sizes](#sizes).
- `folders`: parts listed together, only to keep a long list tidy, such as a shaft's spacers. What's built on its own is an
  assembly instead, as under [Dividing up a robot](#dividing-up-a-robot).
- `poses`: how far each part with `moves` has gone. `start` always exists, with everything at 0. `false` leaves out a game
  piece, or an assembly of them, such as `"start": { "Intake/Coral": false }`.
- `sequences`: what the robot does in order, such as scoring or climbing. See [Sequences](#sequences).
- `startingPose`: the pose that's the robot's **starting configuration**, how it's folded up when a match starts. It's `start`
  without one. There, everything but the bumpers has to be inside the frame perimeter, and `startSize` and `startHeight` are
  what the season allows. A screw's head can stick out up to 1/4 in.
- `shownPose`: the pose it opens in, and that its picture is of, such as one with its intake out. It's `startingPose` without
  one.
- `accept`: findings to leave out, by `check` and `parts`, each with a `why`. See "Answering what `check` finds".

A robot's origin is the middle of its frame, on the floor, with its front toward -Y and its right toward +X. Give a drivetrain
the same origin, and it goes in the robot's file with no `at`.

## Sizes

Most mechanisms come down to a few numbers, such as how long an elevator's uprights are. Give each a name, and have what depends
on it say how. Then the person changes one number to try another, and can see what it decides:

```json
"sizes": {
    "uprightLength": { "is": 38.5, "why": "As tall as fits under the trench", "step": 0.5 },
    "topShaft": "=uprightLength - 1.5"
},
"parts": {
    "Left Upright": { "shape": "tube", "stock": "WCP-0895", "length": "=uprightLength" },
    "Top Shaft": { "shape": "shaft", "stock": "TTB-0069", "length": 19, "at": [-9.5, -2.75, "=topShaft"] }
}
```

- **Agree them with the person first**: ask which numbers they'd want to change, and write why each is what it is in `why`, in their
  words, without quoting a number that changes with it. Three to six is plenty for a mechanism. A number that only one part has stays a number.
- Anywhere the file has a number, it can have a formula: `=`, then numbers, sizes, `+ - * / ( )`, and `min`, `max`, `abs`, `sqrt`,
  `sin`, `cos` and `tan` in degrees, or `round`, `up` and `down` to a multiple, as `=down(width / 3, 0.5)`. A library part's `choices` can't.
- `step` is what it goes up by, such as 0.5 where holes along a tube have to line up. `unit` is `deg` or `count` for one that isn't a length.
- A size is written in one file. Another file that needs it, such as an assembly inside, takes it with
  `"uprightLength": { "from": "Elevator.assembly.json" }`. Both files have to be in the same `units`.
- **Mount parts on connectors before you reach for a formula**: what's `on` a part follows it with none. Count holes from a tube's end
  with a minus, as `Left Upright.right1#-1` for its last, and they stay at that end as it gets longer.
- `assembly sizes <file>` lists them, with what each `sets`. `--set uprightLength=42.5` changes it and answers with `newProblems`. Go
  through those with the person: a taller robot may tip. `newLengths` lists the screws to buy in another length. What was accepted is
  asked about again where its parts changed.
- `fix`, `shafts` and the other commands never write over a formula. `fix` lists what it left as `workedOut`.

People see them in the viewer, under Views, as Sizes: picking one highlights what it sets. On a robot in Aster its team can try another
value there, see the problems that causes, and save it or leave it for you as a comment. Then do all that the size can't: make the
change, fix the problems it lists, and check.

## Parts

Each entry in `parts` is one of:

- **A library part**: `"part": "bearings/bearing"` with `choices`, or `"partNumber": "WCP-0783"`. Get both from `find`.
- **A shape to make**: `"shape"`, with a `material`, or for a tube, shaft or nut strip, `stock`, the part number of what it's
  cut from. `parts stock 2x1` lists it, prepunched tube included:
    - `plate`: `thickness`, `holes`, `outline` and `cutouts`. Its bottom is on Z 0. Place its holes first, then give its outline as
      `{ "wall": 0.25 }`: a circle that much bigger around each, and straight lines that just touch the outermost ones. That's
      right for most plates, and [`assembly plate`](#drawing-a-plate) does it. As a last step, for looks, `arcs` bends some of those lines:
      `{ "wall": 0.25, "arcs": [{ "between": ["motor", "pivot"], "by": 0.5 }] }` goes in by 0.5, and `-0.5` would go out. Without `by`,
      it goes in as far as fits. `"tight": true` bends in every line where that leaves out much of the plate.
      Where it has to go a way of its own, `links` pulls a string around each group
      instead, and joins them: `{ "wall": 0.25, "links": [["motor", "axle"], ["axle", "mount#1"]] }`.
      Where there's no hole to go around, a link can have `[x, y, radius]`. A link can also be a strip bent along the arc
      through three of them: `{ "arc": ["pivot", [3, 2, 0.6], "axle"] }`. It's tangent to the circles around all three. `corner` then rounds where links meet, so a large one
      blends them. Where holes don't decide its shape, `outline` is
      its corners. `corner` is their radius, or a list with one for each. Leave it out, and each gets a usual one that fits:
      0.25 in, or 0.156 in where the plate goes around it. Cutouts and a tube's windows do the same. `"corner": 0` is for a sharp one. `bosses` are round posts up from its top, for a printed mount, by name as holes
      are: `at`, `across`, `height`, and the `diameter` of the hole all the way through each. They mount as holes do.
      `drilled` is straight holes in any direction, such as in the edges of a printed bracket whose side is its outline: each
      has `at` `[x, y, z]` on the face it goes into, `zAxis` the way that face points, `depth`, `diameter` and maybe `tap`.
      `ties` are zip ties, each a pair of holes either side of a wire, by name:
      `{ "power": { "at": [[2, -8, 90]], "across": 0.3, "diameter": 0.19 } }`. `at` is each tie's middle and which way its
      wire runs, in degrees from X, and `across` how wide what it holds is. Each tie is a connector, `power#1`, for a cable's
      `through`. `"under": true` puts the wires below it. Lightening leaves material around each hole.
    - `tube`: `length` with `stock`, or for custom tube, `size` `[y, z]` and `wall`. It runs along X from 0, centered on it.
      `firstHole` is how far from its start a prepunched tube's first hole is, if not as sold. `holes` adds more, and `windows`
      rectangles, such as for a belt to come out through: each a `face`, `at`, `size` `[along, across]` and maybe a `corner`
      radius. They go through only that face's wall, or both with `"through": true`. `ties` are zip ties as a plate's, each
      with a `face` and `at` as `[x, across, degrees]`.
    - `nutStrip`: `length` with `stock`. A bar of tapped holes along X from 0, two rows that cross through it: `top1` with
      `bottom1`, and `left1` with `right1` between them. `drilled` (`holes` such as `["top1#2"]`, and `diameter`) takes the
      threads out of some, for a screw that only passes through.
    - `gear`: `teeth`, `pitch` (its diametral pitch), `thickness`, `bore` as `{ "profile", "across" }`, and `holes`. For a
      gear the team makes: look for one to buy first. `pressureAngle` is 14.5 unless you say. `helix` slants its teeth by that many
      degrees, so a printed one is stronger and quieter, and its mate's is the opposite (`20` and `-20`). They push along their shafts,
      so keep both from sliding.
    - `pulley`: a belt pulley to print, which Robot pulley builds. `belt` (`5mm HTD`, `3mm GT2` or `RT25`), `beltWidth` for all
      but RT25, `teeth`, `flanges` (`small`, `medium` or `large`, or leave them out), and `bore` as a gear's. Its middle is at Z 0.
    - `hub`: several things on one axis, printed as one part, such as a wheel's hub with its pulleys. `layers` go from Z 0 up:
      a pulley or a gear, as above, or a plain round's `across` and `length`. `bore` goes through them all, and `seats`
      (`across` and `depth`) is a pocket for a bearing in each end. Give a layer a `name` to mount something on its middle.
    - `printAdapter`: a metal insert that keeps a shaft from rounding out a print, by its number as `adapter`, such as `WCP-1121`.
      Give the pulley or gear the same `adapter`, and Robot print adapter cuts the pocket for it into its `end`. Then put
      the insert `on` its `adapter` connector, and `fixedTo` it.
    - `shaft`: `length` with `stock`, or `profile` `round` or `hex` and `across`. `bore`, `boreDepth` from each end, `tap`,
      and `grooves` for e-clips, each `at`, `width` and `diameter`. It runs up Z from 0.
- **A plain shape**, for a mockup, or a bought part the library doesn't have: `box` with `size`, or `cylinder` with
  `diameter` and `length`. Both are centered on X and Y, and up from Z 0. Give it `massLb` or `massKg` if you know it.
- **A STEP file**: `"step": "cad/gearbox.step"`.
- **A game piece**: any shape with `"gamePiece": true`, placed where the robot holds it. Add one to anything that picks one up.
  `check` says what it hits, but for wheels and belts, and leaves it out of the weight, size and parts to buy. What the robot
  scores on is one too: put it where the robot would be up against it, and add a pose for each place to score.
- **Another assembly**: `"assembly": "Intake.assembly.json"`. Its parts are then `Intake/Roller`.

Any of them can have `connectors` of its own, as `{ "NAME": { "at", "zAxis", "xAxis" } }`. `at` is one point or a list, as for holes.

### A part the library doesn't have

A plain shape, a STEP file or a plate can say what it `acts` as, so the checks and `assembly drives` count it as they do the
library's. Look for one in the library first. Take its numbers from the vendor's page, and tell the person which you couldn't find.

A worm gear motor from AndyMark, much like a window motor, with the numbers on its page (`holdsStill` is from its reviews):

```json
"Window Motor": {
    "step": "cad/am-2235a.step",
    "buy": { "name": "Snow Blower Motor", "vendor": "AndyMark", "partNumber": "am-2235a" },
    "massLb": 1.1,
    "connectors": { "shaft": { "at": [0, 0, 1.2], "zAxis": [0, 0, 1] } },
    "acts": { "as": "motor", "axis": "shaft", "stallTorqueNm": 7.91, "stallAmps": 24, "freeRpm": 100, "holdsStill": true }
}
```

- `axis` is the connector it turns about, along its Z. Without, it's the part's own Z. A motor's is where its shaft leaves its
  face, pointing out. A gear's, sprocket's or pulley's is in the middle of its teeth.
- `motor`: `stallTorqueNm` or `stallTorqueInLb`, `stallAmps`, `freeRpm` and `peakWatts`, at 12 V, after any gears inside it. Give
  what's known. The torque can come from `peakWatts` and `freeRpm`, and the speed from `peakWatts` and the torque. Without a
  torque, nothing can say what it lifts. `holdsStill` is for one that can't be turned from its shaft, such as with a worm gear in it.
  It needs a motor controller in the file unless it has `ownController`.
- `bearing` and `wheel`: nothing more.
- `gear`: `teeth` and `pitch`, its diametral pitch.
- `sprocket`: `teeth` and `chain`, `#25` or `#35`.
- `pulley`: `teeth`, `belt` (`5mm HTD`, `3mm GT2` and so on) and maybe `beltWidth`.
- `shaft`: `profile`, `hex` or `round`. Its axis runs along it from its start.

A made `gear`, `pulley`, `hub` or `shaft` already is what it is, and one that's bought can be drawn that way, with `buy`.

`"lighten": { "pattern": "truss", "wall": 0.1875, "tab": 0.1875, "rib": 0.1875, "corner": 0.156 }` pockets a plate all the way through,
with straight ribs from hole to hole. They only end along an edge where no hole is near, or on a long, narrow arm. They're where they hold the holes stiffest against each other, for a few pockets of about one size
that a bit with the `corner` radius can cut. Say which holes they join, and why, when you show it. It keeps `wall` along its
edges, and `tab` around its holes. It isn't a strength check, so say so. A big plate can have a pattern instead, with a `spacing`
from rib to rib: `"squares"` on their corners, such as for a belly pan, or `"triangles"`. Where a truss leaves out a rib
that a hole needs, `ribs` names pairs of holes to have one between: `[["standoffs#2", "axle"]]`.

`motors` bolts motors to a plate: `{ "drive": { "motor": "KRAKEN_X60", "at": [2, 1], "bore": 0.95, "screws": [90, 210, 330] } }`. It makes
the holes, `drive` for the shaft and `driveScrews`, and an outline whose links name `drive` goes around the whole motor. `motor` is a
block motor's choice, `screws` are which of its holes to use, in degrees from X, and `turn` turns them all. The plate's edge is the
motor's own there, as is usual, whatever its `wall`. `offset` takes the edge that much farther out, for a team that wants
plate past the motor. Put the motor
`on` `plate.drive.back` with `"flip": true`, or on `plate.drive` to hang it from the bottom. Make `bore` bigger than its pinion.

`tubes` are the box tubes a plate is flat on: `{ "leftRail": { "match": "Left Rail" } }`. The plate's edge then goes around a
rectangle as wide as the tube, so it's flush with the tube's sides and lines up as it's put on. It starts at the tube's end where that's near,
goes just past the last of the plate's holes on it, and follows the tube when that moves. `length` says how far along it to go instead: far enough to
spread the load over a few more screws, but not past where the plate does anything. `inset` leaves the edge that much short of the tube's sides, which some
teams prefer, as then nothing sticks out if a hole is a little off. Flush is the usual, as it shows when the plate is on straight. Only parts of the same file can be named. For a tube in another, give
`from` and `to`, two points on its middle, and how wide it is `across`. Its rectangle's corners are `leftRail#1` to `#4` in `links` and `arcs`. Where one tube ends at
the side of another, leave out `links`, which gives a gusset with straight sides. Two links that only touch can't be joined.

`cutouts` are holes of any shape: each an `outline` of corners, and maybe a `corner` radius. One that goes past the plate's edge is
a notch, such as to hook it over a tube, and its `corner` rounds where it meets the edge too. Where something square fits into one, give it `dogEars` instead of `corner`: how wide a bit
clears each corner, such as `0.1875`.

`holes` names each set: `{ "motor": { "at": [[0, 1], [0, -1]], "diameter": 0.201 } }`. `at` is one hole or a list. A tube's hole
also has a `face`, `+y`, `-y`, `+z` or `-z`, with `at` as `[x, across]`, and goes through both walls unless `through` is
`false`. `tap` names a tapped hole's thread, such as `#10-32`. A plate's hole can have a `countersink` diameter, and a `wall` of its own,
such as less around a small screw beside a bearing.

Where two parts bolt together, type the holes in one, and have the other match them: `"gearbox": { "match": "Gearbox.mount" }`, or a
list of them. They follow when that part moves or changes, and so does an outline drawn around them, with no numbers to keep the same.

- Name the holes as you would to mount on them: `Gearbox/Side Plate.mount` for a part inside an assembly, and `#2` for one of a set.
- They're as wide as the other's, or a screw's clearance where those are tapped. Give a `diameter` for another width, or with a `tap`.
- A plate's or tube's holes can match any part's that point the same way. A part can be on one of a plate's holes, such as its
  `output`, while the plate's others match that part's. They line up as the robot starts, so match parts that move together.
- Match when the holes are the same because they have to be: two sides of a gearbox, or a plate and what it bolts to. Say which part
  decides, so the person knows which one to change.

### Drawing a plate

Draw plates in this order, and show the person each step, since it's how they'd do it in CAD:

1. Place its `holes` and `motors`, and leave its `outline` out.
2. `parts assembly plate arm.assembly.json "Side Plate" --tube "Left Rail"` draws the circles, a rectangle around the tube, and the lines.
   Give `--tube` for each tube it's screwed to, and `"Left Rail,4"` for one to go 4 along. `couldFollow` lists those left out. It answers with the size of circle around
   each size of hole (`circles`), which two holes each line runs between (`boundary`), which holes no line touches (`inside`), and
   its `area`. Ask if any hole on the edge could move in: that's what makes a plate smaller.
3. `--lighten` pockets it too. Leave plastic and small plates whole.
4. `couldBend` lists the lines that could be arcs, how far, and what each saves. Offer those, and don't pick them yourself. For one they want:
   `--arc "motor,pivot"`, or `--arc "motor,pivot,0.5"` for how far in. Each time, give every arc it should have.

It keeps the file as it was where the new outline would cause an error, such as when the plate would hit something, and `problems`
says what. Then give it another `--wall`, or `links` around what's in the way.

## Placing parts

Mount parts on each other's connectors, not on worked-out positions: then moving one moves what's on it.

- `on`: a part, or its connector as `plate.motor`. A set of holes puts one copy in each. A list puts one on each.
  `plate.motor#2` is only the second, and `#-1` the last. Without `on`, a part is placed from the assembly's origin.
- `at`, `turn` (around Z) and `flip` move it from there, along that connector's axes. `zAxis` and `xAxis` point it another
  way.
- `by`: which of its own connectors to mount it by.
- `spaced`: for a shaft, how far it is from another from the teeth on both, so that changing a gear moves it. See below.

Connectors point out of the material:

- A hole set `NAME` is on the plate's top or the tube's face, and `NAME.back` is where it comes out: a plate's
  underside, or a tube's far wall. So a screw on `plate.motor` goes in from the top, and its nut on `plate.motor.back`.
- Plates, tubes, shafts and plain shapes have `start` and `end`.
- Prepunched tube has a connector for each row of holes, on each face: `top1` and `bottom1` on the narrow faces of 2x1, and
  `left1` to `left3` and `right1` to `right3`, from the bottom up, on its wide ones. `Rail.left1#4` is the fourth hole along.
- Library parts have `main`, `top` and `bottom`, as in SKILL.md, and mount by `main` without `by`.
- Library parts' screw holes are sets too: `holes` for a screw to go through, `tapped` for threaded ones, or a name of their
  own, such as an elevator block's `sideHoles`. `get` lists them. `NAME.back` is where one goes through.

With `by`, two connectors meet face to face: `"on": "plate.axle", "by": "bottom"`. Washers have no `bottom`: they sit on what
`on` names without `by`.

`moves` makes a part move in poses: `{ "type": "turn" }` or `"slide"`, on its own `axis`, `z` unless you say. What's mounted
on it goes along. People drag these parts in `view`, so give each one its real limits:

- `"range": [0, 27.5]`: how far it goes each way from the start. Without it, it's dragged only as far as the poses take it.
  `check` looks at how much of a slide is still held at each end of it, and for a hard stop there: for an elevator's stages
  in any file, and for everything else in a robot's. It names a hard stop that nothing ever meets, too.
- `"limits": [{ "while": { "part": "Elevator", "range": [0, 5] }, "range": [-20, 45] }]`: how far it goes while another part
  is in a range of its own, such as a wrist that would hit the arm it's pulled into. Neither can be dragged past it.
- `"follows": { "part": "Second Stage", "ratio": 2 }`: it goes along with another part, as a cascade elevator's carriage
  does. Poses then move only the one it follows. A continuous elevator's stages need none: put each on the one outside it, with
  a `range` and no `follows`, and its cord through all of them has them go up from the inside out, whichever one is dragged.
  A real one usually needs magnets to hold the outer stages down until then, so tell the person.
  What turns for all of them, such as its spool, lists them: `"part": ["Middle Stage", "Inner Stage"]` adds up how far each goes.

A loop of parts, such as a four bar, needs one more thing: which connectors its last pivot joins.

```json
"linkages": {
    "Four Bar": { "joins": ["Coupler.end", "Rocker.tip"], "solves": ["Coupler", "Rocker"] }
}
```

- Mount each bar on the one before with `moves`: the crank and the rocker on the frame, and the coupler on the crank.
- `joins`: the two connectors that share the last pivot's axis. They have to be together at the start.
- `solves`: the two parts that go wherever keeps them together. Poses, `range` and `follows` move only the others, here the crank.

`fixedTo` lists parts it's welded, glued, pressed or keyed to, which counts as holding it. List what each gear, pulley and
sprocket is keyed to, since that's also how `check` follows a motor to what it moves.

`reduction` on a gearbox, such as a planetary, is how many times its motor turns for each turn of its output: `"reduction": 12`.
The library's don't say, since it depends on the stages in it. Without one, nothing past the gearbox can be worked out.

### Spacing shafts by their gears

`"Middle Shaft": { "spaced": { "pairs": [["First Gear", "Motor Pinion"]], "toward": 172 }, … }` puts the shaft as far from the motor as
those two gears need. Each pair is the one on this shaft, then the one it turns with. `toward` is which way it goes from that one, in
degrees around from X: it's a choice of layout, so settle it with the person. `at` only moves it along its axis, as `[0, 0, 0.5]`.

- With two pairs, it's as far as each needs from both, such as a middle shaft between a motor and an output that stay put. There are
  two such places, and `toward` picks the side.
- For a belt or chain, name the two pulleys or sprockets, and give the run in `runs` its `teeth` or links: that's what decides it. One with
  a `tensioner` needs no exact spacing, so place its shafts with `at`.
- Have the plates' bearing holes match the shafts, and the bearings go on the plates:
  `"middle": { "match": "Middle Shaft.start", "diameter": 1.125 }`. Then a gear's teeth are the only thing to change for another ratio.
- Run `check` after. It says what no longer fits, such as a bigger gear that reaches the next shaft.

### Lengths that reach another part

`"length": { "to": "Outer Plate.standoffs.back" }` makes a part as long as the room from where it starts to that connector, so moving
the other part is all it takes. It works for a tube, shaft, nut strip or cylinder, and for a library part whose `choices` have a
`length`, such as a spacer or standoff.

- Name the face it ends at. A plate's `NAME.back` is its underside, and `NAME` its top.
- `"plus": 0.5` makes it longer than that, such as for a shaft that sticks out for a retaining ring, and a minus makes it shorter.
- Mount it by where it starts. What it reaches can't be on it.
- A bought part is the longest sold that goes in. `sold-length` says how much room is left, and the closest that are sold: move a
  plate to suit one, which is often cheapest, or fill the rest with washers or shims. Settle that with the person.
- With the screws through it a [`"fit"`](#screws-that-pick-their-own-length), a standoff and its screw both change with the plates.

### Posing on the field

To see a robot climb or score, make a file of its own with both in it. Draw what it hangs from in boxes and cylinders, from the
sizes in the season's field drawings, each a `gamePiece`. Give a rung a connector in its middle, with `zAxis` along it, and each
hook on the robot one where the rung sits in it. The robot goes on two small `gamePiece` parts that slide, so that it can be anywhere:

```json
"Rung": { "shape": "cylinder", "diameter": 1.66, "length": 100, "gamePiece": true, "at": [0, -50, 60], "zAxis": [0, 1, 0],
          "connectors": { "middle": { "at": [0, 0, 50] } } },
"Floor Mark": { "shape": "cylinder", "diameter": 4, "length": 0.05, "gamePiece": true, "moves": { "type": "slide", "axis": "x" } },
"Height Mark": { "shape": "cylinder", "diameter": 0.5, "length": 0.05, "gamePiece": true, "on": "Floor Mark", "moves": { "type": "slide" } },
"Robot": { "assembly": "Robot.assembly.json", "on": "Height Mark", "moves": { "type": "turn", "axis": "y" } }
```

1. Write a pose with how far out the robot's own arms are.
2. `assembly hang climb.assembly.json --pose "On Rung" --hook "Robot/Climber/Arm.hook" --on Rung.middle` works out where that puts
   the robot, with its weight under the rung, and saves it in the pose. `hits` is what the field touches.
3. To reach the next rung too, add `--reach` with the other hook, `--to` with that rung, and `--by` with the two parts that move to
   get there. If they can't go that far, `problems` says which falls short, and nothing is saved.

How it tilts depends on its weight. `massGuessed` is how many parts' masses are only from their size, so tell the person how sure
that is. If they know where its weight is, put a connector there and name it with `--weight`. It hangs still in each pose: whether it swings,
or its motors are strong enough, isn't checked.

## Sequences

A sequence is some poses in order, such as a game piece's way from the floor to where it scores. People play it in the viewer's
Sequences view, and `check` follows the game piece along it. Write one for each way a game piece goes through the robot, and for
anything else worth watching, such as a climb or taking the battery out:

```json
"sequences": {
    "Floor To High": {
        "piece": "Intake/Ball",
        "steps": [
            { "pose": "Intaking", "at": "Intake/Roller Plate.floor" },
            "Intaking",
            "Handoff",
            { "pose": "Handoff", "at": "Arm/Ball" },
            "Score High",
            { "pose": "Score High", "at": "Goal.inside" }
        ]
    }
}
```

- `piece`: the game piece it takes along. Leave it out for a climb.
- `at`: where the piece is at that step: another game piece, for its place, or a connector as `part.connector`. Without it, it's where
  the `piece` itself is drawn. Between two steps at the same place, it's carried along. Otherwise it goes straight from one to the other.
- `around`: a connector whose Z it goes around on the way there, as it does around a flywheel or a curved hood.
- `holds`: two connectors kept together on the way there, such as `["Robot/Climber/Arm.hook", "High Rung.middle"]`, for a robot posed
  [on the field](#posing-on-the-field). Without it, a hook leaves its rung between poses.

Put a step wherever the piece changes direction, and two steps at one place while the robot moves with it. `check` then finds:

- `piece-path`: what it hits on its way.
- `piece-gap`: where nothing drives it for over an inch. Sliding down a slope steeper than 20 degrees is fine, though slopes that
  shallow need something slippery.
- `piece-squeeze`: a wheel or roller that only just misses it, hardly touches it, or squeezes it too much.

`assembly path <file>` lists how far each wheel squeezes it, even where nothing's wrong. Go through it with the person, since how hard
to squeeze is theirs to choose: more grips better, but takes more power and can jam or mark the piece. The real answer comes from
trying it with the real piece and a wheel on a board. A roller drawn as a `cylinder` only counts as driving it with
`"acts": { "as": "wheel" }`. There's no ball shape: use a STEP file, or a cylinder lying across its path.

`check` only looks at what the robot does to the piece. `assembly sweep` says what the robot itself hits on the way.

## Chains, encoders and wiring

```json
{
    "kind": "robot",
    "runs": {
        "Arm Chain": {
            "type": "chain",
            "around": ["Arm Pinion", "Arm Sprocket"],
            "tensioner": "Arm Tensioner"
        },
        "Roller Belt": {
            "type": "belt",
            "around": ["Motor Pulley", "Roller Pulley"],
            "teeth": 60
        }
    },
    "wires": [
        ["Battery", "Main Breaker", "Power Hub"],
        ["Power Hub", "Arm Controller", "Arm Motor"]
    ]
}
```

- `kind`: `robot`, `drivetrain`, `mechanism` or `bumpers`. Say `robot` in the file of the whole robot, and `bumpers` in
  bumpers', which come off to get a tool to what's behind them. A robot or drivetrain has to have
  its electronics, and so does any file with swerve modules in it that doesn't say.
- `runs`: each chain or belt, by the sprockets or pulleys it's `around`. For a pulley in a `hub`, that's `Hub.name`. `tensioner` is the part that takes up its slack: a
  tensioner, an idler, or a slotted plate that one sprocket is on. Chain needs one, though
  a short one can do without if its sprockets are spaced for a whole, even number of links. A belt on the right spacing doesn't.
  An inline tensioner is part of the chain, which is drawn to its two ends. For a tensioner or clamp block you made, give it a
  connector on the pin at each end, its Z along the pins, and list the pair in `breaks`: `[["Block.front", "Block.rear"]]`. The
  chain stops at each one and starts again at the other.
  The belt or chain is drawn, weighed and listed for you, as a part with the run's name. Its size and a belt's width come from
  its pulleys, or say `size` (`5mm HTD`, `3mm GT2`, `#25` and so on) and `width`. `teeth` is how many it's bought with: `check`
  says how far to move a pulley when that doesn't fit. An idler can be a `cylinder`. Add `buy` for its part number.
- A `cable` is a rope around pulleys, such as an elevator's: `{ "type": "cable", "around": ["Stage/Low Pulley", "Stage/High Pulley"],
"diameter": 0.16, "radius": 0.477 }`. `radius` is from a pulley's axis to the rope's middle, and isn't needed for a `cylinder`. Where they differ, list one for
  each.
  That's a loop. A rope with two ends has `"ends": true`: it goes from the first of `around` to the last, winds once around
  each of those two, and is drawn again as they move. They can face different ways. Where it's clamped or tied, give that
  part a connector where the rope goes, put it in `around` as `Clamp.rope` with a `radius` of 0, and put the part in
  `fixedTo`. `check` says when the rope between two of those would have to stretch. It takes the shortest way around
  everything. Where that isn't how it's rigged, `ways` lists `clockwise`, `counterclockwise` or `shortest` for each, seen from
  its +Z.
  [`examples/elevator/Elevator.assembly.json`](../examples/elevator/Elevator.assembly.json) has one on each side: from a cam on
  the carriage, around the screw beside it, whose washer clamps the rope, over the second stage's top pulley, through a clamp on the
  base, and back under the bottom pulley to another screw and cam.
  A hose of wires to a turret is a `cable` too, in a `color` of its own (`#1c1c1c`). A rope goes less than once around each thing, so for
  a turret that turns further, tie it halfway: a small part with `follows` at a `ratio` of 0.5, listed between the turret and itself again.
- A `belt` can have two ends too, such as one clamped to an elevator's carriage: `ends`, `radius`, `ways` and `fixedTo` work as they do for
  a `cable`, with its `size` and `width`. [`examples/wcp-elevator/Elevator.assembly.json`](../examples/wcp-elevator/Elevator.assembly.json) has one on each side. It's drawn flat on each pulley, and listed by its length.
- A `spring` is a constant force spring's strip: `{ "type": "spring", "around": ["Stage/Spring", "Carriage/Spring Screw"] }`, its
  coil and then what its end is on. It comes straight off the coil's +X side, and pays out as the poses move them. Put what
  the end is clamped to in `fixedTo`. The strip isn't weighed or listed, as it's part of the coil. The library's coils know how hard
  they pull. For another, give `forceLb` or `forceN`.
- An `elastic` is surgical tubing or a bungee: `{ "type": "elastic", "around": ["Frame.hook", "Arm.hook"], "diameter": 0.375,
"restLength": 8, "lbPerIn": 1.5 }`. `restLength` is how long it is before it's stretched, and `lbPerIn` or `nPerMm` how much harder it
  pulls for each inch or millimeter past that. No page says that for a team's tubing, so have them stretch it with a luggage
  scale: how much it pulls, over how far it stretched. It's drawn from the first to the last as they move, around what's between.
- `fixedTo` on a run lists what it's clamped, tied or hooked to, such as the block that a chain pulls a stage by. A run is only
  drawn around its pulleys, so it goes straight through these.
- `energyChains`: each energy chain (cable carrier, e-chain) that holds wires to a part that slides:
  `{ "from": "Base/Mount.chain", "to": "Carriage/Mount.chain", "links": 46, "partNumber": "E08-30-028-0" }`. `parts stock energy chain` lists them, with the room inside, how tight each bends and what bolts its ends down. Its links roll as the part moves. It
  leaves both connectors along their Z, so both point the way its loop hangs. The connectors have to be twice its `bend` apart,
  across it. Put the fixed end near the middle of the travel, and it needs about half the travel, plus 3.14 times `bend`, plus two
  links. For one that isn't listed, leave out `partNumber` and give `pitch` from link to link, `bend` to the middle of its links,
  `size`, a link's width and height outside, `massKg` and `buy`, all from the vendor's page.
  One that lies flat and then goes back over a roller or round guide names a connector on its axis: `"over": "Base/Roller.axle"`.
  A guide with two rounded corners names both centers, the upper one first: `"over": ["Base/Guide.top", "Base/Guide.bottom"]`.
  Its two ends then point opposite ways.
- A robot from other CAD has its energy chain as one solid that doesn't move. `parts assembly energy-chains <file>` finds those by
  shape, and says which one each is, how many links it has and where it ends. Give it the parts its two ends are on, with
  `--on "PART,PART"`, for the connectors to add to them.
- `springs`: each spring that isn't a strip or tubing, for its force alone: `{ "Gas Spring": { "between": ["Base.springPin",
"Arm.springPin"], "pushes": true, "forceLb": 40 } }`. A gas spring's force is about the same all along, and is on its label. One that
  pulls harder as it stretches has `lbPerIn` or `nPerMm` instead, with its `restLength`. Without `pushes`, it pulls its ends
  together. Draw what it looks like in `parts`, or leave that out. For a gas spring that has to turn as it's pushed, add a
  `linkages` entry too.
- `wires`: each list is parts wired one to the next, for wires that aren't routed yet. The viewer's **Electrical** view draws
  these dashed beside the routed `cables`, in each network's diagram, so go over who's wired to whom there with the person
  before routing any.
- `wirePaths`: where wires run together, by name. Draw a few, and each wire finds its own way along them:
  `{ "front": { "on": "Belly Pan", "at": [[-8, 5], [-8, -3], [6, -3], "Bottom Rail.wires#1", [6, 4]] } }`. `at` is points on the
  plate or tube it's `on`, which can be an imported one, and the names of what to go through: a hole, a zip tie made by hand
  or an energy chain. A hole
  through both walls of a tube needs naming once. A path of names alone needs no `on`. On a tube, give its `face`, and on a
  plate, `"under": true` puts the wires below it. `"for": ["battery"]` keeps a path for those wires, which then use no other.
  Zip ties go in by themselves every few inches, named `front1`, `front2` and so on, as wide as what's in them, and clear of
  holes, edges and corners. Don't write them, or copy them into `ties`. Plug a motor in somewhere else, and its wire takes
  another way and the ties follow. An imported plate isn't drilled: its zip ties go around the nearest rib of its pockets, or
  only around the wires where there's none.
  A path that ends on another joins it, and so do two that go through the same hole. They go on from one part to the next, and
  over a joint, where both name what's there on each side. Keep them off devices, screws and other holes, run one past each
  device within 6 in, and give the thickest wires wide corners: about 2 in for a battery lead. A check says which wire no path
  reaches, and where one has to loop or hasn't the room to bend. Then move the path, rather than listing that wire's ties.
  **Take the first pass yourself, while you design**, as soon as the electronics have a place, so that there's room left for
  the wires. Where they run is then the person's to change:
    1. Give every wire its `cables` entry, with no `through`. `assembly wiring <file>` then lists, for each plate, what's in the
       way, the holes made for wires, and where each wire comes to it, in the numbers `at` takes.
    2. Group the wires that go the same way, and draw one path for each group: a trunk past the most of them, then short
       branches that end on it. Two or three paths a side are plenty. Run `check`, and fix what it finds.
    3. Say why they run there, and name another way with what it costs, such as one trunk down the middle, or a loop around the
       edge: a trunk is shorter, a loop is easier to reach and leaves the middle free.
    4. Have the person look at it in the **Electrical** view. They can draw a path there, or redraw one of yours, and send it as
       a comment. Put its `path` in `wirePaths`, in place of the one it names if it names one, then run `check` again.
       The example robot has them, and in Aster's library, 2910's 2025 robot has its real ones, drawn from photos of its belly pan:
       [`examples/robot/Electronics.assembly.json`](../examples/robot/Electronics.assembly.json).
- `cables`: each wire that's routed and drawn, by name: `{ "wire": "power", "gauge": 12, "from": "Hub.channel4",
"to": "Motor.power" }`. `wire` is `power`, `battery`, `can` or
  `ethernet`, and `gauge` its AWG where it has a choice. `"conductor": "positive"` or `"negative"` makes it one wire of a
  pair, such as a battery lead. It leaves `from` along its Z and goes into `to` against it. It finds its way along
  `wirePaths`. To choose each step for one wire instead, list them in order, such as `"through": ["Pan.ties#2",
  "Rail.wires.back#1", "Rail.wires#1"]`: a zip tie, which it runs straight through along X, or a hole, which it runs through
  along Z. For a hole through both walls of a tube, name both its sides there, the one it goes in first. `"through": []` sends
  it straight to its end, for two devices side by side. `"through": ["...", "Pan.plugs#2"]` has it find its own way to the
  first thing named, for a wire whose end is out of every path's reach. Motors and the library's
  electronics have connectors for each wire: `power` and `can` on a Kraken, `drivePower`, `driveCan`, `steerPower` and
  `steerCan` on a swerve module, `channel0` to `channel23` and `can` on a PDH, `power`, `can0` to `can4` and `ethernet` on a
  SystemCore, and `power` and `ethernet1` to `ethernet4` on a radio.
  A wire needs room to bend, more the thicker it is: a check says where it hasn't.
  On an imported part, give a connector `"hole": { "diameter": 0.75 }` where wires go through it, or `"tie": { "across": 0.25,
  "thickness": 0.125 }` around one of its ribs, and name it in `through` as any other. A motor or swerve module wired with
  `RING_TERMINALS` has a terminal for each lead, and the two wires part a little before them. To choose where, give a connector
  `"joins": "power"`, or whichever pair it is, and run the wire to that.
  Each part of a wire moves with what it's tied to. Between two things that move apart it hangs in a loop, always as long as
  the farthest they get, so tie it by the joint of an arm, or by the middle of a slide's travel, to keep that loop short. For a
  long slide, name its energy chain in the path, or in `through`, such as `"Arm/Energy Chain"`. A check says when a loop has far to stretch,
  or a chain is too full.
  Wires that go through the same tie or hole lie side by side in one bundle, so make a tie's `across` and a hole's
  `diameter` wide enough for all of them: a check says where they aren't. CAN is one bus: chain it from device to device,
  each cable from one's `can` to the next's, and end it at the PDH's `can`, where it's terminated.
  Where wires cross from one assembly to another, give each its own half and join them loose, as teams do with a bulkhead:
  one half leaves out `to` and ends in its `joint` (`powerpole`, `molex-sl`, `ethernet` or `sb120`), `slack` (2 in unless
  given) past its last tie, the way it leaves that tie. Each side's half of the connector is drawn and in the parts list, but
  for `ethernet`, which is only a sleeve. So `slack` has to be at least one half's length: 0.8 in for a Powerpole, 0.5 in for
  a Molex SL and 2.1 in for an SB120. The other half's `to` is that wire's `joint`, such as
  `"Elevator/Left Motor Power.joint"`, with the same `joint`, `wire` and `gauge`. So each side is wired, tied back from the joint,
  and checked on its own, and the robot warns of a joint nothing plugs into. Give a run on the same side of the joint,
  such as a battery's other lead into its SB120, `"beside": true`: it goes in beside the wire its `to` names, which can be
  any in the joint. Put the CAN bus for each mechanism on its own SystemCore
  `can` port, so a mechanism's chain starts at its joint.
  4 AWG leads end in lugs: 90° ones, `electronics/lbf410` (for a #10 stud, the battery's) and `electronics/lbf414` (for a
  1/4 in stud, the main breaker's), or straight ones, `electronics/lb410` and `electronics/lb414`, whose wire leaves along
  the terminal. Put one `on` each terminal, such as `"on": "Battery.positive"`, turned so its wire leaves where
  there's room, and take the wire from or to its `wire`, such as `"from": "Battery Lug.wire"`.
- Leave the main breaker where someone can reach it quickly and safely, with nothing over its button: it's how a robot is
  shut off in a hurry, and inspectors check.
- The battery isn't in the robot's weight, as FIRST weighs a robot without it, and comes out to get a tool to what's behind it.
- The library's electronics know what they do, where their power terminals are (connectors such as `batteryPositive`, which
  `show` lists), and the room their wires need, which is only checked until those wires are in `cables`. For one it doesn't have, use a `box` of the right size with `buy`, and
  `"electrical"`: `battery`, `main-breaker`, `power-distribution`, `robot-controller`, `radio`, `signal-light`,
  `motor-controller`, `imu` or `sensor`.
- `"measures": { "part": "Arm Pivot", "turns": 1 }` on an absolute encoder names the part or assembly whose `turn` it measures, and how many
  times it turns as that turns once.

Motors are known from the library's parts, even inside a swerve module. A Kraken or Falcon has its own controller, so it only
needs power. Each other motor needs a controller of its own.

## How each part is got

`bom` and the viewer sort parts by how the team gets them. Most need nothing in the file:

| Category     | Is                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `cots`       | Bought: library parts, and anything with `buy`                                                       |
| `stock`      | Cut to length from bought stock: `tube`, `shaft`, `nutStrip`                                         |
| `plate`      | Cut from sheet: `plate`                                                                              |
| `pocketed`   | A plate with pockets part of the way through. Only if you say, or a STEP plate has them              |
| `print`      | 3D printed: a shape in ABS, ASA, Onyx, PETG, PLA or TPU, and the library's printed pulleys and belts |
| `billet`     | Milled from solid. Only if you say                                                                   |
| `lathe`      | Turned: a shaft with `grooves`, or if you say                                                        |
| `other`      | Made another way: a STEP file whose shape doesn't show it, unless you say                            |
| `game-piece` | Held by the robot, and not part of it. Not in `bom`                                                  |
| `mockup`     | A box or cylinder that doesn't say how it's got, or anything with `mockup`. Not designed yet         |

- A STEP file that's plainly sheet, tube or bar counts as `plate` or `stock`, and says `isGuess`. A print and a milled block
  look alike, so neither is guessed: ask the person, then give those a `category`. With one, it's no longer a guess.
- `"category": "print"` says how a shape or STEP file is made, where that guess is wrong: a nylon plate that's printed, or
  a STEP file.
- `"buy": { "name", "vendor", "partNumber", "url" }` makes a shape or STEP file a bought part the library doesn't have.
  Take its number from the vendor's page, never from memory.
- `"modified": "Bored to 1/2 in hex"` says what the team does to a bought part. It's still ordered, and is in `modify` too.
  The checks still use its shape as bought, so what it then makes room for is guidance to `accept`, not an error.

`stock` gives the total length of each, with nothing added for the saw or for lengths that don't divide
evenly, so say that when you tell someone what to order.

### What a team can make, and buys

`pocketed`, `billet` and `lathe` parts are errors until the team says it can make them, in `frcdesign.json` in the project's
top folder:

```json
{ "format": 1, "allow": ["pocketed", "lathe"] }
```

Ask the person before you add to it: it says what their shop can do, not what the design needs. A team that has said how it builds in Aster
has the answer already: `team` gives it as `settings`.

`"threadDepthIn": 0.75` makes every screw that [picks its own length](#screws-that-pick-their-own-length) go that deep into threads,
for a team that wants other than 0.5 in.

`"prefer": "WCP"` or `"REV"` there says whose parts they mostly build with. `find` then lists that vendor's first. Start from
them, since they fit together, and use anyone else's where it does the job better.

## What `check` finds

Each finding's `message` is the problem as people read it, and `fix` what to do about it, where that isn't plain. `inFile` is
for you: what to change in the file. When you tell the person about a problem, say it as `message` and `fix` do, without field
names such as `fixedTo`.

One with `changes` has one clear answer, such as a corner to round or a longer screw. `assembly fix` makes them all in the
file, checks again, and puts back any that made a new problem. If a script writes your file, make the change there too.

`findings` are what's wrong. `guidance` is apart: what's often a mistake, and has to be decided. How to build a robot that
lasts is there, not here, and much of it is about choices to make early, such as how an arm is driven or where the battery
goes. In [block CAD](block-cad.md), only what's about the layout is found.

One with an `article`, such as `arm-pivot#across`, is only the measured part. Read `articles arm-pivot`, and its section `across`,
and give the person the ways there with what each costs. It takes the place of the `guide`.

One with a `guide` has more behind it, such as the ways to hold a bearing in, best first. Read it with
`assembly guide <guide>` the first time you meet it, before you choose. `assembly guide` lists them all. A team's own check has its
guide in the answer's `guides`, by its name, starting with why the team has it.

A big robot can have hundreds. The answer holds some of each kind, and `notShown` counts the rest by `check`. `--on "Arm/Left Plate"`
gives only what's about those parts, which is how to see if a change made a new problem, and `--all` gives everything.

`off` lists the checks the team turned off, and why. A `check-script` finding is about a check itself: [checks.md](checks.md) says
how to settle it, and how a team adds, changes or turns off checks.

A sub-assembly is checked by its own file for its own `limits` and `poses`, so `check` each file. The top one checks the
parts of all of them together, and keeps what each accepts about its own parts. What goes past the frame is only known where
`limits` names the `frame`.

### Answering what `check` finds

- An **error** won't go together or breaks a limit. Fix it.
- A **warning** is probably wrong. Fix it, or `accept` it if the person agrees.
- **Guidance** is often a mistake, but depends on something the check can't see. Think about this one, then change the
  design or `accept` it. The `why` has to be about these parts, such as "It holds the shaft's bearing, so it has to be there",
  since the person reads it in the viewer. Ask them when you don't know.
- **Every overlap is looked at, one by one.** Move or cut the parts so that they clear. Where they really do go into each
  other, such as a press fit or a screw that cuts its own thread, `accept` that pair by name and say why. Never leave one, or
  accept several with one `why` that isn't true of each.

```json
{
    "check": "crush-block",
    "parts": ["Bearing Block", "Left Rail"],
    "why": "It holds the shaft's bearing, so it has to be there",
    "state": "1f0c9a2e"
}
```

`state` is the finding's own. It changes when those parts do, and then the finding is back with the old reason beside it:
think again, and copy the new `state` only if the reason still holds. An overlap has to have its `state` to be accepted.

`"alone": true` accepts one only when that file is checked by itself, for what the assembly it's in settles: a mechanism's
screws that thread into the frame, or a shaft that another mechanism's bearing holds. On the robot it's found again if
nothing does.

One finding stands for all of an entry's copies with the same problem, and names the entry. `inFile` says which copies.

### Whether it can move

`assembly drives <file>` follows each motor through its gears, belts, chains and gearboxes, and answers with the numbers:

- `moves`: each arm or lift, with its `reduction` and the `steps` that make it, the most that `holdingTakes`, the
  `ampsToHold` it for each motor, and `secondsAtFreeSpeed` for its whole travel. Where `springs` act on it, `holdingTakes` counts
  them, and `withoutSprings` is what it would be. A spring that's too strong has to be held back, so more isn't always better.
- `rolls`: each other motor, with the wheels it turns, their `freeRpm` and their `surfaceSpeed`.
- `strength`: how close each gear's `teeth` and each of the `shafts` between a motor and what it moves is to its limit, the
  closest first. `assumed` is what its vendor doesn't say, such as the alloy. `windsUpDegrees` is how far
  one end of a shaft turns past the other. Printed gears and large tube shafts aren't in it.
- `notes`: what it couldn't tell.

`check` uses the same numbers for `motor-load`. Go through them with the person as they choose a gear ratio, since more gearing
holds more and moves slower: that's the trade-off to decide. A real mechanism is slower than at free speed, and needs more than
it takes to hold still. Masses nobody knows are left out, so the load is at least this much.

`gear-strength` and `shaft-strength` come from `strength`. They're rough: every motor pushes at 80 A against something that won't
move. If the robot's code sets a lower limit, the share goes down with it, so say so in the `why` of an `accept`. Show the person what
a stronger metal, a wider gear or a later reduction would do, since that's their choice.

`assembly sweep <file>` looks for what hits on the way along each sequence, and from the start to any other pose, with everything
moving at once. `check`
only looks at the poses themselves. What it finds isn't always wrong: often the robot only has to move one part first, which
whoever writes its code needs to know. It takes a few minutes for a whole robot, so run it on the mechanism where you can.

### Choosing a gear ratio

`assembly ratio <file> [part]` works out how long an arm or lift takes to go all the way at each ratio, from its own weight:

- `now`: the ratio it's drawn with, and `fastest`: the one that takes the least time. Each row has `seconds` and `ampsToHold`.
- `aboutAsFast`: the range within a tenth of that, or `fastEnough` with `--seconds 0.5`, for one that takes at most that long.
- `ratios`: rows from too little gearing to too much, to show the trade-off.
- `swaps`: single gears and sprockets, sold with the same bore, that bring it into the range. Moving to one changes how far apart
  its shafts go: a `spaced` one follows, and for others `gearing` says by how much.

Before a gearbox is drawn, name a motor: `--motor KRAKEN_X60 --count 2`. It answers with `stages` of sold gears too. A lift's ratio
is how far it goes for each turn of its motor. `--amps 40` is the limit the robot's code sets, or 80 without.

Ask the person how long the move should take, show them the rows, and let them choose. Faster isn't always better: one that's harder
to push back breaks when it's hit, and more gearing puts more on the last gears, which `check` looks at.

### How big to make a hole

`fit 1/2`, or `fit "#10-32"` or `fit M5` for a screw, gives the hole for each standard fit, with what it's `goodFor` and what it
`costs`. Free and Close are what Fit means in FRCDesign's Onshape features, so a part comes out the same in either. Show the person
the choices, and have them test one on their own machine before they cut or print many.

### Laying out gears, belts and chains

Settle these with the person before drawing the plates, since they decide where every shaft goes. `gearing` needs no file:

1. **The ratio.** `gearing gears --ratio 12` answers with `stages`, what each has to do if two or three share it, and `pairs`, those
   sold for all of it in one, the most compact first.
2. **The pair, for each stage.** `gearing gears --ratio 3.5`, or `belt` or `chain`, then compare: `drivenAcross` is how big the large one
   is, and `apart` how far apart they go. `--size "10 DP"`, `"3mm GT2"` or `"#35"` is another size.
3. **How far apart.** Gears go one distance apart: `gearing gears 12:54`. `orSpacedAs` is for those of that many teeth that are cut to
   go where a larger one would. A belt or chain has one for each length: `gearing belt 18:36 --apart 5` gives those nearest 5 in, with
   who sells each belt. `onSmall` is how many teeth of the small one it's on, and `mightSkip` marks too few.

`assembly gearing <file>` answers the same for what's in a file, by the names of its parts, to see what moving a shaft or changing a
belt would take. `fitsTeeth` and `fitsLinks` are what its spacing suits now, which is only a problem without a `tensioner`.

Then `assembly ratio` and `assembly drives` say how fast it moves and what it can hold.

### Laying out a shaft

`assembly shafts <file> [shaft]` lists what's on each shaft, or on a screw that something turns on, from its start to its end:

- `order`: each part, and where it starts and ends along the shaft.
- `spaces`: the `room` between two parts, the `spacers` in it, and what they leave (`left`). Less than nothing is how much too
  long they are. Where there's no spacer and something can slide, add one: `from` is where it starts.
- `flushLength`: how long the shaft would be to end where its parts do, and how far it goes past them now.

Lay out a shaft with the person in this order, since each step decides the next:

1. What has a place already: its bearings, in their plates, and each gear, pulley or sprocket that lines up with one on another shaft.
2. The order of the rest. What carries the most load goes beside a bearing, and the bearings go far apart.
3. Where they go. Add each to the file with no place of its own, then `assembly shafts <file> <shaft> --stack "Bearing,Spacer,Gear,Spacer,Far Bearing"`
   puts them on in that order from the shaft's start, each touching the last, so there's nothing to add up. Bearings, and what's `on` anything but the shaft, stay put. `tooLong` says by how much they
   don't fit, and then the file is as it was. `spaces` is the room still to fill. Do each shaft this way, then check that its gears line up.
4. The spacers. Give a printed one any length, and `assembly shafts <file> <shaft> --fill` makes it as long as its room. Run it again
   after a gear, bearing or plate changes.
5. The shaft's length, from `flushLength`, and what stops it at each end.

`--fill` needs the shaft's bearings, so use the file of the assembly that has them. `notFilled` lists spacers it left alone, such
as two that share a room: which one to change is a choice.

### Bolting parts together

`assembly joints <file>` lists `open` holes: those of a plate that line up with another part's and have no screw yet.
`assembly joints <file> "Side Plate.mount"` says what a screw in those holes would go through:

- `joints`: the holes that one screw suits, the parts it goes `through` in order, and the `ways` to hold it. `closeTo` is a part
  a nut there might touch, `gap` is room before the next part that nothing fills, and `stopsAt` is what the screw would hit.
- `ways`: a `nut` behind, or the `threads` it reaches, each with the shortest screw that does it well.
- `farthestApart`: how far apart the farthest two screws are.

Go through it with the person, since how a joint is held is theirs to decide:

1. Which side the heads go on. A driver gets to a head more easily than a wrench does to a nut. `NAME.back` is a plate's other side.
2. A nut or threads. Where nothing is threaded, a nut is the only way: tap a plate, or put a nut strip or plug in a tube, for another.
3. How many screws, and how far apart. Two keep parts from turning, and each takes less the farther apart they are.

Then `--hold nut` or `--hold threads` puts the screws, and their nuts, in the file, and checks it. It changes nothing where that
would cause an error. `--size "#10-32"` and `--head socket` choose another screw than the biggest button head that fits.

Holes in line are only found in the file you name, so use the one that has every part of the joint.

#### Screws that pick their own length

`--hold` gives a screw `"length": "fit"`, beside its `choices` and in place of a `length` there. It's then the one sold that fits what
the screw goes through, and changes with it, such as when a plate gets thicker:

- Into a nut, it's the shortest that reaches through it.
- Into threads, it's 0.5 in deep, or all the way through a thinner tapped plate, and it never touches what's past them.
- Write `"length": { "threads": 0.75 }` for one that needs more: into a shaft beside polycarbonate, where Loctite would crack it, use
  0.75 or 1 in.
- It looks only at parts in its own file, so it's the same wherever that file is used. Write the length of one that goes into another
  mechanism by hand.

`screw-length` says why where none fits. Give a screw a `length` in its `choices` where the person wants that one.

### Plugs in tubes

`assembly plugs <file>` lists `open` ends: those of a tube that meet another part, with nothing in them. First ask the person
whether the joint needs one. A plate on each side of it holds as well, and a printed block is cheaper and lighter. Draw such a
block 0.02 in smaller than the tube's inside both ways, with 1/4 in holes for #10 screws. One that's small still works, but one
that's too big, or with a hole too small, has to be printed again. The tube's own holes put the screws in place.
`assembly plugs <file> "Cross Tube"` lists each vendor's plug that fits, and how many holes its end has.

Once they've chosen, `--vendor WCP` puts that one in each end that meets something, or only in `--end start` or `--end end`. It
screws the tube to the plug, in the tube's own holes where they line up, and drills a plate it ends at for two screws more.
`notScrewed` says what it left for you, and why. It only drills plates and tubes in the file you name, and changes nothing where
that would cause an error.

### Getting to fasteners

An assembly is taken to be built by itself, then put on what it's in. So for `tool-access`:

- What a screw holds in the way, or another part of an assembly it holds, is an error.
- Another part of its own assembly in the way is a warning, since order matters. If the screw goes in first, put it and
  what it holds in an assembly of their own, which says so.
- What's outside its assembly in the way is guidance: it goes together, but can't be tightened on the robot.
- Room for only the short end of a hex key, such as between two plates, is guidance too.

Belts, chains and wires bend out of a tool's way. A nut in a printed part's pocket needs no tool.

### What it can't see

`joints` counts the screws between each pair of parts. Poses are checked where they end, not on the way there: use
`assembly sweep` for that. Nothing here says whether a part is strong enough, so say so when it matters.
