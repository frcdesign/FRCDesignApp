import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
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
import { configurationQueryKey } from "../../../lib/query-keys";
import { ConfigurationView, getUiState } from "../../../lib/ui-state";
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
const NUT = insertable("nut", [Vendor.MCM]);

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

function seededClient() {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(configurationQueryKey(SCREW.id, "mv"), SCREWS);
    queryClient.setQueryData(configurationQueryKey(NUT.id, "mv"), NUTS);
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
    return screen
        .getAllByRole("combobox")
        .map((input) => input.closest("[class*=MultiSelect-root]"))
        .map((root) => root?.querySelector("label")?.textContent ?? "")
        .filter((label) => label.length > 0);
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

        await user.click(
            await screen.findByRole("combobox", { name: "Vendor" })
        );
        // Each option counts the rows it would keep.
        const option = screen.getByRole("option", { name: /McMaster-Carr/ });
        expect(option.textContent).toBe("McMaster-Carr1");
        await user.click(option);

        expect(rows()).toHaveLength(1);
        // Every row left shares its length, so the column says nothing.
        expect(
            screen.queryByRole("columnheader", { name: /Length/ })
        ).toBeNull();

        await user.click(screen.getByTitle("Clear filters"));
        expect(rows()).toHaveLength(3);
    });

    it("picks a row's configuration, and marks the one on screen", async () => {
        const user = userEvent.setup();
        const onSelect = vi.fn();
        renderList(SCREW, MCMASTER_1_IN, onSelect);

        const link = await screen.findByRole("link", { name: "92196A275" });
        expect(link.getAttribute("href")).toBe(
            "https://www.mcmaster.com/92196A275/"
        );
        expect(rows().find((row) => row.dataset.selected)?.dataset.rowId).toBe(
            MCMASTER_1_IN
        );

        await user.click(await findRow("default"));
        expect(onSelect).toHaveBeenCalledWith({
            vendor: "GENERIC",
            length: "IN_0_5"
        });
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

    it("is offered in the insert menu, where a picked row becomes the configuration", async () => {
        const user = userEvent.setup();
        renderWithProviders(
            <InsertMenuContent
                insertable={SCREW}
                onInsert={vi.fn()}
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
});
