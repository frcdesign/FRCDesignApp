/**
 * The part preview `fs audit`'s page frames: the app's own insert menu, for part sets as they are in a checkout.
 * `fs/src/cli/app-preview.ts` builds it, and the page starts it with its data; see docs/featurescripts/fs-cli.md.
 */
import { createRoot } from "react-dom/client";
import { ElementType } from "@backend/lib/onshape/element-type";
import type {
    FromPreview,
    ToPreview
} from "../../../fs/src/cli/app-preview-data.ts";
import { setRenderWorker } from "../features/generated-parts/worker-client";
import { useOnshapeEmulation } from "../lib/onshape-emulation";
import { PartPreview } from "./part-preview";
import { previewFetch, toPreviewPart } from "./preview-api";
import PreviewWorker from "./preview-worker?worker&inline";
import type { PreviewWorkerStart } from "./preview-worker";

import "@mantine/core/styles.layer.css";
import "@mantine/notifications/styles.layer.css";
import "../main.scss";

function report(message: FromPreview): void {
    window.parent.postMessage({ fsPreview: message }, "*");
}

function start(
    message: Extract<ToPreview, { type: "start" }>
): (target: string) => void {
    const { data, kernel, isDark } = message;
    const parts = data.studios.map(toPreviewPart);
    window.fetch = previewFetch(parts);
    // Kept renders are named by release, and a checkout's builds differ under one name
    Object.defineProperty(window, "caches", { value: undefined });
    setRenderWorker(() => {
        const worker = new PreviewWorker();
        worker.postMessage({
            sources: data.sources,
            files: data.files,
            kernel
        } satisfies PreviewWorkerStart);
        return worker;
    });
    useOnshapeEmulation.setState({ elementType: ElementType.ASSEMBLY });

    const root = createRoot(document.getElementById("root")!);
    const show = (target: string) => {
        const part = parts.find(({ studio }) => studio.target === target);
        if (part) {
            root.render(
                <PartPreview part={part} isDark={isDark} report={report} />
            );
        }
    };
    show(message.target);
    return show;
}

let show: ((target: string) => void) | undefined;

window.addEventListener("message", (event: MessageEvent<unknown>) => {
    const message = (event.data as { fsPreview?: ToPreview } | undefined)
        ?.fsPreview;
    if (event.source !== window.parent || message === undefined) return;
    if (message.type === "start") show ??= start(message);
    else show?.(message.target);
});
report({ type: "ready" });
