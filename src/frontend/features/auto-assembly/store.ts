/** What Auto Assembly's page holds: its choices, kept between visits, and what's picked, kept for the tab. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
    type ExistingScrew,
    type FastenerMode,
    FastenerType,
    SelectionMode
} from "@backend/features/auto-assembly/contract";
import { StudioInput } from "@backend/features/auto-assembly/studios";
import { type OnshapeSelection } from "../../lib/selection";
import { type Choices, defaultChoices, Part } from "./options";
import { FormInput } from "./parameters";

/** Whose input: the screw's, the rivet's, or a washer's or the nut's. */
export type InputOwner = "screw" | "rivet" | Part;

/** An input someone set by hand, as `<owner>.<input id>`. */
export function specifiedKey(owner: InputOwner, id: string): string {
    return `${owner}.${id}`;
}

/** A washer's or the nut's checkbox, specified as its inputs are. */
const ADDED = "added";

interface AutoAssemblyState extends Choices {
    targets: OnshapeSelection[];
    excluded: OnshapeSelection[];
    /** Screws or rivets to take out and fasten again. */
    replaced: OnshapeSelection[];
    /** The planar face the Face stop condition stops at: one at most. */
    stopFace: OnshapeSelection[];
    /**
     * The inputs set by hand since the panel opened or a run started
     * (`specifiedKey`), as Onshape's editing logic calls them specified: what's
     * picked, and the screw's vendor, set only the rest.
     */
    specified: string[];
    /** The panel opened: nothing is specified yet. */
    open: () => void;
    setForm: (id: FormInput, value: string) => void;
    setMode: (mode: FastenerMode) => void;
    setScrew: (id: string, value: string) => void;
    setRivet: (id: string, value: string) => void;
    /** The rivet's inputs as the picks say, but those specified. */
    followRivet: (rivet: Record<string, string>) => void;
    /** The screw's inputs as the picks say, but those specified. */
    followScrew: (screw: Record<string, string>) => void;
    /** Each washer and the nut added as the existing screw has it, configured as its own, but for what's specified. */
    followParts: (existing: ExistingScrew) => void;
    /** Updates this screw or rivet alone, with nothing specified, so everything follows it. */
    updateFastener: (part: OnshapeSelection, fastener: FastenerType) => void;
    /** Picks cleared, and nothing specified, after a run starts. */
    finishRun: () => void;
    setPart: (part: Part, id: string, value: string) => void;
    setAdded: (part: Part, added: boolean) => void;
    setTargets: (targets: OnshapeSelection[]) => void;
    setExcluded: (excluded: OnshapeSelection[]) => void;
    setReplaced: (replaced: OnshapeSelection[]) => void;
    setStopFace: (stopFace: OnshapeSelection[]) => void;
}

/** Each washer's vendor follows the screw's, but where it's specified; each settles back to one making it. */
function withVendor(
    parts: Choices["parts"],
    vendor: string,
    specified: string[]
): Choices["parts"] {
    const follow = (part: Part) =>
        specified.includes(specifiedKey(part, StudioInput.VENDOR))
            ? parts[part]
            : { ...parts[part], [StudioInput.VENDOR]: vendor };
    return {
        ...parts,
        [Part.SCREW_WASHER]: follow(Part.SCREW_WASHER),
        [Part.NUT_WASHER]: follow(Part.NUT_WASHER)
    };
}

/** The screw with these inputs changed, and the editing logic they set off. */
function withScrew(
    state: AutoAssemblyState,
    changes: Record<string, string>
): Pick<Choices, "screw" | "parts"> {
    const vendor = changes[StudioInput.VENDOR];
    return {
        screw: { ...state.screw, ...changes },
        parts:
            vendor === undefined
                ? state.parts
                : withVendor(state.parts, vendor, state.specified)
    };
}

function withSpecified(specified: string[], key: string): string[] {
    return specified.includes(key) ? specified : [...specified, key];
}

/** The washers and nut as the existing screw has them, but for what's specified; undefined where nothing changes. */
function followedParts(
    state: AutoAssemblyState,
    existing: ExistingScrew
): Pick<Choices, "parts" | "added"> | undefined {
    const parts = { ...state.parts };
    const added = { ...state.added };
    let isChanged = false;
    for (const part of Object.values(Part)) {
        const isSpecified = (id: string) =>
            state.specified.includes(specifiedKey(part, id));
        const selection = existing[part];
        if (!isSpecified(ADDED) && added[part] !== (selection !== undefined)) {
            added[part] = selection !== undefined;
            isChanged = true;
        }
        for (const [id, value] of Object.entries(selection ?? {})) {
            if (!isSpecified(id) && parts[part][id] !== value) {
                parts[part] = { ...parts[part], [id]: value };
                isChanged = true;
            }
        }
    }
    return isChanged ? { parts, added } : undefined;
}

/** Version 1 saved the screw's vendor as the nut's; an earlier version's choices don't fit these. */
export function migrateChoices(persisted: unknown, version: number): Choices {
    if (version !== 1) {
        return defaultChoices();
    }
    const choices = persisted as Choices;
    const nut = { ...choices.parts[Part.NUT] };
    delete nut[StudioInput.VENDOR];
    return { ...choices, parts: { ...choices.parts, [Part.NUT]: nut } };
}

export const useAutoAssemblyStore = create<AutoAssemblyState>()(
    persist(
        (set) => ({
            ...defaultChoices(),
            targets: [],
            excluded: [],
            replaced: [],
            stopFace: [],
            specified: [],
            open: () => set({ specified: [] }),
            setForm: (id, value) =>
                set((state) => ({
                    form: { ...state.form, [id]: value },
                    // Picks of one kind mean nothing as the other
                    ...(id === FormInput.SELECT_BY && state.form[id] !== value
                        ? { targets: [], excluded: [], replaced: [] }
                        : {}),
                    // Screws to update aren't rivets to update
                    ...(id === FormInput.FASTENER && state.form[id] !== value
                        ? { replaced: [] }
                        : {})
                })),
            setMode: (mode) => set({ mode }),
            setScrew: (id, value) =>
                set((state) => ({
                    ...withScrew(state, { [id]: value }),
                    specified: withSpecified(
                        state.specified,
                        specifiedKey("screw", id)
                    )
                })),
            followScrew: (screw) =>
                set((state) => {
                    const followed = Object.fromEntries(
                        Object.entries(screw).filter(
                            ([id, value]) =>
                                !state.specified.includes(
                                    specifiedKey("screw", id)
                                ) && state.screw[id] !== value
                        )
                    );
                    return Object.keys(followed).length === 0
                        ? {}
                        : withScrew(state, followed);
                }),
            setRivet: (id, value) =>
                set((state) => ({
                    rivet: { ...state.rivet, [id]: value },
                    specified: withSpecified(
                        state.specified,
                        specifiedKey("rivet", id)
                    )
                })),
            followRivet: (rivet) =>
                set((state) => {
                    const followed = Object.entries(rivet).filter(
                        ([id, value]) =>
                            !state.specified.includes(
                                specifiedKey("rivet", id)
                            ) && state.rivet[id] !== value
                    );
                    return followed.length === 0
                        ? {}
                        : {
                              rivet: {
                                  ...state.rivet,
                                  ...Object.fromEntries(followed)
                              }
                          };
                }),
            followParts: (existing) =>
                set((state) => followedParts(state, existing) ?? {}),
            updateFastener: (part, fastener) =>
                set((state) => ({
                    form: {
                        ...state.form,
                        [FormInput.SELECT_BY]: SelectionMode.SCREWS,
                        [FormInput.FASTENER]: fastener
                    },
                    targets: [],
                    excluded: [],
                    replaced: [part],
                    specified: []
                })),
            finishRun: () =>
                set({ targets: [], excluded: [], replaced: [], specified: [] }),
            setPart: (part, id, value) =>
                set((state) => ({
                    parts: {
                        ...state.parts,
                        [part]: { ...state.parts[part], [id]: value }
                    },
                    specified: withSpecified(
                        state.specified,
                        specifiedKey(part, id)
                    )
                })),
            setAdded: (part, added) =>
                set((state) => ({
                    added: { ...state.added, [part]: added },
                    specified: withSpecified(
                        state.specified,
                        specifiedKey(part, ADDED)
                    )
                })),
            setTargets: (targets) => set({ targets }),
            setExcluded: (excluded) => set({ excluded }),
            setReplaced: (replaced) => set({ replaced }),
            // A new pick takes the old one's place
            setStopFace: (stopFace) => set({ stopFace: stopFace.slice(-1) })
        }),
        {
            name: "autoAssembly",
            version: 2,
            storage: createJSONStorage(() => localStorage),
            // Picks belong to the assembly open now, not the next one
            partialize: (state): Choices => ({
                form: state.form,
                mode: state.mode,
                screw: state.screw,
                rivet: state.rivet,
                parts: state.parts,
                added: state.added
            }),
            migrate: migrateChoices
        }
    )
);
