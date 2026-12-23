# Shoulder screws

Research for `fastenerShoulderScrew`, one Shoulder screw part to replace the five in FRCDesignLib's Fasteners group. It's
in the `fasteners` part set, and hasn't been tried in Onshape.

## What teams insert

From FRCDesignLib, over the year to 2026-12-23 (`fs cots shoulder --details`). ConfigLib has none.

| Part | Inserts | Shoulder | Thread | Lengths |
| --- | --- | --- | --- | --- |
| Standard Profile (MCM) | 1095 | 1/4 in | #10-24, #10-32 | 1/8 to 6 in; 1/4 to 2 in |
| Ultra Low Profile (WCP) | 343 | 1/4 in, 6 mm | #10-32, #8-32 | 3/8 and 7/8 in; 4 mm |
| Low Profile (MCM) | 337 | 1/4 in | #10-24 | 1/4 to 1 1/2 in |
| Low Profile (WCP) | 244 | 3/8 in | 5/16-18, 5/16-24 | 5/16 and 3/8 in; 3/8 in |
| Ultra Low Profile (MCM) | 184 | 1/4 in | #10-24 | 1/4 to 1 1/2 in |

Every option and part number is in `featurescripts/fasteners/vendor/frcdesign-shoulder-screws.json`. FRCDesign
counted options for only 161 of the MCM standard's inserts, so its sizes can't be ranked against the others'. Those split
evenly between #10-32 (87) and #10-24 (74).

## Dimensions

From McMaster-Carr's tables (`vendor/mcmaster-shoulder-screws.json`, beside the above), and matched by its STEP models in
`vendor/`. In inches:

| Shoulder | Thread | Thread length | Head diameter | Head height: standard, low, ultra low | Hex |
| --- | --- | --- | --- | --- | --- |
| 1/4 | #10-24 | 3/8 | 3/8 | 3/16, 1/8, 1/16 | 1/8 |
| 1/4 | #10-32 | 1/4, or 5/32 (94361A) | 3/8 | 3/16, 1/8, 1/16 | 1/8 |
| 5/16 | 1/4-20 | 7/16 | 7/16 | 7/32, 9/64, 5/64 | 5/32 |
| 3/8 | 5/16-18 | 1/2 | 9/16 | 1/4, 11/64, 5/64 | 3/16 |

- #10-32's low and ultra low heads are read from stainless screws (90337A, 90318A). McMaster-Carr's #10-32 page lists no
  low or ultra low steel ones.
- FRCDesign's #10-32 lengths mix two series: 91259A at 1/4, 1/2, 3/4 and 1 in, and the short thread 94361A at the rest.
  So thread length depends on the part, not only its thread size.
- Steel shoulders are 0.002 to 0.004 in under their nominal diameter, and the stainless precision ones 0 to 0.001 in.

McMaster-Carr's models draw each shoulder at its nominal diameter. Measured from them:

- A standard or low head's socket is about half its height deep. An ultra low head's goes on into the shoulder: 0.095 in
  for a 1/4 in shoulder and 0.157 in for a 3/8 in one. The 5/16 in one's 0.125 in is interpolated.
- The neck between shoulder and thread is about the thread's minor diameter across, and 1.3 threads long.

WCP publishes no models of its shoulder screws. Its documentation's drawing has the ultra low head 0.063 in tall and the
low one 0.167 in. Scaled from it, they are 3/8 and 9/16 in across, on threads 3/8 and 1/2 in long. WCP-0574's 1/8 in hex
is assumed.

REV-29-1237's STEP file (`vendor/REV-29-1237.STEP`) is McMaster-Carr's own model of 91273A126: a 1/4 in shoulder, 3/8 in
long, on a 1/4-20 thread. Measured from it:

- The head is 3/8 across and 3/16 tall, with a chamfer 0.012 in around its top.
- The socket is half the head's height deep, as a socket head screw's is here.
- The tip has a 1/32 in chamfer at 45 degrees.
- A neck 0.2 in across runs 0.0375 in under the head, and one 0.184 in across between the shoulder and the thread.

## Beyond FRCDesign's

| Vendor | Screw | Source |
| --- | --- | --- |
| McMaster-Carr | 1/4 x 5/8 in #10-24, standard: 91259A539 | FRCDesign offers it with no part number |
| McMaster-Carr | 5/16 in, 1/4-20 and 3/8 in, 5/16-18: standard, low, ultra low (91259A, 94328A, 90969A) | Its tables |
| McMaster-Carr | 1/4 in, #10-32, low and ultra low stainless (90337A, 90318A) | Its tables |
| WCP | 1/4 x 21/32 in and 23/32 in #10-32, ultra low: WCP-0524, WCP-2170 | Its store |
| REV | 1/4 x 3/8 in, 1/4-20: REV-29-1237 | Model and drawing in `vendor/`; its store has no page for it |
| AndyMark | 3/8 x 3/8 in, 5/16-18, nylon patch: am-1617 | Its shoulder diameter is inferred from its photo, hex and weight |

Left out:

- AndyMark's am-1274, am-1423 and am-1684 are discontinued.
- ThriftyBot's ELEV-SLIDE-004 is a spare for its V1 elevator blocks alone.
- McMaster-Carr's short, fine threads (94361A) on 5/16 and 3/8 in shoulders, and its 18-8 stainless standard heads
  (90298A), metric and coated ones.
- goBILDA's shoulder standoffs (1503 Series) are standoffs.

## The part

- **Inputs**: Vendor, Shoulder diameter, Head profile, Thread, Shoulder length. Each shows only what's made, as the
  Screw's do. Where McMaster-Carr sells a length in two thread lengths, it's 91259A's, as FRCDesign's is.
- **Geometry**: the head, shoulder, neck and thread are one revolved profile (`shoulderScrewProfile`). The neck under
  the head isn't modeled.
- **Seat**: the origin is under the head, as the Screw's is. `bottomMateConnector` is on the shoulder's end, where it
  seats on the tapped part, pointing out of the shoulder.
