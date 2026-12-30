import { type MotorFace, withMotors } from "./mounts.ts";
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
    metadata,
    type PartMesh,
    tappedHoles
} from "../../../fs/src/cli/part-mesh.ts";
import { stepFile } from "../../../fs/src/cli/part-step.ts";
import { byPartNumber } from "../find.ts";
import { buildPart, partEvaluator } from "../get.ts";
import {
    type Electrical,
    type FeatureName,
    findPart,
    type Part as LibraryChoice,
    type PartLibrary,
    PartsError
} from "../library.ts";
import {
    type AssemblyFile,
    parseAssembly,
    type EnergyChainEntry,
    type PartEntry,
    type RunEntry,
    type Units
} from "./file.ts";
import {
    type Frame,
    frame,
    inverse,
    turnedAbout,
    scale,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { type Geometry, geometryOf, LateGeometry } from "./geometry.ts";
import { energyChainParts, isLink } from "./energy-chains.ts";
import {
    framesOf,
    type Held,
    type Linkage,
    Mechanism,
    type Motion,
    type MotionJoint,
    type Mover,
    type Place,
    type Position,
    runFrame
} from "./motion.ts";
import { readSettings, type Settings } from "./settings.ts";
import { aroundNamed, eachFile } from "./names.ts";
import type { Dialog, DialogSettings } from "../../../fs/src/cli/dialog.ts";
import { featureOf, hasSettings, studioDialog } from "./dialogs.ts";
import {
    type BuiltModel,
    type PublishedMesh,
    type unpackBuilt
} from "./built.ts";
import type { SceneParameter } from "./scene.ts";
import { isLength, type Made, Operations, type Stock } from "./operations.ts";
import { middleOfPulley, type RunPart, runParts } from "./runs.ts";
import {
    isOperation,
    makeShape,
    operationConnectors,
    operationShape,
    wholePlate,
    MM_IN,
    blankOf
} from "./shapes.ts";
import { readable } from "./step-file.ts";
import { length } from "./world.ts";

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
    /** The dialog that makes it, and what's set in it. */
    made?: { dialog: Dialog; settings: DialogSettings; feature?: FeatureName };
    /** In place of what its entry says. */
    parameters?: SceneParameter[];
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
    /** Absent for one that was built before, whose looks are where they were published. */
    mesh?: PartMesh;
    page: PageMesh;
    published?: PublishedMesh;
    /** The published pack that has the part as it was built. */
    builtIn?: string;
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
    entry: PartEntry | RunEntry | EnergyChainEntry;
    units: Units;
    /** None for an assembly, which is only a place. */
    model?: Model;
    connectors: Model["connectors"];
    /** The file it names, if it's an assembly. */
    assembly?: Pick<SubAssembly, "name" | "path" | "file">;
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
}

export interface Assembly {
    file: AssemblyFile;
    settings: Settings;
    /** The library's checks that are scripts. */
    checks: PartLibrary["checks"];
    /** Every file it was read from. */
    paths: string[];
    /** All that was built for it. */
    models: Model[];
    libraryVersion: string;
    parts: Part[];
    /** Those of `parts` that are belts and chains. */
    runs: RunPart[];
    /** At any depth. */
    assemblies: SubAssembly[];
    /** `start` first. */
    poses: string[];
    /** Where each of `parts` is in a pose. */
    placed: (pose: string) => Frame[];
    /** Whether a pose leaves a game piece out. */
    isLeftOut: (part: Part, pose: string) => boolean;
    /** Where they are with entries moved this far, and nothing else. */
    placedAt: (amounts: Record<string, number>) => Frame[];
    /** The same, taking along what follows them and their linkages. None where a linkage can't go. */
    movedTo: (amounts: Record<string, number>) => Frame[] | undefined;
    motion: Motion;
    /** What puts each of `parts` where it is, wherever the assembly has moved to. */
    places: Place[];
    positionIn: (pose: string) => Position;
    /** Where each of `assemblies` is in a pose. */
    placedAssemblies: (pose: string) => Frame[];
}

/** An assembly as it's built, without the game pieces shown in it. */
export function withoutPieces(assembly: Assembly): Assembly {
    const { parts, places, placed, placedAt, movedTo } = assembly;
    const isKept = parts.map((part) => !isGamePiece(part));
    if (isKept.every(Boolean)) return assembly;
    const kept = <T>(list: readonly T[]) => list.filter((_, i) => isKept[i]);
    return {
        ...assembly,
        parts: kept(parts),
        places: kept(places),
        placed: (pose) => kept(placed(pose)),
        placedAt: (amounts) => kept(placedAt(amounts)),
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
}

function letGo({ geometry }: Model): void {
    if (geometry instanceof LateGeometry) geometry.letGo();
}

/** Loads assemblies, keeping each part built for the next time one is read. */
export class Loader {
    private readonly models = new Map<string, Model>();
    /** Those the assembly being loaded is made of. */
    private readonly used = new Set<Model>();
    /** Each library part's, by its id. */
    private readonly dialogs = new Map<string, Dialog>();
    private readonly evaluator: Evaluator;
    readonly operations: Operations;

    private readonly isDrawn: boolean;
    private isTrying = false;
    /** What the last try built. */
    private tried = new Set<Model>();
    private readonly measuredLater = new WeakSet<Solids>();
    private readonly isExact: boolean;

    constructor(
        private readonly library: PartLibrary,
        { isDrawn = true, isExact = false }: LoaderOptions = {}
    ) {
        this.isDrawn = isDrawn;
        this.isExact = isExact;
        this.evaluator = partEvaluator(library);
        this.operations = new Operations(this.evaluator);
    }

    /** Takes a published pack of parts built before, so that they aren't built again. */
    keep(built: ReturnType<typeof unpackBuilt>, builtIn: string): void {
        for (const { model, mesh } of built) {
            const { looks, mesh: published, made, ...rest } = model;
            this.models.set(model.key, {
                ...rest,
                geometry: { ...model.geometry, mesh },
                connectors: new Map(model.connectors),
                made: made && this.madeBefore(model.part, made),
                drawn: {
                    page: { ...looks, primitives: [], edges: "" },
                    published,
                    builtIn
                }
            });
        }
    }

    private madeBefore(
        part: string | undefined,
        { feature, settings }: NonNullable<BuiltModel["made"]>
    ): Model["made"] {
        if (feature) {
            const dialog = this.library.dialogs[feature];
            return { dialog, settings, feature };
        }
        // A part taken out of the library since has no dialog
        if (!part || !this.library.parts[part]) return undefined;
        return {
            dialog: this.studioDialog(findPart(this.library, part)),
            settings
        };
    }

    /**
     * Loads an assembly to look at while a part is changed. What's built for it is only drawn, and is let go of at the
     * next try unless that uses it too.
     */
    tryOut(path: string): Assembly {
        const last = this.tried;
        this.tried = new Set();
        this.isTrying = true;
        try {
            return this.load(path);
        } finally {
            this.isTrying = false;
            for (const model of last) {
                if (this.used.has(model)) {
                    this.tried.add(model);
                    continue;
                }
                this.models.delete(model.key);
                letGo(model);
            }
        }
    }

    /** Makes a part that's in it again, and lets go of that. */
    makeAgain(path: string, id: string): void {
        const { parts } = this.load(path);
        const key = parts.find(({ entry }) => entry.id === id)?.model.key;
        const model = key && this.models.get(key);
        if (!model) return;
        this.models.delete(key);
        try {
            this.tryOut(path);
        } finally {
            const again = this.models.get(key);
            this.models.set(key, model);
            if (again) {
                this.tried.delete(again);
                letGo(again);
            }
        }
    }

    load(path: string): Assembly {
        this.used.clear();
        const start = resolve(path);
        const entries = new Map<string, Entry>();
        const settings = readSettings(dirname(start));
        const paths = settings.path
            ? [settings.path, ...settings.scripts.map(({ file }) => file)]
            : [];
        const file = this.read(start, "", entries, paths, []);
        const poses = [
            "start",
            ...Object.keys(file.poses ?? {}).filter((name) => name !== "start")
        ];
        checkPoses(file, entries);
        const made: Part[] = [];
        const { held, joints, movers, heldBy } = placements(file, entries);
        for (const entry of entries.values()) {
            if (entry.model === undefined) continue;
            const { model } = entry;
            held.get(entry.id)!.forEach((_, i, all) => {
                const id = all.length > 1 ? `${entry.id}#${i + 1}` : entry.id;
                made.push({ id, entry, model });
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
            (id, size, wall, length, units) =>
                this.shape(
                    id,
                    { shape: "tube", size, wall, length, color: "#26282b" },
                    units
                )
        );
        const parts = [...made, ...runs, ...links];
        const places = [...ownPlaces, ...runs.map(placeOfRun(heldOf))];
        for (const { chain } of links) {
            places.push({ chain: chain.ends, path: chain.path });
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
        checkRanges(file, motion);
        const framesAt = (position: Position) =>
            places.map((place, i) => {
                const part = parts[i];
                const frames = framesOf(place, position);
                return isLink(part) ? frames[part.index] : frames[0];
            });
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
        return {
            file,
            settings,
            checks: this.library.checks,
            paths,
            models: [...this.used],
            libraryVersion: this.library.version,
            parts,
            runs,
            assemblies,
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
                const { position, isThere } = mechanism.moveTo(amounts);
                return isThere ? framesAt(position) : undefined;
            },
            motion,
            places,
            positionIn,
            placedAssemblies: (pose) =>
                assemblies.map(
                    ({ id }) => framesOf(held.get(id)![0], positionIn(pose))[0]
                )
        };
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
        paths: string[],
        inside: readonly string[]
    ): AssemblyFile {
        if (inside.includes(path)) {
            throw new PartsError(
                `An assembly is in itself: ${[...inside, path].join(" > ")}`
            );
        }
        const file = parseAssembly(readText(path), path);
        if (!paths.includes(path)) paths.push(path);
        for (const [name, written] of Object.entries(file.parts)) {
            const id = folder + name;
            const { units } = file;
            const entry =
                "shape" in written && written.shape === "plate"
                    ? explained(id, () =>
                          withMotors(written, units, (motor) =>
                              this.motorFace(id, motor)
                          )
                      )
                    : written;
            const own = ownConnectors(entry, units);
            const made: Entry = { id, folder, entry, units, connectors: own };
            entries.set(id, made);
            if ("assembly" in entry) {
                const innerPath = resolve(dirname(path), entry.assembly);
                const inner = this.read(innerPath, `${id}/`, entries, paths, [
                    ...inside,
                    path
                ]);
                made.assembly = {
                    name: inner.name,
                    path: innerPath,
                    file: inner
                };
            } else {
                const model = this.model(id, entry, units, dirname(path));
                made.model = own.size
                    ? {
                          ...model,
                          connectors: new Map([...model.connectors, ...own])
                      }
                    : model;
                made.connectors = made.model.connectors;
                if ("step" in entry) {
                    paths.push(resolve(dirname(path), entry.step));
                }
            }
        }
        return file;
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
                : "feature" in entry
                  ? this.feature(id, entry, units)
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
        let model = this.models.get(key);
        if (model === undefined) {
            model = make();
            this.models.set(key, model);
            if (this.isTrying) this.tried.add(model);
        }
        this.used.add(model);
        return model;
    }

    private studioDialog({ id, studio }: LibraryChoice): Dialog {
        const dialog =
            this.dialogs.get(id) ?? studioDialog(studio.tabName, studio);
        this.dialogs.set(id, dialog);
        return dialog;
    }

    private dialogOf(
        entry: Extract<PartEntry, { shape: string }>,
        units: Units,
        from: Parameters<typeof featureOf>[2]
    ): Model["made"] {
        const use = featureOf(entry, units, from);
        return (
            use && {
                dialog: this.library.dialogs[use.feature],
                settings: use.settings,
                feature: use.feature
            }
        );
    }

    private libraryPart(id: string, entry: LibraryEntry): Model {
        const { library } = this;
        const fromNumber =
            entry.partNumber === undefined || entry.part !== undefined
                ? undefined
                : explained(id, () => byPartNumber(library, entry.partNumber!));
        const part = entry.part ?? fromNumber!.part;
        const choices = { ...fromNumber?.choices, ...entry.choices };
        const sorted = Object.entries(choices).sort(([a], [b]) =>
            a < b ? -1 : 1
        );
        return this.kept(JSON.stringify([part, sorted]), () =>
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
                        key: JSON.stringify([part, sorted]),
                        name: info.name,
                        part,
                        vendor: info.vendor,
                        partNumber: info.partNumber,
                        url: info.url,
                        material: info.material,
                        choices: info.choices,
                        made: {
                            dialog: this.studioDialog(found),
                            settings: info.choices
                        },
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
                        hasSettings(entry)
                            ? this.featureShape(entry, units, { adapter: sold })
                            : operationShape(operations, entry, units)
                    ),
                    id
                );
                const [low, high] = model.geometry.bounds;
                return {
                    ...model,
                    name: shapeName(entry, units),
                    made: this.dialogOf(entry, units, { adapter: sold }),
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
                          blankOf(
                              entry,
                              this.operations,
                              units,
                              hasSettings(entry)
                                  ? (stock) =>
                                        this.featureShape(entry, units, {
                                            stock
                                        })
                                  : undefined
                          )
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
                    made: this.dialogOf(entry, units, { stock }),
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
                this.release(solids);
            }
        });
    }

    /** A shape as its feature makes it, for settings its fields don't say. */
    private featureShape(
        entry: Extract<PartEntry, { shape: string }>,
        units: Units,
        from: Parameters<typeof featureOf>[2]
    ): Made {
        if (
            ("adapter" in entry && entry.shape !== "printAdapter") ||
            (entry.shape === "gear" && entry.holes)
        ) {
            throw new PartsError(
                "settings can't go with an adapter, or a gear's holes"
            );
        }
        const { feature, settings } = featureOf(entry, units, from)!;
        const { solids, parts } = this.runFeature(feature, settings);
        return { solids, handles: parts };
    }

    /** What a feature makes: every solid, but its first is what names it. */
    private runFeature(name: FeatureName, settings: DialogSettings) {
        const { parameters } = this.library.dialogs[name];
        const unknown = Object.keys(settings).find(
            (key) => !Object.hasOwn(parameters, key.replace(/\.\d+\./, ".#."))
        );
        if (unknown) throw new PartsError(`${name} has no setting ${unknown}`);
        const model = this.operations.feature(name, settings);
        const { solids } = model;
        const parts = model.parts().map((body) => body.shape!.solid!);
        if (parts.length) return { model, solids, parts };
        solids.dispose();
        throw new PartsError(`${name} made no parts with these settings`);
    }

    private feature(
        id: string,
        entry: Extract<PartEntry, { feature: string }>,
        units: Units
    ): Model {
        const key = JSON.stringify([units, { ...entry, ...NOWHERE }]);
        return this.kept(key, () =>
            explained(id, () => {
                const { feature, settings = {} } = entry;
                const run = this.runFeature(feature, settings);
                try {
                    const [{ name, material, mass }] = metadata(run.model)
                        .parts as {
                        name?: string;
                        material?: string;
                        mass?: number;
                    }[];
                    const dialog = this.library.dialogs[feature];
                    const made = this.madeOf(id, entry, run.solids, run.parts);
                    const [low, high] = made.geometry.bounds;
                    return {
                        key,
                        name: name ?? dialog.title,
                        isStandIn: false,
                        ...made,
                        material: made.material ?? material,
                        massGrams: made.massGrams ?? (mass && mass * 1000),
                        ...(this.isDrawn &&
                            !entry.color &&
                            !entry.material && {
                                drawn: drawnAs(meshPart(run.model))
                            }),
                        made: { dialog, settings, feature },
                        connectors: endsOf(feature, low, high),
                        taps: []
                    };
                } finally {
                    this.release(run.solids);
                }
            })
        );
    }

    private step(
        id: string,
        entry: Extract<PartEntry, { step: string }>,
        units: Units,
        folder: string
    ): Model {
        const path = resolve(folder, entry.step);
        const text = readText(path);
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

    /** Frees solids, unless they're still to be measured. */
    private release(solids: Solids): void {
        if (!this.measuredLater.has(solids)) solids.dispose();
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
            this.release(solids);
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
        const isLater = this.isTrying && this.isDrawn;
        const geometry = isLater ? undefined : geometryOf(solids, handles);
        const drawn = this.isDrawn
            ? drawnAs(
                  meshSolids(
                      solids,
                      handles,
                      looks,
                      isMetal ? 0.55 : 0,
                      geometry?.bounds.map((each) => scale(each, 1 / 1000)) as
                          | [Vec3, Vec3]
                          | undefined
                  )
              )
            : undefined;
        if (isLater) this.measuredLater.add(solids);
        return {
            material,
            massGrams: known ? volume() * known.density * 1000 : undefined,
            geometry:
                geometry ??
                new LateGeometry(solids, handles, drawn!.mesh!.bounds),
            drawn,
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

/** The middle of each end of what a feature made, along its length. */
function endsOf(feature: FeatureName, low: Vec3, high: Vec3) {
    const axis = isLength(feature) ? 0 : 2;
    const along: Vec3 = axis === 0 ? [1, 0, 0] : [0, 0, 1];
    const across: Vec3 = axis === 0 ? [0, 1, 0] : [1, 0, 0];
    const at = (end: number): Vec3 => along.map((each) => each * end) as Vec3;
    return new Map([
        ["start", [frame(at(low[axis]), scaled(along, -1), across)]],
        ["end", [frame(at(high[axis]), along, across)]]
    ]);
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
    moves: undefined,
    fixedTo: undefined,
    measures: undefined,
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

/** Without the digits that converting its units leaves. */
function plain(value: number): number {
    return Number(value.toFixed(4));
}

function shapeName(
    entry: Extract<PartEntry, { shape: string }>,
    units: Units,
    stock?: Stock
): string {
    if (stock && "length" in entry) {
        return `${stock.name}, ${plain(entry.length)} ${units} long`;
    }
    const of = entry.material ? ` ${entry.material}` : "";
    switch (entry.shape) {
        case "plate":
            return `${plain(entry.thickness)} ${units}${of} plate`;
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
                    `Pose ${pose} moves ${id}, which follows ${follows.part}: move only that`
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
                ([run, { around, tensioner, fixedTo = [] }]) =>
                    [
                        ...around,
                        ...(tensioner ? [tensioner] : []),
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
function placements(file: AssemblyFile, entries: Map<string, Entry>) {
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
        const { on, at = [0, 0, 0], zAxis, xAxis, turn = 0, moves } = entry;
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
        finding.pop();
        found.set(id, held);
        return held;
    };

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
        const own = connectorOf(from, reference, target.connectors, connector);
        return held.flatMap(({ joint, at }) =>
            own.map((inner) => ({ joint, at: within(at, inner) }))
        );
    };

    for (const id of entries.keys()) heldOf(id);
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
        const { type, range, follows } = entry.moves!;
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
                range: range ?? (isMoved ? reached : undefined)
            };
        }
        const mover = moving.findIndex(
            (each) => each.id === folder + follows.part
        );
        if (mover < 0) {
            throw new PartsError(
                `${id} follows ${follows.part}, which isn't a part with moves`
            );
        }
        return { id, type, units, follows: { mover, ratio: follows.ratio } };
    });
    for (const { id, follows } of movers) {
        const seen = new Set([id]);
        for (let next = follows; next; next = movers[next.mover].follows) {
            const { id: leader } = movers[next.mover];
            if (seen.has(leader)) {
                throw new PartsError(
                    `Parts follow each other in a circle: ${[...seen, leader].join(", ")}`
                );
            }
            seen.add(leader);
        }
    }
    return movers;
}

/** A run goes along with its pulleys, or stretches between them where they move apart. */
function placeOfRun(heldOf: ReadonlyMap<Part, Held>) {
    return ({ around, strip }: RunPart): Place => {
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

/** A connector's frames, by its name, and `#n` for one hole of a pattern. */
function connectorOf(
    from: string,
    reference: string,
    connectors: Model["connectors"],
    connector: string
): Frame[] {
    const [, index] = /#(\d+)/.exec(connector) ?? [];
    const frames = connectors.get(connector.replace(/#\d+/, ""));
    const found = frames && (index ? [frames[Number(index) - 1]] : frames);
    if (!found?.[0]) {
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
