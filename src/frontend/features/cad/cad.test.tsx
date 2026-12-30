import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { Notifications, notifications } from "@mantine/notifications";
import userEvent from "@testing-library/user-event";
import { UseSource } from "@backend/features/analytics/usage";
import { CadHost } from "@backend/features/cad/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { renderWithProviders } from "../../../__test_utils__/render";
import { useCadLaunch } from "../../lib/cad-host";
import { QuickInsertButton } from "../insert/components/quick-insert-button";
import { CadProblem, type CadAnswer, type CadMessage } from "./bridge";
import { onlyGenerated } from "./library";

const { apiPost, renderMissing } = vi.hoisted(() => ({
    apiPost: vi.fn(),
    renderMissing: vi.fn()
}));
vi.mock("../../lib/api-client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../lib/api-client")>()),
    apiPost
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

type Reply = (id: string) => CadAnswer;

/** Fusion's end of the bridge, which answers once a part's whole file is there. */
function fakeFusion(reply: Reply) {
    const received = { step: "", insert: undefined as CadMessage | undefined };
    let left = 0;
    window.adsk = {
        fusionSendData: (_action, data) => {
            const message = JSON.parse(data) as CadMessage;
            if (message.type === "insert") {
                received.insert = message;
                left = message.chunks;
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

function renderInsert(host: CadHost) {
    // Toasts are kept by part, past a test's end
    useCadLaunch.setState({ launch: { host, installId: INSTALL_ID } });
    renderWithProviders(
        <>
            <Notifications />
            <QuickInsertButton
                insertable={{ ...BEARING, id: host }}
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
        )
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
