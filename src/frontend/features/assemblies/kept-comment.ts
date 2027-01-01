import {
    readSessionStorageValue,
    removeSessionStorageValue,
    writeSessionStorageValue
} from "@mantine/hooks";
import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import type { Pin } from "./assembly-stage";

/** What a comment that's being written is about. Its words are a `useCommentDraft`. */
export interface KeptComment {
    /** The ids of the picked parts. */
    parts: string[];
    tagged: TaggedGeometry[];
    touched?: Pin;
}

const keyOf = (about: string) => `comment-open ${about}`;

/** The one that was open when the page last went, as a phone reloads a tab it has put away. */
export function readKeptComment(about: string): KeptComment | undefined {
    return readSessionStorageValue<KeptComment | undefined>({
        key: keyOf(about)
    });
}

/** Without one, none is open. */
export function keepComment(
    about: string,
    comment: KeptComment | undefined
): void {
    const key = keyOf(about);
    if (comment) writeSessionStorageValue({ key, value: comment });
    else removeSessionStorageValue({ key });
}
