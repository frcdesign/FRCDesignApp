# Shoulder screws

Research for a single Shoulder screw part, to replace the five in FRCDesignLib's Fasteners group. Nothing is built yet.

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

From McMaster-Carr's part pages (`vendor/mcmaster-shoulder-screws.json`, beside the above). In inches:

| Shoulder | Thread | Thread length | Head diameter | Head height: standard, low, ultra low | Hex |
| --- | --- | --- | --- | --- | --- |
| 1/4 | #10-24 | 3/8 | 3/8 | 3/16, 1/8, 1/16 | 1/8 |
| 1/4 | #10-32 | 1/4, or 5/32 (94361A) | 3/8 | 3/16, 1/8, 1/16 | 1/8 |
| 5/16 | 1/4-20 | 7/16 | 7/16 | 7/32, not read | 5/32 |
| 3/8 | 5/16-18 | 1/2 | 9/16 | 1/4, 11/64, 5/64 | 3/16 |

- #10-32's low and ultra low heads are read from stainless screws (90337A, 90318A). McMaster-Carr's #10-32 page lists no
  low or ultra low steel ones.
- FRCDesign's #10-32 lengths mix two series: 91259A at 1/4, 1/2, 3/4 and 1 in, and the short thread 94361A at the rest.
  So thread length depends on the part, not only its thread size.
- Steel shoulders are 0.002 to 0.004 in under their nominal diameter, and the stainless precision ones 0 to 0.001 in.

REV-29-1237's STEP file (`vendor/REV-29-1237.STEP`) is McMaster-Carr's own model of 91273A126: a 1/4 in shoulder, 3/8 in
long, on a 1/4-20 thread. Measured from it:

- The head is 3/8 across and 3/16 tall, with a chamfer 0.012 in around its top.
- The socket is half the head's height deep, as a socket head screw's is here.
- The tip has a 1/32 in chamfer at 45 degrees.
- A neck 0.2 in across runs 0.0375 in under the head, and one 0.184 in across between the shoulder and the thread.

## Gaps to fill

| Vendor | Screw | Status |
| --- | --- | --- |
| McMaster-Carr | 1/4 x 5/8 in #10-24, standard: 91259A539 | Confirmed; FRCDesign offers it with no part number |
| WCP | 1/4 x 21/32 in and 23/32 in #10-32, ultra low: WCP-0524, WCP-2170 | Sold; missing from FRCDesign's |
| McMaster-Carr | 3/8 in, 5/16-18: standard, low, ultra low (91259A, 94328A, 90969A) | Series confirmed; lengths needed |
| McMaster-Carr | 5/16 in, 1/4-20, standard (91259A) | Series confirmed; lengths needed |
| McMaster-Carr | 1/4 in, #10-32, low and ultra low stainless (90337A, 90318A) | Series confirmed; lengths needed |
| REV | 1/4 x 3/8 in, 1/4-20: REV-29-1237 | Model and drawing in `vendor/` |
| AndyMark | 3/8 in long, 5/16-18, nylon patch: am-1617 | Sold; its page gives no shoulder diameter |

Left out:

- AndyMark's am-1274, am-1423 and am-1684 are discontinued.
- ThriftyBot's ELEV-SLIDE-004 is a spare for its V1 elevator blocks alone.
- goBILDA's shoulder standoffs (1503 Series) are standoffs.

## Proposed part

A `fastenerShoulderScrew` feature and a Shoulder screw studio in the `fasteners` part set.

- **Inputs**: Vendor, Shoulder diameter, Head profile, Thread, Shoulder length. Each shows only what's made, as the
  Screw's do.
- **Geometry**: revolve the head, shoulder and thread, cut the socket, and add a cosmetic thread. The screw's
  `addSocket` and threading cover the last two.
- **Seat**: the origin is under the head, as the Screw's is. A second mate connector goes on the shoulder's end, where
  it seats on the tapped part (`bottomMateConnector`).

## Still needed

- McMaster-Carr's lengths and part numbers for the series marked above. Its category pages list filters, not rows.
- McMaster-Carr's models. A browser that isn't signed in gets a login page:
  91259A542, 94361A112, 94328A911, 90969A110 and 91259A624.
- WCP's head dimensions, from its models of WCP-0473, WCP-0574 and WCP-0106. Its product data has none.
