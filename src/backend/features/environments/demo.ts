/**
 * Demo mode's document: the seed's first group (`seed.toml`), the FRCDesignLib
 * test document. Its workspace and tabs are read from Onshape without
 * credentials, so it has to stay public or link-shared, and kept a day.
 */
import type { AppBindings } from "../../lib/context";
import { kvStore } from "../../lib/kv-store";
import { onshapeUrl } from "../../lib/onshape/client";
import { ElementType } from "../../lib/onshape/element-type";
import type { DemoDocument } from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { SEED_PREVIEW, toPreviewName } from "./names";
import { SEED_MANIFEST } from "./seed-documents";

type DemoBindings = Pick<AppBindings, "ENVIRONMENT" | "PREVIEW_NAME">;

/** On staging and a pull request's Preview; never in production, dev or the seed. */
function offersDemo(env: DemoBindings): boolean {
    switch (toEnvironmentKind(env.ENVIRONMENT)) {
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
            return false;
        case EnvironmentKind.PREVIEW:
            return toPreviewName(env.PREVIEW_NAME) !== SEED_PREVIEW;
        case EnvironmentKind.STAGING:
            return true;
    }
}

/** The document no call may change, known without asking Onshape; see `lib/onshape/read-only.ts`. */
export function demoDocumentIdOf(
    env: DemoBindings,
    groups = SEED_MANIFEST.groups
): string | undefined {
    return offersDemo(env) ? groups[0]?.documentId : undefined;
}

interface ElementInfo {
    id: string;
    elementType: string;
}

/** The document's first tab of each kind. */
export function pickDemoTabs(elements: ElementInfo[]): {
    partStudioId?: string;
    assemblyId?: string;
} {
    const first = (type: ElementType) =>
        elements.find((element) => element.elementType === type)?.id;
    return {
        partStudioId: first(ElementType.PART_STUDIO),
        assemblyId: first(ElementType.ASSEMBLY)
    };
}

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
 * The demo document, with a Part Studio and an Assembly; undefined where demo
 * mode isn't offered, or when Onshape won't show the document to everyone or
 * it lacks either kind of tab.
 */
export async function resolveDemoDocument(
    env: DemoBindings & Pick<AppBindings, "KV">,
    groups = SEED_MANIFEST.groups
): Promise<DemoDocument | undefined> {
    const documentId = demoDocumentIdOf(env, groups);
    if (documentId === undefined) return undefined;
    const cached = await demoDocuments.get(env.KV, documentId);
    if (cached !== undefined) return cached;
    try {
        const { defaultWorkspace } = await getAnonymously<{
            defaultWorkspace: { id: string };
        }>(`/documents/${documentId}`);
        const tabs = pickDemoTabs(
            await getAnonymously<ElementInfo[]>(
                `/documents/d/${documentId}/w/${defaultWorkspace.id}/elements`
            )
        );
        if (!tabs.partStudioId || !tabs.assemblyId) {
            console.warn(
                "The demo document needs a Part Studio and an Assembly",
                { documentId }
            );
            return undefined;
        }
        const demo: DemoDocument = {
            documentId,
            workspaceId: defaultWorkspace.id,
            partStudioId: tabs.partStudioId,
            assemblyId: tabs.assemblyId
        };
        await demoDocuments.put(env.KV, documentId, demo);
        return demo;
    } catch (error) {
        console.warn("Failed to read the demo document", {
            documentId,
            error: String(error)
        });
        return undefined;
    }
}
