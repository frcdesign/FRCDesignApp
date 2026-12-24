# Insert and fasten

## Purpose

Inserting a part into an assembly can also mate it in place: a fasten mate from
the part's own mate connector either to nothing yet, for the user to finish in
the mate dialog, or to circular edges picked in the Onshape window, with an
instance of the part on each. The picks are circular edges, or faces whose every
hole is fastened to, less edges to exclude; they can be made from the navbar before
a quick insert or in the insert menu, and work the way Auto Assembly's do,
sharing its selection store, query list and hole scan
([auto-assembly.md](./auto-assembly.md)). Part studios derive instead and are
not fastened.

## Invariants

- A request records once, an insert per instance it placed, with `fasten` true
  only once every mate is built and `preselected` when fastened to picks.
- Picks are read before anything is inserted, so picks with no circular edge
  insert nothing.
- Each picked or found edge gets its own instance and mate.
- While an assembly's library page is open, exactly one query list of the
  fasten picks is mounted: the insert menu's when one is open, else the
  context bar's.
- The insert menu shows which way it will fasten, and in Edges or Faces inserts
  nothing until something is picked. A pick there turns on Edges; only a person
  turns on Faces, which fastens to every hole of a face.
- Mates and inserts are added one at a time: Onshape rejects a feature-list edit
  that races another.

## Decisions

- **The insert location's button answers from the last read.** Asking again
  on focus read the assembly after nearly every insert, since each one moves
  it, only to learn whether the marker was deleted. An insert that lands on
  the marker reads the assembly anyway, so a deleted one is found there.
  The last read before adding a marker lacks it, so adding one drops that
  read. Kept, the next ask answered no marker, and inserts landed at the origin.
- **No Replicate.** Onshape accepts a Replicate added through the API (200,
  `featureStatus` OK, listed by the features endpoint) but makes no copies,
  and the assembly shows nothing for it. Each edge gets its own instance and
  mate instead.
- **No fallbacks.** Onshape refusing a mate, or any other write, is an error
  the user sees, not something worked around with other features.
- **Radii from the scan.** Onshape's selection messages carry no geometry, so
  the circular edges and their radii come from Auto Assembly's hole scan, which also
  turns a face into its holes.
- **Implicit connector ids.** A mate names its implicit connector by a
  placeholder id that Onshape replaces on creation, which is undocumented but
  is how Onshape itself stores a mate to an inferred point. It's unconfirmed
  in Onshape; insert and fasten and Auto Assembly both build their mates with
  `fastenMateToCircularEdge`, so they work or fail together.
