# Robot frame

Adds tube, channel, angle, or extrusion along an edge, on a face, or between holes, or extrudes it from a point, tagged
as a frame so std's frame features work with it. Along edges, it takes any number of straight edges and groups those
which meet end to end into chains, placing a member on each chain with butt and tee ends where members meet. Frames are COTS (from vendors' tables) or custom (a common size of tube or angle, or any size,
with holes as the dialog says). The placing and building are linear stock's; see [linearStock.md](../core/linearStock.md), which this
writeup doesn't repeat.

| File | What it is |
| --- | --- |
| `robotFrame.fs` | The feature: its dialog, the chosen frame as a `Stock`, checking its holes, and its editing logic |
| `frameTables.ts` | The frame tables' source (and extrusion and MAXTube cross sections); `fs gen` writes `frameTables.gen.fs` |
| `../core/linearStock.fs` | Placing stock, and the Position and Tie holes to end groups |
| `../core/cutStock.fs` | Building it: its profile extruded and its holes cut (`buildCutStock`) |
| `vendor/` | Vendors' drawings and STEP files the tables and cross sections come from |

## Changelog

Since v1.2.0 (`fs changes robotFrame`).

- Edges to place frame takes any number of straight edges. Those which meet end to end form a chain, and a chain gets
  one member from its first edge to its last, with butt ends where it meets another chain and tee ends where it runs
  into one. Each chain has its own hidden alignment point, dragged with its own nine point manipulator.
- Finished-length frames cut only the holes a member's length needs, and reused identical members build from a
  prototype, instead of cutting the stock's full hole pattern on every member. Both are hidden; editing logic turns
  finished-length frames on for new features.
- Simplified geometry builds the frame without its hole pattern or tied-hole display. Show hole centers adds
  selectable points for the holes on its drilling faces.
- Start offset and End offset (along an edge) extend the frame past the edge's ends, and move them in with Opposite
  direction: the other way around from before, so an existing frame with an offset gets longer where it got shorter.
  They're in an Ends group in Position.
- Tied holes are cut by the same seeds and patterns as the rest, their pattern instances named by their count from the
  end, rather than by seeds and patterns of their own: fewer operations, but tied holes' faces have new identities, so
  references to them (and to the holes near the start) in existing documents need fixing once.
- Face selection type: the frame on a face as one of its sides (like a rectangle drawn in a sketch where a tube goes),
  along its longest straight edge, centered across it, turned so its side as wide as the face is on it, and square at
  the ends of the face's bounding box along it. Face at (with a three point manipulator in the middle) puts its top,
  middle, or bottom on the face, and Starting offset (std's extrude's, with its manipulator) moves it off the face.
- Holes selection type: the frame between a start hole and an end hole (holes' edges, sketch points, or mate
  connectors), on the holes' plane, with its middle hole facing them on the start hole, as far before it as its first
  hole is from its start, and past the end hole as the frame ends as it's sold; a warning when the holes aren't a
  multiple of its hole spacing apart. Holes at (with a three point manipulator) puts its top, middle, or bottom on the
  holes, and Starting offset moves it off them (for spacers). Start offset and End offset, in an Ends group with their
  manipulators, extend its ends (or move them in, with Opposite direction; turned on, each extends its end by the
  frame's pattern of holes), its holes staying on the selected holes and going on into an extended end.
- Trim frame ends has Parts to trim to, as std's Frame does: each part cuts off the end it's nearer (coping it, for a
  round tube), and Trim frame ends is offered on faces and between holes too.
- Its description mentions faces and holes.
- The Custom size's Height is its size up (along X, the sketch's normal for a frame along a sketch's edge) and its Width
  across, where they were the other way around: an existing Custom size frame turns onto its side. They default to
  2 in. and 1 in., a 2x1 standing on a 1 in. face like the table's.
- FTC frames include Swyft's Channel (48x12 mm, 424 mm long), with its bearing, 10-32, goBILDA, and REV holes; its
  keyholes are two overlapping holes.
- Custom sizes from the table choose their Top rows, then their Side rows (2x2's separately too), and each face's rows
  have their own distance: Top row distance and Side row distance replace Distance between rows and 2x1's 2 in. and
  1 in. face row distances. A custom tube's or angle's top or sides can have 0 rows, which hides that face's row
  distance; with neither, it has no holes, which hides the hole parameters too.
- The Custom size adds holes to its top and sides with Add top holes and Add side holes (both on by default), each a
  group with that face's rows and row distance.
- Last Anvil's tube is Aluminum - 7075 (frames have a `material`, Aluminum - 6061 unless their vendor's is another).
- AndyMark's Robits tube has no Wall choice, as it comes in one.
- WCP's 1x1 and 2x2 3/32 in. wall tubes' walls are 3/32 in. (0.09375 in.), as their 2x1's are, rather than 0.093 in.
- Ends cut by trims (or miters) are tagged as frame caps, as an uncut end is, and shown (or colored) with the tied
  holes; they weren't.
- Frame asks no question with one answer: a level with one option is gone (Last Anvil's 2x1 and its wall, REV's
  Angle size, a tube's one wall, ThriftyBot's 2x1). Existing documents' frames still resolve.

## Strings

| String | Where |
| --- | --- |
| Robot frame | feature name |
| Add tube, channel, angle, or extrusion along an edge, on a face, or between holes, or extrude it from a point. `<CREDIT>` | feature description |

### Descriptions and hidden parameters

| Parameter | Description |
| --- | --- |
| Hole start distance (`holeStart`) | The distance from the start of the frame to its first hole. |
| Simplified geometry | Build the frame without its hole pattern or tied-hole display. |
| Show hole centers | Create selectable sketch points for the hole pattern on the stock's drilling faces. |

`customSize` is hidden: editing logic sets it (its "Set By" function, `isCustomSizeFrame`) for the Custom size, and it
shows Width, Height, and the Add top holes and Add side holes groups (each with its face's rows and row distance), in
place of a table size's Top row distance and Side row distance (`tableTopRowSpacing`, `tableSideRowSpacing`).
`noTopHoles` is too (`isNoTopHolesFrame`), for a custom frame with no holes on its top (a table size with 0 top rows, or
the Custom size without Add top holes), and it hides Top row distance; `noSideHoles` likewise (`isNoSideHolesFrame`).
With both, Distance between holes, Hole diameter, and Hole start distance are hidden too. Hole diameter (FRC) is shown, but editing logic sets it to the frame's when the frame changes, and likewise a COTS frame's Hole start distance
to where its holes start as it's sold (unless it's been set).

`finishedLengthFrames` and `reuseIdenticalMembers` are hidden: the first cuts only the holes a member's length needs,
and the second builds members of one length from a prototype. Editing logic turns `finishedLengthFrames` on for new
features. `chainAlignments` is hidden too: it holds each chain's reference edge and its alignment point, which the
chain's own manipulator sets.

### Errors, warnings, and info

| Message | Kind | When | Highlights |
| --- | --- | --- | --- |
| This frame's holes are `<diameter>`, so holes can't be smaller. | error | FRC COTS: Hole diameter is smaller than the frame's holes | `holeDiameter` |
| The walls are too thick for the frame. | error | Custom: two walls are as thick as the frame is wide or high | `customFrame`, `width`, `height`, `wallThickness` |
| The rows of holes don't fit across the frame's faces. | error | Custom: a face's rows (and a hole's diameter) are wider than the face inside its walls | `customFrame`, `width`, `height`, `topRows`, `sideRows`, `topRowSpacing`, `sideRowSpacing`, `tableTopRowSpacing`, `tableSideRowSpacing`, `holeDiameter` |
| Select straight edges to place frame. | error | an edge selected for placement isn't a straight line | `edge` |
| The butt joints leave no length for this frame member. | error | the ends cut away by butt joints leave a member no length | `edge` |

And linear stock's, with `<name>` "frame".

### Properties set

Linear stock's, with the entry's `partName`, e.g. `24 in. 2x1 Tube (WCP, 1/16 in. wall)`; a custom frame's is
`<width>x<height> Tube` or `Angle` `(Custom, <wall> wall)` (for the Custom size, `<Height>x<Width>`), with the wall
from `lengthString` (to 3 places), and it's Medium Gray (`MEDIUM_GRAY`), with no part number or link. Frames are tagged as frames (profile, swept faces, caps).

## How it works

### Execution order

1. **Precondition**: Program; Source (FRC); the Frame group: FRC's, FTC's, or the custom table, and for custom frames
   the Custom size's size and Add top holes and Add side holes groups (by the hidden `customSize`), or a table size's
   row distances (each unless the hidden `noTopHoles` or `noSideHoles`), wall thickness, and hole spacing (unless
   both); Hole diameter (FRC); Hole start distance; linear stock's groups, where Edges to place frame takes any
   number of straight edges, with the hidden chain alignments. Simplified geometry, with Show hole centers, chooses
   whether the frame has its hole pattern and tied holes.
2. **Editing logic** (`robotFrameEditLogic`, then `frameChangeEditLogic`): sets `customSize`
   (`isCustomSizeFrame`: whether it's the Custom size), and `noTopHoles` and `noSideHoles` (`isNoTopHolesFrame` and
   `isNoSideHolesFrame`, with `noRows`: whether its top or sides have no rows, from its entry or the Custom size's Add
   top holes and Add side holes). It turns `finishedLengthFrames` on for a new feature. Then if the program, source, or any of the three frame
   paths changed (or the feature is being created), sets a COTS frame's Hole start distance to where its holes start as it's sold (`tieStart`) unless
   it's been set, and Hole diameter to the frame's (`frameHoleDiameter`: the table's, or 0.196 in. for custom frames), unless it's
   been set larger. Then `stockEditLogic`, with the frame (`getFrame`) and no default offset for edges: between holes, an
   offset turned on extends its end by the frame's pattern of holes.
3. **Body**: `verifyFrame` checks the hole diameter, or the walls and rows, then `getFrame` builds the `Stock`. Away
   from edges, `placeStock` places it once. Along edges, `frameEdgeTangents` and `frameChains` group them into chains,
   `frameButtEnds` and `frameTeeEnds` shorten members where they meet, and `placeStock` places each member with
   `frameChainBuilder`, which uses `buildFrameStock` (or `buildRepeatedFrame` with prototypes) and gives each chain
   after the first its own manipulator. Simplified, `withoutFrameHoles` takes out the stock's rows, and
   `sketchFrameHoleCenters` draws them instead.
4. **Manipulator change**: `robotFrameManipulatorChange`: `stockManipulatorChange` (linear stock's), then each chain's
   manipulator sets that chain's hidden alignment point.

### Functions

| Function | What it does |
| --- | --- |
| `frameTableEntry` | The chosen entry: the custom table's for custom frames, else FRC's or FTC's. |
| `getFrame` | The `Stock`. A COTS frame is its entry, with Hole diameter as its holes' (FTC frames keep the table's) and its rows as `HoleRow`s (`holeRows`). Each row's first hole, and the holes counted for tying (`tieStart`), move along it so the first which counts is Hole start distance from the start. A custom frame is built from its size (`customFrameSize`) and the dialog: walls `wallThickness` thick, and a grid of holes on each face (`gridRows`), the first `holeStart` from the start, with `holeSpacing` between holes along it and the face's row distance between rows across it; holes count for tying every `holeSpacing` from `holeStart`. |
| `customFrameSize` | A custom frame's width, height, angle, rows on each face, and their distances: from its entry, with the distances from the dialog (`tableTopRowSpacing`, `tableSideRowSpacing`), or for the Custom size (`customSize` in its entry), all but the angle from the dialog (`height` as its width and `width` as its height, as Height is up, along X; `topRows` and `topRowSpacing` if `topHoles`, else no rows, and likewise for its sides). |
| `holeRows` | A table entry's rows, as `HoleRow`s. |
| `frameHoleDiameter` | The frame's own hole diameter: the table's, or `CUSTOM_HOLE_DIAMETER` (0.196 in.). |
| `gridRows` | A row of holes along a face: `count` across, centered, `spacing` apart; the first `start` from the start. |
| `verifyFrame` | Above (FRC only). |
| `rowsFit` | Whether `count` rows fit across a face: `(count - 1) * spacing + holeDiameter` is at most its width. |
| `isCustomSizeFrame`, `isNoTopHolesFrame`, `isNoSideHolesFrame` | Set `customSize`, `noTopHoles`, and `noSideHoles` (above). |
| `noRows` | Whether a custom frame's top (or sides) has no rows: a table size's entry has none, or the Custom size doesn't add them. |
| `robotFrameEditLogic` | Above. |
| `frameEdgeTangents`, `frameChains` | Each selected edge's two tangents, and the chains of edges which meet end to end. |
| `closedFrameDirections`, `closedFrameAlignment` | Whether a chain is closed, which way each of its edges runs, and how its alignment point turns when it runs the other way. |
| `frameChainQuery`, `frameChainAlignment` | A chain's edges as one query, and its hidden alignment point (its stored one, or the feature's). |
| `frameJointSection`, `frameSectionRange`, `frameButtEnds`, `frameTeeEnds` | Where each member's ends stop at another member: a corner or tee lets the uninterrupted member through and butts the other against it. |
| `frameChainBuilder` | `placeStock`'s builder for one member: shortens it for its joints, gives its chain a manipulator, then builds it. |
| `buildFrameStock` | `buildCutStock`, or for a finished length off the stock's pattern, a profile and only the hole groups its length needs (`finishedFrameHoleGroups`, `cutFinishedFrameHoles`). |
| `buildRepeatedFrame`, `sketchFinishedFrameSeed` | Members of an identical length, built from a prototype's hole pattern. |
| `sketchFrameHoleCenters`, `withoutFrameHoles` | Simplified geometry's selectable hole centers, and the stock with its rows left out. |
| `frameLocationPredicate` | Linear stock's Position and Trim groups, with any number of edges and the hidden chain alignments. |

### Data flow

A COTS frame's table entry (profile, walls, holes, stock lengths, appearance, part name) is used as is, but for the hole
diameter. A custom frame's entry only has its size and how many rows each face has (the Custom size's, neither);
everything else comes from the dialog. Along an edge in a sketch, X is the sketch's normal, so up for a sketch on the
Top plane: `topRows` go through the walls facing X, which are `height` wide (for 2x1, the 1 in. faces); `sideRows`
through those facing Y, `width` wide (the 2 in. faces): its Top rows and Side rows, from the table or (for the Custom
size) the dialog. Every 2x1, COTS or custom, is 2 in. along X, so it stands on a 1 in. face. The Custom size's Height
is up (along X) and its Width across (along Y), so its top is as wide as its Width; they're 2 in. and 1 in. by default,
a 2x1 like the others.

### Error handling

`verifyFrame` runs before anything is built, so its errors leave nothing behind. Then linear stock's.

### `try`s

None of its own, and no fallbacks.

## Issues found

- A custom frame's part name gives its wall to 3 places, e.g. `0.063 in. wall` for 1/16 in., where COTS frames say
  `1/16 in. wall`.
- A face's row distance is shown when it has one row, where it does nothing.
- A custom frame's hole diameter isn't checked against anything but its rows: holes bigger than the distance between
  holes overlap.
- None of the multi-edge, joint, finished-length, or hole-center geometry has run in Onshape: the chains, the butt and
  tee cuts, the prototypes, and the manipulators' positions are only reasoned out.
- `reuseIdenticalMembers` has no dialog control yet, so it only does anything if a document sets it.
