# Spacers

## Summary

Round spacers for #10 to 1/2 in screws and shafts, #10-32 standoffs, and motor spacers, generated for FRCDesignApp from what WCP, AndyMark,
REV, SWYFT, McMaster-Carr and The Thrifty Bot sell, each one part. Files: `spacers.fs` (the features), `spacerTables.ts` (the catalog: the enums and data in
`spacerTables.gen.fs`, the Part Studios' configurations, and FRCDesign's manifest `spacers.gen.json`).

Unreleased. It's a part set (`[parts.spacers]`, see docs/featurescripts/parts.md), for FRCDesignLib's Spacers &
Standoffs. Spacers for shafts are the `shaftSpacers` set's (`featurescripts/shaftHardware/`).

| Studio | Feature | Inputs after Vendor |
| --- | --- | --- |
| `spacer` | `librarySpacer` | Screw, Material, Outside, Length |
| `standoff` | `libraryStandoff` | Shape, Outside, Length |
| `motorSpacer` | `libraryMotorSpacer` | Bolt circle, Length |

## Strings

Its labels, descriptions and messages are in [spacers.strings.txt](spacers.strings.txt), which `fs gen` writes.

| Message | When | Highlights | Closest std error |
| --- | --- | --- | --- |
| Selected vendor does not sell this combination, change the highlighted input. | The vendor sells no such part | The first input nothing is sold with | none |

The configurations only offer what's sold, so this shows only in the features' own dialogs.

## Parts

| Vendor | Spacers | Standoffs |
| --- | --- | --- |
| WCP | 20, aluminum, 0.196 in hole | 7 of 3/8 in hex, 4 of 1/2 in hex |
| AndyMark | 30, aluminum, nylon, steel or brass: 21 for #10, 5 for 1/4 in, 3 for 3/8 in, 1 for 1/2 in | 2 hex, 4 round |
| REV | 8, nylon | 14 of 3/8 in hex, 12 of 1/2 in rounded hex |
| SWYFT | | 9 of 7 mm round |
| McMaster-Carr | 38, aluminum, 0.192 in hole | 33 of 3/8 in hex, 25 of 1/4 in hex, 24 of 1/4 in round |

The motor spacers are The Thrifty Bot's: TTB-0286, 1-1/8 in long on a 2 in bolt circle, and TTB-0293, 1 in long on a Kraken
X44's. TTB-0286 comes in pairs, and it's one here. WCP's are for Krakens: WCP-1465 and WCP-1462 for the X60, WCP-2082 and
WCP-2083 for the X44, and WCP-1733 for both.

AndyMark's am-1519 is a shoulder spacer, with a flange at its bottom.

A size a store rounds to three places is the 32nd it's nearest. Parts their stores mark discontinued are left out, and
`spacerTables.ts` refuses one that becomes so.

## How it works

Each part runs from the origin up along Z, with a `mateConnector` at the origin, and a `topMateConnector` and
`bottomMateConnector` at its ends, pointing out of it. A hex's corner is on X. Its holes are marked with their sizes
(`markHolesAt`).

WCP's motor spacers lie on what they're screwed to at the origin, their boss below. Their outlines and pockets are their STEP
files' (`lib/wcpMotorSpacers.ts`), but a flare which ends touching the outside is cut 15° short of it. Their black finish is assumed.

The Thrifty Bot's is half a ring, 1/8 in thick, with a post at each end and in its middle, on the bolt circle about Z. Its STEP
file's fillets at the posts' feet are left out, and the X44's reliefs for its screws' heads.

REV's 1/2 in rounded hex ones are its shafts with tapped ends, in Aluminum - 7075, their corners rounded to 13.75 mm. It
taps them 1/2 in deep; they're shown threaded right through, like its others.

A standoff is drilled and tapped right through, or from each end (`threadDepth`), ending in a drill point. REV's are
drilled through: at its longer lengths, only that has the weights its page gives, within 3%.

## Issues found

Assumed (`TODO: assumed` in the source):

- REV's spacers' hole, 0.196 in. Its page gives only their outside, and their weights agree with it.
- REV's standoffs are shown threaded as far as they're drilled. How deep they're really tapped isn't given.
- WCP's 3/8 in standoffs are tapped 3/4 in deep, as CTRE's page says WCP-0573 is at least.
- SWYFT's standoffs are tapped 3/8 in deep, the least its drawing allows. Its 3/4 in one is threaded right through.
- AndyMark's am-1613, am-1701, am-1702 and am-1704 are round: their titles give a diameter, where others say hex.
- McMaster-Carr's are FRCDesignLib's sizes, not checked against its pages: spacers 3/8 in outside, and standoffs tapped
  right through up to 1 in long and 1/2 in from each end past it.

- McMaster-Carr's 1/4 in standoffs are tapped as its 3/8 in ones. FRCDesignLib gives 93330A474 for both a 3/4 in and a 1/8 in round
  one. It's taken as 3/4 in, between its neighbors' numbers, and the 1/8 in one is left out.

Left out: AndyMark's #8 spacers and most of its 3/8 in ones, which it discontinued, its Churro spacers, REV's 36 in standoff stock.
Custom ones are the `customSpacers` set's.

None of the geometry has run in Onshape.
