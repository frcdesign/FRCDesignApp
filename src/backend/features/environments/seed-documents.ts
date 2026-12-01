/** seed.toml, read at build time: what the seed loads. */
import fsToml from "../../../../fs.toml?raw";
import seedToml from "../../../../seed.toml?raw";
import { readManifest } from "./seed-manifest";

export const SEED_MANIFEST = readManifest(seedToml, fsToml);
