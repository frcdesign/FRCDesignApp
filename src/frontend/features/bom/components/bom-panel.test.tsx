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

/** The section a title heads. */
async function section(title: string): Promise<HTMLElement> {
    const heading = await screen.findByRole("heading", { name: title });
    const found = heading.closest<HTMLElement>(".mantine-Stack-root");
    if (!found) throw new Error(`No section for ${title}`);
    return found;
}

const initial = useUiState.getInitialState();

beforeEach(() => {
    vi.mocked(apiGet).mockResolvedValue(REPORT);
    vi.mocked(apiPost).mockResolvedValue({
        parts: {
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
        }
    });
});

afterEach(() => {
    vi.clearAllMocks();
    useUiState.setState(initial, true);
});

describe("BomPanel", () => {
    it("lists what to buy by vendor, linked to its page, then what's custom", async () => {
        renderWithProviders(<BomPanel assembly={ASSEMBLY} />);

        const bought = within(await section("West Coast Products"));
        expect(
            bought.getByRole("link", { name: /WCP-0001/ }).getAttribute("href")
        ).toBe("https://example.com/bearing");
        const made = within(await section("Custom parts"));
        expect(made.getByText("Rail")).toBeTruthy();
        expect(made.getByText("×4")).toBeTruthy();
        // Each Part Studio measured is a call to Onshape
        expect(apiPost).not.toHaveBeenCalled();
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
        const stock = within(await section("2 × 1 × 0.125 in tube"));
        expect(stock.getByText("24 in")).toBeTruthy();
        expect(stock.getByText("Total: 96 in")).toBeTruthy();

        await userEvent.type(
            stock.getByLabelText("Stock length"),
            "4 ft{Enter}"
        );

        // Two 24 in cuts and the saw's don't fit in 48 in
        expect(await stock.findByText("4 lengths needed")).toBeTruthy();
        expect(stock.getByText("24 in left over")).toBeTruthy();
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
        await userEvent.click(await screen.findByText("Cut list"));
        await section("2 × 1 × 0.125 in tube");

        const buttons = screen.getAllByRole("button");
        await userEvent.click(buttons[buttons.length - 1]);

        await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(2));
    });
});
