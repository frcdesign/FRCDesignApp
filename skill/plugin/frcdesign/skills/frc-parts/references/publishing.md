# Publishing and workspaces

| Command                                            | Gives                                           |
| -------------------------------------------------- | ----------------------------------------------- |
| `assembly publish <file> --robot ID [--note TEXT]` | Makes it the newest version of a robot in Aster |

`assembly publish <file>` puts the assembly, and each inside it, on a robot's page in Aster, at
https://app.frcdesign.org/aster. Building and checking happen on this computer first, which takes minutes for a whole robot.

1. Put a design there for the first time only when the person asks. It leaves their computer, and a public robot is seen by
   everyone. Once a robot is there, publish each change you make to it yourself, as under [Versions](#versions).
2. Sign in with `login`, once on each computer. It answers with a `url` and a `code`. Give the person both, then
   run `login --wait` straight away, in the background if you can. It ends once they've chosen Connect there, so carry on then
   without waiting to be told. Don't connect it yourself.
3. `robots` lists their teams' robots, by `id`. Someone on the team makes a new one in Aster, under **New robot**.
4. `assembly publish <file> --robot <id>`. Give them the `url` it answers. Who can see it is set on that page, under **Share**.

Where nobody can sign in, such as in CI, set `FRCDESIGN_ASTER_KEY` to the robot's upload key from **Share**, and leave out
`--robot`.

Its parts, checks and one picture are sent, and the files it's read from, which only the team can get. The comments in
`NAME.comments/` aren't.

### Versions

Aster keeps a robot's files, so a team needs no repository. Each publish makes a version, and every one is kept until
someone deletes it. Major work goes in a [workspace](#workspaces) first. For anything else on a robot that's there:

1. `robot pull <robot> --out <folder>` writes its files, and answers which `file` is the robot. Pull again before each new piece
   of work, since a teammate may have published.
2. Change and `check` it as usual, then `assembly publish <file> --robot <id>`, without asking first. The team is told, sees
   what changed and can undo it, so publish one change at a time, not a day's work at once. `--name "Week 1"` names the version.
   `--for <comment>,<comment>` names the comments it answers, and each then shows the team what changed for it.
   Say what changed and why with `--note`, for whoever wasn't there, such as "Moved the arm's pivot back 1 in, so the claw
   clears the bumper".
3. **Look at `renamed` and `lostLinks` in its answer.** Comments follow a part or an assembly that's only called something else, as
   `renamed` says. Where something new took a part's place, only you know what: point its comments there with
   `robot relink <robot> "Old Name=New Name" --file <the comment's file>`, and `--to <file>` if the assembly's file was renamed
   too. Leave a comment as it is if its part is gone for good, and say so in a reply.
4. If it answers that a version is newer than your files, someone published meanwhile. Pull into another folder, make your
   change there and publish that. Use `--force` only when the person says to publish over theirs.

`.frcdesign-robots.json` in the folder says which version the files are from. Leave it there, and don't edit it.

| Command                                        | Does                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `robot pull <robot> [--out DIR] [--version N]` | Writes the newest version's files, or an earlier one's                         |
| `robot propose <robot> <title> --note TEXT`    | Makes a workspace from the robot. `--for COMMENT` and `--out` too              |
| `robot proposals <robot>`                      | Lists its workspaces, and which are open, merged and closed                    |
| `robot versions <robot>`                       | Lists them, the newest first, with what each says changed                      |
| `robot diff <robot> [--from N] [--to N]`       | The parts added, removed, changed and moved, between the last two unless named |
| `robot save <robot> <name>`                    | Saves the robot as it is now as a version with a name, such as for an event    |
| `robot restore <robot> <N>`                    | Makes an earlier version the newest again, as a new version                    |
| `robot rename <robot> <N> <name>`              | Names one                                                                      |
| `robot relink <robot> "Old=New"`               | Points comments at what took a part's place                                    |
| `robot delete-version <robot> <N>`             | Deletes one for good. Only when the person asks                                |

`pull` refuses to replace a file with changes that aren't published. Ask the person before you use its `--force`.

## Workspaces

A workspace is a copy of a robot to work in, as a branch is. The robot itself, which people see as **Main**, stays as it is until
a person merges the workspace into it or closes it. The team makes them too, each listed beside its robot in Aster. The commands
call one a proposal, but call it a workspace to people.

**Stay in the workspace your person is in.** If they give you one's url, or say they're working in one, `pull`, change and publish
that one by its id, and leave its robot alone. `robots` lists each robot's open ones under `proposals`.

Make one when:

- a comment's `type` is `proposal`, or someone asks for one;
- the robot is protected, as `isProtected` in `robots` says: its team merges every change itself, and a publish or a `restore` to it
  is refused. Small changes asked for together can share one, whose `--note` lists them;
- the work is major, whoever thought of it, and no comment of type `update` asks for it: a redesign, a new or different mechanism,
  or another layout. An `idea` that's too
  big to weigh up in words is one too.

Then wait for a person to approve it, and don't make the change on the robot meanwhile. Skip the workspace only for a robot at an
early stage, or when they've said clearly what to build. Where the robot isn't protected, a small, clear change doesn't need one.

1. `robot propose <robot> "Climber on the back" --note "<what it's for, what it gains and costs>"` makes it, and writes its files to
   `proposals/<id>/`. Add `--for <comment>` if a comment asked for it. It answers with the `proposal`'s id, its `url` and the
   `file` to change.
2. Change and `check` that file, look at a `show` picture of it, then publish it with `assembly publish <file> --robot <proposal>`
   and a `--note` of what changed. Nothing reaches the robot.
3. Give the person the `url`, and say what to look at, what it gains and costs, and what you're unsure of. **See changes** there
   shows what's new in it, and `robot diff <proposal>` tells you the same.
4. They comment on the workspace as on a robot. `robot comments`, `reply`, `listen`, `pull` and `versions` all take its id, and
   listening to a robot hears its workspaces too, with the one it's on as `robot`. Publish to it again for each round, and
   with `--about TEXT` when what it's for, gains or costs isn't what its page says anymore.
5. **Only a person merges or closes one**, on its page. Never publish it to the robot yourself instead. Once merged it's the
   robot's newest version, so `pull` the robot before you go on.

If the robot changes meanwhile, the workspace can't be merged until it has those changes too. `robot diff <robot> --from <N>`,
from the version the workspace was made on, says what they are. Make them in the workspace's files, `check` that the two still fit
together, and publish with `--onto <the robot's newest version>`.

For an assembly on this computer alone, copy its folder to `proposals/<title>/`, leave out the comments, change the copy, and
`view` it. When the person approves it, make the change in the design itself.

### Block models

A big idea is worth seeing in an hour, not in a week, and most are dropped or changed once seen. Unless they ask for detail (a
comment's `detail` is then `full`), model it in blocks first:

- **Every wheel and every tube, with rough plates**, and no motors, pockets, screws or bearings. [block-cad.md](block-cad.md) says what
  goes in. The robot's own swerves and bumpers are there already.
- **Mark it.** Put `"stage": "block"` in the idea's own file, and only its layout is checked, while the robot around it still gets
  every check.
- **The right size, place and weight.** That's what a block model is for: does it fit, does it reach, what does it weigh and
  what's in its way? Take sizes from `get` for a wheel, and guess the rest with a `massLb`. Say which are guesses.
- **Make it move.** Give what pivots or slides a joint, and a pose for each thing it does, such as `Stowed`, `Reaching` and
  `Hanging`. Overlaps, reach and height are checked in each.
- **Keep it together.** Put the idea in an assembly file of its own, so that it reads as one thing in the list and in the changes.
  Name each block for what it'll be: `Climber Winch`, not `Box 3`.
- **Take out what it replaces.** If a mechanism makes way for it, remove that, so the team sees the real trade.
- **Show 2 or 3 ways when they differ.** Make each a workspace of its own, with the same `--for`, and say what sets them apart in
  each `--note`. Which one is theirs to choose.

Findings about a block's fit, reach and weight matter: they're the answer to whether the idea works. When the team likes it, ask
whether to merge the blocks and design them on the robot, or to detail them in the workspace first. Then refine the
same blocks into real parts, one at a time.
