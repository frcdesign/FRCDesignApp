# Fields

## Purpose

Lets a robot be posed against what it scores on or climbs. `fields/<season>/` holds each element as an assembly file
([assemblies.md](./assemblies.md)), and robots posed on it.

## Invariants

- **We draw every element ourselves, from sizes measured off FIRST's CAD.** Its files are FIRST's to share, so none goes in
  the repository, the plugin or the app, and neither does a part imported from one.
- What a robot touches is exact: where it is, its size, and what's near it. The rest is only close enough to look right.
- Every part of one is a `gamePiece`, so it's never weighed, ordered or counted as the robot's.
- An element's origin is on the carpet, in the middle of it, with Z up.
- A library robot shown on the field has the elements in its own file, hidden in every pose but that one. A second copy of a robot
  would take the build another 4 GB.
- Where a pose is worked out from a guess, such as where a robot's weight is, whoever is shown it is told so.

## Adding a game

1. Download the season's field STEP file from FIRST's Playing Field page, outside the repository.
2. `assembly import` it. A whole field takes about a minute, and each element is an assembly of its own, by its number in the
   field drawings.
3. `assembly show` that element's file. `boundsMm` is where each of its parts is.
4. Draw it from boxes, cylinders and plates, with a connector on what a robot hangs from or scores on.
   Reuse a truss or anything else an earlier season already has.
5. Pose a robot on it with `assembly hang`, which works out where a hook and the robot's weight put it.
