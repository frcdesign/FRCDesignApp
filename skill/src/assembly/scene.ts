/** An assembly as the viewer draws it. A leaf, which the viewer imports for its types. */

import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import type { Report } from "./report.ts";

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
