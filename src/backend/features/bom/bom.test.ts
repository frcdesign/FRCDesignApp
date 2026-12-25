import { describe, expect, it } from "vitest";
import type {
    OnshapeBomItemSource,
    OnshapeBomRow
} from "../../lib/onshape/types";
import { Vendor } from "../library/vendors";
import { type LibraryParts, toBomReport } from "./bom";
import { parseOccurrences } from "./bom-tree";
import { type BomAssembly, type BomItem, BomNodeKind } from "./contract";

const HEADERS = [
    { id: "h-name", name: "Name", propertyName: "name" },
    { id: "h-qty", name: "Quantity", propertyName: "quantity" },
    { id: "h-vendor", name: "Vendor", propertyName: "vendor" },
    { id: "h-number", name: "Part number", propertyName: "partNumber" },
    { id: "h-material", name: "Material", propertyName: "material" },
    { id: "h-description", name: "Description", propertyName: "description" }
];

const LIBRARY: LibraryParts = {
    documentIds: new Set(["library"]),
    tabs: new Map([
        ["shaft", { vendor: Vendor.WCP, isCutToLength: true }],
        ["bearing", { vendor: Vendor.REV, isCutToLength: false }]
    ])
};

interface RowOptions {
    depth?: number;
    cells?: Record<string, unknown>;
    source?: OnshapeBomItemSource;
}

function row(name: string, options: RowOptions = {}): OnshapeBomRow {
    return {
        indentLevel: options.depth ?? 0,
        itemSource: {
            documentId: "robot",
            wvmType: "w",
            wvmId: "main",
            elementId: `${name}-studio`,
            partId: `${name}-part`,
            sourceElementMicroversionId: `${name}-edit`,
            ...options.source
        },
        headerIdToValue: { "h-name": name, ...options.cells }
    };
}

function subassembly(name: string, options: RowOptions = {}): OnshapeBomRow {
    return row(name, {
        ...options,
        source: { partId: undefined, ...options.source }
    });
}

const report = (...rows: OnshapeBomRow[]) =>
    toBomReport({ headers: HEADERS, rows }, LIBRARY);

const item = (options: RowOptions, name = "Part") =>
    report(row(name, options)).children[0] as BomItem;

describe("parseOccurrences", () => {
    it("reads a path joined by slashes, as an array, or under `path`", () => {
        expect(
            parseOccurrences(["M1/M2", ["M3", "M4"], { path: ["M5"] }])
        ).toEqual([["M1", "M2"], ["M3", "M4"], ["M5"]]);
    });

    it.each([undefined, null, "M1", [""], [[]], [{ path: "M1" }], [3]])(
        "has no occurrences for %j",
        (value) => {
            expect(parseOccurrences(value)).toEqual([]);
        }
    );
});

describe("toBomReport", () => {
    it("nests subassemblies, each node with an id of its own", () => {
        const { children } = report(
            subassembly("Drivetrain", { cells: { "h-qty": 2 } }),
            row("Rail", { depth: 1, cells: { "h-qty": 4 } }),
            row("Rail")
        );

        expect(children).toMatchObject([
            {
                kind: BomNodeKind.ASSEMBLY,
                name: "Drivetrain",
                quantity: 2,
                children: [{ name: "Rail", quantity: 4 }]
            },
            { name: "Rail", quantity: 1 }
        ]);
        const ids = [
            children[0].id,
            (children[0] as BomAssembly).children[0].id,
            children[1].id
        ];
        expect(new Set(ids).size).toBe(3);
    });

    it("lists an assembly bought whole as one item", () => {
        const { children, studios } = report(
            subassembly("Library gearbox", {
                source: { documentId: "library" }
            }),
            row("Gear", { depth: 1, source: { documentId: "library" } }),
            subassembly("Swerve module", { cells: { "h-vendor": "SDS" } }),
            row("Fork", { depth: 1 }),
            subassembly("Shown as one"),
            subassembly("Our arm", { cells: { "h-vendor": "Custom" } }),
            row("Tube", { depth: 1 })
        );

        expect(children.map((node) => [node.name, node.kind])).toEqual([
            ["Library gearbox", BomNodeKind.ITEM],
            ["Swerve module", BomNodeKind.ITEM],
            ["Shown as one", BomNodeKind.ITEM],
            ["Our arm", BomNodeKind.ASSEMBLY]
        ]);
        expect(Object.values(studios)).toMatchObject([
            { elementId: "Tube-studio" }
        ]);
    });

    it.each([
        ["its own", { cells: { "h-vendor": "REV Robotics" } }, "REV"],
        ["one the app doesn't know", { cells: { "h-vendor": "Acme" } }, "Acme"],
        ["its part number's", { cells: { "h-number": "WCP-0001" } }, "WCP"],
        [
            "its library's",
            { source: { documentId: "library", elementId: "bearing" } },
            "REV"
        ]
    ])("gives a part the vendor that's %s", (_, options, vendor) => {
        expect(item(options)).toMatchObject({ vendor, isMade: false });
    });

    it("takes a part with no vendor to be the team's, unless it's from a library", () => {
        expect(item({}).isMade).toBe(true);
        expect(item({ cells: { "h-vendor": "Custom" } }).isMade).toBe(true);
        expect(item({ source: { isStandardContent: true } }).isMade).toBe(
            false
        );
        expect(item({ source: { documentId: "library" } }).isMade).toBe(false);
    });

    it("links to a description that's a store's page, else the vendor's", () => {
        const cells = { "h-number": "WCP-0001" };
        expect(item({ cells }).url).toContain("wcproducts.com");
        const store = "https://example.com/tube";
        expect(item({ cells: { ...cells, "h-description": store } }).url).toBe(
            store
        );
    });

    it("counts a bought part once, whichever Part Studio it's from", () => {
        const cells = { "h-number": "WCP-0001" };
        const keys = report(
            row("Bearing", { cells, source: { elementId: "a" } }),
            row("Bearing", { cells, source: { elementId: "b" } }),
            row("Shaft, 12 in", { cells }),
            row("Plate", { source: { elementId: "a" } }),
            row("Plate", { source: { elementId: "b" } })
        ).children.map((node) => (node as BomItem).itemKey);
        expect(keys[0]).toBe(keys[1]);
        expect(new Set(keys).size).toBe(4);
    });

    it("measures the team's parts at the edit the BOM read, and a library's cut to length", () => {
        const library = { documentId: "library", wvmType: "v", wvmId: "v1" };
        const { children, studios } = report(
            row("Plate", {
                source: {
                    configuration: "size=big",
                    distinctConfigurations: ["size=big", "size=small"]
                }
            }),
            row("Shaft", { source: { ...library, elementId: "shaft" } }),
            row("Bearing", { source: { ...library, elementId: "bearing" } }),
            row("Screw", { source: { isStandardContent: true } })
        );

        const [plate, shaft, ...uncut] = children as BomItem[];
        expect(plate.cut).toMatchObject({
            partId: "Plate-part",
            isMixed: true
        });
        expect(studios[plate.cut!.studioKey]).toEqual({
            documentId: "robot",
            instanceType: "w",
            instanceId: "main",
            elementId: "Plate-studio",
            elementMicroversionId: "Plate-edit",
            configuration: "size=big"
        });
        expect(shaft.cut?.isMixed).toBe(false);
        expect(studios[shaft.cut!.studioKey]).not.toHaveProperty(
            "elementMicroversionId"
        );
        expect(uncut.map((each) => each.cut)).toEqual([undefined, undefined]);
    });
});
