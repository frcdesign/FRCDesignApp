# Replacing parts

## Purpose

An editor can replace library parts with another part of the same library, such
as fifteen hand-made bolts and nuts with three generated ones. The replaced
parts are hidden, everyone's saved parts move to the replacement where it has
their configuration, and the usage they had stays on the dashboard.

It changes nothing in Onshape. A part already in someone's document keeps
working for as long as its tab and versions exist.

## Invariants

- A part with a `replaced_by_id` is hidden.
- A replacement is in the same library, is visible, and isn't itself replaced
  when it is picked.
- A save moves only to a configuration that is certainly the same part. One
  that is ambiguous, or would lose a typed value, stays.
- A save changed between the plan and the write isn't moved: the write
  compares the stored selection.
- A load or a placement never reads, updates or deletes a replaced part, but for
  its order and folder. So its usage stays in the parts table and the usage
  breakdown.

## Decisions

- **Part number before parameters.** A redesigned part names its options
  differently, and the part number is what both designs share.
- **The vendor isn't compared.** The editor names the pair, and a vendor's part
  numbers aren't found on another vendor's configurations of one part.
- **Leftovers are listed, not guessed.** Moving a save to something close would
  insert the wrong part without saying so.
- **The tab isn't renamed.** The app ignores a replaced part's tab whatever its
  name, so writing to the library's document would gain nothing here.
- **Documents aren't touched.** Swapping parts in people's documents would need
  write access to each, and could break their mates.
- **It isn't tracked.** It is an editor's setting, like hiding, not a use of
  the library.
