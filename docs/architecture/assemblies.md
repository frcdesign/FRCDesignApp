# Assemblies

## Purpose

Lets a team and its AI agent design a robot from the library's generated parts,
as a text file on their own computer, in a repository or hosted in Aster
([aster.md](./aster.md)). The parts command
([agent-plugin.md](./agent-plugin.md)) checks it, draws it, and shows it in a
viewer. `skill/src/assembly/` holds the file format and checks,
`src/frontend/features/assemblies/` the viewer, and
`src/frontend/assembly-viewer/` the page the command serves.

## Invariants

- The file is the whole design: nothing about it is kept anywhere else. The
  viewer writes comments, in the folder beside it, and never the design.
- `format` is 1. A file saved today must load, and mean the same, in every later
  version: add fields, and give a changed meaning a new `format`.
- A field, name or choice it doesn't know is an error, never ignored.
- A formula gives the same number everywhere, worked out as the file is read (`sizes.ts`). Nothing after that knows it was one,
  and no command writes a number over it.
- A size is written in one file. Others take it from there, so a file is always one shape, whatever it's in.
- A matched hole (`match.ts`) is worked out as the file is loaded, from where parts start, before its plate is made. After that it's a
  hole like any other. A plate's other holes never wait for it, so what it matches can be on them.
- Every length inside is in millimeters. Meters are only in what's drawn, as the
  generated parts' meshes are.
- A check that can't tell says nothing, except that a missing mass is always
  named: a wrong finding sends an agent off to break a good design.
- A finding's `message` and `fix` are for people, in plain words. What to change
  in the file is in `inFile`, which only an agent gets, so it names the field.
- A robot's origin is the middle of its frame, on the floor, with its front toward
  -Y. The viewer's cube, origin and limits rely on it.
- Season limits are in the file, never in the code. What a team can make is in
  its `frcdesign.json`, and anything unusual is refused until it's there.
- What a file accepts for when it's `alone` still counts in every assembly
  it's in: a screw that threads into nothing there is a real one.
- A team can add checks, copy and change ours that are scripts, and turn any off, but
  only with a reason, which is shown with what it finds or in the list of those off.
- A check that's a script runs in a sandbox with nothing to reach but the assembly:
  no files, network or Node. One that fails is a finding, and stops no other. A query an
  agent writes (`query.ts`) runs in the same one, and so has no more to reach than a check.
- What a script can read is public, as what it says of itself is. Add to it, but keep
  what's there working. To change something, put what to use instead in
  `skill/checks/retired.json`: scripts using it still work, and an agent is told how to
  update them. Take it out no sooner than the season after. A changed meaning is a new
  `api`, with `skill/checks/setup.js` still giving old scripts the old one.
- A check's id is in teams' files, so it's retired the same way, never renamed.
- A script's misspelled field is an error, since the check would only find nothing.
- A consideration is only accepted with its `state`, so a reason lasts no longer
  than the parts it was about.
- The local viewer listens on this computer alone, and answers only requests made
  to it by that name, so no website can read a team's design. It saves only what
  its own page sends.
- An agent never resolves a question, an idea or a proposal a person wrote, wherever
  it's kept. Whoever asked decides if they understand, or what to do.
- One module, `motion.ts`, says where everything goes as it moves. The checks and the
  viewer both use it, so a part is dragged to where its pose would be checked.
- An import says what it isn't sure of. A library part that only roughly fits is named in the answer, and so is a shape that
  can't be read, which is a box, and one left out.
- A part or assembly that's in a STEP file many times is in it once, and is one file when it's imported.
  Importing the same export again gives the same file names, since other things refer to an assembly by its own.
- A view of some of a robot, such as its rigging, is worked out from what its file says, and never set up for one robot. One
  with nothing to show isn't offered.
- What turns with a motor comes only from `power.ts`, which the checks use too, so what's seen turning is what they count.
  A gear or an idler never moves a pose: what a pose moves turns its gears.
- Real time is only for one movement whose motors, gearing and springs are all known, by the same sums as `assembly ratio`.
  Where anything is missing the viewer says so, and never shows a guess.
- Dragging never changes the file. What was dragged goes only into comments.
- The viewer takes an `AssemblyScene` and the assemblies that can be opened, and
  asks for nothing itself, so that the app can host it.
- The viewer hosted in the app ([aster.md](./aster.md)) requires signing in to
  Onshape. The local one works without, and may only offer it.

## Decisions

- **Comments are a file each, beside the design.** Two people commenting
  at once don't conflict, and they reach teammates and agents as the design does.
- **How to answer a comment is said with the comment**, by its type, since an
  agent reads the skill long before.
- **Picking an option only starts a reply.** Whoever picks it says why, which is
  where they learn something.
- **Listening is a command that ends.** An agent only sees what a command says
  once it's done, and most are woken by one ending. What waits for an agent is any
  open comment the team wrote on last, so nothing is lost while none listens.
- **People pick a comment's parts, and a drawing doesn't.** What's under a drawing
  goes to the agent apart, as `drawnOn`, since a stroke crosses parts nobody
  meant.
- **A mockup is an ordinary entry that isn't designed yet.** It keeps its name and
  connectors when a real part takes over, so what's on it stays put.
- **A person says what's block CAD** (`stage`), as it can't be told from the parts: a block robot has whole swerves in it, and
  one that's nearly done still has a block or two. Each mechanism moves on by itself. An assembly that doesn't say is at the
  stage of all that it's in, looked up in its folder, so its own page and `check` say what the robot's do.
- **What waits in block CAD still runs, and is left out at the end**, so a part's own problem never shows up as another check's.
  What's about a detailed part and a block waits for both. The report says what's block CAD, so nothing found is never taken
  for nothing wrong.
- **Gears, belts and lightening are plain functions** in
  `featurescripts/operations/`, which a file's fields call. The features people
  use have dialogs, queries and defaults an agent would have to guess at.
- **A model is shown before it's checked.** Checking a whole robot takes seconds,
  so it's a request of its own, and runs in a thread of its own to leave the
  server free to open another assembly meanwhile.
- **It looks and moves as CAD does.** It fills the window, with an instance tree
  on the left, or over the drawing on a phone held upright, and its mouse controls
  are Onshape's unless someone picks another program's.
- **A phone held upright shows the drawing or one list, never both**, as half a screen is too little for either. What's picked
  from a list, but not a view that's opened in one, goes back to the drawing, unless there's more to read under it. Which list is open is in the url, so that going
  back closes it.
- **Views are one of the sidebar's lists.** One rail picks what's listed, so nothing about views is over the robot. The view
  open under Views is what's drawn, and stays drawn in the other lists until it's closed or everything is shown.
- **A view opens still**, and moves once someone presses play. Nothing plays outside one, so that opening a robot is only
  looking at it.
- **Nothing plays for more than ten seconds one way** at its usual speed, however many poses it goes through.
- **Highlight holds for every view.** It's what's picked out in color. What's faint around it stays so.
- **What's hidden can be drawn as ghosts**, which nothing picks, measures or fits, so it's still hidden in every other way.
- **Plate review is for fixing plates**, so it's a list of its own and not a view. It goes through pocketed plates first,
  since those are what a generator can get wrong, and each comment asks for a change.
- **A click picks a part, where CAD picks a face.** People look at parts and comment on them here, and build elsewhere.
  Edges and faces are a switch away. Picking opens nothing in the instance list, which someone may have arranged.
- **A hole's or pocket's wall is one face**, all the way around, since CAD splits it into a face for each side and corner. A
  click where a part is looked through means the hole there. `tagged-geometry.ts` finds both from the part's triangles.
- **People measure edges, faces and parts, never points.** A click can't land on an exact point. A round hole is measured as
  the circle it's made as, since its drawn sides cut the corner.
- **A sub-assembly is isolated in place**, so it's seen where it is on the robot.
  Only the list of files opens one by itself, for its own origin, poses, limits
  and checks.
- **A truss's ribs are searched for, not trained.** A search tries ribs for the layout that's stiffest between holes, for
  pockets of a fair size, so each rib has a reason a student can be told. What it's compared by is a frame pinned at its
  joints, which leads to triangles. It isn't a strength check.
- **A truss's ribs end at holes.** One ends at a made-up point along an edge only where no hole is near, or back and forth
  along a narrow arm, and never in open plate, even where that would be stiffer.
- **A plate is drawn as a person draws one**: its holes, a circle around each, then lines that touch them. Arcs in place of
  lines are an optional last step, so nothing adds them unless asked. `assembly plate` answers with each step, for a student to follow.
- **A plate follows what it's bolted to**: a circle the size of a motor, and a rectangle the width of a box tube, flush by default
  so that the edge shows when it's on straight. Both are part of its outline, so its lines and arcs are drawn to them, and never into a tube.
- **Corners are round unless the file says otherwise**, each as much as fits, since a person forgets to and a bit can't cut a
  sharp one. It's worked out as the file is read and isn't written to it. Prints, mockups and game pieces stay as written, as
  blocks often have to fit into something square. A plate traced from a team's CAD says `"corner": 0`, to stay as they made it.
- **Screws in a ring around a hole count as one round thing**, for the plate's edge and its pockets, with no ribs from screw to
  screw. Pocket sides go around single screws, and aren't straightened: that filled in around groups of holes.
- **Rib sizes and advice on plates come from teams' own plates**, in the library robots. Change them by measuring more of those.
- **A plate that's the same on both sides gets pockets that are**, and a left plate gets its right one's. The search
  starts from one way around, so neither depends on which hand it is. Only a long arm's ribs, which go back and forth, don't match.
- **A tight outline doesn't look at what's around the plate**, only at its holes, so the same plate is the same shape
  wherever it's used.
- **A file, not a program.** An agent and a person both edit it, a diff reads as
  the change to the robot, and it can be opened without running anyone's code. Checking
  it does run its team's checks.
- **Sizes are numbers with names, not a model that solves itself.** There are no constraints or history: formulas and mounting are
  enough to change a mechanism's size, and a student can read both. What no longer fits after is for the checks to say, and a person to
  decide.
- **A size is tried before it's saved.** Not everything can follow one, so the viewer builds the robot with it and lists what that
  breaks. Then a person saves it as it is, or leaves it for an AI to finish.
- **A shaft is spaced by its gears in a direction someone chose.** Only the distance follows the teeth, or a belt's length: two
  distances at most, since a third would need a solver, and then one change could move anything.
- **A length reaches one part that's already placed.** It's worked out once, from where the robot starts, so nothing that holds the other
  part can depend on it. A bought part is the longest sold that goes in, and what's left is for a person to deal with.
- **A screw picks its length from what's sold, by what it goes through in its own file.** A screw is the same length wherever its file is
  used, so one into another mechanism has its length written. Why none fits is a problem for a person, never a made-up length.
- **A hole is asked for, never cut by what goes through it.** A plate says which holes it matches, so it can be read by itself, and
  taking a screw out never closes one.
- **An assembly takes a size, and is never given one.** Set from outside, one file would be several shapes, and comments, names and
  built parts all go by the file.
- **Teams write checks in JavaScript, not settings.** A list of limits would never have
  the one a team needs, and they'd copy this repository to add it.
- **Ours run as theirs do**, those that are scripts, so what a team can read is enough
  for a real check, and a copy finds what ours did. The rest are in the command until
  they're moved. Fasteners and overlaps settle each other's pairs, so they stay there.
- **Turned off, a check never ran.** Some checks wait for others, as pockets do for a
  plate's size, so what's off is left out as it's found, not at the end.
- **Parts are sorted by how a team gets them, not by shape**: bought, cut from
  stock, plate, print or other. Cut stock is apart since it's both ordered and
  made. A bought part that's changed stays bought, marked `modified`, so it's
  still ordered.
- **What makes a robot last is a check, not a line in the skill.** An agent acts on
  a finding about its own parts, and skims advice it read earlier. The skill says
  how the file and the commands work.
- **A finding is fixed for them only where it has one clear answer**: a corner, a
  hole's or screw's size, a circle around a hub. Its `changes` say what to set,
  `assembly fix` checks again after, and it puts back any that didn't settle
  it or made a new problem. What needs judgment is left to a person.
- **Guidance is apart from problems.** What's a matter of judgment is a
  consideration, worded "Consider", in a list of its own, so nobody has to find
  what's broken among it. The finding stays a sentence; what to weigh is in its
  guide (`guides.ts`), which can be longer.
- **Articles hold the advice, and checks only measure.** An article (`articles/`, found by itself)
  talks through every way to do something, what each costs, and robots that did it,
  whether or not a check complains. A finding about it says what was measured,
  quotes it and links to its section, and lists no fixes of its own. A finding with
  one right answer keeps its fix and has no article. What's true of any robot is kept
  apart from what one robot did. Articles are taking the place of guides.
- **What to do and what not to is never told by a part's color.** An article's `rules`, and an example's
  `verdict`, are framed with a word and an icon, and the good and the bad are an example each.
- **An article is JSON, and the newest version wins.** Each is `articles/<id>.json`, whose id is a topic's or a library robot's,
  so the command has it offline. Admins and their agents publish newer versions in the
  app, which are read as long as their number is higher than the file's. Before editing
  a file, bring the published version into it (`read_article` with `isForEditing`) and
  raise its `version`, or the edit isn't shown, or hides theirs. The command only knows
  the file's.
- **A topic's or section's id never goes away.** Checks, comments and links name them, so
  publishing refuses to remove a section of Aster's own.
- **Articles are commented on as a robot is.** All of them are one thing, `articles`, whose
  files are `topic#section`, so an agent hears and answers their comments with the same
  tools. Only the main library's admins can, but for a team's own.
- **A robot's own article is about that robot only**: its layout, what stands out and what its
  team said they learned. What's true of any robot goes in a topic's.
- **A team's own article is read by its members alone.** They're kept beside Aster's own in
  `article_versions`, by an id that is never a topic, so whatever lists Aster's own skips
  every id that isn't one. Any member changes one, as a change can be undone; whoever added
  it or a team admin deletes it. Its sections can go, since no check names them. Each is
  commented on by itself, under its own id.
- **An example is drawn live**, never from a picture, so every one looks the same.
- **An example has the robot viewer's own controls**: its mouse settings, its menu and its picking, over the model so that nothing
  around it moves. Two things differ, as it's in a page: the left button turns it, and the wheel scrolls the page until
  somebody presses on the model, then zooms until the pointer leaves it.
- **An example holds still until somebody plays it**, and opens already turned and fitted, as models that move while a page is
  scrolled are hard to follow. Viewers in a page hand on one WebGL renderer, as starting another stops the scrolling.
  It shows what it's about, what that holds (`held`, which can be hidden) and what's
  behind it (`around`, or `faint` for what would hide it), and the camera fits only the first two.
  On a robot, the rest of its mechanism is drawn as it is where that isn't in the way, unless it's shown alone (`isAlone`).
  Which parts touch is measured as the wiki's robots are built (`touching`), as boxes can't tell. A belt or chain brings
  all its pulleys, a joint brings its hardware, and what touches nothing drawn is see-through.
  What holds a part, its screws and what it's mounted on are around it. Each can also be seen on
  the rest of its robot, see-through or as it's drawn. See-through, only what's near shows (`ghostsWithin`), measured between boxes,
  so that a part is never left out for being further than it is. It holds still unless a movement is the
  point, and then plays only that one (`moves`).
  Where it picks out parts of several sorts, `labels` gives each sort a color, named above it.
- **Checks slide and reach, rather than look for known hardware.** A shaft is
  held if something stops it, and a fastener can be reached if a tool's shape
  fits, whatever is around them.
- **A sub-assembly is an order of assembly.** It's built by itself first, so what
  is outside it can only be in the way of a repair. Bumpers never are: they come
  off for any work on the robot.
- **Parts mount on connectors.** Moving a part moves what's on it, and an agent
  gets far fewer positions wrong.
- **Overlaps compare meshes shrunk a little.** brepkit's own intersection fails
  on solids that touch, which bolted parts always do.
- **Parts move one joint at a time, not by a mate solver.** Every part that moves
  says so, on what it's mounted on, so where it goes is worked out directly, and
  a drag can't pull anything apart. A drag moves the nearest joint, and a picked
  part has a handle for each.
- **A continuous elevator's stages take turns**, up from the inside out and down the other way, whichever is dragged, played or
  looked at on the way to a pose. What one is comes from its cord (`liftsOf`): stacked slides it goes through, with nothing
  that ties them. A pose can still be out of order, as friction can put a real one there.
- **A loop is one linkage, with two parts solved for.** That's enough for a four
  bar or a slider crank. It's followed from the start in small steps and stops
  where it lines up, since past there it could go either way.
- **An energy chain is laid out, not simulated**: straight, half a turn, and
  straight, between ends that slide past each other. One that twists or goes to
  an arm isn't drawn.
- **A wire is routed by its own FeatureScript router** (`featurescripts/wiring/wireRoute.fs`),
  which bends it no tighter than its gauge allows. A wire may bend over the edge of what it's tied to, but never passes through it.
- **A tie holds a wire, but doesn't point it.** Between ties a wire lies in the widest
  bends there's room for, as a real one does, so `cables.ts` works out which way it runs
  through each tie from where it comes from and goes. In a tie through two holes it leans
  only as far as they leave room. Only holes, ties on walls, and ties
  beside moving parts keep the way they're given.
- **What a wire path adds is worked out each time it's read, and never written down.** A person draws where wires run
  together, in `wirePaths`. Their ties, how wide those are and which way each wire goes follow (`wire-paths.ts`), so plugging
  a motor in elsewhere moves its wire. Ties named by hand and a wire's own `through` win over that. A finding
  someone accepted doesn't ask again because these ties moved.
- **A wire is cut where it goes from one moving part to another.** Each stretch is
  routed once, at the start, and moves with what it's tied to. Between two it's a
  loop of one length, the longest it needs in any pose or at any limit, drawn as a
  curve rather than simulated. Loops are left out of overlaps, since where one hangs
  isn't known. A wire in an energy chain is drawn in the links, which bend it.
- **Wires join between assemblies at loose joints**, named by the wire that
  ends in one, so each side is wired and checked alone, the way a team builds a
  mechanism before it goes on the robot. A joint isn't a part, and nothing
  holds it but its wires' ties. Its connector is: a half on each side, built in
  FeatureScript, or a STEP model exported from FRCDesignLib and kept in
  `skill/models/` where FeatureScript doesn't build it.
- **A rope is many copies of one short piece**, each placed and stretched along X (`rope-path.ts`), so the viewer can draw it
  again as it moves with no geometry kernel. Its pieces share its id. Frames can therefore have an X that isn't a unit long. A
  STEP file can't stretch a part, so an export builds the rope whole.
- **A path someone draws in the viewer is a comment, and changes nothing by itself.** It's sent as `wirePaths` has one, for
  an agent or a person to put in the file, so the file stays the only place a robot is from. An imported plate takes paths
  too, and is never drilled for them: its ties go around its ribs.
- **The connections diagram is worked out from the wires**, and never drawn or kept apart from them, so it can't disagree
  with the robot. `wires` says what's planned and `cables` what's routed, so a wire is planned first and routed later in the
  same file, and the diagram shows which is which. Two wires that meet in a joint are one there.
- **Each network is drawn out from its source**, a device to a row, rather than as a web of everything at once. A swerve
  module or a connector's two halves are one box. What would close a loop goes down the side.
- **Energy chains are a list in the code** (`energy-chain-stock.ts`), not a part set. Nobody needs one in Onshape, and a
  link's shape follows from its sizes. An imported one is only named where its size is one that's sold, and is never
  swapped by itself, since what its ends are on isn't in a STEP file.
- **STEP both ways, not Onshape's API.** It works offline, for every CAD program, and takes none of
  anyone's API calls. What it costs is mates, configurations and part numbers.
- **A device is known by its outline, and hardware by its exact shape.** CAD often has a block for a PDH or a motor, or an
  assembly of its pieces, so those fit loosely (`Fitter`'s `isLoose`). A screw a little off is another screw.
- **We write and take apart STEP's structure ourselves.** brepkit reads and writes solids, and places none. A file is
  indexed and read a part at a time, since a robot's is too large to take apart whole.
- **Vendors' STEP is tidied before brepkit reads it** (`readable`). It takes a `#` in a name for a reference, and refuses a
  number with a space after it, as SolidWorks writes every one. It takes angles for radians, so Onshape's degrees are converted.
- **An imported part is what its name says, and its shape confirms it.** The name finds the candidates, and the shape picks the size
  and places it. The more of the name a part matches, the more its shape may differ: with its part number or a whole description,
  it can be an older version, and with only some of one, it has to be the same shape. A name alone would put a wrong part in,
  and shape alone would guess.
- **A loosely fitting device goes where its holes are.** Its outline alone can be off by half a millimeter, or turned, which every
  screw into it then shows. At least three holes have to agree (`snap.ts`).
- **An imported belt becomes a run only where all of it lies along a loop** around pulleys whose teeth are known. One that
  bends around an idler stays a shape, since a run's path would be a guess.
- **A part a team numbered is one it makes.** Its numbers are found in each robot, as what many names start with alike, and are
  never matched to the library. Others that say they're bought keep a `buy`, though the library doesn't have them.
- **A hex spacer is the one thing known by shape alone**, since nothing else is a plain round with a hex through it, and CAD
  names them by their length or not at all.
- **What plays goes through amounts, as a pose does** (`Playing` in `assembly-stage.ts`), so anything that moves, from an
  elevator to a climb, is played by the same code, and there's no video to keep up with the model.
- **Gears turn slowly, at their real ratios.** At a motor's own speed they'd be a blur. Each train's fastest part sets the pace.
- **A belt's or chain's links are the viewer's own**, laid along its wheels, so they go around and bend with an idler with no
  geometry kernel. The checks still use its plain band.
- **An idler slides because it's in a slot**, which the file doesn't say otherwise. The checks leave it where it's drawn.
- **Detail is judged by how long frames take**, since a browser says little of its computer. One that was too slow isn't
  gone back to, so it doesn't flicker between two.
- **Low detail draws a simpler shape of every part, worked out in the browser**, not its library's block model. Tubes with holes,
  screws and pulleys are most of a robot's triangles, and swerves a tenth, so blocks for the few parts that have one would save
  little. It works for imported and already published robots too. What's clicked, tagged and measured is still the part's exact shape.
- **Edges and colors are the same at every detail**, as a robot is hard to read without them. Low draws the edges in fewer pieces,
  and saves its time on shapes, decals and links. At any detail, a part drawn so small that they'd cover it has
  them faded.
- **Poses are checked where they end**, not on the way, which would take many
  times as long. `assembly sweep` looks on the way, when someone asks, and `check` does in block CAD, which has few parts and
  where it decides the layout. A sequence's game piece is always followed, since it's one small part against what's near it.
- **A sequence is poses in order, and nothing more.** Where its game piece goes is worked out from places the file already has, so
  moving a mechanism moves its path. How long a step takes is the viewer's, since the file doesn't know the robot's code.
- **A climb holds its hooks by moving the robot**, by the two slides it's posed on, so each step only names the hook and its rung.
- **A motor is checked by what it holds alone.** What holding something up takes is
  known from the file, but not friction or acceleration, so
  the check only speaks up where holding still is too much, and stays quiet where a
  spring's force isn't given. `assembly drives`
  shows the numbers, so that students choose a ratio rather than being given one.
- **Gear ratios are worked out here, with no other calculator**, since only the file knows the weights, and nobody should have to
  connect a service. `assembly ratio` answers with a range and its trade-offs, never with one ratio to use.
- **A team's own part says what it `acts` as**, with its numbers, and every check that asks what a part does
  counts it (`acts.ts`). A motor or bearing known only by its library id would leave teams a reason to fork.
- **What nobody said is guessed only from what a shape shows, and says it's a guess** (`guessed.ts`). Sheet, tube
  and bar are plain to see. A print and a milled block aren't, so nothing guesses those. The file's own word always wins.
- **Strength is a rough estimate that says so.** Gear teeth and shafts are checked against what their motors give at 80 A,
  with one tooth taking it all, since neither a vendor nor the file says more. A finding names each number it assumed.
- **What drives what is worked out from the parts**: gears that mesh, runs, and what
  turns on one axis. Only a gearbox has to say its `reduction`.
- **Copies with one problem are one finding**, put together after `accept`, so a file
  that accepts a single copy still means the same.
- **Spacers are filled by a command, not worked out as the file loads.** Their lengths stay in the file, so it says what to
  cut, and a changed gear shows up as a gap rather than quietly changing a part that's already made.
- **Built parts are kept on disk between commands**, since building them is most of what a check takes. They're in the
  computer's own cache folder and can be lost: another version of the plugin starts over, and what can't be read is
  built again. A kept part must check and look just as a new one does, to the last digit (`part-file.ts`), and is kept under all its choices,
  its defaults among them.
- **Parts are compared in their own axes, never copied to where they're placed.** A robot's triangles placed in every pose
  took gigabytes, more than a browser tab has. What two shapes do at one place from each other is kept while the program
  runs, so other poses, copies and the check after an edit reuse it. It's named by the shapes and the place, so a check may
  never change a mesh, and has to use the same one again for a tool or a gap it makes up.
- **Lookalikes are looked for within one assembly.** Each is put together from its own parts, and across a whole robot
  nearly every spacer is close to some other.
- **`assembly joints` never picks how to hold a joint.** It answers with each way that works, and puts in only the one it's
  told to, since a nut or threads is a student's choice. `assembly plugs` is the same with vendors.
- **Symmetry is only asked about where it nearly holds.** What's far off is taken to be meant, since a motor or an encoder is
  often on one side, and a hint about each would hide the real mistakes.
