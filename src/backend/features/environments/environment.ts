/** Which deployment this Worker is. A leaf the frontend imports. */

export enum EnvironmentKind {
    PRODUCTION = "production",
    /** staging.frcdesign.org: the picker, and the backend holding every non-production token. */
    STAGING = "staging",
    /** One Worker Preview in the previews account: a pull request's, or the seed's. */
    PREVIEW = "preview",
    /** `npm run dev`. */
    DEVELOPMENT = "development"
}

export function toEnvironmentKind(value: string | undefined): EnvironmentKind {
    return (
        Object.values(EnvironmentKind).find((kind) => kind === value) ??
        EnvironmentKind.DEVELOPMENT
    );
}
