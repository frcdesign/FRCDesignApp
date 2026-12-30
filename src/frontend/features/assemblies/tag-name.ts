import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import { m } from "../../paraglide/messages";

export function tagName({ kind, part: id }: TaggedGeometry): string {
    const part = labelOf(id);
    switch (kind) {
        case "edge":
            return m.assemblyViewerTagEdge({ part });
        case "circle":
            return m.assemblyViewerTagCircle({ part });
        case "face":
            return m.assemblyViewerTagFace({ part });
    }
}

/** Closer than this is the same place, in meters. */
const SAME_PLACE = 1e-6;

export function isSameTag(a: TaggedGeometry, b: TaggedGeometry): boolean {
    const isThere =
        a.kind === "circle" &&
        Math.hypot(...a.at.map((each, i) => each - b.at[i])) < SAME_PLACE;
    return a === b || (a.kind === b.kind && a.part === b.part && isThere);
}
