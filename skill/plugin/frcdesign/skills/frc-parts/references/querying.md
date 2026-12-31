# Asking about many parts at once

`assembly query <file> '<JavaScript>'` answers what no other command does, without reading the files. Over a connector it's
`query_parts`. For one part, `assembly near` or `look_at_part` is shorter.

It's an expression, or a body with a `return`. A part in the answer is its id, such as `Arm/Wrist/Roller Shaft`. For example, every
gear and what's within 1.5 mm of it, and then every screw shorter than 1/2 in with what it goes through:

```
parts.filter((p) => p.teeth).map((p) => [p, p.teeth, touching(p, 1.5)])
fasteners.filter((p) => p.fastener === "screw" && p.sizeMm[2] < 12.7).map((p) => [p, p.partNumber, p.holds])
```

- It can use all that [a team's check is given](checks.md#what-check-is-given), but `report`, and `touching(part, mm)`: what's that
  close to a part or runs into it, or against it with no `mm`.
- The fields you'll use most are a part's `id`, `library`, `choices`, `partNumber`, `material`, `massGrams`, `acts` (such as `motor`
  or `bearing`), `teeth`, `thread`, `sizeMm`, `middleMm` and `holes`, and a screw's `holds` and `nuts`. Lengths are in millimeters.
- Ask for only the fields you need: an answer stops at 12,000 letters, and `notShown` counts the rest of a list.
- A part from other CAD may have only a name and a shape. A gear like that has no `teeth`, and isn't in `meshes`, so look for it by
  name and by what's close to it.
- Two parts can have nearly the same name. Make sure that what you found is what the person meant.

It only reads: it can't change the design, and has no files or network.
