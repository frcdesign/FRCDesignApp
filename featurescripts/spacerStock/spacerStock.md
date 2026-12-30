# Spacer stock

## Summary

AndyMark's 1/2 in. hex spacer stock, generated for FRCDesignApp: `librarySpacerStock`, cut to length. Files:
`spacerStock.fs` (the feature) and `spacerStockTables.ts` (the colors: the enums and data in `spacerStockTables.gen.fs`,
the Part Studio's configuration, and FRCDesign's manifest `spacerStock.gen.json`).

Unreleased. It's a part set (see docs/featurescripts/parts.md) for FRCDesignLib's Spacers & Standoffs.

## Strings

Its labels, descriptions and messages are in [spacerStock.strings.txt](spacerStock.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configuration only offers what's sold, so this shows only in the feature's own dialog.

## How it works

A piece runs from the origin up along Z, with a `mateConnector` at the origin, and a `topMateConnector` and
`bottomMateConnector` at its ends. Its part number is the 36 in. stock's of its color, which it's cut from. It weighs what
AndyMark says the stock does, 0.226 lb a foot.

## Sources

AndyMark's page: a 0.5 in. hex bore, 0.7 in. outside, aluminum 6005A-T61. FRCDesignLib's is 0.75 in. outside. The page's
weight is between the two, so measure one before relying on it. It gives no clearance on the bore: 0.51 in. is what The
Thrifty Bot says its hex spacers' are.

Blue, gold and black, which FRCDesignLib has, are no longer sold. None of the geometry has run in Onshape.
