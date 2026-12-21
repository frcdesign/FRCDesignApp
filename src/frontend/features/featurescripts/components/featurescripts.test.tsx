import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { onlineManager } from "@tanstack/react-query";
import {
    FeatureScriptCategory,
    type FeatureScriptOut,
    FeatureScriptProblem,
    type FeatureScriptStatsOut,
    type FeatureScriptsOut
} from "@backend/features/featurescripts/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { type InsertableOut } from "@backend/features/library/contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { updateUiState } from "../../../lib/ui-state";
import {
    accessDataQueryKey,
    featureScriptStatsQueryKey,
    featureScriptFavoritesQueryKey,
    featureScriptsQueryKey
} from "../../../lib/query-keys";
import {
    seedVersions,
    testVersions
} from "../../../../__test_utils__/versions";
import {
    AccessLevel,
    type AccessData
} from "@backend/features/auth/access-level";

const apiPost = vi.hoisted(() => vi.fn());
const apiGet = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/api-client", () => ({
    apiPost,
    apiGet,
    apiDelete: vi.fn()
}));
vi.mock("../../../lib/library", () => ({
    useLibraryId: () => DEFAULT_LIBRARY
}));
// Opened through Mantine's modals, which these renders have no provider for.
const openFeatureScriptMenu = vi.hoisted(() => vi.fn());
vi.mock("../open-featurescript-menu", () => ({ openFeatureScriptMenu }));
const { FeatureScriptMenu } = await import("./featurescript-menu");
const { FeatureScriptList } = await import("./featurescript-list");
const { FeatureScriptSearchBar } = await import("./featurescript-search-bar");
const { loadFeatureScripts } = await import("../queries");
const { SuggestedFeatureScriptCallout } =
    await import("./suggested-featurescript-callout");
const { queryClient: appQueryClient } =
    await import("../../../lib/query-client");

const FRAME: FeatureScriptOut = {
    id: "frame",
    elementId: "e-frame",
    addedFrom: { documentId: "frontend", versionId: "v-1", elementId: "e-frame" },
    featureType: "robotFrame",
    name: "Robot frame",
    description: "Add tube along an edge.\nOr extrude it from a point.",
    isVisible: true,
    problems: []
};

const PART_STUDIO = {
    documentId: "doc",
    instanceType: "w",
    instanceId: "ws",
    elementId: "ps",
    elementType: ElementType.PART_STUDIO
} as const;

const ASSEMBLY = { ...PART_STUDIO, elementType: ElementType.ASSEMBLY } as const;

function renderMenu(feature: FeatureScriptOut) {
    const queryClient = createTestQueryClient();
    seedVersions(queryClient);
    queryClient.setQueryData<FeatureScriptsOut>(featureScriptsQueryKey(0), {
        documentId: "frontend",
        workspaceId: "w-1",
        features: [feature]
    });
    renderWithProviders(<FeatureScriptMenu feature={feature} />, queryClient);
}

describe("FeatureScriptMenu", () => {
    afterEach(() => {
        apiPost.mockReset();
        vi.restoreAllMocks();
    });

    it("shows the feature, and offers no add standalone", () => {
        renderMenu(FRAME);

        expect(screen.getByText(/Or extrude it from a point/)).toBeTruthy();
        // No example: the generic hero, and nothing to open.
        expect(screen.getByText("No example yet")).toBeTruthy();
        expect(
            screen.queryByRole("button", { name: "Open example" })
        ).toBeNull();
        expect(
            screen.queryByRole("button", { name: "Add to Part Studio" })
        ).toBeNull();
    });

    it("disables adding in an assembly, saying why", async () => {
        const user = userEvent.setup();
        useOnshapeLaunch.setState(ASSEMBLY);
        renderMenu(FRAME);

        const add = screen.getByRole("button", { name: "Add to Part Studio" });
        await user.click(add);
        expect(apiPost).not.toHaveBeenCalled();
        await user.hover(add);
        expect(
            await screen.findByText(
                "FeatureScripts can only be added to Part Studios."
            )
        ).toBeTruthy();
    });

    it("adds the feature to the Part Studio, then opens its dialog in Onshape", async () => {
        const user = userEvent.setup();
        useOnshapeLaunch.setState(PART_STUDIO);
        const postMessage = vi.spyOn(window.parent, "postMessage");
        apiPost.mockResolvedValue({ featureId: "feat-1" });
        renderMenu({ ...FRAME, exampleElementId: "e-example" });

        await user.click(
            screen.getByRole("button", { name: "Add to Part Studio" })
        );

        expect(apiPost).toHaveBeenCalledWith("/featurescripts/frame/add", {
            body: {
                targetPath: {
                    documentId: "doc",
                    instanceId: "ws",
                    instanceType: "w",
                    elementId: "ps"
                }
            }
        });
        await waitFor(() =>
            expect(postMessage).toHaveBeenCalledWith(
                {
                    messageName: "openFeatureDialog",
                    featureId: "feat-1",
                    documentId: "doc",
                    workspaceId: "ws",
                    elementId: "ps"
                },
                "*"
            )
        );

        const open = vi.spyOn(window, "open").mockReturnValue(null);
        // Its ⋯ holds what its buttons don't.
        await user.click(screen.getByRole("button", { name: "View options" }));
        expect(
            await screen.findByRole("menuitem", { name: "Get FeatureScript" })
        ).toBeTruthy();
        expect(
            screen.queryByRole("menuitem", { name: "Add to Part Studio" })
        ).toBeNull();
        await user.keyboard("{Escape}");
        await user.click(screen.getByRole("button", { name: "Open example" }));
        expect(open).toHaveBeenCalledWith(
            "https://cad.onshape.com/documents/frontend/w/w-1/e/e-example",
            "_blank"
        );
    });
});

function feature(
    id: string,
    name: string,
    category?: FeatureScriptCategory
): FeatureScriptOut {
    return {
        id,
        elementId: `e-${id}`,
        addedFrom: {
            documentId: "frontend",
            versionId: "v-1",
            elementId: `e-${id}`
        },
        featureType: id,
        name,
        description: `${name}.`,
        category,
        isVisible: true,
        problems: []
    };
}

/** In the order the server lists them, category by category. */
const LISTED: FeatureScriptOut[] = [
    feature("lighten", "Robot lighten", FeatureScriptCategory.LIGHTENING),
    feature("rib", "Quick rib", FeatureScriptCategory.LIGHTENING),
    feature("loose", "Loose feature"),
    feature("frame", "Robot frame", FeatureScriptCategory.PARTS),
    feature("extrude", "Multi extrude", FeatureScriptCategory.UTILITIES)
];

const SECTIONS = /^(Favorites|Lightening|Parts|Utilities|Other)$/;

/** Seeded before rendering, so the list never shows loading. */
function renderList(
    favoriteIds: string[],
    options: {
        owner?: boolean;
        features?: FeatureScriptOut[];
        stats?: FeatureScriptStatsOut;
    } = {}
) {
    const level = options.owner ? AccessLevel.OWNER : AccessLevel.USER;
    updateUiState({ accessLevel: level });
    const queryClient = createTestQueryClient();
    seedVersions(queryClient);
    queryClient.setQueryData<FeatureScriptsOut>(featureScriptsQueryKey(0), {
        documentId: "frontend",
        workspaceId: "w-1",
        features: options.features ?? LISTED
    });
    queryClient.setQueryData<AccessData>(accessDataQueryKey(DEFAULT_LIBRARY), {
        maxAccessLevel: level,
        signedIn: true,
        seenHints: []
    });
    queryClient.setQueryData(featureScriptFavoritesQueryKey(), {
        featureScriptIds: favoriteIds
    });
    if (options.stats) {
        queryClient.setQueryData(featureScriptStatsQueryKey(), options.stats);
    }
    // What the refetch after a toggle answers.
    apiGet.mockResolvedValue({ featureScriptIds: favoriteIds });
    // The search bar sits in the navbar, sharing its query with the list.
    renderWithProviders(
        <>
            <FeatureScriptSearchBar />
            <FeatureScriptList />
        </>,
        queryClient
    );
}

function sectionNames(): string[] {
    return screen.getAllByText(SECTIONS).map((element) => element.textContent);
}

describe("FeatureScriptList", () => {
    afterEach(() => {
        apiPost.mockReset();
        apiGet.mockReset();
        vi.restoreAllMocks();
    });

    it("shows favorites, then each category in order, the uncategorized last", async () => {
        renderList(["frame"]);

        await screen.findByText("Favorites");
        expect(sectionNames()).toEqual([
            "Favorites",
            "Lightening",
            "Parts",
            "Utilities",
            "Other"
        ]);
        // In Favorites and in Parts.
        expect(screen.getAllByText("Robot frame")).toHaveLength(2);
    });

    it("favorites a feature from its row, which shows it in Favorites at once", async () => {
        const user = userEvent.setup();
        renderList([]);
        await screen.findByText("Quick rib");
        expect(screen.queryByText("Favorites")).toBeNull();

        // The server's answer to the refetch once the favorite lands.
        apiGet.mockResolvedValue({ featureScriptIds: ["rib"] });
        const rib = screen.getByText("Quick rib").closest("tr");
        await user.click(
            within(rib as HTMLElement).getByRole("button", { name: "Favorite" })
        );

        expect(apiPost).toHaveBeenCalledWith("/featurescripts/rib/favorite");
        expect(await screen.findByText("Favorites")).toBeTruthy();
        expect(screen.getAllByText("Quick rib")).toHaveLength(2);
    });

    it("gives each row an Add button in a Part Studio, and none standalone", async () => {
        const user = userEvent.setup();
        useOnshapeLaunch.setState(PART_STUDIO);
        apiPost.mockResolvedValue({ featureId: "feat-1" });
        renderList([]);

        const rib = (await screen.findByText("Quick rib")).closest("tr");
        await user.click(
            within(rib as HTMLElement).getByRole("button", { name: "Add" })
        );
        expect(apiPost).toHaveBeenCalledWith("/featurescripts/rib/add", {
            body: { targetPath: expect.anything() }
        });
    });

    it("leaves a hidden feature out for users, and shows it marked to the owner", async () => {
        const features = LISTED.map((each) =>
            each.id === "rib" ? { ...each, isVisible: false } : each
        );
        renderList([], { features });
        await screen.findByText("Robot lighten");
        expect(screen.queryByText("Quick rib")).toBeNull();
    });

    it("gives the owner an admin card: build checks, settings and usage", async () => {
        const user = userEvent.setup();
        const features = LISTED.map((each) =>
            each.id === "rib"
                ? {
                      ...each,
                      isVisible: false,
                      releaseVersion: "1.0.0",
                      iconUrl: "/icon.svg",
                      problems: [
                          FeatureScriptProblem.NO_EXAMPLE,
                          FeatureScriptProblem.NO_CATEGORY
                      ]
                  }
                : each
        );
        renderList([], {
            owner: true,
            features,
            stats: { rib: { adds: 12, users: 5, favorites: 3 } }
        });

        const rib = (await screen.findByText("Quick rib")).closest("tr");
        // The icon is an <img>, so the row's first svg is the card's target.
        const target = (rib as HTMLElement).querySelector("svg");
        await user.hover(target as SVGElement);

        expect(await screen.findByText("Visible to users")).toBeTruthy();
        expect(screen.getByText("v1.0.0")).toBeTruthy();
        expect(screen.getByText("Build checks")).toBeTruthy();
        expect(screen.getByText("No example")).toBeTruthy();
        expect(screen.getByText("No category")).toBeTruthy();
        expect(screen.getByText("Usage")).toBeTruthy();
        expect(screen.getByText("12")).toBeTruthy();
        expect(screen.getByText("Adds")).toBeTruthy();
        await user.click(screen.getByRole("switch"));
        expect(apiPost).toHaveBeenCalledWith("/featurescripts/rib/visibility", {
            body: { isVisible: true }
        });
    });

    it("shows no description or card to a user, and opens the tab and the code from the menu", async () => {
        const user = userEvent.setup();
        const open = vi.spyOn(window, "open").mockReturnValue(null);
        const features = LISTED.map((each) =>
            each.id === "rib"
                ? {
                      ...each,
                      sourceUrl:
                          "https://github.com/robot-education/robot-code/blob/quickRib/v1.0.0/featurescripts/released/lighten/quickRib.fs"
                  }
                : each
        );
        renderList([], { features });

        const rib = (await screen.findByText("Quick rib")).closest("tr");
        expect(screen.queryByText("Quick rib.")).toBeNull();
        expect(screen.queryByText("Visible to users")).toBeNull();

        await user.pointer({
            keys: "[MouseRight]",
            target: rib as HTMLElement
        });
        expect(
            await screen.findByRole("menuitem", { name: "Get FeatureScript" })
        ).toBeTruthy();
        // Favoriting and adding are the row's own buttons, not menu items.
        expect(screen.queryByRole("menuitem", { name: "Favorite" })).toBeNull();
        expect(
            screen.queryByRole("menuitem", { name: "Add to Part Studio" })
        ).toBeNull();
        await user.click(
            screen.getByRole("menuitem", { name: "Get FeatureScript" })
        );
        expect(open).toHaveBeenLastCalledWith(
            "https://cad.onshape.com/documents/frontend/v/v-1/e/e-rib",
            "_blank"
        );

        await user.pointer({
            keys: "[MouseRight]",
            target: rib as HTMLElement
        });
        await user.click(
            await screen.findByRole("menuitem", { name: "View code" })
        );
        expect(open).toHaveBeenLastCalledWith(
            "https://github.com/robot-education/robot-code/blob/quickRib/v1.0.0/featurescripts/released/lighten/quickRib.fs",
            "_blank"
        );
    });

    it("offers no Add on rows standalone", async () => {
        renderList([]);
        await screen.findByText("Quick rib");
        expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
    });

    it("searches every category, without repeating favorites", async () => {
        const user = userEvent.setup();
        renderList(["rib"]);
        await screen.findByText("Favorites");

        await user.type(
            screen.getByPlaceholderText("Search FeatureScripts..."),
            "robot"
        );

        expect(sectionNames()).toEqual(["Lightening", "Parts"]);
        expect(screen.queryByText("Quick rib")).toBeNull();
        expect(screen.getByText("Robot lighten")).toBeTruthy();
    });
});

describe("loadFeatureScripts", () => {
    afterEach(() => {
        onlineManager.setOnline(true);
        appQueryClient.clear();
        apiGet.mockReset();
    });

    it("loads while the browser reports offline", async () => {
        apiGet.mockImplementation((path: string) =>
            Promise.resolve(
                path === "/versions"
                    ? testVersions({ featureScripts: 3 })
                    : { features: [] }
            )
        );
        onlineManager.setOnline(false);

        await loadFeatureScripts();

        expect(apiGet).toHaveBeenCalledWith("/featurescripts", {
            cacheId: 3
        });
    });
});

describe("SuggestedFeatureScriptCallout", () => {
    // FRCDesign Lib's Custom Spacer, which Robot spacer makes.
    const SPACER_PART: InsertableOut = {
        id: "ins",
        elementId: "026c5b9ce07c8175d44cd6f1",
        groupId: "group",
        documentId: "c4dcc85e670893bc8e75e785",
        versionId: "ver",
        path: {
            documentId: "c4dcc85e670893bc8e75e785",
            instanceType: "v",
            instanceId: "ver",
            elementId: "026c5b9ce07c8175d44cd6f1"
        },
        name: "Custom Spacer",
        microversionId: "mv",
        isVisible: true,
        supportsFasten: false,
        elementType: ElementType.PART_STUDIO,
        isConfigurable: true,
        isGenerated: false,
        vendors: []
    };
    const SPACER: FeatureScriptOut = {
        ...feature("spacer", "Robot spacer", FeatureScriptCategory.PARTS),
        featureType: "robotSpacer"
    };

    function renderCallout(
        insertable: InsertableOut,
        features: FeatureScriptOut[] = [SPACER]
    ) {
        const onOpen = vi.fn();
        const queryClient = createTestQueryClient();
        seedVersions(queryClient);
        queryClient.setQueryData<FeatureScriptsOut>(
            featureScriptsQueryKey(0),
            { documentId: "frontend", workspaceId: "w-1", features }
        );
        renderWithProviders(
            <SuggestedFeatureScriptCallout
                insertable={insertable}
                onOpen={onOpen}
            />,
            queryClient
        );
        return onOpen;
    }

    afterEach(() => {
        openFeatureScriptMenu.mockReset();
    });

    it("opens the FeatureScript that makes the part, closing the menu first", async () => {
        const user = userEvent.setup();
        useOnshapeLaunch.setState(PART_STUDIO);
        const onOpen = renderCallout(SPACER_PART);

        expect(
            screen.getByText(
                "There's a FeatureScript for this part: Robot spacer."
            )
        ).toBeTruthy();
        await user.click(screen.getByRole("button", { name: "Open" }));
        expect(onOpen).toHaveBeenCalled();
        expect(openFeatureScriptMenu).toHaveBeenCalledWith(SPACER);
    });

    it("shows standalone", () => {
        renderCallout(SPACER_PART);
        expect(screen.getByRole("button", { name: "Open" })).toBeTruthy();
    });

    it("shows nothing in an assembly, which takes no feature", () => {
        useOnshapeLaunch.setState(ASSEMBLY);
        renderCallout(SPACER_PART);
        expect(screen.queryByRole("button", { name: "Open" })).toBeNull();
    });

    it("shows nothing for a part no feature makes, or a feature a user can't see", () => {
        renderCallout({ ...SPACER_PART, elementId: "other" });
        renderCallout(SPACER_PART, [{ ...SPACER, isVisible: false }]);
        renderCallout(SPACER_PART, []);
        expect(screen.queryByRole("button", { name: "Open" })).toBeNull();
    });
});
