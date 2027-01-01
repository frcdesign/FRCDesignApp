import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { Notifications, notifications } from "@mantine/notifications";
import userEvent from "@testing-library/user-event";
import { UseSource } from "@backend/features/analytics/usage";
import { CadHost } from "@backend/features/cad/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import {
    base64,
    encodePng,
    pngSize,
    pngUrl
} from "../../../../fs/src/util/png.ts";
import { renderWithProviders } from "../../../__test_utils__/render";
import { useCadLaunch } from "../../lib/cad-host";
import { QuickInsertButton } from "../insert/components/quick-insert-button";
import { CadProblem, type CadAnswer, type CadMessage } from "./bridge";
import { SendToAsterButton } from "./components/send-to-aster-button";
import { cadDecals, type FusionDecal, SolidworksMapping } from "./decals";
import { onlyGenerated } from "./library";

const { apiGet, apiPost, apiPutFile, renderMissing } = vi.hoisted(() => ({
    apiGet: vi.fn(),
    apiPost: vi.fn(),
    apiPutFile: vi.fn(),
    renderMissing: vi.fn()
}));
vi.mock("../../lib/api-client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../lib/api-client")>()),
    apiGet,
    apiPost,
    apiPutFile
}));
vi.mock("../../lib/library", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useLibraryId: () => "frc-design-lib"
}));
vi.mock("../generated-parts/renderer", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../generated-parts/renderer")>()),
    renderMissing
}));

const INSTALL_ID = "7f9c24e8-3b12-4d1f-9a56-0c8d2f1b6e3a";
const BEARING: InsertableOut = {
    id: "bearing",
    elementId: "el",
    groupId: "group",
    documentId: "doc",
    versionId: "ver",
    path: {
        documentId: "doc",
        instanceType: "v",
        instanceId: "ver",
        elementId: "el"
    },
    name: "Bearing",
    microversionId: "mv",
    isVisible: true,
    supportsFasten: true,
    elementType: ElementType.PART_STUDIO,
    isConfigurable: false,
    isGenerated: true,
    vendors: []
};

/** Longer than one message holds. */
const STEP = "ISO-10303-21;" + "x".repeat(600_000);

interface Corner {
    at: number[];
    normal: number[];
    uv: number[];
}

const floats = (values: number[]) =>
    base64(new Uint8Array(new Float32Array(values).buffer));

function meshOf(triangles: Corner[][], width: number, height: number) {
    const corners = triangles.flat();
    const image = { width, height, rgba: new Uint8Array(width * height * 4) };
    return {
        decals: [
            {
                image: pngUrl(encodePng(image)),
                positions: floats(corners.flatMap(({ at }) => at)),
                normals: floats(corners.flatMap(({ normal }) => normal)),
                uvs: floats(corners.flatMap(({ uv }) => uv))
            }
        ]
    } as unknown as PageMesh;
}

/** The part of an image from `left` across, 40 mm by 20 mm, facing down with its top toward +x. */
function flatMesh(left = 0) {
    const corner = (u: number, v: number): Corner => ({
        at: [0.1 + 0.02 * v, 0.04 * u, 0.005],
        normal: [0, 0, -1],
        uv: [u, v]
    });
    const triangles = [
        [corner(left, 0), corner(1, 0), corner(1, 1)],
        [corner(left, 0), corner(1, 1), corner(left, 1)]
    ];
    return meshOf(triangles, 40, 20);
}

/** A quarter of a 30 mm cylinder along z, 10 mm tall. */
function roundMesh() {
    const corner = (u: number, v: number): Corner => {
        const angle = (u * Math.PI) / 2;
        const normal = [Math.cos(angle), Math.sin(angle), 0];
        return {
            at: [0.03 * normal[0], 0.03 * normal[1], 0.01 * v],
            normal,
            uv: [u, v]
        };
    };
    const strips = [0, 0.25, 0.5, 0.75].flatMap((u) => [
        [corner(u, 0), corner(u + 0.25, 0), corner(u + 0.25, 1)],
        [corner(u, 0), corner(u + 0.25, 1), corner(u, 1)]
    ]);
    return meshOf(strips, 47, 10);
}

type Reply = (id: string) => CadAnswer;

/** Fusion's end of the bridge, which answers once a part's whole file is there. */
function fakeFusion(reply: Reply) {
    const received = {
        step: "",
        decals: "",
        insert: undefined as CadMessage | undefined
    };
    let left = 0;
    window.adsk = {
        fusionSendData: (_action, data) => {
            const message = JSON.parse(data) as CadMessage;
            if (message.type === "insert") {
                received.insert = message;
                left = message.chunks;
            } else if (message.type === "decals") {
                expect(received.step).toBe("");
                received.decals += message.text;
            } else if (message.type === "step") {
                received.step += message.text;
                left -= 1;
                if (left === 0) {
                    window.fusionJavaScriptHandler?.handle(
                        "answer",
                        JSON.stringify(reply(message.id))
                    );
                }
            }
            return Promise.resolve("ok");
        }
    };
    return received;
}

/** SOLIDWORKS's, the same way. */
function fakeSolidworks(reply: Reply) {
    let answer: (event: MessageEvent<string>) => void = () => undefined;
    let left = 0;
    window.chrome = {
        webview: {
            addEventListener: (_type, listener) => {
                answer = listener;
            },
            postMessage: (data) => {
                const message = JSON.parse(data) as CadMessage;
                if (message.type === "insert") left = message.chunks;
                if (message.type !== "step") return;
                left -= 1;
                if (left > 0) return;
                answer(
                    new MessageEvent("message", {
                        data: JSON.stringify(reply(message.id))
                    })
                );
            }
        }
    };
}

/** Toasts are kept by part, past a test's end, so each test names its own. */
function renderInsert(host: CadHost, id: string = host) {
    useCadLaunch.setState({
        launch: { host, installId: INSTALL_ID, version: 1 }
    });
    renderWithProviders(
        <>
            <Notifications />
            <QuickInsertButton
                insertable={{ ...BEARING, id }}
                isSaved={false}
                source={UseSource.SEARCH}
            />
        </>
    );
    return userEvent.click(screen.getByRole("button", { name: "Insert" }));
}

const recorded = () =>
    apiPost.mock.calls.filter(([path]) =>
        (path as string).startsWith("/cad-insert")
    );

beforeEach(() => {
    apiPost.mockImplementation((path: string) =>
        Promise.resolve(
            path.startsWith("/cad-part")
                ? { fileKey: "abc123", stepUrl: "/part.step" }
                : {}
        )
    );
    renderMissing.mockResolvedValue({
        step: new TextEncoder().encode(STEP),
        json: new TextEncoder().encode(
            JSON.stringify({ parts: [{ name: "Flanged bearing", mass: 0.01 }] })
        ),
        mesh: new TextEncoder().encode("{}")
    });
});

afterEach(() => {
    vi.clearAllMocks();
    notifications.clean();
    useCadLaunch.setState({ launch: undefined });
    delete window.adsk;
    delete window.chrome;
});

describe("inserting into another CAD program", () => {
    it("hands Fusion the whole part, then records it once it's in", async () => {
        const received = fakeFusion((id) => ({ type: "inserted", id }));
        await renderInsert(CadHost.FUSION);

        expect(await screen.findByText(/inserted/i)).toBeTruthy();
        expect(received.step).toBe(STEP);
        expect(received.insert).toMatchObject({
            fileKey: "abc123",
            part: { name: "Flanged bearing", mass: 0.01 }
        });
        await waitFor(() => expect(recorded()).toHaveLength(1));
        expect(recorded()[0][1]).toMatchObject({
            body: {
                host: CadHost.FUSION,
                installId: INSTALL_ID,
                source: UseSource.SEARCH
            }
        });
    });

    it("sends a part's decals before it, and says when some are missing", async () => {
        const mesh = JSON.stringify(flatMesh());
        const files = (await renderMissing()) as object;
        renderMissing.mockResolvedValue({
            ...files,
            mesh: new TextEncoder().encode(mesh)
        });
        const received = fakeFusion((id) => ({
            type: "inserted",
            id,
            decalProblem: "No face is where it goes."
        }));
        await renderInsert(CadHost.FUSION, "decals");

        expect(
            await screen.findByText("Inserted Bearing without all its decals.")
        ).toBeTruthy();
        expect(JSON.parse(received.decals)).toEqual(
            cadDecals(CadHost.FUSION, JSON.parse(mesh) as PageMesh)
        );
        await waitFor(() => expect(recorded()).toHaveLength(1));
    });

    it("says what to put right in SOLIDWORKS, and records nothing", async () => {
        fakeSolidworks((id) => ({
            type: "problem",
            id,
            problem: CadProblem.UNSAVED
        }));
        await renderInsert(CadHost.SOLIDWORKS);

        expect(
            await screen.findByText("Save the assembly first.")
        ).toBeTruthy();
        expect(recorded()).toEqual([]);
    });
});

describe("sending a robot to Aster", () => {
    // Cleaning alone leaves the app believing its toast is still up
    afterEach(() => {
        notifications.hide("send-to-aster");
    });

    /** SOLIDWORKS's end, answering an export with each of these. */
    const sendFrom = async (version: number, answers: object[]) => {
        let listener: (event: MessageEvent<string>) => void = () => undefined;
        const asked: CadMessage[] = [];
        window.chrome = {
            webview: {
                addEventListener: (_type, added) => {
                    listener = added;
                },
                postMessage: (data) => {
                    const message = JSON.parse(data) as CadMessage;
                    asked.push(message);
                    if (message.type !== "export") return;
                    for (const answer of answers) {
                        const sent = { id: message.id, ...answer };
                        const event = { data: JSON.stringify(sent) };
                        listener(new MessageEvent("message", event));
                    }
                }
            }
        };
        const host = CadHost.SOLIDWORKS;
        renderWithProviders(
            <>
                <Notifications />
                <SendToAsterButton
                    launch={{ host, installId: INSTALL_ID, version }}
                />
            </>
        );
        const button = screen.getByRole("button", { name: "Send to Aster" });
        await userEvent.click(button);
        return asked;
    };

    it("sends the exported file once a browser is ready for it", async () => {
        apiGet.mockResolvedValue({ isClaimed: true });
        const robot = { type: "robot", pieces: 2 };
        const [asked] = await sendFrom(2, [
            { ...robot, index: 1, text: btoa("zip") },
            { ...robot, index: 0, text: btoa("gun") }
        ]);
        expect(await screen.findByText("Sent to Aster.")).toBeTruthy();
        const { url } = asked as { url: string };
        const id = new URL(url).searchParams.get("transfer");
        const [path, file] = apiPutFile.mock.calls[0] as [string, Blob];
        expect(path).toBe(`/cad-transfer/${id}/pieces/0`);
        expect(file.size).toBe(6);
    });

    it("says when nothing is open to send", async () => {
        const problem = CadProblem.NO_DOCUMENT;
        await sendFrom(2, [{ type: "problem", problem }]);
        expect(await screen.findByText("Open an assembly first.")).toBeTruthy();
        expect(apiPutFile).not.toHaveBeenCalled();
    });

    it("opens the download for an add-in too old to export", async () => {
        const asked = await sendFrom(1, []);
        expect(asked).toMatchObject([
            { type: "open-url", url: expect.stringMatching(/\/solidworks$/) }
        ]);
        expect(
            await screen.findByText("Update the add-in first.")
        ).toBeTruthy();
    });
});

describe("cadDecals", () => {
    const close = (values: number[]) =>
        values.map((value) => expect.closeTo(value, 5) as number);

    it("places a flat decal as SOLIDWORKS takes one", () => {
        expect(cadDecals(CadHost.SOLIDWORKS, flatMesh())).toEqual([
            {
                image: expect.any(String) as string,
                point: close([0.11, 0.02, 0.005]),
                across: close([0, 1, 0]),
                up: close([1, 0, 0]),
                width: expect.closeTo(0.04, 5) as number,
                height: expect.closeTo(0.02, 5) as number,
                mapping: SolidworksMapping.PROJECTION
            }
        ]);
    });

    it("measures a round decal around its face", () => {
        const [decal] = cadDecals(CadHost.SOLIDWORKS, roundMesh());
        const middle = Math.SQRT1_2;
        expect(decal).toMatchObject({
            point: close([0.03 * middle, 0.03 * middle, 0.005]),
            across: close([-middle, middle, 0]),
            up: close([0, 0, 1]),
            width: expect.closeTo(0.03 * (Math.PI / 2), 5) as number,
            height: expect.closeTo(0.01, 5) as number,
            mapping: SolidworksMapping.SURFACE
        });
    });

    it("sizes Fusion's in centimeters, from an image 96 pixels to the inch", () => {
        const [decal] = cadDecals(CadHost.FUSION, flatMesh()) as FusionDecal[];
        // 40 pixels are 40 mm, and at 96 to the inch would be 10.58 mm
        const scale = 3.78;
        expect(decal.transform).toEqual(
            close([
                ...[0, scale, 0, 11],
                ...[scale, 0, 0, 2],
                ...[0, 0, -1, 0.5],
                ...[0, 0, 0, 1]
            ])
        );
        expect(atob(decal.image).slice(37, 41)).toBe("pHYs");
    });

    it("pads an image whose middle is off its face", () => {
        const [decal] = cadDecals(CadHost.SOLIDWORKS, flatMesh(0.7));
        const image = Uint8Array.from(atob(decal.image), (letter) =>
            letter.charCodeAt(0)
        );
        const [, y] = decal.point;
        expect(y).toBeGreaterThan(0.028);
        const [width] = pngSize(image);
        // Its right edge is twice as near its new middle as its left was
        expect(width).toBe(Math.round(y * 1000) * 2);
        expect(decal).toMatchObject({
            width: expect.closeTo(width / 1000, 5) as number
        });
    });
});

describe("onlyGenerated", () => {
    it("leaves out Onshape's parts, and the groups with nothing else", () => {
        const onshapeOnly = { ...BEARING, id: "gearbox", isGenerated: false };
        const group = { id: "a", insertableOrder: ["bearing", "gearbox"] };
        const library = onlyGenerated({
            insertables: { bearing: BEARING, gearbox: onshapeOnly },
            groups: { a: group, b: { ...group, insertableOrder: ["gearbox"] } },
            groupOrder: ["a", "b"]
        } as unknown as Parameters<typeof onlyGenerated>[0]);

        expect(Object.keys(library.insertables)).toEqual(["bearing"]);
        expect(library.groupOrder).toEqual(["a"]);
        expect(library.groups.a.insertableOrder).toEqual(["bearing"]);
    });
});
