import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    type BomItem,
    BomNodeKind,
    type BomReportOut,
    CutKind,
    SectionShape
} from "@backend/features/bom/contract";
import { TEST_UNIT_INFO } from "../../../../__test_utils__/configuration-fixtures";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { apiGet, apiPost } from "../../../lib/api-client";
import { useUiState } from "../../../lib/ui-state";
import { BomPanel } from "./bom-panel";

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn()
}));
vi.mock("../../../lib/unit-info", () => ({
    useUnitInfo: () => TEST_UNIT_INFO
}));
vi.mock("../../auth/access-level", () => ({ useIsSignedIn: () => true }));

const ASSEMBLY = {
    documentId: "robot",
    instanceType: "w" as const,
    instanceId: "main",
    elementId: "top"
};

const INCH = 0.0254;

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

const REPORT: BomReportOut = {
    children: [
        {
            kind: BomNodeKind.ASSEMBLY,
            id: "drivetrain",
            name: "Drivetrain",
            quantity: 1,
            children: [
                item("Rail", {
                    quantity: 4,
                    material: "Aluminum",
                    cut: { studioKey: "s", partId: "rail", isMixed: false }
                })
            ]
        },
        item("Bearing", {
            isMade: false,
            vendor: "WCP",
            partNumber: "WCP-0001",
            url: "https://example.com/bearing"
        })
    ],
    studios: { s: { ...ASSEMBLY, elementId: "studio" } }
};

/** What the table says, a line for each row. */
function rows(): string[] {
    return screen
        .getAllByRole("row")
        .map((row) =>
            within(row)
                .queryAllByRole("cell")
                .map((cell) => cell.textContent)
                .join(" | ")
        )
        .filter(Boolean);
}

const MEASURED = {
    s: [
        {
            kind: CutKind.BAR,
            partId: "rail",
            length: 24 * INCH,
            section: {
                shape: SectionShape.RECTANGLE,
                width: 2 * INCH,
                height: INCH,
                wall: 0.125 * INCH
            }
        }
    ]
};

const initial = useUiState.getInitialState();

beforeEach(() => {
    vi.mocked(apiGet).mockResolvedValue(REPORT);
    vi.mocked(apiPost).mockResolvedValue({ parts: MEASURED });
});

afterEach(() => {
    vi.clearAllMocks();
    useUiState.setState(initial, true);
});

describe("BomPanel", () => {
    it("lists what to buy by vendor, linked to its page, then what's custom", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        const link = await screen.findByRole("link", { name: /WCP-0001/ });
        expect(link.getAttribute("href")).toBe("https://example.com/bearing");
        // A part's material says what it's cut from, once that's measured
        await screen.findByText('2x1 1/8" wall box tube');
        expect(rows()).toEqual([
            "West Coast Products | 1",
            "BearingWCP-0001 |  | 1",
            "Custom parts | 4",
            'Rail | 2x1 1/8" wall box tubeAluminum | 4'
        ]);
    });

    it("lists its parts even when none can be measured", async () => {
        vi.mocked(apiPost).mockRejectedValue(new Error("Onshape is down"));
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        expect(
            await screen.findByText("Failed to measure the parts")
        ).toBeTruthy();
        expect(rows()).toContain("Rail | Aluminum | 4");
    });

    it("lists only the assembly picked", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        await userEvent.click(
            await screen.findByRole("combobox", { name: "Assembly" })
        );
        await userEvent.click(
            await screen.findByRole("option", { name: /Drivetrain/ })
        );

        expect(screen.getByText("Rail")).toBeTruthy();
        expect(screen.queryByText("Bearing")).toBeNull();
    });

    it("lists the cuts by stock, and plans them once its length is given", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        await userEvent.click(await screen.findByText("Cut list"));
        await screen.findByText("24 in");
        expect(rows().slice(0, 2)).toEqual([
            '2x1 1/8" wall box tubeAluminum | 4',
            "24 in | Rail | 4"
        ]);
        expect(screen.queryByText(/needed/)).toBeNull();

        await userEvent.type(
            screen.getByLabelText("Stock length"),
            "4 ft{Enter}"
        );

        // Two 24 in cuts and the saw's don't fit in 48 in
        expect(await screen.findByText("4 lengths needed")).toBeTruthy();
        expect(rows()).toContain("24 in | 24 in | 4");
    });

    it("plans with the longest length its stock is sold in, unless that's cleared", async () => {
        const [rail] = MEASURED.s;
        vi.mocked(apiPost).mockResolvedValue({
            parts: { s: [{ ...rail, soldLengths: [24 * INCH, 48 * INCH] }] }
        });
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        await userEvent.click(await screen.findByText("Cut list"));
        expect(await screen.findByText("4 lengths needed")).toBeTruthy();

        await userEvent.clear(screen.getByLabelText("Stock length"));
        await userEvent.tab();
        expect(screen.queryByText(/needed/)).toBeNull();
    });

    it("says a length it can't read, and keeps the plan as it was", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        await userEvent.click(await screen.findByText("Cut list"));
        await userEvent.type(
            await screen.findByLabelText("Stock length"),
            "long{Enter}"
        );

        expect(await screen.findByText("Not a length")).toBeTruthy();
        expect(screen.queryByText(/needed/)).toBeNull();
    });

    it("measures again after a refresh", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);
        await screen.findByText('2x1 1/8" wall box tube');

        const buttons = screen.getAllByRole("button");
        await userEvent.click(buttons[buttons.length - 1]);

        await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(2));
    });
});
