# Edit parts

## Purpose

Changing the configuration of library parts already in an assembly. Someone
picks a copy of a part in the Onshape window and changes its parameters in the
configuration menu. The edit can widen to every copy configured like the pick.

A library screw is edited in Auto Assembly instead, with the washers and nut on
it, and so is a library rivet, sized to its hole
([auto-assembly.md](./auto-assembly.md)).

It edits copies of one part at a time. It doesn't swap a part for another, and
it doesn't reach copies inside a subassembly, which belong to that
subassembly's tab. Part Studio derives aren't edited.

Onshape's API can't change an instance's configuration
([ONSHAPE.md](../ONSHAPE.md)), so a copy is inserted again where it sits and
the old one deleted. Mates to the old copy go with it.

## Invariants

- An edit changes copies of one part: the pick's.
- A library screw or rivet is never replaced here: Auto Assembly updates it,
  with what's on it.
- Only the parameters changed in the menu are applied. A copy keeps its other
  values.
- A copy whose configuration can't take the changes is never touched.
- The new copies are inserted before the old ones are deleted.
- Copies are compared by `canonicalValues`, never by a configuration key.
- Only top-level instances of the open assembly are edited.

## Decisions

- **Replace, and warn.** Nothing in Onshape's API changes an instance's
  configuration or re-points a mate, so the menu says mates are deleted before
  anything runs.
- **A patch, not a configuration.** Copies picked together can be configured
  differently. Applying only what changed edits them without making them the
  same part.
- **One request, not a job.** The run is three Onshape calls however many
  copies it replaces, so it needs no workflow.
- **Parts placed together are one copy.** A Part Studio of several parts
  inserts an instance of each. Instances sharing a configuration and a
  transform are replaced by one insert.
- **A screw goes to Auto Assembly.** A screw's washers and nut belong with it.
  Auto Assembly already finds them, and replaces the whole stack in its hole.
  A screw is told by its studio's element, as Auto Assembly tells its own
  parts. A rivet goes too: its grip depends on its hole, which Auto Assembly
  measures.
