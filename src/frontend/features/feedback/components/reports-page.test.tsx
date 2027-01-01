import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    AccessLevel,
    type AccessData
} from "@backend/features/auth/access-level";
import {
    FeedbackCategory,
    FeedbackSource,
    FeedbackTopic
} from "@backend/features/feedback/contract";
import type { KeptReport, ReportsOut } from "@backend/features/feedback/report";
import { LibraryId } from "@backend/features/library/library-id";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { accessDataQueryKey } from "../../../lib/query-keys";
import { updateUiState } from "../../../lib/ui-state";

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), apiGet: vi.fn() }));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useNavigate: () => mocks.navigate,
    useParams: () => ({})
}));
vi.mock("../../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryId: () => LibraryId.FRC_DESIGN_LIB
}));
vi.mock("../../../lib/api-client", () => ({ apiGet: mocks.apiGet }));

const { ReportsPage } = await import("./reports-page");

const CRASH: KeptReport = {
    id: "crash",
    title: "Crashed: TypeError",
    message: "",
    topic: FeedbackTopic.APP,
    category: FeedbackCategory.BUG,
    source: FeedbackSource.ERROR,
    signedIn: true,
    diagnostics: {
        url: "/app",
        error: { shown: "The app crashed.", errorId: "ray-1" }
    },
    createdAt: Date.now(),
    lastSentAt: Date.now(),
    times: 3
};

function renderPage(level: AccessLevel, answer: ReportsOut) {
    mocks.apiGet.mockResolvedValue(answer);
    updateUiState({ accessLevel: level });
    const queryClient = createTestQueryClient();
    for (const libraryId of Object.values(LibraryId)) {
        queryClient.setQueryData<AccessData>(accessDataQueryKey(libraryId), {
            maxAccessLevel: level,
            signedIn: true,
            seenHints: []
        });
    }
    const onFilter = vi.fn();
    renderWithProviders(
        <ReportsPage filters={{}} onFilter={onFilter} />,
        queryClient
    );
    return onFilter;
}

describe("ReportsPage", () => {
    afterEach(() => vi.clearAllMocks());

    it("opens a crash, and the server's log of it", async () => {
        const user = userEvent.setup();
        renderPage(AccessLevel.ADMIN, { reports: [CRASH] });

        await user.click(await screen.findByText("Crashed: TypeError"));
        expect(screen.getByText("3×")).toBeTruthy();
        expect(await screen.findByText(/The app crashed\./)).toBeTruthy();

        await user.click(screen.getByText("Show logs"));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: "/dashboard/logs",
            search: { search: "ray-1" }
        });
    });

    it("narrows to errors, and searches once typing stops", async () => {
        const user = userEvent.setup();
        const onFilter = renderPage(AccessLevel.ADMIN, { reports: [] });

        expect(await screen.findByText("No reports found")).toBeTruthy();
        await user.click(screen.getByText("Errors"));
        expect(onFilter).toHaveBeenLastCalledWith({ kind: "error" });
        await user.type(screen.getByPlaceholderText("Search reports"), "arm");
        await vi.waitFor(() =>
            expect(onFilter).toHaveBeenLastCalledWith({ search: "arm" })
        );
    });

    it("asks for nothing for someone who isn't an admin", () => {
        renderPage(AccessLevel.EDITOR, { reports: [CRASH] });

        expect(screen.getByText("Only admins can see this")).toBeTruthy();
        expect(mocks.apiGet).not.toHaveBeenCalled();
    });
});
