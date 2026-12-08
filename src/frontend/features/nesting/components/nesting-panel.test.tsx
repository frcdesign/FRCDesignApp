import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type Best, pack, parseExport } from "nest-pack";
import { type NestingOut } from "@backend/features/nesting/contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { apiPost } from "../../../lib/api-client";
import { nestingQueryKey } from "../../../lib/query-keys";
import { NestingPanel } from "./nesting-panel";

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn()
}));

// Signed out, so the query only reads what a test seeds
vi.mock("../../auth/access-level", () => ({ useIsSignedIn: () => false }));

// The workers don't run here; a run finds `found.best` at once.
const found = vi.hoisted(() => ({ best: undefined as Best | undefined }));
vi.mock("../sheet-layout", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../sheet-layout")>()),
    nestSheetLayout: (
        _data: unknown,
        options: { onBest?: (best: Best) => void }
    ) => {
        if (found.best) options.onBest?.(found.best);
        return {
            done: Promise.resolve({
                layout: found.best?.layout,
                sheets: found.best?.sheets ?? 0,
                tooBig: [],
                tries: 1,
                stopped: false
            }),
            stop: () => undefined
        };
    }
}));

const TEARDROP =
    '{"format":"nest-layout 3","units":"mm","settings":{"sheet":{"width":1000,"height":600,"margin":10},"distance":10,"grain":"width"},' +
    '"parts":[{"id":"Teardrop plate","copies":2,"w":120,"h":80,"t":6,"up":"any","check":"120000,80000,901674",' +
    '"outline":[120,80,0,0,80,0,0,0,0,120,0,0],"holes":[[50,40,0,70.807,47.713,-2.747477,70.807,32.287,0]]}]}';

const PART_STUDIO = {
    documentId: "d",
    instanceType: "w" as const,
    instanceId: "w",
    elementId: "e"
};

function renderPanel(nesting: NestingOut) {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(nestingQueryKey(PART_STUDIO), nesting);
    return renderWithProviders(
        <NestingPanel partStudio={PART_STUDIO} />,
        queryClient
    );
}

const sheetLayout = (exportText?: string) => ({
    featureId: "F1",
    name: "Sheet layout 1",
    suppressed: false,
    exportText
});

beforeAll(async () => {
    const data = parseExport(TEARDROP).data;
    if (!data) throw new Error("The sample doesn't parse.");
    const packed = (await pack(data, { maxTries: 5 })).best;
    if (!packed) throw new Error("The sample doesn't pack.");
    found.best = {
        layout: packed.layout,
        sheets: packed.sheets,
        tries: 5,
        tooBig: []
    };
});

beforeEach(() => {
    vi.mocked(apiPost).mockReset();
});

describe("NestingPanel", () => {
    it("offers to add a Sheet layout, held back until the app knows its release", () => {
        renderPanel({ sheetLayouts: [], hasNest: false, canInsert: false });

        expect(screen.getByText("Add a Sheet layout")).toBeTruthy();
        expect(
            screen
                .getByRole("button", { name: "Add Sheet layout" })
                .hasAttribute("disabled")
        ).toBe(true);
    });

    it("says a Part Studio with Nest needs a Sheet layout too", () => {
        renderPanel({ sheetLayouts: [], hasNest: true, canInsert: true });

        expect(screen.getByText(/uses Nest/)).toBeTruthy();
        expect(
            screen
                .getByRole("button", { name: "Add Sheet layout" })
                .hasAttribute("disabled")
        ).toBe(false);
    });

    it("asks for parts when the Sheet layout has none", () => {
        renderPanel({
            sheetLayouts: [sheetLayout()],
            hasNest: false,
            canInsert: true
        });

        expect(screen.getByText("This Sheet layout has no parts")).toBeTruthy();
    });

    it("lays the parts out, draws them, and applies the layout", async () => {
        vi.mocked(apiPost).mockResolvedValue({ featureStatus: "OK" });
        renderPanel({
            sheetLayouts: [sheetLayout(TEARDROP)],
            hasNest: false,
            canInsert: true
        });
        expect(screen.getByText("2 parts to lay out.")).toBeTruthy();

        await userEvent.click(screen.getByRole("button", { name: "Lay out" }));

        expect(
            await screen.findByText(/2 of 2 parts on 1 sheet\./)
        ).toBeTruthy();
        expect(
            screen
                .getByRole("img", { name: "Sheet 1" })
                .querySelectorAll("path")
        ).toHaveLength(2);

        await userEvent.click(screen.getByRole("button", { name: "Apply" }));

        expect(apiPost).toHaveBeenCalledWith("/nesting/layout", {
            body: {
                partStudio: PART_STUDIO,
                featureId: "F1",
                layout: JSON.stringify(found.best?.layout)
            }
        });
        expect(
            await screen.findByText("Sheet layout placed the parts.")
        ).toBeTruthy();
    });

    it("shows a warning Sheet layout gives the layout", async () => {
        vi.mocked(apiPost).mockResolvedValue({ featureStatus: "WARNING" });
        renderPanel({
            sheetLayouts: [sheetLayout(TEARDROP)],
            hasNest: false,
            canInsert: true
        });

        await userEvent.click(screen.getByRole("button", { name: "Lay out" }));
        await userEvent.click(screen.getByRole("button", { name: "Apply" }));

        expect(await screen.findByText(/warns about this layout/)).toBeTruthy();
    });
});
