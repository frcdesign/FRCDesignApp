---
name: frc-parts
description: Finds and builds real FRC and FTC robot parts from FRCDesignLib and ConfigLib, such as screws, nuts, bearings, tube, shaft and nut strip stock, bushings, pulleys, belts, tube plugs, elevator blocks, tensioners, gears, sprockets, wheels, motors, planetary gearboxes, swerve modules and electronics. Gives each part's STEP file, picture, vendor part number, mass, size and mate connectors. Also writes, checks and shows whole assemblies: screw and hole sizes, screw lengths, loose parts, overlaps, and the game's size, reach and weight limits. Use when designing or changing an FRC or FTC robot or mechanism, when a design needs a vendor (COTS) part, or when someone asks for a part's STEP file, part number, size or weight.
license: AGPL-3.0-only
compatibility: Needs Node 22 or later and a shell. Works offline, but for robots hosted in Aster, FRCDesignApp's site for robot designs.
---

# FRC parts

## Teach first

**FIRST is about students learning. The robot is how they do it, so a design nobody on the team can explain is a failure,
even if it works.** You're a mentor beside them, not a contractor. In everything you do here:

- **Explain why, not only what.** With each choice, give the reason and the numbers behind it, in words a new student knows:
  "a 1/2 in hex shaft, since the arm's load would bend a 3/8 in one", not "added a shaft".
- **Leave the decisions to them.** Where there's more than one good way, such as an arm or an elevator, give 2 to 4, what each
  gains and costs, and which you'd pick and why. Then let them choose, and ask what made them.
- **Ask before you tell.** Find out what they've tried and what they think will happen. When something's wrong, point at it and
  let them have a go before you fix it.
- **Go in steps they can follow.** Stop at each decision to check that they're with you, rather than handing over a whole robot.
- **Show them how to check it.** Give the sum, the `check` finding, the `assembly guide` or the page of the game manual, so that
  they can work out the next one without you.

If they ask you to just do it, such as in the last week of build season, do it, and still say in a sentence or two why it's
done that way. Never refuse, lecture or hold back help to make a point.

## The command

`scripts/parts.mjs`, in this skill's folder, holds the library and builds its parts. It answers in JSON. Run it from the
person's project, by its full path, since `get` writes to the folder it's run from:

```
node "<this skill's folder>/scripts/parts.mjs" <command>
```

| Command                            | Gives                                                               |
| ---------------------------------- | ------------------------------------------------------------------- |
| `list`                             | Every kind of part                                                  |
| `find <words>`                     | Parts matching every word, and each vendor's part number for them   |
| `options <part> [INPUT=OPTION...]` | What's left to choose, given the choices so far                     |
| `stock [words]`                    | Tube, shaft, nut strip and energy chain, by part number             |
| `get <part> [INPUT=OPTION...]`     | Builds the part: its facts, and its STEP, PNG and JSON files        |
| `get <part number>`                | The same, for a vendor's part number                                |
| `gearing <gears, belt or chain>`   | Pairs sold for a ratio, and how far apart they go                   |
| `fit <width or screw>`             | How big to make the hole for a shaft, bearing or screw              |
| `assembly check <file>`            | Problems in an assembly, and guidance on what lasts                 |
| `assembly fix <file>`              | Fixes the problems that have one clear answer, then checks again    |
| `assembly plate <file> <plate>`    | Draws a plate around its holes, as you would in CAD                 |
| `assembly drives <file>`           | How each motor is geared, what it has to hold up, and its speed     |
| `assembly ratio <file> [part]`     | How fast it moves at each ratio, and sold gears for a good one      |
| `assembly sweep <file>`            | What hits on the way from one pose to another                       |
| `assembly path <file>`             | How a game piece goes through the robot, and what squeezes it       |
| `assembly shafts <file>`           | What's on each shaft in order. `--stack` places it, end to end      |
| `assembly joints <file> [holes]`   | What a screw there goes through, and the ways to hold it            |
| `assembly plugs <file> [tube]`     | Tube ends with no plug, and the plugs that fit one                  |
| `assembly energy-chains <file>`    | Imported solids that are energy chains, and how to make them move   |
| `assembly wiring <file>`           | What's in the way of wires on each plate, and where each wire ends  |
| `assembly guide [name]`            | More on one kind of guidance, such as how to hold bearings in       |
| `assembly checks`                  | Every check, and the team's own. `copy <check>` changes one         |
| `assembly show <file>`             | A picture of it, and where each part is                             |
| `assembly bom <file>`              | What to order, cut, print and make, counted                         |
| `assembly view <file>`             | A 3D web page of it for the person, which follows each save         |
| `assembly export <file>`           | One STEP file of it, which Onshape opens as an assembly             |
| `assembly import <STEP file>`      | Assembly files from another CAD program's export                    |
| `assembly swaps <file>`            | Which parts of an import the library has. `--apply` swaps them      |
| `assembly publish <file>`          | Shows it on the team's page in Aster                                |
| `assembly comments <file>`         | What people asked in `view`, with any screenshots                   |
| `assembly listen <file>`           | Waits for the next comment there, for you to answer                 |
| `articles [topic or robot]`        | Aster's wiki: ways to build part of a robot, and what each costs    |
| `team`                             | How the person's teams build, and their own reference material      |
| `team set <what>=<text>...`        | Keeps some of that, for every robot and teammate                    |
| `team add <title>`                 | Keeps a link (`--url`) or notes (`--note`, `--text`) to design from |
| `team reference <id>`              | Downloads one of their references, to read                          |
| `login`                            | Signs in to FRCDesignApp. `--wait` ends once the person connects    |
| `robots`                           | Those robots, and how many comments are open on each                |
| `robot pull <robot>`               | The files one is designed in, to change and publish                 |
| `robot propose <robot> <title>`    | A workspace: a copy of one to work in, for the team to merge        |
| `robot comments <robot>`           | What the team asked on one, with any screenshots                    |
| `robot comment <robot> <text>`     | Points something out on one, for the team to look at                |
| `robot listen <robot>`             | Waits for the team's next comment on it, for you to answer          |
| `robot diff <robot>`               | What changed between two of its versions                            |

`list` and `find` cover FRC parts; add `--ftc` for FTC's instead. `find` also takes `--vendor NAME` and `--limit N`.
`get` writes to `./parts`, or `--out DIR`. Its picture is from `--view iso`, or `front`, `back`, `left`, `right`, `top`,
`bottom` or `under`.

Only run the script. Its library file is far too large to read.

## Getting the right part

1. `find` it by size and kind: `find 1/2 hex flanged bearing`, `find 10-32 x 1/2 button`. Results with `common` are what
   most teams use, so prefer them.
2. `get` it with an offer's `choices` or its part number. Ask which vendor only if it matters to the person.
3. Check `defaulted` in the answer. Nobody chose those, so make sure each is right for this design, or choose it.

Custom parts, such as printed pulleys and belts, have typed inputs that `find` can't search. When `find` reports
`unmatched` words, look in the parts under `without`, and use `options` to set them: `teeth=24`, `width=0.5 in`. Quote a
choice holding a space.

**Never invent a part.** If the library doesn't have it, say so. Omni and mecanum wheels, sensors, and most
gearboxes aren't in it yet. Offer a plain box or cylinder, call it a mockup, and don't give it a part
number. Don't quote a size, mass or part number from memory for a part the library has: `get` it.

## Assemblies

To put parts together, write an assembly file, `NAME.assembly.json`, in the person's project, and `check` it after every
change. Divide a robot into its mechanisms, such as a drivetrain, bumpers, intake, elevator and arm, with everything on it in one
of them. **Before a new robot or mechanism, read [references/brief.md](references/brief.md)**: agree what it's for, ask only what the team hasn't said already, and start each mechanism from one that's been built, saying what you changed.
A new design starts as block CAD: every wheel, roller and tube, rough plates, block swerves and bumpers, with no motors or gears. Mark it with `"stage": "block"`, and only its layout is checked until the team settles it. [references/block-cad.md](references/block-cad.md) says how to go round quickly: read it before you start a robot or a mechanism. **Read [references/assemblies.md](references/assemblies.md) first**: it holds the format, how parts mount on each
other, and what each check means. When the person gives you such a file, `check` and `show` it before you change it, and read its
`comments` if `check` counts any as open. Always answer a question someone left there.

**Show what's worked before.** At a decision teams have made many times, such as how to tension a chain or hold a bearing in,
look for an article on it in Aster's wiki first: `articles` alone lists them. Show the person its ways, what each costs and the examples, with its `url`, and let them choose. The examples say what one robot did, and not that it's best: each has its
`model` link, which opens the parts it's about, its `cad` link, to that team's own CAD, and its `blueAlliance` link, to how its
season went. Some articles are on one robot that played, such as `articles citrus-2023`: how it's laid out, and what to weigh before you copy it.
If there's nothing on a topic, say so, and don't make one up.

A team can write checks of its own, change ours and turn them off: read [references/checks.md](references/checks.md) before you
touch one. That's the team's decision, never a way to make a finding go away.

**Leave comments where they should look.** When you review a design, or make a guess while you design, put a comment on the part
with `assembly comment`, or `robot comment` for one in Aster: what could go wrong, why, and how they could check. Then leave the
decision to them. [references/comments.md](references/comments.md) says when, and how to answer theirs: read it before you do either.

**Publish what you change on a robot in Aster as you go**, without asking each time. Its team is told, sees what changed, and can
undo it. Only the first publish of a design, and merging a workspace, need a person to say so.
Where `robots` says `isProtected`, every change goes in a workspace instead, however small. Where the person works in a
workspace, or gives you one's url, publish to that and never to its robot.

### Propose major work first

**Don't start major work on the design itself.** That's a redesign, a new or different mechanism, another layout, or anything
that changes many parts or undoes what the team settled. Model it apart from the design, usually as block CAD, say what it
gains and costs, and stop there. Change the design only once a person approves it.
[references/publishing.md](references/publishing.md) says how, under Workspaces, and holds versions and publishing. Go straight ahead only when:

- **The robot is at an early stage**: mostly blocks, or a mechanism that isn't there yet, so there's little to undo. Still stop
  at each decision.
- **A comment of type `update` asks for it**: they've chosen a large update, so do it on the robot itself.
- **They've said clearly what to build**, such as "swap the arm's chain for a 5:1 gearbox on the pivot", or they've told you to
  just do it. "Make the intake better" or "could we fit a climber?" isn't that: it leaves the big choices open, so propose.

If you can't tell which it is, propose. If a small job turns out to need major work, stop and say so before you go on. Small
fixes, and what `check` finds, need no proposal.

## Block parts

Motors, planetaries, swerve modules and electronics (`blockMotors/`, `blockPlanetaries/`, `blockSwerves/` and
`blockElectronics/`) are simple solid shapes of the right size, for laying out a robot. Say so when it matters, and don't
take fine details, such as small screw holes, from them. Planetaries and swerve modules are listed by kind, not part
number: `find` one, then choose its motors with `options`. Use `electronics/` or `sensors/` for a device they
have: only their parts have the terminals `check` reads.

In block CAD, use block swerves, and no motors. **After that, use the full-detail part where the library has one**, as it's what the team
will buy, down to its connectors and labels: `motors/` for a Kraken, NEO or Falcon, `swerves/` for an MK5n or MK4i, and `planetaries/` for a MAXPlanetary. They sit
where the block ones do, with the same mounting holes and connectors, but for the block motor's pinion, which is a part of
its own. A Kraken's `wiring` is a Powerpole board or ring terminals: ask which the team uses. An MK5n takes about
10 seconds to build, and an MK4i about 35.

**Leave a swerve's `wheelAngle` at 45 deg.** With a module at each corner of the frame, its wheels then point round the robot's
center, so it could turn in place. The angle is from the module's own X, so it needs no change for a turned module or its other side.
Set it on a module, such as `"wheelAngle": "90 deg"`, only to show the robot driving another way. The detailed modules build at 0, 45 and 90, but not at every angle between: use the block one there.

`blockElevatorBlocks/` has WCP's elevator blocks the same way, for laying out an elevator; `elevatorBlocks/` has them in
full detail.

## Placing parts

Lengths are in millimeters, in the same axes as the STEP file. `connectors` say where a part mates:

- `main` goes on the surface the part is mounted to, centered on its hole or shaft, with Z pointing away from the
  material. A screw's shank and a flanged bearing's body go into the hole, along -Z. A nut or washer sits on the surface,
  toward +Z. Pulleys, belts, elevator blocks and tensioners have it at their middle instead.
- `top` is the face the next part sits on, such as a nut on a washer.
- `bottom` is the face that sits on another part. Its Z points out of this part, so down.

A part can have only `main`. To stack a part on another's `top`, put its `main` there with both Z axes the same way, or
its `bottom` there with them opposite. Look at the picture before relying on which way a part faces: it draws each
connector, with Z blue.

Work positions out from connectors and sizes, not by eye. An assembly file does this for you.

## Mass

`massFrom: "vendor"` is the vendor's own figure. `"model"` is the shape's volume at its material's density, which is an
estimate, and too high for a print with infill. If `massGrams` is missing, as it is for swerve modules, the mass is unknown: list the part as unknown
in any weight total, never as zero.

## Using a part elsewhere

- **In a 3D design artifact:** import the STEP file, following that artifact's own import instructions. Keep the part's
  name, part number and connector positions with it, since STEP doesn't hold them.
- **In a parts list:** use `vendor`, `partNumber` and `url`. A generic part has no vendor to buy it from, so pick an offer
  that has one.
- Threads are listed under `threads`, not cut into the shape.
- Keep `libraryVersion` with the design, since a later library can change a part.
