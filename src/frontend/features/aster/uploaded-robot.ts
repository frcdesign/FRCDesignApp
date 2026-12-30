import type {
    DesignManifest,
    DesignSource
} from "@backend/features/aster/contract";

/** A robot built in the browser, and the files it names by their hashes. */
export interface UploadedRobot {
    manifest: DesignManifest;
    source: DesignSource;
    files: Map<string, Uint8Array<ArrayBuffer>>;
}
