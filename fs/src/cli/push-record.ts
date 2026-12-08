/**
 * The push record: the line every push ends a Feature Studio's Onshape copy with, naming the branch it was pushed from
 * and the content hash (see `contentHash`) of what was pushed, without the line. It's written in the same call as the
 * contents, so it can't race another push. Pull, comparisons and `fs check` strip it, so it never reaches git.
 *
 * Push FeatureScripts in a Preview writes the same line (`src/backend/features/featurescript-push/imports.ts`).
 */

export interface PushRecord {
    branch: string;
    hash: string;
}

const RECORD_LINE = /\r?\n\/\/ Pushed by fs from (\S+): ([0-9a-f]{64})[ \t\r\n]*$/;

export function withRecord(code: string, record: PushRecord): string {
    return `${code}\n// Pushed by fs from ${record.branch}: ${record.hash}`;
}

/** A studio's contents without its push record, and the record, if it has one. */
export function splitRecord(code: string): { code: string; record: PushRecord | null } {
    const match = RECORD_LINE.exec(code);
    if (match === null) return { code, record: null };
    return { code: code.slice(0, match.index), record: { branch: match[1]!, hash: match[2]! } };
}

export function stripRecord(code: string): string {
    return splitRecord(code).code;
}
