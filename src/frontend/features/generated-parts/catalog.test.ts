import { describe, expect, it } from "vitest";
import {
    type ConfigurationResult,
    ParameterRole,
    type SearchRecord
} from "@backend/features/configurations/contract";
import { Vendor } from "@backend/features/library/vendors";
import { enumParam } from "../../../__test_utils__/configuration-fixtures";
import {
    catalogCategories,
    catalogFilters,
    catalogRowId,
    categoryExample,
    chooseCategory,
    chosenRows,
    MAX_LIST_ROWS,
    optionCounts,
    searchCatalogRows,
    toCatalog,
    VENDOR_COLUMN_ID,
    varyingColumns
} from "./catalog";

/** Socket and button heads in #8-32 and #10-32, `lengths` long each. */
function headsAndSizes(lengths: number): ConfigurationResult {
    const lengthIds = Array.from({ length: lengths }, (_, i) => `L${i}`);
    const parameters = [
        enumParam("head", ["SOCKET", "BUTTON"], {
            name: "Head",
            options: [
                { id: "SOCKET", name: "Socket head" },
                { id: "BUTTON", name: "Button head" }
            ]
        }),
        enumParam("length", lengthIds, { name: "Length" }),
        // Declared after Head, as a studio may, though a card names its head first.
        enumParam("size", ["N8", "N10"], {
            name: "Size",
            options: [
                { id: "N8", name: "#8-32" },
                { id: "N10", name: "#10-32" }
            ]
        })
    ];
    const records = ["SOCKET", "BUTTON"].flatMap((head) =>
        ["N8", "N10"].flatMap((size) =>
            lengthIds.map((length) => record({ head, size, length }))
        )
    );
    return { parameters, records };
}

function record(
    values: Record<string, string>,
    extra: Partial<SearchRecord> = {}
): SearchRecord {
    return {
        values,
        configurationKey: Object.values(values).join("-"),
        ...extra
    };
}

const SCREWS: ConfigurationResult = {
    parameters: [
        enumParam("vendor", ["GENERIC", "MCMASTER"], {
            name: "Vendor",
            options: [
                { id: "GENERIC", name: "Generic" },
                { id: "MCMASTER", name: "McMaster-Carr" }
            ]
        }),
        enumParam("length", ["IN_0_5", "IN_1_25"], {
            name: "Length",
            options: [
                { id: "IN_0_5", name: "1/2 in" },
                { id: "IN_1_25", name: "1-1/4 in" }
            ]
        }),
        enumParam("color", ["DEFAULT"], {
            name: "Color",
            role: ParameterRole.COLOR
        })
    ],
    records: [
        // The default, as `searchRecordsOf` puts it first with no values.
        record({}, { configurationKey: "", name: "#10-32 x 1/2 in" }),
        record(
            { vendor: "MCMASTER", length: "IN_1_25" },
            { name: "#10-32 x 1-1/4 in", partNumber: "92196A275" }
        ),
        record(
            { vendor: "MCMASTER", length: "IN_0_5" },
            { name: "#10-32 x 1/2 in", partNumber: "92196A269" }
        ),
        record({ vendor: "GENERIC", length: "IN_1_25" })
    ]
};

describe("catalog", () => {
    it("lays a studio's list parameters out as columns and its records as rows, in option order", () => {
        const catalog = toCatalog(SCREWS, []);

        // A role draws a part, so it's no column.
        expect(catalog.columns.map((column) => column.id)).toEqual([
            "vendor",
            "length"
        ]);
        expect(catalog.rows.map((row) => row.cells)).toEqual([
            { vendor: "Generic", length: "1/2 in" },
            { vendor: "Generic", length: "1-1/4 in" },
            { vendor: "McMaster-Carr", length: "1/2 in" },
            { vendor: "McMaster-Carr", length: "1-1/4 in" }
        ]);
        // The default's values are its parameters' defaults, and its id isn't empty.
        expect(catalog.rows[0].selection).toEqual({
            vendor: "GENERIC",
            length: "IN_0_5",
            color: "DEFAULT"
        });
        expect(catalog.rows[0].id).toBe("default");
    });

    it("shows the option a hidden parameter is locked to", () => {
        const catalog = toCatalog(
            {
                ...SCREWS,
                records: [
                    record(
                        { vendor: "MCMASTER" },
                        { locked: { length: "IN_1_25" } }
                    )
                ]
            },
            []
        );

        expect(catalog.rows.map((row) => row.cells)).toEqual([
            { vendor: "McMaster-Carr", length: "1-1/4 in" }
        ]);
    });

    it("shows a studio without a Vendor parameter its one vendor", () => {
        const nuts: ConfigurationResult = {
            parameters: [enumParam("size", ["NO_10_32"], { name: "Size" })],
            records: [record({ size: "NO_10_32" })]
        };

        const catalog = toCatalog(nuts, [Vendor.MCM]);

        expect(catalog.columns[0].id).toBe(VENDOR_COLUMN_ID);
        expect(catalog.rows[0].cells[VENDOR_COLUMN_ID]).toBe("McMaster-Carr");
        // Several vendors can't say which made each part.
        expect(toCatalog(nuts, [Vendor.MCM, Vendor.WCP]).columns).toHaveLength(
            1
        );
    });

    it("puts Vendor first, wherever the studio declares it", () => {
        const [vendor, length, color] = SCREWS.parameters;
        const catalog = toCatalog(
            { ...SCREWS, parameters: [length, color, vendor] },
            []
        );

        expect(catalog.columns.map((column) => column.id)).toEqual([
            "vendor",
            "length"
        ]);
    });

    it("keeps the rows holding every word searched for", () => {
        const catalog = toCatalog(SCREWS, []);

        expect(
            searchCatalogRows(catalog.rows, "MCMASTER 1-1/4").map(
                (row) => row.partNumber
            )
        ).toEqual(["92196A275"]);
        expect(searchCatalogRows(catalog.rows, "92196a269")).toHaveLength(1);
        expect(searchCatalogRows(catalog.rows, "  ")).toHaveLength(4);
    });

    it("keeps the rows holding each column's chosen option", () => {
        const { rows } = toCatalog(SCREWS, []);

        expect(chosenRows(rows, { length: "1-1/4 in" })).toHaveLength(2);
        expect(
            chosenRows(rows, { length: "1-1/4 in", vendor: "Generic" })
        ).toHaveLength(1);
        // A column's own choice is left out when counting its options.
        expect(
            chosenRows(
                rows,
                { length: "1-1/4 in", vendor: "Generic" },
                "vendor"
            )
        ).toHaveLength(2);
        // Nothing chosen keeps everything.
        expect(chosenRows(rows, { length: undefined })).toHaveLength(4);
    });

    it("offers a filter for each column whose rows differ, counting its options in order", () => {
        const catalog = toCatalog(SCREWS, []);
        const generic = catalog.rows.filter(
            (row) => row.cells.vendor === "Generic"
        );

        expect(
            varyingColumns(catalog.columns, generic).map((column) => column.id)
        ).toEqual(["length"]);
        expect(optionCounts(catalog.columns[1], catalog.rows)).toEqual([
            { option: "1/2 in", count: 2 },
            { option: "1-1/4 in", count: 2 }
        ]);
        expect(optionCounts(catalog.columns[0], generic)).toEqual([
            { option: "Generic", count: 2 }
        ]);
        expect(catalogRowId("")).toBe("default");
    });

    it("splits more parts than a list holds by head, then size, in option order", () => {
        const catalog = toCatalog(headsAndSizes(15), []);
        const categories = catalogCategories(catalog.columns, catalog.rows);

        expect(
            categories?.map((category) =>
                category.cells.map((cell) => cell.option)
            )
        ).toEqual([
            ["Socket head", "#8-32"],
            ["Socket head", "#10-32"],
            ["Button head", "#8-32"],
            ["Button head", "#10-32"]
        ]);
        expect(categories?.map((category) => category.rows.length)).toEqual([
            15, 15, 15, 15
        ]);
    });

    it("lists the parts once they're few enough or all of one category", () => {
        const few = toCatalog(headsAndSizes(MAX_LIST_ROWS / 4), []);
        expect(catalogCategories(few.columns, few.rows)).toBeUndefined();

        const many = toCatalog(headsAndSizes(60), []);
        const smallSockets = chosenRows(many.rows, {
            head: "Socket head",
            size: "#8-32"
        });
        expect(smallSockets.length).toBeGreaterThan(MAX_LIST_ROWS);
        expect(catalogCategories(many.columns, smallSockets)).toBeUndefined();
        // Split only by what still differs.
        const sockets = chosenRows(many.rows, { head: "Socket head" });
        expect(
            catalogCategories(many.columns, sockets)?.map((category) =>
                category.cells.map((cell) => cell.option)
            )
        ).toEqual([["#8-32"], ["#10-32"]]);
    });

    it("splits what fits a shaft by size, then bore, folding small sizes together but for common ones", () => {
        const parameters = [
            enumParam("type", ["FLANGED", "RADIAL"], { name: "Type" }),
            enumParam("bore", ["HEX", "ROUND"], { name: "Bore" }),
            enumParam("size", ["IN_1_2", "MM_8", "MM_9", "MM_10"], {
                name: "Size"
            }),
            enumParam("dimensions", ["D0"], { name: "Dimensions" })
        ];
        const some = (
            count: number,
            bore: string,
            size: string,
            extra: Partial<SearchRecord> = {}
        ) =>
            Array.from({ length: count }, (_, i) =>
                record(
                    { type: i % 2 ? "RADIAL" : "FLANGED", bore, size },
                    { configurationKey: `${bore}-${size}-${i}`, ...extra }
                )
            );
        const { columns, rows } = toCatalog(
            {
                parameters,
                records: [
                    ...some(30, "ROUND", "IN_1_2"),
                    ...some(30, "HEX", "IN_1_2"),
                    ...some(1, "HEX", "MM_8", { isCommon: true }),
                    ...some(2, "ROUND", "MM_9"),
                    ...some(1, "ROUND", "MM_10")
                ]
            },
            []
        );
        const categories = catalogCategories(columns, rows) ?? [];

        expect(
            categories.map(({ cells, rows, isCommon, isOther }) => [
                cells.map((cell) => cell.option).join(" "),
                rows.length,
                isCommon,
                isOther
            ])
        ).toEqual([
            ["IN_1_2 HEX", 30, false, false],
            ["IN_1_2 ROUND", 30, false, false],
            ["MM_8 HEX", 1, true, false],
            ["", 3, false, true]
        ]);
    });

    it("splits by one column where every column's would hold a part or two", () => {
        const sizes = Array.from({ length: 6 }, (_, i) => `S${i}`);
        const types = Array.from({ length: 10 }, (_, i) => `T${i}`);
        const { columns, rows } = toCatalog(
            {
                parameters: [
                    enumParam("type", types, { name: "Type" }),
                    enumParam("size", sizes, { name: "Size" })
                ],
                records: types.flatMap((type) =>
                    sizes.map((size) => record({ type, size }))
                )
            },
            []
        );

        expect(
            catalogCategories(columns, rows)?.map((category) =>
                category.cells.map((cell) => cell.option)
            )
        ).toEqual(sizes.map((size) => [size]));
    });

    it("filters by what the other filters leave a choice of, in column order", () => {
        const parameters = [
            enumParam("size", ["N8", "N10"], { name: "Size" }),
            enumParam("threaded", ["YES", "NO"], { name: "Fully threaded" }),
            enumParam("head", ["SOCKET", "FLAT"], { name: "Head" })
        ];
        // Only #10 sockets are sold both ways.
        const { columns, rows } = toCatalog(
            {
                parameters,
                records: [
                    record({ size: "N8", head: "SOCKET" }),
                    record({ size: "N8", head: "FLAT" }),
                    record({ size: "N10", head: "SOCKET", threaded: "YES" }),
                    record({ size: "N10", head: "SOCKET", threaded: "NO" })
                ].map((each) => ({
                    ...each,
                    locked: each.values.threaded ? undefined : { threaded: "" }
                }))
            },
            []
        );
        const filtersFor = (choices: Record<string, string>) =>
            catalogFilters(columns, rows, choices).map(
                ({ column }) => column.id
            );

        expect(filtersFor({})).toEqual(["size", "threaded", "head"]);
        expect(filtersFor({ size: "N8" })).toEqual(["size", "head"]);
        // A choice stays, to be taken back, though it's the only one left.
        expect(filtersFor({ size: "N8", head: "FLAT" })).toEqual([
            "size",
            "head"
        ]);
        expect(filtersFor({ threaded: "YES" })).toEqual(["threaded"]);
    });

    it("pictures a category by its first part, a quarter of the way up its lengths", () => {
        const { columns, rows } = toCatalog(headsAndSizes(20), []);
        const categories = catalogCategories(columns, rows) ?? [];

        expect(
            categories.map(({ rows }) => categoryExample(columns, rows).cells)
        ).toEqual([
            { head: "Socket head", size: "#8-32", length: "L5" },
            { head: "Socket head", size: "#10-32", length: "L5" },
            { head: "Button head", size: "#8-32", length: "L5" },
            { head: "Button head", size: "#10-32", length: "L5" }
        ]);

        // Another vendor's lengths don't count toward the first's.
        const screws = toCatalog(SCREWS, []);
        expect(categoryExample(screws.columns, screws.rows)).toBe(
            screws.rows[0]
        );

        const unsized = columns.filter((column) => column.id !== "length");
        expect(categoryExample(unsized, rows)).toBe(rows[0]);
    });

    it("chooses a category's options, keeping the other filters' choices", () => {
        const catalog = toCatalog(headsAndSizes(15), []);
        const [, largeSockets] =
            catalogCategories(catalog.columns, catalog.rows) ?? [];

        expect(chooseCategory({ length: "L0" }, largeSockets)).toEqual({
            length: "L0",
            head: "Socket head",
            size: "#10-32"
        });
    });
});
