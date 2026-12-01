/** Belt tables for robotBelt and robotPulley. Run `npm run fs -- gen` after editing. */

import { Enum, Node, Table, Value, inch, mm } from "../../../fs/src/cli/tables.ts";

export const BeltType = new Enum("BeltType", ["_2_MM_GT2", "_3_MM_GT2", "_3_MM_HTD", "_5_MM_HTD", "RT25"]);

export function teethNode(teeth: number[]): Node {
    return new Node(
        "teeth",
        teeth.map((count) => new Value(`${count}T`, { beltTeeth: String(count) }))
    );
}

/** Maps each supplier to the tooth counts of the belts it sells. "Custom" is always added. */
export function supplierNode(suppliers: [string, number[]][]): Node {
    const entries = suppliers.map(([name, teeth]) => new Value(name, {}, teethNode(teeth)));
    // Custom needs no value, since it can be determined from the path
    return new Node("supplier", [...entries, new Value("Custom")], { displayName: "Belt supplier" });
}

export function widthNode(widthsMm: number[]): Node {
    return new Node(
        "width",
        widthsMm.map((width) => new Value(`${width} mm`, { beltWidth: mm(width) })),
        { displayName: "Belt width" }
    );
}

export const beltType = new Node(
    "beltType",
    [
        new Value("2mm GT2", { beltType: BeltType.get("_2_MM_GT2"), beltWidth: mm(6) }),
        new Value("3mm GT2", { beltType: BeltType.get("_3_MM_GT2"), beltWidth: mm(9) }),
        new Value("3mm HTD", { beltType: BeltType.get("_3_MM_HTD"), beltWidth: mm(15) }),
        new Value("5mm HTD", { beltType: BeltType.get("_5_MM_HTD") }, widthNode([9, 15, 18])),
        new Value("RT25", { beltType: BeltType.get("RT25"), beltWidth: inch(0.5) })
    ],
    { displayName: "Belt type", default: "5mm HTD" }
);

export const belt = beltType.withNext({
    "2mm GT2": supplierNode([
        // vendor/goBILDA-2mm-GT2-belts.md
        [
            "goBILDA",
            [
                44, 68, 92, 108, 116, 132, 140, 156, 164, 180, 188, 204, 209, 212, 228, 233, 236, 252, 257, 276, 300,
                324
            ]
        ]
    ]),
    "3mm GT2": supplierNode([
        [
            "WCP",
            [
                45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 140, 150, 160, 170, 180,
                190, 200
            ]
        ],
        ["REV", [55, 85, 105, 120, 145, 184, 210, 270]]
    ]),
    "3mm HTD": supplierNode([["goBILDA", [68, 84, 100, 116, 132, 148, 164, 180, 212, 228, 244, 260, 276, 292]]]),
    "5mm HTD": widthNode([9, 15, 18]).withNext({
        "9 mm": supplierNode([
            [
                "WCP",
                [
                    30, 35, 40, 43, 45, 50, 53, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 104, 105, 110, 115, 120,
                    125, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 225, 230,
                    240, 250, 260, 270, 280, 290, 300
                ]
            ],
            [
                "AndyMark",
                [
                    30, 35, 40, 45, 48, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 91, 93, 95, 100, 105, 106, 110, 115,
                    120, 121, 125, 130, 135, 136, 140, 145, 150, 152, 160, 167, 170, 180, 190, 200, 225, 250
                ]
            ],
            [
                "The Thrifty Bot",
                [
                    35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140,
                    145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250, 260, 270, 280,
                    290, 300
                ]
            ],
            [
                "goBILDA",
                [
                    43, 45, 49, 53, 55, 59, 63, 64, 68, 72, 74, 76, 78, 82, 84, 85, 89, 92, 94, 97, 101, 104, 107, 112
                ]
            ]
        ]),
        "15 mm": supplierNode([
            [
                "WCP",
                [
                    30, 35, 40, 45, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 104, 105, 110, 115, 120, 125, 130,
                    135, 140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 225, 230, 240, 250,
                    260, 270, 280, 290, 300
                ]
            ],
            [
                "AndyMark",
                [
                    30, 35, 40, 45, 50, 55, 60, 64, 65, 70, 75, 78, 80, 85, 90, 95, 100, 104, 105, 107, 110, 115, 117,
                    120, 125, 130, 131, 135, 140, 145, 150, 151, 160, 170, 180, 190, 200, 210, 220, 225, 230, 240, 250
                ]
            ],
            [
                "The Thrifty Bot",
                [
                    35, 40, 45, 50, 55, 60, 64, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135,
                    140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 210, 220, 230, 240, 250, 260, 270,
                    280, 290, 300
                ]
            ]
        ]),
        "18 mm": supplierNode([])
    }),
    RT25: supplierNode([
        [
            "REV",
            [
                32, 36, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184, 192, 200,
                208, 216
            ]
        ]
    ])
});

// Both widths of double sided belt come in the same lengths from the same suppliers
export const DOUBLE_BELT_TEETH = [100, 125, 150, 175, 200, 250, 300];
export const doubleBeltSuppliers = supplierNode([
    ["WCP", DOUBLE_BELT_TEETH],
    ["The Thrifty Bot", DOUBLE_BELT_TEETH]
]);

export const doubleBelt = new Node(
    "beltType",
    [
        new Value(
            "5mm HTD",
            { beltType: BeltType.get("_5_MM_HTD"), pitch: mm(5) },
            widthNode([9, 15]).withNext(doubleBeltSuppliers)
        )
    ],
    { displayName: "Belt type" }
);

export const CONTENTS = [
    BeltType,
    new Table("beltTable", belt),
    new Table("doubleBeltTable", doubleBelt),
    new Table("beltTypeTable", beltType)
];
