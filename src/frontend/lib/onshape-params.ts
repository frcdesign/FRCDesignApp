/** What Onshape launched this browser tab with, kept for the tab alone. */
import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
    LAUNCH_KEYS,
    type OnshapeLaunch,
    type TargetElement,
    toTargetElement,
    toTargetWorkspace
} from "./onshape-launch";
import { type WorkspacePath } from "@backend/features/version-manager/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { toOnshapeOrigin } from "./url";
import {
    toEmulatedLaunch,
    useDemoDocument,
    useOnshapeEmulation
} from "./onshape-emulation";
import { m } from "../paraglide/messages";

/** Per tab, since each browser tab is a different Onshape document. */
export const useOnshapeLaunch = create<OnshapeLaunch>()(
    persist((): OnshapeLaunch => ({}), {
        name: "onshapeLaunch",
        storage: createJSONStorage(() => window.sessionStorage)
    })
);

/** Only the fields present: an in-app navigation drops the rest from the url. */
export function adoptOnshapeLaunch(search: OnshapeLaunch): void {
    useOnshapeLaunch.setState(
        Object.fromEntries(
            LAUNCH_KEYS.filter((key) => search[key] !== undefined).map(
                (key) => [key, search[key]]
            )
        )
    );
}

/** The element the panel can insert into; nothing when there is none. */
export function useTargetElement(): TargetElement | undefined {
    const launch = useLaunchPath();
    return useMemo(() => toTargetElement(launch), [launch]);
}

/** The assembly the panel was opened in; nothing elsewhere. */
export function useTargetAssembly(): TargetElement | undefined {
    const target = useTargetElement();
    return target?.elementType === ElementType.ASSEMBLY ? target : undefined;
}

/** The workspace the panel was opened in; nothing when it was opened outside one. */
export function useTargetWorkspace(): WorkspacePath | undefined {
    const launch = useLaunchPath();
    return useMemo(() => toTargetWorkspace(launch), [launch]);
}

/** Whether Onshape itself launched this tab into a document; emulation aside. */
export function useIsLaunchedFromOnshape(): boolean {
    return useOnshapeLaunch((state) => state.documentId !== undefined);
}

/** The launch's path, or the emulated one when Onshape launched none. */
function useLaunchPath(): OnshapeLaunch {
    const launch = useOnshapeLaunch(
        useShallow((state) => ({
            documentId: state.documentId,
            instanceId: state.instanceId,
            instanceType: state.instanceType,
            elementId: state.elementId,
            elementType: state.elementType
        }))
    );
    const emulatedType = useOnshapeEmulation((state) => state.elementType);
    const demo = useDemoDocument();
    return useMemo(
        () =>
            launch.documentId === undefined && emulatedType !== undefined
                ? toEmulatedLaunch(emulatedType, demo)
                : launch,
        [launch, emulatedType, demo]
    );
}

/**
 * Why an action that writes is off: the app stands in for a launch in the demo
 * document, which is read-only. Undefined when it doesn't.
 */
export function useDemoReadOnly(): string | undefined {
    const demo = useDemoDocument();
    const emulatedType = useOnshapeEmulation((state) => state.elementType);
    const launched = useIsLaunchedFromOnshape();
    return demo && emulatedType !== undefined && !launched
        ? m.demoReadOnly()
        : undefined;
}

/** A signed-in caller opening the app directly isn't. */
export function useIsConnectedToOnshape(): boolean {
    return useTargetElement() !== undefined;
}

export function useOnshapeServer(): string | undefined {
    return useOnshapeLaunch((state) => state.server);
}

/** What links into Onshape are built on, so they open on the caller's company. */
export function useOnshapeOrigin(): string {
    return toOnshapeOrigin(useOnshapeServer());
}
