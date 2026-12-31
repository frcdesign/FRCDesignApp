# Downloads

## Purpose

Someone browsing the library downloads a part as a STEP file, in the
configuration on screen. Outside Onshape — the standalone app — it is the insert
menu's main action. Inside Onshape the part is inserted instead, and the
download is an item in the part's menu.

It is not an insert ([configurations.md](./configurations.md) covers how a
selection is sent to Onshape), though analytics counts both as uses of the part
([analytics.md](./analytics.md)). A hand-modeled part's download is a fresh
export from Onshape every time, and takes signing in. A generated part's is
the STEP file its renderer drew ([generated-parts.md](./generated-parts.md)),
which anyone may download.

## Invariants

- The download is the insert menu's footer button only outside Onshape;
  inside, the footer inserts, and the download is a menu item.
- A hand-modeled part's export runs under the caller's own session, never a
  background one, so Onshape's permissions on the document are the caller's.
- An AI agent's export runs under the session of whoever connected it, who has
  to be an admin of the main library, asked again each time, and to have turned
  that on when they connected it. It ends when they sign out of that
  session, disconnect the agent, or connect it again without it.
- Besides library parts, such an agent exports any assembly from its link, but
  only of a document that opens with no sign-in. The check is made with no
  credentials, so it never reaches the admin's private documents.
- A generated part's stored file comes from the release its manifest names, in
  the version the library loaded. It is served to anyone, signed in or not.
- The export is of the version-pinned tab, at every value of the selection that
  applies, defaults included, since Onshape can export another option for a list
  left out; never a configuration key.
- The status and file routes answer only for a translation of a library
  document.
- A hand-modeled part's file is never stored: a second download is a second
  export.
- Every export Onshape accepts, and every generated part answered, records
  exactly one download, which counts as a use beside the inserts; a refused
  export records nothing. A signed-out download is a use by nobody among the
  users ([analytics.md](./analytics.md)).

## Decisions

- **Signed in, as the caller.** An export under the owner's or an admin's
  session would let anyone download without an Onshape account, but would spend
  that account's API allocation on every anonymous visitor and bypass Onshape's
  own permission check. Asking the caller to sign in keeps every call theirs.
- **Only admins' agents download, for now.** It helps build the library's parts
  in FeatureScript, which then need no export, so it isn't offered to anyone
  else and the skill doesn't mention it. Remove it once they're built. An export spends
  the admin's Onshape allocation, so connecting an agent alone doesn't permit it. The
  session is kept in KV by the key's hash, and losing it only means allowing it
  again. A team's vendor preferences don't change what an agent asked for, since
  it names its file and its answer by what it chose.
- **Streamed through the Worker.** Onshape's external data needs the caller's
  token, which never leaves KV, so the browser can't fetch it directly.
- **No cache, but for generated parts.** Exports are per caller, and caching
  one in R2 would serve it without Onshape's permission check. A shared cache
  is the step to take if anonymous downloads are wanted. A generated part is
  the exception: its geometry comes from robot-code, not a document Onshape
  guards, so its STEP file is built at release and stored at load. It
  downloads at once and spends no API allocation.
- **Anyone downloads a generated part.** Its file needs neither Onshape's
  permission check nor the caller's allocation, and a signed-out browser
  renders what the cache lacks. Only the upload of that render takes a
  signed-in writer ([generated-parts.md](./generated-parts.md#decisions)).
- **Recorded when answered, not when saved.** A generated part's download is
  recorded as the route answers, as an export is once Onshape accepts it. So
  one request records it, and a render that fails afterwards still counts.
