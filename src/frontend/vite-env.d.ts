/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Dev-only: the access level granted, and so the one viewed by default. */
    readonly VITE_ACCESS_LEVEL_OVERRIDE?: string;
    /** The commit deployed, so each deploy's cached responses are its own. */
    readonly VITE_BUILD_ID?: string;
    /** What this build's parts are made by (`PrebuiltParts`). A dev server has none, as its code changes. */
    readonly VITE_PARTS_MADE?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
