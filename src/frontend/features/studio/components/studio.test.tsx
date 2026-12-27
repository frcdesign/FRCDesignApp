import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    type AccessData,
    AccessLevel
} from "@backend/features/auth/access-level";
import { LibraryId } from "@backend/features/library/library-id";
import type {
    StudioOut,
    StudiosOut,
    StudioSummary
} from "@backend/features/studio/contract";
import {
    DEFAULT_TEAM_SETTINGS,
    Program,
    type TeamContextOut,
    TeamRole
} from "@backend/features/teams/contract";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { accessDataQueryKey } from "../../../lib/query-keys";
import { withSafeLinks } from "../safe-links";

const mocks = vi.hoisted(() => ({
    apiPost: vi.fn(),
    apiGet: vi.fn(() => new Promise(() => undefined)),
    navigate: vi.fn(),
    openUploadKey: vi.fn()
}));

vi.mock("../../../lib/api-client", () => ({
    apiGet: mocks.apiGet,
    apiPost: mocks.apiPost,
    apiDelete: vi.fn()
}));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
    useNavigate: () => mocks.navigate
}));
vi.mock("../open-upload-key", () => ({
    MODAL_SIZE: 460,
    openUploadKey: mocks.openUploadKey
}));
vi.mock("../../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useShownLibraryId: () => undefined,
    useLibraryId: () => LibraryId.FRC_DESIGN_LIB
}));

const { teamContextQueryKey } = await import("../../teams/queries");
const { studioQueryKey, studiosQueryKey } = await import("../queries");
const { StudioList } = await import("./studio-list");
const { NewRobotForm } = await import("./new-robot-form");
const { SharePanel } = await import("./share-panel");

afterEach(() => vi.clearAllMocks());

const FIRST = { program: Program.FRC, number: 254, name: "Poofs" };
const TEAM = {
    id: "team-1",
    first: FIRST,
    role: TeamRole.MEMBER,
    settings: DEFAULT_TEAM_SETTINGS
};

function robot(id: string, over: Partial<StudioSummary> = {}): StudioSummary {
    return { id, name: `Robot ${id}`, team: FIRST, isPublic: false, ...over };
}

function client() {
    const queryClient = createTestQueryClient();
    for (const libraryId of Object.values(LibraryId)) {
        queryClient.setQueryData<AccessData>(accessDataQueryKey(libraryId), {
            maxAccessLevel: AccessLevel.USER,
            signedIn: true,
            seenHints: []
        });
    }
    return queryClient;
}

function renderList(studios: StudiosOut, teams = [TEAM]) {
    const queryClient = client();
    queryClient.setQueryData(studiosQueryKey, studios);
    queryClient.setQueryData<TeamContextOut>(teamContextQueryKey(undefined), {
        teams
    });
    renderWithProviders(<StudioList />, queryClient);
}

function renderShare(manage: StudioOut["manage"], isPublic = false) {
    const queryClient = client();
    const studio: StudioOut = {
        ...robot("one", { isPublic }),
        documents: [],
        manage
    };
    queryClient.setQueryData(studioQueryKey("one", undefined), studio);
    mocks.apiPost.mockResolvedValue({ ...studio, isPublic: true });
    renderWithProviders(
        <SharePanel studioId="one" link={undefined} />,
        queryClient
    );
}

describe("the robots listed", () => {
    it("offers a new one only to somebody on a team", () => {
        renderList({ mine: [], examples: [], shared: [robot("a")] }, []);
        screen.getByText(/aren't on a team/);
        expect(screen.queryByText("New robot")).toBeNull();
        screen.getByText("Robot a");
    });

    it("says which of the team's are public", () => {
        renderList({
            mine: [robot("a", { isPublic: true }), robot("b")],
            examples: [],
            shared: []
        });
        expect(screen.getAllByText("Public")).toHaveLength(1);
        screen.getByText("New robot");
    });

    it("shows the examples to somebody on no team", () => {
        renderList(
            {
                mine: [],
                examples: [robot("a", { team: undefined })],
                shared: []
            },
            []
        );
        screen.getByText("Example robots");
        screen.getByText("Robot a");
    });
});

it("makes a robot, then shows its key and page", async () => {
    mocks.apiPost.mockResolvedValue({ id: "new", uploadKey: "secret" });
    renderWithProviders(
        <NewRobotForm teams={[TEAM]} canMakeExample={false} />,
        client()
    );
    expect(
        screen.getByRole("button", { name: "Create" }).hasAttribute("disabled")
    ).toBe(true);
    await userEvent.type(screen.getByLabelText("Name"), "Swerve bot ");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/studios", {
        body: { teamId: "team-1", name: "Swerve bot" }
    });
    expect(mocks.openUploadKey).toHaveBeenCalledWith("secret");
    expect(mocks.navigate).toHaveBeenCalledWith({
        to: "/studio/$studioId",
        params: { studioId: "new" }
    });
});

it("makes an example for no team", async () => {
    mocks.apiPost.mockResolvedValue({ id: "new", uploadKey: "secret" });
    renderWithProviders(<NewRobotForm teams={[]} canMakeExample />, client());
    await userEvent.type(screen.getByLabelText("Name"), "Reefscape");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/studios", {
        body: { teamId: undefined, name: "Reefscape" }
    });
});

describe("sharing", () => {
    it("shows the link only while there is one", () => {
        renderShare({ linkToken: "token" });
        screen.getByDisplayValue(
            `${window.location.origin}/studio/one?link=token`
        );
    });

    it("makes a robot public without touching its link", async () => {
        renderShare({});
        expect(screen.queryByLabelText("Link")).toBeNull();
        await userEvent.click(screen.getByRole("switch", { name: /Public/ }));
        expect(mocks.apiPost).toHaveBeenCalledWith("/studios/one/settings", {
            body: { isPublic: true }
        });
    });

    it("shows nothing to somebody who can't change it", () => {
        renderShare(undefined, true);
        expect(screen.queryByRole("switch")).toBeNull();
    });
});

it("keeps only a published part's links to websites", () => {
    const urls = [
        "https://wcproducts.com/x",
        "javascript:alert(1)",
        "data:text/html,x",
        undefined
    ];
    const scene = withSafeLinks({
        name: "",
        units: "in",
        poses: [],
        parts: [],
        assemblies: [],
        folders: [],
        models: urls.map((url) => ({ url }) as never)
    });
    expect(scene.models.map(({ url }) => url)).toEqual([
        urls[0],
        undefined,
        undefined,
        undefined
    ]);
});
