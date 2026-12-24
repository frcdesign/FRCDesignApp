import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    AccessLevel,
    type AccessData
} from "@backend/features/auth/access-level";
import {
    StepExportKind,
    StepExportState,
    stepExportFilePath
} from "@backend/features/download/contract";
import { type InsertableOut } from "@backend/features/library/contract";
import { PartFileKind } from "@backend/features/generated-parts/render-contract";
import { UseSource } from "@backend/features/analytics/usage";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { apiGet, apiPost } from "../../../lib/api-client";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import * as Notifications from "../../../lib/notifications";
import { queryClient } from "../../../lib/query-client";
import { accessDataQueryKey } from "../../../lib/query-keys";
import {
    renderMissing,
    UnbuildableError
} from "../../generated-parts/renderer";
import { DownloadStepButton } from "./download-step-button";
import { DownloadStepMenuSection } from "./download-step-menu-section";
import { Menu } from "@mantine/core";

vi.mock("../../../lib/library", () => ({
    useLibraryId: () => DEFAULT_LIBRARY
}));

vi.mock("../../generated-parts/renderer", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    renderMissing: vi.fn(() => Promise.resolve({}))
}));

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn()
}));

const PATH = {
    documentId: "doc",
    instanceId: "v",
    instanceType: "v",
    elementId: "el"
} as const;

const INSERTABLE: InsertableOut = {
    id: "ins",
    elementId: PATH.elementId,
    groupId: "group",
    documentId: PATH.documentId,
    versionId: PATH.instanceId,
    path: PATH,
    name: "Bearing",
    microversionId: "mv",
    isVisible: true,
    supportsFasten: false,
    elementType: ElementType.PART_STUDIO,
    isConfigurable: true,
    isGenerated: false,
    vendors: []
};

function seedAccess(signedIn: boolean) {
    queryClient.setQueryData<AccessData>(accessDataQueryKey(DEFAULT_LIBRARY), {
        maxAccessLevel: AccessLevel.USER,
        signedIn,
        seenHints: []
    });
}

/** Each poll answers with the next state; access data stays the seeded value. */
function mockExportStates(...states: StepExportState[]) {
    vi.mocked(apiGet).mockImplementation((path: string) => {
        if (!path.startsWith("/step-export/")) {
            return new Promise(() => undefined);
        }
        const state = states.shift() ?? StepExportState.ACTIVE;
        return Promise.resolve({ state });
    });
}

function statusPolls(): number {
    return vi
        .mocked(apiGet)
        .mock.calls.filter(([path]) => path.startsWith("/step-export/")).length;
}

function renderButton() {
    renderWithProviders(
        <DownloadStepButton
            insertable={INSERTABLE}
            selection={{ size: "2" }}
            isSaved
            source={UseSource.SEARCH}
        />,
        queryClient
    );
}

function renderMenuSection() {
    renderWithProviders(
        <Menu opened>
            <Menu.Dropdown>
                <DownloadStepMenuSection
                    insertable={INSERTABLE}
                    selection={{ size: "2" }}
                    isSaved={false}
                    source={UseSource.BROWSE}
                />
            </Menu.Dropdown>
        </Menu>,
        queryClient
    );
}

function launchInOnshape() {
    useOnshapeLaunch.setState({
        ...PATH,
        instanceType: "w",
        elementType: ElementType.ASSEMBLY
    });
}

describe("DownloadStepButton", () => {
    let savedFiles: string[];
    let savedNames: string[];

    beforeEach(() => {
        savedFiles = [];
        savedNames = [];
        // Access data stays what each test seeds.
        mockExportStates();
        vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
            function (this: HTMLAnchorElement) {
                savedFiles.push(this.getAttribute("href") ?? "");
                if (this.download) savedNames.push(this.download);
            }
        );
    });

    afterEach(() => {
        queryClient.clear();
        vi.restoreAllMocks();
        vi.mocked(apiGet).mockReset();
        vi.mocked(apiPost).mockReset();
        vi.useRealTimers();
    });

    it("isn't offered inside Onshape, where the part is inserted instead", () => {
        launchInOnshape();
        seedAccess(true);
        renderButton();

        expect(screen.queryByRole("button")).toBeNull();
    });

    it("asks a signed-out caller to sign in first", () => {
        seedAccess(false);
        renderButton();

        expect(screen.getByRole("button").textContent).toBe(
            "Sign in to download"
        );
    });

    it("exports the selection, waits for Onshape, then saves the file", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({
            advanceTimers: vi.advanceTimersByTime
        });
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.TRANSLATION,
            translationId: "tr-1"
        });
        mockExportStates(StepExportState.ACTIVE, StepExportState.DONE);
        seedAccess(true);
        renderButton();

        await user.click(screen.getByText("Download STEP"));
        await vi.advanceTimersByTimeAsync(5000);

        await waitFor(() =>
            expect(savedFiles).toEqual([stepExportFilePath("tr-1")])
        );
        expect(apiPost).toHaveBeenCalledWith("/step-export/insertable/ins", {
            body: {
                selection: { size: "2" },
                isSaved: true,
                source: UseSource.SEARCH
            }
        });
        expect(statusPolls()).toBe(2);
    });

    it("saves a stored file at once, asking for no export's status", async () => {
        const user = userEvent.setup();
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.STORED,
            url: "/api/step-file/insertable/ins?v=mv"
        });
        mockExportStates(StepExportState.DONE);
        seedAccess(true);
        renderButton();

        await user.click(screen.getByText("Download STEP"));

        await waitFor(() =>
            expect(savedFiles).toEqual(["/api/step-file/insertable/ins?v=mv"])
        );
        expect(statusPolls()).toBe(0);
    });

    it("renders a generated part's missing file here and saves it, signed out", async () => {
        const user = userEvent.setup();
        const step = new TextEncoder().encode("ISO-10303-21;");
        vi.mocked(renderMissing).mockResolvedValueOnce({
            [PartFileKind.STEP]: step
        });
        vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:step");
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.RENDER,
            url: "/api/step-file/insertable/ins?v=mv"
        });
        seedAccess(false);
        renderWithProviders(
            <DownloadStepButton
                insertable={{ ...INSERTABLE, isGenerated: true }}
                selection={{ size: "2" }}
                isSaved
                source={UseSource.SEARCH}
            />,
            queryClient
        );

        await user.click(screen.getByText("Download STEP"));

        await waitFor(() => expect(savedFiles).toEqual(["blob:step"]));
        expect(savedNames).toEqual(["Bearing.step"]);
        expect(renderMissing).toHaveBeenCalledWith("ins", { size: "2" });
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(statusPolls()).toBe(0);
    });

    it("says why, in the feature's words, when it refuses the configuration", async () => {
        const user = userEvent.setup();
        const showErrorToast = vi.spyOn(Notifications, "showErrorToast");
        vi.mocked(renderMissing).mockRejectedValueOnce(
            new UnbuildableError("pulley: refused", {
                primitives: [],
                edges: "",
                mateConnectors: [],
                bounds: [
                    [0, 0, 0],
                    [0, 0, 0]
                ],
                metallic: 0,
                status: {
                    type: "ERROR",
                    message: "Bore cuts into the teeth.",
                    parameters: []
                }
            })
        );
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.RENDER,
            url: "/api/step-file/insertable/ins?v=mv"
        });
        seedAccess(true);
        renderButton();

        await user.click(screen.getByText("Download STEP"));

        await waitFor(() =>
            expect(showErrorToast).toHaveBeenCalledWith(
                "Bore cuts into the teeth.",
                "step-export-ins"
            )
        );
        expect(savedFiles).toEqual([]);
    });

    it("does nothing while the configuration is known to be refused", async () => {
        const user = userEvent.setup();
        seedAccess(true);
        renderWithProviders(
            <DownloadStepButton
                insertable={{ ...INSERTABLE, isGenerated: true }}
                isSaved={false}
                source={UseSource.BROWSE}
                refusal="Bore cuts into the teeth."
            />,
            queryClient
        );

        const button = screen.getByText("Download STEP");
        await user.click(button);
        expect(apiPost).not.toHaveBeenCalled();
        await user.hover(button);
        expect(
            await screen.findByText("Bore cuts into the teeth.")
        ).toBeDefined();
    });

    it("saves the stored file when the cache had a render's STEP file", async () => {
        const user = userEvent.setup();
        vi.mocked(renderMissing).mockResolvedValueOnce({});
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.RENDER,
            url: "/api/step-file/insertable/ins?v=mv"
        });
        seedAccess(true);
        renderWithProviders(
            <DownloadStepButton
                insertable={{ ...INSERTABLE, isGenerated: true }}
                selection={{ size: "2" }}
                isSaved
                source={UseSource.SEARCH}
            />,
            queryClient
        );

        await user.click(screen.getByText("Download STEP"));

        await waitFor(() =>
            expect(savedFiles).toEqual(["/api/step-file/insertable/ins?v=mv"])
        );
        expect(apiPost).toHaveBeenCalledTimes(1);
    });

    it("is a menu item inside Onshape instead", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({
            advanceTimers: vi.advanceTimersByTime
        });
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.TRANSLATION,
            translationId: "tr-1"
        });
        mockExportStates(StepExportState.DONE);
        launchInOnshape();
        seedAccess(true);
        renderMenuSection();

        await user.click(screen.getByText("Download STEP"));
        await vi.advanceTimersByTimeAsync(5000);

        await waitFor(() =>
            expect(savedFiles).toEqual([stepExportFilePath("tr-1")])
        );
        expect(apiPost).toHaveBeenCalledWith("/step-export/insertable/ins", {
            body: {
                selection: { size: "2" },
                isSaved: false,
                source: UseSource.BROWSE
            }
        });
    });

    it("offers a generated part's download inside Onshape, signed out", () => {
        launchInOnshape();
        seedAccess(false);
        renderWithProviders(
            <Menu opened>
                <Menu.Dropdown>
                    <DownloadStepMenuSection
                        insertable={{ ...INSERTABLE, isGenerated: true }}
                        isSaved={false}
                        source={UseSource.BROWSE}
                    />
                </Menu.Dropdown>
            </Menu>,
            queryClient
        );

        expect(screen.getByText("Download STEP")).toBeTruthy();
    });

    it("leaves the menu to the footer button outside Onshape", () => {
        seedAccess(true);
        renderMenuSection();

        expect(screen.queryByText("Download STEP")).toBeNull();
    });

    it("saves nothing when Onshape fails the export", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({
            advanceTimers: vi.advanceTimersByTime
        });
        vi.mocked(apiPost).mockResolvedValue({
            kind: StepExportKind.TRANSLATION,
            translationId: "tr-1"
        });
        mockExportStates(StepExportState.FAILED);
        seedAccess(true);
        renderButton();

        await user.click(screen.getByText("Download STEP"));
        await vi.advanceTimersByTimeAsync(5000);

        await waitFor(() => expect(statusPolls()).toBe(1));
        expect(savedFiles).toEqual([]);
    });
});
