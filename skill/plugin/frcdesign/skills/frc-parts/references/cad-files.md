# To and from Onshape and other CAD

| Command                                      | Gives                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `assembly export <file> [--pose start]`      | One STEP file of the whole assembly, for Onshape or any other CAD program        |
| `assembly import <STEP file> [--out DIR]`    | Assembly files from one, and which parts are the library's                       |
| `assembly swaps <file> [--apply]`            | Imported parts the library has: those that fit, and those a person has to choose |
| `assembly swap <file> <part> <library part>` | Swaps one for the part you name, by its id and choices or its number             |

STEP files carry an assembly both ways. Neither command signs in to anything.

**Out:** `assembly export <file>` writes `parts/NAME.step`. The person imports it in Onshape, from their Documents page or
inside a document, without the option to import to Part Studios only. It should open as an assembly, with the same assemblies inside, and
each part under its name. The parts are plain solids: they have no mates, no configuration, and no mass until someone gives them a material. Game pieces are left
out. A spring in `notToLength` is only as long as it's drawn, so say so.

**In:** the person exports the assembly's tab from Onshape as STEP. Then `assembly import <STEP file> --out <folder>`
writes a file for each assembly, and each part's shape in `step/`. SolidWorks and Fusion exports work too. Then:

1. Tell the person what it found: `parts`, how many are `fromLibrary`, any in `roughly`, which are the library's by name but were
   drawn as a block or an older version, any in `asBoxes`, whose shape couldn't be read, so that each is a box of
   about its size, and any in `leftOut`, which had no solid.
2. `show` it, so that they can see it's all there.
3. If it's a robot, its origin is wherever the CAD had it. The limits need it in the middle of the frame, on the floor, with its front
   toward -Y. Make a file with it as one part, moved and turned to there.

People import on Aster's website too, from a STEP file or an Onshape link. Those robots say "Needs cleanup" until someone
does this and publishes: `robot pull` one, then start from step 2.

**To clean one up,** swap its shapes for the library's parts. They're lighter to open, and have the mass, price and part
number that a shape doesn't:

1. `assembly swaps <file>` looks through it and every assembly inside. `fits` are the library's by name and shape. One with
   `isOutline` was only a block of it, such as a simplified PDH, or another version, so its place is close, and only exact where both have the same bolt holes: look at each.
2. Show the person `fits`, then add `--apply`. Each part keeps its name and place. Any in `left` has others mounted on it: do that one by hand.
   With `isInPieces`, `parts` were loose pieces of one device, which takes their place. `belts` and `bought`, which the library doesn't have, stay as drawn, and
   `--apply` writes what to buy. Their `couldBe` are the nearest the library has. One drawn as
   several solids that touch, such as a gas spring's rod and body, gets one `buy`, on the first. A custom pulley or spacer is a guess at one to print: ask if it was bought or machined.
   `inside` are loose pieces of a motor that the library's already has in it, and `--apply` takes them out. `roles` are pulleys,
   sprockets, gears, wheels and shafts that stay as drawn, and what each does. `runs` are belts and chains drawn around pulleys they fit. `--apply` writes the
   roles as `acts`, and makes each of those belts a run, so the checks and the viewer know what turns what. One that still says it's out of line was drawn that way.
   A belt that bends around an idler, or whose pulleys nothing knows the teeth of, stays as drawn: give the pulleys `acts`, then add the run by hand.
3. `maybe` are named like something in the library, but aren't its shape: an older version, another vendor's, or a part drawn
   wrong. Ask the person which it is. Then `assembly swap <file> "<part>" <part number>` swaps it and every copy. When
   it's in several pieces, name the rest with `--with "<part>"`, each on its own. When `isPlacedByShape` is false, it only knew where the middle was, so `show` it and turn it.
4. `own` have the team's own part numbers, so it makes them. `unknown` are mostly its plates and prints too. Ask what a few of
   the biggest are and name them. Look for one that's bought with `find`.
5. Take `"imported": true` out of the file once the person agrees it's clean. That's what clears "Needs cleanup" when it's
   published, and every check runs from then on.

It can be run again on a robot that's been worked on, such as after an update: it only swaps parts that are still imported
shapes, and keeps their names, folders and places.

**To make an import move,** work out its joints from its shape, and have the person confirm them:

1. Find each pivot from the bearings, sprocket or shaft that share an axis, and each slide from the tubes that run along each other.
2. Split the file into one assembly for what stays put, and one for each group that moves together. A roller bearing goes with
   the tube it's bolted to, not the one it rolls on. Put each group's origin on its joint, then give it `moves`.
3. Find how far it goes from its own hard stops: where two blocks meet, or a rack ends. Say which limits you measured and which you guessed.
4. `show` each pose. A part left behind, or dragged along, is in the wrong group.

**An import knows where parts are, and not why.** A STEP file has no mates, materials or part numbers, so nothing is mounted on
anything, most masses are unknown, and `check` says a lot is loose. It's for looking at, measuring and learning from. To design from one, rebuild
the mechanism you want with real parts beside it, and ask the person how theirs worked: that's what the file can't say. If
it's another team's robot, name them, and check with the person that it's theirs to share before you publish it.
