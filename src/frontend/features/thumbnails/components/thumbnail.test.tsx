import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import {
    PartFileKind,
    RENDERER_VERSION
} from "@backend/features/generated-parts/render-contract";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { AccessLevel } from "@backend/features/auth/access-level";
import {
    createTestQueryClient,
    renderWithProviders
} from "../../../../__test_utils__/render";
import { loadImage } from "../../../lib/api-client";
import { ImageLoadError } from "../../../lib/errors";
import { accessDataQueryKey } from "../../../lib/query-keys";
import { renderMissing } from "../../generated-parts/renderer";
import { CardThumbnail, PreviewImageCard } from "./thumbnail";

vi.mock("../../../lib/api-client", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    apiPost: vi.fn(),
    loadImage: vi.fn()
}));

vi.mock("../../generated-parts/renderer", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    renderMissing: vi.fn()
}));

vi.mock("../../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryId: () => DEFAULT_LIBRARY
}));

const STORED_URL = "/api/thumbnail/300x300/el?v=mv";

/** Signed out, as the server answers. */
function signedOutClient() {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(accessDataQueryKey(DEFAULT_LIBRARY), {
        maxAccessLevel: AccessLevel.USER,
        signedIn: false,
        seenHints: []
    });
    return queryClient;
}

function renderSignedOut(isGenerated: boolean) {
    const queryClient = signedOutClient();
    renderWithProviders(
        <PreviewImageCard
            path={{
                documentId: "lib",
                instanceType: "v",
                instanceId: "ver",
                elementId: "el"
            }}
            configurationKey="size=10_32"
            selection={{ size: "10_32" }}
            microversionId="mv"
            insertableId="ins"
            isGenerated={isGenerated}
            largeThumbnailUrl={STORED_URL}
        />,
        queryClient
    );
}

beforeEach(() => {
    // jsdom has none.
    URL.createObjectURL = vi.fn(() => "blob:rendered");
    vi.mocked(loadImage).mockImplementation((url) =>
        url === STORED_URL
            ? Promise.resolve(url)
            : Promise.reject(new ImageLoadError(404))
    );
    vi.mocked(renderMissing).mockResolvedValue({
        [PartFileKind.LARGE]: new Uint8Array([1, 2, 3]),
        [PartFileKind.SMALL]: new Uint8Array([4, 5, 6])
    });
});

afterEach(() => {
    cleanup();
    vi.mocked(loadImage).mockReset();
    vi.mocked(renderMissing).mockReset();
});

describe("PreviewImageCard signed out", () => {
    it("renders a generated part's configuration in the browser", async () => {
        renderSignedOut(true);

        await waitFor(() =>
            expect(screen.getByRole("img").getAttribute("src")).toBe(
                "blob:rendered"
            )
        );
        expect(renderMissing).toHaveBeenCalledWith("ins", { size: "10_32" });
    });

    it("shows the stored thumbnail for a part Onshape renders", async () => {
        renderSignedOut(false);

        await waitFor(() =>
            expect(screen.getByRole("img").getAttribute("src")).toBe(STORED_URL)
        );
        expect(renderMissing).not.toHaveBeenCalled();
    });
});

describe("CardThumbnail", () => {
    const generated = {
        elementId: "el",
        microversionId: "mv",
        isGenerated: true,
        renderSource: { insertableId: "ins", selection: {}, isGenerated: true }
    };

    it("renders a generated part's missing default in the browser", async () => {
        renderWithProviders(
            <CardThumbnail
                smallThumbnailUrl={`/api/thumbnail/70x40/el?v=mv&r=${RENDERER_VERSION}`}
                target={{ ...generated, configurationKey: "" }}
            />,
            signedOutClient()
        );

        await waitFor(() =>
            expect(screen.getByRole("img").getAttribute("src")).toBe(
                "blob:rendered"
            )
        );
        expect(renderMissing).toHaveBeenCalledWith("ins", {});
    });

    it("asks for a generated part's configuration by its renderer", async () => {
        renderWithProviders(
            <CardThumbnail
                smallThumbnailUrl={STORED_URL}
                target={{
                    ...generated,
                    configurationKey: "size=10_32",
                    renderSource: undefined
                }}
            />,
            signedOutClient()
        );

        await waitFor(() =>
            expect(loadImage).toHaveBeenCalledWith(
                expect.stringContaining(`r=${RENDERER_VERSION}`),
                expect.anything()
            )
        );
    });
});
