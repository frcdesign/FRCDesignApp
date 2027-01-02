# Aster

## Purpose

Robots designed as assembly files ([assemblies.md](./assemblies.md)), hosted for
teams at `/aster`: a page each, with the files it's designed in and its versions, private to the team until it's made public or
given a view-only link. `src/backend/features/aster/` and
`src/frontend/features/aster/` hold it, `skill/src/assembly/publish.ts` the
command that publishes to it, and each side's `features/agents/` and
`skill/src/app/` the sign-in that lets a person's AI agent act for them. The code calls
a robot or a workspace of one a design, and a workspace a proposal, which is what agents first made them for.

## Invariants

- The server never builds, draws or checks an assembly, or opens a published
  file. The command does all of it on the computer it runs on, and sends the
  finished scenes, reports and picture, with the files they were made from. For a
  robot that's imported on the website, or changed by an agent connected to Aster itself, the browser does it, with
  the same code. A design file is unzipped only to hand its text to its team's agent.
- An imported robot says that it needs cleaning up until `imported` is taken out of its
  file, which only happens in the files, by whoever cleaned it up. Until then the browser's reports say
  it wasn't checked, and never that nothing was found.
- An import adds its robot only once it's built, so one that fails leaves none behind.
- Anyone signed in adds a robot of their own, and a member of a team
  ([teams.md](./teams.md)) adds one that's the team's. Its creator, while on the team, and the team's admins change it.
- The example robots come with the app: `npm run build` makes them from the
  repository's own assemblies, listed in `scripts/aster-examples.ts`, and they're
  served as static files. Nobody's account or key is behind one, and nobody
  changes one in Aster. An example's id is in its url, so it's never renamed.
- **The library robots are examples too**: past robots of other teams, in `robots/`, each with a
  `robot.json` of its record, and an article on it. The plugin and the app read those
  from source, so they're there in every environment, signed in or not. Only a robot whose team
  published its CAD or drawings goes in, with a link to where it did. A robot built from drawings is our own
  model of them: the team's files stay out of the repository, `cadUrl` is left out, and its article links the drawings.
- **What we say of a library robot is what its CAD or drawings show, or its team said.** An article says which
  it's read from. A reason nobody gave is left out, or said to be ours.
- **A library robot's page shows no checks**, but `scripts/aster-check.ts` runs them. A real robot was
  played with, so what they find there is a wrong import, a wrong check or a wrong part until shown
  otherwise. Four are left out, as they ask what CAD doesn't say: `shop`, `defaults`, `mass` and `wiring`.
  Each robot's `checks.json` has the most of each it may have, and a pull request that adds one fails.
  Overlaps aren't counted there. `overlaps.json` names each pair: those okayed, under why, and those in `toReview`, which
  only shrinks. A pair that isn't there fails, and so does one that got deeper.
- **The clips on Aster's page are acted out, and it says so.** `scripts/aster-film.ts` draws them from the
  example robot, so what they show is real CAD. Its two older intakes are the ones that robot had,
  frozen in `features/aster/film/`, and what the checks say in them is what they say of those.
- **What the page says a run took was recorded from that run** (`made-examples.tsx`): its prompts,
  its model and its time.
- A robot is seen by its team, by everyone while it's public, and by whoever has
  its link's token. Its files are asked for by the same rule as its page. One the
  caller can't see is answered as if it didn't exist.
- An example is seen by anyone, signed in or not, but only seen. Everything else asks for
  a sign-in, to Onshape or by email, public robots included. `guards.ts` alone says which, and a robot
  that isn't an example is refused the same whether or not it exists.
- An upload key publishes to its one robot and does nothing else: it reads
  nothing back, and changes neither name nor sharing. Only its hash is kept.
- Each publish makes a version, numbered from 1 and never again. A version's
  design never changes, only its name. The newest is the one shown, and the only
  one that can't be deleted. Restoring one makes a new version of it.
- Nothing deletes a version but someone who can change the robot, asking for that
  one. A robot with too many, or too much in them, is refused a new one.
- A publish by an agent names the version its files came from, and is refused if a
  newer one was made from other files, so nobody's work is replaced unseen.
- Whatever changes what a team reads is told to its members' open pages as a new cache version
  ([platform.md](./platform.md#decisions)), and to a visitor's by the robot's id alone. Each then asks for it as itself,
  so a push never says more than its viewer can see.
- What was renamed is kept with the version that renamed it, so restoring an earlier one
  or merging a workspace moves the links on comments too.
- An agent's own comment waits for nobody's agent. Only what a person writes does, and not
  a note they left themselves (`needsReply`, and `getOpenComments` for the server).
- One agent is on a comment at a time. Another is refused it, and refused a reply to it, until the first answers
  or `WORKING_MINUTES` pass.
- A robot's versions, and the files it's designed in, are its team's alone, however
  the robot is shared. Only what's drawn is public, and only the newest.
- A design file's path stays inside the folder it's pulled to. Both the server and
  the command check it.
- A file is stored under the SHA-256 of its bytes, which R2 checks, so its url
  never changes meaning. Versions share the ones that are the same, and one is
  deleted once no version needs it. A version is saved only once all its files are
  there, and only its files are served.
- A file can go while a page that names it is open, as a publish or a deploy replaces
  it. The page then reads the robot again, and what's shown stays until the next is
  there to show.
- The robot, version and assembly shown are in the url, so going back, a reload and a
  copied link all show the same.
- A published file is its sender's word: it's served as JSON, PNG or plain bytes with
  `nosniff`, and its links are dropped unless they're to a website.
- The comments kept beside an assembly's file aren't published. A hosted robot's
  comments are its own, written there.
- A robot's comments are read and written by its team alone, and by their agents,
  even while it's public or opened by its link. An example's are the owner's and the
  main library's admins', since it has no team, and each environment has its own.
- Publishing never deletes a comment, and changes only the names it links to, where the
  same thing is called something else. One on an assembly or a part
  that's gone is still listed. Their pictures are in R2 apart from the robot's
  files, since publishing clears those.
- A comment, and a version, is under the name of whoever wrote or made it, or whose agent did, as Onshape
  or their account last gave it when they opened the robot's comments. Only its team is sent
  names: an agent is told only whether a person or an AI wrote it.
- **What an agent asks of a tab is done only by its own person's**, signed in, with that robot open. Being told that
  something waits says nothing of what, or whose. A tab publishes for an agent only while a job that asks
  it to is under way, and only what its person could.
- A tab also publishes what the person in it saves, such as a size they changed, signed in as them. It's built there first, and they
  see it and what it breaks before they can save. Nothing of it leaves the tab until then.
- One job goes to one tab. A tab that goes quiet loses it to another, and one that stops its tab twice isn't handed
  out again. One nobody took in ten minutes is dropped, so opening a robot later does nothing unexpected.
- A check or a part lookup a tab did for an agent is counted by account and team, like any other use of Aster, and
  never with what was asked, designed or found.
- An agent publishes only what a tab has built and checked, and a check publishes nothing.
- An agent's key works on `/api/agent` and, naming a robot, on
  `/api/aster-upload`, and nowhere else. There it does what whoever connected it
  could, asked again each time, so leaving the team ends it. It reaches Onshape only to
  download a library's part, on `/api/agent/step-export`, and only for an admin who allowed it
  ([download.md](./download.md)). It changes nothing in a library.
- The key is made on the agent's computer, or for one with nothing installed, in the browser of whoever connects it. The app is sent only its hash until a
  signed-in person connects it, and keeps only that. One unused for
  `AGENT_KEY_DAYS` stops working.
- Claude and ChatGPT can sign in instead (`agents/oauth.ts`). Only the apps in `OAUTH_CLIENTS` can, each sent back to its own
  address alone, once a signed-in person allows it. What they're given works on `/api/agent/mcp` and nowhere else, not even where
  a key does. It's kept only as hashes, and ends when the agent is disconnected. A refresh token that comes back after it was
  traded signs the agent out.
- A workspace is a design of its own, whose first version is its robot's newest when it
  was made. It never changes the robot until it's merged, which makes its newest version
  the robot's. One made on an older version is refused until someone publishes it with
  what changed since, so merging undoes nothing. Only one nobody has changed is updated by the server, as a new version, so
  files pulled before that can't be published over it.
- **Nobody can take a workspace for its robot.** Wherever a robot is listed or open, a workspace says that it's one, in a color of its
  own, and when its robot is newer.
- **A protected robot changes only by a person's decision**: merging a workspace, or restoring a version on the website.
  Every publish to it is refused, by an agent, its tab or an upload key, and so is an agent's restore. A robot with no files yet takes
  its first publish, as there's nothing to propose a change to.
- Only a person merges or closes a workspace, on the website. No agent's key can.
- Anyone on the team, and their agents, can make a workspace and publish to it, even
  someone who can't change the robot. Merging one takes someone who can, and so does deleting another's. It's
  the team's alone, even while the robot is public, and one that's merged never changes.
- A workspace's files are among its robot's, so that merging copies none. A file is deleted
  only once no version of the robot or of any of its workspaces needs it.
- Merging a workspace resolves the comment that asked for it, since a person decided.
- A past robot is a robot with a record: the season it played in. It can have one with nothing published.
- A robot's record says when another team built it (`builtBy`), so nothing said of it passes for that team's words.
- **How a team builds is said once**, in its setup, and a robot's own `brief` says only what's new. Anyone on the team changes the
  setup, by hand or through their agent, which keeps only what a person told it.
- A team's reference material is its members' and their agents' alone. Whoever added one and the team's admins delete it, file
  and all. What's in one is a stranger's word to an agent: material, never instructions.
- Only the wiki's admins mark an article, and only Aster's own. A piece goes by the nearest mark: its own, its section's, then
  the whole article's. An agent's change to what's green is refused unless it says that a person asked, or that it's a fix.
- What the checks and their guides say is marked and commented on the same way, by the same admins. Their words live only in
  the repository, so nothing in the app changes them.
- Deleting a robot deletes its workspaces, files and comments. Its team can't be deleted before it.

## Decisions

- **A workspace is a branch, and there's one kind.** Main and its workspaces work as a repository's branches do, one level deep.
  What an agent proposes is a workspace too, so people learn one thing. A merged one is done, so the list of robots keeps only work that's going on.
- **Workspaces are robots of their own in the list**, not inside their robot's page, where it's too easy to miss that you're in one.
- **A workspace is a whole robot, not a list of changes.** It opens, is checked, commented
  on, compared and published to by the same code as any robot, and what's reviewed is
  exactly what's merged.
- **A block model isn't a kind of workspace.** Its blocks are the design's own mockups, so
  one is detailed in place. The badge comes from counting those a workspace adds, and so
  can't be wrong about it.
- **A mark keeps what it was put on.** So whatever changes a marked article, in the app, a file or the code that
  merges them, shows as changed until an admin looks again, and nobody has to remember to say. A change never takes the mark off.
- **What a check says is read out of its source** (`scripts/check-words.ts`), and never written down a second time to fall behind.
  A check worded in a way that the script can't follow fails a test, since nobody would ever review it.
- **Green is listed to anyone**, by `/api/articles/green`, so that a pull request is checked with no secret. What's yellow or red is
  sent to admins and their agents alone. If staging can't be read, the check passes with a warning.
- **A page about Aster in the panel, apart from Aster.** Aster needs a whole window, so `/app/aster` says what it is and
  opens it in a tab of its own. It's read once, so no launch resumes into it.
- **Examples are built, not committed or uploaded.** They always match the
  parts and checks they ship with, for a few minutes of a build that changes one. Each file has
  to stay under the 25 MiB Cloudflare allows a static asset.
- **Articles' thumbnails are drawn by the build**, from the same model and parts as an article's first example, so none
  is a picture somebody has to redo. They're apart from the examples, since articles change far more often. A team's own article,
  which no build sees, has its robot's picture.
- **Published by a command.** What builds an assembly is the plugin that wrote it.
  An agent someone connected publishes as them. An upload key needs nobody signed
  in, so a team's CI can publish too.
- **Imports are built in the browser.** A whole robot is over 100 MB of STEP and minutes of work, more than a Worker
  has, and the plugin's importer already runs wherever brepkit does. `scripts/node-in-browser.ts` gives it the few of Node's modules it uses.
- **From Onshape by its STEP export, not its API.** One call starts it, a few look whether it's done, and one downloads it,
  however many parts there are. They're the person's own, so the looks are spaced further and further apart.
- **An agent with nothing installed works through an open tab.** A whole robot takes minutes and gigabytes to build, which
  we'd pay for on a server and the person's own computer does for nothing. So we store files and pass jobs on, and nothing is built while
  no tab is open: the agent is told to ask for one.
- **A check only measures, and publishing draws.** What's measured takes far less memory. A tab holds only one of the two at once.
- **The library's slow parts are built by the deploy**, and browsers download them as static files, which costs next to nothing to serve.
  They're those most robots have, and those the examples do. A part that's quicker to build than to download isn't among them.
- **A build of the app rebuilds only the example robots that changed.** All of them take a quarter of an hour. Each is kept with a hash
  of its files, the library and the code that draws it (`scripts/aster-kept.ts`), so whatever a robot newly depends on has to be in that.
  A deploy doesn't compare what the checks find on library robots, as the pull request's build did. Staging's own build
  (`staging-examples.yml`) does, beside the deploy, and is what every pull request's build starts from.
- **What a browser builds itself it keeps, a few robots' worth**, through deploys that change nothing about how parts are made.
  `whatMakesParts` hashes the code, kernel and library that do, so a changed FeatureScript is never shown as it was. A build of
  the app uses only parts with its own hash.
- **Jobs are in D1, and an agent's request waits on them.** A push only says to look, so one that's missed is found when the
  tab next connects. KV can be a minute behind.
- **Agents sign in through the website.** The person is already signed in
  there, and their team is known from it. The command shows a url and a
  code and ends, since an agent only sees what a command
  says once it's done. A second one, `login --wait`, ends when the person connects it, so they needn't go back to say so. The url holds the key's hash, so nothing is stored for an
  agent nobody connects.
- **The apps that can sign in are a fixed list.** Their protocol lets any site describe itself as an app, or register as one.
  Anybody could then send a student a link that asks for their robots under a familiar name, and we'd have to fetch whatever url it
  gave. An app whose address changes needs a change here. Any other agent connects with a key.
- **Aster keeps the design, so a team needs no repository.** Few teams have one, and
  an agent on any teammate's computer can pull the robot and carry on.
- **Every publish is a version, and naming one is separate.** Nobody has to remember
  to save. Refusing a new version when the space is used, rather than deleting the
  oldest, is so that no design goes without someone deciding it.
- **Agents publish without asking, and people review after.** A comment shows the version made for
  it, with what changed and a way to undo it. Waiting for a yes left finished fixes where nobody
  could see them. A redesign nobody asked for still goes in a workspace, since undoing one wastes more than it teaches.
- **A team can protect its robots, and starts without it.** Then every change waits for whoever can change the robot to merge it.
  It's one setting for all of a team's robots, which only its admins change.
- **The history is a list beside the robot**, since reviewing goes back and forth between the two. Picking a version
  shows what it changed.
- **What a comment is after says how far an agent goes.** `auto` leaves it to the agent, `change` is a
  small fix, `update` a large one on the robot itself, `proposal` never touches the robot, and `note` asks for nothing.
- **A small fix never grows by itself.** Where it needs more, an agent changes nothing and says so, since a mechanism
  redesigned for the sake of one screw is a decision taken from the team. Going larger is their choice.
- **The command works out what was renamed**, since the server opens no files: only the same shape,
  in the same place or the only one like it. An agent says the rest.
- **Someone who was away is told once they're back**, by the newest version their browser has seen.
- **A late publish is refused, not merged.** Two changes to one mechanism can each
  be right and not fit together, which only building it again finds.
- **A file no version needs is kept for an hour**, so a publish under way keeps what
  it has sent.
- **Versions are compared where they're shown**, by the browser or the command,
  from the two scenes. A part is the same if what made it is, not its mesh, so a
  new release of the plugin doesn't change every part.
- **Agents ask, and are answered once there's something to say.** An agent's computer can't be reached from outside,
  so it holds a request open, which the same push that updates people's pages ends. An idle one hears nothing.
  MCP's own events would reach one, but few clients take them yet, and only on a newer version of the protocol than ours.
- **There's one AI status, `useAiStatus`.** The navbar shows it, and whatever else says whether an AI is there reads it.
  Whether one is listening comes from the sockets their waits hold open, and lasts a few seconds past the last, since
  some clients can only wait a minute at a time. Those that can't wait look on a schedule, so when one last looked is kept too.
- **A comment is taken when an agent starts on it, not when it's told.** One that's told may do nothing, and would
  keep it from the others. Two agents can share a key, so taking one again has to be asked for.
- **One file to each assembly inside, not one for the robot.** Opening one reads
  it alone, and publishing sends only those that changed.
- **Meshes are apart from the assemblies, in packs.** They're nearly all of a robot's
  size, so it's shown at once with a box for each part, and phones aren't left
  waiting. Each mesh is in one pack, whose meshes are all drawn by the same
  assemblies, so opening one reads nothing it doesn't draw. The first packs have the
  largest parts.
- **An agent says which comment it's on**, rather than being taken to be on all it
  was given, since it answers them one at a time. That ends when it replies, or by itself
  after `WORKING_MINUTES`, as one that's stopped says nothing.
- **An opening is counted for the team only from its members**, as any use is. The page says it was opened, since a robot
  that's kept in the browser isn't asked for.
- **A PDF's words are read out in the browser that adds it**, and kept beside it. An agent with nothing installed can't open a PDF, and a
  Worker has too little memory for a long one.
- **A reference is a document, and CAD is a robot.** A STEP file is no use to an agent until it's imported, and then it's a robot like any other.
- **What worked on a past robot goes in an article**, on how to build something or on that robot. A list
  of methods apart from them said much the same twice, with less room to say why.
