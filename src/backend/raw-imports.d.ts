/** seed.toml and fs.toml, which the seed reads; see `environments/seed-documents.ts`. */
declare module "*.toml?raw" {
    const source: string;
    export default source;
}

/** The branch's FeatureScripts, for Push FeatureScripts; see `scripts/featurescripts-bundle.ts`. */
declare module "virtual:featurescripts-bundle" {
    const bundle: import("./features/featurescript-push/bundle").FeatureScriptBundle;
    export default bundle;
}

/** FeatureScript the Worker sends Onshape to evaluate, imported as its source text. */
declare module "*.fs?raw" {
    const source: string;
    export default source;
}

/** The plugin's references, which agents connected to Aster read too. */
declare module "*.md?raw" {
    const source: string;
    export default source;
}
