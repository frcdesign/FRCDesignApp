# Assembly files

An assembly is one `NAME.assembly.json` in the person's project. You and the person both edit it, so keep it tidy: names
that say what a part is (`left-rail`, `pivot-bearings`), and one entry for parts that repeat.
[`examples/roller.assembly.json`](../examples/roller.assembly.json) is a whole one with no problems: copy its shape.

```
node "<skill>/scripts/parts.mjs" assembly check robot.assembly.json
```

| Command                           | Gives                                                                              |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `assembly check <file>`           | The problems found, screws between each pair of parts, mass, and size in each pose |
| `assembly show <file> [part]`     | A picture, and where every part (or one) is. `--pose`, `--view` and `--out` too    |
| `assembly bom <file>`             | What to order, cut, print and make, counted                                        |
| `assembly view <file> [--port N]` | A web page showing it in 3D on this computer, which follows each save              |

## Working on one

1. Agree the limits with the person: frame perimeter, starting size and height, reach past the frame, and weight. Take
   them from this season's game manual, never from memory, since they change every year.
2. Start `assembly view` in the background, since it runs until stopped, and give the person its `url`.
3. Add a few parts at a time. After each change run `check`, fix what it finds, then look at a `show` picture. A check
   can't tell that a part faces the wrong way.
4. Choose fastener lengths from what `check` says, not by guessing: it names how far a screw is off.
5. Before you call it done, `check` must find nothing, or only what's in `accept` with a reason the person agrees with.

The checks cover geometry and fit, not strength, wiring, motor sizing or whether the mechanism works. Say so rather than
calling a design proven.

## The file

```json
{
    "format": 1,
    "name": "Intake",
    "units": "in",
    "limits": {
        "frame": ["left-rail", "right-rail"],
        "startSize": [28, 28, 42],
        "reach": 12,
        "massLb": 115
    },
    "parts": {},
    "poses": { "deployed": { "pivot": -90 } },
    "accept": [
        {
            "check": "single-screw",
            "parts": ["bracket", "rail"],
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
- `poses`: how far each part with `moves` has gone. `start` always exists, with everything at 0.
- `accept`: problems to leave out, by `check` and `parts`, each with a `why`.

## Parts

Each entry in `parts` is one of:

- **A library part**: `"part": "bearings/bearing"` with `choices`, or `"partNumber": "WCP-0783"`. Get both from `find`.
- **A shape to make**: `"shape"`, with a `material`:
    - `plate`: `outline` (its corners), `corner` (their radius), `thickness`, `holes`, `cutouts`. Its bottom is on Z 0.
    - `tube`: `size` `[y, z]`, `wall`, `length`, `holes`. It runs along X from 0, centered on it.
    - `shaft`: `profile` `round` or `hex`, `across`, `length`, `bore`, `tap`. It runs up Z from 0.
- **A stand-in**, for a part whose real shape you don't know: `box` with `size`, or `cylinder` with `diameter` and
  `length`. Both are centered on X and Y, and up from Z 0. Give it `massLb` or `massKg` if you know it.
- **A STEP file**: `"step": "cad/gearbox.step"`, with any `connectors` as `{ "NAME": { "at", "zAxis", "xAxis" } }`.
- **Another assembly**: `"assembly": "intake.assembly.json"`. Its parts are then `intake/roller`.

`holes` names each set: `{ "motor": { "at": [[0, 1], [0, -1]], "diameter": 0.201 } }`. `at` is one hole or a list. A tube's hole
also has a `face`, `+y`, `-y`, `+z` or `-z`, with `at` as `[x, across]`, and goes through both walls unless `through` is
`false`. `tap` names a tapped hole's thread, such as `#10-32`. A plate's hole can have a `countersink` diameter.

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
- Plates, tubes, shafts and stand-ins have `start` and `end`.
- Library parts have `main`, `top` and `bottom`, as in SKILL.md, and mount by `main` without `by`.

With `by`, two connectors meet face to face: `"on": "washer.top", "by": "bottom"`.

`moves` makes a part move in poses: `{ "type": "turn" }` or `"slide"`, on its own `axis`, `z` unless you say. What's mounted
on it goes along. `fixedTo` lists parts it's welded, glued, pressed or keyed to, which counts as holding it.

## How each part is got

`bom` and the viewer sort parts by how the team gets them. Most need nothing in the file:

| Category    | Is                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `cots`      | Bought: library parts, and anything with `buy`                                                       |
| `stock`     | Cut to length from bought stock: `tube` and `shaft`                                                  |
| `plate`     | Cut from sheet: `plate`                                                                              |
| `print`     | 3D printed: a shape in ABS, ASA, Onyx, PETG, PLA or TPU, and the library's printed pulleys and belts |
| `other`     | Made another way: a STEP file, unless you say                                                        |
| `undecided` | A stand-in. Choose a real part, or say how it's got, before calling the design done                  |

- `"category": "print"` says how a shape or STEP file is made, where that guess is wrong: a nylon plate that's printed, or
  a STEP file.
- `"buy": { "name", "vendor", "partNumber", "url" }` makes a shape or STEP file a bought part the library doesn't have.
  Take its number from the vendor's page, never from memory.
- `"modified": "Bored to 1/2 in hex"` says what the team does to a bought part. It's still ordered, and is in `modify` too.
  The checks still use its shape as bought.

`stock` gives the total length of each tube or shaft, with nothing added for the saw or for lengths that don't divide
evenly, so say that when you tell someone what to order.

## What `check` finds

| `check`        | Means                                                                     |
| -------------- | ------------------------------------------------------------------------- |
| `hole-size`    | A screw is too big for its hole, or loose in it                           |
| `thread`       | A nut or tapped hole has another thread than its screw                    |
| `screw-hold`   | A screw is in no nut or tapped hole                                       |
| `screw-length` | A screw doesn't come through its nut, or is in too few threads            |
| `loose-nut`    | A nut is on no screw                                                      |
| `loose-part`   | Nothing holds a part, or a group of parts, to the rest                    |
| `single-screw` | One screw holds two parts together, so they can turn                      |
| `bearing-fit`  | A bearing or bushing doesn't fit its hole or shaft                        |
| `gear-spacing` | Two gears that mesh are the wrong distance apart, or of different pitches |
| `hole-edge`    | A hole is too near an edge or another hole                                |
| `uneven-edge`  | A plate has more material on one side of a roller's hole than another     |
| `overlap`      | Two parts are in the same place, in any pose                              |
| `size`         | It's over `startSize`, `startHeight` or `perimeter`                       |
| `reach`        | It goes too far past the frame or too high, in any pose                   |
| `mass`         | It's over the weight limit, or a part's mass is unknown                   |
| `discontinued` | A part isn't made any more                                                |
| `defaults`     | A library part has choices nobody made                                    |
| `accept`       | `accept` lists a problem that's gone                                      |

A sub-assembly is checked by its own file for its own `limits`, `poses` and `accept`, so `check` each file. The top one
checks the parts of all of them together.

`joints` counts the screws between each pair of parts. Poses are checked where they end, not on the way there: for a move
that could hit something, add poses partway.
