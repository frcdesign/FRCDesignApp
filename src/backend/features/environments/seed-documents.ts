/** seed.toml, read at build time: what the seed loads, and what staging lets the seed's grant read. */
import fsToml from "../../../../fs.toml?raw";
import seedToml from "../../../../seed.toml?raw";
import { readManifest } from "./seed-manifest";

export const SEED_MANIFEST = readManifest(seedToml, fsToml);

/** Every document the seed's build reads. */
export function seedDocumentIds(): string[] {
    const ids = SEED_MANIFEST.groups.map((group) => group.documentId);
    if (SEED_MANIFEST.featureScriptsDocumentId !== undefined) {
        ids.push(SEED_MANIFEST.featureScriptsDocumentId);
    }
    return [...new Set(ids)];
}
