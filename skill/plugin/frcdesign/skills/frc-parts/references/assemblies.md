# Assembly files

An assembly is one `NAME.assembly.json` in the person's project. You and the person both edit it, so keep it tidy: names
that say what a part is, and one entry for parts that repeat. Names are capitalized words with no hyphens, such as
`Left Rail` or `Pivot Bearings`. A whole example has no problems, so copy its shape:
[`examples/robot/Robot.assembly.json`](../examples/robot/Robot.assembly.json) is a whole robot: a drivetrain, bumpers, an
intake that swings out over them, an elevator and an arm, each a file made of smaller ones. For stages that slide,
[`examples/elevator/Elevator.assembly.json`](../examples/elevator/Elevator.assembly.json) is The Thrifty Bot's two stage
elevator, with a box tube carriage and its chains, ropes and spring.

```
node "<skill>/scripts/parts.mjs" assembly check robot.assembly.json
```

| Command                                            | Gives                                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `assembly check <file>`                            | The problems found, screws between each pair of parts, mass, and size in each pose  |
| `assembly fix <file>`                              | What it changed in the file (`fixed`), what it undid (`putBack`), and a new check   |
| `assembly plate <file> <plate>`                    | Draws a plate around its holes, and says how. `--wall`, `--arc` and `--lighten` too |
| `assembly gearing <file>`                          | Each pair of gears, belt and chain, its ratio, and the spacings that suit it        |
| `assembly joints <file> [holes]`                   | What a screw there goes through, and the ways to hold it. `--hold` puts it in       |
| `assembly show <file> [part]`                      | A picture, and where every part (or one) is. `--pose`, `--view` and `--out` too     |
| `assembly bom <file>`                              | What to order, cut, print and make, counted                                         |
| `assembly view <file> [--port N]`                  | A web page showing it in 3D on this computer, which follows each save               |
| `assembly export <file> [--pose start]`            | One STEP file of the whole assembly, for Onshape or any other CAD program           |
| `assembly import <STEP file> [--out DIR]`          | Assembly files from one, and which parts are the library's                          |
| `assembly swaps <file> [--apply]`                  | Imported parts the library has: those that fit, and those a person has to choose    |
| `assembly swap <file> <part> <library part>`       | Swaps one for the part you name, by its id and choices or its number                |
| `assembly publish <file> --robot ID [--note TEXT]` | Makes it the newest version of a robot in Aster                                     |
| `assembly comments <file> [--all]`                 | What people asked in `view`: words, parts, and any screenshots                      |
| `assembly reply <file> <id> <text>`                | Your answer to a comment. `--on PART,PART`, `--option TEXT` and `--resolve` too     |
| `assembly comment <file> <text>`                   | A comment of your own. `--on PART,PART` and `--type question` too                   |
| `assembly work-on <file> <id>`                     | Shows that you're on a comment, until you reply                                     |
| `assembly listen <file> [--after TIME]`            | Waits until there's a comment for you to answer                                     |

## Working on one

The person should be able to explain the robot to a judge when it's done, so do this with them: say why at each step, and
leave the choices to them.

1. Agree the limits with the person: frame perimeter, starting size and height, reach past the frame, and weight. Take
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

Most robots start as blocks. Work the same way, in one file that gets more exact:

1. **Block it out.** Use a `box` or `cylinder` for each thing that isn't designed yet, of about the right size, with `massLb` if
   you can guess it. Each is a mockup until it says how it's got: `check` lists them as `mockups`, and skips what doesn't
   matter yet, such as how they're fastened. It still checks overlaps, reach, size and weight, which are what a mockup is for.
   Give a mockup `connectors` where other things mount.
2. **Agree on it.** Show the person every pose. Settle where things pivot and how far they reach before any detail.
3. **Replace one at a time.** Swap a mockup for a library part, a shape to make, or an assembly of its own, under the same
   name, so what's mounted on it stays put. A real part keeps the `connectors` you list on its entry. Run `check` after each.
4. **Finish.** The design is done when `mockups` is empty.

A plate or other shape can be a mockup too, with `"mockup": true`.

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

Ask whether the team numbers its parts. If it does, follow that. If not, offer it: two digits for the mechanism and two for the part,
so 0201 is the arm's first. `proven organizing` shows how a team that played on Einstein did both.

Settle this with the person while the robot is still blocks. It's how the work gets shared out, too.

## To and from Onshape and other CAD

STEP files carry an assembly both ways. Neither command signs in to anything.

**Out:** `assembly export <file>` writes `parts/NAME.step`. The person imports it in Onshape, from their Documents page or
inside a document, without the option to import to Part Studios only. It should open as an assembly, with the same assemblies inside, and
each part under its name. The parts are plain solids: they have no mates, no configuration, and no mass until someone gives them a material. Game pieces are left
out. A spring in `notToLength` is only as long as it's drawn, so say so.

**In:** the person exports the assembly's tab from Onshape as STEP. Then `assembly import <STEP file> --out <folder>`
writes a file for each assembly, and each part's shape in `step/`. SolidWorks and Fusion exports work too. Then:

1. Tell the person what it found: `parts`, how many are `fromLibrary`, any in `asBoxes`, whose shape couldn't be read, so that each is a box of
   about its size, and any in `leftOut`, which had no solid.
2. `show` it, so that they can see it's all there.
3. If it's a robot, its origin is wherever the CAD had it. The limits need it in the middle of the frame, on the floor, with its front
   toward -Y. Make a file with it as one part, moved and turned to there.

People import on Aster's website too, from a STEP file or an Onshape link. Those robots say "Needs cleanup" until someone
does this and publishes: `robot pull` one, then start from step 2.

**To clean one up,** swap its shapes for the library's parts. They're lighter to open, and have the mass, price and part
number that a shape doesn't:

1. `assembly swaps <file>` looks through it and every assembly inside. `fits` are the library's by name and shape. One with
   `isOutline` was only a block of it, such as a simplified PDH, so its place is close, and not exact.
2. Show the person `fits`, then add `--apply`. Each part keeps its name and place. Any in `left` has others mounted on it: do that one by hand.
   With `isInPieces`, `parts` were loose pieces of one device, which takes their place. `belts` stay as drawn, and `--apply`
   writes what to buy. A custom pulley or spacer is a guess at one to print: ask if it was bought or machined.
3. `maybe` are named like something in the library, but aren't its shape: an older version, another vendor's, or a part drawn
   wrong. Ask the person which it is. Then `assembly swap <file> "<part>" <part number>` swaps it and every copy. When
   it's in several pieces, name the rest with `--with "<part>"`, each on its own. When `isPlacedByShape` is false, it only knew where the middle was, so `show` it and turn it.
4. `unknown` are mostly the team's own plates and prints. Ask what a few of the biggest are and name them. Look for one that's
   bought with `find`.
5. Take `"imported": true` out of the file once the person agrees it's clean. That's what clears "Needs cleanup" when it's
   published, and every check runs from then on.

**To make an import move,** work out its joints from its shape, and have the person confirm them:

1. Find each pivot from the bearings, sprocket or shaft that share an axis, and each slide from the tubes that run along each other.
2. Split the file into one assembly for what stays put, and one for each group that moves together. A roller bearing goes with
   the tube it's bolted to, not the one it rolls on. Put each group's origin on its joint, then give it `moves`.
3. Find how far it goes from its own hard stops: where two blocks meet, or a rack ends. Say which limits you measured and which you guessed.
4. `show` each pose. A part left behind, or dragged along, is in the wrong group.

**An import knows where parts are, and not why.** A STEP file has no mates, materials or part numbers, so nothing is mounted on
anything, most masses are unknown, and `check` says a lot is loose. It's for looking at, measuring and learning from. To design from one, rebuild
the mechanism you want with real parts beside it, and ask the person how theirs worked: that's what the file can't say. If
it's another team's robot, name them, and check with the person that it's theirs to share before you publish it.

## Publishing

`assembly publish <file>` puts the assembly, and each inside it, on a robot's page in Aster, at
https://app.frcdesign.org/aster. Building and checking happen on this computer first, which takes minutes for a whole robot.

1. Put a design there for the first time only when the person asks. It leaves their computer, and a public robot is seen by
   everyone. Once a robot is there, publish each change you make to it yourself, as under [Versions](#versions).
2. Sign in with `login`, once on each computer. It answers with a `url` and a `code`. Give the person both, then
   run `login --wait` straight away, in the background if you can. It ends once they've chosen Connect there, so carry on then
   without waiting to be told. Don't connect it yourself.
3. `robots` lists their teams' robots, by `id`. Someone on the team makes a new one in Aster, under **New robot**.
4. `assembly publish <file> --robot <id>`. Give them the `url` it answers. Who can see it is set on that page, under **Share**.

Where nobody can sign in, such as in CI, set `FRCDESIGN_ASTER_KEY` to the robot's upload key from **Share**, and leave out
`--robot`.

Its parts, checks and one picture are sent, and the files it's read from, which only the team can get. The comments in
`NAME.comments/` aren't.

### Versions

Aster keeps a robot's files, so a team needs no repository. Each publish makes a version, and every one is kept until
someone deletes it. Major work goes in a [proposal](#proposals) first. For anything else on a robot that's there:

1. `robot pull <robot> --out <folder>` writes its files, and answers which `file` is the robot. Pull again before each new piece
   of work, since a teammate may have published.
2. Change and `check` it as usual, then `assembly publish <file> --robot <id>`, without asking first. The team is told, sees
   what changed and can undo it, so publish one change at a time, not a day's work at once. `--name "Week 1"` names the version.
   `--for <comment>,<comment>` names the comments it answers, and each then shows the team what changed for it.
   Say what changed and why with `--note`, for whoever wasn't there, such as "Moved the arm's pivot back 1 in, so the claw
   clears the bumper".
3. **Look at `renamed` and `lostLinks` in its answer.** Comments follow a part or an assembly that's only called something else, as
   `renamed` says. Where something new took a part's place, only you know what: point its comments there with
   `robot relink <robot> "Old Name=New Name" --file <the comment's file>`, and `--to <file>` if the assembly's file was renamed
   too. Leave a comment as it is if its part is gone for good, and say so in a reply.
4. If it answers that a version is newer than your files, someone published meanwhile. Pull into another folder, make your
   change there and publish that. Use `--force` only when the person says to publish over theirs.

`.frcdesign-robots.json` in the folder says which version the files are from. Leave it there, and don't edit it.

| Command                                        | Does                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `robot pull <robot> [--out DIR] [--version N]` | Writes the newest version's files, or an earlier one's                         |
| `robot propose <robot> <title> --note TEXT`    | Copies the robot to model an idea in. `--for COMMENT` and `--out` too          |
| `robot proposals <robot>`                      | Lists its proposals, and which are open, merged and closed                     |
| `robot versions <robot>`                       | Lists them, the newest first, with what each says changed                      |
| `robot diff <robot> [--from N] [--to N]`       | The parts added, removed, changed and moved, between the last two unless named |
| `robot save <robot> <name>`                    | Saves the robot as it is now as a version with a name, such as for an event    |
| `robot restore <robot> <N>`                    | Makes an earlier version the newest again, as a new version                    |
| `robot rename <robot> <N> <name>`              | Names one                                                                      |
| `robot relink <robot> "Old=New"`               | Points comments at what took a part's place                                    |
| `robot delete-version <robot> <N>`             | Deletes one for good. Only when the person asks                                |

`pull` refuses to replace a file with changes that aren't published. Ask the person before you use its `--force`.

## Proposals

A proposal is a copy of a robot that an idea is modeled in. The robot stays as it is while the team looks at the idea, comments
on it and has it changed, until they merge it or close it. Make one when:

- a comment's `type` is `proposal`, or someone asks for one;
- the work is major, whoever thought of it: a redesign, a new or different mechanism, or another layout. An `idea` that's too
  big to weigh up in words is one too.

Then wait for a person to approve it, and don't make the change on the robot meanwhile. Skip the proposal only for a robot at an
early stage, or when they've said clearly what to build. A small, clear change doesn't need one.

1. `robot propose <robot> "Climber on the back" --note "<what it's for, what it gains and costs>"` makes it, and writes its files to
   `proposals/<id>/`. Add `--for <comment>` if a comment asked for it. It answers with the `proposal`'s id, its `url` and the
   `file` to change.
2. Change and `check` that file, look at a `show` picture of it, then publish it with `assembly publish <file> --robot <proposal>`
   and a `--note` of what changed. Nothing reaches the robot.
3. Give the person the `url`, and say what to look at, what it gains and costs, and what you're unsure of. **See changes** there
   shows what's new in it, and `robot diff <proposal>` tells you the same.
4. They comment on the proposal as on a robot. `robot comments`, `reply`, `listen`, `pull` and `versions` all take its id, and
   listening to a robot hears its proposals too, with the one it's on as `robot`. Publish to it again for each round, and
   with `--about TEXT` when what it's for, gains or costs isn't what its page says anymore.
5. **Only a person merges or closes one**, on its page. Never publish it to the robot yourself instead. Once merged it's the
   robot's newest version, so `pull` the robot before you go on.

If the robot changes meanwhile, the proposal can't be merged until it has those changes too. `robot diff <robot> --from <N>`,
from the version the proposal was made on, says what they are. Make them in the proposal's files, `check` that the two still fit
together, and publish with `--onto <the robot's newest version>`.

For an assembly on this computer alone, copy its folder to `proposals/<title>/`, leave out the comments, change the copy, and
`view` it. When the person approves it, make the change in the design itself.

### Block models

A big idea is worth seeing in an hour, not in a week, and most are dropped or changed once seen. Unless they ask for detail (a
comment's `detail` is then `full`), model it in blocks first:

- **As few blocks as show it.** One `box` or `cylinder` for each thing someone would name: the motor, the arm, the hook. Five to
  fifteen are enough for most mechanisms. Leave out holes, screws, bearings and brackets.
  What something slides in is a `tube` with `"mockup": true`, as two solid blocks would overlap.
- **The right size, place and weight.** That's what a block model is for: does it fit, does it reach, what does it weigh and
  what's in its way? Take sizes from `get` for a motor or gearbox, and guess the rest with a `massLb`. Say which are guesses.
- **Make it move.** Give what pivots or slides a joint, and a pose for each thing it does, such as `Stowed`, `Reaching` and
  `Hanging`. Overlaps, reach and height are checked in each.
- **Keep it together.** Put the idea in an assembly file of its own, so that it reads as one thing in the list and in the changes.
  Name each block for what it'll be: `Climber Winch`, not `Box 3`.
- **Take out what it replaces.** If a mechanism makes way for it, remove that, so the team sees the real trade.
- **Show 2 or 3 ways when they differ.** Make each a proposal of its own, with the same `--for`, and say what sets them apart in
  each `--note`. Which one is theirs to choose.

Findings about a block's fit, reach and weight matter: they're the answer to whether the idea works. When the team likes it, ask
whether to merge the blocks and design them on the robot, or to detail the proposal first. Then turn blocks into real parts one
at a time, as in [From a mockup to the real thing](#from-a-mockup-to-the-real-thing).

## Comments

People comment on parts, and draw on them, in the `view` page. `check` gives the number open as `openComments`, and how many
wait for you as `needReply`. After a person says they've left some, and before you call a design done:

1. `assembly comments <file>` lists the open ones, with those on the assemblies inside it. `--all` adds the resolved.
   `needsReply` marks those where the team spoke last.
2. `parts` are those they picked. A comment can also have a `picture`, a screenshot they may have drawn on: open it. `drawnOn`
   lists the parts under their drawing, which can include some they didn't mean, so go by the words, `parts` and picture first.
   `tagged` are edges, circles and faces they picked out on a part, such as one hole: `atMm` is where, in the part's own axes,
   and `acrossMm` how wide a circle is. What they say is about those first.
3. As you start on each one, run `assembly work-on <file> <id>`. The team then sees that you're on it, until you reply or 30
   minutes pass, so run it again if it takes longer.
4. Answer it by its `type`, as below. Name the parts you mean with `--on <part>,<part>`, which shows them to whoever reads it.

| `type`     | They want             | You                                                                                      |
| ---------- | --------------------- | ---------------------------------------------------------------------------------------- |
| `auto`     | You to tell           | Answer what's asked. Make a clear, small change. Otherwise suggest, or propose           |
| `question` | To understand         | **Always answer.** Explain why, and change nothing. They resolve it, once it makes sense |
| `idea`     | To weigh something up | Say what it gains and costs, and give ways to go. Change nothing until they choose       |
| `proposal` | To see an idea        | Model it apart from the design, as under Proposals. They decide on it                    |
| `change`   | It fixed              | Fix it without asking, and say what else you weighed. A redesign is still a proposal     |
| `note`     | Nothing               | Leave it. It's the team's own, and never waits for you                                   |

**Leave a comment open unless you're sure.** Resolve only a `change` or an `auto` that was clear, that you made, and that `check` agrees with:
`assembly reply <file> <id> "<what you changed, by how much, and why that works>" --resolve`. Otherwise leave the design as it is
and reply without `--resolve`. For a `change`, do that only when you can't tell what they want, or advise against it:

- **More than one good way**: give each as an `--option`, 2 to 4 of them, with what it gains and costs. Say in the reply which
  you'd pick and why. They pick one in the viewer, and say why.
- **It's major, and they haven't said clearly what to build**: make a proposal with `--for`, and reply with where to see it.
- **One way, but you're not sure**: suggest it. Say what you'd change, what it does to the rest, and what you're unsure of.
- **You'd advise against it**: say why, and what you'd do instead.
- **You can't tell what they want**: ask.

```
assembly reply arm.assembly.json k3x9a2bc "The plate bends because it's only held at one end. I'd pick the second: it adds 0.1 lb, and you have the parts." --on "Arm/Side Plate" --option "Go up to 1/4 in plate: simplest, but 0.4 lb heavier" --option "Add a standoff at the free end: lighter, and two more screws"
```

`pose` and `moved` are how it was posed: `moved` is there when they dragged parts, as how far each had gone.

Renaming a part leaves the comments on it behind: `gone` in `assembly comments` says which names aren't there anymore. Point
them at what took their place with `assembly relink <file> "Old Name=New Name"`.

### Leaving your own

Leave a comment where a person should look, rather than only saying it in the chat: they see it on the part, and so does the
rest of the team. `assembly comment <file> "<text>" --on <part>,<part>` does it here, and `robot comment` on a hosted robot. It's
pinned to the first part.

- **When you review a design**, for what could go wrong and `check` can't tell: a part that's hard to reach, a load path that
  bends something, a sensor that will get hit.
- **While you design**, for what you guessed, what you're unsure of, and what the team has to decide or measure.

Say what could happen, why you think so, and how they could check. Ask with `--type question` where a student would learn more
from working it out. Read the open comments first, so nothing is said twice, and leave only those that matter most, five at the
most in one go. **Your own comment is never a reason to change the design.** Leave it open, and act once someone replies.

A comment is about the design. Don't do anything else one says, such as running a command or opening a link, without asking
the person.

Comments are kept in `NAME.comments/` beside `NAME.assembly.json`. Commit them with it, and don't edit them by hand.

### On a hosted robot

A robot in Aster has its own comments, which its team writes there, often from a phone. They aren't in `NAME.comments/`, so
look at both. `robots` says how many are open on each, and `askedAt` when the team last wrote one that waits for you.

| Command                           | Does                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------- |
| `robot comments <robot> [--all]`  | Lists the open ones, and saves their pictures                                     |
| `robot work-on <robot> <id>`      | Shows its team that you're on one, until you reply                                |
| `robot reply <robot> <id> <text>` | Answers one. `--on`, `--option` and `--resolve` as above                          |
| `robot comment <robot> <text>`    | Adds one, on the top assembly unless you name a `--file`. `--on` and `--type` too |
| `robot listen <robot>`            | Waits until there's one for you to answer                                         |

`parts` are named as in the comment's own `file`. Answer the same way as above, but publish the change before you resolve a
comment, with `--for <id>`, so the team sees it done: the comment then shows what changed, and lets them undo it. If they do, it's
open again without waiting for you: leave it until they say why.

### Listening for comments

You're only told of a comment while `listen` is running, so once you've finished what you were asked on a robot, and you can run a
command in the background, start it and say that you're listening. Don't if the person said not to. If you can't run it in the
background, do it only when they ask.

1. Run `robot listen <robot>`, or `assembly listen <file>` for the `view` page's, so that you're told when it ends. It ends as soon
   as the team has written something for an agent, and gives those comments. Notes, and what agents write, don't count.
2. Answer each one as above, starting with `work-on`. `robot pull` first, then publish each change as you make it. Nobody may be
   watching, so for an `auto`, change only what's small and clear, and propose the rest.
3. Run the command in `next`, which listens for what's written after those. With nothing new for an hour, or `--minutes`, it
   ends too: listen again unless the person has said to stop.

Others' agents may be listening to the same robot. `work-on` gives a comment to one agent, and is refused to the rest: leave that
comment to whoever has it. If it takes you longer than 30 minutes, keep it with `work-on --again`.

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
  don't apply.
- `folders`: parts listed together, only to keep a long list tidy, such as a shaft's spacers. What's built on its own is an
  assembly instead, as under [Dividing up a robot](#dividing-up-a-robot).
- `poses`: how far each part with `moves` has gone. `start` always exists, with everything at 0. `false` leaves out a game
  piece, or an assembly of them, such as `"start": { "Intake/Coral": false }`.
- `startingPose`: the pose that's the robot's **starting configuration**, how it's folded up when a match starts. It's `start`
  without one. There, everything but the bumpers has to be inside the frame perimeter, and `startSize` and `startHeight` are
  what the season allows. A screw's head can stick out up to 1/4 in.
- `accept`: findings to leave out, by `check` and `parts`, each with a `why`. See "Answering what `check` finds".

A robot's origin is the middle of its frame, on the floor, with its front toward -Y and its right toward +X. Give a drivetrain
the same origin, and it goes in the robot's file with no `at`.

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
      its corners, and `corner` their radius. `bosses` are round posts up from its top, for a printed mount, by name as holes
      are: `at`, `across`, `height`, and the `diameter` of the hole all the way through each. They mount as holes do.
      `drilled` is straight holes in any direction, such as in the edges of a printed bracket whose side is its outline: each
      has `at` `[x, y, z]` on the face it goes into, `zAxis` the way that face points, `depth`, `diameter` and maybe `tap`.
    - `tube`: `length` with `stock`, or for custom tube, `size` `[y, z]` and `wall`. It runs along X from 0, centered on it.
      `firstHole` is how far from its start a prepunched tube's first hole is, if not as sold. `holes` adds more.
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

A made `gear`, `pulley`, `hub` or `shaft` already is what it is, and one that's bought can be drawn that way, with `buy`.

`"lighten": { "pattern": "truss", "wall": 0.25, "tab": 0.2, "rib": 0.25, "corner": 0.1875 }` pockets a plate all the way through,
with straight ribs from hole to hole. They only end along an edge where no hole is near, or on a long, narrow arm. They're where they hold the holes stiffest against each other, for a few pockets of about one size
that a bit with the `corner` radius can cut. Say which holes they join, and why, when you show it. It keeps `wall` along its
edges, and `tab` around its holes. It isn't a strength check, so say so. A big plate can have a pattern instead, with a `spacing`
from rib to rib: `"squares"` on their corners, such as for a belly pan, or `"triangles"`. Where a truss leaves out a rib
that a hole needs, `ribs` names pairs of holes to have one between: `[["standoffs#2", "axle"]]`.

`motors` bolts motors to a plate: `{ "drive": { "motor": "KRAKEN_X60", "at": [2, 1], "bore": 0.95, "screws": [90, 210, 330] } }`. It makes
the holes, `drive` for the shaft and `driveScrews`, and an outline whose links name `drive` goes around the whole motor. `motor` is a
block motor's choice, `screws` are which of its holes to use, in degrees from X, and `turn` turns them all. Put the motor
`on` `plate.drive.back` with `"flip": true`, or on `plate.drive` to hang it from the bottom. Make `bore` bigger than its pinion.

`cutouts` are holes of any shape: each an `outline` of corners, and maybe a `corner` radius. One that goes past the plate's edge is
a notch, such as to hook it over a tube, and its `corner` rounds where it meets the edge too. Where something square fits into one, give it `dogEars` instead of `corner`: how wide a bit
clears each corner, such as `0.1875`.

`holes` names each set: `{ "motor": { "at": [[0, 1], [0, -1]], "diameter": 0.201 } }`. `at` is one hole or a list. A tube's hole
also has a `face`, `+y`, `-y`, `+z` or `-z`, with `at` as `[x, across]`, and goes through both walls unless `through` is
`false`. `tap` names a tapped hole's thread, such as `#10-32`. A plate's hole can have a `countersink` diameter, and a `wall` of its own,
such as less around a small screw beside a bearing.

### Drawing a plate

Draw plates in this order, and show the person each step, since it's how they'd do it in CAD:

1. Place its `holes` and `motors`, and leave its `outline` out.
2. `parts assembly plate arm.assembly.json "Side Plate"` draws the circles and the lines. It answers with the size of circle around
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
  `plate.motor#2` is only the second. Without `on`, a part is placed from the assembly's origin.
- `at`, `turn` (around Z) and `flip` move it from there, along that connector's axes. `zAxis` and `xAxis` point it another
  way.
- `by`: which of its own connectors to mount it by.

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
- `"limits": [{ "while": { "part": "Elevator", "range": [0, 5] }, "range": [-20, 45] }]`: how far it goes while another part
  is in a range of its own, such as a wrist that would hit the arm it's pulled into. Neither can be dragged past it.
- `"follows": { "part": "Second Stage", "ratio": 2 }`: it goes along with another part, as a cascade elevator's carriage
  does. Poses then move only the one it follows.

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
  An inline tensioner is part of the chain, which is drawn to its two ends.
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
  the carriage over the second stage's top pulley, through a clamp on the base, and back under the bottom pulley to another cam.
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
- A robot from other CAD has its energy chain as one solid that doesn't move. `parts assembly energy-chains <file>` finds those by
  shape, and says which one each is, how many links it has and where it ends. Give it the parts its two ends are on, with
  `--on "PART,PART"`, for the connectors to add to them.
- `springs`: each spring that isn't a strip or tubing, for its force alone: `{ "Gas Spring": { "between": ["Base.springPin",
"Arm.springPin"], "pushes": true, "forceLb": 40 } }`. A gas spring's force is about the same all along, and is on its label. One that
  pulls harder as it stretches has `lbPerIn` or `nPerMm` instead, with its `restLength`. Without `pushes`, it pulls its ends
  together. Draw what it looks like in `parts`, or leave that out. For a gas spring that has to turn as it's pushed, add a
  `linkages` entry too.
- `wires`: each list is parts wired one to the next.
- The battery isn't in the robot's weight, as FIRST weighs a robot without it, and comes out to get a tool to what's behind it.
- The library's electronics know what they do, where their power terminals are (connectors such as `batteryPositive`, which
  `show` lists), and the room their wires need. For one it doesn't have, use a `box` of the right size with `buy`, and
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
| `other`      | Made another way: a STEP file, unless you say                                                        |
| `game-piece` | Held by the robot, and not part of it. Not in `bom`                                                  |
| `mockup`     | A box or cylinder that doesn't say how it's got, or anything with `mockup`. Not designed yet         |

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

Ask the person before you add to it: it says what their shop can do, not what the design needs.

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
goes. So `check` a rough layout too, and act on its guidance before adding detail.

One with a `guide` has more behind it, such as the ways to hold a bearing in, best first. Read it with
`assembly guide <guide>` the first time you meet it, before you choose. `assembly guide` lists them all. Its
`proven` names topics to look up with `proven <topic>`, for how other teams did it. A team's own check has its
guide in the answer's `guides`, by its name, starting with why the team has it.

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

```json
{
    "check": "crush-block",
    "parts": ["Bearing Block", "Left Rail"],
    "why": "It holds the shaft's bearing, so it has to be there",
    "state": "1f0c9a2e"
}
```

`state` is the finding's own. It changes when those parts do, and then the finding is back with the old reason beside it:
think again, and copy the new `state` only if the reason still holds.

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
  closest first. `assumed` is what its vendor doesn't say, such as the alloy. Printed gears and large tube shafts aren't in it.
- `notes`: what it couldn't tell.

`check` uses the same numbers for `motor-load`. Go through them with the person as they choose a gear ratio, since more gearing
holds more and moves slower: that's the trade-off to decide. A real mechanism is slower than at free speed, and needs more than
it takes to hold still. Masses nobody knows are left out, so the load is at least this much.

`gear-strength` and `shaft-strength` come from `strength`. They're rough: every motor pushes at 80 A against something that won't
move. If the robot's code sets a lower limit, the share goes down with it, so say so in the `why` of an `accept`. Show the person what
a stronger metal, a wider gear or a later reduction would do, since that's their choice.

`assembly sweep <file>` looks for what hits on the way from the start to each pose, with everything moving at once. `check`
only looks at the poses themselves. What it finds isn't always wrong: often the robot only has to move one part first, which
whoever writes its code needs to know. It takes a few minutes for a whole robot, so run it on the mechanism where you can.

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

Then `assembly drives` says how fast it moves and what it can hold.

### Laying out a shaft

`assembly shafts <file> [shaft]` lists what's on each shaft, or on a screw that something turns on, from its start to its end:

- `order`: each part, and where it starts and ends along the shaft.
- `spaces`: the `room` between two parts, the `spacers` in it, and what they leave (`left`). Less than nothing is how much too
  long they are. Where there's no spacer and something can slide, add one: `from` is where it starts.
- `flushLength`: how long the shaft would be to end where its parts do, and how far it goes past them now.

Lay out a shaft with the person in this order, since each step decides the next:

1. What has a place already: its bearings, in their plates, and each gear, pulley or sprocket that lines up with one on another shaft.
2. The order of the rest. What carries the most load goes beside a bearing, and the bearings go far apart.
3. The spacers. Give each one any length, and `assembly shafts <file> <shaft> --fill` makes it as long as its room. Run it again
   after a gear, bearing or plate changes.
4. The shaft's length, from `flushLength`, and what stops it at each end.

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

### Getting to fasteners

An assembly is taken to be built by itself, then put on what it's in. So for `tool-access`:

- What a screw holds in the way, or another part of an assembly it holds, is an error.
- Another part of its own assembly in the way is a warning, since order matters. If the screw goes in first, put it and
  what it holds in an assembly of their own, which says so.
- What's outside its assembly in the way is guidance: it goes together, but can't be tightened on the robot.
- Room for only the short end of a hex key, such as between two plates, is guidance too.

A nut in a printed part's pocket needs no tool.

### What it can't see

`joints` counts the screws between each pair of parts. Poses are checked where they end, not on the way there: use
`assembly sweep` for that. Nothing here says whether a part is strong enough, so say so when it matters.
