/** An assembly as the viewer draws it. A leaf, which the viewer imports for its types. */

import type { Cable, Run, WirePath } from "./file.ts";
import type { Vec3 } from "./frames.ts";
import type { LoopWheel } from "./loop-path.ts";
import type { Motion, Place } from "./motion.ts";
import type { TimedMotor } from "./travel-time.ts";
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

/** What a flat part of one thickness is, such as one cut from sheet. */
export interface PlateShape {
    /** In millimeters. */
    thickness: number;
    /** The way it faces, in the part's own axes. */
    normal: Vec3;
    /** Inside its outline, pockets and holes and all, in square millimeters. */
    area: number;
    /** How much of what's inside its outline is pockets and holes, from 0 to 1. */
    cutAway: number;
}

export interface SceneModel {
    name: string;
    /** The same in every version for the same thing. Absent where an older command published it. */
    shape?: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    massGrams?: number;
    /** Absent where it isn't one, is bought, or an older command published it. */
    plate?: PlateShape;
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
    /** Whether that's only a guess from its shape, as its file doesn't say. */
    isGuess?: boolean;
    /** A robot is weighed without it. */
    isBattery?: boolean;
    /** What's done to it once bought. */
    modified?: string;
    /** Its index in `models`. */
    model: number;
    /** By pose, its X, Y and Z axes, then its origin in meters. A pose it's left out of isn't there. */
    placed: Partial<Record<string, number[]>>;
    /** What moves it, in millimeters. Absent where nothing does. */
    place?: Place;
    /** Only a belt's, chain's, cable's or spring's: the ids of the parts it goes around, in order. Absent where an older command published it. */
    run?: Pick<Run, "type"> & { around: string[]; loop?: SceneLoop };
    /** How it turns with its train. Absent where nothing here drives it, or it's what the train moves. */
    spin?: SceneSpin;
}

/** Everything that gears, belts and chains turn together, at speeds that are each a share of its fastest's. */
export interface SceneTrain {
    /** The id of a motor that drives it. */
    motor?: string;
    /** How many times that motor turns for each turn of its fastest part. */
    motorTurns?: number;
    /** What it moves, by index, and how far its fastest part turns for each of that one's amount, in radians. */
    mover?: { index: number; turns: number };
    /** What else slides on the same belt. Each adds to how far that turns. */
    also?: { index: number; turns: number }[];
}

export interface SceneSpin {
    /** Its index in `trains`. */
    train: number;
    /** How many times it turns for each turn of its train's fastest part. */
    turns: number;
    /** What it turns about, in its own axes and millimeters. */
    origin: Vec3;
    axis: Vec3;
    /** How much further around it has to be, in radians, for its teeth to go between those they meet. */
    clocked?: number;
}

/** A belt's or chain's shape in its own XY plane, in millimeters. */
export interface SceneLoop {
    /** Its idler last, if it has one. */
    wheels: LoopWheel[];
    pitch: number;
    /** How far it reaches inside and outside its pitch line. */
    inside: number;
    outside: number;
    width: number;
    /** The angle a link's pin or tooth starts at on one of its wheels, by index. */
    fits?: { wheel: number; angle: number };
    /** What slides its idler, by index, and which way that goes for each of its amount, in millimeters. */
    slides?: { mover: number; by: [number, number] };
    /** Where an inline tensioner joins it, which goes along with it. */
    joined?: { part: string; from: [number, number]; to: [number, number] };
    /** Where else it stops and starts again. */
    breaks?: { from: [number, number]; to: [number, number] }[];
    /** What drives it, and how many of its links go past, counterclockwise, for each radian of that train. */
    train?: { index: number; links: number };
}

/** What moving something by itself takes, in SI units: by its angle for a turn, and in meters for a slide. */
export interface SceneDrive {
    /** Its id. */
    mover: string;
    /** How far it goes, as its amounts are. */
    range: [number, number];
    motors: TimedMotor[];
    /** What holds it back going up its range, and what it takes to speed up, at even steps from one end to the other. */
    loads: number[];
    inertias: number[];
    /** How many parts it carries that nothing says the mass of. */
    unweighed?: number;
}

/** What can be moved, and how far each pose moves it, by its id. */
export interface SceneMotion extends Motion {
    poses: Record<string, Record<string, number>>;
}

/** What a robot does one pose after another, such as a climb. */
export interface SceneSequence {
    name: string;
    /** The id of the mover that says how far along it is: 1 at its first step, 2 at the next. */
    mover: string;
    /** The pose each step is in. */
    steps: string[];
    /** How far each driver is at each stop from the first step to the last, the same time apart. */
    stops: Record<string, number>[];
    /** The game piece it takes along, by id. */
    piece?: {
        part: string;
        /** Every part that shows the same one, of which only `part` is drawn. */
        shownBy: string[];
        /** The wheels and belts that touch it on the way. */
        touching: string[];
    };
}

/** A named size in its files, and what formulas give from it. */
export interface SceneSize {
    /** Its file, from the top assembly's folder, then its name. */
    id: string;
    name: string;
    value: number;
    unit: "in" | "mm" | "deg" | "count";
    /** Only one that's worked out from others: `height - 4`. */
    formula?: string;
    why?: string;
    /** What it goes up by. */
    step?: number;
    /** The entries and assemblies it sizes or places. */
    sets: string[];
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

/** Where a wire ends. */
export interface SceneTerminal {
    part: string;
    /** Its connector there. Absent where the file only names the part. */
    terminal?: string;
}

/** A wire from one device to another, whole where two meet in a joint. */
export interface SceneLink {
    /** Absent, as all but its ends are, where the file only says that the two are wired. */
    wire?: Cable["wire"];
    /** In AWG. Absent where it's its kind's own. */
    gauge?: number;
    /** Which one of a pair it is. Absent for both. */
    conductor?: Cable["conductor"];
    /** The connector it goes through on its way. */
    joint?: Cable["joint"];
    from: SceneTerminal;
    /** Absent where nothing plugs into its joint. */
    to?: SceneTerminal;
    /** The ids of what's drawn of it. None where it isn't routed. */
    parts: string[];
}

/** What's wired to what. */
export interface SceneWiring {
    links: SceneLink[];
    /** The parts that are two halves of one connector. */
    mated: [string, string][];
    /** What each device is for, such as `robot-controller`, by its part's id, where that's known. */
    roles: Record<string, string>;
    /** What wires can be run on. Absent, as the rest are, from a robot published before they were worked out. */
    boards?: SceneBoard[];
    paths?: SceneWirePath[];
    ties?: SceneTie[];
    /** The wires no path takes all the way. */
    unreached?: string[];
}

/** A plate or tube to run wires on. */
export interface SceneBoard {
    part: string;
    /** Which way a plate's top faces, in its own axes. Absent for a tube. */
    top?: Vec3;
    /** How far along that its two sides are, in meters. */
    heights?: [number, number];
    /** Whether wires are on it, or electronics are. */
    isUsed?: boolean;
}

/** A path that wires share, as its file has it. */
export interface SceneWirePath {
    id: string;
    /** What it's on. Absent where it only goes through what it names. */
    part?: string;
    face?: WirePath["face"];
    under?: boolean;
    /** In what it's on's axes, or the robot's, in meters. */
    line: Vec3[];
    /** The wires along it, by their names in the file, and the ties and holes they go through there. */
    wires: string[];
    places: string[];
}

/** A zip tie. */
export interface SceneTie {
    /** As a wire's `through` has it, with the assemblies it's in. */
    id: string;
    part: string;
    /** In that part's axes, in meters. */
    at: Vec3;
    /** The way its wires run, and out from what they lie on. */
    along: Vec3;
    out: Vec3;
    wires: string[];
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
    /** The pose it starts a match in, where that isn't the first. */
    startingPose?: string;
    /** The pose it's first shown in, where that isn't the one it starts in. */
    shownPose?: string;
    models: SceneModel[];
    parts: ScenePart[];
    /** Absent from a robot published before parts could be dragged. */
    motion?: SceneMotion;
    /** Absent where there are none, or from a robot published before there could be. */
    sequences?: SceneSequence[];
    /** Absent from a robot published before its gears could turn. */
    trains?: SceneTrain[];
    /** Those whose motors, gearing and springs are all known. Absent from a robot published before they were worked out. */
    drives?: SceneDrive[];
    /** The assemblies inside it, at any depth. A part's id starts with those it's in. */
    assemblies: SceneAssembly[];
    /** At any depth. */
    folders: SceneFolder[];
    /** Absent where nothing is wired, or an older command published it. */
    wiring?: SceneWiring;
    /** Absent where there are none, or from a robot published before there could be. */
    sizes?: SceneSize[];
    /** Where the file says how far it may reach. */
    limits?: SceneLimits;
    /** Each two parts that touch as it starts, by index, lower first. Only the wiki's robots have it. */
    touching?: [number, number][];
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

/** The pose it's first shown in. */
export function firstPoseOf({
    shownPose,
    startingPose,
    poses
}: Pick<AssemblyScene, "shownPose" | "startingPose" | "poses">): string {
    return shownPose ?? startingPose ?? poses[0];
}
