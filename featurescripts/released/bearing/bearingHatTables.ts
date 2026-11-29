/** Tables for robotBearingHat. Run `npm run fs -- gen` after editing. */

import { Node, Table, Value, inch, string } from "../../../fs/src/cli/tables.ts";
import { pyFormatG } from "../../../fs/src/util/pyformat.ts";

export const BORES: Record<string, number> = { "0.875 in": 0.875, "1.125 in": 1.125 };
// The hat widths available for each bore, in inches
export const WIDTHS: Record<string, number[]> = { "0.875 in": [1.25, 2], "1.125 in": [1.5, 2] };

export function boreNode(withWidths: boolean): Node {
    return new Node(
        "bore",
        Object.entries(BORES).map(
            ([name, diameter]) =>
                new Value(name, { boreDiameter: inch(diameter) }, withWidths ? widthNode(WIDTHS[name]!) : null)
        ),
        { default: "1.125 in" }
    );
}

export function widthNode(widths: number[]): Node {
    return new Node(
        "width",
        widths.map((width) => new Value(`${pyFormatG(width)} in`, { width: inch(width) })),
        { default: `${pyFormatG(widths[widths.length - 1]!)} in` }
    );
}

/** The fit of a #10 fastener, plus any other values. */
export function fitNode(values: Record<string, string> = {}): Node {
    return new Node(
        "fit",
        [
            new Value("Close", { holeDiameter: string("0.196 in"), ...values }),
            new Value("Free", { holeDiameter: string("0.201 in"), ...values })
        ],
        { displayName: "Fastener fit" }
    );
}

// #10 tap drill diameters, by pitch
export const TAP_DRILLS: Record<string, string> = { "24 tpi (UNC)": "0.1495 in", "32 tpi (UNF)": "0.1590 in" };

/** Without a fit (a COTS hat's single hole), the hole is just the tap drill diameter. */
export function threadNode(withFit: boolean): Node {
    return new Node(
        "pitch",
        Object.entries(TAP_DRILLS).map(
            ([name, drill]) =>
                new Value(
                    name,
                    withFit ? {} : { holeDiameter: string(drill) },
                    withFit ? fitNode({ tapDrillDiameter: string(drill) }) : null
                )
        ),
        { displayName: "Threads/inch", default: "32 tpi (UNF)" }
    );
}

export function holeNode(tapped: Node): Node {
    return new Node("holeType", [new Value("Clearance", {}, fitNode()), new Value("Tapped", {}, tapped)], {
        displayName: "Hole type"
    });
}

export const CONTENTS = [
    new Table("bearingHatTable", boreNode(true)),
    new Table("boreTable", boreNode(false)),
    new Table("holeTable", holeNode(threadNode(true))),
    new Table("singleClearanceHoleTable", fitNode()),
    new Table("singleHoleTable", holeNode(threadNode(false)))
];
