/** Which deployment this Worker is. A leaf the frontend imports. */

export enum EnvironmentKind {
    PRODUCTION = "production",
    /** staging.frcdesign.org: the picker, and the backend holding every non-production token. */
    STAGING = "staging",
    /** One pull request's Worker Preview. */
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

/** Everywhere but production, which is for people's own documents. */
export function emulatesOnshape(kind: EnvironmentKind): boolean {
    return kind !== EnvironmentKind.PRODUCTION;
}
