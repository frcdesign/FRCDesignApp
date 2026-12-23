# Auto Assembly

## Purpose

Assembling parts into an assembly automatically. It does two things:

- **Fasteners**: putting a screw, and a washer and nut where they're wanted,
  in each hole picked in an assembly. Each screw is sized to its hole, and long
  enough to go through everything on its axis. Or a rivet in each hole, its
  grip sized to what it holds together.
- **FeatureScript parts**: putting in the parts robot-code's FeatureScripts
  declared, such as Robot bearing's bearing and Robot bushing's bushing, each
  fastened on the connector its feature made for it. The **Assemble
  FeatureScript parts** button starts it, with nothing picked.

It acts on whatever assembly Onshape launched the app from, under the
caller's own Onshape permissions; the library's access levels have no say over
it.

It inserts only standard fasteners: the lengths and parts the catalog says each
vendor makes. It has no FTC fasteners yet.

Its screws, washers, nuts and rivets are FRCDesign's library fasteners: the same Part
Studios someone inserts from the library's Fasteners group. Each studio's
feature takes flat enums with no conditions, each wired to a configuration
input of the same options, and the configuration's visibility conditions show
only what's made.

The FeatureScripts own everything the catalog says:
`featurescripts/fasteners/fastenerTables.ts` generates the features'
FeatureScript data, the Part Studios' configurations, and the release record
posted with them. The fasteners are a
part set (`[parts.fasteners]`): `fs release fasteners` releases
them into FRCDesign's Fasteners library document, Part Studios and all, not to
its public frontend document. They're generated parts (see
[generated-parts.md](./generated-parts.md)): its release record holds the
catalog, its studios are placed in FRCDesignLib's Fasteners group, and Auto
Assembly reads both (`FastenerSet`; see [releases.md](./releases.md)). The hole scan is the app's own
(`src/backend/features/auto-assembly/hole-scan.fs`), beside the code that
parses its answer.

## Invariants

- A replaced screw's parts are deleted only once its hole has a ready plan,
  and before anything is inserted; a run deletes only top-level instances of
  the fastener studios, on a picked screw's axis within its length, and the
  mates naming them.
- The catalog and studios are the last release's, placed in FRCDesignLib; nothing here edits them, and a run reads
  them once, at its start.
- Only standard fasteners are inserted: a length, nut or washer the catalog says
  its vendor makes.
- A hole's parts are two stacks, each held together by its own mates: a washer
  is fastened to its stack's hole edge, the screw or nut on it to the washer's
  top connector, and without a washer the screw or nut to the hole edge. No mate
  has an offset, and any washer fits. The studios have no Washer input.
- Every ready hole gets its own parts and mates, a hole with a warning
  included; a hole with an error gets none.
- A pick's problem in a run is the one the check marks it with: both come from
  `pickProblems`.
- A check answers no problem while the form is about to follow the picks to
  another screw (`isFollowing`), and records none.
- The form's studio parameters are the studios' own configurations, parsed as
  any configuration is, and a part is inserted with its selection's overrides
  (`studioConfiguration`, through `partStudioInsertOverrides`, never empty,
  which Onshape won't insert a Part Studio from): the client and the Part
  Studio can't disagree on what's offered.
- Every part is in the screw's size.
- A rivet goes in alone: no washer, nut or stop condition goes with it. A
  rivet run updates existing rivets, never screws, and a screw run never
  rivets.
- Every set has a screw, washer and nut studio; the rivet's is there only
  once a release with rivets is loaded, and the form offers rivets only then.
- A scan is keyed by something that never changes, so a cached scan is never
  stale and nothing invalidates it.
- An assembly read for planning is keyed by the assembly tab's own
  microversion, which moves with every tab it depends on, so an edit to a tab
  it references misses too.
- A picks-only index (`IndexScope.PICKS`) may use an earlier edit's
  definition, but only one with every picked occurrence, from which every
  pick gives a circular edge. Anything else reads the assembly afresh.
- A page sends one pick check at a time.
- Between edits to the assembly, checking the same picks again asks Onshape
  only for the workspace's tabs.
- Fasteners are only ever inserted into an assembly in a workspace.
- A declared part is inserted only from a tab the library loaded, at the
  version it loaded last, and only fastened to the connector that declared
  it. Nothing a run does edits a Part Studio.
- A declared part already on its connector, on either side of its hole, is
  never inserted again, so running it twice places nothing the second time.
- A run places only the parts the dialog left ticked, and flips only those
  whose hole has a far side.
- A declared screw is planned by the same planner as a picked hole, so it gets
  only lengths and nuts the catalog says its vendor makes, and none where its
  holes don't fit.
- The plan inserted is the run's own, made in its index step; the client never
  sends one.
- One run at a time in an assembly.
- A write is retried only after a 429, so no part is inserted or mated twice.
- Picks reach only the focused list; a list never holds the same entity twice.
- Onshape decides who may insert: the routes need a session, and every call a
  run makes is under the caller's own session.

## Decisions

- **A rivet is sized by grip, through touching holes only.** A rivet clamps
  what's between its head and its set tail, so the grip has to span the
  stack. A gap would leave the far parts loose, so the stack stops at one,
  where a screw's goes on across it.
- **FeatureScript parts go on their host connectors, with nothing picked.**
  A feature puts a connector carrying its part's declaration on the part it
  cut, so the part goes there with no mates to make. Auto Assembly bodies, the
  simple stand-ins a feature can also draw, are left where they are.
  Swapping one for its part, keeping its mates, is for later
  (robot-code's Auto Assembly design doc).
- **Declared screws go through the hole planner.** A FeatureScript knows
  where a screw seats, but not what's behind it in the assembly. The planner
  does, so "automatic length", a nut out the far side, and none into threads
  come from it as they do for a picked hole. A part placed in the same run, a
  COTS hat, is a stand-in hole of the thickness the hats part set gives.
- **Flipping fastens to the hole's far rim.** A flipped part needs a seat on
  the host's other face, which no FeatureScript declares. The rim's implicit
  connector is one, and fastening to it is what places a fastener's nut, so a
  flip needs nothing from robot-code.
- **A declaration names a tab, not a version.** The run inserts from the
  version the library loaded last, so a library fix reaches every declaration
  without a FeatureScript release.
- **The fastener set is cached by FRCDesignLib's cache version.** It changes
  only when a load changes the library, which bumps that version. So an
  answer is cached forever, and a load reaches the panel as the library's own
  data does, with nothing to invalidate.
- **Stack depth is limited by one stop condition.** All holes, Max length and
  Face each say how far a screw may reach; a gap between parts never stops
  one, since a spacer or an air gap is still fastened through.
- **A screw out the far side reaches flush with its nut.** That engages every
  thread of the nut, a nylock's insert included, so threads past it only add
  length; a 1/4 in. plate with a #10-32 nylock takes a 1/2 in. screw.
- **A click after a highlight keeps the picks.** Onshape can't resume a
  selection, and clicking its window after a highlight deselects everything
  highlighted, which would empty the focused list. Taking a change that
  removes more than one entity at once as that click is a stopgap until
  Onshape offers a way to resume one.
- **A washer's top is a mate connector.** The washer's feature makes one on
  its top face, which the release record names. A screw or nut fastens to it
  directly, so nothing has to find the washer's top edge by scanning its Part
  Studio, which broke mates and cost an Onshape call per configuration.
- **A hole with a screw already is a warning, not an error.** The run leaves
  it alone and fastens the rest of the face, so there's nothing to fix.
- **Picks are checked as they're made, in Onshape.** Whether an edge is a
  hole, and what would fit it, takes the scan and the planner, under the
  caller's session. A check reads through the caches, so it costs one listing
  of the workspace's tabs plus one evaluation per studio with a new pick. Waiting
  1.5 s for the picks to settle, and checking the same picks once, keeps checks
  to about one per pause; the run checks again regardless.
- **Running out of Onshape calls is our bug.** Onshape limits each user per
  endpoint, and running out locks them out of it for about a day. So every
  read is cached by what pins it, and a 429 stops the feature that got it from
  calling until its `Retry-After`, rather than retrying into the lockout.
- **A workspace assembly is pinned by its own tab's microversion.** Onshape
  moves it when a tab it depends on changes ([ONSHAPE.md](../ONSHAPE.md)), so
  it covers the Part Studios it references, and an edit elsewhere in the
  document keeps the cache. The document's current microversion would also be
  safe, but every edit to any tab moves it. The tab listing that gives the
  pin is a documents call, which counts apart from the scarce assembly reads,
  and it gives the studios' microversions in the same call.
- **A screw that misses its hole is inserted, with a warning.** Into threads
  or a blind hole, a screw a little too long or too short still holds, and the
  person running it is the one to judge whether it's good enough; so the
  closest length goes in, and the warning names it and how it misses. Out the
  far side, a screw that can't reach through its nut holds nothing, so a hole
  with none long enough gets no parts, and its error names the longest length.
  A preset length is checked the same way.
- **Replacing is deleting and inserting.** Onshape's API can neither replace
  an instance nor change its configuration, so a replaced screw's stack is
  deleted and its hole fastened as if picked. Anything else that referenced
  the old parts, such as a mate someone added, goes with them.
- **Named for what it does, not for fasteners.** Auto Assembly is the one place
  the app puts parts into an assembly by itself, so other hardware (spacers,
  shafts, bearings) and parts a FeatureScript declares join it, rather than
  each becoming a tool of its own. What is fastener-specific keeps the
  fastener name (`FastenerSet`, `FastenerKind`, the catalog and planner); a
  run, its tasks and its status are `AssemblyJob*` and `AssemblyTask*`.
- **Immutable keys, no webhooks.** A version, a document microversion and a
  tab's microversion each name geometry that can't change, so a scan keyed by
  one is cached for good, and the assembly's own reading says which key is
  current. A Part Studio deriving from another tab of its workspace keeps its
  tab's microversion when only that other tab changes; this is untried in
  Onshape.
- **The panel follows the window's selection.** Onshape reports the whole
  selection each time it changes once the app has sent `applicationInit`, so a
  focused list takes what was added and drops what was deselected, and ignores
  what its own highlights and requests made the window select. A focused list
  also holds a `requestSelection`, which only limits what the Onshape window
  lets be picked, in the form Onshape answers to (array specifiers per level)
  rather than the one it documents. A highlight replaces what the window shows
  selected and cancels any pending request, and a request clears what the
  window shows, so the two can't be up together: leaving a hovered row lights
  the focused list's picks up, and clicking the list limits picks again. Tried
  and dropped: a highlight carrying the filter, in Onshape's documented fields
  for a selection, which doesn't limit picks; and stopping the highlight then
  sending the request again under its own id, which a highlight has already
  cancelled. A list still refuses kinds it doesn't take.
- **Washers are mated to, not offset for.** Mate offsets aren't in Onshape's
  API reference. Fastening a screw or nut to the washer under it puts it at the
  washer's thickness whichever washer was chosen, where moving the mate
  connector by a seat washer would fit only that one.
- **A run, not a request, and no preview.** Indexing a large assembly and
  mating each part takes many Onshape calls, longer than anyone should wait on
  a panel; a workflow keeps going when the panel closes, and its stored status
  says what each hole got. Its plan is the preview.
- **A hidden input is resolved from the catalog.** Onshape keeps a hidden input
  at whatever it last held, and `normalizeSelection` sets it to its default,
  which the vendor may not make; the feature takes the one value made there, and
  so does `settle`. Inserts send only the inputs shown, or at the defaults the
  first (`partStudioInsertOverrides`).
- **No Replicate.** Onshape accepts a Replicate added through the API (200,
  `featureStatus` OK, listed by the features endpoint) but makes no copies,
  and the assembly shows nothing for it, so every hole is inserted and
  fastened alike, as insert and fasten does for each edge.
- **No fallbacks.** Onshape refusing a write fails its step with Onshape's
  message rather than being worked around.
- **One size per run, set from the first hole.** A clearance hole fits more
  than one size, and a hole at 0.201" is both #10's clearance and 1/4-20's tap
  drill, so a per-hole size can guess wrong. Size and head follow the first
  hole picked unless specified, the way Onshape's editing logic fills one
  input from another. The person sees the guess and can change it.
- **A countersink is the Hole feature's.** A hole's countersink is read from
  the attribute its Hole feature puts on the hole's faces, not from where the
  hole starts: a plate past a gap starts below the edge too. Countersinks are
  almost always made with the Hole feature, so one made by hand is no
  countersink here.
- **Holes are scanned as the panel opens.** The first check otherwise waits on
  every Part Studio's scan. Scanning them up front costs one Onshape call per
  Part Studio not yet cached, which the first check would have spent anyway,
  and a reading of the assembly.
- **A later pick warns rather than steers.** A second hole of another size, or
  countersunk differently, picked by accident must not change the screw under
  the first. Picked on purpose, it must still be fastened. So only the first
  hole sets the screw, and a hole that doesn't match it is fastened with a
  warning on its row.
- **Preselection reads the assembly as last read.** Every insert, mate and
  drag moves the assembly tab, so pinning cost a definition read, the scarcest
  count, after every insert. Fastening to a pick needs only which Part Studio
  its part is from, and its mate names the edge, not where it sits. A part
  reconfigured or replaced since can answer from its old Part Studio until a
  pick on it fails to resolve; at worst its mate fails in Onshape.
- **A check holds back what the follow will change.** The first check after
  a pick plans with the screw the form had, and the form only then follows
  the hole's size and countersink. Its errors would show until the next
  check, and count as validation errors no one could have avoided. The
  client says which inputs follow, and the server settles the follow as the
  form does, so the two agree on when to hold back.
- **Checks go one at a time.** A check can take seconds, and overlapping ones
  each evaluate what the other is evaluating. One lockout began with four
  checks running at once.
- **Every scan is sent the picked ids, not a `queries` body.** The lambda is
  wrapped to build its queries from `qTransient`, whose form std documents.
