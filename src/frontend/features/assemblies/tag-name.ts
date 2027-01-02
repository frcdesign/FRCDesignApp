import type { TaggedGeometry } from "../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import { m } from "../../paraglide/messages";
import { sizeName } from "./size-name";

export function tagName({ kind, part: id, name }: TaggedGeometry): string {
    const part = labelOf(id);
    switch (kind) {
        case "edge":
            return m.assemblyViewerTagEdge({ part });
        case "circle":
            return m.assemblyViewerTagCircle({ part });
        case "face":
            return m.assemblyViewerTagFace({ part });
        case "tie":
            return m.electricalTagTie({ part });
        case "path":
            return name
                ? m.electricalTagNewPath({ path: sizeName(labelOf(name)) })
                : m.electricalTagPath({ part });
    }
}

/** Closer than this is the same place, in meters. */
const SAME_PLACE = 1e-6;

export function isSameTag(a: TaggedGeometry, b: TaggedGeometry): boolean {
    const isThere =
        (a.kind === "circle" || a.kind === "tie") &&
        Math.hypot(...a.at.map((each, i) => each - b.at[i])) < SAME_PLACE;
    return a === b || (a.kind === b.kind && a.part === b.part && isThere);
}
