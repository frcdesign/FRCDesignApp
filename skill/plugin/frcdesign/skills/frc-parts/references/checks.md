# A team's own checks

A team can add checks to `assembly check`, change ours, and turn ours off. They go with the design: `assembly publish` sends
them, `robot pull` brings them, and the viewer and Aster show what they find.

**A check is the team's decision.** Suggest one when they learn something the hard way, such as a shaft that bent, or keep
saying the same thing about a design. Say what it would look for and why, and write it once they agree. Never turn one off,
loosen one, or delete one to make a finding go away: `accept` that one finding, or ask.

## Turning one off

In `frcdesign.json`, in the project's top folder, with the team's reason:

```json
{
    "format": 1,
    "off": { "tapped-plate": "We tap 1/4 in plate, and use thread locker" }
}
```

The reason is shown to everyone who opens the robot, the public included if it's public. `assembly checks` lists every check.

## Changing one of ours

`assembly checks copy long-shaft --note "Ours bent at 11 in"` puts its source in `checks/long-shaft.js`, beside `frcdesign.json`,
in place of ours. Change it there. Those that say `canCopy` in `assembly checks` can be copied. For another, turn it off and
write one.

Delete the file to have ours back. A copy doesn't get what we improve later.

## Writing one

Each is a file in `checks/`, beside `frcdesign.json`, named in lowercase with hyphens. `checks/long-shafts.js` finds
`team/long-shafts`:

```js
export default {
    api: 1,
    why: "We bent two shafts at our 2026 district event",
    check({ shafts, length, report }) {
        for (const shaft of shafts) {
            if (!(shaft.longestSpanMm > 20 * shaft.diameterMm)) continue;
            report({
                parts: [shaft],
                message: `${shaft.name} is thin for its ${length(shaft.longestSpanMm)}.`,
                fix: "Consider a bearing in the middle, or a larger shaft."
            });
        }
    }
};
```

- `api`: 1.
- `why`: why the team has it. It's shown first under everything it finds, so that a new student learns it too.
- `guide`: what to weigh, as `{ title, points }`, or the name of one of ours from `assembly guide`.
- `replaces`: the check of ours it's in place of.
- `inBlocks`: `true` for one that matters to a layout, so it looks at [block CAD](block-cad.md) too. The rest wait until it's detailed.
- `check`: what looks. It's called once, with the assembly, and can't be `async`.

Try it both ways before you say it works: `check` a design it should find something in, and one it shouldn't.

Write it for a student to read: say what each number is and where it came from. Keep to what the file can show. If it can't
tell, it should say nothing, since a wrong finding makes people stop reading them.

It's JavaScript in a sandbox: no files, network, packages or `import`. It's stopped after 10 seconds of its own.

### What `check` is given

Lengths are in millimeters, whatever the file's `units` are. Z is up, the robot's middle is at 0, and its front is toward -Y.
Reading a field that isn't here is an error. What an assembly or part doesn't have is `undefined`.

- `name`, `kind` (`robot`, `drivetrain`, `mechanism` or `bumpers`) and `units` of the file.
- `poses`: their names, `start` first.
- `frameMm`: the frame's outline from above, as `[x, y]` points counterclockwise, where `limits` names a `frame`.
- `standsOnMm`: for a robot, the outline around where its wheels meet the floor, the same way. Past it, weight tips it over.
- `parts`: every part, but for game pieces. One entry on three connectors is three parts.
- `shafts`, `bearings` and `fasteners`: those of `parts`.
- `runs`: each belt, chain, cable, spring strip and elastic.
- `springs`: everything that's a spring, those in `runs` included.
- `joints`: everything that turns or slides, with what drives it.
- `meshes`: each two gears that mesh, as their `parts` and `teeth`, in the same order.
- `inPose(pose)`: the same parts in the same order, where they are in that pose.
- `centerOfMass(pose)`: `atMm` and `massGrams` of everything with a known mass, at the start if you don't say. `undefined` if none has.
- `hits(part, others, byMm)`: which of `others` a part overlaps once it's moved by `[x, y, z]`, or where it is.
- `canSlide(part, way, stops)`: whether it slides 1/8 in along `way`, pushing what's in front of it and what's joined to that, before it meets one of `stops`.
- `length(mm)`: a length to read, in the file's units.
- `listed(parts)`: their names in words, as `A, B and C`.
- `report({ parts, message, ... })`: says that something's wrong.

A part has:

- `id`, `name` (as people read it) and `entry` (the entry it's a copy of).
- `category`: how the team gets it, as `bom` sorts them: `cots`, `stock`, `plate`, `print` and so on. `isGuess` when that's only
  from its shape.
- `shape`: `plate`, `tube`, `shaft`, `box` and so on, for one drawn in the file.
- `library`: its id in the library, such as `gears/gear`, with its `choices`.
- `vendor`, `partNumber`, `material` (as the file or vendor spells it: `aluminum`, `Aluminum - 6061`), `massGrams`, and `electrical`, what it does in the electronics.
- `fastener` (`screw`, `nut`, `washer`, `rivet` or `retainer`) and `thread`, such as `#10-32`. A screw or rivet has `holds`, the parts it goes
  through, and `nuts`.
- `acts`: what it does for what moves: `motor`, `bearing`, `wheel`, `shaft`, `gear`, `sprocket` or `pulley`, the library's or the team's own.
- `teeth`: how many a gear, sprocket or pulley has.
- `sizeMm`: `[x, y, z]` along its own axes. A plate has `thicknessMm`, and a tube `wallMm`.
- `at`: `originMm`, and its `x`, `y` and `z` axes. `boxMm` is its two far corners, and `middleMm` its middle by volume.
- `holes`: the round ones, each with `diameterMm`, `startMm` and `endMm`.
- `joined`: everything that's screwed or fixed together with it, itself included. A shaft doesn't join what it goes through.
- `isOutsideFrame`: whether it's past the frame in any pose. `false` where `limits` names no `frame`.
- A shaft has `diameterMm`, `longestSpanMm` (the most between two bearings), and `bearings` in order, each with its `part` and
  `alongMm`.
- A bearing has `seat`, the part it's pressed into.

A run has its `id`, `name`, `type` (`chain`, `belt`, `cable`, `spring` or `elastic`) and `lengthMm`, and:

- `around`: its pulleys or sprockets in order, and `teeth`, how many each of those has.
- `tensioner`: the part that takes up its slack. `fixedTo`: those it's clamped or tied to.

A spring has its `id` and `name`, and:

- `on`: the parts it's between. `pushes`: whether it pushes them apart.
- `isForceKnown`, and `forceN` in each pose, such as `spring.forceN.start`. `forceN` is `undefined` where nothing says it.
- `lengthMm` in each pose, and `restMm`, how long it is with nothing on it.

A joint has its `id` (its entry in the file), `name` and `type` (`turn` or `slide`), and:

- `amounts`: how far it is in each pose, in degrees or millimeters. `range`: the least and most, where the file says.
- `follows`: the `id` of the joint it's geared to, or the first where there are more. `isInLinkage`: whether a linkage moves it. Neither of these has the rest.
- `carries`: every part that goes with it.
- `holdNm` for a turn, or `holdN` for a slide: the most it takes to hold still, springs included. A mass nobody knows isn't in it.
- `motors`: each that drives it, with its `part`, its `reduction` for a turn or `mmPerTurn` for a slide, and what's known of
  `stallTorqueNm`, `stallAmps` and `freeRpm`, at 12 V. `holdsStill` is whether it stays put without power.

For example, a team that doesn't want an arm to take more than a fifth of what its motors can give:

```js
for (const { name, holdNm, motors } of joints) {
    const mostNm = motors.reduce(
        (sum, motor) => sum + motor.stallTorqueNm * motor.reduction,
        0
    );
    if (!motors.length || !(holdNm > mostNm / 5)) continue;
    report({
        parts: motors.map(({ part }) => part),
        message: `${name} takes over a fifth of its motors' torque to hold.`
    });
}
```

### What it reports

- `parts`: which, from what it was given.
- `message`: what's wrong, in a sentence that starts with the part's name.
- `severity`: `consideration`, unless you say `warning` or `error`. A consideration has to be accepted with its `state`.
- `fix`: what to do about it. Word a consideration's as "Consider".
- `inFile`: what to change in the file, for an agent.
- `atMm`: where. `pose`: the one it's in.

## When one needs an update

A `check-script` finding is about a check itself, and its `inFile` says what to do:

- **It doesn't work.** Nothing has looked for what it finds. `inFile` has the line and the error. Fix it, and say what was wrong.
- **It needs an update.** It still works, but a newer version of this plugin has something else for what it uses. Tell the person,
  make the change `inFile` says, and check that it finds what it did before.
