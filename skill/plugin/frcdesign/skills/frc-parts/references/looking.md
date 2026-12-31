# Finding things in a robot

Read this to answer a question about a design, or to change a part or two of it. A finished robot's files run to hundreds of
kilobytes, and its whole `check` can too, so look up what you need rather than reading them.

A design is a folder of `NAME.assembly.json` files. The top one names the others under `parts`, each with an `assembly`, and so on
down. A part's id says where it is: `Arm/Wrist/Roller Shaft` is the `Roller Shaft` entry of the file that `Arm`'s own `Wrist` names.

| Command                                | Gives                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| `assembly near <file> <part>`          | What it is, the screws that hold it and to what, and what it touches, meshes and moves with |
| `assembly query <file> '<script>'`     | What a line of JavaScript asks of every part                                                |
| `assembly check <file> --on PART,PART` | Only the problems that name those parts                                                     |
| `assembly drives <file>`               | What each motor turns, through which gears, and what it has to hold                         |

Start with `near` on the top file, with the part's name exactly as the person wrote it. Two parts can have nearly the same name, so
make sure that yours is theirs. Part of a name lists the parts that have it. Once you know which file a part is in, every one of
these is quicker on that file, where its id is shorter.

## Asking with `query`

It's an expression, or a body with a `return`. A part in the answer is its id. For example, every gear, and what's within 1.5 mm:

```
assembly query <file> 'parts.filter((p) => p.teeth).map((p) => [p, p.teeth, touching(p, 1.5)])'
```

It can use `parts`, `fasteners`, `shafts`, `bearings`, `runs`, `meshes`, `joints`, `touching(part, mm)`, `hits(part, others)`,
`centerOfMass()` and `length(mm)`. A part has `id`, `name`, `library`, `choices`, `partNumber`, `material`, `massGrams`, `acts`
(`motor`, `gear`, `bearing`...), `teeth`, `thread`, `sizeMm`, `middleMm`, `boxMm`, `holes` and `joined`, and a screw has `holds`
and `nuts`. [checks.md](checks.md#what-check-is-given) has the rest, which you seldom need. Lengths are in millimeters.

A part that came from other CAD may have only a name: a gear of that kind has no `teeth`, and isn't in `meshes`.

## Changing a part or two

`grep -n '"Roller Shaft": {' -A 20` shows an entry in its file. Change that and nothing else, then `check --on` the parts you changed,
in that mechanism's file. `options` and `get` give another size's choices and part number. Read [assemblies.md](assemblies.md) only
to add something new, or change how a part is placed.
