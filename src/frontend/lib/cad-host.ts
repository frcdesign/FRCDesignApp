/** The CAD program whose add-in shows this browser tab, kept for the tab alone, as an Onshape launch is. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CadHost } from "@backend/features/cad/contract";

export interface CadLaunch {
    host: CadHost;
    /** Made at random by the add-in when it's installed. */
    installId: string;
    /** The add-in's, which counts up as it learns messages. */
    version: number;
}

interface CadLaunchState {
    launch?: CadLaunch;
}

export const useCadLaunch = create<CadLaunchState>()(
    persist((): CadLaunchState => ({}), {
        name: "cadLaunch",
        storage: createJSONStorage(() => window.sessionStorage)
    })
);

/** Undefined in Onshape, and in an ordinary browser. */
export function useCadHost(): CadHost | undefined {
    return useCadLaunch((state) => state.launch?.host);
}

export function getCadHost(): CadHost | undefined {
    return useCadLaunch.getState().launch?.host;
}
