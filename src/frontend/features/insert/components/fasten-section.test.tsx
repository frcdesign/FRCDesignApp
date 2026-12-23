import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { ElementType } from "@backend/lib/onshape/element-type";
import { SelectionMode } from "@backend/features/auto-assembly/contract";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { ContextBar } from "../../../components/context-bar";
import { SelectingActionBar } from "../../../components/selecting-action-bar";
import { apiGet, apiPost } from "../../../lib/api-client";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { queryClient } from "../../../lib/query-client";
import { insertLocationQueryKey } from "../../../lib/query-keys";
import {
    type OnshapeSelection,
    useOnshapeSelection
} from "../../../lib/selection";
import { getUiState, updateUiState } from "../../../lib/ui-state";
import {
    clearFastenPicks,
    setFastenTargets,
    useFastenPicks
} from "../fasten-picks";
import { FastenMark } from "./fasten-mark";
import { InsertMenuContent } from "./insert-menu";
import { FastenSection } from "./fasten-section";
import { PICK_CHECK_DELAY_MS } from "../../auto-assembly/queries";

vi.mock("../../auth/access-level", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useIsSignedIn: () => true
}));

vi.mock("../../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryId: () => "frc-design-lib"
}));

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(() => new Promise(() => undefined)),
    apiPost: vi.fn(() => Promise.resolve({ instanceId: "marker" }))
}));

const ASSEMBLY = {
    documentId: "doc",
    instanceId: "ws",
    instanceType: "w",
    elementId: "asm",
    elementType: ElementType.ASSEMBLY
} as const;

const SCREW: InsertableOut = {
    id: "ins",
    elementId: "el",
    groupId: "group",
    documentId: "lib",
    versionId: "ver",
    path: {
        documentId: "lib",
        instanceType: "v",
        instanceId: "ver",
        elementId: "el"
    },
    name: "Button head screw",
    microversionId: "mv",
    isVisible: true,
    supportsFasten: true,
    elementType: ElementType.PART_STUDIO,
    isConfigurable: true,
    isGenerated: false,
    vendors: []
};

const TUBE: InsertableOut = { ...SCREW, id: "tube", supportsFasten: false };

const edge = (selectionId: string): OnshapeSelection => ({
    entityType: "EDGE",
    selectionId,
    occurrencePath: ["base"]
});

const face = (selectionId: string): OnshapeSelection => ({
    entityType: "FACE",
    selectionId,
    occurrencePath: ["base"]
});

/** As the message listener hands each pick Onshape streams over. */
function selectInOnshape(...picked: OnshapeSelection[]) {
    for (const pick of picked) {
        act(() => {
            const { shown, receive } = useOnshapeSelection.getState();
            receive([...shown, pick]);
        });
    }
}

/** What the assembly answered about its insert location; unasked leaves it pending. */
function seedInsertLocation(instanceId?: string) {
    queryClient.setQueryData(insertLocationQueryKey(ASSEMBLY), { instanceId });
}

function renderInMenu(insertable: InsertableOut) {
    return renderWithProviders(
        <FastenSection insertable={insertable} />,
        queryClient
    );
}

function renderBar() {
    return renderWithProviders(<ContextBar isLibrary />, queryClient);
}

/** Passes the wait for the picks to settle, so a check that can be sent is. */
const settlePicks = () =>
    act(() => vi.advanceTimersByTimeAsync(PICK_CHECK_DELAY_MS));

const modeInput = (name: string) => screen.getByRole("radio", { name });

/** The Fasten mode the menu shows. */
const modeOn = () =>
    screen
        .getAllByRole<HTMLInputElement>("radio")
        .find((input) => input.checked)?.labels?.[0].textContent;

const preselection = () => screen.getByRole("button", { name: /Preselection/ });

describe("fasten picks", () => {
    beforeEach(() => {
        useOnshapeLaunch.setState({
            ...ASSEMBLY,
            server: "https://cad.onshape.com"
        });
        updateUiState({
            fasten: true,
            fastenSelectionMode: SelectionMode.LOCATIONS,
            openInsertableId: undefined
        });
    });

    afterEach(() => {
        vi.useRealTimers();
        // Unmounted first: a mounted query refetches once the cache clears, after its calls are cleared
        cleanup();
        queryClient.clear();
        vi.mocked(apiPost).mockClear();
        // Never answering, as the module mock starts
        vi.mocked(apiGet)
            .mockReset()
            .mockImplementation(() => new Promise(() => undefined));
        clearFastenPicks();
        useOnshapeSelection.setState({
            focused: undefined,
            active: undefined,
            isFinished: false,
            shown: [],
            awaited: undefined,
            filtering: undefined
        });
    });

    it("lists the circular edges picked in the insert menu, leaving out faces", () => {
        renderInMenu(SCREW);
        selectInOnshape(edge("JH1"), face("JF1"), edge("JH2"));

        expect(screen.getByText("Edge 2")).toBeTruthy();
        expect(screen.queryByText("Edge 3")).toBeNull();
    });

    it("picks faces, and edges to exclude, in faces mode", async () => {
        renderInMenu(SCREW);
        await userEvent.click(modeInput("Faces"));
        selectInOnshape(face("JF1"), edge("JH1"));

        expect(useFastenPicks.getState().targets).toEqual([face("JF1")]);
        expect(screen.getByText("Edges to exclude")).toBeTruthy();
    });

    it("turns on Edges with a pick, and goes back to After insert without one", () => {
        // Last used for faces, a face selected in passing still isn't one to fasten to
        updateUiState({ fastenSelectionMode: SelectionMode.FACES });
        renderInMenu(SCREW);
        expect(modeOn()).toBe("After insert");
        selectInOnshape(face("JF1"));
        expect(modeOn()).toBe("After insert");

        selectInOnshape(edge("JH1"));
        expect(modeOn()).toBe("Edges");
        expect(getUiState().fastenSelectionMode).toBe(SelectionMode.LOCATIONS);

        // Deselected in Onshape
        act(() => useOnshapeSelection.getState().receive([]));
        expect(modeOn()).toBe("After insert");
    });

    it("keeps a mode someone chose when its picks run out, and limits picks to it", async () => {
        renderInMenu(SCREW);
        await userEvent.click(modeInput("Faces"));
        expect(useOnshapeSelection.getState().active).toBe(
            "insert-fasten-targets"
        );
        selectInOnshape(face("JF1"));
        act(() => useOnshapeSelection.getState().receive([]));
        expect(modeOn()).toBe("Faces");

        await userEvent.click(modeInput("After insert"));
        expect(useOnshapeSelection.getState().active).toBeUndefined();
        selectInOnshape(edge("JH1"));
        expect(modeOn()).toBe("Edges");
    });

    it("takes no picks while Off, and keeps those it had", async () => {
        renderInMenu(SCREW);
        selectInOnshape(edge("JH1"));
        await userEvent.click(modeInput("Off"));
        expect(getUiState().fasten).toBe(false);
        selectInOnshape(edge("JH2"));
        expect(useFastenPicks.getState().targets).toEqual([edge("JH1")]);

        await userEvent.click(modeInput("Edges"));
        expect(screen.getByText("Edge 1")).toBeTruthy();
    });

    it("inserts from Edges only once an edge is picked, and from the rest as they say", async () => {
        const addedWith = () =>
            vi
                .mocked(apiPost)
                .mock.calls.filter(([path]) =>
                    path.startsWith("/add-to-assembly")
                )
                .map(([, options]) => options?.body);
        const openMenu = () =>
            renderWithProviders(
                <InsertMenuContent
                    insertable={{ ...SCREW, isConfigurable: false }}
                    onDone={vi.fn()}
                    source={UseSource.BROWSE}
                />,
                queryClient
            );
        const insert = () =>
            userEvent.click(screen.getByRole("button", { name: "Insert" }));

        vi.mocked(apiGet).mockImplementation((path) =>
            path.includes("configuration")
                ? Promise.resolve({ parameters: [], records: [] })
                : new Promise(() => undefined)
        );
        const { unmount } = openMenu();
        await insert();
        await waitFor(() => expect(addedWith()).toHaveLength(1));
        expect(addedWith()[0]).toMatchObject({ fasten: true, targets: [] });

        await userEvent.click(modeInput("Edges"));
        await insert();
        expect(addedWith()).toHaveLength(1);
        expect(await screen.findByText("Select a circular edge.")).toBeTruthy();

        selectInOnshape(edge("JH1"));
        await insert();
        await waitFor(() => expect(addedWith()).toHaveLength(2));
        expect(addedWith()[1]).toMatchObject({
            fasten: true,
            targets: [{ entityId: "JH1" }]
        });

        await userEvent.click(modeInput("Off"));
        await insert();
        await waitFor(() => expect(addedWith()).toHaveLength(3));
        expect(addedWith()[2]).toMatchObject({ fasten: false, targets: [] });

        // The next menu doesn't open waiting for a pick
        act(() => clearFastenPicks());
        await userEvent.click(modeInput("Edges"));
        unmount();
        openMenu();
        expect(modeOn()).toBe("After insert");
    });

    it("marks a part that can fasten, filled while picks are held for it", async () => {
        const { unmount } = renderWithProviders(
            <>
                <FastenMark insertable={SCREW} />
                <FastenMark insertable={TUBE} />
            </>,
            queryClient
        );
        const mark = () => document.querySelector("svg")?.parentElement;
        expect(document.querySelectorAll("svg")).toHaveLength(1);
        await userEvent.hover(mark()!);
        expect(
            await screen.findByText("Can fasten to preselections")
        ).toBeTruthy();

        // As Preselection holds them
        act(() => setFastenTargets([edge("JH1"), edge("JH2")]));
        expect(mark()?.dataset.hasPicks).toBe("true");
        expect(
            await screen.findByText("Fastens to 2 preselections")
        ).toBeTruthy();
        unmount();

        useOnshapeLaunch.setState({ elementType: ElementType.PART_STUDIO });
        renderWithProviders(<FastenMark insertable={SCREW} />, queryClient);
        expect(document.querySelector("svg")).toBeNull();
    });

    it("has no section for a part that can't fasten, or in a Part Studio", () => {
        const { unmount } = renderInMenu(TUBE);
        expect(screen.queryByText("Fasten")).toBeNull();
        unmount();

        useOnshapeLaunch.setState({ elementType: ElementType.PART_STUDIO });
        renderInMenu(SCREW);
        expect(screen.queryByText("Fasten")).toBeNull();
    });

    it("takes picks in the context bar while closed, and counts them on Preselection", () => {
        renderBar();
        selectInOnshape(edge("JH1"), edge("JH1"), edge("JH2"));

        expect(useFastenPicks.getState().targets).toEqual([
            edge("JH1"),
            edge("JH2")
        ]);
        expect(preselection().textContent).toContain("2");
    });

    it("checks the picks one set at a time, the next once the last answers", async () => {
        vi.useFakeTimers();
        let answer: (value: unknown) => void = () => undefined;
        vi.mocked(apiPost).mockImplementation((path) =>
            path === "/auto-assembly/check"
                ? new Promise((resolve) => {
                      answer = resolve;
                  })
                : Promise.resolve({ instanceId: "marker" })
        );
        const checks = () =>
            vi
                .mocked(apiPost)
                .mock.calls.filter(([path]) => path === "/auto-assembly/check");
        renderBar();

        selectInOnshape(edge("JH1"));
        await settlePicks();
        expect(checks()).toHaveLength(1);
        selectInOnshape(edge("JH2"));
        await settlePicks();
        expect(checks()).toHaveLength(1);

        await act(async () => {
            answer({ problems: [] });
            await vi.advanceTimersByTimeAsync(0);
        });
        expect(checks()).toHaveLength(2);
    });

    it("starts selecting from Preselection, keeps the picks on Done and drops them on Cancel", async () => {
        renderBar();
        await userEvent.click(preselection());
        expect(useOnshapeSelection.getState().active).toBe(
            "insert-fasten-targets"
        );

        selectInOnshape(edge("JH1"));
        await userEvent.click(screen.getByRole("button", { name: "Done" }));
        expect(useOnshapeSelection.getState().active).toBeUndefined();
        expect(useFastenPicks.getState().targets).toEqual([edge("JH1")]);

        await userEvent.click(preselection());
        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(useFastenPicks.getState().targets).toEqual([]);
    });

    it("closes Preselection when selecting is finished from the action bar", async () => {
        renderBar();
        await userEvent.click(preselection());
        expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();

        act(() => useOnshapeSelection.getState().finishSelecting());
        expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    });

    it("offers Add insert location in the bar only when the assembly has none", async () => {
        seedInsertLocation();
        const { unmount } = renderBar();
        await userEvent.click(
            screen.getByRole("button", { name: "Add insert location" })
        );
        expect(apiPost).toHaveBeenCalledWith("/insert-location", {
            body: { targetPath: ASSEMBLY }
        });
        unmount();

        seedInsertLocation("marker");
        renderBar();
        expect(
            screen.queryByRole("button", { name: "Add insert location" })
        ).toBeNull();
    });

    it("asks again on focus once its answer is old, offering Add insert location once the marker is gone", async () => {
        const answer = vi
            .mocked(apiGet)
            .mockResolvedValue({ instanceId: "marker" });
        seedInsertLocation("marker");
        renderBar();
        // Whatever mounting asked has answered, with the marker still there
        await waitFor(() =>
            expect(
                queryClient.isFetching({
                    queryKey: insertLocationQueryKey(ASSEMBLY)
                })
            ).toBe(0)
        );
        expect(
            screen.queryByRole("button", { name: "Add insert location" })
        ).toBeNull();

        // Deleted in Onshape since, and the answer is now old
        answer.mockResolvedValue({ instanceId: undefined });
        queryClient.setQueryData(
            insertLocationQueryKey(ASSEMBLY),
            { instanceId: "marker" },
            { updatedAt: Date.now() - 60 * 1000 }
        );
        const asked = answer.mock.calls.length;
        act(() => {
            window.dispatchEvent(new Event("focus"));
        });

        expect(
            await screen.findByRole(
                "button",
                { name: "Add insert location" },
                { timeout: 5000 }
            )
        ).toBeTruthy();
        expect(answer.mock.calls.length).toBe(asked + 1);
    });

    it("doesn't ask again on focus while its answer is fresh", () => {
        seedInsertLocation("marker");
        renderBar();
        const asked = vi.mocked(apiGet).mock.calls.length;
        act(() => {
            window.dispatchEvent(new Event("focus"));
        });
        expect(vi.mocked(apiGet).mock.calls).toHaveLength(asked);
    });

    it("hands the bar's picks to the insert menu while one is open", () => {
        const { rerender } = renderBar();
        selectInOnshape(edge("JH1"));

        act(() => updateUiState({ openInsertableId: SCREW.id }));
        rerender(
            <>
                <ContextBar isLibrary />
                <FastenSection insertable={SCREW} />
            </>
        );
        expect(document.querySelectorAll("[data-focused]")).toHaveLength(1);
        selectInOnshape(edge("JH2"));
        expect(useFastenPicks.getState().targets).toEqual([
            edge("JH1"),
            edge("JH2")
        ]);
    });

    it("has no context bar on a utility's page, where a list limiting picks shows the selecting action bar", async () => {
        renderWithProviders(
            <>
                <ContextBar isLibrary={false} />
                <SelectingActionBar />
            </>,
            queryClient
        );
        expect(screen.queryByRole("button")).toBeNull();

        act(() => useOnshapeSelection.setState({ filtering: "selection-1" }));
        // The insert menu would cover it
        act(() => updateUiState({ openInsertableId: SCREW.id }));
        expect(screen.queryByRole("button")).toBeNull();
        act(() => updateUiState({ openInsertableId: undefined }));
        await userEvent.click(
            await screen.findByRole("button", { name: "Stop selecting" })
        );
        expect(useOnshapeSelection.getState().isFinished).toBe(true);
    });
});
