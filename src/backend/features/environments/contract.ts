/** What the environment routes send and take. A leaf the frontend imports. */
import { EnvironmentKind } from "./environment";

/** A real document the panel can open in outside Onshape; the Worker refuses every write to it (`lib/onshape/read-only.ts`). */
export interface DemoDocument {
    documentId: string;
    workspaceId: string;
    partStudioId: string;
    assemblyId: string;
}

/** GET /api/environment: which deployment this is, for the banner and demo mode. */
export interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A Preview's pull request; undefined for the seed's Preview. */
    pr?: {
        number: number;
        url: string;
    };
    /** In a pull request's Preview, once every `DEMO_*` id is set. */
    demo?: DemoDocument;
}
