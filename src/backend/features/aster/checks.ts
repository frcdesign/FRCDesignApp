/** What Aster's checks and guides say, for the wiki's admins to review as they do its articles. */
import { HttpStatus } from "http-status-ts";
import type { Pieces } from "../../../../skill/src/assembly/article-marks.ts";
import { articleFor } from "../../../../skill/src/assembly/articles.ts";
import {
    type GuideId,
    guideFor,
    GUIDES
} from "../../../../skill/src/assembly/guides.ts";
import { CHECK_IDS, titleOf } from "../../../../skill/src/assembly/report.ts";
import { handledError } from "../../lib/api-error";
import { CHECK_WORDS } from "./check-words.gen";
import {
    CHECKS_TOPIC,
    type ChecksOut,
    type CheckWords,
    guidePiece
} from "./checks-contract";

const NO_WORDS: CheckWords = { findings: [], limits: [] };

const ALL_CHECKS: ChecksOut["checks"] = CHECK_IDS.toSorted((a, b) =>
    titleOf(a).localeCompare(titleOf(b))
).map((id) => {
    const { guide = guideFor(id), ...words } = CHECK_WORDS[id] ?? NO_WORDS;
    return { id, ...words, guide, article: articleFor(id) };
});

const ALL_GUIDES: ChecksOut["guides"] = Object.entries(GUIDES).map(
    ([id, guide]) => ({ id: id as GuideId, ...guide })
);

/** Each check and guide as what's marked on its own: its words and limits, and not where it links. */
export const CHECK_PIECES: Pieces = {
    ...Object.fromEntries(
        ALL_CHECKS.map(({ id, findings, limits }) => [id, { findings, limits }])
    ),
    ...Object.fromEntries(
        ALL_GUIDES.map(({ id, title, points }) => [
            guidePiece(id),
            { title, points }
        ])
    )
};

/** A number that changes with any of it, as an article's version does. */
function versionOf(pieces: Pieces): number {
    let hash = 0;
    for (const letter of JSON.stringify(pieces)) {
        hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
    }
    return hash + 1;
}

export const CHECKS: ChecksOut = {
    version: versionOf(CHECK_PIECES),
    checks: ALL_CHECKS,
    guides: ALL_GUIDES
};

/** As long as they still say what someone read. */
export function getUnchangedChecks(version: number): Pieces {
    if (version === CHECKS.version) return CHECK_PIECES;
    throw handledError(
        "The checks changed since you opened them. Reload the page.",
        HttpStatus.CONFLICT
    );
}

/** What of them can be commented on, as files are of a robot. */
export function commentableChecks(): { file: string }[] {
    return Object.keys(CHECK_PIECES).map((id) => ({
        file: `${CHECKS_TOPIC}#${id}`
    }));
}
