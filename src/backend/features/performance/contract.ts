/** The waits the frontend times. A leaf the frontend imports. */

export enum ClientTiming {
    /** From Onshape opening the app to a library showing its parts. */
    LAUNCH = "launch",
    INSERT = "insert",
    DERIVE = "derive",
    /** A run's timings end when its finish reaches the browser. */
    AUTO_ASSEMBLY = "auto-assembly-run",
    VERSION_PUSH = "version-push",
    VERSION_PULL = "version-pull"
}

export enum TimingOutcome {
    SUCCESS = "success",
    PARTIAL = "partial",
    FAILED = "failed"
}

export interface TimingIn {
    timing: ClientTiming;
    outcome: TimingOutcome;
    durationMs: number;
}
