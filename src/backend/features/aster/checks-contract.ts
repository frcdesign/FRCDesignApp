/** What the frontend shares of the checks' review: a leaf, as `contract.ts` is. */
import type {
    ArticlePart,
    CheckId,
    Finding
} from "../../../../skill/src/assembly/report.ts";
import type { Guide, GuideId } from "../../../../skill/src/assembly/guides.ts";

/** What the checks are marked and commented on under, as an article is under its topic. */
export const CHECKS_TOPIC = "checks";

/** One thing a check says. What it only knows once it has looked is in brackets. */
export type SaidFinding = Pick<Finding, "severity" | "message" | "fix">;

/** A number a check goes by, and why it's that. */
export interface CheckLimit {
    value: string;
    about: string;
}

/** As `scripts/check-words.ts` reads them out of the checks' source. */
export interface CheckWords {
    findings: SaidFinding[];
    limits: CheckLimit[];
    /** Where its findings name one themselves. */
    guide?: GuideId;
}

export interface CheckOut extends CheckWords {
    id: CheckId;
    /** The part of the wiki its findings quote and link to. */
    article?: ArticlePart;
}

export interface GuideOut extends Guide {
    id: GuideId;
}

/** `GET /api/articles/checks`, for admins. */
export interface ChecksOut {
    /** What a mark names, so that none is put on words that changed since they were read. */
    version: number;
    checks: CheckOut[];
    /** What's shown under a finding with no article. */
    guides: GuideOut[];
}

/** What a guide is marked and commented on as, beside the checks. */
export function guidePiece(guide: GuideId): string {
    return `guide:${guide}`;
}
