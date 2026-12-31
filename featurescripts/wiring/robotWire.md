# Robot wire

## Summary

Routes one cable between two devices (or ports, or any two mate connectors), straight out of each port and straight
through each zip tie, bending at its minimum bend radius between, and builds it as one part: two conductors side by side for CAN and power, one
for Ethernet, in the wire type's colors, at its gauge, with its mass (see `wiring.md`). Picking a whole device (its
mate connector or model) routes to its closest port of the wire's type that no earlier wire
uses.

## Changelog

Unreleased.

## Strings

Its labels and descriptions are in [robotWire.strings.txt](robotWire.strings.txt), which `fs gen` writes.

### Errors, warnings, and info

| Message | Kind | When | Highlights | Closest std error |
| --- | --- | --- | --- | --- |
| Select a device or port to route from and to. | error | From or To empty | `from` or `to` | none |
| The highlighted `<device>` has no free port for this wire type. | error | a device with none of the wire's type left | `from` or `to`, `wireType`, the device | none |
| The highlighted part or point isn't a device or port. | error | a part or point with no device or port attribute | `from` or `to`, the part | none |
| From and To are the same port. | error | both ends are one port | `from`, `to` | none |
| Wire type doesn't match the highlighted port. | error | a port takes another wire type | `from` or `to`, `wireType` | none |
| Select a mount. | error | an empty mount | the mount | none |
| Selected part is not a zip tie or wire mount. | error | a mount pick without `wiringZipTie` or `wiringMount` | the mount | none |
| `<From, From's tie n or mount n>` and `<mount n, To's tie n or To>` overlap. About `<length>` in. (`<value>` mm) apart would fit. | warning | two mounts, or a mount and a port's lead, take up the same place | `mounts`, every leg that doesn't fit | none |
| Wire loops round between `<From, From's tie n or mount n>` and `<mount n, To's tie n or To>`: too close for the bend radius, or facing the wrong way. About `<length>` in. (`<value>` mm) apart would fit. | warning | a leg turns more than 270° | `mounts`, every leg that doesn't fit | none |
| Wire can't bend between `<From, From's tie n or mount n>` and `<mount n, To's tie n or To>` at the bend radius. About `<length>` in. (`<value>` mm) apart would fit. | warning | no leg joins them | `mounts`, every leg that doesn't fit | none |
| `<From, From's tie n or mount n>` and `<mount n, To's tie n or To>` overlap. About `<length>` in. (`<value>` mm) apart would fit. `<n>` more place is highlighted. / `<From, From's tie n or mount n>` and `<mount n, To's tie n or To>` overlap. About `<length>` in. (`<value>` mm) apart would fit. `<n>` more places are highlighted. | warning | more than one leg doesn't fit; follows any of the three above | `mounts`, every leg that doesn't fit | none |
| Failed to bend the wire along the highlighted path. | error | the route's corners don't hold their bends (not seen) | `mounts`, the path | none |
| Failed to build the wire along the highlighted path: `<error>` | error | an operation building it fails | `from`, `to`, the path | `SWEEP_FAILED`'s kind |
| Wire length `<length>` in. (`<value>` mm), cut length `<length>` in. (`<value>` mm). | info | every leg fits | | none |

## How it works

1. **Editing logic** (`robotWireEditLogic`): when From or To changes to a port, sets Wire type to the port's.
2. **Body**:
   1. The cable (`wireSpec`): its type at Gauge, or Custom size's diameter and bend radius (its mass per length
      scaled to the custom diameter). The ends: each pick's possible ends (`endsOf`), then the closest pair of them
      (`closestEnds`). A port's point is its port (`PortEnd`). A device (`wiringDevice`) gives its ports of the wire's type (`freePorts`), less those in an earlier wire's
      `WireRecord` (`usedPorts`). Any other mate connector is a plain end. Each end (`wireEndOf`) is its frame's
      origin and z axis, with its port's lead, extra length and device lead, or Lead length and none for a plain end. With Override port leads, Lead length replaces every port's lead.
   2. The From port's built-in ties (`PortEnd`'s `ties`), nearest the port first, then each mount (`mountOf`: a zip tie's mount by its key, or the mount's mate connector), and where the wire passes
      through it (`routeMount`): on the part (half a conductor above its mate connector), beside the wires already
      through it (`nextMountOffset`, along the mount's y), running along its x, straight for the zip tie's width. Then the To port's built-in ties,
      nearest the port last. A built-in tie holds the wire at its frame's origin, along its x, flat across its z.
   3. The route (`wireRoute`, in `wireRoute.fs`): straight out of each port for its lead and straight through each
      mount, either way along its run, with a leg between each: a bend at the minimum bend radius, a straight, and a
      bend (the shortest such path, a 3D Dubins curve). Each mount is tried first the way it faces along the route;
      only if a leg there doesn't fit are both ways searched for the shortest route. A leg that overlaps, loops round
      (more than 270°) or can't be joined is a problem, with how far apart its ends are and about how far apart would
      fit; the rest is routed as usual. `routeCorners` turns it into a polyline whose corners hold its bends, and
      `bentPath` measures it.
   4. The route's centerline as edges (`routePath`): `opPolyline` for each straight, a sketch arc for each bend.
   5. Each conductor swept along it from a circle at the start, its faces colored. A round cable is swept a piece at a
      time along the centerline, then joined; a piece that fails is the one highlighted. A pair's conductors each get their own path (`pairConductorPaths`), 0.9 of a diameter apart so they
      overlap: the centerline sampled every 5 mm and every 10° of a bend (`centerlineSamples`), its side-to-side
      direction carried round each bend without twisting, then twisted evenly between mounts so the pair lies flat
      across each mount (the least twist, either conductor first), and fitted with a spline (`opFitSpline`). At the
      start the pair lies along the From end's x axis, or with its first conductor toward the first terminal. At an end
      with terminals, each conductor eases sideways onto its own terminal (`fanToTerminal`), over a length that keeps
      it no tighter than the bend radius (`fanLength`); the farthest terminal's offset at each end is added to the
      length. The two are unioned into one part.
   6. Its `WireRecord`: its length (the path plus both ports' extra lengths), cut length (less both device leads),
      mass, and the ports it ends at. The part's name, color, description, mass and `wiringWire` attribute come from it; each mount's
      `wiringMountedWires` gets this wire.
   7. The path and sketches are deleted.

One `try`, around building the path and conductors: a failure shows the path, unbent (`showPath`), and throws "Failed to build the wire along the highlighted path: `<error>`". A route with problems is built anyway, with a warning naming the first and how many more, and each problem leg drawn and highlighted (its lines then deleted: the highlight stays). Editing logic reads the port's attribute in a `try silent`, as it mustn't throw while the dialog
is filled in.

## Issues found

- After the last mount a pair keeps its twist to the end port, so it may not line up with the port's connector.
- Face colors set before the union are untried: the part may show one color.
