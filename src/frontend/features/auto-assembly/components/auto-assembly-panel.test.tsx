import { Program } from "@backend/features/library/program";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import {
    AssemblyJobState,
    AssemblyRunKind,
    DeclaredPartStatus,
    FastenerMode,
    FastenerType,
    AssemblyTaskAction,
    AssemblyTaskState,
    type AutoAssemblyIn,
    PickList,
    ProblemKind,
    ProblemSeverity,
    RunPartRole,
    SelectedEntityType,
    SelectionMode,
    StopCondition
} from "@backend/features/auto-assembly/contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { apiGet, apiPost } from "../../../lib/api-client";
import {
    assemblyJobQueryKey,
    fastenerSetQueryKey,
    pickCheckQueryKey
} from "../../../lib/query-keys";
import { seedVersions } from "../../../../__test_utils__/versions";
import {
    FASTENER_SET,
    SCREW_ONLY_SET
} from "../../../../__test_utils__/fastener-set";
import { type QueryClient } from "@tanstack/react-query";
import {
    selectionKey,
    toSelectedEntities,
    useOnshapeSelection,
    type OnshapeSelection
} from "../../../lib/selection";
import {
    defaultChoices,
    fastenerOptions,
    Part,
    settleChoices
} from "../options";
import { FormInput } from "../parameters";
import { PICK_CHECK_DELAY_MS } from "../queries";
import { migrateChoices, specifiedKey, useAutoAssemblyStore } from "../store";
import * as Notifications from "../../../lib/notifications";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { AutoAssemblyPanel } from "./auto-assembly-panel";
import { JobDetails, JobDetailsTitle } from "./job-details";
import { AssembleDialog } from "./assemble-dialog";
import { AutoAssemblyCallout } from "./auto-assembly-callout";
import { UtilityTab } from "../../../lib/app-tab";
import { updateUiState } from "../../../lib/ui-state";
import {
    FASTENER_LIBRARY,
    FastenerKind,
    type FastenerSet,
    StudioInput
} from "@backend/features/auto-assembly/studios";
import {
    DEFAULT_TEAM_SETTINGS,
    GenericVendorPolicy,
    type TeamSettings
} from "@backend/features/teams/contract";

vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn(() =>
        Promise.resolve({ state: AssemblyJobState.RUNNING, tasks: [] })
    )
}));

const { navigateToTab } = vi.hoisted(() => ({ navigateToTab: vi.fn() }));
vi.mock("../../../lib/tabs", () => ({ useNavigateToTab: () => navigateToTab }));

// Signed out, so the job query only reads what a test seeds
vi.mock("../../auth/access-level", () => ({ useIsSignedIn: () => false }));

const team = vi.hoisted(() => ({
    settings: undefined as TeamSettings | undefined
}));
vi.mock("../../teams/queries", () => ({
    useCurrentTeamSettings: () => team.settings
}));

const ASSEMBLY = {
    documentId: "doc",
    instanceType: "w" as const,
    instanceId: "ws",
    elementId: "asm"
};

const face = (id: string): OnshapeSelection => ({
    entityType: "FACE",
    selectionId: id,
    occurrencePath: ["plate"]
});

function select(...selections: OnshapeSelection[]) {
    act(() => useOnshapeSelection.getState().receive(selections));
}

async function choose(
    label: string,
    option: string,
    user: Pick<UserEvent, "click"> = userEvent
) {
    await user.click(screen.getByLabelText(label));
    await user.click(await screen.findByRole("option", { name: option }));
}

/** FRCDesignLib at a cache version, and the fasteners it had loaded by then. */
function seedFasteners(
    queryClient: QueryClient,
    set: FastenerSet | null,
    cacheVersion = 1
) {
    seedVersions(queryClient, {
        libraries: { [FASTENER_LIBRARY]: cacheVersion }
    });
    queryClient.setQueryData(fastenerSetQueryKey(cacheVersion), set);
}

/** As the app renders it, the library having loaded the fasteners. */
function renderPanel(
    queryClient = createTestQueryClient(),
    set: FastenerSet = FASTENER_SET
) {
    seedFasteners(queryClient, set);
    return renderWithProviders(
        <AutoAssemblyPanel assembly={ASSEMBLY} />,
        queryClient
    );
}

const insertButton = () =>
    screen.getByRole<HTMLButtonElement>("button", { name: "Insert" });

beforeEach(() => {
    vi.spyOn(window.parent, "postMessage").mockImplementation(vi.fn());
    useOnshapeSelection.setState({
        focused: undefined,
        shown: [],
        awaited: undefined
    });
    useAutoAssemblyStore.setState({
        ...defaultChoices(),
        targets: [],
        excluded: [],
        replaced: [],
        stopFace: [],
        specified: []
    });
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    team.settings = undefined;
});

/** Fakes the clock, for `settlePicks` to move; the user returned acts on it. */
function setupFakeClock() {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

/** Passes the wait for the picks to settle, so the panel reads the check's answer. */
const settlePicks = () =>
    act(() => vi.advanceTimersByTimeAsync(PICK_CHECK_DELAY_MS));

/** The screw's inputs the picks still set, as the panel sends them with a check. */
function followedInputs(): StudioInput[] {
    const { specified } = useAutoAssemblyStore.getState();
    return Object.values(StudioInput).filter(
        (id) => !specified.includes(specifiedKey("screw", id))
    );
}

describe("AutoAssemblyPanel", () => {
    it("says so until the library has loaded the fasteners, and shows them at the version its load bumps to", async () => {
        const queryClient = createTestQueryClient();
        seedFasteners(queryClient, null);
        const { unmount } = renderWithProviders(
            <AutoAssemblyPanel assembly={ASSEMBLY} />,
            queryClient
        );
        expect(screen.getByText("No fasteners are loaded yet")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Insert" })).toBeNull();
        unmount();

        // The load bumps FRCDesignLib's version, which keys a new request
        vi.mocked(apiGet).mockResolvedValueOnce(FASTENER_SET);
        renderWithProviders(
            <AutoAssemblyPanel assembly={ASSEMBLY} />,
            queryClient
        );
        act(() => {
            seedVersions(queryClient, {
                libraries: { [FASTENER_LIBRARY]: 2 }
            });
        });
        expect(
            await screen.findByRole("button", { name: "Insert" })
        ).toBeTruthy();
        expect(apiGet).toHaveBeenCalledWith("/auto-assembly/parts", {
            cacheId: 2
        });
    });

    it("picks circular edges by default, or faces with edges to exclude", async () => {
        renderPanel();
        expect(
            screen.getByText("Circular edges", { selector: "p" })
        ).toBeTruthy();
        expect(screen.queryByText("Edges to exclude")).toBeNull();

        await choose("Select by", "Faces");

        expect(screen.getByText("Edges to exclude")).toBeTruthy();
    });

    it("inserts what's picked with the parts chosen, stopping selecting, then clears the picks", async () => {
        renderPanel();
        await choose("Select by", "Faces");
        expect(insertButton().disabled).toBe(true);

        await userEvent.click(screen.getByText("Faces", { selector: "p" }));
        select(face("F"));
        // Above Insert, in the footer, so nothing on the page is under it
        act(() => useOnshapeSelection.setState({ filtering: "selection-1" }));
        const stop = screen.getByRole("button", { name: "Stop selecting" });
        expect(insertButton().parentElement?.contains(stop)).toBe(true);
        await userEvent.click(insertButton());

        expect(useOnshapeSelection.getState()).toMatchObject({
            focused: undefined,
            isFinished: true
        });

        expect(apiPost).toHaveBeenCalledWith("/auto-assembly/insert", {
            body: expect.objectContaining({
                selectionMode: SelectionMode.FACES,
                targets: [
                    {
                        occurrencePath: ["plate"],
                        entityId: "F",
                        entityType: "FACE"
                    }
                ],
                excluded: [],
                options: expect.objectContaining({
                    mode: FastenerMode.AUTOMATIC,
                    nut: {
                        vendor: "MCMASTER",
                        size: "NO_10_32",
                        type: "NYLOCK"
                    }
                })
            })
        });
        expect(useAutoAssemblyStore.getState().targets).toEqual([]);
    });

    it("replaces the screws picked, selected by Existing screws", async () => {
        renderPanel();
        await choose("Select by", "Existing screws");
        // Screws to replace is the only list, so it takes picks
        expect(
            screen.queryByText("Circular edges", { selector: "p" })
        ).toBeNull();
        select({ ...face("S"), entityType: "BODY" });
        expect(screen.getByText("Screw 1")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Insert" })).toBeNull();

        await userEvent.click(screen.getByRole("button", { name: "Replace" }));
        expect(apiPost).toHaveBeenCalledWith("/auto-assembly/insert", {
            body: expect.objectContaining({
                selectionMode: SelectionMode.SCREWS,
                targets: [],
                replaced: [
                    {
                        occurrencePath: ["plate"],
                        entityId: "S",
                        entityType: "BODY"
                    }
                ]
            })
        });
        expect(useAutoAssemblyStore.getState().replaced).toEqual([]);
    });

    it("says a run is going and that work can go on, and holds the next one", () => {
        useAutoAssemblyStore.setState({ targets: [face("F")] });
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(assemblyJobQueryKey(ASSEMBLY), {
            state: AssemblyJobState.RUNNING,
            tasks: [
                {
                    action: AssemblyTaskAction.INDEX,
                    state: AssemblyTaskState.RUNNING
                }
            ]
        });
        renderPanel(queryClient);

        expect(
            screen.getByText("Indexing holes. You can keep working.")
        ).toBeTruthy();
        expect(insertButton().disabled).toBe(true);
    });

    it("shows a part's rows while it's ticked, and a nut washer only with a nut", async () => {
        // Generic makes one washer in each size, so its Type would be hidden
        useAutoAssemblyStore.setState({ screw: { vendor: "MCMASTER" } });
        renderPanel();
        // The nut's Type; the screw washer isn't ticked
        expect(screen.getAllByLabelText("Type")).toHaveLength(1);

        await userEvent.click(
            screen.getByRole("checkbox", { name: "Add screw washer" })
        );
        expect(screen.getAllByLabelText("Type")).toHaveLength(2);

        await userEvent.click(
            screen.getByRole("checkbox", { name: "Add nut" })
        );
        expect(
            screen.queryByRole("checkbox", { name: "Add nut washer" })
        ).toBeNull();
    });

    it("asks for a washer's vendor under any screw, and never a nut's", async () => {
        renderPanel();
        await userEvent.click(
            screen.getByRole("checkbox", { name: "Add screw washer" })
        );
        // The screw's and the washer's; McMaster-Carr makes every nut, so a nut's isn't asked
        const [, washerVendor] = screen.getAllByLabelText("Vendor");
        expect(washerVendor).toBeTruthy();

        // The washer's own, under the Generic screw
        await userEvent.click(washerVendor);
        await userEvent.click(
            await screen.findByRole("option", { name: "McMaster-Carr" })
        );
        expect(
            useAutoAssemblyStore.getState().parts[Part.SCREW_WASHER].vendor
        ).toBe("MCMASTER");
    });

    it("hides the vendor where the team requires Generic, and leaves Generic out where it bans it", async () => {
        team.settings = {
            ...DEFAULT_TEAM_SETTINGS,
            genericVendor: GenericVendorPolicy.REQUIRE
        };
        const { unmount } = renderPanel();
        await userEvent.click(
            screen.getByRole("checkbox", { name: "Add screw washer" })
        );
        expect(screen.queryByLabelText("Vendor")).toBeNull();
        unmount();

        team.settings = {
            ...DEFAULT_TEAM_SETTINGS,
            genericVendor: GenericVendorPolicy.BAN
        };
        renderPanel();
        await userEvent.click(screen.getAllByLabelText("Vendor")[0]);
        expect(screen.queryByRole("option", { name: "Generic" })).toBeNull();
        screen.getByRole("option", { name: "McMaster-Carr" });
    });

    it("sizes a screw automatically until switched to manual, then asks its length", async () => {
        renderPanel();
        expect(screen.queryByLabelText("Length")).toBeNull();

        await choose("Sizing", "Manual");
        expect(useAutoAssemblyStore.getState().mode).toBe(FastenerMode.PRESET);
        expect(screen.getByLabelText("Length")).toBeTruthy();

        await choose("Sizing", "Automatic");
        expect(useAutoAssemblyStore.getState().mode).toBe(
            FastenerMode.AUTOMATIC
        );
        expect(screen.queryByLabelText("Length")).toBeNull();
    });

    it("asks for a screw's finish before its length, and whether it's fully threaded only beside a manual length sold both ways", async () => {
        useAutoAssemblyStore.setState({
            mode: FastenerMode.PRESET,
            screw: { vendor: "MCMASTER", size: "NO_8_32", head: "SOCKET" }
        });
        renderPanel();
        expect(screen.getByLabelText("Finish")).toBeTruthy();
        expect(screen.queryByLabelText("Fully threaded")).toBeNull();

        await choose("Length", "2 in");
        expect(screen.getByLabelText("Fully threaded")).toBeTruthy();

        await choose("Length", "1/2 in");
        expect(screen.queryByLabelText("Fully threaded")).toBeNull();
    });

    it("won't insert while every hole picked has an error", async () => {
        const user = setupFakeClock();
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await user.click(screen.getByText("Circular edges", { selector: "p" }));
        const edge = { ...face("E"), entityType: "EDGE" };
        select(edge);
        expect(insertButton().disabled).toBe(false);
        const settled = settleChoices(
            FASTENER_SET,
            useAutoAssemblyStore.getState()
        );
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.LOCATIONS,
                targets: toSelectedEntities([edge]),
                excluded: [],
                replaced: [],
                options: fastenerOptions(settled, Program.FRC),
                followed: followedInputs()
            }),
            {
                problems: [
                    {
                        key: selectionKey(edge),
                        message: "Nothing fits.",
                        severity: ProblemSeverity.ERROR,
                        kind: ProblemKind.NO_FIT
                    }
                ]
            }
        );

        await settlePicks();
        expect(insertButton().disabled).toBe(true);
    });

    it("says to activate the first list when something it takes is picked with no list taking picks", async () => {
        const toast = vi.spyOn(Notifications, "showInfoToast");
        renderPanel();
        act(() => useOnshapeSelection.getState().finishSelecting());
        const edge = { ...face("E"), entityType: "EDGE" };

        // Circular edges takes edges, not faces
        select(face("F"));
        expect(toast).not.toHaveBeenCalled();
        select(face("F"), edge);
        expect(toast).toHaveBeenCalledWith(
            "To make selections, activate the circular edges selection parameter.",
            { id: expect.any(String) }
        );
        expect(useAutoAssemblyStore.getState().targets).toEqual([]);

        // Folded away, it's still the list to activate
        toast.mockClear();
        await userEvent.click(screen.getByText("Selections"));
        select();
        select(edge);
        expect(toast).toHaveBeenCalledTimes(1);

        // Under Faces, only a face: an edge to exclude is never the first pick
        await userEvent.click(screen.getByText("Selections"));
        await choose("Select by", "Faces");
        act(() => useOnshapeSelection.getState().finishSelecting());
        toast.mockClear();
        select();
        select(edge);
        expect(toast).not.toHaveBeenCalled();
        select(edge, face("F"));
        expect(toast).toHaveBeenCalledWith(
            "To make selections, activate the faces selection parameter.",
            { id: expect.any(String) }
        );
    });

    it("sizes the screw by the first hole picked, until Size is chosen by hand", async () => {
        const user = setupFakeClock();
        const toast = vi.spyOn(Notifications, "showInfoToast");
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await user.click(screen.getByText("Circular edges", { selector: "p" }));
        select({ ...face("E"), entityType: "EDGE" });
        // What the panel sends the check, answered as a 1/4-20 hole
        const settled = settleChoices(
            FASTENER_SET,
            useAutoAssemblyStore.getState()
        );
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.LOCATIONS,
                targets: toSelectedEntities(
                    useAutoAssemblyStore.getState().targets
                ),
                excluded: [],
                replaced: [],
                options: fastenerOptions(settled, Program.FRC),
                followed: followedInputs()
            }),
            { problems: [], holeSize: "QUARTER_20" }
        );
        await settlePicks();
        expect(useAutoAssemblyStore.getState().screw.size).toBe("QUARTER_20");
        expect(toast).toHaveBeenCalledWith("Screw size updated", {
            id: expect.any(String)
        });

        await choose("Size", "#8-32", user);
        useAutoAssemblyStore.getState().followScrew({ size: "QUARTER_20" });
        expect(useAutoAssemblyStore.getState().screw.size).toBe("NO_8_32");

        // Free to follow again once a run starts
        useAutoAssemblyStore.getState().finishRun();
        useAutoAssemblyStore.getState().followScrew({ size: "QUARTER_20" });
        expect(useAutoAssemblyStore.getState().screw.size).toBe("QUARTER_20");
    });

    it("takes a flat head for a countersunk first hole, and the default head back for a plain one", async () => {
        const user = setupFakeClock();
        const toast = vi.spyOn(Notifications, "showInfoToast");
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await user.click(screen.getByText("Circular edges", { selector: "p" }));
        select({ ...face("E"), entityType: "EDGE" });
        const studioDefault = FASTENER_SET.studios[
            FastenerKind.SCREW
        ].parameters.find((parameter) => parameter.id === "head")?.default;
        // Answers the check the panel sends now with the first hole as described
        const answer = (isHoleCountersunk: boolean) => {
            const state = useAutoAssemblyStore.getState();
            queryClient.setQueryData(
                pickCheckQueryKey({
                    assembly: ASSEMBLY,
                    selectionMode: SelectionMode.LOCATIONS,
                    targets: toSelectedEntities(state.targets),
                    excluded: [],
                    replaced: [],
                    options: fastenerOptions(
                        settleChoices(FASTENER_SET, state),
                        Program.FRC
                    ),
                    followed: followedInputs()
                }),
                { problems: [], holeSize: "NO_10_32", isHoleCountersunk }
            );
        };

        answer(true);
        await settlePicks();
        expect(useAutoAssemblyStore.getState().screw.head).toBe("FLAT");
        // The size is the screw's already, so only its type changed
        expect(toast).toHaveBeenLastCalledWith("Screw type updated", {
            id: expect.any(String)
        });
        answer(false);
        await settlePicks();
        expect(useAutoAssemblyStore.getState().screw.head).toBe(studioDefault);

        // Chosen by hand, the head stays whatever the hole
        await choose("Head", "Socket head", user);
        useAutoAssemblyStore.getState().followScrew({ head: "FLAT" });
        expect(useAutoAssemblyStore.getState().screw.head).toBe("SOCKET");
    });

    it("sets each washer's vendor from the screw's, but a vendor set by hand, and leaves the nut's", async () => {
        renderPanel();
        await userEvent.click(
            screen.getByRole("checkbox", { name: "Add screw washer" })
        );
        const vendorOf = (part: Part) =>
            settleChoices(FASTENER_SET, useAutoAssemblyStore.getState()).parts[
                part
            ]?.vendor;

        // The washer's, by hand, then the screw's
        const [screwVendor, washerVendor] = screen.getAllByLabelText("Vendor");
        await userEvent.click(washerVendor);
        await userEvent.click(
            await screen.findByRole("option", { name: "WCP" })
        );
        await userEvent.click(screwVendor);
        await userEvent.click(
            await screen.findByRole("option", { name: "McMaster-Carr" })
        );

        expect(vendorOf(Part.SCREW_WASHER)).toBe("WCP");
        expect(vendorOf(Part.NUT_WASHER)).toBe("MCMASTER");
        expect(
            useAutoAssemblyStore.getState().parts[Part.NUT].vendor
        ).toBeUndefined();
    });

    it("drops the nut's vendor saved from the screw's, and keeps the other choices", () => {
        const saved = {
            ...defaultChoices(),
            screw: { vendor: "WCP" },
            parts: {
                [Part.SCREW_WASHER]: { vendor: "WCP" },
                [Part.NUT]: { vendor: "WCP", type: "HEX" },
                [Part.NUT_WASHER]: { vendor: "WCP" }
            }
        };
        expect(migrateChoices(saved, 1)).toEqual({
            ...saved,
            parts: { ...saved.parts, [Part.NUT]: { type: "HEX" } }
        });
        expect(migrateChoices(saved, 0)).toEqual(defaultChoices());
    });

    it("forgets what was set by hand once Insert is clicked, or the panel opens again", () => {
        const { unmount } = renderPanel();
        const store = useAutoAssemblyStore.getState;
        act(() => store().setScrew("size", "NO_8_32"));
        act(() => store().followScrew({ size: "QUARTER_20" }));
        expect(store().screw.size).toBe("NO_8_32");

        act(() => store().finishRun());
        act(() => store().followScrew({ size: "QUARTER_20" }));
        expect(store().screw.size).toBe("QUARTER_20");

        act(() => store().setScrew("size", "NO_8_32"));
        unmount();
        renderPanel();
        act(() => store().followScrew({ size: "QUARTER_20" }));
        expect(store().screw.size).toBe("QUARTER_20");
    });

    it("takes the first existing screw picked as the screw, but what's chosen by hand", async () => {
        const user = setupFakeClock();
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await choose("Select by", "Existing screws", user);
        select({ ...face("S"), entityType: "BODY" });
        await choose("Head", "Socket head", user);
        const settled = settleChoices(
            FASTENER_SET,
            useAutoAssemblyStore.getState()
        );
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.SCREWS,
                targets: [],
                excluded: [],
                replaced: toSelectedEntities(
                    useAutoAssemblyStore.getState().replaced
                ),
                options: fastenerOptions(settled, Program.FRC),
                followed: followedInputs()
            }),
            {
                problems: [],
                existingScrew: { screw: { size: "NO_8_32", head: "BUTTON" } }
            }
        );
        await settlePicks();
        expect(useAutoAssemblyStore.getState().screw.size).toBe("NO_8_32");
        expect(useAutoAssemblyStore.getState().screw.head).toBe("SOCKET");
    });

    it("adds the washers and nut the existing screw has, as it has them, but what's chosen by hand", async () => {
        const user = setupFakeClock();
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        useAutoAssemblyStore
            .getState()
            .updateFastener(
                { ...face("S"), entityType: "BODY" },
                FastenerType.SCREW
            );
        await user.click(
            await screen.findByRole("checkbox", { name: "Add nut washer" })
        );
        const state = useAutoAssemblyStore.getState();
        expect(state.form.selectBy).toBe(SelectionMode.SCREWS);
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.SCREWS,
                targets: [],
                excluded: [],
                replaced: toSelectedEntities(state.replaced),
                options: fastenerOptions(
                    settleChoices(FASTENER_SET, state),
                    Program.FRC
                ),
                followed: followedInputs()
            }),
            {
                problems: [],
                existingScrew: {
                    screw: { size: "NO_10_32" },
                    screwWasher: { type: "OD_3_4_X_0_062" }
                }
            }
        );

        await settlePicks();
        expect(useAutoAssemblyStore.getState().added).toEqual({
            screwWasher: true,
            nut: false,
            nutWasher: true
        });
        expect(useAutoAssemblyStore.getState().parts.screwWasher.type).toBe(
            "OD_3_4_X_0_062"
        );
    });

    it("asks what to fasten before what to fasten with, each group folding from its header", async () => {
        renderPanel();
        const titles = [
            "Selections",
            "Fastener",
            "Length",
            "Add screw washer",
            "Add nut",
            "Add nut washer"
        ].map((title) => screen.getByText(title, { selector: "p, label" }));
        titles
            .slice(1)
            .forEach((title, index) =>
                expect(
                    titles[index].compareDocumentPosition(title) &
                        Node.DOCUMENT_POSITION_FOLLOWING
                ).toBeTruthy()
            );

        // Folded, its rows are hidden, not gone
        const sizing = () =>
            screen.queryByRole("textbox", { name: "Sizing" }) ??
            screen.queryByRole("combobox", { name: "Sizing" });
        expect(sizing()).toBeTruthy();
        await userEvent.click(screen.getByText("Fastener", { selector: "p" }));
        expect(sizing()).toBeNull();
    });

    it("ticks a group by its title, and folds it from its chevron", async () => {
        renderPanel();
        const nut = () =>
            screen.getByRole<HTMLInputElement>("checkbox", { name: "Add nut" });
        const type = () =>
            screen.queryByRole("textbox", { name: "Type" }) ??
            screen.queryByRole("combobox", { name: "Type" });
        await userEvent.click(screen.getByText("Add nut"));
        expect(nut().checked).toBe(false);
        expect(useAutoAssemblyStore.getState().added.nut).toBe(false);
        await userEvent.click(screen.getByText("Add nut"));
        expect(type()).toBeTruthy();

        const chevron = nut()
            .closest(".mantine-Accordion-item")
            ?.querySelector("[data-group-header]");
        await userEvent.click(chevron as HTMLElement);
        expect(nut().checked).toBe(true);
        expect(type()).toBeNull();
    });

    it("asks for no screw while the app is set to FTC", () => {
        updateUiState({ program: Program.FTC });
        renderPanel();
        expect(
            screen.getByText("FTC fasteners aren't available yet.")
        ).toBeDefined();
        expect(screen.queryByText("Add screw washer")).toBeNull();
    });

    it("has no screw washer under a flat head", () => {
        useAutoAssemblyStore.setState({ screw: { head: "FLAT" } });
        renderPanel();
        expect(screen.queryByText("Add screw washer")).toBeNull();
    });

    it("stops an automatic screw by the condition chosen, asked in its own group, and a manual one not at all", async () => {
        renderPanel();
        expect(screen.queryByLabelText("Max length")).toBeNull();
        expect(screen.getByLabelText("Max thread depth")).toBeTruthy();
        // Asked before the washers and nut
        expect(
            screen
                .getByLabelText("Stop condition")
                .compareDocumentPosition(
                    screen.getByRole("checkbox", { name: "Add nut" })
                ) & Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();

        await choose("Stop condition", "Max length");
        expect(screen.getByLabelText("Max length")).toBeTruthy();

        await choose("Sizing", "Manual");
        expect(screen.queryByLabelText("Stop condition")).toBeNull();
        expect(screen.queryByLabelText("Max thread depth")).toBeNull();
    });

    it("stops at a planar face picked, and won't insert without one", async () => {
        renderPanel();
        await userEvent.click(
            screen.getByText("Circular edges", { selector: "p" })
        );
        select({ ...face("E"), entityType: "EDGE" });
        await choose("Stop condition", "Face");
        expect(insertButton().disabled).toBe(true);

        await userEvent.click(screen.getByText("Face to stop at"));
        select(face("P"), face("Q"));
        expect(screen.getByText("Face 1")).toBeTruthy();
        expect(screen.queryByText("Face 2")).toBeNull();
        await userEvent.click(insertButton());

        expect(apiPost).toHaveBeenCalledWith("/auto-assembly/insert", {
            body: expect.objectContaining({
                stopFace: {
                    occurrencePath: ["plate"],
                    entityId: "Q",
                    entityType: "FACE"
                },
                options: expect.objectContaining({ stop: StopCondition.FACE })
            })
        });
    });

    it("offers rivets only where the library loaded them", async () => {
        const { unmount } = renderPanel(
            createTestQueryClient(),
            SCREW_ONLY_SET
        );
        expect(screen.queryByLabelText("Fastener type")).toBeNull();
        unmount();

        renderPanel();
        await choose("Fastener type", "Rivet");
        expect(
            settleChoices(FASTENER_SET, useAutoAssemblyStore.getState())
                .fastener
        ).toBe(FastenerType.RIVET);
    });

    it("inserts rivets alone, sizing the grip automatically until switched to manual", async () => {
        renderPanel();
        await choose("Fastener type", "Rivet");
        expect(screen.queryByText("Add nut")).toBeNull();
        expect(screen.queryByLabelText("Stop condition")).toBeNull();
        expect(screen.queryByLabelText("Grip")).toBeNull();

        await choose("Sizing", "Manual");
        await choose("Grip", "1/4 to 3/8 in");
        await userEvent.click(screen.getByLabelText("Select by"));
        expect(
            screen.queryByRole("option", { name: "Existing screws" })
        ).toBeNull();
        expect(
            screen.getByRole("option", { name: "Existing rivets" })
        ).toBeTruthy();
        await userEvent.click(
            await screen.findByRole("option", { name: "Circular edges" })
        );

        await userEvent.click(
            screen.getByText("Circular edges", { selector: "p" })
        );
        select({ ...face("E"), entityType: "EDGE" });
        await userEvent.click(insertButton());

        const body = vi.mocked(apiPost).mock.calls.at(-1)?.[1]?.body as
            | AutoAssemblyIn
            | undefined;
        const options = body?.options;
        expect(options).toMatchObject({
            fastener: FastenerType.RIVET,
            mode: FastenerMode.PRESET,
            stop: StopCondition.ALL_HOLES,
            rivet: { size: "IN_3_16", grip: "GRIP_3_8" }
        });
        expect(options).not.toHaveProperty("nut");
    });

    it("sizes the rivet by the first hole picked, and countersinks it, until Size is chosen by hand", async () => {
        const user = setupFakeClock();
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await choose("Fastener type", "Rivet", user);
        await user.click(screen.getByText("Circular edges", { selector: "p" }));
        select({ ...face("E"), entityType: "EDGE" });
        const settled = settleChoices(
            FASTENER_SET,
            useAutoAssemblyStore.getState()
        );
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.LOCATIONS,
                targets: toSelectedEntities(
                    useAutoAssemblyStore.getState().targets
                ),
                excluded: [],
                replaced: [],
                options: fastenerOptions(settled, Program.FRC),
                followed: Object.values(StudioInput)
            }),
            { problems: [], holeSize: "IN_1_8", isHoleCountersunk: true }
        );
        await settlePicks();
        expect(useAutoAssemblyStore.getState().rivet).toMatchObject({
            size: "IN_1_8",
            head: "COUNTERSUNK"
        });

        await choose("Size", "5/32 in (#8)", user);
        useAutoAssemblyStore.getState().followRivet({ size: "IN_1_8" });
        expect(useAutoAssemblyStore.getState().rivet.size).toBe("IN_5_32");
    });

    it("updates the rivets picked, sized as the first until Size is chosen by hand", async () => {
        const user = setupFakeClock();
        const queryClient = createTestQueryClient();
        renderPanel(queryClient);
        await choose("Fastener type", "Rivet", user);
        await choose("Select by", "Existing rivets", user);
        expect(
            screen.getByText("Rivets to update", { selector: "p" })
        ).toBeTruthy();
        select({ ...face("R"), entityType: "BODY" });
        const settled = settleChoices(
            FASTENER_SET,
            useAutoAssemblyStore.getState()
        );
        queryClient.setQueryData(
            pickCheckQueryKey({
                assembly: ASSEMBLY,
                selectionMode: SelectionMode.SCREWS,
                targets: [],
                excluded: [],
                replaced: toSelectedEntities(
                    useAutoAssemblyStore.getState().replaced
                ),
                options: fastenerOptions(settled, Program.FRC),
                followed: Object.values(StudioInput)
            }),
            { problems: [], existingRivet: { size: "IN_1_8" } }
        );
        await settlePicks();
        expect(useAutoAssemblyStore.getState().rivet.size).toBe("IN_1_8");
        await user.click(screen.getByRole("button", { name: "Replace" }));

        const body = vi.mocked(apiPost).mock.calls.at(-1)?.[1]?.body as
            | AutoAssemblyIn
            | undefined;
        expect(body).toMatchObject({
            selectionMode: SelectionMode.SCREWS,
            targets: [],
            replaced: [{ entityId: "R", entityType: "BODY" }],
            options: { fastener: FastenerType.RIVET, rivet: { size: "IN_1_8" } }
        });

        await choose("Size", "5/32 in (#8)");
        useAutoAssemblyStore.getState().followRivet({ size: "IN_1_8" });
        expect(useAutoAssemblyStore.getState().rivet.size).toBe("IN_5_32");
    });

    it("clears the fasteners to update when the fastener type changes", () => {
        useAutoAssemblyStore
            .getState()
            .updateFastener(
                { ...face("S"), entityType: "BODY" },
                FastenerType.SCREW
            );
        useAutoAssemblyStore
            .getState()
            .setForm(FormInput.FASTENER, FastenerType.RIVET);
        expect(useAutoAssemblyStore.getState().replaced).toEqual([]);
    });

    it("updates existing screws as screws", () => {
        useAutoAssemblyStore
            .getState()
            .setForm(FormInput.FASTENER, FastenerType.RIVET);
        useAutoAssemblyStore
            .getState()
            .updateFastener(
                { ...face("S"), entityType: "BODY" },
                FastenerType.SCREW
            );
        expect(useAutoAssemblyStore.getState().form).toMatchObject({
            [FormInput.FASTENER]: FastenerType.SCREW,
            [FormInput.SELECT_BY]: SelectionMode.SCREWS
        });
    });
});

describe("AutoAssemblyCallout", () => {
    const renderCallout = (insertableId: string, onOpen = vi.fn()) => {
        const queryClient = createTestQueryClient();
        seedFasteners(queryClient, FASTENER_SET);
        renderWithProviders(
            <AutoAssemblyCallout insertableId={insertableId} onOpen={onOpen} />,
            queryClient
        );
        return onOpen;
    };
    const launch = (elementType: string) =>
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceId: "ws",
            instanceType: "w",
            elementId: "asm",
            elementType: elementType as never
        });

    it("points a library nut inserted into an assembly at Auto Assembly, switching to it", async () => {
        launch("ASSEMBLY");
        const onOpen = renderCallout(
            FASTENER_SET.studios[FastenerKind.NUT].insertableId
        );
        expect(
            screen.getByText("Nuts are also available via Auto Assembly.")
        ).toBeTruthy();

        await userEvent.click(
            screen.getByRole("button", { name: "Auto Assembly" })
        );
        expect(onOpen).toHaveBeenCalled();
        expect(navigateToTab).toHaveBeenCalledWith(UtilityTab.AUTO_ASSEMBLY);
    });

    it("says nothing for another part, or in a Part Studio", () => {
        launch("ASSEMBLY");
        renderCallout("bracket-row");
        launch("PARTSTUDIO");
        renderCallout(FASTENER_SET.studios[FastenerKind.SCREW].insertableId);
        expect(
            screen.queryByText(/also available via Auto Assembly/)
        ).toBeNull();
    });
});

describe("AssembleDialog", () => {
    const part = (key: string, status: DeclaredPartStatus, more = {}) => ({
        key,
        name: `Part ${key}`,
        status,
        hostPath: ["plate"],
        canFlip: false,
        ...more
    });
    const answer = (parts: object[]) =>
        vi
            .mocked(apiPost)
            .mockImplementation((path) =>
                Promise.resolve(
                    path === "/auto-assembly/declared/check"
                        ? { parts }
                        : { state: AssemblyJobState.RUNNING, tasks: [] }
                )
            );

    it("says so when the assembly has no FeatureScript parts", async () => {
        answer([]);
        renderWithProviders(<AssembleDialog assembly={ASSEMBLY} />);
        expect(await screen.findByText("No FeatureScript parts")).toBeTruthy();
        expect(screen.queryByRole("button", { name: /Assemble/ })).toBeNull();
    });

    it("assembles the parts left ticked, flipping those asked, and only those that can be", async () => {
        answer([
            part("a", DeclaredPartStatus.READY, { canFlip: true }),
            part("b", DeclaredPartStatus.READY, {
                nut: { name: "#10-32 Nylock Nut" },
                warning: "The closest screw, 1/2 in, is too long."
            }),
            part("c", DeclaredPartStatus.PLACED),
            part("d", DeclaredPartStatus.UNPLACEABLE, {
                reason: "FRCDesign's library doesn't have this part."
            })
        ]);
        renderWithProviders(<AssembleDialog assembly={ASSEMBLY} />);

        expect(await screen.findByText("Already placed.")).toBeTruthy();
        expect(
            screen.getByText("FRCDesign's library doesn't have this part.")
        ).toBeTruthy();
        expect(screen.getByLabelText("Part c")).toHaveProperty(
            "disabled",
            true
        );
        expect(screen.getByText("With a #10-32 Nylock Nut.")).toBeTruthy();
        expect(
            screen.getByText("The closest screw, 1/2 in, is too long.")
        ).toBeTruthy();
        // Only the part whose hole has a far side can flip
        expect(screen.getAllByLabelText("Flip")).toHaveLength(1);

        await userEvent.click(screen.getByLabelText("Flip"));
        await userEvent.click(screen.getByLabelText("Part b"));
        await userEvent.click(
            screen.getByRole("button", { name: "Assemble 1 part" })
        );
        expect(apiPost).toHaveBeenCalledWith("/auto-assembly/declared", {
            body: { assembly: ASSEMBLY, parts: ["a"], flipped: ["a"] }
        });
    });
});

describe("JobDetails", () => {
    const edge = (id: string) => ({
        occurrencePath: ["plate"],
        entityId: id,
        entityType: SelectedEntityType.EDGE
    });

    it("warns on a step that left problems, and lists each pick with its own, lighting it up on hover", async () => {
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceId: "ws",
            instanceType: "w",
            elementId: "asm",
            elementType: "ASSEMBLY" as never
        });
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(assemblyJobQueryKey(ASSEMBLY), {
            state: AssemblyJobState.COMPLETE,
            tasks: [
                {
                    action: AssemblyTaskAction.INDEX,
                    state: AssemblyTaskState.DONE,
                    warning: "1 pick has a problem."
                },
                {
                    action: AssemblyTaskAction.INSERT,
                    state: AssemblyTaskState.DONE
                }
            ],
            picks: [
                { list: PickList.TARGETS, entity: edge("A") },
                {
                    list: PickList.TARGETS,
                    entity: edge("B"),
                    problem: {
                        message: "The 3/8 in screw is too long.",
                        severity: ProblemSeverity.WARNING
                    }
                }
            ],
            result: { inserted: 4, fastened: 4, replaced: 0 }
        });
        renderWithProviders(<JobDetails assembly={ASSEMBLY} />, queryClient);

        expect(screen.getByText("1 pick has a problem.")).toBeTruthy();
        expect(screen.getByText("Circular edges")).toBeTruthy();
        expect(screen.getByText("Edge 1")).toBeTruthy();
        expect(screen.getByText("The 3/8 in screw is too long.")).toBeTruthy();

        const posted = vi.spyOn(window.parent, "postMessage");
        await userEvent.hover(screen.getByText("Edge 2"));
        expect(posted).toHaveBeenCalledWith(
            expect.objectContaining({
                messageName: "requestSelectionHighlight",
                selections: [
                    expect.objectContaining({
                        selectionId: "B",
                        occurrencePath: ["plate"]
                    })
                ]
            }),
            "*"
        );
    });

    it("says why a run stopped, to try again, with a report to send", () => {
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(assemblyJobQueryKey(ASSEMBLY), {
            state: AssemblyJobState.FAILED,
            error: "The run stopped unexpectedly.",
            tasks: [
                {
                    action: AssemblyTaskAction.INDEX,
                    state: AssemblyTaskState.FAILED
                }
            ]
        });
        renderWithProviders(<JobDetails assembly={ASSEMBLY} />, queryClient);

        expect(screen.getByText("The run stopped unexpectedly.")).toBeTruthy();
        expect(
            screen.getByText(
                "Try again. If the problem persists, send a report."
            )
        ).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Send a report" })
        ).toBeTruthy();
    });

    it("lists each FeatureScript part with how it went", () => {
        const queryClient = createTestQueryClient();
        const done = (action: AssemblyTaskAction) => ({
            action,
            state: AssemblyTaskState.DONE
        });
        queryClient.setQueryData(assemblyJobQueryKey(ASSEMBLY), {
            state: AssemblyJobState.COMPLETE,
            kind: AssemblyRunKind.DECLARED_PARTS,
            tasks: [
                done(AssemblyTaskAction.INDEX),
                {
                    action: AssemblyTaskAction.REMOVE,
                    state: AssemblyTaskState.SKIPPED
                },
                done(AssemblyTaskAction.INSERT),
                done(AssemblyTaskAction.FASTEN)
            ],
            declared: [
                {
                    key: "plate|Fa.mateConnector",
                    name: "1/2 in. Hex Bearing",
                    status: DeclaredPartStatus.READY,
                    hostPath: ["plate"],
                    path: ["bearing1"],
                    isFastened: true
                },
                {
                    key: "plate|Fb.mateConnector",
                    name: "3/8 in. Bushing",
                    status: DeclaredPartStatus.PLACED,
                    hostPath: ["plate"]
                },
                {
                    key: "plate|Fc.mateConnector",
                    name: "Custom bearing",
                    status: DeclaredPartStatus.UNPLACEABLE,
                    reason: "FRCDesign's library doesn't have this part.",
                    hostPath: ["plate"]
                }
            ],
            result: { inserted: 1, fastened: 1, replaced: 0 }
        });
        renderWithProviders(
            <>
                <JobDetailsTitle assembly={ASSEMBLY} />
                <JobDetails assembly={ASSEMBLY} />
            </>,
            queryClient
        );

        expect(screen.getByText("Inserted 1 part with problems")).toBeTruthy();
        expect(screen.getByText("Find parts")).toBeTruthy();
        expect(screen.getByText("FeatureScript parts")).toBeTruthy();
        expect(screen.getByText("1/2 in. Hex Bearing")).toBeTruthy();
        expect(screen.getByText("Already placed.")).toBeTruthy();
        expect(
            screen.getByText("FRCDesign's library doesn't have this part.")
        ).toBeTruthy();
    });

    it("lists each screw's steps, lighting up what one inserted on hover, and says it updated screws", async () => {
        useOnshapeLaunch.setState({
            documentId: "doc",
            instanceId: "ws",
            instanceType: "w",
            elementId: "asm",
            elementType: "ASSEMBLY" as never
        });
        const queryClient = createTestQueryClient();
        const done = (action: AssemblyTaskAction) => ({
            action,
            state: AssemblyTaskState.DONE
        });
        queryClient.setQueryData(assemblyJobQueryKey(ASSEMBLY), {
            state: AssemblyJobState.COMPLETE,
            tasks: [
                done(AssemblyTaskAction.INDEX),
                done(AssemblyTaskAction.REMOVE),
                done(AssemblyTaskAction.INSERT),
                done(AssemblyTaskAction.FASTEN)
            ],
            screws: [
                {
                    hole: "plate|E",
                    isUpdate: true,
                    parts: [
                        {
                            role: RunPartRole.NUT,
                            path: ["nut1"],
                            isFastened: false
                        },
                        {
                            role: RunPartRole.SCREW,
                            path: ["screw1"],
                            isFastened: true
                        }
                    ]
                }
            ],
            result: { inserted: 2, fastened: 1, replaced: 1 }
        });
        renderWithProviders(
            <>
                <JobDetailsTitle assembly={ASSEMBLY} />
                <JobDetails assembly={ASSEMBLY} />
            </>,
            queryClient
        );

        expect(screen.getByText("Updated 1 screw with problems")).toBeTruthy();
        expect(screen.getByText("Index holes")).toBeTruthy();
        expect(screen.getByText("Screw 1")).toBeTruthy();
        const steps = ["Delete screw", "Insert screw", "Add nut"].map((name) =>
            screen.getByText(name)
        );
        expect(
            steps[1].compareDocumentPosition(steps[2]) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(
            screen.getByText("Not fastened, so it sits unmated.")
        ).toBeTruthy();

        const posted = vi.spyOn(window.parent, "postMessage");
        await userEvent.hover(screen.getByText("Add nut"));
        expect(posted).toHaveBeenCalledWith(
            expect.objectContaining({
                messageName: "requestSelectionHighlight",
                selections: [
                    { selectionType: "OCCURRENCE", occurrencePath: ["nut1"] }
                ]
            }),
            "*"
        );
    });
});
