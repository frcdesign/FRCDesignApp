# Robot chain

Makes #25, #25H, #35, or 8mm (05B, goBILDA's) roller chain around sprockets and idlers: its path goes around each
sprocket's pitch circle (or an idler, with the chain's rollers on it), with lines tangent between them. Simple chains go
around two sprockets, the second as far from the first as the chain's links make it; complex ones go around any
sprockets and idlers where they're selected, and the feature says whether the chain's links fit that path, and how many
would, or moves one of them, along a direction or on a swing arm, for the chain to fit. An inline tensioner (a
turnbuckle or the like, holding a section of the chain straight) can be shown on either run of a simple chain, with how
far the sprockets can turn before it reaches one, and where it is at a target angle. It's one of FRCDesign's tensioners,
declared for Auto Assembly, or a custom length. Robot sprocket makes sprockets where the chain goes.

| File | What it is |
| --- | --- |
| `robotChain.fs` | The feature: its dialog, the sprockets, the chain's body, and its editing logic |
| `chainCommon.fs` | Chain sizes, sprockets' geometry, and the attributes Robot chain and Robot sprocket read of each other's |
| `tensionerProducts.ts` | The tensioners for each chain (generating `tensionerProducts.gen.fs`), from FRCDesign's tensioners part set (`../tensioners/`) |
| `../core/loop.fs` | The path around circles, its length, how far apart two circles are for a path's length, the attribute Robot tensioner reads, and what a selected location is (shared with Robot belt) |
| `../core/loopMove.fs` | Moving a sprocket along a direction or around a pivot, and choosing it (shared with Robot belt) |
| `../core/boundary.fs` | Lines tangent between circles, and arcs around them |
| `../core/startOffset.fs` | The starting offset |
| `../core/location.fs` | A selection's plane: a sketch point's, mate connector's, circle's, or cylinder's (shared with Robot sprocket, belt, and pulley) |

## Changelog

Unreleased.

## Strings

Its labels, descriptions and messages are in [robotChain.strings.txt](robotChain.strings.txt), which `fs gen` writes.

| String | Where |
| --- | --- |
| `<links>` Link `<#25, #25H, #35, or 8mm>` Chain | part name |

Its material is steel, and its appearance steel gray.

### Hidden parameters

Custom tensioner (`isCustomTensioner`), set by editing logic (`isCustomTensionerChosen`): the Tensioner chosen is
Custom, or the chain is 8mm, which none of the set fits. It shows Tensioner length, in place of Show preview.

Move a sprocket to fit's (`core/loopMove.fs`): Selecting moved (`selectingMoved`), while its sprocket's being clicked;
Has moved (`hasMoved`), when one's chosen; and each sprocket's own Moved (`isMoved`), on the one chosen.

Editing logic also sets the shown Location types (see Execution order).

### Errors, warnings, and info

| Message | When | Highlights |
| --- | --- | --- |
| Add the sprockets and idlers the chain goes around. | Complex, no sprockets | `sprockets` |
| Add at least two sprockets. | Complex, one sprocket | `sprockets` |
| Select the sprocket's or idler's center, pitch circle, or Robot sprocket. | Complex, a sprocket's location is empty | its `location` |
| Select sprocket one's center, pitch circle, or Robot sprocket. | Simple, its location is empty (or "sprocket two's") | `sprocketOneLocation` (or two's) |
| The selected sprockets are on the same axis. | Simple, sprocket two's center projects onto sprocket one's | both locations, the selections |
| The `<links>` link chain is too short for its sprockets. | Simple, no distance apart makes the path that long | `links`, the sprockets' pitch circles where they're selected |
| Center to center adjustment is too large, decrease the value. | Simple, no path around the sprockets at their distance with the adjustment | `centerToCenterAdjustment`, the sprockets' pitch circles where they're selected |
| Select a sprocket made by Robot sprocket, or one of its mate connectors. | Robot sprocket, but the selection has no `SprocketAttribute` | its `location`, the selection |
| Select a circle the size of the sprocket's pitch circle. | Pitch circle, but the location isn't a circle | its `location`, the selection |
| The selected pitch circle is too small for the chain. | the pitch circle's diameter is a pitch or less | its `location`, the selection |
| Select a sketch point, mate connector, circle, or cylinder (or set the location type to Robot sprocket). | a center that isn't one | its `location`, the selection |
| Two of the pulleys, sprockets, or circles the path goes around are in the same place. | two sprockets' centers coincide (`core/boundary.fs`) | every sprocket's circle (`sketchCircles`) |
| The path can't go around a pulley, sprocket, or circle inside another. | one sprocket's circle is inside another's (`core/boundary.fs`) | every sprocket's circle (`sketchCircles`) |
| A selected pitch circle isn't the size of a sprocket with a whole number of teeth: it's used as the nearest one. | a pitch circle's radius isn't the nearest whole number of teeth's, within std's length tolerance | those `location`s |
| A selected Robot sprocket is for another type of chain. | its chain's sprockets aren't the chain's (`sameSprockets`: #25's and #25H's are the same) | those `location`s |
| A selected sprocket or idler isn't lined up with the first: the chain goes around where it is in the first one's plane. | a sprocket's plane isn't the first's (or coplanar with it) | those `location`s |
| A sprocket has an odd number of teeth, which few sold sprockets have: check that one's available. | a sprocket's entered Teeth, or its pitch circle's, are odd (not a Robot sprocket's, which Robot sprocket made) | those `teeth` (or the pitch circle's `location`) |
| The `<links>` link chain fits the sprockets. | Complex: the path is the chain's length (to the display's precision); Simple: the sprockets are selected as far apart as the chain makes them (to the display's precision) | |
| The `<links>` link chain is `<distance>` too long for the sprockets: `<closest>` links are closest. Get the distance close, then move a sprocket to fit. | Complex, it isn't (or "too short") | `links` |
| To use this chain, update the part studio so the distance between the sprockets is `<distance>` | Simple, the sprockets aren't selected that far apart: sprocket two is put that far from sprocket one, toward its selection | `sprocketTwoLocation` |
| Click the sprocket to move. | Select sprocket to move was clicked | a point on each sprocket and idler |
| The `<item name>` moves `<move>` as shown to fit the `<name>`.`<note>` | Move a sprocket to fit, Slide (Swing arm: "swings") | an arrow, the swing arm before (orange) and after (green), and the moved sprocket's circle |
| The `<item name>` fits the `<name>`.`<note>` | Move a sprocket to fit, but it needn't move (to the display's strict precision) | |
| Moving the `<item name>` that way doesn't make the `<name>` fit: try another direction, or another `<name>`. | Slide, no fit along the direction | `moveDirection`, it, every sprocket's circle |
| Swinging the `<item name>` around the pivot doesn't make the `<name>` fit: try another pivot, or another `<name>`. | Swing arm, no fit within half a turn either way | `movePivot`, it, every sprocket's circle |
| Select a direction to move it in. | Slide, with no direction | `moveDirection` |
| Select an edge, axis, or face to move it along (or a face to move it out of). | no direction can be found from it | `moveDirection`, it |
| The direction can't be across the belt or chain: it has to move in its plane. | the direction is the chain's plane's normal | `moveDirection`, it |
| Select what the swing arm turns around. | Swing arm, with no pivot | `movePivot` |
| Select a point, mate connector, circle, or cylinder for the pivot. | the pivot isn't one | `movePivot`, it |
| The pivot can't be at the center of what it moves. | the pivot's where the sprocket is | `movePivot`, it |
| The tensioner is `<distance>` longer than the chain between the sprockets. | Inline tensioner, longer than its run's line | `tensioner25` or `tensioner35` (or a custom one's `tensionerLength`), the tensioner in red |
| The tensioner reaches a sprocket after sprocket one turns `<angle>`, short of the target angle. | Show target angle, and the target's travel is past the farthest (or "sprocket two", as Target sprocket) | `targetAngle`, the tensioner there in red |
| The tensioner can travel `<distance>` before it reaches a sprocket: `<angle>` of sprocket one, `<angle>` of sprocket two. | Inline tensioner, otherwise | the tensioner (blue), at its farthest (orange, with each sprocket's angle's arc), and at the target angle (green) |

The tensioner's info ends with "FRCDesign's library doesn't have this tensioner yet, so it isn't declared for Auto
Assembly." until its part set is released. The chain's length messages, Simple's distance, and Move a sprocket to
fit's info, end with "An odd number of links needs an offset link." for an odd number of links. `<angle>` is in degrees,
to a tenth. The `<item name>` is "sprocket" and the `<name>` "chain", and `<move>` a distance, or a swing arm's angle in
degrees, to a hundredth. `<note>` is that ending.

Simple's distance has no period after it, as Robot belt's hasn't, to copy it.

Each warning and the info are reported where they come up. Of several, the last of the most severe shows (see the
style guide's "An id has one status at a time"): the length's (or the distance's) warning, if it's off, over the
sprockets' warnings, and any warning over the info. The inline tensioner's info or warning is reported last, so it
replaces the chain's info that it fits (its own warnings replace any other warning); a chain that doesn't fit still
shows its warning over the tensioner's info.

## How it works

### Execution order

1. **Precondition**: Chain mode; Simple: Sprocket one location type, Sprocket one location, and (for a center) Sprocket
   one teeth, and the same for sprocket two; Complex: Sprockets (each: Location type, Location, then (but for a Robot
   sprocket) Type, and Teeth or Idler diameter, and Chain side); the starting offset, Chain type, Links, Select closest
   links, Inline tensioner (Simple: Tensioner, from the chain's own table, with Show preview, or Tensioner length for a
   custom one; Other chain run, Opposite end, and Show target angle, with its Target sprocket and Target angle), Move a
   sprocket to fit (Complex: Select sprocket to move, Don't move a sprocket, and once one's chosen, Movement type, with
   its Direction or Pivot), Add mate connectors, and Center to center adjustment (Simple) or Chain fit adjustment
   (Complex).
2. **Editing logic** (`robotChainEditLogic`):
   1. Custom tensioner is set from the Tensioner chosen.
   2. Select sprocket to move and Don't move a sprocket start and stop choosing one, and one that's been deleted moves no
      more (`selectMovedEditLogic`).
   3. For each sprocket (Simple's two, or Complex's items) whose location is new or changed (`selectionChanged`, or
      `areQueriesEquivalent` for Simple's), `locationKind` sets its Location type: Robot sprocket for a part or mate
      connector with a `SprocketAttribute`, Pitch circle for a circle the size of a sprocket with a whole number of
      teeth (`pitchCircleTeeth`, within 0.01), and Center for anything else.
   4. Select closest links sets Links to `closestLinks` of `selectedPathLength`: the path's length around the
      sprockets where they're selected, less the fit adjustment (Complex), or around Simple's two at their selected
      distance less the center to center adjustment. The even number nearest it, as chain is joined with a master
      link.
3. **Body**:
   1. `sprocketChoices` gathers what's chosen for each sprocket: Complex's items, or Simple's two (sprockets, inside
      the chain, with no identity, so changing what's selected doesn't change what the chain's faces are). Then
      `readSprockets` finds each one's plane and teeth: a Robot sprocket's from its attribute, a center's
      (`selectionPlane`: a circle's, a point's or mate connector's, or a cylinder's, at its middle) with its Teeth,
      or a pitch circle's, from its size, and its `ChainFaceAttribute` (its chain type, and teeth or idler radius).
      The chain's plane is the first's, with the starting offset. Each becomes a `BoundaryCircle` (`sprocketCircle`):
      a sprocket's pitch circle (radius `pitch / (2 sin(180° / teeth))`), or an idler's radius plus the chain's
      roller's, flipped when the chain's outside it.
      - Complex (`getSprockets`): each at its center projected onto the chain's plane. The path should be the chain's
        length (links times pitch) plus the fit adjustment.
      - Simple (`getSimpleSprockets`): sprocket two's center, projected onto the chain's plane, gives the direction
        from sprocket one. `twoCircleDistance` (`core/loop.fs`) finds the distance apart, nearest the selected one,
        at which the path around them is the chain's length (bisecting, by `nearestRoot`), plus the center to center
        adjustment. If the selected distance is that, to the display's precision, sprocket two's where it's selected;
        otherwise it's that far from sprocket one, toward its selection. The path should be its length at that
        distance (`tryTwoCircleLength`).

      Pitch circles of a fraction of teeth, Robot sprockets for another chain's sprockets, sprockets not in the
      first's plane, and odd entered teeth (or pitch circles of them) are reported as warnings
      (`reportSprocketWarnings`). Odd tooth sprockets work, but few are sold.
   2. Complex, while its sprocket to move is being chosen: a point manipulator on each. Once it is, `moveToFit`
      (`core/loopMove.fs`) moves its circle to where the path is its length, nearest where it's selected: along
      Direction (`slideMove`), or around Pivot (`swingMove`, up to half a turn either way), by `nearestRoot`. The rest
      of the feature uses it there.
   3. `sketchLoop` (`core/loop.fs`) sketches the path, around the sprockets in the order they're listed.
   4. Complex: a flip manipulator on each arc swaps its sprocket's chain side (but not while the sprocket to move is
      being chosen); `reportLength` compares the chain's length (links times pitch, plus the fit adjustment) with the
      path's (`loopLength`), as info or a warning, unless one's moved to fit.
      Simple: `reportSimpleFit` reports whether the sprockets were selected as far apart as the chain makes them, as
      info, or a warning of the distance.
   5. Simple, with Inline tensioner (`showInlineTensioner`): `chosenTensioner` gives its ends along the chain, from its
      connector, and how far it goes across it, by its pieces, or by a custom one's length. `tensionerRun` finds its
      run, the line of the path from sprocket one to sprocket two (or back, with Other chain run), its end of it (the
      start, or the end with Opposite end), and how far it can travel along it: the run's length less its own. As it
      travels, the chain moves that far around each sprocket, turning it by the travel over its pitch radius
      (`chainTravelAngle`), one way or the other (`tensionerTurnDirection`). It's shown with debug lines, as a box as
      big as it is, or for a custom one, twice as tall as the chain's plates (`showChainBox`): where it is (blue), at
      its farthest (orange, with an arc around each sprocket from toward the tensioner, as far as it turns, at most once
      around), and with Show target angle, where it is once Target sprocket's turned the target angle (green, with a
      spoke on the arc; red, and a warning, past its farthest). A flip manipulator at it, along the run, moves it to the
      run's other end (Opposite end).
   6. `createChain` thickens the path by the plates' height (half to each side) and extrudes it as wide as the chain,
      both ways from its plane: the chain's envelope, not its links. Its curved faces around each sprocket (tracked
      from the path's arcs) get that sprocket's `ChainFaceAttribute`, for Robot sprocket.
   7. `LOOP_ATTRIBUTE` is set on it (its plane, circles, and the length its path should be, for Robot tensioner),
      its properties, and a mate connector at each sprocket's center (with its `ChainFaceAttribute` too).
   8. A tensioner from the set, if it fits its run, is declared for Auto Assembly (`declareTensioner`) by a mate
      connector on the chain, `<featureId>.tensioner`: where the tensioner's own is, at its end of the run, with X along
      the chain and Z out of its plane. Until the set is released, nothing is declared. Show preview draws a box for
      each of its pieces.
4. **Manipulator change** (`robotChainManipulatorChange`): the inline tensioner's flip manipulator sets Opposite end;
   otherwise, the chain side flip manipulators, and the point of the sprocket to move (Complex's), and the starting
   offset's.

The path goes around pitch circles, as chain length formulas do: a chain on a sprocket is really a polygon of its
links, a little shorter than the arc it wraps (about 1% at 12 teeth, and less on bigger sprockets).

### `try`s

| Where | What it guards | When it fails |
| --- | --- | --- |
| `robotChainEditLogic` (`try silent`) | Finding the sprockets and the path's length (`selectedPathLength`) | A guard: with sprockets missing or wrong, Links is left as it is. |
| The body's `sketchLoop` (`try`) | Sketching the path around the sprockets | Its error again, showing every sprocket's circle, as there's no path to show. |
| `tryLoopLength` (`core/loop.fs`, `try silent`), through `twoCircleDistance` and `tryTwoCircleLength` | The path's length around two circles | There's no path (like a circle inside another): `undefined`, which `nearestRoot` stops at, and which Simple reports as an error. |

## Issues found

- Untested in Onshape: nothing here has run yet.
- The chain is modeled as its envelope, not its links.
- The icon is the generic robot icon.
- The chain runs straight through the inline tensioner, and Links counts the ones it takes the place of.
- A tensioner has the one length its part is modeled at, not its range.
- A custom tensioner's default length (2 in., 50 mm) is a guess, not a product's. It's shown as a box twice as tall as the
  chain's plates, not its real shape.
- A tensioner runs to a sprocket's tangent point, where its real ends, wider than the chain, may reach the sprocket's
  teeth a little before.
- The tensioners set gives no sizes for 8mm chain, as FRC's vendors sell none.
