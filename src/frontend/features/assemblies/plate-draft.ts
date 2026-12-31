import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";

/** A comment on a plate that isn't sent yet. */
export interface PlateDraft {
    text: string;
    tagged: TaggedGeometry[];
}

export const EMPTY_DRAFT: PlateDraft = { text: "", tagged: [] };
