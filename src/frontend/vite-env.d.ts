/// <reference types="vite/client" />

/** Released features' dialogs, by feature type: each an HTML page; see `scripts/featurescript-dialogs.ts`. */
declare module "virtual:featurescript-dialogs" {
    const dialogs: Record<string, () => Promise<{ default: string }>>;
    export default dialogs;
}

interface ImportMetaEnv {
    /** Dev-only: the access level granted, and so the one viewed by default. */
    readonly VITE_ACCESS_LEVEL_OVERRIDE?: string;
    /** The commit deployed, so each deploy's cached responses are its own. */
    readonly VITE_BUILD_ID?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
