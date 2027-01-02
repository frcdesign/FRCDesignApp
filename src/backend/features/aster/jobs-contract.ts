/** What an agent asks of the browser tab its person has a robot open in. A leaf the tab's worker imports too. */

/** A change to one of the files a robot is designed in: all of it, some of it, or its removal. */
export interface FileChange {
    /** As the robot's source names it. */
    path: string;
    /** All of the file as it is now. */
    content?: string;
    /** Each replaces text that's in the file exactly once. */
    edits?: TextEdit[];
    isDeleted?: boolean;
}

interface TextEdit {
    old: string;
    new: string;
}

/** Changes to one version's files. */
export interface ChangedFiles {
    /** The version they were made to, or 0 for a robot with none. */
    base: number;
    /** In the order they were made. */
    files: FileChange[];
}

export interface CheckRequest extends ChangedFiles {
    kind: "check";
    /** The assembly inside the robot to check by itself, which is quicker. */
    only?: string;
}

export interface NearRequest extends ChangedFiles {
    kind: "near";
    /** What to look around, by its id or name. */
    part: string;
    /** As a check's. */
    only?: string;
}

export interface QueryRequest extends ChangedFiles {
    kind: "query";
    /** JavaScript, which the tab runs in the sandbox that a team's checks run in. */
    script: string;
    /** As a check's. */
    only?: string;
}

export interface PublishRequest extends ChangedFiles {
    kind: "publish";
    /** What changed and why. */
    note: string;
    /** The robot's comments it answers, by id. */
    comments?: string[];
}

export interface FindRequest {
    kind: "find";
    words: string;
    vendor?: string;
}

export interface OptionsRequest {
    kind: "options";
    part: string;
    choices: Record<string, string>;
}

export type JobRequest =
    | CheckRequest
    | NearRequest
    | QueryRequest
    | PublishRequest
    | FindRequest
    | OptionsRequest;

/** `POST /api/designs/:designId/jobs/next`: what's waiting for this tab, if anything is. */
export interface NextJobOut {
    job?: { id: string; request: JobRequest };
}

/** `PUT /api/designs/:designId/jobs/:jobId/answer`. */
export type JobAnswer =
    | { result: unknown }
    /** In words for the agent. */
    | { error: string };

/** A tab says it's still on a job this often. A browser wakes a hidden tab at least once a minute. */
export const JOB_BEAT_MS = 20_000;
/** A job whose tab has said nothing for this long is another's to take. */
export const JOB_LEASE_MS = 90_000;
/** What a tab can answer with, in letters. */
export const MAX_ANSWER_LENGTH = 400_000;

/** The query parameter a tab publishes with, in place of a key. */
export const JOB_PARAM = "job";
