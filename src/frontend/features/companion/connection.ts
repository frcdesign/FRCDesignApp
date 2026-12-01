/** FRCDesignApp Companion, the extension in the Onshape page the panel is in, when it's installed. */
import {
    COMPANION_PROTOCOL_VERSION,
    COMPANION_SOURCE,
    type CompanionRequest,
    parseCompanionMessage
} from "@backend/features/companion/contract";
import { Hint } from "@backend/features/hints/contract";
import { useEffect } from "react";
import { create } from "zustand";
import {
    useIsConnectedToOnshape,
    useOnshapeServer
} from "../../lib/onshape-params";
import { useMarkHintSeen } from "../hints/queries";
import {
    COMPANION_CHROME_URL,
    COMPANION_FIREFOX_URL,
    openUrlInNewTab
} from "../../lib/url";

interface CompanionState {
    /** Whether it answered, in this protocol's version. */
    isConnected: boolean;
}

export const useCompanion = create<CompanionState>(() => ({
    isConnected: false
}));

const flipHandlers = new Set<(key: string) => void>();

/** Calls `handler` with each flip arrow's key as it's clicked, until the returned function is called. */
export function onCompanionFlip(handler: (key: string) => void): () => void {
    flipHandlers.add(handler);
    return () => {
        flipHandlers.delete(handler);
    };
}

/** A message from the Onshape page: the extension's answer, or a flip arrow clicked once it has answered. */
export function receiveCompanionMessage(data: unknown) {
    const message = parseCompanionMessage(data);
    if (
        message?.type === "ready" &&
        message.version === COMPANION_PROTOCOL_VERSION
    ) {
        useCompanion.setState({ isConnected: true });
    } else if (
        message?.type === "flip" &&
        useCompanion.getState().isConnected
    ) {
        flipHandlers.forEach((handler) => {
            handler(message.key);
        });
    }
}

/** Posted to the Onshape page; meshes are copied, so the query cache keeps its own. */
export function postToCompanion(server: string, request: CompanionRequest) {
    window.parent.postMessage(request, server);
}

/**
 * Where this browser installs it from: Firefox from its add-ons site, and
 * Chrome and the browsers built on it, Edge and Opera, from the Chrome Web
 * Store. Undefined in any other.
 */
export function companionStoreUrl(): string | undefined {
    const { userAgent } = navigator;
    if (/\bFirefox\//.test(userAgent)) {
        return COMPANION_FIREFOX_URL;
    }
    return /\bChrome\//.test(userAgent) ? COMPANION_CHROME_URL : undefined;
}

export function openCompanionStore() {
    const url = companionStoreUrl();
    if (url) {
        openUrlInNewTab(url);
    }
}

/** Inside Onshape, in a browser that can install it. */
export function useCanUseCompanion(): boolean {
    return useIsConnectedToOnshape() && companionStoreUrl() !== undefined;
}

/** Asks the Onshape page for the extension once a launch names it, and hears its flips; from the app shell. */
export function useCompanionHandshake() {
    const server = useOnshapeServer();
    const isConnected = useCompanion((state) => state.isConnected);
    const markConnected = useMarkHintSeen(Hint.CONNECTED_COMPANION);

    useEffect(() => {
        if (!server || window.parent === window) {
            return;
        }
        const handleMessage = (event: MessageEvent<unknown>) => {
            if (event.origin !== server || event.source !== window.parent) {
                return;
            }
            receiveCompanionMessage(event.data);
        };
        window.addEventListener("message", handleMessage);
        postToCompanion(server, { source: COMPANION_SOURCE, type: "hello" });
        return () => {
            window.removeEventListener("message", handleMessage);
        };
    }, [server]);

    // Waits for access to be known, which marking needs
    useEffect(() => {
        if (isConnected) {
            markConnected();
        }
    }, [isConnected, markConnected]);
}
