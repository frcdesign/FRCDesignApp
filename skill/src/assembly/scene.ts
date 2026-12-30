/** An assembly as the viewer draws it. A leaf, which the viewer imports for its types. */

import type { Motion, Place } from "./motion.ts";
import type { Dialog, DialogSettings } from "../../../fs/src/cli/dialog.ts";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";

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
    /** Holds the place of a part still to be designed. */
    | "mockup"
    /** Held by the robot, and not part of it. */
    | "game-piece";

/** What a made part's file says of it, named for people by the viewer. */
export type ParameterField =
    | "stock"
    | "size"
    | "height"
    | "width"
    | "depth"
    | "wall"
    | "length"
    | "firstHole"
    | "profile"
    | "across"
    | "boreProfile"
    | "bore"
    | "boreDepth"
    | "tap"
    | "teeth"
    | "links"
    | "pitch"
    | "pressureAngle"
    | "helix"
    | "thickness"
    | "adapter"
    | "belt"
    | "beltWidth"
    | "flanges"
    | "seat"
    | "seatDepth"
    | "corner"
    | "pattern"
    | "tab"
    | "rib"
    | "spacing"
    | "diameter";

export type ParameterOption =
    | "round"
    | "hex"
    | "small"
    | "medium"
    | "large"
    | "triangles"
    | "squares"
    | "truss";

/** One thing a part was made with. */
export type SceneParameter =
    | {
          field: ParameterField;
          value: ParameterValue;
          /** Where its part's entry says it, as `lighten.rib`. Absent where it's worked out, or an older command published it. */
          at?: string;
          /** What it's listed under: a hub's layers count from 1. */
          group?: "lightening" | { layer: number };
      }
    /** Every hole of one size. */
    | { hole: { meters: number; tap?: string; count: number } };

export type ParameterValue =
    | { meters: number }
    | { degrees: number }
    | { number: number }
    | { text: string }
    | { option: ParameterOption };

export interface SceneModel {
    name: string;
    /** The same in every version for the same thing. Absent where an older command published it. */
    shape?: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    massGrams?: number;
    /** The feature or configuration it was made with, by its place in `dialogs`, and what was set in it. */
    made?: { dialog: number; settings: DialogSettings; feature?: string };
    /** What else its file says of it. Absent, as `made` is, where there's none, or an older command published it. */
    parameters?: SceneParameter[];
    /** Two opposite corners of the box around it, in meters. */
    bounds: PageMesh["bounds"];
    /** Absent where it's in one of the scene's `packs`. */
    mesh?: PageMesh;
    /** Which of the scene's `packs` its mesh is in, and its place there. */
    packed?: [number, number];
}

export interface ScenePart {
    id: string;
    /** What the file calls it, which every copy shares. */
    entry: string;
    category: PartCategory;
    /** A robot is weighed without it. */
    isBattery?: boolean;
    /** What's done to it once bought. */
    modified?: string;
    /** Its index in `models`. */
    model: number;
    /** By pose, its X, Y and Z axes, then its origin in meters. A pose it's left out of isn't there. */
    placed: Partial<Record<string, number[]>>;
    /** What it's mounted on, once each: none for the origin. Absent where an older command published it. */
    on?: SceneMount[];
    /** What moves it, in millimeters. Absent where nothing does. */
    place?: Place;
}

export interface SceneMount {
    /** The part's or assembly's name, without what it's in. */
    part: string;
    /** Its hole or connector. */
    at?: string;
}

/** What can be moved, and how far each pose moves it, by its id. */
export interface SceneMotion extends Motion {
    poses: Record<string, Record<string, number>>;
}

export interface SceneAssembly {
    id: string;
    name: string;
    /** What opens it: its `AssemblyDocument`'s. */
    file: string;
}

/** Parts listed together. */
export interface SceneFolder {
    /** Its name, after those of the assemblies it's in. */
    id: string;
    /** The entries and assemblies in it. */
    entries: string[];
}

/** How far a robot may go, in meters. */
export interface SceneLimits {
    /** The frame perimeter's corners, seen from above, counterclockwise. */
    frame: [number, number][];
    reach: number;
    height?: number;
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
    /** Those its models were made with. */
    dialogs?: Dialog[];
    parts: ScenePart[];
    /** Absent from a robot published before parts could be dragged. */
    motion?: SceneMotion;
    /** The assemblies inside it, at any depth. A part's id starts with those it's in. */
    assemblies: SceneAssembly[];
    /** At any depth. */
    folders: SceneFolder[];
    /** Where the file says how far it may reach. */
    limits?: SceneLimits;
    /** The files its meshes are in, those of its largest parts first, where they come apart from it. */
    packs?: string[];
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
