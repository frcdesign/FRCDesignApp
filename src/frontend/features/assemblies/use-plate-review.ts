import { useLocalStorage } from "@mantine/hooks";
import { useMemo, useState } from "react";
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import { EMPTY_DRAFT, type PlateDraft } from "./plate-draft";
import { useCommentDraft } from "./use-comment-draft";
import { isPocketed, platesOf, type Plate } from "./plates";
import { isSameTag } from "./tag-name";

const NO_DRAFTS: Record<string, PlateDraft> = {};

/** One of the plates, and the copy it's drawn as. */
export interface ReviewedPlate {
    plate: Plate;
    part: ScenePart;
}

export interface PlateReviewState {
    /** In the order they're gone through, the pocketed ones first. */
    plates: ReviewedPlate[];
    /** Whether some are pocketed and some aren't. */
    canFilter: boolean;
    isPocketedOnly: boolean;
    setIsPocketedOnly: (isPocketedOnly: boolean) => void;
    /** The one that's open, by its index. */
    index?: number;
    /** The one last open, to go on from. */
    lastIndex: number;
    /** What's written on the open one. */
    draft: PlateDraft;
    onDraft: (change: (draft: PlateDraft) => PlateDraft) => void;
    /** Tags an edge or face of it, or no longer. */
    onTag: (tag: TaggedGeometry) => void;
    /** Past the last is back to all of them. */
    open: (index: number) => void;
    close: () => void;
}

/** Which of a robot's plates is being looked at, and what's written on each and not sent. */
export function usePlateReview(
    scene: AssemblyScene,
    /** What keeps its words apart from another's. */
    about: string
): PlateReviewState {
    const [isPocketedOnly, setIsPocketedOnly] = useLocalStorage({
        key: "plate-review-pocketed-only",
        defaultValue: false,
        getInitialValueInEffect: false
    });
    /** By its first copy, which is what's kept if the robot changes meanwhile. */
    const [openId, setOpenId] = useState<string>();
    const [lastId, setLastId] = useState<string>();
    const [drafts, setDrafts] = useCommentDraft<Record<string, PlateDraft>>(
        `${about} plates`,
        NO_DRAFTS
    );
    const all = useMemo(() => {
        const byId = new Map(scene.parts.map((part) => [part.id, part]));
        return platesOf(scene).map(
            (plate): ReviewedPlate => ({
                plate,
                part: byId.get(plate.parts[0])!
            })
        );
    }, [scene]);
    const pocketed = all.filter(({ plate }) => isPocketed(plate));
    // A robot published before that was measured has none to tell apart
    const canFilter = pocketed.length > 0 && pocketed.length < all.length;
    const plates =
        canFilter && isPocketedOnly
            ? pocketed
            : [...pocketed, ...all.filter(({ plate }) => !isPocketed(plate))];
    const indexOf = (id: string | undefined) =>
        plates.findIndex(({ part }) => part.id === id);
    const index = indexOf(openId);
    const onDraft: PlateReviewState["onDraft"] = (change) => {
        if (openId === undefined) return;
        setDrafts((drafts) => ({
            ...drafts,
            [openId]: change(drafts[openId] ?? EMPTY_DRAFT)
        }));
    };
    return {
        plates,
        canFilter,
        isPocketedOnly,
        setIsPocketedOnly,
        index: index < 0 ? undefined : index,
        lastIndex: Math.max(indexOf(lastId), 0),
        draft: (openId && drafts[openId]) || EMPTY_DRAFT,
        onDraft,
        onTag: (picked) =>
            onDraft(({ text, tagged }) => {
                const others = tagged.filter(
                    (each) => !isSameTag(each, picked)
                );
                const isAlready = others.length < tagged.length;
                return {
                    text,
                    tagged: isAlready ? others : [...tagged, picked]
                };
            }),
        open: (next) => {
            const id = plates.at(next)?.part.id;
            setOpenId(next < plates.length ? id : undefined);
            if (id) setLastId(id);
        },
        close: () => setOpenId(undefined)
    };
}
