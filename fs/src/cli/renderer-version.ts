/**
 * The renderer's version, part of every cached file's key. Bump it whenever what a render writes may change: the
 * evaluator, the mesher, the rasterizer, the STEP writer, std, or opencascade.js. A leaf, so FRCDesignApp's check that
 * its copy matches reads it alone.
 */
export const RENDERER_VERSION = 2;

/** A rendered configuration's files, by kind, as `fs render --all` names them. */
export type PartFileKind = "300x300" | "70x40" | "step" | "mesh" | "json";
export const PART_FILE_KINDS: readonly PartFileKind[] = ["300x300", "70x40", "step", "mesh", "json"];
