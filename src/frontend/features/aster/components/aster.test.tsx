import { gzipSync } from "node:zlib";
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi
} from "vitest";
import { articleSchema } from "../../../../../skill/src/assembly/article-schema.ts";
import { ARTICLES } from "../../../../../skill/src/assembly/articles.ts";
import { ModalsProvider } from "@mantine/modals";
import { Notifications, notifications } from "@mantine/notifications";
import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
    within
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    type AccessData,
    AccessLevel
} from "@backend/features/auth/access-level";
import { ApiErrorKind } from "@backend/lib/api-error";
import { LibraryId } from "@backend/features/library/library-id";
import {
    type ReaderVersionsOut,
    SHARED_SCOPE,
    WIKI_SCOPE
} from "@backend/features/cache-versions/contract";
import { type AgentsOut, allowPath } from "@backend/features/agents/contract";
import {
    type AgentPresence,
    PUSH_PING,
    PUSH_PONG,
    PushType
} from "@backend/features/push/contract";
import type {
    DesignCommentsOut,
    HostedComment,
    OpenedProposal,
    DesignOut,
    DesignsOut,
    DesignSummary
} from "@backend/features/aster/contract";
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
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import {
    framesOf,
    Mechanism
} from "../../../../../skill/src/assembly/motion.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { compareScenes } from "../compare-scene";
import { placeComments } from "../place-comments";
import { withSafeLinks } from "../safe-links";
import { ARTICLES_URL } from "../navigation";

const mocks = vi.hoisted(() => ({
    apiPost: vi.fn(),
    apiPut: vi.fn(),
    apiGet: vi.fn<
        (
            path: string,
            options?: { query?: Record<string, string> }
        ) => Promise<unknown>
    >(() => new Promise(() => undefined)),
    apiGetGzipped: vi.fn(),
    navigate: vi.fn(),
    back: vi.fn(),
    openUploadKey: vi.fn(),
    importRobot: vi.fn(),
    resizeRobot: vi.fn(),
    uploadRobot: vi.fn(),
    useParams: vi.fn(() => ({ designId: "one" }))
}));

vi.mock("../agent/resize-robot", () => ({ resizeRobot: mocks.resizeRobot }));
vi.mock("../upload-robot", () => ({ uploadRobot: mocks.uploadRobot }));
vi.mock("../import/import-robot", () => ({ importRobot: mocks.importRobot }));

vi.mock("../../../lib/api-client", () => ({
    apiGet: mocks.apiGet,
    apiGetGzipped: mocks.apiGetGzipped,
    apiPost: mocks.apiPost,
    apiPut: mocks.apiPut,
    apiPostFile: vi.fn(),
    apiPutText: vi.fn(),
    apiDelete: vi.fn()
}));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
        <a href={to}>{children}</a>
    ),
    useNavigate: () => mocks.navigate,
    useCanGoBack: () => true,
    useRouter: () => ({ history: { back: mocks.back } }),
    useLocation: () => ({ pathname: "/aster" }),
    useParams: mocks.useParams,
    useSearch: () => ({})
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
const {
    agentPresenceQueryKey,
    commentsQueryKey,
    designQueryKey,
    designsQueryKey,
    useAsterPushes,
    useCommentsQuery,
    useSendCommentMutation
} = await import("../queries");
const { readerVersionsKey } = await import("../../../lib/reader-versions");
const { ArticlePage } = await import("./article-page");
const { ChecksPage } = await import("./checks-page");
const { WordsWithCards } = await import("./article-words");
const { ArticleNav } = await import("./article-nav");
const { agentsQueryKey } = await import("../../agents/queries");
const { DesignList } = await import("./design-list");
const { WorkspaceMenu } = await import("./workspace-menu");
const { NewRobotForm } = await import("./new-robot-form");
const { TeamSetupForm } = await import("./team-setup-form");
const { AddReferenceForm } = await import("./add-reference-form");
const { AiButton } = await import("../../agents/components/ai-button");
const { AsterNavbar } = await import("./aster-navbar");
const { FittedSettingsControls } =
    await import("../../../components/app-navbar");
const { SharePanel } = await import("./share-panel");
const { HostedRobot } = await import("./hosted-robot");
const { useAiChanges } = await import("../use-ai-changes");
const { HistoryList } = await import("./history-list");
const { SignInForm } = await import("../../accounts/components/sign-in-form");
const { ConnectAgent } = await import("../../agents/components/connect-agent");
const { AllowAgent } = await import("../../agents/components/allow-agent");

afterEach(() => {
    vi.clearAllMocks();
    mocks.apiGet.mockReset();
    mocks.useParams.mockReturnValue({ designId: "one" });
    sessionStorage.clear();
    // Only a few show at once, so another test's would hold up the next
    notifications.cleanQueue();
    notifications.clean();
});

const FIRST = { program: Program.FRC, number: 254, name: "Poofs" };
const TEAM = {
    id: "team-1",
    first: FIRST,
    role: TeamRole.MEMBER,
    isInvited: false,
    settings: DEFAULT_TEAM_SETTINGS
};

function robot(id: string, over: Partial<DesignSummary> = {}): DesignSummary {
    return { id, name: `Robot ${id}`, team: FIRST, isPublic: false, ...over };
}

function client(signedIn = true, maxAccessLevel = AccessLevel.USER) {
    const queryClient = createTestQueryClient();
    for (const libraryId of Object.values(LibraryId)) {
        queryClient.setQueryData<AccessData>(accessDataQueryKey(libraryId), {
            maxAccessLevel,
            signedIn,
            seenHints: []
        });
    }
    queryClient.setQueryData<ReaderVersionsOut>(readerVersionsKey, {
        versions: { [WIKI_SCOPE]: 0, [SHARED_SCOPE]: 0 }
    });
    return queryClient;
}

function renderList(designs: DesignsOut, teams = [TEAM]) {
    const queryClient = client();
    queryClient.setQueryData(designsQueryKey, designs);
    queryClient.setQueryData<TeamContextOut>(teamContextQueryKey(undefined), {
        teams
    });
    renderWithProviders(<DesignList />, queryClient);
}

function renderShare(manage: DesignOut["manage"], isPublic = false) {
    const queryClient = client();
    const design: DesignOut = {
        ...robot("one", { isPublic }),
        documents: [],
        canComment: true,
        manage
    };
    queryClient.setQueryData(designQueryKey("one", undefined), design);
    mocks.apiPost.mockResolvedValue({ ...design, isPublic: true });
    renderWithProviders(
        <SharePanel designId="one" link={undefined} />,
        queryClient
    );
}

describe("the robots listed", () => {
    it("offers a new one, or a team, to somebody on none", () => {
        renderList(
            { mine: [], examples: [], library: [], shared: [robot("a")] },
            []
        );
        screen.getByRole("button", { name: "New robot" });
        screen.getByRole("button", { name: "Create team" });
        screen.getByText("Robot a");
    });

    it("spin until each picture is there, or show an icon if it fails", () => {
        const published = {
            picture: "c".repeat(64),
            parts: 3,
            massGrams: 100,
            isMassPartial: false,
            units: "in"
        } as const;
        const shared = [robot("a", { published }), robot("b", { published })];
        renderList({ mine: [], examples: [], library: [], shared }, []);
        const spinners = () =>
            document.querySelectorAll(".mantine-Loader-root").length;
        expect(spinners()).toBe(2);
        const [first, second] = document.querySelectorAll("img");
        fireEvent.load(first);
        expect(spinners()).toBe(1);
        fireEvent.error(second);
        expect(spinners()).toBe(0);
        expect(document.querySelectorAll("img")).toHaveLength(1);
    });

    it("says which of the team's are public", () => {
        renderList({
            mine: [robot("a", { isPublic: true }), robot("b")],
            examples: [],
            library: [],
            shared: []
        });
        expect(screen.getAllByText("Public")).toHaveLength(1);
        screen.getByText("New robot");
    });

    it("sets a workspace apart from the robot it's from", () => {
        const workspace = {
            robot: { id: "a", name: "Robot a" },
            isBehind: true,
            author: "Sam Lee"
        };
        renderList({
            mine: [robot("a"), robot("b", { workspace }), robot("c")],
            examples: [],
            library: [],
            shared: []
        });
        const [main, apart, alone] = screen
            .getAllByText(/^Robot [abc]$/)
            .map((name) => name.closest("a")!.textContent);
        expect(main).toContain("Main");
        expect(apart).toContain("Workspace");
        expect(apart).toContain("From Robot a · Sam Lee");
        expect(apart).toContain("Behind main");
        expect(alone).not.toMatch(/Main|Workspace/);
    });

    it("introduces one that played by its team and its best result", () => {
        const record = {
            season: 2022,
            builtBy: 1678,
            builtByName: "Citrus Circuits",
            results: "Hopper Division winner"
        };
        renderList({
            mine: [],
            examples: [],
            library: [
                robot("a", { record }),
                robot("b", { record: { season: 2024 } })
            ],
            shared: []
        });
        screen.getByText("Citrus Circuits - 1678");
        screen.getByText("2022 - Hopper Division winner");
        screen.getByText("2024 season");
        expect(screen.queryByText(/parts/)).toBeNull();
    });
});

it("keeps to the robot's name and a menu in the navbar on a phone", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
        (query) =>
            ({
                matches: query.includes("max-width"),
                addEventListener: () => undefined,
                removeEventListener: () => undefined
            }) as unknown as MediaQueryList
    );
    const queryClient = client();
    queryClient.setQueryData<DesignOut>(designQueryKey("one", undefined), {
        ...robot("one"),
        documents: [],
        canComment: true,
        published: { version: 1 } as unknown as DesignOut["published"],
        manage: {}
    });
    renderWithProviders(<AsterNavbar />, queryClient);
    screen.getByText("Robot one");
    expect(screen.queryByText("Aster")).toBeNull();
    expect(screen.queryByText("Share")).toBeNull();
    await userEvent.click(screen.getByTitle("Menu"));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map(({ textContent }) => textContent)).toEqual([
        "About this robot",
        "Share",
        "Wiki",
        expect.stringMatching(/^(Light|Dark) mode$/),
        "Team",
        "Leave feedback",
        "Settings"
    ]);
    vi.mocked(window.matchMedia).mockRestore();
});

it("goes from a library robot to the wiki, or its writeup, which links its CAD", async () => {
    mocks.useParams.mockReturnValue({ designId: "2910-2025" });
    const queryClient = client();
    queryClient.setQueryData<DesignOut>(
        designQueryKey("2910-2025", undefined),
        {
            ...robot("2910-2025"),
            record: { season: 2025, builtBy: 2910 },
            documents: [],
            canComment: false,
            published: { version: 1 } as unknown as DesignOut["published"]
        }
    );
    const { unmount } = renderWithProviders(<AsterNavbar />, queryClient);
    expect(screen.queryByText("About this robot")).toBeNull();
    expect(screen.getByText("Wiki").closest("a")!.getAttribute("href")).toBe(
        ARTICLES_URL
    );
    await userEvent.click(screen.getByRole("button", { name: "Writeup" }));
    expect(mocks.navigate).toHaveBeenCalledWith({
        to: "/aster/articles/$topic",
        params: { topic: "2910-2025" }
    });
    unmount();

    renderWithProviders(
        <ArticlePage topic="2910-2025" article={ARTICLES["2910-2025"]!} />,
        queryClient
    );
    const hrefOf = (text: string) =>
        screen.getAllByText(text)[0].closest("a")!.getAttribute("href");
    expect(hrefOf("Open CAD")).toMatch(/^https:\/\/2910\.onshape\.com\//);
    expect(hrefOf("The Blue Alliance")).toBe(
        "https://www.thebluealliance.com/team/2910/2025"
    );
});

it("keeps the navbar's buttons that fit, and puts only the rest in the menu", async () => {
    const width = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockReturnValue({ width: 110 } as DOMRect);
    onTestFinished(() => width.mockRestore());
    renderWithProviders(<FittedSettingsControls />, client());
    screen.getByTitle(/^(Light|Dark) mode$/);
    screen.getByTitle("Team");
    expect(screen.queryByTitle("Settings")).toBeNull();
    await userEvent.click(screen.getByTitle("Menu"));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map(({ textContent }) => textContent)).toEqual([
        "Leave feedback",
        "Settings"
    ]);
});

it("signs in with an emailed code, and asks a new account for its name", async () => {
    mocks.apiPost.mockResolvedValue({ id: "a", email: "a@b.org", name: "" });
    mocks.apiPut.mockResolvedValue({});
    renderWithProviders(<SignInForm />, client(false));
    screen.getByRole("button", { name: "Sign in with Onshape" });
    await userEvent.type(screen.getByLabelText("Email"), "a@b.org");
    await userEvent.click(
        screen.getByRole("button", { name: "Email me a code" })
    );
    expect(mocks.apiPost).toHaveBeenLastCalledWith("/account/sign-in-code", {
        body: { email: "a@b.org" }
    });
    await userEvent.type(await screen.findByLabelText("Code"), "123 456");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(mocks.apiPost).toHaveBeenLastCalledWith("/account/sign-in", {
        body: { email: "a@b.org", code: "123456" }
    });
    await userEvent.type(await screen.findByLabelText("Your name"), "Sam");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(mocks.apiPut).toHaveBeenCalledWith("/account", {
        body: { name: "Sam" }
    });
});

describe("the navbar's AI button", () => {
    const renderNavbar = (agents: AgentsOut["agents"], signedIn = true) => {
        const queryClient = client(signedIn);
        queryClient.setQueryData<AgentsOut>(agentsQueryKey, { agents });
        renderWithProviders(
            <ModalsProvider>
                <AsterNavbar />
            </ModalsProvider>,
            queryClient
        );
    };

    it("shows how to connect one, for the site it's opened on", async () => {
        renderNavbar([]);
        await userEvent.click(
            screen.getByRole("button", { name: "Connect AI" })
        );
        await screen.findByText("Set up your AI agent");
        screen.getByDisplayValue("/plugin install frcdesign@frcdesign");
        screen.getByDisplayValue(
            `Sign in to FRCDesignApp with --app ${window.location.origin}`
        );
        screen.getByDisplayValue(
            `/plugin marketplace add ${window.location.origin}/api/agent-plugin/marketplace.json`
        );
        await userEvent.click(screen.getByText("Codex or other"));
        screen.getByDisplayValue(/\/agent-plugin\/frcdesign\.zip/);
    });

    it("says when one is connected, and lists it", async () => {
        renderNavbar([{ id: "a", name: "Laptop", lastUsedAt: 0 }]);
        await userEvent.click(
            screen.getByRole("button", { name: "AI connected" })
        );
        await screen.findByText("Laptop");
        screen.getByText("Connect another agent");
    });

    it.each<[string, AgentPresence, boolean?]>([
        ["Not listening for comments", { isListening: false }],
        ["Not listening for comments", { isListening: false, checkedAt: 5 }],
        [
            "Last checked for comments 5 minutes ago",
            { isListening: false, checkedAt: Date.now() - 5.5 * 60_000 }
        ],
        [
            "Checks for comments in 12 minutes",
            {
                isListening: false,
                checkedAt: Date.now(),
                nextCheckAt: Date.now() + 11.9 * 60_000
            }
        ],
        [
            "Last checked for comments 5 minutes ago",
            {
                isListening: false,
                checkedAt: Date.now() - 5.5 * 60_000,
                nextCheckAt: Date.now() - 1000
            }
        ],
        ["Listening for comments", { isListening: true }],
        ["AI working", { isListening: false }, true],
        ["AI working", { isListening: true, workingUntil: Date.now() + 60_000 }]
    ])("says %s of the robot that's open", (label, agents, isWorking) => {
        const queryClient = client();
        queryClient.setQueryData<AgentsOut>(agentsQueryKey, {
            agents: [{ id: "a", name: "Laptop", lastUsedAt: 0 }]
        });
        queryClient.setQueryData<DesignCommentsOut>(commentsQueryKey("one"), {
            comments: [
                {
                    workingUntil: isWorking ? Date.now() + 60_000 : undefined
                } as HostedComment
            ]
        });
        queryClient.setQueryData(agentPresenceQueryKey("one"), agents);
        renderWithProviders(<AiButton designId="one" />, queryClient);
        screen.getByTitle(label);
    });

    it("isn't there for somebody signed out", () => {
        renderNavbar([], false);
        expect(screen.queryByText("Connect AI")).toBeNull();
    });
});

it("makes a robot, then shows its key and page", async () => {
    mocks.apiPost.mockResolvedValue({ id: "new", uploadKey: "secret" });
    renderWithProviders(<NewRobotForm teams={[TEAM]} />, client());
    expect(
        screen.getByRole("button", { name: "Create" }).hasAttribute("disabled")
    ).toBe(true);
    await userEvent.type(screen.getByLabelText("Name"), "Swerve bot ");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/designs", {
        body: { teamId: "team-1", name: "Swerve bot" }
    });
    expect(mocks.openUploadKey).toHaveBeenCalledWith("secret");
    expect(mocks.navigate).toHaveBeenCalledWith({
        to: "/aster/$designId",
        params: { designId: "new" }
    });
});

describe("importing a robot", () => {
    const choose = async (start: string) => {
        renderWithProviders(
            <>
                <Notifications />
                <NewRobotForm teams={[TEAM]} />
            </>,
            client()
        );
        await userEvent.type(screen.getByLabelText("Name"), "Old bot");
        await userEvent.click(screen.getByRole("radio", { name: start }));
    };
    const importButton = () =>
        screen.getByRole<HTMLButtonElement>("button", { name: "Import" });
    const asked = { teamId: "team-1", name: "Old bot" };

    it("makes one of a STEP file, then offers to open it", async () => {
        mocks.importRobot.mockResolvedValue("new");
        await choose("STEP file");
        expect(importButton().disabled).toBe(true);
        const step = new File(["ISO-10303-21;"], "robot.step");
        const input =
            document.querySelector<HTMLInputElement>("input[type=file]")!;
        fireEvent.change(input, { target: { files: [step] } });
        await userEvent.click(importButton());
        expect(mocks.importRobot.mock.calls[0].slice(0, 2)).toEqual([
            { step },
            asked
        ]);
        // One for each corner toasts can be in, which jsdom can't hide
        const [open] = await screen.findAllByRole("button", { name: "Open" });
        await userEvent.click(open);
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: "/aster/$designId",
            params: { designId: "new" }
        });
        expect(mocks.apiPost).not.toHaveBeenCalled();
    });

    it("makes one of an assembly in Onshape, by its tab's link", async () => {
        mocks.importRobot.mockResolvedValue("new");
        await choose("Onshape");
        const link = screen.getByLabelText("Link to the assembly");
        await userEvent.type(link, "https://cad.onshape.com/documents/d");
        expect(importButton().disabled).toBe(true);
        await userEvent.type(link, "/w/ws/e/el");
        await userEvent.click(importButton());
        const onshape = {
            documentId: "d",
            instanceType: "w",
            instanceId: "ws",
            elementId: "el"
        };
        expect(mocks.importRobot.mock.calls[0].slice(0, 2)).toEqual([
            { onshape },
            asked
        ]);
    });

    it("makes one of a robot SOLIDWORKS is sending, by the name it has there", async () => {
        mocks.importRobot.mockResolvedValue("new");
        const transfer = { id: "sent", name: "Robot 2027" };
        renderWithProviders(
            <NewRobotForm teams={[TEAM]} transfer={transfer} />,
            client()
        );
        expect(screen.queryByRole("radio", { name: "Onshape" })).toBeNull();
        await userEvent.click(importButton());
        expect(mocks.importRobot.mock.calls[0].slice(0, 2)).toEqual([
            { transfer: "sent" },
            { teamId: "team-1", name: "Robot 2027" }
        ]);
    });

    it("says which still need cleaning up", () => {
        const published = {
            picture: "a",
            parts: 3,
            massGrams: 1,
            isMassPartial: true,
            units: "in" as const
        };
        renderList({
            mine: [
                robot("a", { published: { ...published, isImported: true } }),
                robot("b", { published })
            ],
            examples: [],
            library: [],
            shared: []
        });
        expect(screen.getAllByText("Needs cleanup")).toHaveLength(1);
    });
});

it("makes a robot of one's own, with a team or without", async () => {
    mocks.apiPost.mockResolvedValue({ id: "new", uploadKey: "secret" });
    const { unmount } = renderWithProviders(
        <NewRobotForm teams={[]} />,
        client()
    );
    expect(screen.queryByLabelText("Team")).toBeNull();
    await userEvent.type(screen.getByLabelText("Name"), "Mine");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    unmount();

    renderWithProviders(<NewRobotForm teams={[TEAM]} />, client());
    await userEvent.type(screen.getByLabelText("Name"), "Mine");
    await userEvent.click(screen.getByRole("combobox", { name: "Team" }));
    await userEvent.click(
        await screen.findByRole("option", { name: "Just me" })
    );
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(mocks.apiPost.mock.calls).toEqual([
        ["/designs", { body: { teamId: undefined, name: "Mine" } }],
        ["/designs", { body: { teamId: undefined, name: "Mine" } }]
    ]);
});

it("saves only what was changed of a team's setup, so a teammate's change stays", async () => {
    mocks.apiPut.mockResolvedValue({});
    renderWithProviders(
        <TeamSetupForm
            teamId="team-1"
            setup={{ motors: "NEO", materials: "Birch" }}
        />
    );
    const motors = screen.getByLabelText("Motors");
    await userEvent.clear(motors);
    await userEvent.type(motors, "Kraken X60");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(mocks.apiPut).toHaveBeenCalledWith("/team-setups", {
        body: { teamId: "team-1", setup: { motors: "Kraken X60" } }
    });
});

it("adds a link as reference material once it's a website's", async () => {
    mocks.apiPost.mockResolvedValue({ id: "one" });
    renderWithProviders(<AddReferenceForm teamId="team-1" />);
    await userEvent.click(screen.getByText("Link"));
    await userEvent.type(screen.getByLabelText("Title"), "Our binder");
    const add = screen.getByRole("button", { name: "Add reference" });
    const link = screen.getByRole("textbox", { name: "Link" });
    await userEvent.type(link, "example.com");
    expect(add).toHaveProperty("disabled", true);
    await userEvent.clear(link);
    await userEvent.type(link, "https://example.com/binder");
    await userEvent.click(add);
    expect(mocks.apiPost).toHaveBeenCalledWith("/team-references", {
        body: {
            teamId: "team-1",
            title: "Our binder",
            url: "https://example.com/binder"
        }
    });
});

it("shows the examples to somebody on no team", () => {
    renderList(
        {
            mine: [],
            examples: [robot("a", { team: undefined })],
            library: [],
            shared: []
        },
        []
    );
    screen.getByText("Examples");
    screen.getByText("Robot a");
});

it("shows the examples to somebody signed out, and asks them to sign in for the rest", () => {
    const queryClient = client(false);
    queryClient.setQueryData<DesignsOut>(designsQueryKey, {
        mine: [],
        examples: [robot("a", { team: undefined })],
        library: [],
        shared: []
    });
    renderWithProviders(<DesignList />, queryClient);
    screen.getByText("Robot a");
    screen.getByText("Sign in to see your team's robots");
    screen.getByRole("button", { name: "Sign in" });
    expect(screen.queryByText("New robot")).toBeNull();
});

describe("sharing", () => {
    it("shows the link only while there is one", () => {
        renderShare({ linkToken: "token" });
        screen.getByDisplayValue(
            `${window.location.origin}/aster/one?link=token`
        );
    });

    it("makes a robot public without touching its link", async () => {
        renderShare({});
        expect(screen.queryByLabelText("Link")).toBeNull();
        await userEvent.click(screen.getByRole("switch", { name: /Public/ }));
        expect(mocks.apiPost).toHaveBeenCalledWith("/designs/one/settings", {
            body: { isPublic: true }
        });
    });

    it("shows nothing to somebody who can't change it", () => {
        renderShare(undefined, true);
        expect(screen.queryByRole("switch")).toBeNull();
    });
});

it("shows a robot before its meshes come, and asks again for one that didn't", async () => {
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [{ name: "Tube", packed: [0, 0] }],
        parts: [
            {
                id: "Rail",
                entry: "Rail",
                category: "stock",
                model: 0,
                placed: {}
            }
        ],
        assemblies: [],
        folders: [],
        packs: ["pack"]
    };
    mocks.apiGet.mockImplementation((path) =>
        path.endsWith("/scene")
            ? Promise.resolve(scene)
            : new Promise(() => undefined)
    );
    mocks.apiGetGzipped.mockRejectedValue(new Error("Dropped"));
    const design: DesignOut = {
        ...robot("one"),
        documents: [
            { file: "a.json", name: "Robot", scene: "scene", report: "report" }
        ],
        canComment: false
    };
    const queryClient = client();
    queryClient.setDefaultOptions({ queries: { retryDelay: 0 } });
    renderWithProviders(
        <HostedRobot design={design} link={undefined} />,
        queryClient
    );
    await screen.findByTitle("Rail");
    await screen.findByText("Some parts failed to load.");

    mocks.apiGetGzipped.mockClear();
    mocks.apiGetGzipped.mockReturnValue(new Promise(() => undefined));
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(mocks.apiGetGzipped).toHaveBeenCalledOnce();
});

it("reads a robot again when a file it names is gone, and keeps what's shown", async () => {
    const { AppError } = await import("../../../lib/errors");
    const scenes: Record<string, AssemblyScene> = {
        robot: platesAt({ Rail: ["a", 0] }),
        arm2: platesAt({ Tube: ["b", 0] })
    };
    mocks.apiGet.mockImplementation((path) => {
        const hash = path.split("/").at(-1)!;
        if (hash in scenes) return Promise.resolve(scenes[hash]);
        if (!path.endsWith("/arm1")) return new Promise(() => undefined);
        return Promise.reject(
            new AppError(
                { kind: ApiErrorKind.INTERNAL, message: "No such file" },
                { method: "GET", path, status: 404 }
            )
        );
    });
    mocks.apiGetGzipped.mockReturnValue(new Promise(() => undefined));
    const published = (arm: string): DesignOut => ({
        ...robot("one"),
        documents: [
            { file: "a.json", name: "Robot", scene: "robot", report: "r1" },
            { file: "arm.json", name: "Arm", scene: arm, report: "r2" }
        ],
        canComment: false
    });
    const show = (design: DesignOut, assembly?: string) => (
        <HostedRobot design={design} link={undefined} assembly={assembly} />
    );
    const queryClient = client();
    const key = designQueryKey("one", undefined);
    queryClient.setQueryData(key, published("arm1"));
    const { rerender } = renderWithProviders(
        show(published("arm1")),
        queryClient
    );
    await screen.findByTitle("Rail");

    rerender(show(published("arm1"), "arm.json"));
    await screen.findByText("Failed to open Arm.");
    screen.getByTitle("Rail");
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);

    rerender(show(published("arm2"), "arm.json"));
    await screen.findByTitle("Tube");
    expect(screen.queryByText("Failed to open Arm.")).toBeNull();
});

const comment = (over: Partial<PlacedComment>): PlacedComment => ({
    id: "one",
    file: "arm.json",
    status: "open",
    type: "change",
    parts: ["Plate"],
    hasPicture: false,
    messages: [{ by: "team", at: "2026-01-01T00:00:00Z", text: "Thicker" }],
    ...over
});

it("names a comment's parts as the shown assembly does, and loses none", () => {
    const robot = { top: "bot.json", files: new Set(["bot.json", "arm.json"]) };
    const comments = [
        comment({ id: "inside", drawnOn: ["Bolt#1"] }),
        comment({ id: "own", file: "bot.json" }),
        comment({ id: "lost", file: "gone.json" })
    ];
    const arms = ["Left", "Right"].map((id) => ({
        id,
        name: "Arm",
        file: "arm.json"
    }));
    const top = placeComments(comments, "bot.json", arms, robot);
    expect(top.map(({ id, parts }) => [id, ...parts])).toEqual([
        ["inside", "Left/Plate"],
        ["own", "Plate"],
        ["lost", "Plate"]
    ]);
    expect(top[0].drawnOn).toEqual(["Left/Bolt#1"]);
    expect(placeComments(comments, "arm.json", [], robot)).toEqual([
        comments[0]
    ]);
});

it("replies to a comment on a hosted robot, for its team alone", async () => {
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [],
        parts: [],
        assemblies: [],
        folders: [],
        packs: []
    };
    const comments = [comment({ file: "a.json", parts: [] })];
    mocks.apiGet.mockImplementation((path) =>
        path.endsWith("/scene")
            ? Promise.resolve(scene)
            : path.endsWith("/comments")
              ? Promise.resolve({ comments })
              : new Promise(() => undefined)
    );
    const design = (canComment: boolean): DesignOut => ({
        ...robot("one"),
        documents: [
            { file: "a.json", name: "Robot", scene: "scene", report: "report" }
        ],
        canComment
    });
    const { unmount } = renderWithProviders(
        <HostedRobot design={design(false)} link={undefined} />,
        client()
    );
    await screen.findByText("Instances");
    expect(screen.queryByRole("button", { name: "Comments" })).toBeNull();
    expect(mocks.apiGet.mock.calls.flat()).not.toContain(
        "/designs/one/comments"
    );
    unmount();

    renderWithProviders(
        <HostedRobot design={design(true)} link={undefined} />,
        client()
    );
    await userEvent.click(
        await screen.findByRole("button", { name: "Comments" })
    );
    await userEvent.click(await screen.findByText("Thicker"));
    await userEvent.type(screen.getByPlaceholderText("Reply"), "Done");
    const resolved = [{ ...comments[0], status: "resolved" }];
    mocks.apiPost.mockResolvedValue({ comments: resolved });
    await userEvent.click(screen.getByRole("button", { name: "Resolve" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/designs/one/comments/one", {
        body: { text: "Done", status: "resolved" }
    });
    await screen.findByText("Resolved");
});

describe("what's kept of a robot", () => {
    class TestSocket {
        static opened: TestSocket[] = [];
        onopen?: () => void;
        onclose?: () => void;
        onmessage?: (event: { data: string }) => void;
        send = vi.fn();
        close = vi.fn();
        constructor(readonly url: string) {
            TestSocket.opened.push(this);
        }
    }
    const reads = (path: string) =>
        mocks.apiGet.mock.calls.filter(([read]) => read === path);

    let server: ReaderVersionsOut;
    let texts: string[];

    /** A robot's comments, listening as its page does. */
    function Comments() {
        useAsterPushes({ robotId: "one" });
        const { data } = useCommentsQuery("one", true);
        const send = useSendCommentMutation("one");
        return (
            <>
                {data?.comments.map(({ id }) => (
                    <p key={id}>{id}</p>
                ))}
                <button
                    onClick={() =>
                        send.mutate({
                            file: "a.json",
                            text: "Mine",
                            parts: []
                        } as never)
                    }
                >
                    Send
                </button>
            </>
        );
    }

    const comments = () => ({
        comments: texts.map((text) => comment({ id: text }))
    });

    async function renderComments() {
        TestSocket.opened = [];
        vi.stubGlobal("WebSocket", TestSocket);
        onTestFinished(() => void vi.unstubAllGlobals());
        server = {
            reader: { id: "me", isAdmin: false },
            versions: { wiki: 1, shared: 1, "team:a": 1, "user:me": 1 }
        };
        texts = ["Thicker"];
        mocks.apiGet.mockImplementation((path) =>
            path === "/reader-versions"
                ? Promise.resolve(server)
                : path.endsWith("/comments")
                  ? Promise.resolve(comments())
                  : new Promise(() => undefined)
        );
        const queryClient = client();
        queryClient.removeQueries({ queryKey: readerVersionsKey });
        queryClient.setQueryData(designQueryKey("one", undefined), {
            canComment: true
        });
        renderWithProviders(<Comments />, queryClient);
        await screen.findByText("Thicker");
        const [socket] = TestSocket.opened;
        act(() => socket.onopen?.());
        await waitFor(() => expect(queryClient.isFetching()).toBe(1));
        mocks.apiGet.mockClear();
        return socket;
    }

    const push = (socket: TestSocket, scope: string, version: number) =>
        act(() => {
            server = {
                ...server,
                versions: { ...server.versions, [scope]: version }
            };
            const message = { type: PushType.CACHE_VERSION, scope, version };
            socket.onmessage?.({ data: JSON.stringify(message) });
        });

    it("is read again once its version goes up, and not for what it doesn't hold", async () => {
        const socket = await renderComments();
        push(socket, "shared", 2);
        push(socket, "team:a", 1);
        texts = ["Thicker", "Thinner"];
        push(socket, "team:a", 2);
        await screen.findByText("Thinner");
        expect(reads("/designs/one/comments")).toEqual([
            [
                "/designs/one/comments",
                expect.objectContaining({ cacheId: "me-2-1-1" })
            ]
        ]);
        expect(reads("/reader-versions")).toEqual([]);
    });

    it("is read again after a change here whose push never came, with the change shown from the start", async () => {
        await renderComments();
        texts = ["Thicker", "Mine"];
        mocks.apiPost.mockImplementation(() => {
            server = {
                ...server,
                versions: { ...server.versions, "team:a": 2 }
            };
            return Promise.resolve(comments());
        });
        let answer: (value: unknown) => void = () => undefined;
        mocks.apiGet.mockImplementation((path) =>
            path === "/reader-versions"
                ? Promise.resolve(server)
                : new Promise((resolve) => (answer = resolve))
        );
        await userEvent.click(screen.getByText("Send"));
        await screen.findByText("Mine");
        await waitFor(() =>
            expect(reads("/designs/one/comments")).toHaveLength(1)
        );
        screen.getByText("Mine");
        act(() => answer(comments()));
        await screen.findByText("Mine");
    });

    it("is asked after again when a connection that had gone quiet is made anew", async () => {
        const socket = await renderComments();
        vi.useFakeTimers();
        onTestFinished(() => void vi.useRealTimers());
        // Any message starts the quiet while again, on the timers held here
        act(() => socket.onmessage?.({ data: PUSH_PONG }));
        act(() => void vi.advanceTimersByTime(30_000));
        expect(socket.send).toHaveBeenCalledWith(PUSH_PING);
        act(() => void vi.advanceTimersByTime(11_000));
        expect(socket.close).toHaveBeenCalled();
        const next = TestSocket.opened[1];
        expect(reads("/reader-versions")).toEqual([]);
        act(() => next.onopen?.());
        expect(reads("/reader-versions")).toHaveLength(1);
    });
});

describe("what an AI changed", () => {
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [],
        parts: [],
        assemblies: [],
        folders: [],
        packs: []
    };
    const versions = [
        {
            number: 3,
            at: "2026-03-01T00:00:00Z",
            by: "ai",
            note: "Now 1/4 in",
            comments: ["one"]
        },
        { number: 2, at: "2026-02-01T00:00:00Z" }
    ];
    const document = { file: "a.json", name: "Robot", scene: "s", report: "r" };
    const design: DesignOut = {
        ...robot("one"),
        documents: [document],
        canComment: true,
        version: 3,
        manage: {}
    };
    const comments = [
        comment({ file: "a.json", parts: [], status: "resolved" })
    ];
    beforeEach(() => {
        mocks.apiGet.mockImplementation((path) => {
            if (path.endsWith("/files/s")) return Promise.resolve(scene);
            if (path.endsWith("/comments")) {
                return Promise.resolve({ comments });
            }
            if (path.endsWith("/proposals")) {
                return Promise.resolve({ proposals: [] });
            }
            if (path.endsWith("/versions")) {
                return Promise.resolve({ versions });
            }
            if (path.endsWith("/compare")) {
                const [to, from] = versions;
                return Promise.resolve({
                    from: { ...from, document },
                    to: { ...to, document }
                });
            }
            return new Promise(() => undefined);
        });
    });
    afterEach(() => {
        localStorage.clear();
    });

    it("for a comment is opened from it", async () => {
        renderWithProviders(
            <HostedRobot design={design} link={undefined} />,
            client()
        );
        await userEvent.click(
            await screen.findByRole("button", { name: "Comments" })
        );
        await userEvent.click(await screen.findByText("Thicker"));
        await screen.findByText("Changed in version 3");
        screen.getByText("Now 1/4 in");
        await userEvent.click(screen.getByText("See changes"));
        expect(mocks.navigate).toHaveBeenCalledWith(
            expect.objectContaining({ search: { compare: 2, to: 3 } })
        );
    });

    it("is undone beside the comment, which is open again", async () => {
        mocks.apiPost.mockImplementation((path: string) =>
            Promise.resolve(
                path.endsWith("/versions") ? { versions } : { comments }
            )
        );
        renderWithProviders(
            <HostedRobot design={design} link={undefined} compare={2} to={3} />,
            client()
        );
        await screen.findByText("Thicker");
        await userEvent.click(await screen.findByText("Undo this change"));
        await waitFor(() => expect(mocks.back).toHaveBeenCalled());
        expect(mocks.apiPost.mock.calls).toEqual([
            ["/designs/one/versions", { body: { from: 2 } }],
            ["/designs/one/comments/one", { body: { status: "open" } }]
        ]);
    });

    it("is told once to whoever has seen the robot before", async () => {
        const Told = () => {
            useAiChanges("one", true);
            return <Notifications />;
        };
        const show = () => renderWithProviders(<Told />, client());
        const settled = () =>
            waitFor(() =>
                expect(localStorage.getItem("aster-seen-one")).toBe("3")
            );
        show().unmount();
        const first = show();
        await settled();
        expect(screen.queryByText("AI changed this robot")).toBeNull();
        first.unmount();

        localStorage.setItem("aster-seen-one", "2");
        show();
        await screen.findByText("AI changed this robot");
        await userEvent.click(screen.getByText("See changes"));
        expect(mocks.navigate).toHaveBeenCalledWith(
            expect.objectContaining({ search: { compare: 2, to: 3 } })
        );
    });
});

describe("versions", () => {
    const versions = [
        {
            number: 3,
            at: "2026-03-01T00:00:00Z",
            note: "Moved the pivot back",
            by: "ai",
            author: "Sam Lee"
        },
        { number: 2, name: "Week 1", at: "2026-02-01T00:00:00Z" }
    ];
    const renderVersions = (canManage: boolean) => {
        mocks.apiGet.mockImplementation((path) =>
            Promise.resolve(
                path.endsWith("/proposals") ? { proposals: [] } : { versions }
            )
        );
        const design: DesignOut = {
            ...robot("one"),
            documents: [],
            canComment: true,
            version: 3,
            manage: canManage ? {} : undefined
        };
        renderWithProviders(<HistoryList design={design} />, client());
    };
    const openMenu = async (row: number) =>
        userEvent.click(screen.getAllByTitle("View options")[row]);

    it("brings an earlier one back, and offers neither that nor deleting for the current", async () => {
        renderVersions(true);
        await screen.findByText("Week 1");
        await openMenu(0);
        await screen.findByText("Rename");
        expect(screen.queryByText("Restore")).toBeNull();
        expect(screen.queryByText("Delete version")).toBeNull();
        await userEvent.keyboard("{Escape}");
        mocks.apiPost.mockResolvedValue({ versions });
        await openMenu(1);
        await userEvent.click(await screen.findByText("Restore"));
        expect(mocks.apiPost).toHaveBeenCalledWith("/designs/one/versions", {
            body: { from: 2 }
        });
    });

    it("say who changed what, and show the change", async () => {
        renderVersions(false);
        await screen.findByText(/Sam Lee's AI/);
        await userEvent.click(screen.getByText("Moved the pivot back"));
        expect(mocks.navigate).toHaveBeenLastCalledWith(
            expect.objectContaining({ search: { compare: 2, to: 3 } })
        );
        // There's nothing before the first
        await userEvent.click(screen.getByText("Week 1"));
        expect(mocks.navigate).toHaveBeenLastCalledWith(
            expect.objectContaining({ search: { version: 2 } })
        );
    });

    it("are renamed in the list", async () => {
        renderVersions(true);
        await screen.findByText("Week 1");
        await openMenu(1);
        await userEvent.click(await screen.findByText("Rename"));
        // Longer than the menu takes to give its focus back
        await new Promise((resolve) => setTimeout(resolve, 50));
        await userEvent.keyboard("{Control>}a{/Control}Week one{Enter}");
        expect(mocks.apiPut).toHaveBeenCalledWith("/designs/one/versions/2", {
            body: { name: "Week one" }
        });
    });

    it("are only opened by somebody who can't change them", async () => {
        renderVersions(false);
        await screen.findByText("Version 3");
        await openMenu(1);
        await screen.findByText("Open");
        expect(screen.queryByText("Rename")).toBeNull();
        expect(screen.queryByText("Restore")).toBeNull();
    });

    it("show an earlier robot without its comments, and the way back", async () => {
        mocks.apiGet.mockResolvedValueOnce({
            ...versions[1],
            documents: [
                { file: "a.json", name: "Robot", scene: "old", report: "r" }
            ]
        });
        mocks.apiGet.mockImplementation((path) =>
            path.endsWith("/files/old")
                ? Promise.resolve({
                      name: "Robot",
                      units: "in",
                      poses: ["start"],
                      models: [],
                      parts: [],
                      assemblies: [],
                      folders: [],
                      packs: []
                  })
                : new Promise(() => undefined)
        );
        const design = { ...robot("one"), documents: [], canComment: true };
        renderWithProviders(
            <HostedRobot design={design} link={undefined} version={2} />,
            client()
        );
        await screen.findByText("You're viewing Week 1.");
        expect(screen.queryByRole("button", { name: "Comments" })).toBeNull();
        await userEvent.click(
            screen.getByRole("button", { name: "Back to current" })
        );
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: "/aster/$designId",
            params: { designId: "one" }
        });
    });
});

describe("proposals", () => {
    const proposal = (over: Partial<OpenedProposal> = {}): OpenedProposal => ({
        id: "idea",
        name: "Climber",
        description: "Hangs from the cage",
        status: "open",
        at: "2026-01-01T00:00:00Z",
        isModeled: true,
        isBlocks: true,
        robot: { id: "one", name: "Robot one" },
        base: 1,
        isBehind: false,
        canMerge: true,
        canDelete: true,
        ...over
    });
    const document = {
        file: "a.json",
        name: "Robot",
        scene: "scene",
        report: "report"
    };
    const answer = (answers: Record<string, unknown>) => {
        mocks.apiGet.mockImplementation((path) => {
            const last = path.split("/").at(-1)!;
            return last in answers
                ? Promise.resolve(answers[last])
                : new Promise(() => undefined);
        });
        // One that never comes would hold up the packs of later tests
        mocks.apiGetGzipped.mockRejectedValue(new Error("Dropped"));
    };
    const show = (over: Partial<OpenedProposal>, changes?: true) => {
        answer({
            scene: platesAt({ Rail: ["a", 0], Winch: ["b", 0] }),
            before: platesAt({ Rail: ["a", 0] }),
            comments: { comments: [] },
            compare: {
                from: { number: 1, document: { ...document, scene: "before" } },
                to: { number: 2, document }
            }
        });
        const design: DesignOut = {
            ...robot("idea", { name: "Climber" }),
            documents: [document],
            canComment: true,
            version: 2,
            proposal: proposal(over)
        };
        return renderWithProviders(
            <ModalsProvider>
                <HostedRobot
                    design={design}
                    link={undefined}
                    changes={changes}
                />
            </ModalsProvider>,
            client()
        );
    };
    const button = (name: string) => screen.queryByRole("button", { name });

    it("are merged once someone who can confirms it, which opens the robot", async () => {
        mocks.apiPost.mockResolvedValue({ proposals: [] });
        show({});
        await screen.findByText("Hangs from the cage");
        screen.getByText("Block model");
        await userEvent.click(button("Merge")!);
        await screen.findByText("Its blocks still need designing.");
        expect(mocks.apiPost).not.toHaveBeenCalled();
        const asked = within(screen.getByRole("dialog"));
        await userEvent.click(asked.getByRole("button", { name: "Merge" }));
        expect(mocks.apiPost).toHaveBeenCalledWith(
            "/designs/idea/proposal/merge"
        );
        await vi.waitFor(() =>
            expect(mocks.navigate).toHaveBeenCalledWith({
                to: "/aster/$designId",
                params: { designId: "one" }
            })
        );
    });

    it("offer only what can be done with them", async () => {
        const cases: [Partial<OpenedProposal>, string[]][] = [
            [{}, ["See changes", "Merge", "Close workspace"]],
            [{ canMerge: false }, ["See changes", "Close workspace"]],
            [{ isModeled: false }, ["Close workspace"]],
            [{ status: "closed" }, ["See changes", "Reopen"]],
            [{ status: "merged" }, ["See changes"]]
        ];
        const all = ["See changes", "Merge", "Close workspace", "Reopen"];
        for (const [over, offered] of cases) {
            const { unmount } = show(over);
            await screen.findByText("Hangs from the cage");
            expect(all.filter((name) => button(name))).toEqual(offered);
            unmount();
        }
        show({ isBehind: true });
        await screen.findByText(/Main has changed since/);
        expect(button("Merge")).toHaveProperty("disabled", true);
    });

    it("show what they change in the robot", async () => {
        show({}, true);
        await screen.findByText("Added");
        screen.getByText("Winch");
        expect(screen.queryByText("Rail")).toBeNull();
        expect(
            mocks.apiGet.mock.calls.find(([path]) => path.endsWith("/compare"))
        ).toEqual(["/designs/idea/compare", { query: {} }]);
    });

    it("are listed with those still open first, and deleted only by who can", async () => {
        const all = [
            proposal({ id: "done", name: "Turret", status: "closed" }),
            // Its version says what it became
            proposal({
                id: "in",
                name: "Intake",
                status: "merged",
                mergedVersion: 1
            }),
            proposal()
        ];
        const versions = [{ number: 1, at: "2026-01-01T00:00:00Z" }];
        for (const canDelete of [false, true]) {
            const proposals = all.map((each) => ({ ...each, canDelete }));
            answer({ proposals: { proposals }, versions: { versions } });
            const { unmount } = renderWithProviders(
                <HistoryList
                    design={{
                        ...robot("one"),
                        documents: [],
                        canComment: true
                    }}
                />,
                client()
            );
            await screen.findByText("Climber");
            const names = screen.getAllByText(/^(Climber|Intake|Turret)$/);
            expect(names.map((each) => each.textContent)).toEqual([
                "Climber",
                "Turret"
            ]);
            await userEvent.click(screen.getAllByTitle("View options")[0]);
            await screen.findByText("View");
            expect(screen.queryByText("Delete workspace") !== null).toBe(
                canDelete
            );
            unmount();
        }
    });

    it("are brought up to main where nobody has changed them", async () => {
        mocks.apiPost.mockResolvedValue(undefined);
        show({ isBehind: true, isModeled: false });
        await userEvent.click(
            await screen.findByRole("button", { name: "Update" })
        );
        expect(mocks.apiPost).toHaveBeenCalledWith(
            "/designs/idea/proposal/update"
        );
    });

    it("are switched between and made from the navbar", async () => {
        const design: DesignOut = {
            ...robot("idea", { name: "Climber" }),
            documents: [document],
            canComment: true,
            version: 1,
            proposal: proposal()
        };
        answer({ proposals: { proposals: [proposal()] } });
        mocks.apiPost.mockResolvedValue({ id: "new", url: "" });
        renderWithProviders(
            <ModalsProvider>
                <WorkspaceMenu design={design} />
            </ModalsProvider>,
            client()
        );
        const goesTo = (designId: string) =>
            expect(mocks.navigate).toHaveBeenLastCalledWith({
                to: "/aster/$designId",
                params: { designId }
            });
        const open = () =>
            userEvent.click(screen.getByRole("button", { name: "Climber" }));
        await open();
        await userEvent.click(
            await screen.findByRole("menuitem", { name: "Main" })
        );
        goesTo("one");
        await open();
        await userEvent.click(
            await screen.findByRole("menuitem", { name: "New workspace" })
        );
        await userEvent.type(await screen.findByLabelText("Name"), "Intake");
        await userEvent.click(screen.getByRole("button", { name: "Create" }));
        expect(mocks.apiPost).toHaveBeenCalledWith("/designs/one/proposals", {
            body: { name: "Intake" }
        });
        await vi.waitFor(() => goesTo("new"));
    });

    it("are opened from the comment that asked for them", async () => {
        answer({
            scene: platesAt({ Rail: ["a", 0] }),
            comments: {
                comments: [
                    comment({ file: "a.json", parts: [], type: "proposal" })
                ]
            },
            proposals: {
                proposals: [
                    proposal({ commentId: "one" }),
                    proposal({ id: "other", name: "Turret" })
                ]
            }
        });
        const design: DesignOut = {
            ...robot("one"),
            documents: [document],
            canComment: true
        };
        renderWithProviders(
            <HostedRobot design={design} link={undefined} />,
            client()
        );
        await userEvent.click(
            await screen.findByRole("button", { name: "Comments" })
        );
        await userEvent.click(await screen.findByText("Thicker"));
        await userEvent.click(await screen.findByText("Climber"));
        expect(screen.queryByText("Turret")).toBeNull();
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: "/aster/$designId",
            params: { designId: "idea" }
        });
    });
});

describe("a robot's sizes", () => {
    const sized = (value: number): AssemblyScene => ({
        ...platesAt({ Rail: ["a", 0] }),
        sizes: [
            { id: "a.json reach", name: "reach", value, unit: "in", sets: [] }
        ]
    });
    const reportOf = (...messages: string[]) => ({
        findings: messages.map((message) => ({
            check: "clash",
            severity: "error",
            parts: [message],
            message
        })),
        guidance: [],
        accepted: []
    });
    const saved = {
        file: "a.json",
        name: "Robot",
        scene: "scene",
        report: "report"
    };
    const built = {
        manifest: {
            documents: [{ ...saved, scene: "longer", report: "worse" }]
        },
        source: {},
        files: new Map<string, Uint8Array>(
            Object.entries({
                longer: sized(12),
                worse: reportOf("It's loose", "It hits")
            }).map(([name, value]) => [name, gzipSync(JSON.stringify(value))])
        )
    };
    const button = (name: string) => screen.findByRole("button", { name });
    const tryLonger = async (says: RegExp, over: Partial<DesignOut> = {}) => {
        const answers: Record<string, unknown> = {
            scene: sized(10),
            report: reportOf("It's loose"),
            comments: { comments: [] }
        };
        mocks.apiGet.mockImplementation((path) => {
            const last = path.split("/").at(-1)!;
            return last in answers
                ? Promise.resolve(answers[last])
                : new Promise(() => undefined);
        });
        mocks.apiGetGzipped.mockRejectedValue(new Error("Dropped"));
        const design: DesignOut = {
            ...robot("one"),
            documents: [saved],
            canComment: true,
            version: 3,
            manage: {},
            ...over
        };
        renderWithProviders(
            <HostedRobot design={design} link={undefined} view="sizes" />,
            client()
        );
        const input = await screen.findByDisplayValue("10");
        await userEvent.clear(input);
        await userEvent.type(input, "12");
        await userEvent.click(await button("Try it"));
        await screen.findByText(says);
        expect(mocks.resizeRobot).toHaveBeenCalledWith("one", 3, {
            "a.json reach": 12
        });
        expect(mocks.uploadRobot).not.toHaveBeenCalled();
    };
    const ONE_PROBLEM = /It causes 1 new problem\./;

    it("are saved only once someone has seen what they cause", async () => {
        mocks.resizeRobot.mockResolvedValue(built);
        mocks.uploadRobot.mockResolvedValue({ version: 4 });
        await tryLonger(ONE_PROBLEM);
        screen.getByText("12 in");
        await userEvent.click(await button("Save"));
        expect(mocks.uploadRobot).toHaveBeenCalledWith(
            built,
            { query: { robot: "one" } },
            { note: "Reach: 10 in to 12 in", base: 3 }
        );
    });

    it("are left for an AI, with what they cause, where a team protects its robots", async () => {
        mocks.resizeRobot.mockResolvedValue(built);
        mocks.apiPost.mockResolvedValue({ comments: [] });
        await tryLonger(ONE_PROBLEM, { isProtected: true });
        expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
        await userEvent.click(await button("Leave for AI"));
        expect(mocks.apiPost).toHaveBeenCalledWith("/designs/one/comments", {
            body: expect.objectContaining({
                type: "change",
                file: "a.json",
                text: expect.stringMatching(
                    /Reach: 10 in to 12 in[^]*1 new problem:\n- It hits$/
                ) as string
            }) as unknown
        });
        await screen.findByText("10 in");
    });

    it("can only be left for an AI where the robot can't be built with them", async () => {
        mocks.resizeRobot.mockResolvedValue({ reason: "It goes too far" });
        await tryLonger(/can't be built at that size\. It goes too far\./);
        expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
        screen.getByText("10 in");
        await userEvent.click(await button("Discard"));
        expect(screen.queryByText(/It goes too far/)).toBeNull();
    });
});

/** Plates by name, each a shape in a pack of its own, this far along. */
function platesAt(plates: Record<string, [string, number]>): AssemblyScene {
    const entries = Object.entries(plates);
    return {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: entries.map(([, [shape]], i) => ({
            name: `${shape} plate`,
            shape,
            massGrams: 453.59237,
            bounds: [
                [0, 0, 0],
                [1, 1, 1]
            ],
            packed: [i, 0]
        })),
        parts: entries.map(([id, [, x]], model) => ({
            id,
            entry: id,
            category: "plate",
            model,
            placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, x, 0, 0] }
        })),
        assemblies: [],
        folders: [],
        packs: entries.map(([, [shape]]) => shape)
    };
}

it("draws two versions as one, asking for each mesh once", () => {
    const { scene, tints, onlyBefore, onlyAfter } = compareScenes(
        platesAt({ Same: ["a", 0], Far: ["b", 1], Gone: ["c", 0] }),
        platesAt({ Same: ["a", 0], Far: ["b", 2], New: ["d", 0] }),
        (kind) => kind
    );
    expect(scene.packs).toEqual(["a", "b", "d", "c"]);
    const shapeOf = (id: string) => {
        const part = scene.parts.find((each) => each.id === id)!;
        const { shape, packed } = scene.models[part.model];
        expect(scene.packs![packed![0]]).toBe(shape);
        return [shape, part.placed.start![9]];
    };
    expect([...onlyBefore].map(shapeOf)).toEqual([
        ["b", 1],
        ["c", 0]
    ]);
    expect([...onlyAfter].map(shapeOf)).toEqual([
        ["b", 2],
        ["d", 0]
    ]);
    expect(tints.has("Same")).toBe(false);
    expect(tints.get("New")).toEqual({ color: "added", isFaint: false });
});

it("moves each version's parts by its own joints", () => {
    const sliding = (names: string[], up: number): AssemblyScene => {
        const scene = platesAt({ Arm: ["a", up] });
        const joint = names.length - 1;
        return {
            ...scene,
            poses: ["start", "Up"],
            parts: scene.parts.map((part) => ({
                ...part,
                place: {
                    joint,
                    at: {
                        origin: [0, 0, 0],
                        x: [1, 0, 0],
                        y: [0, 1, 0],
                        z: [0, 0, 1]
                    }
                }
            })),
            motion: {
                movers: names.map((id) => ({
                    id,
                    type: "slide",
                    units: "mm"
                })),
                joints: names.map((_, mover) => ({
                    mover,
                    origin: [0, 0, 0],
                    axis: [0, 0, 1]
                })),
                linkages: [],
                poses: { start: {}, Up: { Arm: up } }
            }
        };
    };
    const { scene } = compareScenes(
        sliding(["Arm"], 10),
        sliding(["Wrist", "Arm"], 30),
        (kind) => kind
    );
    const { position } = new Mechanism(scene.motion!).moveTo(
        scene.motion!.poses.Up
    );
    expect(
        scene.parts.map(({ id, place }) => [
            id,
            framesOf(place!, position)[0].origin[2]
        ])
    ).toEqual([
        ["Arm", 30],
        ["/Arm", 10]
    ]);
});

it("compares a robot with how it was when a comment was written", async () => {
    const scenes: Record<string, AssemblyScene> = {
        s1: platesAt({ Rail: ["a", 0], Old: ["b", 0] }),
        s2: platesAt({ Rail: ["a", 0], Middle: ["b", 5] }),
        s3: platesAt({ Rail: ["a", 0.0254] })
    };
    const document = (number: number) => ({
        file: "a.json",
        name: "Robot",
        scene: `s${number}`,
        report: "report"
    });
    const versions = [3, 2, 1].map((number) => ({
        number,
        at: "2026-01-01T00:00:00Z",
        note: number === 3 ? "Moved it to clear the arm" : undefined,
        document: document(number)
    }));
    const compared = (number: number) =>
        versions.find((each) => each.number === number);
    const at = "2026-01-01T00:00:00Z";
    const comments = [
        comment({
            file: "a.json",
            parts: [],
            messages: [{ by: "team", at, text: "It hits", version: 1 }]
        })
    ];
    mocks.apiGet.mockImplementation((path, options) => {
        const scene = scenes[path.split("/").at(-1)!];
        if (scene) return Promise.resolve(scene);
        if (path.endsWith("/versions")) return Promise.resolve({ versions });
        if (path.endsWith("/compare")) {
            const { from, to } = options!.query!;
            return Promise.resolve({
                from: compared(Number(from)),
                to: compared(Number(to))
            });
        }
        if (path.endsWith("/comments")) return Promise.resolve({ comments });
        return new Promise(() => undefined);
    });
    // One that never comes would hold up the packs of later tests
    mocks.apiGetGzipped.mockRejectedValue(new Error("Dropped"));
    const design: DesignOut = {
        ...robot("one"),
        documents: [document(3)],
        canComment: true,
        version: 3
    };
    const { unmount } = renderWithProviders(
        <HostedRobot design={design} link={undefined} />,
        client()
    );
    await userEvent.click(
        await screen.findByRole("button", { name: "Comments" })
    );
    await userEvent.click(await screen.findByText("It hits"));
    await userEvent.click(
        screen.getByRole("button", { name: "See changes since" })
    );
    expect(mocks.navigate).toHaveBeenCalledWith({
        to: "/aster/$designId",
        params: { designId: "one" },
        search: { link: undefined, compare: 1 }
    });
    unmount();
    renderWithProviders(
        <HostedRobot design={design} link={undefined} compare={1} />,
        client()
    );
    await screen.findByText("Moved it to clear the arm");
    screen.getByText("Old");
    expect(screen.queryByText("Middle")).toBeNull();
    screen.getByText("Moved 1.000 in");
    screen.getByText("1.00 lb");
    await userEvent.click(screen.getAllByRole("button")[0]);
    expect(mocks.back).toHaveBeenCalledOnce();
    cleanup();

    // One change after another, without going back to the list
    renderWithProviders(
        <HostedRobot design={design} link={undefined} compare={2} to={3} />,
        client()
    );
    await userEvent.click(
        await screen.findByRole("button", { name: "Older change" })
    );
    expect(mocks.apiGet).toHaveBeenCalledWith("/designs/one/compare", {
        query: { from: "1", to: "2" }
    });
});

it("connects an agent only once someone chooses to", async () => {
    mocks.apiPost.mockResolvedValue(undefined);
    const agent = { keyHash: `7f3a99c1${"0".repeat(56)}`, name: "Laptop" };
    renderWithProviders(<ConnectAgent agent={agent} />, client());
    screen.getByText("7F3A-99C1");
    expect(mocks.apiPost).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/agents", {
        body: { ...agent, canDownload: false }
    });
    await screen.findByText("Agent connected.");
});

it("sends an app that asked to sign in back with its person's answer", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    onTestFinished(() => void vi.unstubAllGlobals());
    const url = "https://claude.ai/api/mcp/auth_callback?code=1";
    mocks.apiPost.mockResolvedValue({ url });
    const query = new URLSearchParams({
        client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
        redirect_uri: "https://claude.ai/api/mcp/auth_callback"
    });
    const requestOf = () =>
        new URLSearchParams(allowPath(query.toString()).split("?")[1]).get(
            "request"
        )!;
    const request = requestOf();
    const { unmount } = renderWithProviders(
        <AllowAgent request={request} />,
        client()
    );
    screen.getByText("Connect Claude to Aster?");
    screen.getByText("You'll go back to claude.ai.");
    expect(mocks.apiPost).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/agents/sign-in", {
        body: { request, isAllowed: false }
    });
    await waitFor(() => expect(assign).toHaveBeenCalledWith(url));
    unmount();

    query.set("redirect_uri", "https://evil.example");
    renderWithProviders(<AllowAgent request={requestOf()} />, client());
    screen.getByText("This app can't connect to Aster.");
    expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
});

it("lets an agent download from Onshape only when an admin turns it on", async () => {
    mocks.apiPost.mockResolvedValue(undefined);
    const agent = { keyHash: "0".repeat(64), name: "Laptop" };
    const { unmount } = renderWithProviders(
        <ConnectAgent agent={agent} />,
        client()
    );
    expect(screen.queryByRole("checkbox")).toBeNull();
    unmount();
    renderWithProviders(
        <ConnectAgent agent={agent} />,
        client(true, AccessLevel.ADMIN)
    );
    await userEvent.click(
        screen.getByLabelText("Let it download parts from Onshape")
    );
    await userEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(mocks.apiPost).toHaveBeenCalledWith("/agents", {
        body: { ...agent, canDownload: true }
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

describe("articles", () => {
    it("have examples that open the model", () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={ARTICLES["arm-pivot"]!} />,
            client()
        );
        screen.getByRole("heading", { name: "Bolt a sprocket to the arm" });
        const { sections } = ARTICLES["arm-pivot"]!;
        expect(screen.getAllByTitle("Copy link")).toHaveLength(
            sections.length + 1
        );
        expect(
            screen
                .getAllByText("View on robot")
                .map((each) => each.closest("a")!.getAttribute("href"))
        ).toContainEqual(
            expect.stringMatching(/^\/aster\/citrus-2023\?assembly=Arm/)
        );
    });

    it("can ghost what's around a model drawn for one, which is on no robot", () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const { sections, ...rest } = ARTICLES.shafts!;
        const stub = sections
            .find(({ id }) => id === "rollers")!
            .ways!.flatMap(({ examples = [] }) => examples)
            .find(({ held }) => held)!;
        const article = {
            ...rest,
            sections: [
                { id: "rollers", title: "Rollers", text: [], examples: [stub] }
            ]
        };
        renderWithProviders(
            <ArticlePage topic="shafts" article={article} />,
            client()
        );
        expect(screen.getByLabelText("Real CAD")).toHaveProperty(
            "checked",
            true
        );
        screen.getByLabelText("Ghost");
        expect(screen.queryByText("View on robot")).toBeNull();
    });

    it("are listed by what they're about, or by what's searched for", async () => {
        const hits = [
            {
                topic: "2910-2025",
                article: "Spectre",
                section: "weight",
                title: "Weight, low"
            }
        ];
        mocks.apiGet.mockImplementation((path: string) =>
            path === "/articles/search"
                ? Promise.resolve({ hits })
                : new Promise(() => undefined)
        );
        renderWithProviders(<ArticleNav />, client());
        screen.getByText("Mechanisms");
        screen.getByText("Rigging an elevator");
        screen.getByText("Jack in the Bot - 2910");
        await userEvent.type(
            screen.getByPlaceholderText("Search the wiki"),
            "brass"
        );
        expect(screen.queryByText("Mechanisms")).toBeNull();
        await screen.findByText("Weight, low");
        expect(mocks.apiGet).toHaveBeenLastCalledWith("/articles/search", {
            query: { q: "brass" },
            cacheId: "visitor-0"
        });
    });

    it("of a team are its own to update and delete", async () => {
        const mine = {
            id: "ours",
            team: { program: Program.FRC, number: 10553, name: "Robo" },
            title: "Our intakes",
            intro: "What we do",
            shows: [],
            canDelete: true
        };
        mocks.apiGet.mockImplementation((path: string) =>
            path === "/articles"
                ? Promise.resolve({ articles: [], mine: [mine] })
                : new Promise(() => undefined)
        );
        const article = { ...ARTICLES["arm-pivot"]!, title: "Our intakes" };
        renderWithProviders(
            <ModalsProvider>
                <ArticleNav />
                <ArticlePage topic="ours" article={article} />
            </ModalsProvider>,
            client()
        );
        await screen.findByText(/10553/);
        expect(screen.getAllByText("Our intakes")).toHaveLength(2);
        await userEvent.click(screen.getByTitle("Article options"));
        await screen.findByText("Update from file");
        await userEvent.click(screen.getByText("Delete article"));
        await screen.findByText(
            "Our intakes will be deleted for your whole team."
        );
    });

    it("are commented on by admins, a section at a time", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        mocks.apiPost.mockResolvedValue({ comments: [] });
        const article = ARTICLES["arm-pivot"]!;
        const page = <ArticlePage topic="arm-pivot" article={article} />;
        const { unmount } = renderWithProviders(page, client());
        expect(screen.queryByText("Comments (0)")).toBeNull();
        unmount();

        renderWithProviders(page, client(true, AccessLevel.ADMIN));
        const [{ id, title }] = article.sections;
        const heading = screen.getByRole("heading", { name: title });
        fireEvent.click(within(heading.parentElement!).getByTitle("Comment"));
        await userEvent.type(
            screen.getByPlaceholderText("What do you want to change or ask?"),
            "Too long{Enter}"
        );
        expect(mocks.apiPost).toHaveBeenCalledWith(
            "/designs/articles/comments",
            {
                body: expect.objectContaining({
                    file: `arm-pivot#${id}`,
                    text: "Too long"
                })
            }
        );
    });

    it("are marked by admins, who see what changed since", async () => {
        const article = ARTICLES["arm-pivot"]!;
        const [{ id, title }] = article.sections;
        mocks.apiGet.mockImplementation((path) =>
            path === "/articles/reviews"
                ? Promise.resolve({
                      reviews: {
                          "arm-pivot": [
                              { id: "intro", mark: "red", isOwn: true },
                              {
                                  id,
                                  mark: "green",
                                  isOwn: true,
                                  since: "changed"
                              }
                          ]
                      }
                  })
                : new Promise(() => undefined)
        );
        mocks.apiPut.mockResolvedValue([
            { id: "intro", mark: "red", isOwn: true },
            { id, mark: "yellow", isOwn: true }
        ]);
        const page = <ArticlePage topic="arm-pivot" article={article} />;
        const { unmount } = renderWithProviders(page, client());
        expect(screen.queryByText("Whole article")).toBeNull();
        unmount();

        renderWithProviders(page, client(true, AccessLevel.ADMIN));
        await screen.findByText("1 to review");
        const heading = screen.getByRole("heading", { name: title });
        const button = (name: string) =>
            within(heading.parentElement!).getByRole("button", { name });
        await userEvent.click(button("Green, changed"));
        await screen.findByText("See changes");
        await userEvent.click(screen.getByText("Needs small changes"));
        expect(mocks.apiPut).toHaveBeenCalledWith("/articles/arm-pivot/mark", {
            body: { version: article.version, target: id, mark: "yellow" }
        });
        await waitFor(() => button("Yellow"));
        expect(screen.queryByText("1 to review")).toBeNull();
    });

    it("have the checks reviewed beside them, with those no article explains", async () => {
        const words = (message: string) => ({
            findings: [{ severity: "warning" as const, message }],
            limits: []
        });
        mocks.apiGet.mockImplementation((path) =>
            path === "/articles/reviews"
                ? Promise.resolve({
                      reviews: {
                          checks: [
                              { id: "single-screw" },
                              { id: "plate-rib", mark: "green", isOwn: true }
                          ]
                      }
                  })
                : new Promise(() => undefined)
        );
        mocks.apiPut.mockResolvedValue([
            { id: "single-screw", mark: "red", isOwn: true },
            { id: "plate-rib", mark: "green", isOwn: true }
        ]);
        renderWithProviders(
            <ChecksPage
                version={7}
                checks={[
                    {
                        id: "plate-rib",
                        article: "plates#ribs",
                        ...words("One rib holds a hole in [part].")
                    },
                    { id: "single-screw", ...words("[part] can turn.") }
                ]}
                guides={[]}
            />,
            client(true, AccessLevel.ADMIN)
        );
        await screen.findByText("1 to review");
        expect(screen.getByText("Plate rib")).toBeTruthy();
        await userEvent.click(screen.getByText("No wiki section (1)"));
        expect(screen.queryByText("Plate rib")).toBeNull();

        // One that's marked stays until something else is picked
        await userEvent.click(screen.getByText("To review"));
        await userEvent.click(screen.getByRole("button", { name: "Mark" }));
        await userEvent.click(await screen.findByText("Needs reworking"));
        expect(mocks.apiPut).toHaveBeenCalledWith("/articles/checks/mark", {
            body: { version: 7, target: "single-screw", mark: "red" }
        });
        await screen.findByRole("button", { name: "Red" });
        expect(screen.getByText("Single screw")).toBeTruthy();
    });

    it("say beside the marks that one wasn't saved, or that none were read", async () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        let reviews = Promise.reject<unknown>(new Error("Down"));
        mocks.apiGet.mockImplementation((path) =>
            path === "/articles/reviews"
                ? reviews
                : new Promise(() => undefined)
        );
        mocks.apiPut.mockRejectedValue(new Error("Down"));
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={ARTICLES["arm-pivot"]!} />,
            client(true, AccessLevel.ADMIN)
        );
        await screen.findByText("Failed to load marks.");
        reviews = Promise.resolve({
            reviews: { "arm-pivot": [{ id: "intro" }] }
        });
        await userEvent.click(screen.getByText("Retry"));
        await userEvent.click(await screen.findByText("Whole article"));
        await userEvent.click(await screen.findByText("Needs small changes"));
        await screen.findByText("Failed to save the mark.");
        expect(screen.queryByText("Failed to load marks.")).toBeNull();
    });

    it("keep a comment that isn't saved, and say so beside it", async () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        mocks.apiPost.mockRejectedValue(new Error("Down"));
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={ARTICLES["arm-pivot"]!} />,
            client(true, AccessLevel.ADMIN)
        );
        fireEvent.click(screen.getAllByTitle("Comment")[0]);
        const input = screen.getByPlaceholderText(
            "What do you want to change or ask?"
        );
        await userEvent.type(input, "Too long{Enter}");
        await screen.findByText("Failed to save the comment.");
        expect(input).toHaveProperty("value", "Too long");
        expect(screen.queryByText("No comments yet")).toBeNull();
    });

    it("keep a comment that isn't sent, and one started while another is", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const article = ARTICLES["arm-pivot"]!;
        const page = <ArticlePage topic="arm-pivot" article={article} />;
        const comment = (index: number) => {
            const name = article.sections[index].title;
            const heading = screen.getByRole("heading", { name });
            fireEvent.click(
                within(heading.parentElement!).getByTitle("Comment")
            );
        };
        const input = () =>
            screen.getByPlaceholderText("What do you want to change or ask?");
        const { unmount } = renderWithProviders(
            page,
            client(true, AccessLevel.ADMIN)
        );
        comment(0);
        fireEvent.change(input(), { target: { value: "Too long" } });
        unmount();

        renderWithProviders(page, client(true, AccessLevel.ADMIN));
        expect(input()).toHaveProperty("value", "Too long");
        let answer: (value: unknown) => void = () => undefined;
        mocks.apiPost.mockReturnValue(new Promise((done) => (answer = done)));
        fireEvent.keyDown(input(), { key: "Enter" });
        comment(1);
        fireEvent.change(input(), { target: { value: "Why?" } });
        await act(async () => {
            answer({ comments: [] });
            await Promise.resolve();
        });
        expect(input()).toHaveProperty("value", "Why?");
        comment(0);
        await waitFor(() => expect(input()).toHaveProperty("value", ""));
    });

    it("have words an admin selects to ask for them to go", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        mocks.apiPost.mockResolvedValue({ comments: [] });
        // jsdom lays nothing out
        Range.prototype.getBoundingClientRect = () => new DOMRect();
        const article = ARTICLES["arm-pivot"]!;
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client(true, AccessLevel.ADMIN)
        );
        const [{ id, title }] = article.sections;
        const heading = screen.getByRole("heading", { name: title });
        act(() => {
            document.getSelection()!.selectAllChildren(heading);
            document.dispatchEvent(new Event("selectionchange"));
        });
        fireEvent.click(await screen.findByText("Delete"));
        await waitFor(() =>
            expect(mocks.apiPost).toHaveBeenCalledWith(
                "/designs/articles/comments",
                {
                    body: {
                        file: `arm-pivot#${id}`,
                        quote: title,
                        text: "Delete this.",
                        type: "change",
                        parts: []
                    }
                }
            )
        );
    });

    it("can have a sentence held to delete it on a phone", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        mocks.apiPost.mockResolvedValue({ comments: [] });
        // jsdom lays nothing out
        Range.prototype.getClientRects = () =>
            [new DOMRect()] as unknown as DOMRectList;
        const touch = vi
            .spyOn(window, "matchMedia")
            .mockImplementation((query) => ({
                ...new EventTarget(),
                matches: query === "(pointer: coarse)",
                media: query,
                onchange: null,
                addListener: () => undefined,
                removeListener: () => undefined,
                addEventListener: () => undefined,
                removeEventListener: () => undefined,
                dispatchEvent: () => true
            }));
        onTestFinished(() => touch.mockRestore());
        const article = ARTICLES["arm-pivot"]!;
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client(true, AccessLevel.ADMIN)
        );
        const [{ id, title }] = article.sections;
        const heading = screen.getByRole("heading", { name: title });
        fireEvent.pointerDown(heading, { isPrimary: true });
        fireEvent.click(await screen.findByText("Delete"));
        await waitFor(() =>
            expect(mocks.apiPost).toHaveBeenCalledWith(
                "/designs/articles/comments",
                {
                    body: expect.objectContaining({
                        file: `arm-pivot#${id}`,
                        quote: title
                    })
                }
            )
        );
        expect(screen.queryByText("Copy")).toBeNull();
    });

    it("link a whole robot to its own article, and only from others", () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const [section] = ARTICLES["arm-pivot"]!.sections;
        const example = {
            title: "Spectre",
            text: "One arm does it all.",
            model: { robot: "2910-2025" }
        };
        const article = articleSchema.parse({
            ...ARTICLES["arm-pivot"]!,
            sections: [{ ...section, ways: undefined, examples: [example] }]
        });
        const { rerender } = renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client()
        );
        expect(
            screen.getByText("Read about Spectre").closest("a")!.href
        ).toMatch(/\/aster\/articles\/2910-2025$/);
        rerender(<ArticlePage topic="2910-2025" article={article} />);
        expect(screen.queryByText("Read about Spectre")).toBeNull();
    });

    it("show each way with its robots, and one of what a robot holds at a time", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        mocks.apiPost.mockResolvedValue({ comments: [] });
        const [section] = ARTICLES["arm-pivot"]!.sections;
        const example = {
            title: "Wide rollers",
            source: "FRC 1678, 2023",
            text: "They take both.",
            model: { robot: "citrus-2023", parts: ["Rollers"] },
            held: [
                { name: "Cone", parts: ["Cone"] },
                { name: "Cube", parts: ["Cube"] }
            ]
        };
        const way = { title: "Slapdown", goodFor: "Speed", costs: "Room." };
        const article = articleSchema.parse({
            ...ARTICLES["arm-pivot"]!,
            sections: [
                {
                    ...section,
                    examples: undefined,
                    ways: [{ ...way, examples: [example] }]
                }
            ]
        });
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client(true, AccessLevel.ADMIN)
        );
        screen.getByText("Pros");
        screen.getByText("Speed.");
        screen.getByText("FRC 1678, 2023");
        expect(screen.getByLabelText("Cone")).toHaveProperty("checked", true);
        await userEvent.click(screen.getByText("None"));
        expect(screen.getByLabelText("Cone")).toHaveProperty("checked", false);

        const comment = (title: string) => {
            const heading = screen.getByRole("heading", { name: title });
            fireEvent.click(
                within(heading.parentElement!).getByTitle("Comment")
            );
            const input = screen.getByPlaceholderText(
                "What do you want to change or ask?"
            );
            fireEvent.change(input, { target: { value: "More" } });
            fireEvent.keyDown(input, { key: "Enter" });
        };
        const sent = (body: object) =>
            waitFor(() =>
                expect(mocks.apiPost).toHaveBeenLastCalledWith(
                    "/designs/articles/comments",
                    { body: expect.objectContaining(body) }
                )
            );
        comment("Wide rollers");
        await sent({ file: `arm-pivot#${section.id}`, quote: "Wide rollers" });
        comment(article.title);
        await sent({ file: "arm-pivot#intro", quote: undefined });
    });

    it("show what a component is where a section first names it, but not in a link", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const [section] = ARTICLES["arm-pivot"]!.sections;
        const article = articleSchema.parse({
            ...ARTICLES["arm-pivot"]!,
            intro: "An arm.",
            links: [],
            sections: [
                {
                    id: section.id,
                    title: "Threads",
                    text: [
                        "See [rivet nuts](/aster/articles/frames). Rivet nuts hold well.",
                        "A rivet nut spins once stripped."
                    ]
                }
            ]
        });
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client(true, AccessLevel.USER)
        );
        screen.getByRole("link", { name: "rivet nuts" });
        expect(screen.getByText(/spins once stripped/).textContent).toBe(
            "A rivet nut spins once stripped."
        );
        await userEvent.hover(screen.getByText("Rivet nuts"));
        await screen.findByText(/something to thread into/);
    });

    it("show what a component is in Claude's replies, by any of its names", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const reply = "Note the long bolt. It bolts to the arm.";
        renderWithProviders(
            <p>
                <WordsWithCards>{reply}</WordsWithCards>
            </p>,
            client(true, AccessLevel.USER)
        );
        expect(screen.getByText(/^Note the/).textContent).toBe(reply);
        await userEvent.hover(screen.getByText("bolt"));
        await screen.findByText(/^Clamps parts together/);
    });

    it("take a white PVC pipe for coral, not for a robot's pipe", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        renderWithProviders(
            <p>
                <WordsWithCards>Coral is a white PVC pipe.</WordsWithCards>
            </p>,
            client(true, AccessLevel.USER)
        );
        expect(screen.getByText(/is a white PVC pipe/)).toBeTruthy();
        await userEvent.hover(screen.getByText("Coral"));
        await screen.findByText(/^2025's game piece/);
    });

    it("color the words for what an example picks out, which point at it", async () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const [section] = ARTICLES["arm-pivot"]!.sections;
        const example = {
            title: "A stage",
            text: "The blue belt turns the pulleys.",
            model: { robot: "citrus-2023", parts: ["Belt", "Pulley"] },
            labels: [
                { name: "Belt", parts: ["Belt"] },
                { name: "Driven", names: ["pulley"], parts: ["Pulley"] }
            ]
        };
        const article = articleSchema.parse({
            ...ARTICLES["arm-pivot"]!,
            sections: [
                {
                    id: section.id,
                    title: "One",
                    text: ["Some words."],
                    examples: [example]
                }
            ]
        });
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client()
        );
        const words = screen.getByText("pulleys");
        expect(words.style.color).not.toBe(
            screen.getByText("belt").style.color
        );
        await userEvent.click(words);
        expect(screen.getByText("pulleys")).toBe(words);
    });

    it("draw a plate a step at a time, but only once it's played", async () => {
        const plates = ARTICLES.plates!;
        const drawn = { title: "By step", text: "A plate.", drawing: "plate" };
        const article = articleSchema.parse({
            ...plates,
            sections: [{ ...plates.sections[0], examples: [drawn] }]
        });
        renderWithProviders(<ArticlePage topic="plates" article={article} />);
        const drawing = screen.getByText(/^5\. /).parentElement!;
        await userEvent.click(within(drawing).getAllByRole("button")[0]);
        expect(within(drawing).queryByText(/^1\. /)).not.toBeNull();
    });

    it("warn in an alert with a title, and frame an example to copy or avoid", () => {
        mocks.apiGet.mockReturnValue(new Promise(() => undefined));
        const [section] = ARTICLES["arm-pivot"]!.sections;
        const example = { title: "Round", text: "One arc.", verdict: "maybe" };
        const article = articleSchema.parse({
            ...ARTICLES["arm-pivot"]!,
            sections: [
                {
                    ...section,
                    alerts: [
                        { severity: "error", title: "Dips", text: "They bend." }
                    ],
                    examples: [example]
                }
            ]
        });
        renderWithProviders(
            <ArticlePage topic="arm-pivot" article={article} />,
            client()
        );
        within(screen.getByRole("alert")).getByText("Dips");
        screen.getByText("Maybe");
    });

    it("can be on a robot marked as a past one when it's made", async () => {
        mocks.apiPost.mockResolvedValue({ id: "new", uploadKey: "key" });
        renderWithProviders(<NewRobotForm teams={[TEAM]} />, client());
        await userEvent.type(screen.getByLabelText("Name"), "Lockdown");
        await userEvent.click(screen.getByLabelText(/Past robot/));
        const season = screen.getByLabelText("Season");
        await userEvent.clear(season);
        await userEvent.type(season, "2024");
        await userEvent.click(screen.getByRole("button", { name: "Create" }));
        expect(mocks.apiPost).toHaveBeenCalledWith("/designs", {
            body: {
                teamId: TEAM.id,
                name: "Lockdown",
                record: { season: 2024 }
            }
        });
        expect(mocks.openUploadKey).not.toHaveBeenCalled();
    });
});
