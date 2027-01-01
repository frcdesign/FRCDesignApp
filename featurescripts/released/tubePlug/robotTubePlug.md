# Robot tube plug

Puts a vendor's plug in the ends of box tube, and drills the tube, and the parts it ends at, for its screws. The plug is
found from the end's own section, so a vendor is all that's asked. The plugs are the library's; see
[tubePlugs.md](../../tubePlugs/tubePlugs.md), which this writeup doesn't repeat.

| File | What it is |
| --- | --- |
| `robotTubePlug.fs` | The feature: its dialog, measuring a tube's end, choosing its plug, and drilling |
| `../../tubePlugs/tubePlugs.fs` | Building a plug (`buildTubePlug`) |
| `../../tubePlugs/tubePlugTables.ts` | The plugs: each vendor's sizes and holes |

## Changelog

Unreleased, and not yet run in Onshape.

## Strings

Its labels, descriptions and messages are in [robotTubePlug.strings.txt](robotTubePlug.strings.txt), which `fs gen` writes.

### Hidden parameters

None.

### Errors, warnings, and info

| Message | When |
| --- | --- |
| Select tubes or tube ends. | Nothing is picked |
| This face isn't the square cut end of a box tube. | A picked face has no two pairs of facing inner walls |
| This part has no square cut box tube ends. | A picked part has no such face square to its longest edge, such as a mitered tube or one shorter than it's wide. The end faces of a short one can still be picked |
| No vendor has a plug that fits this tube. | No plug of any vendor's fits |
| This vendor has no plug that fits this tube. These do: `<vendors>`. | Only other vendors' do |
| Some parts to drill don't touch a tube end. | A part in Parts to drill has no plug's end hole against it. The rest is still made (warning) |

### Properties set

The library's, for each plug: its name, vendor, part number, material and appearance.

## How it works

### Execution order

1. **Editing logic** (`robotTubePlugEditLogic`): when the ends or vendor change, sets Parts to drill to the visible parts a screw
   in a plug's end would go through, unless it's been set.
2. **Ends** (`findTubeEnds`): each picked face, and each face of a picked part that's square to its longest edge and is an end.
   One picked both ways is there once.
3. **Plugs** (`choosePlug`): every end's is found before any is built, so an end with none is an error right away.
4. Each plug is built at the origin and moved to its end, flush with it, its width along the tube's.
5. **Drill tubes**: a hole through the tube's wall at each of the plug's side holes, on the chosen sides, for a #10 screw with
   the chosen fit.
6. **Drill parts at ends**: the plug's tapped end holes, through each of Parts to drill that touches the end. Center row takes those
   across the tube's width, which leaves out the corner holes of WCP's plugs.

A hole that's there already, as in prepunched tube, isn't drilled again.

### Measuring an end

`measureFaces` takes the end's straight edges. Its outside is the face's bounding box, along its longest edge. Its inside,
each way, is the distance between facing edges with the most length, so MAXTube's corners and grooves don't count. An end cut
through a row of holes is several faces, so where the picked one alone isn't an end, every face in line with it on the tube is
measured together.

A plug fits when it's smaller than the inside both ways, by 0.018 in at most, as vendors leave up to 0.015 in. The closest one is used.

### `try`s

One `try silent`, in the editing logic: while it finds the ends, a face that isn't one leaves Parts to drill empty. The feature then
shows that error itself.

## Issues found

- Not yet tried in Onshape. It runs offline (`fs/tests/featurescript/run-features.test.ts`) on WCP's, REV's and The Thrifty Bot's tube, and plain tube.
- One feature takes one vendor.
- A sleeved plug is one part, as in the library.
- Screws aren't added.
