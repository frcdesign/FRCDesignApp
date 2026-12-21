/** What the environment routes send and take. A leaf the frontend imports. */
import { EnvironmentKind } from "./environment";

/** GET /api/environment: which deployment this is, for the banner and Emulate Onshape. */
export interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A Preview's pull request; undefined elsewhere. */
    pr?: {
        number: number;
        url: string;
    };
    /** Whether the Worker answers for the emulated document (`lib/onshape/emulated/`). */
    emulatesOnshape: boolean;
}
