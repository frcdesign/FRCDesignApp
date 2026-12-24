import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Notifications } from "@mantine/notifications";
import type { SavedPartsData } from "@backend/features/saved-parts/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { UseSource } from "@backend/features/analytics/usage";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../../__test_utils__/render";
import { savedPartsQueryKey } from "../../../lib/query-keys";
import type { SelectionReport } from "../../insert/components/configurations";

const api = vi.hoisted(() => ({
    // Never answers, so what shows is the cache as the mutations left it.
    apiGet: vi.fn(() => new Promise(() => undefined)),
    apiPost: vi.fn(() => Promise.resolve({ success: true })),
    apiDelete: vi.fn(() => Promise.resolve({ success: true }))
}));
vi.mock("../../../lib/api-client", () => api);
vi.mock("../../../lib/library", () => ({
    useLibraryId: () => DEFAULT_LIBRARY
}));
vi.mock("../../../lib/refresh", () => ({
    useRefreshSavedParts: () => () => Promise.resolve()
}));
vi.mock("../../auth/access-level", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useIsSignedIn: () => true
}));
vi.mock("../../thumbnails/components/thumbnail", () => ({
    CardThumbnail: () => null
}));
vi.mock("../../insert/components/configuration-hover-card", () => ({
    ConfigurationHoverCard: () => null
}));

const SHAFT: InsertableOut = {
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
    name: "Hex shaft",
    microversionId: "mv",
    isVisible: true,
    supportsFasten: false,
    elementType: ElementType.PART_STUDIO,
    isConfigurable: true,
    isGenerated: false,
    vendors: []
};

const OLD_SHAFT: InsertableOut = {
    ...SHAFT,
    id: "old",
    name: "Round shaft",
    isVisible: false,
    replacedById: "ins"
};

const openInsertMenuFromRow = vi.hoisted(() => vi.fn());
vi.mock("../../insert/open-insert-menu", () => ({ openInsertMenuFromRow }));

vi.mock("../../library/queries", () => ({
    useLibraryQuery: () => ({
        isPending: false,
        isError: false,
        data: {
            insertables: { ins: SHAFT, old: OLD_SHAFT },
            groups: { group: { name: "Shafts" } }
        }
    })
}));

const { SavedPartsList } = await import("./saved-parts-list");
const { SavePopover } = await import("./save-popover");
const { queryClient } = await import("../../../lib/query-client");
const { useSavedPartsEditing } = await import("../editing");

const queryKey = savedPartsQueryKey(DEFAULT_LIBRARY);

function seed(): void {
    queryClient.setQueryData<SavedPartsData>(queryKey, {
        savedParts: {
            a: {
                id: "a",
                insertableId: "ins",
                libraryId: DEFAULT_LIBRARY,
                name: "Two inch",
                selection: { length: "2 in" }
            },
            b: {
                id: "b",
                insertableId: "ins",
                libraryId: DEFAULT_LIBRARY,
                name: "Long shaft",
                selection: { length: "6 in" }
            }
        },
        order: ["a", "b"]
    });
}

/** Makes a save of the replaced shaft out of the second. */
function seedReplaced(): void {
    queryClient.setQueryData<SavedPartsData>(queryKey, (data) => ({
        ...data!,
        savedParts: {
            ...data!.savedParts,
            b: { ...data!.savedParts.b, insertableId: "old" }
        }
    }));
}

function renderList() {
    return renderWithProviders(
        <>
            <Notifications />
            <SavedPartsList />
        </>,
        queryClient
    );
}

function rowOf(name: string): HTMLElement {
    return screen.getByText(name).closest("tr")!;
}

function names(): string[] {
    return queryClient
        .getQueryData<SavedPartsData>(queryKey)!
        .order.map(
            (id) =>
                queryClient.getQueryData<SavedPartsData>(queryKey)!.savedParts[
                    id
                ].name
        );
}

describe("the Saved list", () => {
    beforeEach(seed);

    afterEach(() => {
        queryClient.clear();
        useSavedPartsEditing.setState({ renamingId: undefined });
        api.apiPost.mockClear();
        api.apiDelete.mockClear();
    });

    it("lists each save by its name, with the part's name under it", () => {
        renderList();

        expect(within(rowOf("Two inch")).getByText("Hex shaft")).toBeTruthy();
        expect(within(rowOf("Long shaft")).getByText("Hex shaft")).toBeTruthy();
    });

    it("marks a save of a replaced part, and opens what replaced it at its defaults", async () => {
        const user = userEvent.setup();
        seedReplaced();
        renderList();

        expect(
            within(rowOf("Long shaft")).getByText("Replaced by Hex shaft")
        ).toBeTruthy();
        await user.click(screen.getByText("Long shaft"));

        expect(openInsertMenuFromRow).toHaveBeenLastCalledWith({
            event: expect.anything() as unknown,
            quickInsert: undefined,
            insertable: SHAFT,
            savedPartId: "b",
            source: UseSource.SAVED
        });
    });

    it("renames a saved part in its row from the right-click menu", async () => {
        const user = userEvent.setup();
        renderList();

        fireEvent.contextMenu(rowOf("Long shaft"));
        await user.click(screen.getByRole("menuitem", { name: "Rename" }));
        const input = screen.getByRole("textbox");
        await user.clear(input);
        await user.type(input, "Six inch{Enter}");

        expect(api.apiPost).toHaveBeenCalledWith("/saved-part/b", {
            body: { name: "Six inch", selection: undefined }
        });
        expect(screen.getByText("Six inch")).toBeTruthy();
        expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("keeps the old name when a rename is escaped", async () => {
        const user = userEvent.setup();
        renderList();

        fireEvent.contextMenu(rowOf("Long shaft"));
        await user.click(screen.getByRole("menuitem", { name: "Rename" }));
        await user.type(screen.getByRole("textbox"), "x{Escape}");

        expect(api.apiPost).not.toHaveBeenCalled();
        expect(screen.getByText("Long shaft")).toBeTruthy();
    });

    it("duplicates beneath the original, and starts renaming the copy", async () => {
        const user = userEvent.setup();
        renderList();

        fireEvent.contextMenu(rowOf("Two inch"));
        await user.click(screen.getByRole("menuitem", { name: "Duplicate" }));

        expect(names()).toEqual(["Two inch", "Two inch copy", "Long shaft"]);
        expect(api.apiPost).toHaveBeenCalledWith(
            `/saved-parts/library/${DEFAULT_LIBRARY}`,
            {
                body: expect.objectContaining({
                    insertableId: "ins",
                    name: "Two inch copy",
                    selection: { length: "2 in" },
                    before: "b"
                })
            }
        );
        expect(screen.getByRole("textbox")).toHaveProperty(
            "value",
            "Two inch copy"
        );
    });

    it("deletes from the bookmark, and Undo puts it back where it was", async () => {
        const user = userEvent.setup();
        renderList();

        await user.click(
            within(rowOf("Two inch")).getByRole("button", { name: "Delete" })
        );
        expect(api.apiDelete).toHaveBeenCalledWith("/saved-part/a");
        expect(names()).toEqual(["Long shaft"]);

        await user.click(await screen.findByRole("button", { name: "Undo" }));

        expect(names()).toEqual(["Two inch", "Long shaft"]);
        expect(api.apiPost).toHaveBeenCalledWith(
            `/saved-parts/library/${DEFAULT_LIBRARY}`,
            {
                body: expect.objectContaining({
                    id: "a",
                    name: "Two inch",
                    before: "b"
                })
            }
        );
    });

    it("reorders behind a bar whose Save waits for a change, and Cancel leaves the order", async () => {
        const user = userEvent.setup();
        renderList();

        fireEvent.contextMenu(rowOf("Two inch"));
        await user.click(screen.getByRole("menuitem", { name: "Reorder..." }));

        expect(screen.getByText("Drag to reorder")).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Save order" })
        ).toHaveProperty("disabled", true);

        await user.click(screen.getByRole("button", { name: "Cancel" }));

        expect(screen.queryByText("Drag to reorder")).toBeNull();
        expect(names()).toEqual(["Two inch", "Long shaft"]);
        expect(api.apiPost).not.toHaveBeenCalled();
    });
});

describe("the insert menu's save popover", () => {
    const report = (length: string): SelectionReport => ({
        selection: { length },
        stored: { length },
        overrides: { length },
        configurationKey: `length=${length}`,
        record: undefined
    });

    beforeEach(seed);

    afterEach(() => {
        queryClient.clear();
        api.apiPost.mockClear();
    });

    it("saves what is on screen under the name typed", async () => {
        const user = userEvent.setup();
        const onSaved = vi.fn();
        renderWithProviders(
            <SavePopover
                insertable={SHAFT}
                savedPart={undefined}
                report={report("4 in")}
                onSaved={onSaved}
            />,
            queryClient
        );

        await user.click(screen.getByTitle("Save another"));
        const input = screen.getByRole("textbox", { name: "Name" });
        expect(input).toHaveProperty("value", "Hex shaft");
        await user.clear(input);
        await user.type(input, "Four inch");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(api.apiPost).toHaveBeenCalledWith(
            `/saved-parts/library/${DEFAULT_LIBRARY}`,
            {
                body: expect.objectContaining({
                    name: "Four inch",
                    selection: { length: "4 in" }
                })
            }
        );
        expect(onSaved).toHaveBeenCalledOnce();
        expect(names()).toEqual(["Two inch", "Long shaft", "Four inch"]);
    });

    it("offers Update to the saved part it was opened from, once the configuration differs", async () => {
        const user = userEvent.setup();
        const savedPart =
            queryClient.getQueryData<SavedPartsData>(queryKey)!.savedParts.b;
        const { rerender } = renderWithProviders(
            <SavePopover
                insertable={SHAFT}
                savedPart={savedPart}
                report={report("6 in")}
                onSaved={vi.fn()}
            />,
            queryClient
        );

        await user.click(screen.getByTitle("Save another"));
        const update = () =>
            screen.getByRole("button", { name: 'Update "Long shaft"' });
        expect(update()).toHaveProperty("disabled", true);

        rerender(
            <SavePopover
                insertable={SHAFT}
                savedPart={savedPart}
                report={report("8 in")}
                onSaved={vi.fn()}
            />
        );
        await user.click(update());

        expect(api.apiPost).toHaveBeenCalledWith("/saved-part/b", {
            body: { insertableId: "ins", selection: { length: "8 in" } }
        });
    });

    it("offers Update to a replaced part's save at once, moving it to this part", async () => {
        const user = userEvent.setup();
        seedReplaced();
        renderWithProviders(
            <SavePopover
                insertable={SHAFT}
                savedPart={
                    queryClient.getQueryData<SavedPartsData>(queryKey)!
                        .savedParts.b
                }
                report={report("6 in")}
                onSaved={vi.fn()}
            />,
            queryClient
        );

        await user.click(screen.getByTitle("Save another"));
        await user.click(
            screen.getByRole("button", { name: 'Update "Long shaft"' })
        );

        expect(api.apiPost).toHaveBeenCalledWith("/saved-part/b", {
            body: { insertableId: "ins", selection: { length: "6 in" } }
        });
        expect(
            queryClient.getQueryData<SavedPartsData>(queryKey)!.savedParts.b
        ).toMatchObject({
            insertableId: "ins",
            selection: { length: "6 in" }
        });
    });
});
