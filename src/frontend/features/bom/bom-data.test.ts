import { describe, expect, it } from "vitest";
import {
    type BarCut,
    type BomAssembly,
    type BomItem,
    type BomNode,
    BomNodeKind,
    CutKind,
    type MeasuredPart,
    SectionShape
} from "@backend/features/bom/contract";
import { Unit } from "@backend/features/configurations/enums";
import { BomGroupBy } from "../../lib/ui-state";
import {
    childrenOf,
    groupItems,
    mergeParts,
    placeItems,
    type PlacedItem
} from "./bom-data";
import { toCutList, UnmeasuredReason } from "./cut-list";
import { planCuts } from "./cut-plan";
import { toCsv, toCutsTable, toPartsTable } from "./export";
import { formatAngles, stockName } from "./format";

const INCH = 0.0254;
const DISPLAY = { unit: Unit.INCH, precision: 3 };

function item(name: string, overrides: Partial<BomItem> = {}): BomItem {
    return {
        kind: BomNodeKind.ITEM,
        id: name,
        name,
        quantity: 1,
        itemKey: name,
        isMade: true,
        occurrences: [[name]],
        ...overrides
    };
}

function assembly(
    name: string,
    children: BomNode[],
    quantity = 1
): BomAssembly {
    return { kind: BomNodeKind.ASSEMBLY, id: name, name, quantity, children };
}

const ROBOT: BomNode[] = [
    assembly("Drivetrain", [
        item("Rail", { quantity: 2 }),
        assembly(
            "Module",
            [item("Bearing", { quantity: 3, isMade: false, vendor: "WCP" })],
            4
        )
    ]),
    item("Bearing", { isMade: false, vendor: "WCP", occurrences: [["B"]] }),
    item("Tape", { isMade: false })
];

describe("placeItems", () => {
    it("counts through every subassembly, for as many as are built", () => {
        const placed = placeItems(ROBOT, 2);
        expect(placed.map((each) => [each.item.name, each.count])).toEqual([
            ["Rail", 4],
            ["Bearing", 24],
            ["Bearing", 2],
            ["Tape", 2]
        ]);
        expect(mergeParts(placed)[0]).toMatchObject({
            count: 26,
            occurrences: [["Bearing"], ["B"]]
        });
    });

    it("counts one of a subassembly picked, or the whole robot once it's gone", () => {
        expect(placeItems(childrenOf(ROBOT, "Module"), 1)).toMatchObject([
            { count: 3 }
        ]);
        expect(childrenOf(ROBOT, "deleted")).toBe(ROBOT);
    });
});

describe("groupItems", () => {
    const names = (groupBy: BomGroupBy) =>
        groupItems(placeItems(ROBOT, 1), groupBy).map((group) => group.name);

    it("puts what's bought before what's made", () => {
        expect(names(BomGroupBy.VENDOR)).toEqual([
            "West Coast Products",
            "No vendor",
            "Custom parts"
        ]);
    });

    it("names an assembly by those it's in, as the BOM lists them", () => {
        expect(names(BomGroupBy.ASSEMBLY)).toEqual([
            "Top level",
            "Drivetrain",
            "Drivetrain › Module"
        ]);
    });
});

const TUBE = {
    shape: SectionShape.RECTANGLE,
    width: 2 * INCH,
    height: 1 * INCH,
    wall: 0.125 * INCH
};

function bar(inches: number, overrides: Partial<BarCut> = {}): MeasuredPart {
    return {
        kind: CutKind.BAR,
        partId: "p",
        length: inches * INCH,
        section: TUBE,
        ...overrides
    };
}

/** Places each part, measured as given; undefined for a Part Studio that wasn't. */
function cutList(
    parts: [string, MeasuredPart | undefined, Partial<PlacedItem["item"]>?][]
) {
    const placed = parts.map(([name, , overrides]) => ({
        item: item(name, {
            cut: { studioKey: name, partId: "p", isMixed: false },
            ...overrides
        }),
        count: 2,
        trail: []
    }));
    const measured = Object.fromEntries(
        parts.flatMap(([name, part]) => (part ? [[name, [part]]] : []))
    );
    return toCutList(placed, measured);
}

describe("toCutList", () => {
    it("joins cuts of the same length and stock, longest first", () => {
        const { bars } = cutList([
            ["Cross", bar(12)],
            ["Rail", bar(24)],
            ["Brace", bar(12.0001)],
            ["Steel rail", bar(24), { material: "Steel" }]
        ]);
        expect(bars).toHaveLength(2);
        expect(bars[0].rows).toMatchObject([
            { count: 2, parts: [{ item: { name: "Rail" } }] },
            {
                count: 4,
                parts: [
                    { item: { name: "Cross" } },
                    { item: { name: "Brace" } }
                ]
            }
        ]);
    });

    it("keeps mitred cuts apart from square ones, whichever end is which", () => {
        const { bars } = cutList([
            ["Square", bar(12, { angles: [0, 0] })],
            ["Mitred", bar(12, { angles: [0, 45] })],
            ["Turned", bar(12, { angles: [45, 0] })]
        ]);
        const angles = bars[0].rows.map((row) => formatAngles(row.angles));
        expect(angles).toEqual([undefined, "45° / 0°"]);
        expect(bars[0].rows[1].count).toBe(4);
    });

    it("leaves out bought parts of a set size, but not stock cut to length", () => {
        const bought = { isMade: false };
        const { bars, sheets } = cutList([
            ["Spacer", bar(0.5), bought],
            ["Shaft", bar(12), bought],
            [
                "Gusset",
                {
                    kind: CutKind.SHEET,
                    partId: "p",
                    thickness: 0.003,
                    length: 0.1,
                    width: 0.1
                },
                bought
            ]
        ]);
        expect(bars[0].rows.map((row) => row.parts[0].item.name)).toEqual([
            "Shaft"
        ]);
        expect(sheets).toEqual([]);
    });

    it("lists what it can't size, rather than dropping it", () => {
        const { unmeasured } = cutList([
            ["Refused", undefined],
            [
                "Several sizes",
                bar(12),
                {
                    cut: {
                        studioKey: "Several sizes",
                        partId: "p",
                        isMixed: true
                    }
                }
            ]
        ]);
        expect(unmeasured.map((part) => [part.item.name, part.reason])).toEqual(
            [
                ["Refused", UnmeasuredReason.FAILED],
                ["Several sizes", UnmeasuredReason.MIXED]
            ]
        );
    });
});

describe("stockName", () => {
    it.each([
        [TUBE, "2 × 1 × 0.125 in tube"],
        [{ ...TUBE, wall: undefined }, "2 × 1 in bar"],
        [{ ...TUBE, shape: SectionShape.PROFILE }, "2 × 1 × 0.125 in profile"],
        [
            {
                shape: SectionShape.HEX,
                width: 0.5 * INCH,
                height: 0.5 * INCH
            },
            "0.5 in hex"
        ]
    ])("names %j as someone would ask for it", (section, name) => {
        expect(stockName({ section }, DISPLAY)).toBe(name);
    });
});

describe("planCuts", () => {
    const rows = (...cuts: [length: number, count: number][]) =>
        cuts.map(([length, count]) => ({
            length,
            count,
            parts: [],
            occurrences: []
        }));

    it("fits short cuts into what the long ones leave", () => {
        const plan = planCuts(rows([60, 2], [30, 2]), 100, 0);
        expect(plan.sticks).toMatchObject([
            {
                count: 2,
                cuts: [
                    { length: 60, count: 1 },
                    { length: 30, count: 1 }
                ],
                left: 10
            }
        ]);
    });

    it("counts the saw's cut between two pieces, but not one that ends the stock", () => {
        expect(planCuts(rows([50, 2]), 100, 0).sticks[0].count).toBe(1);
        expect(planCuts(rows([50, 2]), 100, 1).sticks[0].count).toBe(2);
        expect(planCuts(rows([100, 1]), 100, 1).tooLong).toBe(0);
    });

    it("counts what's longer than the stock", () => {
        const plan = planCuts(rows([120, 3], [50, 1]), 100, 0);
        expect(plan.tooLong).toBe(3);
        expect(plan.sticks).toHaveLength(1);
    });
});

describe("the exported tables", () => {
    it("names the assembly where parts are split by one, and drops blank columns", () => {
        const groups = groupItems(
            placeItems(ROBOT, 1),
            BomGroupBy.ASSEMBLY
        ).map((group) => ({ ...group, items: mergeParts(group.items) }));
        const [header, ...lines] = toPartsTable(groups, true);
        expect(header).toEqual(["Assembly", "Name", "Quantity", "Vendor"]);
        expect(lines).toContainEqual([
            "Drivetrain › Module",
            "Bearing",
            "12",
            "WCP"
        ]);
    });

    it("gives lengths as bare numbers, in the unit its header names", () => {
        const table = toCutsTable(
            [{ key: "all", items: cutList([["Rail", bar(24)]]) }],
            DISPLAY
        );
        expect(table).toEqual([
            ["Stock", "Parts", "Quantity", "Length (in)"],
            ["2 × 1 × 0.125 in tube", "Rail", "2", "24"]
        ]);
    });

    it("quotes a cell a spreadsheet would split or run", () => {
        expect(toCsv([['Plate, 1/4"', "=SUM(A1)"]])).toBe(
            `"Plate, 1/4""",'=SUM(A1)`
        );
    });
});
