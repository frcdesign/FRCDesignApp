/**
 * A stand-in for an Onshape launch, so standalone shows the pages and controls
 * that need one. The panel opens in the emulated document, which the Worker
 * answers for outside production (`lib/onshape/emulated/` in the backend).
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ElementType } from "@backend/lib/onshape/element-type";
import { EMULATED_DOCUMENT } from "@backend/lib/onshape/emulated/ids";
import { type OnshapeLaunch } from "./onshape-launch";

interface OnshapeEmulation {
    /** The kind of tab the app pretends it was opened in; off when unset. */
    elementType?: ElementType;
}

/** Set from `/api/environment`, so settings read it without a query. */
export const useEmulationOffered = create<{ offered: boolean }>(() => ({
    offered: false
}));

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

export function toEmulatedLaunch(elementType: ElementType): OnshapeLaunch {
    return {
        documentId: EMULATED_DOCUMENT.documentId,
        instanceType: "w",
        instanceId: EMULATED_DOCUMENT.workspaceId,
        elementId:
            elementType === ElementType.ASSEMBLY
                ? EMULATED_DOCUMENT.assemblyId
                : EMULATED_DOCUMENT.partStudioId,
        elementType
    };
}
