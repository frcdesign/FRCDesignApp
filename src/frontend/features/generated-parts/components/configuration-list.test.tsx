import { describe, expect, it, onTestFinished, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { InsertableOut } from "@backend/features/library/contract";
import type {
    ConfigurationResult,
    Selection
} from "@backend/features/configurations/contract";
import { Vendor } from "@backend/features/library/vendors";
import { ElementType } from "@backend/lib/onshape/element-type";
import { UseSource } from "@backend/features/analytics/usage";
import { toKey, toSelection } from "@backend/features/configurations/selection";
import { enumParam } from "../../../../__test_utils__/configuration-fixtures";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { apiPost } from "../../../lib/api-client";
import { setEmulatedElementType } from "../../../lib/onshape-emulation";
import { configurationQueryKey } from "../../../lib/query-keys";
import {
    ConfigurationView,
    getUiState,
    updateUiState
} from "../../../lib/ui-state";
import { InsertMenuContent } from "../../insert/components/insert-menu";
import { ConfigurationList } from "./configuration-list";

vi.mock("../../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryId: () => "frc-design-lib"
}));

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(() => new Promise(() => undefined)),
    apiPost: vi.fn(() => new Promise(() => undefined))
}));

function insertable(id: string, vendors: Vendor[]): InsertableOut {
    return {
        id,
        elementId: id,
        groupId: "group",
        documentId: "doc",
        versionId: "v",
        path: {
            documentId: "doc",
            instanceType: "v",
            instanceId: "v",
            elementId: id
        },
        name: id,
        microversionId: "mv",
        isVisible: true,
        supportsFasten: true,
        elementType: ElementType.PART_STUDIO,
        isConfigurable: true,
        isGenerated: true,
        vendors
    };
}

const SCREW = insertable("screw", [Vendor.MCM]);
const BOLT = insertable("bolt", [Vendor.MCM]);
const ODD_BOLT = insertable("odd-bolt", [Vendor.MCM]);
const LENGTH_FIRST = insertable("length-first", [Vendor.MCM]);
const NUT = insertable("nut", [Vendor.MCM]);
const PRINTED_BELT = insertable("belt", [Vendor.CUSTOM]);

const SCREW_PARAMETERS = [
    enumParam("vendor", ["GENERIC", "MCMASTER"], {
        name: "Vendor",
        options: [
            { id: "GENERIC", name: "Generic" },
            { id: "MCMASTER", name: "McMaster-Carr" }
        ]
    }),
    enumParam("length", ["IN_0_5", "IN_1"], {
        name: "Length",
        options: [
            { id: "IN_0_5", name: "1/2 in" },
            { id: "IN_1", name: "1 in" }
        ]
    })
];
const NUT_PARAMETERS = [
    enumParam("type", ["HEX", "NYLOCK"], {
        name: "Type",
        options: [
            { id: "HEX", name: "Hex" },
            { id: "NYLOCK", name: "Nylock" }
        ]
    })
];

const GENERIC_1_IN = toKey(
    toSelection({ vendor: "GENERIC", length: "IN_1" }, SCREW_PARAMETERS),
    SCREW_PARAMETERS
);
const MCMASTER_1_IN = toKey(
    toSelection({ vendor: "MCMASTER", length: "IN_1" }, SCREW_PARAMETERS),
    SCREW_PARAMETERS
);
const NYLOCK = toKey(
    toSelection({ type: "NYLOCK" }, NUT_PARAMETERS),
    NUT_PARAMETERS
);

const SCREWS: ConfigurationResult = {
    parameters: SCREW_PARAMETERS,
    records: [
        { values: {}, configurationKey: "" },
        {
            values: { vendor: "GENERIC", length: "IN_1" },
            configurationKey: GENERIC_1_IN
        },
        {
            values: { vendor: "MCMASTER", length: "IN_1" },
            configurationKey: MCMASTER_1_IN,
            partNumber: "92196A275",
            url: "https://www.mcmaster.com/92196A275/"
        }
    ]
};

const NUTS: ConfigurationResult = {
    parameters: NUT_PARAMETERS,
    records: [
        { values: {}, configurationKey: "" },
        { values: { type: "NYLOCK" }, configurationKey: NYLOCK }
    ]
};

const LENGTH_IDS = Array.from({ length: 15 }, (_, i) => `L${i}`);
const BOLT_PARAMETERS = [
    enumParam("head", ["SOCKET", "BUTTON"], {
        name: "Head",
        options: [
            { id: "SOCKET", name: "Socket head" },
            { id: "BUTTON", name: "Button head" }
        ]
    }),
    enumParam("size", ["N8", "N10"], {
        name: "Size",
        options: [
            { id: "N8", name: "#8-32" },
            { id: "N10", name: "#10-32" }
        ]
    }),
    enumParam("length", LENGTH_IDS, { name: "Length" })
];
// Sixty parts, more than a list holds.
const BOLTS: ConfigurationResult = {
    parameters: BOLT_PARAMETERS,
    records: ["SOCKET", "BUTTON"].flatMap((head) =>
        ["N8", "N10"].flatMap((size) =>
            LENGTH_IDS.map((length) => {
                const values = { head, size, length };
                return {
                    values,
                    configurationKey: toKey(
                        toSelection(values, BOLT_PARAMETERS),
                        BOLT_PARAMETERS
                    )
                };
            })
        )
    )
};

// The bolts, #10-32 sockets common, and two sizes sold in one length each.
const [HEAD, SIZE, LENGTH] = BOLT_PARAMETERS;
const ODD_BOLT_PARAMETERS = [
    HEAD,
    {
        ...SIZE,
        options: [
            ...SIZE.options,
            { id: "N12", name: "#12-24" },
            { id: "N14", name: "#14-20" }
        ]
    },
    LENGTH
];
const ODD_BOLTS: ConfigurationResult = {
    parameters: ODD_BOLT_PARAMETERS,
    records: [
        ...BOLTS.records.map((record) => ({
            ...record,
            isCommon:
                record.values.head === "SOCKET" && record.values.size === "N10"
        })),
        ...["N12", "N14"].map((size) => ({
            values: { head: "SOCKET", size, length: LENGTH_IDS[0] },
            configurationKey: `odd-${size}`
        }))
    ]
};

function seededClient() {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(configurationQueryKey(SCREW.id, "mv"), SCREWS);
    queryClient.setQueryData(configurationQueryKey(NUT.id, "mv"), NUTS);
    queryClient.setQueryData(configurationQueryKey(BOLT.id, "mv"), BOLTS);
    queryClient.setQueryData(
        configurationQueryKey(ODD_BOLT.id, "mv"),
        ODD_BOLTS
    );
    // The bolts, with their lengths declared first.
    const [head, size, length] = BOLT_PARAMETERS;
    queryClient.setQueryData(configurationQueryKey(LENGTH_FIRST.id, "mv"), {
        ...BOLTS,
        parameters: [length, head, size]
    });
    queryClient.setQueryData(
        configurationQueryKey(PRINTED_BELT.id, "mv"),
        NUTS
    );
    return queryClient;
}

function renderList(
    studio = SCREW,
    selectedKey?: string,
    onSelect: (selection: Selection) => void = vi.fn()
) {
    renderWithProviders(
        <ConfigurationList
            insertable={studio}
            selectedKey={selectedKey}
            onSelect={onSelect}
        />,
        seededClient()
    );
}

function filterLabels(): string[] {
    return [...document.querySelectorAll("[class*=InputWrapper-label]")].map(
        (label) => label.textContent ?? ""
    );
}

function rows(): HTMLElement[] {
    return screen.getAllByRole("row").filter((row) => row.dataset.rowId);
}

async function findRow(id: string): Promise<HTMLElement> {
    return vi.waitFor(() => {
        const row = rows().find((each) => each.dataset.rowId === id);
        if (!row) throw new Error(`No row ${id}`);
        return row;
    });
}

describe("ConfigurationList", () => {
    it("filters by vendor and each column whose parts differ, and tags each vendor", async () => {
        renderList();

        await findRow("default");
        expect(filterLabels()).toEqual(["Vendor", "Length"]);
        // A known vendor shows its code; Generic, its name.
        expect(rows().map((row) => row.textContent)).toEqual([
            "Generic1/2 in",
            "Generic1 in",
            "MCM1 in92196A275"
        ]);
    });

    it("filters a studio's one vendor too", async () => {
        renderList(NUT);

        await findRow(NYLOCK);
        expect(filterLabels()).toEqual(["Vendor", "Type"]);
        expect(rows().map((row) => row.textContent)).toEqual([
            "MCMHex",
            "MCMNylock"
        ]);
    });

    it("narrows the rows to a chosen option, and clears it", async () => {
        const user = userEvent.setup();
        renderList();

        // A few options show as pills, each counting the rows it would keep.
        const pill = await screen.findByRole<HTMLInputElement>("radio", {
            name: /MCM/
        });
        expect(pill.labels?.[0].textContent).toBe("MCM1");
        await user.click(pill);

        expect(rows()).toHaveLength(1);
        // Every row left shares its length, so the column says nothing.
        expect(
            screen.queryByRole("columnheader", { name: /Length/ })
        ).toBeNull();

        // Clicking a chosen pill again takes it back.
        await user.click(pill);
        expect(rows()).toHaveLength(3);

        await user.click(pill);
        await user.click(screen.getByTitle("Clear filters"));
        expect(rows()).toHaveLength(3);
    });

    it("keeps the filters' order, whether pills or a dropdown", async () => {
        const user = userEvent.setup();
        renderList(LENGTH_FIRST);

        // Fifteen lengths are a dropdown, between two filters of pills.
        expect(
            await screen.findByRole("combobox", { name: "Length" })
        ).toBeDefined();
        expect(filterLabels()).toEqual(["Vendor", "Length", "Head", "Size"]);

        await user.click(screen.getByRole("radio", { name: /Button head/ }));
        expect(filterLabels()).toEqual(["Vendor", "Length", "Head", "Size"]);
    });

    it("opens a dropdown's list without the keyboard on a touchscreen", async () => {
        const matchMedia = vi.spyOn(window, "matchMedia").mockImplementation(
            (query) =>
                ({
                    matches: query === "(pointer: coarse)",
                    media: query,
                    addEventListener: () => undefined,
                    removeEventListener: () => undefined
                }) as unknown as MediaQueryList
        );
        onTestFinished(() => matchMedia.mockRestore());
        const user = userEvent.setup();
        renderList(BOLT);

        const length = await screen.findByRole<HTMLInputElement>("combobox", {
            name: "Length"
        });
        // A read-only field takes focus without opening the keyboard.
        expect(length.readOnly).toBe(true);
        await user.click(length);
        await user.click(await screen.findByRole("option", { name: /^L3/ }));

        await vi.waitFor(() => expect(rows()).toHaveLength(4));
    });

    it("hides and shows the filters", async () => {
        const user = userEvent.setup();
        renderList();
        await screen.findByRole("radio", { name: /MCM/ });

        await user.click(screen.getByTitle("Filters"));
        await vi.waitFor(() =>
            expect(screen.queryByRole("radio", { name: /MCM/ })).toBeNull()
        );

        await user.click(screen.getByTitle("Filters"));
        expect(await screen.findByRole("radio", { name: /MCM/ })).toBeDefined();
    });

    it("picks a row's configuration, and marks the one on screen", async () => {
        const user = userEvent.setup();
        const onSelect = vi.fn();
        renderList(SCREW, MCMASTER_1_IN, onSelect);

        const link = await screen.findByRole("link", { name: "92196A275" });
        expect(link.getAttribute("href")).toBe(
            "https://www.mcmaster.com/92196A275/"
        );
        expect(link.querySelector("svg")).not.toBeNull();
        expect(rows().find((row) => row.dataset.selected)?.dataset.rowId).toBe(
            MCMASTER_1_IN
        );

        await user.click(await findRow("default"));
        expect(onSelect).toHaveBeenCalledWith({
            vendor: "GENERIC",
            length: "IN_0_5"
        });
    });

    it("shows more parts than a list holds as a card per head and size, listing a card's parts once picked", async () => {
        const user = userEvent.setup();
        // Its first configuration is on screen, which marks no card.
        renderList(BOLT, BOLTS.records[0].configurationKey);

        const cards = await vi.waitFor(() => {
            const found = document.querySelectorAll("[data-category-id]");
            if (found.length === 0) throw new Error("No cards");
            return [...found] as HTMLElement[];
        });
        expect(cards.map((card) => card.textContent)).toEqual([
            "Socket head#8-32MCM15 parts",
            "Socket head#10-32MCM15 parts",
            "Button head#8-32MCM15 parts",
            "Button head#10-32MCM15 parts"
        ]);
        expect(cards.some((card) => card.dataset.selected)).toBe(false);
        expect(screen.queryAllByRole("row")).toEqual([]);
        // Two heads are pills; fifteen lengths, a dropdown.
        expect(
            screen.getByRole("radio", { name: /Button head/ })
        ).toBeDefined();
        expect(screen.getByRole("combobox", { name: "Length" })).toBeDefined();

        await user.click(cards[2]);

        await vi.waitFor(() => expect(rows()).not.toHaveLength(0));
        expect(document.querySelector("[data-category-id]")).toBeNull();
        expect(
            screen.getByRole("radio", { name: /Button head/ })
        ).toHaveProperty("checked", true);
        // A list of one category says nothing its filters don't.
        expect(rows()[0].textContent).toBe("MCML0");
    });

    it("puts common cards first, and lists the small sizes from one card", async () => {
        const user = userEvent.setup();
        renderList(ODD_BOLT);

        const lessCommon = await screen.findByText("Less common");
        const cards = [
            ...document.querySelectorAll<HTMLElement>("[data-category-id]")
        ];
        expect(cards.map((card) => card.textContent)).toEqual([
            "Socket head#10-32MCM15 parts",
            "Socket head#8-32MCM15 parts",
            "Button head#8-32MCM15 parts",
            "Button head#10-32MCM15 parts",
            "Other sizesMCM2 parts"
        ]);
        expect(lessCommon.compareDocumentPosition(cards[0])).toBe(
            Node.DOCUMENT_POSITION_PRECEDING
        );
        expect(lessCommon.compareDocumentPosition(cards[1])).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING
        );

        await user.click(cards[4]);
        await vi.waitFor(() => expect(rows()).toHaveLength(2));

        await user.click(screen.getByTitle("Clear filters"));
        expect(await screen.findByText("Other sizes")).toBeDefined();
    });

    it("says when the search leaves no parts", async () => {
        const user = userEvent.setup();
        renderList();

        await user.type(
            await screen.findByPlaceholderText("Search"),
            "titanium"
        );

        expect(screen.getByText("No parts match")).not.toBeNull();
    });

    it("isn't offered for a part no vendor sells, even once List was chosen", async () => {
        updateUiState({ configurationView: ConfigurationView.LIST });
        renderWithProviders(
            <InsertMenuContent
                insertable={PRINTED_BELT}
                onDone={vi.fn()}
                source={UseSource.BROWSE}
            />,
            seededClient()
        );

        expect(await screen.findByText("Type")).toBeDefined();
        expect(screen.queryByText("List")).toBeNull();
        expect(screen.queryByPlaceholderText("Search")).toBeNull();
    });

    it("is offered in the insert menu, where a picked row becomes the configuration", async () => {
        const user = userEvent.setup();
        renderWithProviders(
            <InsertMenuContent
                insertable={SCREW}
                onDone={vi.fn()}
                source={UseSource.BROWSE}
            />,
            seededClient()
        );

        await user.click(await screen.findByText("List"));
        expect(getUiState().configurationView).toBe(ConfigurationView.LIST);

        await user.click(await findRow(MCMASTER_1_IN));

        // The form, hidden, settles the pick, and the list marks what it settled on.
        await vi.waitFor(() =>
            expect(
                rows().find((row) => row.dataset.selected)?.dataset.rowId
            ).toBe(MCMASTER_1_IN)
        );
    });

    it("inserts a double-clicked row's part, but not one that came up under a card's double-click", async () => {
        const user = userEvent.setup();
        const onUse = vi.fn();
        updateUiState({ configurationView: ConfigurationView.LIST });
        setEmulatedElementType(ElementType.PART_STUDIO);
        onTestFinished(() => setEmulatedElementType(undefined));
        const onDone = vi.fn();
        renderWithProviders(
            <InsertMenuContent
                insertable={SCREW}
                onDone={onDone}
                source={UseSource.BROWSE}
            />,
            seededClient()
        );
        await user.dblClick(await findRow(MCMASTER_1_IN));
        expect(onDone).toHaveBeenCalledOnce();
        await vi.waitFor(() =>
            expect(apiPost).toHaveBeenCalledWith(
                expect.stringContaining("/add-to-part-studio"),
                expect.objectContaining({
                    body: expect.objectContaining({
                        fromList: true,
                        selection: { vendor: "MCMASTER", length: "IN_1" }
                    }) as unknown
                })
            )
        );
        cleanup();

        renderWithProviders(
            <ConfigurationList
                insertable={SCREW}
                selectedKey={undefined}
                onSelect={vi.fn()}
                onUse={onUse}
            />,
            seededClient()
        );
        const row = await findRow(MCMASTER_1_IN);
        fireEvent.click(row, { detail: 2 });
        fireEvent.doubleClick(row, { detail: 2 });
        expect(onUse).not.toHaveBeenCalled();
    });
});
