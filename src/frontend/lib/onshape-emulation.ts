/**
 * An admin's stand-in for an Onshape launch, so standalone shows the pages and
 * controls that need one. Nothing is mocked: a call made for the stand-in
 * reaches Onshape with placeholder ids and fails there.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ElementType } from "@backend/lib/onshape/element-type";
import { type OnshapeLaunch } from "./onshape-launch";

interface OnshapeEmulation {
    /** The kind of tab the app pretends it was opened in; off when unset. */
    elementType?: ElementType;
}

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

export function toEmulatedLaunch(elementType: ElementType): OnshapeLaunch {
    return {
        documentId: PLACEHOLDER_ID,
        instanceType: "w",
        instanceId: PLACEHOLDER_ID,
        elementId: PLACEHOLDER_ID,
        elementType
    };
}
