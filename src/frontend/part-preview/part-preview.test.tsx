import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    PartFileKind,
    RENDERER_VERSION
} from "@backend/features/generated-parts/render-contract";
import type { FromPreview } from "../../../fs/src/cli/app-preview-data.ts";
import { NUT_MANIFEST } from "../../__test_utils__/generated-fixtures";
import { renderInWorker } from "../features/generated-parts/worker-client";
import { queryClient } from "../lib/query-client";
import { m } from "../paraglide/messages";
import { PartPreview } from "./part-preview";
import { previewFetch, toPreviewPart } from "./preview-api";

vi.mock(
    "../features/generated-parts/worker-client",
    async (importOriginal) => ({
        ...(await importOriginal<object>()),
        renderInWorker: vi.fn()
    })
);

const PART = toPreviewPart({
    target: "fasteners/nut",
    set: "fasteners",
    key: "nut",
    isFtc: false,
    record: {
        ...NUT_MANIFEST.studios.nut,
        name: "Nut",
        mateConnector: "mateConnector"
    }
});

const INFO = {
    parts: [{ name: "Nylock nut", material: "Steel" }],
    bounds: { size: [0.001, 0.002, 0.003] },
    mateConnectors: []
};

const encode = (value: unknown) =>
    new TextEncoder().encode(JSON.stringify(value));

beforeEach(() => {
    vi.stubGlobal("fetch", previewFetch([PART]));
    vi.stubGlobal("caches", undefined);
    Object.assign(URL, { createObjectURL: () => "blob:render" });
    vi.mocked(renderInWorker).mockResolvedValue({
        [PartFileKind.LARGE]: encode(""),
        [PartFileKind.SMALL]: encode(""),
        [PartFileKind.STEP]: encode(""),
        [PartFileKind.JSON]: encode(INFO),
        [PartFileKind.MESH]: encode({ primitives: [] })
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
    queryClient.clear();
});

it("shows the app's menu for a set in the checkout, telling the page what's chosen and built", async () => {
    const user = userEvent.setup();
    const reports: FromPreview[] = [];
    render(
        <PartPreview
            part={PART}
            isDark={false}
            report={(message) => reports.push(message)}
        />
    );

    // The page hears what the default builds, but not that anyone chose it
    await waitFor(() =>
        expect(reports.at(-1)).toMatchObject({
            type: "part",
            target: "fasteners/nut",
            part: {
                name: "Nylock nut",
                facts: [
                    ["Material", "Steel"],
                    ["Size", "1 × 2 × 3 mm"]
                ]
            }
        })
    );
    expect(reports.some(({ type }) => type === "chosen")).toBe(false);
    expect(renderInWorker).toHaveBeenCalledWith(
        expect.objectContaining({ sourceUrl: "fasteners", studio: "nut" })
    );

    await user.click(await screen.findByRole("combobox", { name: "Type" }));
    // Mantine's transition never ends in jsdom, so the list stays hidden
    await user.click(
        await screen.findByRole("option", { name: "Hex", hidden: true })
    );
    await waitFor(() =>
        expect(reports).toContainEqual(
            expect.objectContaining({
                type: "chosen",
                values: expect.objectContaining({ type: "HEX" }) as object
            })
        )
    );
});

it("inserts nothing, and says so", async () => {
    const response = await previewFetch([PART])("/api/insert", {
        method: "POST"
    });
    expect(await response.json()).toMatchObject({
        message: m.partPreviewOnly()
    });
    const ticket = await previewFetch([PART])(
        "/api/generated-parts/render-ticket",
        {
            method: "POST",
            body: JSON.stringify({
                insertableId: PART.insertable.id,
                rendererVersion: RENDERER_VERSION,
                selection: { size: "NO_8_32" }
            })
        }
    );
    // Nothing is signed for an upload
    expect(await ticket.json()).not.toHaveProperty("ticket");
});
