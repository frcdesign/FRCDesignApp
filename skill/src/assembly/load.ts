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
    type PartMesh,
    tappedHoles
} from "../../../fs/src/cli/part-mesh.ts";
import { byPartNumber } from "../find.ts";
import { buildPart, partEvaluator } from "../get.ts";
import {
    type Electrical,
    findPart,
    type PartLibrary,
    PartsError
} from "../library.ts";
import {
    type AssemblyFile,
    parseAssembly,
    type PartEntry,
    type RunEntry,
    type Units
} from "./file.ts";
import {
    type Frame,
    frame,
    inverse,
    slidAlong,
    turnedAbout,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { type Geometry, geometryOf } from "./geometry.ts";
import { readSettings, type Settings } from "./settings.ts";
import { aroundNamed, eachFile } from "./names.ts";
import { type Made, Operations, type Stock } from "./operations.ts";
import { frameOfRun, type RunPart, runParts } from "./runs.ts";
import {
    isOperation,
    makeShape,
    operationConnectors,
    operationShape,
    wholePlate,
    MM_IN,
    blankOf
} from "./shapes.ts";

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
}

/** How a part looks, which takes longer to make than what a check needs. */
interface Drawn {
    mesh: PartMesh;
    page: PageMesh;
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
    entry: PartEntry | RunEntry;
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
    /** Every file it was read from. */
    paths: string[];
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
}

/** An assembly as it's built, without the game pieces shown in it. */
export function withoutPieces(assembly: Assembly): Assembly {
    const { parts, placed, placedAt } = assembly;
    const isKept = parts.map((part) => !isGamePiece(part));
    if (isKept.every(Boolean)) return assembly;
    const kept = <T>(list: readonly T[]) => list.filter((_, i) => isKept[i]);
    return {
        ...assembly,
        parts: kept(parts),
        placed: (pose) => kept(placed(pose)),
        placedAt: (amounts) => kept(placedAt(amounts))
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

/** What a library part's connectors are for, by which it can be mounted. */
const MAIN = "main";

interface LoaderOptions {
    /** Off, its parts can be checked but not shown, and load faster. */
    isDrawn?: boolean;
}

/** Loads assemblies, keeping each part built for the next time one is read. */
export class Loader {
    private readonly models = new Map<string, Model>();
    private readonly evaluator: Evaluator;
    readonly operations: Operations;

    private readonly isDrawn: boolean;

    constructor(
        private readonly library: PartLibrary,
        { isDrawn = true }: LoaderOptions = {}
    ) {
        this.isDrawn = isDrawn;
        this.evaluator = partEvaluator(library);
        this.operations = new Operations(this.evaluator);
    }

    load(path: string): Assembly {
        const start = resolve(path);
        const entries = new Map<string, Entry>();
        const settings = readSettings(dirname(start));
        const paths = settings.path ? [settings.path] : [];
        const file = this.read(start, "", entries, paths, []);
        const poses = [
            "start",
            ...Object.keys(file.poses ?? {}).filter((name) => name !== "start")
        ];
        checkPoses(file, entries);
        const made: Part[] = [];
        const frames = placements(entries, {});
        for (const entry of entries.values()) {
            if (entry.model === undefined) continue;
            const { model } = entry;
            frames.get(entry.id)!.forEach((_, i, all) => {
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
        const indexOf = new Map(made.map((part, i) => [part, i]));
        const partFrames = (amounts: Record<string, number>) => {
            const at = placements(entries, amounts);
            return [...entries.values()].flatMap((entry) =>
                entry.model ? at.get(entry.id)! : []
            );
        };
        const atStart = partFrames({});
        const runs = runParts(
            { file, assemblies, parts: made },
            (part) => atStart[indexOf.get(part)!],
            this.operations,
            (key, looks, make) =>
                this.kept(key, () => this.modelFrom(key, looks, make()))
        );
        const parts = [...made, ...runs];
        const known = new Map<string, Frame[]>();
        const placedAt = (amounts: Record<string, number>) => {
            const at = partFrames(amounts);
            return [
                ...at,
                ...runs.map(({ around }) =>
                    frameOfRun(around, ({ part }) => at[indexOf.get(part)!])
                )
            ];
        };
        const placed = (pose: string): Frame[] => {
            let found = known.get(pose);
            if (found === undefined) {
                found = placedAt(movedIn(file, pose));
                known.set(pose, found);
            }
            return found;
        };
        return {
            file,
            settings,
            paths,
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
            placedAt
        };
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
        }
        return model;
    }

    private libraryPart(
        id: string,
        entry: Extract<PartEntry, { part?: string; partNumber?: string }>
    ): Model {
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
                    handles = solids.fromStep(text);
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
        const volume = handles.reduce(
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
        return {
            material,
            massGrams: known ? volume * known.density * 1000 : undefined,
            geometry: geometryOf(solids, handles),
            drawn: this.isDrawn
                ? drawnAs(
                      meshSolids(solids, handles, looks, isMetal ? 0.55 : 0)
                  )
                : undefined
        };
    }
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

function movedIn(file: AssemblyFile, pose: string): Record<string, number> {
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
                if (!(each in file.parts) && !(each in (file.runs ?? {}))) {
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

/** Where each entry's parts are, with some moved. */
function placements(
    entries: Map<string, Entry>,
    amounts: Record<string, number>
): Map<string, Frame[]> {
    const found = new Map<string, Frame[]>();
    const finding: string[] = [];

    const framesOf = (id: string): Frame[] => {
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
        const base = folder ? framesOf(folder.slice(0, -1)) : [WORLD];
        const targets =
            on === undefined
                ? base
                : [on]
                      .flat()
                      .flatMap((each) => connectorFrames(id, folder, each));
        if (model === undefined && targets.length > 1) {
            throw new PartsError(`${id}: an assembly goes in one place`);
        }
        const origin = scaled(at, mm);
        let local =
            zAxis || xAxis
                ? frame(origin, zAxis ?? [0, 0, 1], xAxis)
                : { ...WORLD, origin };
        if (turn) local = within(local, turnedAbout("z", turn));
        const amount = amounts[id] ?? 0;
        if (moves && amount) {
            local = within(
                local,
                moves.type === "slide"
                    ? slidAlong(moves.axis, amount * mm)
                    : turnedAbout(moves.axis, amount)
            );
        }
        const { own, isFacingOut } = mountOf(id, entry, connectors, model);
        if (isFacingOut !== (entry.flip ?? false)) {
            local = within(local, turnedAbout("x", 180));
        }
        const last = within(local, inverse(own));
        const frames = targets.map((target) => within(target, last));
        finding.pop();
        found.set(id, frames);
        return frames;
    };

    const connectorFrames = (
        from: string,
        folder: string,
        reference: string
    ): Frame[] => {
        const [, name, copy, connector] =
            /^([^.#]+)(?:#(\d+))?(?:\.(.+))?$/.exec(reference) ?? [];
        const target = entries.get(folder + name);
        if (name === undefined || target === undefined) {
            throw new PartsError(
                `${from} is on ${reference}, but there's no part ${name ?? reference}`
            );
        }
        const all = framesOf(target.id);
        if (copy && !all[Number(copy) - 1]) {
            throw new PartsError(
                `${from} is on ${reference}, but there are ${all.length} of it`
            );
        }
        const frames = copy ? [all[Number(copy) - 1]] : all;
        if (connector === undefined) return frames;
        const own = connectorOf(from, reference, target.connectors, connector);
        return frames.flatMap((each) =>
            own.map((inner) => within(each, inner))
        );
    };

    for (const id of entries.keys()) framesOf(id);
    return found;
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
