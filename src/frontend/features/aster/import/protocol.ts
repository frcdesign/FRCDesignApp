import type {
    DesignManifest,
    DesignSource
} from "@backend/features/aster/contract";

/** What `import-worker.ts` is asked to make a robot of. */
export interface ImportRequest {
    /** The robot's, which its files are named for. */
    name: string;
    /** A STEP file of a whole assembly. */
    step: Blob;
    libraryUrl: string;
}

/** What's going on: each takes a while. */
export type ImportStage = "reading" | "matching" | "building" | "uploading";

/** A robot ready to publish, and what became of its parts. */
export interface ImportedRobot {
    manifest: DesignManifest;
    source: DesignSource;
    files: Map<string, Uint8Array<ArrayBuffer>>;
}

export type ImportReply =
    | { stage: ImportStage }
    | { robot: ImportedRobot }
    | {
          error: string;
          /** Whether it's about the file, in words for whoever chose it. */
          isExpected: boolean;
          stack?: string;
      };
