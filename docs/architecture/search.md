# Search

## Purpose

Finds parts in a library by name, group or part number, including the part
number of any indexed configuration, and opens a hit on the configuration it
matched. The index is built on the server and searched entirely in the
browser, so typing never waits on the network.

## Invariants

- The backend and frontend use the same `SEARCH_OPTIONS` and `tokenize`, so a
  term is spelled the same when indexed and when searched.
- The index is rebuilt before the version bump that publishes it.
- The index's url includes the library version, so no cache ever serves an
  index older than the library it describes; nothing invalidates it otherwise.
- Hidden elements are in the index and filtered at search time, so admins can
  search them.

## Decisions

- **Client-side search.** A library's index is small enough to download once per
  version, and searching locally makes every keystroke instant.
- **Words ANDed, readings ORed.** A word like a size has several readings; any
  will do, but a query of several words should narrow, not widen.
- **Records stored with the index.** A part-number hit opens the configuration
  it names without another request.
- **Part names are shown, not searched.** A configuration's name mostly repeats
  its insertable's title with a size, so the title already finds the part, and
  indexing every configuration's name made each search slower for it.
