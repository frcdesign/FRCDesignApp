/**
 * Demo mode's document, from `DEMO_DOCUMENT_URL`: a public (or link-shared)
 * Onshape document's url, open in its workspace. Its tabs are read from
 * Onshape without credentials, once a day.
 */
import type { AppBindings } from "../../lib/context";
import { kvStore } from "../../lib/kv-store";
import { onshapeUrl } from "../../lib/onshape/client";
import { ElementType } from "../../lib/onshape/element-type";
import type { DemoDocument } from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { SEED_PREVIEW, toPreviewName } from "./names";

type DemoBindings = Pick<
    AppBindings,
    "ENVIRONMENT" | "PREVIEW_NAME" | "DEMO_DOCUMENT_URL"
>;

/** What a document url names: the document, its workspace, and the tab it's open in, if any. */
export interface DemoUrl {
    documentId: string;
    workspaceId: string;
    elementId?: string;
}

const DOCUMENT_URL =
    /\/documents\/([0-9a-f]{24})\/w\/([0-9a-f]{24})(?:\/e\/([0-9a-f]{24}))?/;

export function parseDemoUrl(url: string | undefined): DemoUrl | undefined {
    const match = url ? DOCUMENT_URL.exec(url) : null;
    if (match === null) return undefined;
    return {
        documentId: match[1],
        workspaceId: match[2],
        elementId: match[3] ?? undefined
    };
}

/** Its url, on staging and a pull request's Preview; never in production or the seed. */
function demoUrlOf(env: DemoBindings): DemoUrl | undefined {
    switch (toEnvironmentKind(env.ENVIRONMENT)) {
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
            return undefined;
        case EnvironmentKind.PREVIEW:
            if (toPreviewName(env.PREVIEW_NAME) === SEED_PREVIEW) {
                return undefined;
            }
            break;
        case EnvironmentKind.STAGING:
            break;
    }
    return parseDemoUrl(env.DEMO_DOCUMENT_URL);
}

/** The document no call may change, known without asking Onshape; see `lib/onshape/read-only.ts`. */
export function demoDocumentIdOf(env: DemoBindings): string | undefined {
    return demoUrlOf(env)?.documentId;
}

interface ElementInfo {
    id: string;
    elementType: string;
}

/** The url's tab for its own type, else the document's first tab of each. */
export function pickDemoTabs(
    url: DemoUrl,
    elements: ElementInfo[]
): { partStudioId?: string; assemblyId?: string } {
    const pick = (type: ElementType) =>
        elements.find(
            (element) =>
                element.id === url.elementId && element.elementType === type
        )?.id ?? elements.find((element) => element.elementType === type)?.id;
    return {
        partStudioId: pick(ElementType.PART_STUDIO),
        assemblyId: pick(ElementType.ASSEMBLY)
    };
}

/** By url, so changing the var reads the new document at once. */
const demoDocuments = kvStore<DemoDocument>("demo-document", {
    ttlSeconds: 24 * 3600
});

async function getAnonymously<T>(path: string): Promise<T> {
    const res = await fetch(onshapeUrl(path), {
        headers: { Accept: "application/json" }
    });
    if (!res.ok) {
        throw new Error(`Onshape answered ${res.status} for ${path}`);
    }
    return res.json();
}

/**
 * The demo document, with a Part Studio and an Assembly; undefined when unset,
 * or when Onshape won't show it to everyone or it lacks either kind of tab.
 */
export async function resolveDemoDocument(
    env: DemoBindings & Pick<AppBindings, "KV">
): Promise<DemoDocument | undefined> {
    const url = demoUrlOf(env);
    if (url === undefined || env.DEMO_DOCUMENT_URL === undefined) {
        return undefined;
    }
    const cached = await demoDocuments.get(env.KV, env.DEMO_DOCUMENT_URL);
    if (cached !== undefined) return cached;
    try {
        const tabs = pickDemoTabs(
            url,
            await getAnonymously<ElementInfo[]>(
                `/documents/d/${url.documentId}/w/${url.workspaceId}/elements`
            )
        );
        if (!tabs.partStudioId || !tabs.assemblyId) {
            console.warn(
                "The demo document needs a Part Studio and an Assembly",
                { documentId: url.documentId }
            );
            return undefined;
        }
        const demo: DemoDocument = {
            documentId: url.documentId,
            workspaceId: url.workspaceId,
            partStudioId: tabs.partStudioId,
            assemblyId: tabs.assemblyId
        };
        await demoDocuments.put(env.KV, env.DEMO_DOCUMENT_URL, demo);
        return demo;
    } catch (error) {
        console.warn("Failed to read the demo document", {
            documentId: url.documentId,
            error: String(error)
        });
        return undefined;
    }
}
