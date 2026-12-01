/**
 * A stand-in for an Onshape launch, so standalone shows the pages and controls
 * that need one. On staging and in a pull request's Preview it's the demo
 * document, read for real; the Worker refuses every write to it. Elsewhere an
 * admin's stand-in uses placeholder ids that fail at Onshape.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ElementType } from "@backend/lib/onshape/element-type";
import { type DemoDocument } from "@backend/features/environments/contract";
import { type OnshapeLaunch } from "./onshape-launch";

interface OnshapeEmulation {
    /** The kind of tab the app pretends it was opened in; off when unset. */
    elementType?: ElementType;
}

/** Set from `/api/environment`, so the launch hooks read it without a query. */
export const useDeploymentDemo = create<{ demo?: DemoDocument }>(() => ({}));

/** Per tab, like the launch it stands in for. */
export const useOnshapeEmulation = create<OnshapeEmulation>()(
    persist((): OnshapeEmulation => ({}), {
        name: "onshapeEmulation",
        storage: createJSONStorage(() => window.sessionStorage)
    })
);

export function setEmulatedElementType(
    elementType: ElementType | undefined
): void {
    useOnshapeEmulation.setState({ elementType });
}

/** Shaped like Onshape's 24-character ids, so validation upstream lets them through. */
const PLACEHOLDER_ID = "0".repeat(24);

export function toEmulatedLaunch(
    elementType: ElementType,
    demo?: DemoDocument
): OnshapeLaunch {
    if (demo) {
        return {
            documentId: demo.documentId,
            instanceType: "w",
            instanceId: demo.workspaceId,
            elementId:
                elementType === ElementType.ASSEMBLY
                    ? demo.assemblyId
                    : demo.partStudioId,
            elementType
        };
    }
    return {
        documentId: PLACEHOLDER_ID,
        instanceType: "w",
        instanceId: PLACEHOLDER_ID,
        elementId: PLACEHOLDER_ID,
        elementType
    };
}

/** The demo document, where this deployment offers one. */
export function useDemoDocument(): DemoDocument | undefined {
    return useDeploymentDemo((state) => state.demo);
}
