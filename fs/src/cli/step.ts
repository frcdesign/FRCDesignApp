/**
 * Reads planar profiles out of STEP files, so vendor parts can be turned into sketch profiles.
 *
 * Only what a profile needs is supported: planar faces bounded by lines, circles, and (non-rational) B-spline curves.
 * B-splines become FitSplines through points sampled along them; see `StepFile.profile`.
 */

import type { Files } from "../util/files.ts";
import { Arc, type Entity, FitSpline, Line, Point } from "./sketches.ts";

export class StepError extends Error {}

export class Ref {
    constructor(readonly id: number) {}
}

export class StepEnum {
    constructor(readonly value: string) {}
}

export class Instance {
    constructor(
        readonly type: string,
        readonly args: StepValue[]
    ) {}
}

export type StepValue = Ref | StepEnum | Instance | string | number | null | StepValue[];

const TOKEN = new RegExp(
    String.raw`\s*(?:(?<ref>#\d+)|(?<string>'(?:[^']|'')*')|(?<enum>\.[A-Z0-9_]+\.)` +
        String.raw`|(?<number>[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|(?<name>[A-Z_][A-Z0-9_]*)|(?<punct>[(),$*]))`,
    "y"
);

interface Token {
    groups: Record<string, string | undefined>;
    start: number;
    punctStart: number;
    end: number;
}

function token(text: string, position: number): Token | null {
    TOKEN.lastIndex = position;
    const match = TOKEN.exec(text);
    if (!match) return null;
    const groups = match.groups as Record<string, string | undefined>;
    const end = position + match[0].length;
    return { groups, start: position, punctStart: groups.punct ? end - groups.punct.length : -1, end };
}

function repr(text: string): string {
    return `'${text.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
}

/** Parses one parameter (possibly a list or a typed value) starting at position. */
function parseValue(text: string, position: number): [StepValue, number] {
    const match = token(text, position);
    if (!match) throw new StepError(`Can't parse STEP parameter at ${repr(text.slice(position, position + 40))}`);
    const { groups, end } = match;
    if (groups.ref) return [new Ref(Number(groups.ref.slice(1))), end];
    if (groups.string) return [groups.string.slice(1, -1).replaceAll("''", "'"), end];
    if (groups.enum) return [new StepEnum(groups.enum.slice(1, -1)), end];
    if (groups.number) return [Number(groups.number), end];
    if (groups.name) {
        // A typed value, e.g. LENGTH_MEASURE(1.0)
        const [args, after] = parseList(text, end);
        return [new Instance(groups.name, args), after];
    }
    if (groups.punct === "(") return parseList(text, match.punctStart);
    return [null, end]; // $ or *
}

function parseList(text: string, position: number): [StepValue[], number] {
    let match = token(text, position);
    if (!match || match.groups.punct !== "(") {
        throw new StepError(`Expected a list at ${repr(text.slice(position, position + 40))}`);
    }
    const values: StepValue[] = [];
    position = match.end;
    for (;;) {
        match = token(text, position);
        if (match && match.groups.punct === ")") return [values, match.end];
        const [value, after] = parseValue(text, position);
        values.push(value);
        position = after;
        match = token(text, position);
        if (match && match.groups.punct === ",") position = match.end;
    }
}

/** Parses `NAME(...)`, or a complex instance `(NAME(...) NAME(...))`, into its parts. */
function parseInstances(body: string): Instance[] {
    body = body.trim();
    if (body.startsWith("(")) {
        const parts: Instance[] = [];
        let position = 1;
        for (;;) {
            const match = token(body, position);
            if (match === null || match.groups.punct === ")") return parts;
            const [args, after] = parseList(body, match.end);
            position = after;
            parts.push(new Instance(match.groups.name!, args));
        }
    }
    const match = token(body, 0);
    if (match === null || !match.groups.name) throw new StepError(`Can't parse STEP entity ${repr(body.slice(0, 40))}`);
    const [args] = parseList(body, match.end);
    return [new Instance(match.groups.name, args)];
}

type Vector = [number, number, number];

export class StepFile {
    readonly header: string;
    readonly entities = new Map<number, Instance[]>();
    readonly text = new Map<number, string>();
    readonly inchesPerUnit: number;

    constructor(text: string) {
        text = text.replace(/\/\*[\s\S]*?\*\//g, "");
        const index = text.indexOf("DATA;");
        if (index < 0) throw new StepError("No DATA section.");
        const data = text.slice(index + "DATA;".length);
        this.header = text.slice(0, index);
        for (const match of data.matchAll(/#(\d+)\s*=\s*([\s\S]*?);(?=\s*(?:#\d+\s*=|ENDSEC))/g)) {
            this.entities.set(Number(match[1]), parseInstances(match[2]!));
            this.text.set(Number(match[1]), match[2]!.trim());
        }
        this.inchesPerUnit = this.lengthUnit();
    }

    /** Reads a STEP file (undecodable bytes replaced, as Python's `errors="replace"`). */
    static read(files: Files, path: string): StepFile {
        return new StepFile(files.readText(path));
    }

    private entity(id: number): Instance[] {
        const found = this.entities.get(id);
        if (found === undefined) throw new StepError(`No entity #${id}`);
        return found;
    }

    get(ref: StepValue, type: string | null = null): Instance {
        const instances = this.entity((ref as Ref).id);
        if (type === null) return instances[0]!;
        const found = instances.find((instance) => instance.type === type);
        if (found === undefined) throw new StepError(`#${(ref as Ref).id} isn't a ${type}`);
        return found;
    }

    private representations(): Instance[][] {
        return [...this.entities.values()].filter((instances) =>
            ["ADVANCED_BREP_SHAPE_REPRESENTATION", "MANIFOLD_SURFACE_SHAPE_REPRESENTATION"].includes(instances[0]!.type)
        );
    }

    /** Inches per unit of the solid's representation (files may define several units). */
    private lengthUnit(): number {
        let candidates: Instance[][] = [];
        for (const representation of this.representations()) {
            const context = this.entity((representation[0]!.args[2] as Ref).id);
            for (const instance of context) {
                if (instance.type === "GLOBAL_UNIT_ASSIGNED_CONTEXT") {
                    candidates.push(...(instance.args[0] as Ref[]).map((ref) => this.entity(ref.id)));
                }
            }
        }
        if (!candidates.length) candidates = [...this.entities.values()];
        for (const instances of candidates) {
            const types = new Map(instances.map((instance) => [instance.type, instance]));
            if (!types.has("LENGTH_UNIT")) continue;
            const conversion = types.get("CONVERSION_BASED_UNIT");
            if (conversion) {
                const name = (conversion.args[0] as string).toLowerCase();
                if (name === "inch" || name === "in") return 1.0;
                if (name === "foot" || name === "ft") return 12.0;
            }
            const si = types.get("SI_UNIT");
            if (si) {
                const prefix = si.args[0];
                const scales: Record<string, number> = { MILLI: 1e-3, CENTI: 1e-2 };
                const scale = prefix instanceof StepEnum ? scales[prefix.value] : 1.0;
                if (scale !== undefined) return scale / 0.0254;
            }
        }
        throw new StepError("Couldn't find the file's length unit.");
    }

    // Geometry

    point(ref: StepValue): Vector {
        let instance = this.get(ref);
        if (instance.type === "VERTEX_POINT") instance = this.get(instance.args[1]!);
        const [x, y, z] = instance.args[1] as number[];
        const scale = this.inchesPerUnit;
        return [x! * scale, y! * scale, z! * scale];
    }

    direction(ref: StepValue): Vector {
        return [...(this.get(ref, "DIRECTION").args[1] as number[])] as Vector;
    }

    // Profiles

    /**
     * The outer loop of a planar face perpendicular to Z, as sketch entities in inches.
     *
     * @param z The face's height (in inches); defaults to the highest such face.
     * @param tolerance How far (in inches) a FitSpline may stray from the B-spline it replaces, as estimated by fitting
     *     a cubic spline through the points sampled.
     * @param holes Also include its inner loops (e.g. an extrusion's center bore), after the outer one.
     */
    profile(options: { z?: number | null; tolerance?: number; holes?: boolean } = {}): Entity[] {
        const { z = null, tolerance = 2e-4, holes = false } = options;
        const [id, face] = this.face(z);
        const outer = this.outerLoop(id, face);
        const loops = [outer];
        if (holes) {
            for (const bound of face.args[1] as Ref[]) {
                const loop = this.get(this.get(bound).args[1]!, "EDGE_LOOP");
                if (loop !== outer) loops.push(loop);
            }
        }
        return loops.flatMap((loop) => (loop.args[1] as Ref[]).map((ref) => this.edge(ref, tolerance)));
    }

    /**
     * Every planar face perpendicular to Z within `within` of height z (in inches), each as its outer loop and its inner
     * loops, as `profile` reads them: an engraving's floor, each letter a face.
     */
    faces(z: number, options: { tolerance?: number; within?: number } = {}): { outer: Entity[]; holes: Entity[][] }[] {
        const { tolerance = 2e-4, within = 1e-6 } = options;
        const found: { outer: Entity[]; holes: Entity[][] }[] = [];
        for (const [id, instances] of this.entities) {
            const face = instances[0]!;
            if (face.type !== "ADVANCED_FACE") continue;
            const plane = this.get(face.args[2]!);
            if (plane.type !== "PLANE") continue;
            const placement = this.get(plane.args[1]!);
            if (Math.abs(Math.abs(this.direction(placement.args[2]!)[2]) - 1) > 1e-9) continue;
            if (Math.abs(this.point(placement.args[1]!)[2] - z) > within) continue;
            const outer = this.outerLoop(id, face);
            const entities = (loop: Instance): Entity[] => (loop.args[1] as Ref[]).map((ref) => this.edge(ref, tolerance));
            const holes = (face.args[1] as Ref[])
                .map((bound) => this.get(this.get(bound).args[1]!, "EDGE_LOOP"))
                .filter((loop) => loop !== outer);
            found.push({ outer: entities(outer), holes: holes.map(entities) });
        }
        return found;
    }

    /** The planar face perpendicular to Z at height z (in inches), or the highest one. */
    private face(z: number | null): [number, Instance] {
        let faces: [number, number, Instance][] = [];
        for (const [id, instances] of this.entities) {
            const face = instances[0]!;
            if (face.type !== "ADVANCED_FACE") continue;
            const plane = this.get(face.args[2]!);
            if (plane.type !== "PLANE") continue;
            const placement = this.get(plane.args[1]!);
            const normal = this.direction(placement.args[2]!);
            if (Math.abs(Math.abs(normal[2]) - 1) > 1e-9) continue;
            faces.push([this.point(placement.args[1]!)[2], id, face]);
        }
        if (z !== null) faces = faces.filter((face) => Math.abs(face[0] - z) < 1e-6);
        if (!faces.length) {
            throw new StepError(`No planar face perpendicular to Z${z === null ? "" : ` at z = ${pyStr(z)}`}.`);
        }
        // The first of the highest, as Python's max
        let best = faces[0]!;
        for (const face of faces) if (face[0] > best[0]) best = face;
        return [best[1], best[2]];
    }

    /** A STEP file holding only the face `profile` reads (and its units), so a vendor's long extrusion can be kept as
     * just its cross section. */
    trimmed(z: number | null = null): string {
        const [id] = this.face(z);
        const contexts = this.representations().map((instances) => (instances[0]!.args[2] as Ref).id);
        if (!contexts.length) throw new StepError("Couldn't find the file's representation context.");
        const kept = new Set<number>();
        const pending = [id, contexts[0]!];
        while (pending.length) {
            const current = pending.pop()!;
            if (kept.has(current)) continue;
            kept.add(current);
            pending.push(...refs(this.entity(current)));
        }
        const representation = Math.max(...this.entities.keys()) + 1;
        const lines = [...kept].sort((a, b) => a - b).map((entity) => `#${entity} = ${this.text.get(entity)};`);
        lines.push(`#${representation} = ADVANCED_BREP_SHAPE_REPRESENTATION('', (#${id}), #${contexts[0]});`);
        return this.header + "DATA;\n" + lines.join("\n") + "\nENDSEC;\nEND-ISO-10303-21;\n";
    }

    /** A face's outer loop: its FACE_OUTER_BOUND, or (as some exporters only write FACE_BOUNDs) the bound reaching
     * furthest from the origin. */
    private outerLoop(id: number, face: Instance): Instance {
        const bounds = (face.args[1] as Ref[]).map((ref) => this.get(ref));
        const outer = bounds.filter((bound) => bound.type === "FACE_OUTER_BOUND");
        if (outer.length > 1) throw new StepError(`Face #${id} has more than one outer bound.`);
        if (outer.length) return this.get(outer[0]!.args[1]!, "EDGE_LOOP");
        const loops = bounds.map((bound) => this.get(bound.args[1]!, "EDGE_LOOP"));
        const reach = (loop: Instance): number =>
            Math.max(
                ...(loop.args[1] as Ref[]).flatMap((ref) =>
                    this.get(this.get(ref, "ORIENTED_EDGE").args[3]!, "EDGE_CURVE")
                        .args.slice(1, 3)
                        .map((vertex) => {
                            const [x, y] = this.point(vertex);
                            return Math.hypot(x, y);
                        })
                )
            );
        let best = loops[0]!;
        let bestReach = reach(best);
        for (const loop of loops.slice(1)) {
            const each = reach(loop);
            if (each > bestReach) [best, bestReach] = [loop, each];
        }
        return best;
    }

    private edge(ref: Ref, tolerance: number): Entity {
        const oriented = this.get(ref, "ORIENTED_EDGE");
        const edge = this.get(oriented.args[3]!, "EDGE_CURVE");
        const [start, end] = edge.args.slice(1, 3).map((vertex) => {
            const [x, y] = this.point(vertex);
            return new Point(x, y);
        }) as [Point, Point];
        const curve = this.get(edge.args[3]!);
        const forward = edge.args[4] instanceof StepEnum && edge.args[4].value === "T";
        if (curve.type === "LINE") return new Line(start, end);
        if (curve.type === "CIRCLE") {
            const placement = this.get(curve.args[1]!);
            const [cx, cy] = this.point(placement.args[1]!);
            const center = new Point(cx, cy);
            const counterclockwise = this.direction(placement.args[2]!)[2] > 0 === forward;
            const [a, b] = counterclockwise ? [start, end] : [end, start];
            const radius = (curve.args[2] as number) * this.inchesPerUnit;
            const arc = Arc.around(center, radius, a.sub(center).angle, b.sub(center).angle);
            return new Arc(start, arc.mid, end);
        }
        if (curve.type === "B_SPLINE_CURVE_WITH_KNOTS") {
            const spline = BSpline.fromStep(this, curve);
            const points = spline.fitPoints(tolerance);
            if (!forward) points.reverse();
            // The ends must be exactly the vertices, so the profile closes
            return new FitSpline([start, ...points.slice(1, -1), end]);
        }
        throw new StepError(`Unsupported curve ${curve.type} in edge #${(oriented.args[3] as Ref).id}.`);
    }
}

function pyStr(value: number): string {
    return Number.isInteger(value) ? String(value) : String(value);
}

/** The ids of the entities a parsed value refers to. */
function refs(value: StepValue): number[] {
    if (value instanceof Ref) return [value.id];
    if (value instanceof Instance) return refs(value.args);
    if (Array.isArray(value)) return value.flatMap(refs);
    return [];
}

/** Python's `bisect.bisect_right`. */
function bisectRight(values: readonly number[], value: number): number {
    let low = 0;
    let high = values.length;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (value < values[middle]!) high = middle;
        else low = middle + 1;
    }
    return low;
}

type Point2 = [number, number];

const dist = (a: Point2, b: Point2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

class BSpline {
    constructor(
        readonly degree: number,
        readonly controlPoints: Point2[],
        /** With multiplicity */
        readonly knots: number[]
    ) {}

    static fromStep(step: StepFile, curve: Instance): BSpline {
        const degree = Math.trunc(curve.args[1] as number);
        const refs = curve.args[2] as Ref[];
        const multiplicities = curve.args[6] as number[];
        const knots = curve.args[7] as number[];
        const expanded: number[] = [];
        knots.forEach((knot, index) => {
            if (index < multiplicities.length) {
                for (let i = 0; i < Math.trunc(multiplicities[index]!); i++) expanded.push(knot);
            }
        });
        return new BSpline(
            degree,
            refs.map((ref) => step.point(ref).slice(0, 2) as Point2),
            expanded
        );
    }

    get domain(): [number, number] {
        return [this.knots[this.degree]!, this.knots[this.knots.length - this.degree - 1]!];
    }

    /** De Boor's algorithm. */
    at(t: number): Point2 {
        const p = this.degree;
        const U = this.knots;
        const n = this.controlPoints.length - 1;
        const [low, high] = this.domain;
        t = Math.min(Math.max(t, low), high);
        const k = Math.min(Math.max(bisectRight(U, t) - 1, p), n);
        const d: number[][] = [];
        for (let j = 0; j <= p; j++) d.push([...this.controlPoints[j + k - p]!]);
        for (let r = 1; r <= p; r++) {
            for (let j = p; j > r - 1; j--) {
                const denominator = U[j + 1 + k - r]! - U[j + k - p]!;
                const alpha = denominator === 0 ? 0.0 : (t - U[j + k - p]!) / denominator;
                d[j] = [0, 1].map((c) => (1 - alpha) * d[j - 1]![c]! + alpha * d[j]![c]!);
            }
        }
        return [d[p]![0]!, d[p]![1]!];
    }

    /**
     * Points along the curve which a cubic spline through them follows to within tolerance.
     *
     * Candidates are the curve's knots (where exporters concentrate them around detail), each span split in four;
     * points are added where the fit strays furthest until it's close enough.
     */
    fitPoints(tolerance: number): Point[] {
        const [low, high] = this.domain;
        const knots = [...new Set(this.knots.filter((k) => low <= k && k <= high))].sort((a, b) => a - b);
        const candidateSet = new Set<number>([high]);
        for (let s = 0; s + 1 < knots.length; s++) {
            const a = knots[s]!;
            const b = knots[s + 1]!;
            for (let i = 0; i < 4; i++) candidateSet.add(a + ((b - a) * i) / 4);
        }
        const candidates = [...candidateSet].sort((a, b) => a - b);
        const points = candidates.map((t) => this.at(t));
        const step = Math.max(1, Math.floor(candidates.length / 8));
        const selectedSet = new Set<number>([candidates.length - 1]);
        for (let i = 0; i < candidates.length; i += step) selectedSet.add(i);
        const selected = [...selectedSet].sort((a, b) => a - b);
        for (;;) {
            const [worst, worstIndex] = worstFit(points, selected);
            if (worst <= tolerance || worstIndex === null) {
                return selected.map((index) => new Point(points[index]![0], points[index]![1]));
            }
            selected.splice(bisectRight(selected, worstIndex), 0, worstIndex);
        }
    }
}

/** How far the unselected points are from a cubic spline through the selected ones. */
function worstFit(points: readonly Point2[], selected: number[]): [number, number | null] {
    const chosen = selected.map((index) => points[index]!);
    const lengths = [0.0];
    for (let i = 0; i + 1 < chosen.length; i++) lengths.push(lengths[lengths.length - 1]! + dist(chosen[i]!, chosen[i + 1]!));
    const x = naturalCubic(lengths, chosen.map((p) => p[0]));
    const y = naturalCubic(lengths, chosen.map((p) => p[1]));
    let worst = 0.0;
    let worstIndex: number | null = null;
    for (let gap = 0; gap < selected.length - 1; gap++) {
        const start = lengths[gap]!;
        const end = lengths[gap + 1]!;
        const samples: Point2[] = [];
        for (let f = 0; f <= 32; f++) {
            const t = start + ((end - start) * f) / 32;
            samples.push([x(t), y(t)]);
        }
        for (let index = selected[gap]! + 1; index < selected[gap + 1]!; index++) {
            const distance = Math.min(...samples.map((sample) => dist(points[index]!, sample)));
            if (distance > worst) [worst, worstIndex] = [distance, index];
        }
    }
    return [worst, worstIndex];
}

/** A natural cubic spline through (ts[i], values[i]), as a function. */
function naturalCubic(ts: readonly number[], values: readonly number[]): (t: number) => number {
    const n = ts.length - 1;
    if (n < 2) {
        return (t) => values[0]! + ((values[n]! - values[0]!) * (t - ts[0]!)) / (ts[n]! - ts[0]! || 1);
    }
    const h = Array.from({ length: n }, (_, i) => ts[i + 1]! - ts[i]!);
    const alpha = [0.0];
    for (let i = 1; i < n; i++) {
        alpha.push(
            (3 / h[i]!) * (values[i + 1]! - values[i]!) - (3 / h[i - 1]!) * (values[i]! - values[i - 1]!)
        );
    }
    const l = [1.0, ...new Array<number>(n).fill(0.0)];
    const mu = new Array<number>(n + 1).fill(0.0);
    const z = new Array<number>(n + 1).fill(0.0);
    for (let i = 1; i < n; i++) {
        l[i] = 2 * (ts[i + 1]! - ts[i - 1]!) - h[i - 1]! * mu[i - 1]!;
        mu[i] = h[i]! / l[i]!;
        z[i] = (alpha[i]! - h[i - 1]! * z[i - 1]!) / l[i]!;
    }
    const c = new Array<number>(n + 1).fill(0.0);
    const b = new Array<number>(n).fill(0.0);
    const d = new Array<number>(n).fill(0.0);
    for (let j = n - 1; j >= 0; j--) {
        c[j] = z[j]! - mu[j]! * c[j + 1]!;
        b[j] = (values[j + 1]! - values[j]!) / h[j]! - (h[j]! * (c[j + 1]! + 2 * c[j]!)) / 3;
        d[j] = (c[j + 1]! - c[j]!) / (3 * h[j]!);
    }
    return (t) => {
        const j = Math.min(Math.max(bisectRight(ts, t) - 1, 0), n - 1);
        const x = t - ts[j]!;
        return values[j]! + b[j]! * x + c[j]! * x * x + d[j]! * x ** 3;
    };
}
