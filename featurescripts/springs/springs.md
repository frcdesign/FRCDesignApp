# Springs

## Summary

WCP's and AndyMark's constant force springs, generated for FRCDesignApp: `libraryConstantForceSpring`, a coil with its free
end pulled out as far as asked. Files: `springs.fs` (the feature) and `springTables.ts` (the catalog: the enums and data in
`springTables.gen.fs`, the Part Studio's configuration, and FRCDesign's manifest `springs.gen.json`).

Unreleased. It's a part set (`[parts.springs]`, see docs/featurescripts/parts.md), for FRCDesignLib's Linear Mechanism Components.

## Strings

Its labels, descriptions and messages are in [springs.strings.txt](springs.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |
| This spring only extends 30 in. | Extension is past the spring's length | Extension | none |

The configuration only offers what's sold, so the first shows only in the feature's own dialog.

## Parts

| Part | Width | Load | Extends |
| --- | --- | --- | --- |
| WCP-0438, 0439, 0440, 0441 | 1/2, 3/4, 1, 1-1/4 in | 4, 6, 8, 10 lb | 48 in |
| am-4666 | 1/2 in | 2.6 lb | 30 in |
| am-4657 | 5/8 in | 3.29 lb | 30 in |

The Thrifty Bot's are the elevator sets'.

## How it works

The coil turns about Z, from the origin up, and its free end runs along Y on its +X side. A `mateConnector` is at the origin,
and a `topMateConnector` and `bottomMateConnector` at the coil's ends. The free end's hole is marked for a #10 screw.

Extension is from the coil's axis to the free end's tip. The coil is solid, as its STEP file's is. As the end pulls out, the
coil's middle opens by the same area, so the spring keeps its weight and its outside. A real one shrinks from the outside
instead, by up to its wall. At least 1-1/2 turns stay on, as AndyMark says to leave.

## Issues found

- WCP-0441 has no STEP file: it's WCP's others, wider.
- AndyMark's page gives am-4666's outside as 0.6 in, too small for 30 in of strip on its 0.588 in inside. It's 0.807 in
  here, which that takes.
- AndyMark's springs' holes are as far from the end as WCP's (`TODO: assumed` in the source).
- They're all stainless steel here. AndyMark lists am-4666 as spring steel, which weighs 2% less, and WCP lists none.

None of the geometry has run in Onshape.
