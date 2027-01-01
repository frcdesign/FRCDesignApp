import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType } from "react";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../__test_utils__/render";
import { useOnshapeLaunch } from "../../lib/onshape-params";
import { apiPost } from "../../lib/api-client";
import { Route as FrcShaperRoute } from "./frcshaper";
import { Hint } from "@backend/features/hints/contract";
import { Route as AboutAsterRoute } from "./aster";
// Loaded here, so that the page's own lazy import is quick.
import "../../features/aster/components/wiki-examples";
import { Route as AutoAssemblyRoute } from "./auto-assembly";
import { Route as MassAnalysisRoute } from "./mass-analysis";
import { Route as VersionManagerRoute } from "./version-manager";

vi.mock("../../features/auth/access-level", () => ({
    useNeedsSignIn: () => false,
    useIsSignedIn: () => true,
    useAccessData: () => ({ seenHints: [], signedIn: true, isPending: false })
}));
vi.mock("../../lib/api-client", () => ({
    apiPost: vi.fn(() => Promise.resolve({})),
    // Its robots' pictures stay on their way
    apiGet: vi.fn(() => new Promise(() => undefined))
}));

const PAGES: [string, ComponentType][] = [
    ["Auto Assembly", AutoAssemblyRoute.options.component as ComponentType],
    ["Mass Analysis", MassAnalysisRoute.options.component as ComponentType],
    ["Version Manager", VersionManagerRoute.options.component as ComponentType]
];

beforeEach(() => {
    useOnshapeLaunch.setState({}, true);
});

describe("a utility page without what it acts on", () => {
    it.each(PAGES)("says %s needs Onshape, standalone", (name, Page) => {
        renderWithProviders(<Page />);

        expect(screen.getByText(`${name} is not available`)).toBeTruthy();
    });

    it.each(PAGES.slice(0, 2))(
        "says %s needs an assembly, in a Part Studio",
        (name, Page) => {
            useOnshapeLaunch.setState({
                documentId: "d",
                instanceType: "w",
                instanceId: "w",
                elementId: "e",
                elementType: ElementType.PART_STUDIO
            });
            renderWithProviders(<Page />);

            expect(screen.getByText(/^Open an assembly/)).toBeTruthy();
            expect(screen.queryByText(`${name} is not available`)).toBeNull();
        }
    );
});

describe("FRCShaper", () => {
    const Page = FrcShaperRoute.options.component as ComponentType;

    const post = (source: MessageEventSource | null) => {
        window.dispatchEvent(
            new MessageEvent("message", {
                data: "frcshaper-store-click",
                source
            })
        );
    };

    it("records a click on its page's store button", () => {
        vi.mocked(apiPost).mockClear();
        renderWithProviders(<Page />);
        const frame = screen.getByTitle<HTMLIFrameElement>("FRCShaper");

        post(frame.contentWindow);

        expect(
            vi
                .mocked(apiPost)
                .mock.calls.filter(([path]) => path === "/frcshaper/click")
        ).toHaveLength(1);
    });

    it("ignores the same message from anywhere else", () => {
        vi.mocked(apiPost).mockClear();
        renderWithProviders(<Page />);

        post(window);

        expect(apiPost).not.toHaveBeenCalledWith("/frcshaper/click");
    });

    it("clears its dot once opened", () => {
        vi.mocked(apiPost).mockClear();
        renderWithProviders(<Page />);

        expect(apiPost).toHaveBeenCalledWith("/seen-hints", {
            body: { hint: Hint.OPENED_FRCSHAPER }
        });
    });
});

describe("Aster's page", () => {
    it("clears its dot once opened, and opens Aster in a tab of its own", async () => {
        vi.mocked(apiPost).mockClear();
        const open = vi.spyOn(window, "open").mockReturnValue(null);
        const Page = AboutAsterRoute.options.component as ComponentType;
        renderWithProviders(<Page />);

        expect(apiPost).toHaveBeenCalledWith("/seen-hints", {
            body: { hint: Hint.OPENED_ASTER }
        });
        await userEvent.click(
            screen.getAllByRole("button", { name: "Open Aster" })[0]
        );
        expect(open).toHaveBeenCalledWith("/aster", "_blank");
        open.mockRestore();
    });

    it("shows two of the wiki's examples, and answers a question", async () => {
        const Page = AboutAsterRoute.options.component as ComponentType;
        renderWithProviders(<Page />);

        // One for each section it names, so neither was renamed away.
        expect(
            await screen.findAllByRole("link", { name: "View on robot" })
        ).toHaveLength(2);

        await userEvent.click(screen.getByText("What does it cost?"));
        expect(
            screen.getByRole("button", {
                name: "What does it cost?",
                expanded: true
            })
        ).toBeDefined();
    });
});
