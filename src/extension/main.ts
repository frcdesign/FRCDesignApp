/** FRCDesignApp Companion's one script, run in Onshape's own page so it can reach the viewer. */
import {
    APP_ORIGINS,
    COMPANION_NAME,
    COMPANION_PROTOCOL_VERSION,
    COMPANION_SOURCE,
    type CompanionMessage,
    parseCompanionRequest
} from "@backend/features/companion/contract";
import { FlipHandles } from "./flip-handles";
import { PreviewController, type PreviewMode } from "./preview";

interface CompanionConsole {
    clearPreview: () => void;
    readonly previewMode: PreviewMode;
}

declare global {
    interface Window {
        /** For checking a preview from the browser console. */
        frcDesignCompanion?: CompanionConsole;
    }
}

/** The panel that last said hello: the one flips go back to. */
interface Panel {
    window: Window;
    origin: string;
}

function start() {
    const controller = new PreviewController();
    const handles = new FlipHandles();
    let panel: Panel | undefined;

    const post = (message: CompanionMessage) => {
        panel?.window.postMessage(message, panel.origin);
    };

    window.addEventListener("message", (event: MessageEvent<unknown>) => {
        if (!APP_ORIGINS.includes(event.origin)) {
            return;
        }
        const request = parseCompanionRequest(event.data);
        if (!request) {
            return;
        }
        switch (request.type) {
            case "hello": {
                const source = event.source as Window | null;
                if (!source) {
                    return;
                }
                panel = { window: source, origin: event.origin };
                post({
                    source: COMPANION_SOURCE,
                    type: "ready",
                    version: COMPANION_PROTOCOL_VERSION
                });
                return;
            }
            case "show-preview":
                controller.show(request.meshes, request.parts);
                handles.show(request.handles, (key) => {
                    post({ source: COMPANION_SOURCE, type: "flip", key });
                });
                return;
            case "clear-preview":
                controller.clear();
                handles.clear();
                return;
        }
    });

    window.frcDesignCompanion = {
        clearPreview: () => {
            controller.clear();
            handles.clear();
        },
        get previewMode() {
            return controller.mode;
        }
    };
    console.info(`[${COMPANION_NAME}] Ready.`);
}

if (!window.frcDesignCompanion) {
    start();
}
