import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { EditCheckOut } from "@backend/features/edit-parts/contract";
import {
    FastenerType,
    SelectionMode
} from "@backend/features/auto-assembly/contract";
import { FastenerKind } from "@backend/features/auto-assembly/studios";
import {
    type ConfigurationParameter,
    ParameterType
} from "@backend/features/configurations/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../../__test_utils__/render";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh";
import { apiPost } from "../../../lib/api-client";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { queryClient } from "../../../lib/query-client";
import {
    configurationQueryKey,
    editCheckQueryKey,
    partMeshQueryKey
} from "../../../lib/query-keys";
import {
    type OnshapeSelection,
    toSelectedEntities,
    useOnshapeSelection
} from "../../../lib/selection";
import { UtilityTab } from "../../../lib/app-tab";
import { useAutoAssemblyStore } from "../../auto-assembly/store";
import { setEditParts, useEditPicks } from "../edit-picks";
import { ContextBar } from "../../../components/context-bar";
import { openEditMenu } from "../open-edit-menu";
import { openAssembleDialog } from "../../auto-assembly/open-assemble-dialog";
import { EditMenuContent } from "./edit-menu";

vi.mock("../../auth/access-level", () => ({
    useIsSignedIn: () => true,
    useIsIdentified: () => true
}));
vi.mock("../open-edit-menu", () => ({ openEditMenu: vi.fn() }));
vi.mock("../../auto-assembly/open-assemble-dialog", () => ({
    openAssembleDialog: vi.fn()
}));
const { navigateToTab } = vi.hoisted(() => ({ navigateToTab: vi.fn() }));
vi.mock("../../../lib/tabs", () => ({ useNavigateToTab: () => navigateToTab }));
vi.mock("../../../lib/api-client", () => ({
    apiGet: vi.fn(() => new Promise(() => undefined)),
    apiPost: vi.fn(() => Promise.resolve({ updated: 3 }))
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

vi.mock("../../library/queries", () => ({
    useLibraryQuery: () => ({ data: { insertables: { ins: SCREW } } })
}));

const PARAMETERS: ConfigurationParameter[] = [
    {
        type: ParameterType.BOOLEAN,
        id: "threads",
        name: "Threads",
        default: "false"
    }
];

const body = (id: string): OnshapeSelection => ({
    entityType: "BODY",
    selectionId: "JHD",
    occurrencePath: [id]
});

const CHECK: EditCheckOut = {
    insertableId: SCREW.id,
    selection: { threads: "false" },
    pickedCount: 1,
    matchingCount: 3,
    problems: []
};

function selectInOnshape(pick: OnshapeSelection) {
    act(() => {
        const { shown, receive } = useOnshapeSelection.getState();
        receive([...shown, pick]);
    });
}

describe("edit parts", () => {
    beforeEach(() => {
        useOnshapeLaunch.setState({
            ...ASSEMBLY,
            server: "https://cad.onshape.com"
        });
    });

    afterEach(() => {
        queryClient.clear();
        vi.mocked(apiPost).mockClear();
        vi.mocked(openEditMenu).mockClear();
        navigateToTab.mockClear();
        setEditParts([]);
        useOnshapeSelection.setState({
            focused: undefined,
            active: undefined,
            isFinished: false,
            shown: [],
            awaited: undefined,
            filtering: undefined
        });
    });

    it("picks a whole part under the bar, and Edit opens the menu on it", async () => {
        const picked = {
            assembly: ASSEMBLY,
            parts: toSelectedEntities([body("a")])
        };
        queryClient.setQueryData(editCheckQueryKey(picked), CHECK);
        renderWithProviders(<ContextBar isLibrary />, queryClient);
        await userEvent.click(
            screen.getByRole("button", { name: "Edit parts" })
        );
        expect(useOnshapeSelection.getState().active).toBe("edit-parts");
        expect(screen.getByRole("button", { name: "Edit" })).toHaveProperty(
            "disabled",
            true
        );

        selectInOnshape(body("b"));
        selectInOnshape(body("a"));
        expect(useEditPicks.getState().parts).toEqual([body("a")]);
        expect(screen.getByText("Part")).toBeTruthy();
        const applyToAll = screen.getByLabelText(
            "Select all with the same configuration"
        );
        expect(applyToAll).toHaveProperty("checked", false);
        await userEvent.click(applyToAll);
        await waitFor(() =>
            expect(screen.getByRole("button", { name: "Edit" })).toHaveProperty(
                "disabled",
                false
            )
        );

        await userEvent.click(screen.getByRole("button", { name: "Edit" }));
        expect(openEditMenu).toHaveBeenCalledWith({
            assembly: ASSEMBLY,
            insertable: SCREW,
            parts: [body("a")],
            check: CHECK,
            applyToAll: true
        });

        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(useEditPicks.getState().parts).toEqual([]);
        expect(screen.queryByText("Part to edit")).toBeNull();
    });

    it("has Auto Assembly's page open the FeatureScript parts dialog in place of the library's actions", async () => {
        renderWithProviders(
            <ContextBar isLibrary={false} isAutoAssembly />,
            queryClient
        );
        expect(screen.queryByRole("button", { name: "Edit parts" })).toBeNull();

        await userEvent.click(
            screen.getByRole("button", { name: "Assemble FeatureScript parts" })
        );
        expect(openAssembleDialog).toHaveBeenCalledWith(
            expect.objectContaining({
                documentId: "doc",
                instanceId: "ws",
                elementId: "asm"
            })
        );
    });

    it.each([
        [FastenerKind.SCREW, FastenerType.SCREW],
        [FastenerKind.RIVET, FastenerType.RIVET]
    ])("updates a library %s in Auto Assembly", async (kind, fastener) => {
        const picked = {
            assembly: ASSEMBLY,
            parts: toSelectedEntities([body("fastener")])
        };
        queryClient.setQueryData(editCheckQueryKey(picked), {
            ...CHECK,
            fastener: kind
        });
        renderWithProviders(<ContextBar isLibrary />, queryClient);
        await userEvent.click(
            screen.getByRole("button", { name: "Edit parts" })
        );
        selectInOnshape(body("fastener"));
        await waitFor(() =>
            expect(screen.getByRole("button", { name: "Edit" })).toHaveProperty(
                "disabled",
                false
            )
        );
        expect(
            screen.queryByLabelText("Select all with the same configuration")
        ).toBeNull();

        await userEvent.click(screen.getByRole("button", { name: "Edit" }));

        expect(openEditMenu).not.toHaveBeenCalled();
        expect(navigateToTab).toHaveBeenCalledWith(UtilityTab.AUTO_ASSEMBLY);
        const autoAssembly = useAutoAssemblyStore.getState();
        expect(autoAssembly.form.selectBy).toBe(SelectionMode.SCREWS);
        expect(autoAssembly.form.fastener).toBe(fastener);
        expect(autoAssembly.replaced).toEqual([body("fastener")]);
        expect(useEditPicks.getState().parts).toEqual([]);
    });

    it("sends only what changed, to the picks alone unless asked for all", async () => {
        queryClient.setQueryData(configurationQueryKey(SCREW.id, "mv"), {
            parameters: PARAMETERS,
            records: []
        });
        renderWithProviders(
            <EditMenuContent
                assembly={ASSEMBLY}
                insertable={SCREW}
                parts={[body("a")]}
                check={CHECK}
                applyToAll={false}
            />,
            queryClient
        );
        const update = screen.getByRole("button", { name: "Update 1 part" });
        expect(update).toHaveProperty("disabled", true);
        expect(
            screen.getByText(
                "Mates to these parts are deleted. Fasten them again by hand."
            )
        ).toBeTruthy();

        await userEvent.click(screen.getByLabelText("Threads"));
        await userEvent.click(update);

        expect(apiPost).toHaveBeenCalledWith("/edit-parts", {
            body: {
                assembly: ASSEMBLY,
                parts: toSelectedEntities([body("a")]),
                changes: { threads: "true" },
                applyToAll: false
            }
        });
        expect(useEditPicks.getState().parts).toEqual([]);
    });

    it("won't update a part to a configuration its feature refuses", async () => {
        const message = "Bore cuts into the teeth.";
        const generated = { ...SCREW, isGenerated: true };
        queryClient.setQueryData(configurationQueryKey(SCREW.id, "mv"), {
            parameters: PARAMETERS,
            records: []
        });
        queryClient.setQueryData<Partial<PageMesh>>(
            partMeshQueryKey(SCREW.id, "mv", "threads=true"),
            { status: { type: "ERROR", message, parameters: ["threads"] } }
        );
        renderWithProviders(
            <EditMenuContent
                assembly={ASSEMBLY}
                insertable={generated}
                parts={[body("a")]}
                check={CHECK}
                applyToAll={false}
            />,
            queryClient
        );
        expect(screen.queryByText(message)).toBeNull();

        await userEvent.click(screen.getByLabelText("Threads"));

        expect(await screen.findByText(message)).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Update 1 part" })
        ).toHaveProperty("disabled", true);
    });
});
