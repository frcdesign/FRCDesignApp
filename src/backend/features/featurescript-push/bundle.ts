/**
 * What a Preview's build bundles for Push FeatureScripts
 * (`virtual:featurescripts-bundle`, `scripts/featurescripts-bundle.ts`). A
 * leaf: the build imports its types.
 */
import type { RenderSource } from "../../../../fs/src/cli/render-part.ts";

/** A FeatureScript the branch changed, as the build bundled it. */
export interface BundledFile {
    /** Relative to the code folder, using /. */
    path: string;
    code: string;
    /** `contentHash` of the file at the merge-base; undefined if it wasn't there. */
    base?: string;
}

/** A studio of a bundled part set, as its definition's manifest holds it. */
export interface BundledStudio {
    name: string;
    feature: string;
    mateConnector?: string;
    topMateConnector?: string;
    bottomMateConnector?: string;
    groups?: { name: string; driver?: string; inputs: string[] }[];
    records: Record<string, unknown>[];
}

/** A part set the branch changed: its record, less what the push reads back from Onshape. */
export interface BundledPartSet {
    /** Its name in fs.toml. */
    set: string;
    /** What its tabs are named for, as a release's in the backend: `<tab> (<title>)`. */
    title: string;
    /** Its frontend document's id. */
    frontend: string;
    /** Its folder in the parts cache: `branch/<set>/<branch>-<commit>`. */
    partFiles: string;
    studios: Record<string, BundledStudio>;
    catalog: Record<string, unknown>;
    /** Holds each studio's fields, which the push builds it from, and its Feature Studio. */
    renderSource: BundledRenderSource;
}

/** A render source whose files are paths into the bundle's `sourceFiles`, which sets sharing a folder share. */
export type BundledRenderSource = Omit<RenderSource, "files"> & {
    files: string[];
};

/** A feature the branch changed: its record's fields, less where the push put it. */
export interface BundledFeature {
    /** Its Feature Studio, relative to the code folder. */
    path: string;
    featureType: string;
    name: string;
    description: string;
    sourceUrl?: string;
    autoAssembly: boolean;
    simplification: boolean;
    /** Its SVG. */
    icon?: string;
}

export interface FeatureScriptBundle {
    /** The branch named in push records. */
    branch: string;
    /** The commit it was built at. */
    commit: string;
    /** What the branch changed since its merge-base with staging, or every file on staging and main. */
    files: BundledFile[];
    /** Every FeatureScript and image in the code folder, which imports name; images are pushed by `fs`, never here. */
    paths: string[];
    /** The part sets the branch changed; none on staging and main. */
    partSets: BundledPartSet[];
    /** Every file the part sets' render sources read, by path from the repo root. */
    sourceFiles: Record<string, string>;
    /** The features the branch changed; none on staging and main. */
    features: BundledFeature[];
}

/** A part set's render source whole, as its release record stores it. */
export function renderSourceOf(
    bundle: FeatureScriptBundle,
    partSet: BundledPartSet
): RenderSource {
    return {
        ...partSet.renderSource,
        files: Object.fromEntries(
            partSet.renderSource.files.map((path) => {
                const code = bundle.sourceFiles[path];
                if (code === undefined) {
                    throw new Error(`The bundle has no ${path}`);
                }
                return [path, code];
            })
        )
    };
}

/** What `scripts/branch-records.ts` is asked to build. */
export interface BranchRecordsRequest {
    root: string;
    branch: string;
    sets: { set: string; partFiles: string }[];
    /** FeatureScripts, relative to the code folder. */
    features: string[];
}

/** A branch push's folder in the parts cache. */
export function branchPartFiles(
    set: string,
    branch: string,
    commit: string
): string {
    return `branch/${set}/${branch.replace(/[^A-Za-z0-9._-]/g, "-")}-${commit}`;
}
