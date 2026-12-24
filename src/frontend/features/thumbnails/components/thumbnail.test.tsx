import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
import {
    accessDataQueryKey,
    storedThumbnailQueryKey
} from "../../../lib/query-keys";
import { loadMesh, renderMissing } from "../../generated-parts/renderer";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh";
import type { PartViewerProps } from "../../generated-parts/components/part-viewer";
import { usePartStatus } from "../../generated-parts/queries";
import { UnbuildableError } from "../../generated-parts/worker-client";
import { CardThumbnail, PreviewImageCard } from "./thumbnail";

vi.mock("../../../lib/api-client", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    apiPost: vi.fn(),
    loadImage: vi.fn()
}));

vi.mock("../../generated-parts/renderer", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    renderMissing: vi.fn(),
    loadMesh: vi.fn()
}));

// jsdom has no WebGL; the viewer stands in as the model it would draw.
vi.mock("../../generated-parts/components/part-viewer", () => ({
    default: (props: PartViewerProps) => (
        <div data-testid="part-model">{props.mesh.status?.message}</div>
    )
}));

const MESH: PageMesh = {
    primitives: [{ color: [1, 1, 1], positions: "", normals: "", indices: "" }],
    edges: "",
    mateConnectors: [],
    bounds: [
        [0, 0, 0],
        [1, 1, 1]
    ],
    metallic: 0
};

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

/** The card with what its feature says, as the insert menu gives it. */
function Preview({ isGenerated }: { isGenerated: boolean }) {
    const { status } = usePartStatus(
        isGenerated
            ? {
                  insertableId: "ins",
                  microversionId: "mv",
                  configurationKey: "size=10_32",
                  selection: { size: "10_32" }
              }
            : undefined
    );
    return (
        <PreviewImageCard
            status={status}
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
        />
    );
}

function renderSignedOut(isGenerated: boolean) {
    renderWithProviders(
        <Preview isGenerated={isGenerated} />,
        signedOutClient()
    );
}

const ERROR = "Bore cuts into the teeth, shrink it or add teeth.";

/** As the renderer answers for a configuration its feature refuses. */
function refuse(mesh: PageMesh) {
    vi.mocked(loadMesh).mockResolvedValue(mesh);
    vi.mocked(renderMissing).mockRejectedValue(
        new UnbuildableError("pulley: refused", mesh)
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
    vi.mocked(loadMesh).mockRejectedValue(new Error("No mesh"));
});

afterEach(() => {
    cleanup();
    vi.mocked(loadImage).mockReset();
    vi.mocked(renderMissing).mockReset();
    vi.mocked(loadMesh).mockReset();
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

    it("shows a generated part's model once it loads", async () => {
        vi.mocked(loadMesh).mockResolvedValue(MESH);
        renderSignedOut(true);

        expect(await screen.findByTestId("part-model")).toBeDefined();
        expect(loadMesh).toHaveBeenCalledWith(
            "ins",
            { size: "10_32" },
            expect.anything()
        );
    });

    it("keeps the thumbnail when the model fails to load", async () => {
        renderSignedOut(true);

        await waitFor(() =>
            expect(screen.getByRole("img").getAttribute("src")).toBe(
                "blob:rendered"
            )
        );
        expect(screen.queryByTestId("part-model")).toBeNull();
    });

    it("shows a refused configuration's error over a model of what's wrong", async () => {
        const highlights = { primitives: MESH.primitives, lines: [] };
        refuse({
            ...MESH,
            primitives: [],
            highlights,
            status: { type: "ERROR", message: ERROR, parameters: [] }
        });
        renderSignedOut(true);

        const model = await screen.findByTestId("part-model");
        expect(model.textContent).toBe(ERROR);
        expect(screen.getAllByText(ERROR)).toHaveLength(2);
        expect(screen.queryByText("Part failed to regenerate.")).toBeNull();
    });

    it("shows a refused configuration's error with no model, when there's nothing to draw", async () => {
        refuse({
            ...MESH,
            primitives: [],
            status: { type: "ERROR", message: ERROR, parameters: [] }
        });
        renderSignedOut(true);

        expect(await screen.findByText(ERROR)).toBeDefined();
        expect(screen.queryByTestId("part-model")).toBeNull();
        expect(screen.queryByRole("img")).toBeNull();
    });

    it("shows a built part's warning", async () => {
        vi.mocked(loadMesh).mockResolvedValue({
            ...MESH,
            status: { type: "WARNING", message: "Thin wall.", parameters: [] }
        });
        renderSignedOut(true);

        expect(await screen.findByTestId("part-model")).toBeDefined();
        expect(screen.getAllByText("Thin wall.")).toHaveLength(2);
    });

    it("says a configuration that breaks failed to regenerate", async () => {
        vi.mocked(renderMissing).mockRejectedValue(
            new UnbuildableError("pulley: broke")
        );
        renderSignedOut(true);

        expect(
            await screen.findByText("Part failed to regenerate.")
        ).toBeDefined();
    });

    it("shows the stored thumbnail for a part Onshape renders", async () => {
        renderSignedOut(false);

        await waitFor(() =>
            expect(screen.getByRole("img").getAttribute("src")).toBe(STORED_URL)
        );
        expect(renderMissing).not.toHaveBeenCalled();
        expect(loadMesh).not.toHaveBeenCalled();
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

    it("waits on a configuration with a spinner, not the default's picture", async () => {
        const configured = (configurationKey: string) => (
            <CardThumbnail
                smallThumbnailUrl={STORED_URL}
                target={{
                    ...generated,
                    configurationKey,
                    renderSource: undefined
                }}
            />
        );
        let miss: () => void = () => undefined;
        vi.mocked(loadImage).mockImplementation((url) => {
            if (url === STORED_URL || url.includes("10_32")) {
                return Promise.resolve(url);
            }
            return new Promise((_, reject) => {
                miss = () => reject(new ImageLoadError(404));
            });
        });
        const { rerender } = renderWithProviders(
            configured("size=8_32"),
            signedOutClient()
        );

        await waitFor(() => expect(loadImage).toHaveBeenCalled());
        expect(screen.queryByRole("img")).toBeNull();
        expect(loadImage).not.toHaveBeenCalledWith(
            STORED_URL,
            expect.anything()
        );

        // A configuration switched in place keeps the last picture until it misses.
        rerender(configured("size=10_32"));
        const src = () => screen.getByRole("img").getAttribute("src");
        await waitFor(() => expect(src()).toContain("10_32"));
        rerender(configured("size=6_32"));
        expect(src()).toContain("10_32");
        await waitFor(
            () => {
                miss();
                expect(src()).toBe(STORED_URL);
            },
            { timeout: 5000 }
        );
    });

    it("keeps its picture when asking for it again fails", async () => {
        const { queryClient } = renderWithProviders(
            <CardThumbnail smallThumbnailUrl={STORED_URL} />,
            signedOutClient()
        );
        await screen.findByRole("img");

        vi.mocked(loadImage).mockRejectedValue(new ImageLoadError(503));
        await act(() => queryClient.invalidateQueries());
        await waitFor(
            () =>
                expect(
                    queryClient
                        .getQueryCache()
                        .find({ queryKey: storedThumbnailQueryKey(STORED_URL) })
                        ?.state.status
                ).toBe("error"),
            { timeout: 5000 }
        );
        expect(screen.getByRole("img").getAttribute("src")).toBe(STORED_URL);
    });

    it("goes from a spinner to a generated part's model in its hover, or to its thumbnail if that fails", async () => {
        let settle: { resolve: () => void; reject: () => void } | undefined;
        vi.mocked(loadMesh).mockImplementation(
            () =>
                new Promise((resolve, reject) => {
                    settle = {
                        resolve: () => resolve(MESH),
                        reject: () => reject(new Error("No mesh"))
                    };
                })
        );
        const user = userEvent.setup();
        const hovered = (id: string) => (
            <CardThumbnail
                key={id}
                largeThumbnailUrl={STORED_URL}
                target={{
                    ...generated,
                    configurationKey: "",
                    renderSource: {
                        ...generated.renderSource,
                        insertableId: id
                    }
                }}
                trigger={<span>{id}</span>}
            />
        );
        const { rerender } = renderWithProviders(
            hovered("builds"),
            signedOutClient()
        );
        await user.hover(screen.getByText("builds"));
        await waitFor(() => expect(settle).toBeDefined());
        expect(screen.queryByRole("img")).toBeNull();
        expect(loadImage).not.toHaveBeenCalled();
        act(() => settle?.resolve());
        expect(await screen.findByTestId("part-model")).toBeDefined();

        settle = undefined;
        rerender(hovered("fails"));
        await user.hover(screen.getByText("fails"));
        await waitFor(() => expect(settle).toBeDefined());
        act(() => settle?.reject());
        expect((await screen.findByRole("img")).getAttribute("src")).toBe(
            STORED_URL
        );
    });

    it("shows a search hit's model in its hover", async () => {
        vi.mocked(loadMesh).mockResolvedValue(MESH);
        const user = userEvent.setup();
        renderWithProviders(
            <CardThumbnail
                smallThumbnailUrl={STORED_URL}
                target={{
                    ...generated,
                    configurationKey: "size=10_32",
                    renderSource: undefined,
                    model: { insertableId: "ins", selection: { size: "10_32" } }
                }}
            />,
            signedOutClient()
        );

        // The default's picture, once the hit's own has missed.
        await user.hover(
            await screen.findByRole("img", undefined, { timeout: 5000 })
        );

        expect(await screen.findByTestId("part-model")).toBeDefined();
        expect(loadMesh).toHaveBeenCalledWith(
            "ins",
            { size: "10_32" },
            expect.anything()
        );
    });
});
