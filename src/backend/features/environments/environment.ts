/** Which deployment this Worker is. A leaf the frontend imports. */

export enum EnvironmentKind {
    PRODUCTION = "production",
    /** The default build behind staging.frcdesign.org, and the selector and OAuth broker. */
    STAGING = "staging",
    /** One pull request's own Worker. */
    PR = "pr",
    /** Where the PR environments' seed is built. */
    SEED = "seed",
    /** `npm run dev`. */
    DEVELOPMENT = "development"
}

export function toEnvironmentKind(value: string | undefined): EnvironmentKind {
    return (
        Object.values(EnvironmentKind).find((kind) => kind === value) ??
        EnvironmentKind.DEVELOPMENT
    );
}
