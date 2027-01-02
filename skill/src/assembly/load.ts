import {
    acrossAt,
    aroundTubes,
    isMatching,
    matchedTo,
    withoutMatched
} from "./match.ts";
import {
    type MotorFace,
    tieConnectors,
    withMotors,
    withTies
} from "./mounts.ts";
import { withCorners, withWindowCorners } from "./corners.ts";
import { acrossThread } from "./clearance.ts";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Evaluator } from "../../../fs/src/eval/index.ts";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { type PageMesh, pageMesh } from "../../../fs/src/cli/page-mesh.ts";
import {
    type Color,
    markedHoles,
    meshPart,
    meshSolids,
    type PartMesh,
    tappedHoles
} from "../../../fs/src/cli/part-mesh.ts";
import { stepFile } from "../../../fs/src/cli/part-step.ts";
import { byPartNumber } from "../find.ts";
import { buildPart, chosen, partEvaluator } from "../get.ts";
import {
    type Electrical,
    findPart,
    type PartLibrary,
    PartsError
} from "../library.ts";
import {
    type AssemblyFile,
    type CableEntry,
    type EnergyChainEntry,
    type PartEntry,
    type RunEntry,
    type Units
} from "./file.ts";
import {
    type Frame,
    frame,
    inverse,
    norm,
    turnedAbout,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { type Geometry, geometryOf } from "./geometry.ts";
import { cableParts, isLoop } from "./cables.ts";
import {
    hasWirePaths,
    widenTies,
    type Wired,
    type WirePaths,
    wirePathsOf,
    withWirePaths
} from "./wire-paths.ts";
import { energyChainParts, isPiece } from "./energy-chains.ts";
import {
    framesOf,
    type Held,
    leadersOf,
    limitsNow,
    type Linkage,
    Mechanism,
    type Motion,
    type MotionJoint,
    type Mover,
    type Place,
    type Position,
    runFrame
} from "./motion.ts";
import { namedSprings, type Spring, springRuns } from "./springs.ts";
import { piecesOf } from "./rope-path.ts";
import { readSettings, type Settings } from "./settings.ts";
import type { FileSizes } from "./sizes.ts";
import { parseWithSizes } from "./parse.ts";
import { type Sequence, sequencesIn } from "./sequences.ts";
import { type Stage, stageAt } from "./stage.ts";
import { aroundNamed, eachFile } from "./names.ts";
import { type Made, Operations, type Stock } from "./operations.ts";
import { middleOfPulley, type RunPart, runParts } from "./runs.ts";
import {
    chainLink,
    isOperation,
    type LinkSize,
    makeShape,
    operationConnectors,
    operationShape,
    wholePlate,
    MM_IN,
    blankOf
} from "./shapes.ts";
import { isReaching, roomFor, soldFor } from "./reach.ts";
import { fitted, lengthsOf, threadDepthOf, withLength } from "./screw-fit.ts";
import { readable } from "./step-file.ts";
import { type Circle, type Named, placeAt, spacingOf } from "./spaced.ts";
import { length, PARALLEL, type World, worldOf } from "./world.ts";

export type FastenerKind = "screw" | "nut" | "washer" | "rivet" | "retainer";

/** What an entry makes: a library part, a shape or a STEP file, in its own axes and millimeters. */
export interface Model {
    /** The same for entries making the same thing. */
    key: string;
    name: string;
    /** The library's id for it, without which it's the team's own. */
    part?: string;
    vendor?: string;
    partNumber?: string;
    url?: string;
    material?: string;
    choices?: Record<string, string>;
    /** The inputs nobody chose. */
    defaulted?: string[];
    massGrams?: number;
    fastener?: FastenerKind;
    /** A plain solid of the right size, so what's inside it means nothing. */
    isStandIn: boolean;
    /** A screw's or nut's. */
    thread?: string;
    electrical?: Electrical;
    /** How long the stock it's cut from is sold, in millimeters. */
    soldLengthMm?: number;
    /** How thick a tube's walls are, in millimeters. */
    wallMm?: number;
    geometry: Geometry;
    /** Each one's frames: more than one for a pattern of holes. */
    connectors: Map<string, Frame[]>;
    taps: { at: Frame; thread: string }[];
    /** Without, its loader only measures. */
    drawn?: Drawn;
    /** Only where its loader exports. */
    exact?: Exact;
}

/** A part's exact surfaces, as STEP files of a solid each. */
export interface Exact {
    solids: string[];
    /** `#rrggbb`, where the files don't say themselves. */
    color?: string;
}

/** How a part looks, which takes longer to make than what a check needs. */
interface Drawn {
    mesh: PartMesh;
    page: PageMesh;
}

/** A built part as it's kept for another program. Its page is soon made again from its mesh. */
export interface KeptPart {
    model: Omit<Model, "drawn">;
    /** Only one that's drawn. */
    mesh?: PartMesh;
    tookMs: number;
}

/** Where a loader keeps what it builds. What it gives has to be what building it again would. */
export interface KeptParts {
    get: (key: string) => KeptPart | undefined;
    set: (key: string, part: KeptPart) => void;
}

/** What a library part is kept under, whichever of its choices were left at their defaults. */
export function libraryKey(
    part: string,
    combination: Readonly<Record<string, string>>
): string {
    return JSON.stringify([part, sortedEntries(combination)]);
}

/** What a part is kept under with how it looks, which is far more than what a check needs. */
export function drawnKey(key: string): string {
    return `drawn ${key}`;
}

function sortedEntries(
    choices: Readonly<Record<string, string>>
): [string, string][] {
    return Object.entries(choices).sort(([a], [b]) => (a < b ? -1 : 1));
}

export function drawnOf({ key, drawn }: Pick<Model, "key" | "drawn">): Drawn {
    if (!drawn) throw new Error(`${key} was only loaded to measure`);
    return drawn;
}

function drawnAs(mesh: PartMesh): Drawn {
    return { mesh, page: pageMesh(mesh) };
}

/** One entry of the file, or of an assembly in it, by the path of names to it. */
export interface Entry {
    id: string;
    /** The assembly it's in, `/` last, or nothing for the file itself. */
    folder: string;
    entry: PartEntry | RunEntry | EnergyChainEntry | CableEntry;
    units: Units;
    /** None for an assembly, which is only a place. */
    model?: Model;
    connectors: Model["connectors"];
    /** The file it names, if it's an assembly. */
    assembly?: Pick<SubAssembly, "name" | "path" | "file">;
    /** How to make one whose holes or edge match another part, once that's placed. Until then, it has only its other connectors. */
    makeMatched?: (entry: PartEntry) => void;
    /** How to make one that reaches another part, once that's placed, and why if none sold does. Until then, its length isn't its own. */
    makeLong?: (entry: PartEntry, unfit?: string) => void;
    unfit?: string;
}

/** An assembly inside another, by its entry's id. */
export interface SubAssembly {
    id: string;
    folder: string;
    entry: Entry["entry"];
    name: string;
    path: string;
    file: AssemblyFile;
}

/** One part, placed: an entry on several connectors is a part on each. */
export interface Part {
    id: string;
    entry: Entry;
    model: Model;
    /** Its model's key without the zip ties that wire paths put in it. */
    keyAsWritten?: string;
    /** Why no length sold fits it, for one that picks its own. */
    unfit?: string;
}

export interface Assembly {
    file: AssemblyFile;
    /** Its file's, or that of what it's in. */
    stage: Stage;
    settings: Settings;
    /** The library's checks that are scripts. */
    checks: PartLibrary["checks"];
    /** Every file it was read from. */
    paths: string[];
    libraryVersion: string;
    parts: Part[];
    /** Those of `parts` that are belts and chains. */
    runs: RunPart[];
    /** At any depth. */
    assemblies: SubAssembly[];
    /** What each file's formulas use, by its path. Only files with any. */
    sizes: ReadonlyMap<string, FileSizes>;
    /** `start` first. */
    poses: string[];
    /** What it does one pose after another. */
    sequences: Sequence[];
    /** Where each of `parts` is in a pose. */
    placed: (pose: string) => Frame[];
    /** Whether a pose leaves a game piece out. */
    isLeftOut: (part: Part, pose: string) => boolean;
    /** Where they are with entries moved this far, and nothing else. */
    placedAt: (amounts: Record<string, number>) => Frame[];
    /** The same, taking along what follows them and their linkages. None where a linkage can't go. */
    movedTo: (amounts: Record<string, number>) => Frame[] | undefined;
    /** Where that moves everything to, before any part is placed. */
    moveTo: (amounts: Record<string, number>) => Position | undefined;
    framesAt: (position: Position) => Frame[];
    /** Its own and those of the assemblies in it. */
    springs: Spring[];
    motion: Motion;
    /** What puts each of `parts` where it is, wherever the assembly has moved to. */
    places: Place[];
    positionIn: (pose: string) => Position;
    /** Each place a part's connector is, as `Part.connector`. */
    connectorAt: (reference: string) => Held[];
    /** How its wires' paths came out, where it has any. */
    wirePaths?: WirePaths;
    /** With the game pieces it holds, where they're left out of this. */
    whole?: Assembly;
    /** Where each of `assemblies` is in a pose. */
    placedAssemblies: (pose: string) => Frame[];
}

/** An assembly as it's built, without the game pieces shown in it, or its wires' loops, which hang clear of the rest. */
export function withoutPieces(assembly: Assembly): Assembly {
    const { parts, places, placed, placedAt, movedTo, framesAt } = assembly;
    const isKept = parts.map((part) => !isGamePiece(part) && !isLoop(part));
    if (isKept.every(Boolean)) return assembly;
    const kept = <T>(list: readonly T[]) => list.filter((_, i) => isKept[i]);
    return {
        ...assembly,
        whole: assembly,
        parts: kept(parts),
        places: kept(places),
        placed: (pose) => kept(placed(pose)),
        placedAt: (amounts) => kept(placedAt(amounts)),
        framesAt: (position) => kept(framesAt(position)),
        movedTo: (amounts) => {
            const frames = movedTo(amounts);
            return frames && kept(frames);
        }
    };
}

export function isGamePiece({
    entry: { entry }
}: Pick<Part, "entry">): boolean {
    return "gamePiece" in entry && entry.gamePiece === true;
}

/** kg/m³, and what color it's drawn. */
const MATERIALS: Record<string, { density: number; color: Color }> = {
    aluminum: { density: 2700, color: [0.68, 0.7, 0.73, 1] },
    steel: { density: 7850, color: [0.55, 0.57, 0.6, 1] },
    "stainless steel": { density: 8000, color: [0.66, 0.68, 0.7, 1] },
    titanium: { density: 4430, color: [0.6, 0.6, 0.62, 1] },
    brass: { density: 8500, color: [0.79, 0.66, 0.37, 1] },
    polycarbonate: { density: 1200, color: [0.95, 0.96, 0.97, 0.5] },
    acrylic: { density: 1180, color: [0.78, 0.87, 0.92, 1] },
    acetal: { density: 1410, color: [0.92, 0.92, 0.9, 1] },
    hdpe: { density: 950, color: [0.93, 0.93, 0.93, 1] },
    nylon: { density: 1140, color: [0.88, 0.87, 0.83, 1] },
    abs: { density: 1050, color: [0.35, 0.36, 0.39, 1] },
    petg: { density: 1270, color: [0.4, 0.42, 0.46, 1] },
    pla: { density: 1240, color: [0.4, 0.42, 0.46, 1] },
    asa: { density: 1070, color: [0.4, 0.42, 0.46, 1] },
    tpu: { density: 1210, color: [0.3, 0.31, 0.34, 1] },
    onyx: { density: 1200, color: [0.2, 0.2, 0.21, 1] },
    plywood: { density: 680, color: [0.83, 0.71, 0.53, 1] },
    "carbon fiber": { density: 1600, color: [0.2, 0.21, 0.23, 1] },
    rubber: { density: 1150, color: [0.24, 0.25, 0.27, 1] },
    webbing: { density: 700, color: [0.16, 0.16, 0.17, 1] },
    foam: { density: 45, color: [0.7, 0.14, 0.17, 1] },
    pvc: { density: 1400, color: [0.96, 0.96, 0.94, 1] }
};
type StepEntry = Extract<PartEntry, { step: string }>;
const UNKNOWN_COLOR: Color = [0.69, 0.72, 0.78, 1];
const LB = 453.59237;

type LibraryEntry = Extract<PartEntry, { part?: string; partNumber?: string }>;

/** What a library part's connectors are for, by which it can be mounted. */
const MAIN = "main";

interface LoaderOptions {
    /** Off, its parts can be checked but not shown, and load faster. */
    isDrawn?: boolean;
    /** Whether it keeps each part's exact surfaces, which few need. */
    isExact?: boolean;
    /** Parts built before. */
    cache?: KeptParts;
}

/** Loads assemblies, keeping each part built for the next time one is read. */
export class Loader {
    private readonly models = new Map<string, Model>();
    /** Library parts by the choices written, which their models say. */
    private readonly asChosen = new Map<string, Model>();
    private readonly evaluator: Evaluator;
    readonly operations: Operations;

    private readonly isDrawn: boolean;
    private readonly isExact: boolean;
    private readonly cache?: KeptParts;

    constructor(
        private readonly library: PartLibrary,
        { isDrawn = true, isExact = false, cache }: LoaderOptions = {}
    ) {
        this.isDrawn = isDrawn;
        this.isExact = isExact;
        // Exact surfaces aren't kept
        this.cache = isExact ? undefined : cache;
        this.evaluator = partEvaluator(library);
        this.operations = new Operations(this.evaluator);
    }

    load(path: string): Assembly {
        const bare = this.assemble(path);
        if (!hasWirePaths(bare)) return bare;
        const { wired, ...wirePaths } = wirePathsOf(
            bare,
            bare.heldBy,
            this.operations
        );
        const drawn = this.assemble(path, wired);
        const isWider = widenTies(wired, drawn);
        const made = isWider ? this.assemble(path, wired) : drawn;
        const written = new Map(bare.parts.map((part) => [part.id, part]));
        for (const part of made.parts) {
            part.keyAsWritten = written.get(part.id)?.model.key;
        }
        return { ...made, wirePaths };
    }

    /** With `wired`, what its wire paths add is in it. Without, if it has any, its wires are left out. */
    private assemble(
        path: string,
        wired?: ReadonlyMap<string, Wired>
    ): Assembly & { heldBy: Parameters<typeof wirePathsOf>[1] } {
        const start = resolve(path);
        const entries = new Map<string, Entry>();
        const settings = readSettings(dirname(start));
        const paths = settings.path
            ? [settings.path, ...settings.scripts.map(({ file }) => file)]
            : [];
        const sizes = new Map<string, FileSizes>();
        const file = this.read(start, "", entries, { paths, sizes }, [], wired);
        const poses = [
            "start",
            ...Object.keys(file.poses ?? {}).filter((name) => name !== "start")
        ];
        checkPoses(file, entries);
        if (!poses.includes(startingPoseOf(file))) {
            throw new PartsError(
                `startingPose is ${file.startingPose}, which isn't one of its poses`
            );
        }
        if (file.shownPose && !poses.includes(file.shownPose)) {
            throw new PartsError(
                `shownPose is ${file.shownPose}, which isn't one of its poses`
            );
        }
        const made: Part[] = [];
        const { held, joints, movers, heldBy } = placements(file, entries, {
            operations: this.operations,
            library: this.library
        });
        for (const entry of entries.values()) {
            if (entry.model === undefined) continue;
            const { model } = entry;
            held.get(entry.id)!.forEach((_, i, all) => {
                const id = all.length > 1 ? `${entry.id}#${i + 1}` : entry.id;
                made.push({ id, entry, model, unfit: entry.unfit });
            });
        }
        checkFixed(entries);
        const assemblies = [...entries.values()].flatMap(
            ({ id, folder, entry, assembly }) =>
                assembly ? [{ id, folder, entry, ...assembly }] : []
        );
        checkNames({ file, assemblies, parts: made });
        const ownPlaces = [...entries.values()].flatMap((entry) =>
            entry.model ? held.get(entry.id)! : []
        );
        this.fitScrews(made, ownPlaces, settings);
        const heldOf = new Map(made.map((part, i) => [part, ownPlaces[i]]));
        const runs = runParts(
            { file, assemblies, parts: made },
            (part) => heldOf.get(part)!.at,
            this.operations,
            (key, looks, make) =>
                this.kept(key, () => this.modelFrom(key, looks, make()))
        );
        const links = energyChainParts(
            { file, assemblies },
            heldBy,
            (id, size) => this.chainLink(id, size)
        );
        const runPieces = runs.flatMap((run): Part[] =>
            run.rope
                ? Array.from(
                      { length: piecesOf(run.rope.path) },
                      (_, index) => ({ ...run, index })
                  )
                : [run]
        );
        const placeOf = placeOfRun(heldOf);
        const parts = [...made, ...runPieces, ...links];
        const places = [
            ...ownPlaces,
            ...runs.flatMap((run) =>
                Array<Place>(run.rope ? piecesOf(run.rope.path) : 1).fill(
                    placeOf(run)
                )
            )
        ];
        for (const [chain, own] of Map.groupBy(links, (link) => link.chain)) {
            const place = { chain: chain.ends, path: chain.path };
            places.push(...own.map(() => place));
        }
        const motion: Motion = {
            movers,
            joints,
            linkages: linkagesIn({ file, assemblies }, movers, heldBy)
        };
        const mechanism = new Mechanism(motion);
        const [apart] = mechanism.apart();
        if (apart) {
            throw new PartsError(
                `${apart.id}'s connectors are ${length(apart.gap, file.units)} apart at the start`
            );
        }
        const isBare = !wired && hasWirePaths({ file, assemblies });
        const cables = isBare
            ? []
            : cableParts(
                  { file, assemblies },
                  heldBy,
                  [
                      mechanism.start,
                      ...poses
                          .filter((pose) => pose !== "start")
                          .map((pose) => mechanism.moveTo(movedIn(file, pose)))
                          .concat(
                              movers.flatMap(({ id, range }) =>
                                  (range ?? []).map((end) =>
                                      mechanism.moveTo({ [id]: end })
                                  )
                              )
                          )
                          .flatMap(({ position, isThere }) =>
                              isThere ? [position] : []
                          )
                  ],
                  [...new Set(links.map((link) => link.chain))].map(
                      (chain) => ({
                          ...chain,
                          link: links.find((link) => link.chain === chain)!
                              .model
                      })
                  ),
                  this.operations,
                  (key, make) => this.kept(key, make),
                  this.isDrawn
              );
        for (const { part, place } of cables) {
            parts.push(part);
            places.push(place);
        }
        for (const { part: wire } of cables) {
            if (!("cable" in wire) || !wire.cable.housing) continue;
            const { entry } = wire;
            const { id, part, at, on, joint } = wire.cable.housing;
            const made: Exclude<PartEntry, { assembly: string }> =
                typeof part === "string"
                    ? { part }
                    : {
                          step: `${part.model}.step`,
                          buy: part.buy,
                          massLb: part.massLb,
                          color: part.color,
                          fixedTo: [on]
                      };
            const model =
                typeof part === "string"
                    ? this.model(id, made, "mm", entry.folder)
                    : this.exported(id, made as StepEntry, part.model);
            parts.push({
                id,
                entry: {
                    id,
                    folder: entry.folder,
                    entry: made,
                    units: "mm",
                    model,
                    connectors: model.connectors
                },
                model
            });
            places.push({
                joint,
                at: typeof part === "string" ? at : within(at, part.at)
            });
        }
        checkRanges(file, motion);
        const framesAt = (position: Position) => {
            // All of an energy chain's links, or a rope's pieces, are in one place
            const found = new Map<Place, Frame[]>();
            return places.map((place, i) => {
                const part = parts[i];
                const frames = found.get(place) ?? framesOf(place, position);
                found.set(place, frames);
                return isPiece(part) ? frames[part.index] : frames[0];
            });
        };
        const moveTo = (amounts: Record<string, number>) => {
            const { position, isThere } = mechanism.moveTo(amounts);
            return isThere ? position : undefined;
        };
        const positions = new Map([["start", mechanism.start]]);
        const positionIn = (pose: string): Position => {
            const known = positions.get(pose);
            if (known) return known;
            const { position, isThere } = mechanism.moveTo(movedIn(file, pose));
            if (!isThere) {
                throw new PartsError(
                    `Pose ${pose} goes further than its linkages can`
                );
            }
            positions.set(pose, position);
            return position;
        };
        const known = new Map<string, Frame[]>();
        const placed = (pose: string): Frame[] => {
            const found = known.get(pose) ?? framesAt(positionIn(pose));
            known.set(pose, found);
            return found;
        };
        poses.forEach(positionIn);
        const connectorAt = (reference: string) =>
            heldBy("The robot", "", reference);
        return {
            file,
            sequences: sequencesIn({
                file,
                parts,
                places,
                poses,
                connectorAt,
                positionIn
            }),
            stage: stageAt(start, file),
            settings,
            checks: this.library.checks,
            paths,
            libraryVersion: this.library.version,
            parts,
            runs,
            assemblies,
            sizes,
            poses,
            placed,
            isLeftOut: ({ entry }, pose) =>
                Object.entries(file.poses?.[pose] ?? {}).some(
                    ([id, amount]) => amount === false && isIn(entry.id, id)
                ),
            placedAt: (amounts) =>
                framesAt(
                    mechanism.positionAt(
                        movers.map(({ id }) => amounts[id] ?? 0)
                    )
                ),
            movedTo: (amounts) => {
                const position = moveTo(amounts);
                return position && framesAt(position);
            },
            moveTo,
            framesAt,
            springs: [
                ...springRuns(runs, placeOf),
                ...namedSprings({ file, assemblies }, heldBy)
            ],
            motion,
            places,
            positionIn,
            connectorAt,
            heldBy,
            placedAssemblies: (pose) =>
                assemblies.map(
                    ({ id }) => framesOf(held.get(id)![0], positionIn(pose))[0]
                )
        };
    }

    /** Gives each screw that picks its own length the one for where it is. Each copy gets its own. */
    private fitScrews(
        parts: Part[],
        places: readonly Held[],
        settings: Settings
    ): void {
        const worlds = new Map<string, World[]>();
        /** Only what's in its own file, so that it's the same length wherever that file is used. */
        const worldsIn = (folder: string) => {
            const found =
                worlds.get(folder) ??
                parts.flatMap((part, i) =>
                    part.id.startsWith(folder)
                        ? [worldOf(part, places[i].at)]
                        : []
                );
            worlds.set(folder, found);
            return found;
        };
        const fits = parts.flatMap((part, i) => {
            const { entry, folder, units } = part.entry;
            if (!("length" in entry) || "shape" in entry) return [];
            const { length: asked, choices } = entry;
            const { fastener, thread, part: name } = part.model;
            if (fastener !== "screw" || !thread || !name || choices?.length) {
                throw new PartsError(
                    `${part.id}: length is for a screw from the library, without a length in its choices`
                );
            }
            const wanted =
                typeof asked === "object"
                    ? asked.threads * MM_IN[units]
                    : threadDepthOf(settings);
            const inside = worldsIn(folder);
            const screw = inside.find((world) => world.part === part)!;
            const { library } = this;
            const { option, why } = fitted(
                screw,
                inside,
                lengthsOf(library, name, { ...choices }),
                { radius: acrossThread(thread) / 2, wanted, units }
            );
            const model = option
                ? this.libraryPart(part.entry.id, {
                      ...entry,
                      choices: withLength(library, name, { ...choices }, option)
                  })
                : part.model;
            return [{ i, part: { ...part, model, unfit: why } }];
        });
        for (const { i, part } of fits) parts[i] = part;
    }

    /** A library part, or nothing where its choices don't make one. */
    modelOf(entry: LibraryEntry): Model | undefined {
        try {
            return this.libraryPart(entry.part!, entry);
        } catch {
            return undefined;
        }
    }

    private read(
        path: string,
        folder: string,
        entries: Map<string, Entry>,
        found: { paths: string[]; sizes: Map<string, FileSizes> },
        inside: readonly string[],
        wired?: ReadonlyMap<string, Wired>
    ): AssemblyFile {
        if (inside.includes(path)) {
            throw new PartsError(
                `An assembly is in itself: ${[...inside, path].join(" > ")}`
            );
        }
        const { paths } = found;
        const { file: written, ...sized } = parseWithSizes(
            readText(path),
            path
        );
        const added = wired?.get(folder);
        const file = added ? withWirePaths(written, added) : written;
        for (const each of [path, ...sized.sources]) {
            if (!paths.includes(each)) paths.push(each);
        }
        if (sized.sizes.size) found.sizes.set(path, sized);
        for (const [name, written] of Object.entries(file.parts)) {
            const id = folder + name;
            const { units } = file;
            const entry = explained(id, () => this.whole(id, written, units));
            const own = new Map([
                ...ownConnectors(entry, units),
                ...("shape" in entry && entry.shape === "plate"
                    ? tieConnectors(entry, units)
                    : [])
            ]);
            const axis = "acts" in entry ? entry.acts?.axis : undefined;
            if (axis !== undefined && !own.has(axis)) {
                throw new PartsError(
                    `${id} turns about ${axis}, which isn't one of its connectors`
                );
            }
            const made: Entry = { id, folder, entry, units, connectors: own };
            entries.set(id, made);
            if ("assembly" in entry) {
                const innerPath = resolve(dirname(path), entry.assembly);
                const inner = this.read(
                    innerPath,
                    `${id}/`,
                    entries,
                    found,
                    [...inside, path],
                    wired
                );
                made.assembly = {
                    name: inner.name,
                    path: innerPath,
                    file: inner
                };
            } else {
                const make = (now: typeof entry) => {
                    const model = this.model(id, now, units, dirname(path));
                    made.model = own.size
                        ? {
                              ...model,
                              connectors: new Map([...model.connectors, ...own])
                          }
                        : model;
                    made.connectors = made.model.connectors;
                };
                if (isReaching(entry)) {
                    made.makeLong = (now, unfit) => {
                        make(isMatching(now) ? withoutMatched(now) : now);
                        made.entry = now;
                        made.unfit = unfit;
                        made.makeLong = undefined;
                    };
                }
                if (isMatching(entry)) {
                    make(withoutMatched(entry));
                    made.makeMatched = (now) => {
                        make(now);
                        made.entry = now;
                        made.makeMatched = undefined;
                    };
                } else {
                    make(entry);
                }
                if ("step" in entry) {
                    paths.push(resolve(dirname(path), entry.step));
                }
            }
        }
        return file;
    }

    /** An entry with what its file leaves to us: a plate's motors, zip ties' holes, and how round its corners are. */
    private whole(id: string, written: PartEntry, units: Units): PartEntry {
        if (!("shape" in written)) return written;
        switch (written.shape) {
            case "plate": {
                const plate = withMotors(written, units, (motor) =>
                    this.motorFace(id, motor)
                );
                return withCorners(withTies(plate), units);
            }
            case "tube":
                return withWindowCorners(withTies(written), units);
            default:
                return written;
        }
    }

    private model(
        id: string,
        entry: Exclude<PartEntry, { assembly: string }>,
        units: Units,
        folder: string
    ): Model {
        const model =
            "shape" in entry
                ? this.shape(id, entry, units)
                : "step" in entry
                  ? this.step(id, entry, units, folder)
                  : this.libraryPart(id, entry);
        const own =
            entry.massKg !== undefined
                ? entry.massKg * 1000
                : entry.massLb && entry.massLb * LB;
        const bought = "buy" in entry ? entry.buy : undefined;
        return own === undefined && !bought
            ? model
            : { ...model, ...bought, massGrams: own ?? model.massGrams };
    }

    private motorFace(id: string, motor: string): MotorFace {
        const { taps, geometry } = this.libraryPart(id, {
            part: "blockMotors/blockMotor",
            choices: { motor }
        });
        const [{ thread }] = taps;
        // Its power connector sticks out toward +X
        const [[left]] = geometry.bounds;
        return {
            radius: -left,
            screws: taps.map(({ at: { origin } }) => [origin[0], origin[1]]),
            screw: acrossThread(thread)
        };
    }

    private kept(key: string, make: () => Model): Model {
        const known = this.models.get(key) ?? this.fromCache(key);
        if (known) {
            this.models.set(key, known);
            return known;
        }
        const start = performance.now();
        const model = make();
        const tookMs = performance.now() - start;
        this.models.set(key, model);
        // Never holds exact surfaces, as a loader that makes them keeps nothing
        const { drawn, ...rest } = model;
        this.cache?.set(this.cacheKey(key), {
            model: rest,
            mesh: drawn?.mesh,
            tookMs
        });
        return model;
    }

    private fromCache(key: string): Model | undefined {
        const kept = this.cache?.get(this.cacheKey(key));
        if (!kept || (this.isDrawn && !kept.mesh)) return undefined;
        const { model, mesh } = kept;
        return this.isDrawn ? { ...model, drawn: drawnAs(mesh!) } : model;
    }

    private cacheKey(key: string): string {
        return this.isDrawn ? drawnKey(key) : key;
    }

    private libraryPart(id: string, entry: LibraryEntry): Model {
        const { library } = this;
        const fromNumber =
            entry.partNumber === undefined || entry.part !== undefined
                ? undefined
                : explained(id, () => byPartNumber(library, entry.partNumber!));
        const part = entry.part ?? fromNumber!.part;
        const given = { ...fromNumber?.choices, ...entry.choices };
        // Until it's in place, the shortest there is
        const [shortest] =
            (entry.length || entry.lengthTo) && !given.length
                ? lengthsOf(library, part, given)
                : [];
        const choices = shortest
            ? withLength(library, part, given, shortest.option)
            : given;
        const key = JSON.stringify([part, sortedEntries(choices)]);
        const known = this.asChosen.get(key);
        if (known) return known;
        const { combination, defaulted } = explained(id, () =>
            chosen(findPart(library, part), choices)
        );
        const made = this.builtPart(id, part, choices, combination);
        const model = { ...made, key, defaulted };
        this.asChosen.set(key, model);
        return model;
    }

    private builtPart(
        id: string,
        part: string,
        choices: Record<string, string>,
        combination: Readonly<Record<string, string>>
    ): Model {
        const { library } = this;
        const key = libraryKey(part, combination);
        return this.kept(key, () =>
            explained(id, () => {
                const found = findPart(library, part);
                const { info, model } = buildPart(
                    this.evaluator,
                    found,
                    choices
                );
                try {
                    const connectors = new Map<string, Frame[]>();
                    for (const connector of info.connectors) {
                        const at = frame(
                            connector.originMm,
                            connector.zAxis,
                            connector.xAxis
                        );
                        for (const name of [connector.id, ...connector.roles]) {
                            connectors.set(name, [at]);
                        }
                    }
                    for (const [name, frames] of holeConnectors(model)) {
                        if (!connectors.has(name)) connectors.set(name, frames);
                    }
                    const [thread] = (info.threads ?? []) as { size: string }[];
                    return {
                        key,
                        name: info.name,
                        part,
                        vendor: info.vendor,
                        partNumber: info.partNumber,
                        url: info.url,
                        material: info.material,
                        choices: info.choices,
                        defaulted: info.defaulted,
                        massGrams: info.massGrams,
                        fastener: fastenerKind(part),
                        isStandIn: found.entry.isBlock ?? false,
                        thread: thread?.size,
                        electrical: found.entry.electrical,
                        geometry: geometryOf(
                            model.solids,
                            model.parts().map((body) => body.shape!.solid!)
                        ),
                        connectors,
                        taps: tappedHoles(model).map((hole) => ({
                            at: frame(
                                hole.origin.map((v) => v * 1000) as Vec3,
                                hole.axis,
                                hole.xAxis
                            ),
                            thread: hole.thread
                        })),
                        drawn: this.isDrawn
                            ? drawnAs(meshPart(model))
                            : undefined,
                        exact: this.isExact
                            ? {
                                  solids: [
                                      new TextDecoder().decode(stepFile(model))
                                  ]
                              }
                            : undefined
                    };
                } finally {
                    model.solids.dispose();
                }
            })
        );
    }

    private shape(
        id: string,
        entry: Extract<PartEntry, { shape: string }>,
        units: Units
    ): Model {
        const key = JSON.stringify([units, { ...entry, ...NOWHERE }]);
        return this.kept(key, () => {
            if (isOperation(entry)) {
                const { operations } = this;
                const sold =
                    entry.shape === "printAdapter"
                        ? explained(id, () =>
                              operations.adapterSold(entry.adapter)
                          )
                        : undefined;
                const model = this.modelFrom(
                    key,
                    entry,
                    explained(id, () =>
                        operationShape(operations, entry, units)
                    ),
                    id
                );
                const [low, high] = model.geometry.bounds;
                return {
                    ...model,
                    name: shapeName(entry, units),
                    vendor: sold?.vendor,
                    partNumber: sold?.partNumber,
                    url: sold?.url,
                    connectors: operationConnectors(
                        operations,
                        entry,
                        [low[2], high[2]],
                        units
                    )
                };
            }
            const blank =
                entry.shape === "tube" ||
                entry.shape === "shaft" ||
                entry.shape === "nutStrip"
                    ? explained(id, () =>
                          blankOf(entry, this.operations, units)
                      )
                    : undefined;
            const stock = blank?.stock;
            const solids = blank?.solids ?? new Solids();
            try {
                const made = explained(id, () =>
                    makeShape(
                        solids,
                        id,
                        entry.shape === "plate"
                            ? wholePlate(this.operations, entry, units)
                            : entry,
                        units,
                        blank
                    )
                );
                return {
                    key,
                    name: shapeName(entry, units, stock),
                    vendor: stock?.vendor,
                    partNumber: stock?.partNumber,
                    url: stock?.url,
                    soldLengthMm: stock?.lengthMm,
                    wallMm: made.wall,
                    isStandIn:
                        entry.shape === "box" || entry.shape === "cylinder",
                    ...this.madeOf(id, { ...stock, ...entry }, solids, [
                        made.solid
                    ]),
                    connectors: made.connectors,
                    taps: made.taps
                };
            } finally {
                solids.dispose();
            }
        });
    }

    /** One of the library's models exported from FRCDesignLib, in millimeters. */
    private exported(id: string, entry: StepEntry, name: string): Model {
        const text = this.library.models?.[name];
        if (!text) throw new PartsError(`${id}: the library has no ${name}`);
        const model = this.step(id, entry, "mm", "", text);
        const own = entry.massLb! * LB;
        return { ...model, ...entry.buy, massGrams: own };
    }

    private chainLink(id: string, size: LinkSize): Model {
        const key = JSON.stringify(["energy chain link", size]);
        return this.kept(key, () => {
            const solids = new Solids();
            try {
                return {
                    key,
                    name: "Energy chain",
                    isStandIn: false,
                    ...this.madeOf(
                        id,
                        { color: "#26282b" },
                        solids,
                        chainLink(solids, size)
                    ),
                    connectors: new Map(),
                    taps: []
                };
            } finally {
                solids.dispose();
            }
        });
    }

    private step(
        id: string,
        entry: StepEntry,
        units: Units,
        folder: string,
        text = readText(resolve(folder, entry.step))
    ): Model {
        const key = JSON.stringify([text, units, { ...entry, ...NOWHERE }]);
        return this.kept(key, () => {
            const solids = new Solids();
            try {
                let handles: number[];
                try {
                    handles = solids.fromStep(readable(text));
                } catch (error) {
                    throw new PartsError(
                        `${id}: ${entry.step} can't be read: ${String(error)}`
                    );
                }
                if (!handles.length) {
                    throw new PartsError(`${id}: ${entry.step} has no solids`);
                }
                return {
                    key,
                    name: entry.step.split("/").at(-1)!,
                    isStandIn: false,
                    ...this.madeOf(id, entry, solids, handles),
                    connectors: new Map(),
                    taps: []
                };
            } finally {
                solids.dispose();
            }
        });
    }

    /** A model of a solid made by one of the operations, which it's done with after. */
    private modelFrom(
        key: string,
        looks: { material?: string; color?: string },
        { solids, handles }: Made,
        id = key
    ): Model {
        try {
            return {
                key,
                name: key,
                isStandIn: false,
                ...this.madeOf(id, looks, solids, handles),
                connectors: new Map(),
                taps: []
            };
        } finally {
            solids.dispose();
        }
    }

    private madeOf(
        id: string,
        { material, color }: { material?: string; color?: string },
        solids: Solids,
        handles: readonly number[]
    ) {
        const known = material && MATERIALS[material.toLowerCase()];
        if (material && !known) {
            throw new PartsError(
                `${id}: no density for ${material}. There are: ${Object.keys(MATERIALS).join(", ")}. For another, leave material out and give massLb or massKg`
            );
        }
        const volume = () =>
            handles.reduce(
                (sum, handle) => sum + solids.volume(handle).volume,
                0
            );
        const looks: Color = color
            ? ([1, 3, 5]
                  .map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
                  .concat(1) as Color)
            : known
              ? known.color
              : UNKNOWN_COLOR;
        const isMetal = known && known.density > 2500;
        const geometry = geometryOf(solids, handles);
        return {
            material,
            massGrams: known ? volume() * known.density * 1000 : undefined,
            geometry,
            drawn: this.isDrawn
                ? drawnAs(
                      meshSolids(
                          solids,
                          handles,
                          looks,
                          isMetal ? 0.55 : 0,
                          geometry.bounds.map((each) =>
                              scale(each, 1 / 1000)
                          ) as [Vec3, Vec3]
                      )
                  )
                : undefined,
            exact: this.isExact
                ? {
                      solids: handles.map((handle) => solids.step(handle)),
                      color: hexOf(looks)
                  }
                : undefined
        };
    }
}

function hexOf(color: Color): string {
    const channels = color.slice(0, 3).map((each) =>
        Math.round(each * 255)
            .toString(16)
            .padStart(2, "0")
    );
    return `#${channels.join("")}`;
}

function ownConnectors(
    { connectors }: PartEntry,
    units: Units
): Model["connectors"] {
    const mm = MM_IN[units];
    return new Map(
        Object.entries(connectors ?? {}).map(([name, own]) => [
            name,
            ((typeof own.at[0] === "number" ? [own.at] : own.at) as Vec3[]).map(
                (at) => frame(scaled(at, mm), own.zAxis, own.xAxis)
            )
        ])
    );
}

/** What two entries making the same thing can differ in. */
const NOWHERE = {
    on: undefined,
    by: undefined,
    at: undefined,
    zAxis: undefined,
    xAxis: undefined,
    turn: undefined,
    flip: undefined,
    spaced: undefined,
    moves: undefined,
    fixedTo: undefined,
    measures: undefined,
    acts: undefined,
    electrical: undefined,
    mockup: undefined,
    gamePiece: undefined,
    connectors: undefined,
    massLb: undefined,
    massKg: undefined
};

function readText(path: string): string {
    try {
        return readFileSync(path, "utf-8");
    } catch {
        throw new PartsError(`Can't read ${path}`);
    }
}

function scaled(point: Vec3, by: number): Vec3 {
    return point.map((value) => value * by) as Vec3;
}

/** Names the part a problem is with. */
function explained<T>(id: string, make: () => T): T {
    try {
        return make();
    } catch (error) {
        const { message } = error as Error;
        if (message.startsWith(id)) throw error;
        throw new PartsError(`${id}: ${message}`);
    }
}

function shapeName(
    entry: Extract<PartEntry, { shape: string }>,
    units: Units,
    stock?: Stock
): string {
    if (stock && "length" in entry) {
        return `${stock.name}, ${entry.length} ${units} long`;
    }
    const of = entry.material ? ` ${entry.material}` : "";
    switch (entry.shape) {
        case "plate":
            return `${entry.thickness} ${units}${of} plate`;
        case "tube":
            return `${entry.size?.join(" x ")} x ${entry.wall} ${units}${of} tube, ${entry.length} ${units} long`;
        case "shaft":
            return `${entry.across} ${units}${of} ${entry.profile} shaft, ${entry.length} ${units} long`;
        case "nutStrip":
            return `${entry.stock} nut strip, ${entry.length} ${units} long`;
        case "gear":
            return `${entry.teeth}t${of} gear, ${entry.pitch} DP`;
        case "pulley":
            return `${entry.teeth}t${of} pulley, ${entry.belt}`;
        case "hub":
            return `Printed hub`;
        case "printAdapter":
            return `3D print adapter, ${entry.adapter}`;
        case "box":
        case "cylinder":
            return `Mockup ${entry.shape}`;
    }
}

function fastenerKind(part: string): FastenerKind | undefined {
    const [, studio] = part.split("/");
    switch (studio) {
        case "screw":
        case "shoulderScrew":
            return "screw";
        case "nut":
        case "washer":
        case "rivet":
        case "retainer":
            return studio;
        default:
            return undefined;
    }
}

/** Whether an entry is this one, or in it. */
function isIn(id: string, outer: string): boolean {
    return id === outer || id.startsWith(`${outer}/`);
}

/** How far a pose moves each part it does. */
export function movedIn(
    file: AssemblyFile,
    pose: string
): Record<string, number> {
    return Object.fromEntries(
        Object.entries(file.poses?.[pose] ?? {}).flatMap(([id, amount]) =>
            amount === false ? [] : [[id, amount]]
        )
    );
}

/** The pose that's its starting configuration: how it is when a match starts. */
export function startingPoseOf({
    startingPose = "start"
}: Pick<AssemblyFile, "startingPose">): string {
    return startingPose;
}

function checkPoses(file: AssemblyFile, entries: Map<string, Entry>): void {
    for (const [pose, amounts] of Object.entries(file.poses ?? {})) {
        for (const [id, amount] of Object.entries(amounts)) {
            const entry = entries.get(id);
            if (entry === undefined) {
                throw new PartsError(
                    `Pose ${pose} moves ${id}, which isn't a part`
                );
            }
            if (amount === false) {
                const inside = [...entries.values()].filter(
                    (each) => each.model && isIn(each.id, id)
                );
                if (inside.every((each) => isGamePiece({ entry: each }))) {
                    continue;
                }
                throw new PartsError(
                    `Pose ${pose} leaves out ${id}, which isn't a game piece`
                );
            }
            if (pose === "start") {
                throw new PartsError(
                    `Pose start moves ${id}, but everything is at 0 in it`
                );
            }
            if (entry.entry.moves === undefined) {
                throw new PartsError(
                    `Pose ${pose} moves ${id}, which has no moves`
                );
            }
            const { follows } = entry.entry.moves;
            if (follows) {
                throw new PartsError(
                    `Pose ${pose} moves ${id}, which follows ${[follows.part].flat().join(" and ")}: move only that`
                );
            }
        }
    }
}

/** That each pose moves only what can be, no further than it goes. */
function checkRanges(
    { poses = {} }: AssemblyFile,
    { movers, linkages }: Motion
): void {
    for (const { id, solves } of linkages) {
        for (const mover of solves) {
            const { id: part, range } = movers[mover];
            const isPosed = Object.values(poses).some((pose) => pose[part]);
            if (isPosed || range) {
                throw new PartsError(
                    `${id} works out where ${part} goes, so no pose or range can`
                );
            }
        }
    }
    for (const [pose, amounts] of Object.entries(poses)) {
        for (const { id, range } of movers) {
            const amount = amounts[id] || 0;
            if (!range || (amount >= range[0] && amount <= range[1])) continue;
            throw new PartsError(
                `Pose ${pose} moves ${id} to ${amount}, and its range is ${range.join(" to ")}`
            );
        }
        const all = movers.map(({ id }) => amounts[id] || 0);
        for (const [i, mover] of movers.entries()) {
            for (const { while: zone, range } of limitsNow(
                movers,
                mover,
                all
            )) {
                if (all[i] >= range[0] && all[i] <= range[1]) continue;
                throw new PartsError(
                    `Pose ${pose} moves ${mover.id} to ${all[i]}, and it only goes ${range.join(" to ")} while ${movers[zone.mover].id} is at ${all[zone.mover]}`
                );
            }
        }
    }
}

/** Each part that runs, wires and encoders name. */
function checkNames(
    assembly: Pick<Assembly, "file" | "assemblies" | "parts">
): void {
    for (const { file, folder } of eachFile(assembly)) {
        const isTwice = new Set<string>();
        for (const [name, inside] of Object.entries(file.folders ?? {})) {
            for (const each of inside) {
                const isThere = [
                    file.parts,
                    file.runs ?? {},
                    file.energyChains ?? {}
                ].some((all) => each in all);
                if (!isThere) {
                    throw new PartsError(
                        `The folder ${folder}${name} lists ${each}, which isn't a part`
                    );
                }
                if (isTwice.has(each)) {
                    throw new PartsError(`${folder}${each} is in two folders`);
                }
                isTwice.add(each);
            }
        }
        for (const run of Object.keys(file.runs ?? {})) {
            if (!(run in file.parts)) continue;
            throw new PartsError(`${folder}${run} names both a part and a run`);
        }
        for (const chain of Object.keys(file.energyChains ?? {})) {
            if (!(chain in file.parts) && !(chain in (file.runs ?? {}))) {
                continue;
            }
            throw new PartsError(
                `${folder}${chain} names both an energy chain and something else`
            );
        }
        const named = [
            ...Object.entries(file.runs ?? {}).flatMap(
                ([run, { around, tensioner, fixedTo = [], breaks = [] }]) =>
                    [
                        ...around,
                        ...(tensioner ? [tensioner] : []),
                        ...breaks.flat(),
                        ...fixedTo
                    ].map((name) => ({ what: `The run ${run}`, name }))
            ),
            ...(file.wires ?? [])
                .flat()
                .map((name) => ({ what: "A wire", name })),
            ...Object.entries(file.parts).flatMap(([id, entry]) =>
                "measures" in entry && entry.measures
                    ? [{ what: `${id}'s measures`, name: entry.measures.part }]
                    : []
            )
        ];
        for (const { what, name } of named) {
            const isAssembly = assembly.assemblies.some(
                ({ id }) => id === folder + name
            );
            if (aroundNamed(assembly, folder + name).length) continue;
            if (isAssembly && what.endsWith("measures")) continue;
            throw new PartsError(
                `${what} names ${folder}${name}, which isn't a part`
            );
        }
    }
}

function checkFixed(entries: Map<string, Entry>): void {
    for (const { id, folder, entry } of entries.values()) {
        for (const other of entry.fixedTo ?? []) {
            if (!entries.has(folder + other)) {
                throw new PartsError(
                    `${id} is fixedTo ${other}, which isn't a part`
                );
            }
        }
    }
}

/** Where each entry's parts are at the start, and what moves them. */
function placements(
    file: AssemblyFile,
    entries: Map<string, Entry>,
    { operations, library }: { operations: Operations; library: PartLibrary }
) {
    const found = new Map<string, Held[]>();
    const joints: MotionJoint[] = [];
    const movers = moversIn(file, entries);
    const moverOf = new Map(movers.map(({ id }, i) => [id, i]));
    const finding: string[] = [];

    const heldOf = (id: string): Held[] => {
        const known = found.get(id);
        if (known) return known;
        if (finding.includes(id)) {
            throw new PartsError(
                `Parts are mounted in a circle: ${[...finding, id].join(" on ")}`
            );
        }
        finding.push(id);
        const { entry, folder, units, model, connectors } = entries.get(id)!;
        const mm = MM_IN[units];
        const {
            on,
            at = [0, 0, 0],
            zAxis,
            xAxis,
            turn = 0,
            moves,
            spaced
        } = entry;
        const base = folder ? heldOf(folder.slice(0, -1)) : [{ at: WORLD }];
        const targets =
            on === undefined
                ? base
                : [on].flat().flatMap((each) => heldBy(id, folder, each));
        if (model === undefined && targets.length > 1) {
            throw new PartsError(`${id}: an assembly goes in one place`);
        }
        const origin = scaled(at, mm);
        let local =
            zAxis || xAxis
                ? frame(origin, zAxis ?? [0, 0, 1], xAxis)
                : { ...WORLD, origin };
        if (spaced) {
            if (targets.length > 1 || at[0] || at[1]) {
                throw new PartsError(
                    `${id} is spaced from others, so it goes in one place, and only the last number of its at can move it`
                );
            }
            const own = within(targets[0].at, local);
            local = within(local, spacedFrom(id, folder, spaced, own));
        }
        if (turn) local = within(local, turnedAbout("z", turn));
        const onto: Held[] = targets.map(({ joint, at }) => {
            if (!moves) return { joint, at };
            const { origin, ...axes } = within(at, local);
            const mover = moverOf.get(id)!;
            const axis = axes[moves.axis];
            joints.push({ mover, parent: joint, origin, axis });
            return { joint: joints.length - 1, at };
        });
        const { own, isFacingOut } = mountOf(id, entry, connectors, model);
        if (isFacingOut !== (entry.flip ?? false)) {
            local = within(local, turnedAbout("x", 180));
        }
        const last = within(local, inverse(own));
        const held = onto.map(({ joint, at }) => ({
            joint,
            at: within(at, last)
        }));
        reach(entries.get(id)!, own, held);
        finding.pop();
        found.set(id, held);
        return held;
    };

    /** Makes a part as long as the room to what it reaches, from where the robot starts. */
    const reach = (target: Entry, mounted: Frame, held: readonly Held[]) => {
        const { id, folder, entry, units, connectors, makeLong } = target;
        if (!makeLong || !isReaching(entry)) return;
        const { to } = entry.lengthTo;
        const room = roomFor(id, entry, units, {
            connectors,
            places: held.map(({ at }) => at),
            found: heldBy(id, folder, to).map(({ at }) => at)
        });
        if ("shape" in entry) {
            const long = Number((room / MM_IN[units]).toFixed(6));
            makeLong({ ...entry, length: long, lengthTo: undefined });
        } else {
            const name = target.model!.part!;
            const choices = { ...entry.choices };
            const sold = lengthsOf(library, name, choices);
            const { option, why } = soldFor(sold, room, units);
            makeLong(
                {
                    ...entry,
                    choices: withLength(library, name, choices, option),
                    lengthTo: undefined
                },
                why
            );
        }
        const now = mountOf(id, entry, target.connectors, target.model).own;
        if (norm(sub(now.origin, mounted.origin)) > 0.01) {
            throw new PartsError(
                `${id} is mounted by ${entry.by}, which moves with its length. Mount it by where it starts`
            );
        }
    };

    /** How far to move a part from where it is, for what's on it to turn with others. */
    const spacedFrom = (
        id: string,
        folder: string,
        { pairs, toward }: NonNullable<PartEntry["spaced"]>,
        from: Frame
    ): Frame =>
        explained(id, () => {
            const inside = folder
                ? entries.get(folder.slice(0, -1))!.assembly!.file
                : file;
            const named = (name: string): Named => {
                const entry = entries.get(
                    folder + name.replace(/\.[^.]+$/, "")
                );
                const { model } = entry ?? {};
                const [around] =
                    entry && model
                        ? aroundNamed(
                              { parts: [{ id: entry.id, entry, model }] },
                              folder + name
                          )
                        : [];
                if (around) return { name, around };
                throw new PartsError(
                    `it's spaced by ${name}, which isn't here`
                );
            };
            const back = inverse(from);
            const circles = pairs.map(([own, other]): Circle => {
                const to = named(other);
                const [{ at }] = heldOf(to.around.part.entry.id);
                const { origin, z } = within(
                    back,
                    middleOfPulley(to.around, at)
                );
                if (Math.abs(z[2]) < PARALLEL) {
                    throw new PartsError(
                        `${other} turns about another way than it does`
                    );
                }
                return {
                    center: [origin[0], origin[1]],
                    radius: spacingOf(operations, inside, named(own), to)
                };
            });
            return { ...WORLD, origin: [...placeAt(circles, toward), 0] };
        });

    /** What a reference to a part's connector is to. */
    const heldBy = (
        from: string,
        folder: string,
        reference: string
    ): Held[] => {
        const [, name, copy, connector] =
            /^([^.#]+)(?:#(\d+))?(?:\.(.+))?$/.exec(reference) ?? [];
        const target = entries.get(folder + name);
        if (name === undefined || target === undefined) {
            throw new PartsError(
                `${from} is on ${reference}, but there's no part ${name ?? reference}`
            );
        }
        const all = heldOf(target.id);
        if (copy && !all[Number(copy) - 1]) {
            throw new PartsError(
                `${from} is on ${reference}, but there are ${all.length} of it`
            );
        }
        const held = copy ? [all[Number(copy) - 1]] : all;
        if (connector === undefined) return held;
        // What's on its other holes can be what it matches
        if (!target.connectors.has(connector.replace(/#-?\d+$/, ""))) {
            match(target);
        }
        const own = connectorOf(from, reference, target.connectors, connector);
        return held.flatMap(({ joint, at }) =>
            own.map((inner) => ({ joint, at: within(at, inner) }))
        );
    };

    /** Where what something in a part matches is. */
    const looking = (from: string, folder: string, reference: string) => {
        if (finding.includes(from)) {
            throw new PartsError(
                `Parts are mounted in a circle: ${[...finding, from].join(" on ")}`
            );
        }
        finding.push(from);
        const held = heldBy(from, folder, reference);
        finding.pop();
        return held;
    };

    /** Gives a part its matched holes, and the tubes it goes around, from where the robot starts. */
    const match = (target: Entry) => {
        const { id, folder, entry, units, makeMatched } = target;
        if (!makeMatched || !isMatching(entry)) return;
        const [{ at: place }] = heldOf(id);
        const matched = matchedTo(
            id,
            entry,
            units,
            place,
            (name, reference) => {
                const hole = `${id}.${name}`;
                const held = looking(hole, folder, reference);
                const source = entries.get(
                    folder + reference.replace(/[#.].*$/, "")
                )!;
                if (!reference.includes(".")) {
                    throw new PartsError(
                        `${hole} matches ${reference}, but it needs one of its holes, such as ${reference}.holes`
                    );
                }
                const connector = reference.slice(reference.indexOf(".") + 1);
                const frames = connectorOf(
                    hole,
                    reference,
                    source.connectors,
                    connector
                );
                const { model } = source;
                return held.map(({ at }, i) => ({
                    reference,
                    at,
                    across: model && acrossAt(model, frames[i % frames.length])
                }));
            }
        );
        makeMatched(
            aroundTubes(id, matched, units, place, (name, reference) => {
                const hole = `${id}.${name}`;
                const held = looking(hole, folder, reference);
                const { entry: tube, model } = entries.get(
                    folder + reference.replace(/#\d+$/, "")
                )!;
                if (!("shape" in tube) || tube.shape !== "tube" || !model) {
                    throw new PartsError(
                        `${hole} goes around ${reference}, which isn't a tube`
                    );
                }
                return { at: held[0].at, geometry: model.geometry };
            })
        );
    };

    for (const id of entries.keys()) heldOf(id);
    for (const entry of entries.values()) match(entry);
    return { held: found, joints, movers, heldBy };
}

/** Everything that moves, with how far the poses take what doesn't say. */
function moversIn(file: AssemblyFile, entries: Map<string, Entry>): Mover[] {
    const moving = [...entries.values()].filter(({ entry }) => entry.moves);
    const files = [
        { file, folder: "" },
        ...[...entries.values()].flatMap(({ id, assembly }) =>
            assembly ? [{ file: assembly.file, folder: `${id}/` }] : []
        )
    ];
    const movers = moving.map(({ id, folder, units, entry }): Mover => {
        const { type, range, limits, follows } = entry.moves!;
        const indexOf = (part: string) =>
            moving.findIndex((each) => each.id === folder + part);
        const leaderOf = (part: string) => {
            const mover = indexOf(part);
            if (mover < 0 || moving[mover].entry.moves!.follows) {
                throw new PartsError(
                    `${id} has limits by where ${part} is, which isn't a part that poses move`
                );
            }
            return mover;
        };
        if (!follows) {
            const gone = files.flatMap(({ file: { poses }, folder: inside }) =>
                Object.values(poses ?? {}).flatMap((pose) =>
                    id.startsWith(inside)
                        ? pose[id.slice(inside.length)] || 0
                        : 0
                )
            );
            const reached: [number, number] = [
                Math.min(0, ...gone),
                Math.max(0, ...gone)
            ];
            const isMoved = reached[0] < reached[1];
            return {
                id,
                type,
                units,
                range: range ?? (isMoved ? reached : undefined),
                limits: limits?.map(({ while: zone, range }) => ({
                    while: { mover: leaderOf(zone.part), range: zone.range },
                    range
                }))
            };
        }
        const [mover, ...also] = [follows.part].flat().map((part) => {
            const leader = indexOf(part);
            if (leader >= 0) return leader;
            throw new PartsError(
                `${id} follows ${part}, which isn't a part with moves`
            );
        });
        const { ratio } = follows;
        return {
            id,
            type,
            units,
            follows: { mover, ratio, ...(also.length && { also }) }
        };
    });
    const follow = ({ id, follows }: Mover, before: readonly string[]) => {
        const ids = [...before, id];
        if (before.includes(id)) {
            throw new PartsError(
                `Parts follow each other in a circle: ${ids.join(", ")}`
            );
        }
        if (!follows) return;
        for (const each of leadersOf(follows)) follow(movers[each], ids);
    };
    for (const mover of movers) follow(mover, []);
    return movers;
}

/** A run goes along with its pulleys, or stretches between them where they move apart. */
function placeOfRun(heldOf: ReadonlyMap<Part, Held>) {
    return ({ around, strip, rope }: RunPart): Place => {
        if (rope) {
            const held = around.map(({ part }, i): Held => {
                const { joint, at } = heldOf.get(part)!;
                return { joint, at: within(at, rope.inParts[i]) };
            });
            return { rope: held, path: rope.path };
        }
        if (strip) {
            const [coil, end] = around.map(({ part }) => heldOf.get(part)!);
            return { strip: [coil, end], path: strip };
        }
        const [first, second, ...rest] = around.map((each): Held => {
            const { joint, at } = heldOf.get(each.part)!;
            return { joint, at: middleOfPulley(each, at) };
        });
        const { joint } = first;
        const isWhole = [second, ...rest].every((each) => each.joint === joint);
        const run: [Held, Held] = [first, second];
        return isWhole
            ? { joint, at: runFrame([first.at, second.at]) }
            : { run };
    };
}

/** Each file's linkages, checked for what they name. */
function linkagesIn(
    assembly: Pick<Assembly, "file" | "assemblies">,
    movers: readonly Mover[],
    heldBy: (from: string, folder: string, reference: string) => Held[]
): Linkage[] {
    const taken = new Set<number>();
    return eachFile(assembly).flatMap(({ file, folder }) =>
        Object.entries(file.linkages ?? {}).map(([name, linkage]): Linkage => {
            const id = folder + name;
            // The other copies go the same way
            const joins = linkage.joins.map(
                (reference) => heldBy(id, folder, reference)[0]
            ) as Linkage["joins"];
            const solves = linkage.solves.map((part) => {
                const mover = movers.findIndex(
                    (each) => each.id === folder + part
                );
                if (mover < 0) {
                    throw new PartsError(
                        `${id} solves ${part}, which isn't a part with moves`
                    );
                }
                if (movers[mover].follows || taken.has(mover)) {
                    throw new PartsError(
                        `${id} solves ${part}, which something else already moves`
                    );
                }
                taken.add(mover);
                return mover;
            }) as Linkage["solves"];
            return { id, joins, solves };
        })
    );
}

/** The sets of holes marked on a library part, each facing out where it opens, and as `NAME.back` where it comes out. */
function holeConnectors(
    model: Parameters<typeof markedHoles>[0]
): Map<string, Frame[]> {
    const found = new Map<string, Frame[]>();
    for (const hole of markedHoles(model)) {
        const { set, origin, axis, xAxis, length, isBlind } = hole;
        const at = (depth: number) =>
            origin.map((v, i) => (v + axis[i] * depth) * 1000) as Vec3;
        const out = axis.map((v) => -v) as Vec3;
        found.set(set, [...(found.get(set) ?? []), frame(at(0), out, xAxis)]);
        if (isBlind) continue;
        const back = `${set}.back`;
        found.set(back, [
            ...(found.get(back) ?? []),
            frame(at(length), axis, xAxis)
        ]);
    }
    return found;
}

/** A connector's frames, by its name, and `#n` for one hole of a pattern, or `#-n` counting from its last. */
export function connectorOf(
    from: string,
    reference: string,
    connectors: Model["connectors"],
    connector: string
): Frame[] {
    const [, index] = /#(-?\d+)/.exec(connector) ?? [];
    const frames = connectors.get(connector.replace(/#-?\d+/, ""));
    const at = Number(index);
    const one = at ? frames?.at(at < 0 ? at : at - 1) : undefined;
    const found = index ? one && [one] : frames;
    if (!found?.length) {
        const names = [...connectors.keys()];
        throw new PartsError(
            `${from} uses ${reference}, but there's no such connector. There are: ${names.join(", ") || "none"}`
        );
    }
    return found;
}

/** The connector a part is mounted by. Each faces out of its part, so meets another face to face, but a library part's `main`. */
function mountOf(
    id: string,
    { by }: Entry["entry"],
    connectors: Model["connectors"],
    model: Model | undefined
): { own: Frame; isFacingOut: boolean } {
    if (by === undefined) {
        const main = model?.part && model.connectors.get(MAIN);
        return { own: main ? main[0] : WORLD, isFacingOut: false };
    }
    const frames = connectorOf(id, by, connectors, by);
    if (frames.length > 1) {
        throw new PartsError(
            `${id} is mounted by ${by}, which is ${frames.length} holes. Name one, like ${by}#1`
        );
    }
    const [main] = model?.connectors.get(MAIN) ?? [];
    return { own: frames[0], isFacingOut: frames[0] !== main };
}
