/** An assembly as the viewer draws it. A leaf, which the viewer imports for its types. */

import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import type { Report } from "./report.ts";

/** How a part is got: bought, or how the team makes it. */
export type PartCategory =
    | "cots"
    | "stock"
    | "plate"
    /** A plate with pockets part of the way through. */
    | "pocketed"
    | "print"
    | "billet"
    | "lathe"
    | "other"
    /** A stand-in, for a part nobody has chosen yet. */
    | "undecided";

export interface SceneModel {
    name: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    massGrams?: number;
    mesh: PageMesh;
}

export interface ScenePart {
    id: string;
    /** What the file calls it, which every copy shares. */
    entry: string;
    category: PartCategory;
    /** What's done to it once bought. */
    modified?: string;
    /** Its index in `models`. */
    model: number;
    /** By pose, its X, Y and Z axes, then its origin in meters. */
    placed: Record<string, number[]>;
}

export interface SceneAssembly {
    id: string;
    name: string;
    /** What opens it: its `AssemblyDocument`'s. */
    file: string;
}

/** An assembly that can be shown by itself. */
export interface AssemblyDocument {
    /** Its path from the top assembly's folder. */
    file: string;
    name: string;
}

export interface AssemblyScene {
    name: string;
    units: "in" | "mm";
    poses: string[];
    models: SceneModel[];
    parts: ScenePart[];
    /** The assemblies inside it, at any depth. A part's id starts with those it's in. */
    assemblies: SceneAssembly[];
    report: Report;
}

/** What the local viewer is sent: an assembly as it now is, or what's wrong with its file. */
export type SceneUpdate =
    | {
          scene: AssemblyScene;
          /** The one in `scene`. */
          file: string;
          /** The top assembly, then each inside it. */
          documents: AssemblyDocument[];
      }
    | { error: string };
