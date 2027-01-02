import type { DesignDocument } from "@backend/features/aster/contract";
import type { JobRequest } from "@backend/features/aster/jobs-contract";
import type { Rename } from "../../../../../skill/src/assembly/relink.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { UploadedRobot } from "../uploaded-robot";

/** The version an agent's changes are to. */
export interface BaseVersion {
    /** The whole robot's file. Absent for a robot with no version yet. */
    top?: string;
    /** The text of each file, by its path. */
    files: Record<string, string>;
    /** What it looked like, to tell what a publish renames. */
    documents: (Pick<DesignDocument, "file" | "name"> & {
        scene: AssemblyScene;
    })[];
}

/** The robot with some of its sizes changed, for a person to look at before any of it is saved. */
export interface ResizeRequest {
    kind: "resize";
    /** The version whose sizes they are. */
    base: number;
    /** What each is now, by its id in the scene. */
    sizes: Record<string, number>;
}

/** What `agent-worker.ts` is asked, one at a time. */
export interface WorkRequest {
    robotId: string;
    request: JobRequest | ResizeRequest;
    /** For what's done to a version's files. */
    base?: BaseVersion;
    libraryUrl: string;
}

export type WorkReply =
    /** What the agent asked to know. */
    | { result: unknown }
    /** A robot to publish, and what the agent is told of it. */
    | { built: UploadedRobot; renames: Rename[]; problems: number }
    | {
          error: string;
          /** Whether it's about what the agent sent, in words for it. */
          isExpected: boolean;
          stack?: string;
      };
