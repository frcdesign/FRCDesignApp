/** FeatureScript the Worker sends Onshape to evaluate, imported as its source text. */
/** seed.toml and fs.toml, which the seed reads; see `environments/seed-documents.ts`. */
declare module "*.toml?raw" {
    const source: string;
    export default source;
}

declare module "*.fs?raw" {
    const source: string;
    export default source;
}
