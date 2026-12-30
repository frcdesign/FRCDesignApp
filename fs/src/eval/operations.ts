/** The evaluator's operations (`op...`): what each does to a `GeometryModel`, with plain values. */

import { OperationError, type FeatureId } from "./geometry-values.ts";
import { POINT_TOLERANCE, type Body, type Entity, type GeometryModel, type Lineage } from "./model.ts";
import { convexity } from "./measure.ts";
import { offsetBands } from "./offset-wire.ts";
import { moved, turned, type BooleanKind, type EntityKind, type Frame, type Motion } from "./solids.ts";
import { add, cross, norm, perpendicular, rotated, scale, sub, unit, type Vec3 } from "./vectors.ts";

/** How far edges turn where they meet that still go on smoothly, in radians */
const SMOOTH = 1e-6;

/** Values kept by a point near enough to one asked for. */
class Places<T> {
    private readonly cells = new Map<string, { point: Vec3; value: T }[]>();

    add(point: Vec3, value: T): void {
        const key = this.cell(point).join();
        this.cells.set(key, [...(this.cells.get(key) ?? []), { point, value }]);
    }

    find(point: Vec3): T[] {
        const [x, y, z] = this.cell(point);
        const found: T[] = [];
        for (const dx of [-1, 0, 1])
            for (const dy of [-1, 0, 1])
                for (const dz of [-1, 0, 1])
                    for (const each of this.cells.get([x + dx, y + dy, z + dz].join()) ?? [])
                        if (norm(sub(each.point, point)) < POINT_TOLERANCE) found.push(each.value);
        return found;
    }

    private cell(point: Vec3): Vec3 {
        return point.map((c) => Math.round(c / POINT_TOLERANCE)) as Vec3;
    }
}

/** How many solids are united all at once, or tools are cut in groups */
const MANY = 8;
/** How many tools are cut at once, where there are many: a group that fails is cut one at a time */
const GROUP = 15;

/** A function called once, when its answer's first wanted. */
function lazy<T>(find: () => T): () => T {
    let found: { value: T } | undefined;
    return () => (found ??= { value: find() }).value;
}

/** What `make` makes, or undefined where brepkit can't. */
function attempt<T>(make: () => T): T | undefined {
    try {
        return make();
    } catch {
        return undefined;
    }
}

function faces(model: GeometryModel, tids: readonly string[]): Entity[] {
    const found = tids.flatMap((tid) => {
        const entity = model.entities.get(tid);
        return entity?.kind === "FACE" ? [entity] : [];
    });
    if (!found.length) throw new OperationError("Select faces to extrude or revolve");
    return found;
}

/** The planes of the faces an extrude or revolve starts at, and of those it ends at. */
interface Caps {
    start: [Vec3, Vec3][];
    end: [Vec3, Vec3][];
}

/**
 * Adds what an extrude or revolve made of `profile`, a body per solid, with their caps marked. Each face around them is
 * made from the profile's edge that's on it once `halfway` moves it to the middle of the operation.
 */
function newSolids(model: GeometryModel, op: FeatureId, made: readonly number[], caps: Caps, profile: readonly Entity[], halfway: (p: Vec3) => Vec3): void {
    const role = (face: number) => (["start", "end"] as const).find((each) => caps[each].some((cap) => model.solids.isOnPlane(face, ...cap)));
    const edges = lazy(() => edgesOf(model, profile).map((edge) => ({ tid: edge.tid, middle: halfway(model.solids.along(edge.handle, 0.5).point) })));
    for (const solid of made) {
        const around = lazy(() => model.solids.edgeFaces(solid));
        model.addBody("SOLID", model.solids.shapeOf(solid), op, {
            lineage: (kind, handle) => {
                // An edge around a cap is a cap's too
                if (kind === "EDGE") return { role: (around().get(handle) ?? []).map(role).find((cap) => cap !== undefined) };
                if (kind !== "FACE") return undefined;
                const cap = role(handle);
                if (cap !== undefined) return { role: cap };
                return { parents: lazy(() => edges().filter(({ middle }) => model.solids.distance("FACE", handle, middle) < POINT_TOLERANCE).map(({ tid }) => tid)) };
            }
        });
    }
}

/** The edges around faces. */
function edgesOf(model: GeometryModel, of: readonly Entity[]): Entity[] {
    const around = new Set(of.flatMap((face) => model.solids.faceEdges(face.handle)));
    const bodies = new Set(of.map((face) => face.body));
    return [...bodies].flatMap((body) => model.bodies.get(body)?.edges ?? []).map((tid) => model.entity(tid)).filter((edge) => around.has(edge.handle));
}

/** The planes sketch regions or faces are on, moved by `move`. */
function planesOf(model: GeometryModel, profile: readonly Entity[], move: (p: Vec3) => Vec3): [Vec3, Vec3][] {
    return profile.map(({ handle }) => {
        const surface = model.solids.surface(handle);
        if (surface.type !== "plane") throw new OperationError("Only planar faces can be extruded or revolved");
        const origin = move(surface.origin);
        return [origin, sub(move(add(surface.origin, surface.normal)), origin)];
    });
}

/** Extrudes faces `endDepth` along `direction`, and `startDepth` back from them. */
export function extrude(model: GeometryModel, op: FeatureId, faceIds: string[], direction: Vec3, endDepth: number, startDepth: number): void {
    direction = unit(direction);
    if (Math.abs(endDepth + startDepth) < 1e-12) throw new OperationError("An extrude's depth is zero");
    const from = faces(model, faceIds);
    const by = (depth: number) => (p: Vec3) => add(p, scale(direction, depth));
    const made = model.solids.extrude(from.map((face) => face.handle), direction, startDepth, endDepth);
    newSolids(model, op, made, { start: planesOf(model, from, by(-startDepth)), end: planesOf(model, from, by(endDepth)) }, from, by((endDepth - startDepth) / 2));
}

/** A solid through planar faces, one from each of `profiles`, in order. */
export function loft(model: GeometryModel, op: FeatureId, profiles: string[][]): void {
    const from = profiles.map((profile) => faces(model, profile));
    if (from.length < 2 || from.some((profile) => profile.length !== 1)) throw new OperationError("A loft needs at least two profiles, each one face");
    const planes = from.map((profile) => planesOf(model, profile, (p) => p));
    const made = model.solids.loft(from.map(([face]) => face!.handle));
    newSolids(model, op, [made], { start: planes[0]!, end: planes.at(-1)! }, from.flat(), (p) => p);
}

/** Revolves faces from the angle `start` to `end`, all the way around when they're the same. */
export function revolve(model: GeometryModel, op: FeatureId, faceIds: string[], axis: [Vec3, Vec3], start: number, end: number): void {
    const from = faces(model, faceIds);
    const turn = 2 * Math.PI;
    const angle = (((end - start) % turn) + turn) % turn;
    const full = angle < 1e-12 || turn - angle < 1e-12;
    const forward = full ? turn : ((end % turn) + turn) % turn;
    const back = full ? 0 : angle - forward;
    const by = (angle: number) => (p: Vec3) => rotated(p, axis, angle);
    const caps = (angle: number) => (full ? [] : planesOf(model, from, by(angle)));
    const made = model.solids.revolve(from.map((face) => face.handle), axis, back, forward);
    newSolids(model, op, made, { start: caps(-back), end: caps(forward) }, from, by((forward - back) / 2));
}

/** One of a pattern's cuts: its instance, what cut it, and the seed faces that cut before. */
interface PatternedCut {
    instance: PatternInstance;
    cutter: number;
    seeds: readonly Entity[];
}

/**
 * For the faces, edges, and vertices of what an operation made of solids: which of theirs each is (a piece of). A
 * face's is one of theirs on its surface; an edge's, from the two faces it's between; a vertex's, from where it is.
 */
class History {
    private readonly faceIds: Map<number, string>;
    private readonly edges = new Map<string, Entity[]>();
    /** Edges by each of the faces they're between */
    private readonly beside = new Map<string, Entity[]>();
    private readonly vertices = new Places<string>();
    private readonly claimed = new Set<string>();
    private readonly cuts = new Map<number, PatternedCut>();

    constructor(
        private readonly model: GeometryModel,
        inputs: readonly Body[],
        /** The inputs the result replaces, whose entities it keeps */
        private readonly replaced: ReadonlySet<string>,
        /** A subtraction's tools, whose faces are the subtraction's where they cut */
        private readonly cutters: ReadonlySet<string> = new Set()
    ) {
        const entities = (tids: readonly string[]) => tids.map((tid) => model.entity(tid));
        this.faceIds = new Map(inputs.flatMap((body) => entities(body.faces).map((face): [number, string] => [face.handle, face.tid])));
        for (const body of inputs) {
            const around = model.solids.edgeFaces(body.shape!.solid!);
            for (const edge of entities(body.edges)) {
                const key = this.between(around.get(edge.handle) ?? []);
                if (key === undefined) continue;
                this.edges.set(key, [...(this.edges.get(key) ?? []), edge]);
                for (const face of new Set(key.split(","))) this.beside.set(face, [...(this.beside.get(face) ?? []), edge]);
            }
            for (const vertex of entities(body.vertices)) this.vertices.add(model.solids.vertex(vertex.handle), vertex.tid);
        }
    }

    /** Runs one step of a boolean, whose result's faces then stand for the inputs' they came from. */
    boolean(kind: BooleanKind, a: number, b: number): number {
        const { solid, origins } = this.model.solids.boolean(kind, a, b);
        this.stand(origins);
        return solid;
    }

    together(solids: readonly number[]): number {
        const { solid, origins } = this.model.solids.uniteAll(solids);
        this.stand(origins);
        return solid;
    }

    cutTogether(solid: number, tools: readonly number[]): number {
        const { solid: cut, origins } = this.model.solids.cutAll(solid, tools);
        this.stand(origins);
        return cut;
    }

    /** A solid made by changing `from`, whose faces then stand for those of its they came from. */
    changed(from: number, solid: number): number {
        this.stand(this.model.solids.origins(solid, [from]));
        return solid;
    }

    stand(origins: ReadonlyMap<number, number>): void {
        for (const [face, from] of origins) {
            const tid = this.faceIds.get(from);
            if (tid !== undefined) this.faceIds.set(face, tid);
            const cut = this.cuts.get(from);
            if (cut !== undefined) this.cuts.set(face, cut);
        }
    }

    /** Takes the faces of a pattern's moved cutters as inputs too. */
    patterned(cuts: ReadonlyMap<number, PatternedCut>): void {
        for (const [face, cut] of cuts) this.cuts.set(face, cut);
    }

    private between(faces: readonly number[]): string | undefined {
        const tids = faces.map((face) => this.faceIds.get(face));
        return tids.length === 0 || tids.includes(undefined) ? undefined : tids.sort().join();
    }

    lineage(solid: number): (kind: EntityKind, handle: number) => Lineage | undefined {
        const around = this.model.solids.edgeFaces(solid);
        return (kind, handle) => {
            const tid = this.origin(kind, handle, around);
            const from = tid === undefined ? undefined : this.model.entities.get(tid);
            if (from === undefined) return this.patternLineage(kind, handle, around);
            if (this.cutters.has(from.body)) {
                return { parents: () => [from.tid], cutter: this.model.bodies.get(from.body)?.shape?.solid };
            }
            const keeps = this.replaced.has(from.body) && !this.claimed.has(from.tid);
            this.claimed.add(from.tid);
            return { from, ...(keeps ? { tid: from.tid } : {}) };
        };
    }

    /** For what a pattern's cut made: its instance, and for a face, the seed it's a copy of. */
    private patternLineage(kind: EntityKind, handle: number, around: ReadonlyMap<number, number[]>): Lineage | undefined {
        if (kind === "EDGE") {
            const instance = around.get(handle)?.map((face) => this.cuts.get(face)?.instance.name).find((name) => name !== undefined);
            return instance === undefined ? undefined : { instance };
        }
        const cut = kind === "FACE" ? this.cuts.get(handle) : undefined;
        if (cut === undefined) return undefined;
        const { solids } = this.model;
        return {
            instance: cut.instance.name,
            cutter: cut.cutter,
            parents: lazy(() => {
                const distance = (seed: Entity) =>
                    Math.min(...solids.faceEdges(seed.handle).map((edge) => solids.distance("FACE", handle, moved(cut.instance.motion, solids.middle(edge)))));
                const nearest = cut.seeds.map((seed) => ({ seed, away: distance(seed) })).reduce((a, b) => (b.away < a.away ? b : a));
                return [nearest.seed.tid];
            })
        };
    }

    private origin(kind: EntityKind, handle: number, around: ReadonlyMap<number, number[]>): string | undefined {
        if (kind === "FACE") return this.faceIds.get(handle);
        if (kind === "VERTEX") return this.vertices.find(this.model.solids.vertex(handle))[0];
        const key = this.between(around.get(handle) ?? []);
        if (key === undefined) return undefined;
        const { solids } = this.model;
        const middle = solids.middle(handle);
        const along = (edge: Entity) => solids.distance("EDGE", edge.handle, middle) < POINT_TOLERANCE;
        const found = this.edges.get(key)?.find(along);
        if (found !== undefined) return found.tid;
        // Of faces made into one, only one's id is in the key: the other's edges are the ones it lies along
        const { direction } = solids.along(handle, 0.5);
        const same = (edge: Entity) => along(edge) && norm(cross(solids.along(edge.handle, 0.5).direction, direction)) < SMOOTH;
        return key.split(",").flatMap((face) => this.beside.get(face) ?? []).find((edge) => solids.edgeType(edge.handle) === solids.edgeType(handle) && same(edge))?.tid;
    }
}

function solidBodies(model: GeometryModel, tids: readonly string[]): Body[] {
    return tids.flatMap((tid) => {
        const body = model.bodies.get(tid);
        return body?.bodyType === "SOLID" && body.shape?.solid !== undefined ? [body] : [];
    });
}

export function booleanOperation(model: GeometryModel, op: FeatureId, operation: string | undefined, tools: string[], targets: string[], keepTools: boolean): void {
    const toolBodies = solidBodies(model, tools);
    const targetBodies = solidBodies(model, targets);
    if (!toolBodies.length) throw new OperationError("Select solid bodies for the boolean's tools");
    if (operation === "UNION") {
        const group = [...toolBodies, ...targetBodies.filter((body) => !toolBodies.includes(body))];
        if (group.length >= 2) combine(model, op, operation, group, new Set(group.map((body) => body.tid)), group[0]);
    } else if (operation === "SUBTRACTION") {
        if (!targetBodies.length) throw new OperationError("Select solid bodies for the subtraction's targets");
        const consumed = keepTools ? [] : toolBodies.filter((tool) => !targetBodies.includes(tool)).map((tool) => tool.tid);
        for (const target of targetBodies) combine(model, op, operation, [target, ...toolBodies], new Set([target.tid]), target);
        for (const tid of consumed) model.removeBody(tid);
    } else if (operation === "INTERSECTION") {
        if (toolBodies.length < 2) throw new OperationError("Select at least two bodies to intersect");
        combine(model, op, operation, toolBodies, new Set(toolBodies.map((body) => body.tid)), undefined);
    } else {
        throw new OperationError(`Boolean ${operation} isn't supported`);
    }
}

/**
 * Combines bodies, each with what the ones before it made, replacing `replaced` with the result's pieces. The first
 * piece keeps `keep`'s identity and mate connectors.
 */
function combine(model: GeometryModel, op: FeatureId, kind: BooleanKind, group: readonly Body[], replaced: ReadonlySet<string>, keep: Body | undefined): void {
    const cutters = kind === "SUBTRACTION" ? new Set(group.slice(1).map((body) => body.tid)) : undefined;
    const history = new History(model, group, replaced, cutters);
    const solids = group.map((body) => body.shape!.solid!);
    // Each step of a boolean costs as much as what's made so far has faces, so many are done at once
    const together = kind === "UNION" && solids.length >= MANY;
    const inTurn = (some: readonly number[]) => some.reduce((made, each) => history.boolean(kind, made, each));
    const inGroups = () => {
        let made = solids[0]!;
        for (let i = 1; i < solids.length; i += GROUP) {
            const tools = solids.slice(i, i + GROUP);
            const from = made;
            made = attempt(() => history.cutTogether(from, tools)) ?? inTurn([from, ...tools]);
        }
        return made;
    };
    const cut = kind === "SUBTRACTION" && solids.length > MANY;
    const solid = cut ? inGroups() : (together ? attempt(() => history.together(solids)) : undefined) ?? inTurn(solids);
    const pieces = model.solids.pieces(solid);
    // A subtraction's tools are the caller's to remove, once every target is cut
    replace(model, op, pieces, history, keep, kind === "SUBTRACTION" ? [] : group);
}

/** Replaces `removed`, and `keep`, with the solids made of them, the first of which keeps `keep`'s identity and mate connectors. */
function replace(model: GeometryModel, op: FeatureId, pieces: readonly number[], history: History, keep: Body | undefined, removed: readonly Body[] = []): Body[] {
    const made = pieces.map((piece) => {
        const found = history.lineage(piece);
        const lineage = (kind: EntityKind, handle: number): Lineage => {
            const each = found(kind, handle);
            return each?.from === undefined ? { createdBy: op, ...each } : each;
        };
        return { shape: model.solids.shapeOf(piece), lineage };
    });
    const mates = [...model.bodies.values()].filter((body) => keep !== undefined && body.owner === keep.tid);
    for (const body of new Set([...removed, ...(keep === undefined ? [] : [keep])])) model.removeBody(body.tid);
    const added = made.map(({ shape, lineage }, i) => {
        const kept = i === 0 && keep !== undefined ? { tid: keep.tid } : {};
        const properties = keep === undefined ? {} : { properties: new Map(keep.properties) };
        return model.addBody("SOLID", shape, i === 0 && keep !== undefined ? keep.createdBy : op, { ...kept, ...properties, lineage });
    });
    if (added.length) for (const mate of mates) model.bodies.set(mate.tid, mate);
    return added;
}

export function constructionPlane(model: GeometryModel, op: FeatureId, origin: Vec3, normal: Vec3, x: Vec3, size = 0.15): void {
    const half = size / 2;
    const corners: [number, number][] = [[-half, -half], [half, -half], [half, half], [-half, half]];
    const outer = corners.map((start, i) => ({ kind: "line" as const, start, end: corners[(i + 1) % 4]! }));
    const face = model.solids.regionFace({ outer, holes: [], nested: false }, { origin, x, y: cross(normal, x), normal });
    model.addBody("SHEET", model.solids.loose([face], []), op, { construction: true });
}

// Moving and patterning

/** A body's shape and mate connector's coordinate system, moved. */
function movedBody(model: GeometryModel, body: Body, motion: Motion): Pick<Body, "shape" | "coordSystem"> {
    const { shape, coordSystem } = body;
    return {
        shape: shape === undefined ? undefined : model.solids.movedShape(shape, motion),
        ...(coordSystem === undefined
            ? {}
            : { coordSystem: [moved(motion, coordSystem[0]), unit(turned(motion, coordSystem[1])), unit(turned(motion, coordSystem[2]))] })
    };
}

/** Which of `body`'s entities each of its moved copy's is, by their order. */
function counterparts(model: GeometryModel, body: Body, copy: Pick<Body, "shape">): Map<string, Entity> {
    const found = new Map<string, Entity>();
    const match = (kind: EntityKind, tids: readonly string[], handles: readonly number[] = []) =>
        handles.forEach((handle, i) => found.set(`${kind}${handle}`, model.entity(tids[i]!)));
    match("FACE", body.faces, copy.shape?.faces);
    match("EDGE", body.edges, copy.shape?.edges);
    match("VERTEX", body.vertices, copy.shape?.vertices);
    return found;
}

export function transformBodies(model: GeometryModel, tids: readonly string[], motion: Motion): void {
    const bodies = [...new Set(tids)].flatMap((tid) => model.bodies.get(tid) ?? []);
    if (!bodies.length) throw new OperationError("Select bodies to transform");
    for (const body of bodies) {
        const copy = movedBody(model, body, motion);
        const from = counterparts(model, body, copy);
        const cutters = new Map<number, number>();
        const cutterMoved = (cutter: number | undefined): number | undefined => {
            if (cutter === undefined) return undefined;
            if (!cutters.has(cutter)) cutters.set(cutter, model.solids.movedShape(model.solids.shapeOf(cutter), motion).solid!);
            return cutters.get(cutter);
        };
        const { tid, bodyType, createdBy, sketch, construction, properties, owner } = body;
        model.addBody(bodyType, copy.shape, createdBy, {
            tid,
            construction,
            properties,
            ...(sketch === undefined ? {} : { sketch }),
            ...(owner === undefined ? {} : { owner }),
            ...(copy.coordSystem === undefined ? {} : { coordSystem: copy.coordSystem }),
            lineage: (kind, handle) => {
                const entity = from.get(`${kind}${handle}`)!;
                return { tid: entity.tid, from: entity, cutter: cutterMoved(entity.cutter) };
            }
        });
    }
}

export interface PatternInstance {
    name: string;
    motion: Motion;
}

/**
 * Copies bodies and faces to each instance. A sheet's faces are copied as sheets. A solid's faces have to be ones cut
 * into it: what cut them is moved to each instance, and cuts it again.
 */
export function pattern(model: GeometryModel, op: FeatureId, tids: readonly string[], instances: readonly PatternInstance[], copyAttributes: boolean): void {
    if (!tids.length) throw new OperationError("Select bodies or faces to pattern");
    const bodies = tids.flatMap((tid) => model.bodies.get(tid) ?? []);
    const seeds = tids.flatMap((tid) => (model.bodies.has(tid) ? [] : [model.entity(tid)]));
    if (seeds.some((seed) => seed.kind !== "FACE")) throw new OperationError("Only bodies and faces can be patterned");
    const loose = seeds.filter((seed) => model.owner(seed.tid)?.shape?.solid === undefined);
    for (const instance of instances) {
        for (const body of bodies) patternBody(model, op, body, instance, copyAttributes);
        for (const seed of loose) {
            const shape = model.solids.movedShape(model.solids.loose([seed.handle], []), instance.motion);
            const made = model.addBody("SHEET", shape, op, { lineage: (kind) => ({ instance: instance.name, ...(kind === "FACE" ? { parents: () => [seed.tid] } : {}) }) });
            if (copyAttributes) model.copyAttributes(seed.tid, made.faces[0]!);
        }
    }
    patternCuts(model, op, seeds.filter((seed) => !loose.includes(seed)), instances, copyAttributes);
}

function patternBody(model: GeometryModel, op: FeatureId, body: Body, { name, motion }: PatternInstance, copyAttributes: boolean): void {
    const copy = movedBody(model, body, motion);
    const from = counterparts(model, body, copy);
    const made = model.addBody(body.bodyType, copy.shape, op, {
        construction: body.construction,
        instance: name,
        ...(copyAttributes ? { properties: body.properties } : {}),
        ...(copy.coordSystem === undefined ? {} : { coordSystem: copy.coordSystem }),
        lineage: (kind, handle) => ({ instance: name, parents: () => [from.get(`${kind}${handle}`)!.tid] })
    });
    if (!copyAttributes) return;
    model.copyAttributes(body.tid, made.tid);
    body.faces.forEach((tid, i) => model.copyAttributes(tid, made.faces[i]!));
    body.edges.forEach((tid, i) => model.copyAttributes(tid, made.edges[i]!));
    body.vertices.forEach((tid, i) => model.copyAttributes(tid, made.vertices[i]!));
}

function patternCuts(model: GeometryModel, op: FeatureId, seeds: readonly Entity[], instances: readonly PatternInstance[], copyAttributes: boolean): void {
    for (const tid of new Set(seeds.map((seed) => seed.body))) {
        const body = model.bodies.get(tid)!;
        const own = seeds.filter((seed) => seed.body === tid);
        const cutters = [...new Set(own.map((seed) => seed.cutter))];
        const cut = body.faces.filter((face) => cutters.includes(model.entity(face).cutter));
        if (cutters.includes(undefined) || cut.length !== own.length) {
            throw new OperationError("A solid's faces can only be patterned where they're all of what a subtraction cut");
        }
        const cuts = instances.flatMap((instance) =>
            cutters.map((cutter) => {
                const tool = model.solids.movedShape(model.solids.shapeOf(cutter!), instance.motion);
                return { instance, tool, seeds: own.filter((seed) => seed.cutter === cutter) };
            })
        );
        const from = body.shape!.solid!;
        const { solid, origins } = model.solids.cutAll(from, cuts.map(({ tool }) => tool.solid!));
        const history = new History(model, [body], new Set([tid]));
        history.patterned(new Map(cuts.flatMap((each) => each.tool.faces.map((face): [number, PatternedCut] => [face, { ...each, cutter: each.tool.solid! }]))));
        history.stand(origins);
        const copies = replace(model, op, model.solids.pieces(solid), history, body).flatMap((piece) => piece.faces);
        if (!copyAttributes) continue;
        for (const face of copies) {
            const { instance, parents } = model.entity(face);
            const seed = parents?.()[0];
            if (instance !== undefined && seed !== undefined && own.some((each) => each.tid === seed)) model.copyAttributes(seed, face);
        }
    }
}

/** Moves solids' faces `distance` out of them, with what's around them going along. Every entity keeps its identity. */
export function offsetFace(model: GeometryModel, tids: readonly string[], distance: number): void {
    // A feature's own faces are often selected along with its sketch's, which Onshape passes over
    const isMovable = (tid: string) => model.entities.get(tid)?.kind === "FACE" && model.owner(tid)?.sketch === undefined;
    const faces = [...new Set(tids)].filter(isMovable).map((tid) => model.entity(tid));
    if (!faces.length) throw new OperationError("Select faces to offset");
    for (const [tid, moving] of Map.groupBy(faces, (face) => face.body)) {
        const body = model.bodies.get(tid)!;
        if (body.shape?.solid === undefined) throw new OperationError("Only a solid's faces can be offset");
        const { shape, origins } = model.solids.offsetFaces(body.shape.solid, moving.map((face) => face.handle), distance);
        const from = counterparts(model, body, body);
        const { tid: _, bodyType, createdBy, shape: __, faces: ___, edges: ____, vertices: _____, ...fields } = body;
        model.addBody(bodyType, shape, createdBy, {
            ...fields,
            tid,
            lineage: (kind, handle) => {
                const entity = from.get(`${kind}${origins[kind].get(handle)!}`)!;
                // What cut a face that's moved would no longer cut it again where it's patterned
                return { tid: entity.tid, from: moving.includes(entity) ? { ...entity, cutter: undefined } : entity };
            }
        });
    }
}

/** Leans faces in by `angle` along `pull`, turned about where the plane through `neutral` across it meets them. */
export function draft(model: GeometryModel, tids: readonly string[], pull: Vec3, neutral: Vec3, angle: number): void {
    const faces = [...new Set(tids)].map((tid) => model.entity(tid));
    if (!faces.length || faces.some((face) => face.kind !== "FACE")) throw new OperationError("Select faces to draft");
    for (const [tid, leaning] of Map.groupBy(faces, (face) => face.body)) {
        const body = model.bodies.get(tid)!;
        if (body.shape?.solid === undefined) throw new OperationError("Only a solid's faces can be drafted");
        const shape = model.solids.drafted(body.shape.solid, leaning.map((face) => face.handle), pull, neutral, angle);
        for (const kind of ["faces", "edges", "vertices"] as const) {
            if (shape[kind].length !== body[kind].length) throw new OperationError("Drafting which removes or adds faces isn't supported");
        }
        const from = counterparts(model, body, { shape });
        const { tid: _, bodyType, createdBy, shape: __, faces: ___, edges: ____, vertices: _____, ...fields } = body;
        model.addBody(bodyType, shape, createdBy, {
            ...fields,
            tid,
            lineage: (kind, handle) => {
                const entity = from.get(`${kind}${handle}`)!;
                return { tid: entity.tid, from: leaning.includes(entity) ? { ...entity, cutter: undefined } : entity };
            }
        });
    }
}

// Edges and planes

/** The edges selected, those around the faces selected, and with `propagate`, those that go on smoothly from them, by body. */
function edgesByBody(model: GeometryModel, tids: readonly string[], propagate: boolean): Map<Body, Entity[]> {
    const found = new Map<Body, Entity[]>();
    const selected = tids.flatMap((tid) => {
        const entity = model.entities.get(tid);
        if (entity?.kind === "FACE") return edgesOf(model, [entity]);
        return entity?.kind === "EDGE" ? [entity] : [];
    });
    if (!selected.length) throw new OperationError("Select edges or faces");
    for (const edge of selected) {
        const body = model.owner(edge.tid)!;
        if (body.shape?.solid === undefined) throw new OperationError("Only a solid's edges can be filleted or chamfered");
        found.set(body, [...(found.get(body) ?? []), edge]);
    }
    for (const [body, edges] of found) {
        const all = [...new Set(propagate ? tangentEdges(model, edges.map((edge) => edge.tid)).map((tid) => model.entity(tid)) : edges)];
        // There's nothing to round or cut at an edge between faces that are already smooth
        found.set(body, all.filter((edge) => convexity(model, edge.tid) !== "SMOOTH"));
    }
    if (![...found.values()].some((edges) => edges.length)) throw new OperationError("The edges are all smooth");
    return found;
}

/** Edges, and those of their bodies that go on from their ends without a corner, and so on. */
export function tangentEdges(model: GeometryModel, tids: readonly string[]): string[] {
    const found = new Set(tids);
    const left = [...tids];
    for (let tid = left.pop(); tid !== undefined; tid = left.pop()) {
        const { handle } = model.entity(tid);
        const ends = model.solids.ends(handle);
        for (const other of model.owner(tid)?.edges ?? []) {
            if (found.has(other)) continue;
            const otherEnds = model.solids.ends(model.entity(other).handle);
            const shared = ends.find((end) => otherEnds.includes(end));
            if (shared === undefined) continue;
            const heading = (edge: number, at: readonly number[]) => model.solids.along(edge, at[0] === shared ? 0 : 1).direction;
            if (norm(cross(heading(handle, ends), heading(model.entity(other).handle, otherEnds))) > SMOOTH) continue;
            found.add(other);
            left.push(other);
        }
    }
    return [...found];
}

function changeEdges(model: GeometryModel, op: FeatureId, edges: ReadonlyMap<Body, readonly Entity[]>, change: (solid: number, edges: number[]) => number): void {
    for (const [body, own] of edges) {
        if (!own.length) continue;
        const from = body.shape!.solid!;
        const history = new History(model, [body], new Set([body.tid]));
        const solid = history.changed(from, change(from, own.map((edge) => edge.handle)));
        replace(model, op, model.solids.pieces(solid), history, body);
    }
}

export function fillet(model: GeometryModel, op: FeatureId, tids: readonly string[], radius: number, propagate: boolean): void {
    changeEdges(model, op, edgesByBody(model, tids, propagate), (solid, edges) => model.solids.fillet(solid, edges, radius));
}

export function chamfer(model: GeometryModel, op: FeatureId, tids: readonly string[], width: number, propagate: boolean, angle?: number): void {
    changeEdges(model, op, edgesByBody(model, tids, propagate), (solid, edges) => model.solids.chamfer(solid, edges, width, angle));
}

/** Splits solids by a plane, keeping the pieces its normal points to (the front), those behind it, or both. */
export function splitBodies(model: GeometryModel, op: FeatureId, tids: readonly string[], origin: Vec3, normal: Vec3, keep: "KEEP_ALL" | "KEEP_FRONT" | "KEEP_BACK"): void {
    const bodies = solidBodies(model, tids);
    if (!bodies.length) throw new OperationError("Select solid bodies to split");
    for (const body of bodies) {
        const sides = model.solids.split(body.shape!.solid!, origin, normal);
        if (sides === undefined) continue;
        const pieces = keep === "KEEP_ALL" ? [...sides.front, ...sides.back] : keep === "KEEP_FRONT" ? sides.front : sides.back;
        const history = new History(model, [body], new Set([body.tid]));
        for (const piece of pieces) history.changed(body.shape!.solid!, piece);
        replace(model, op, pieces, history, body);
    }
}

/**
 * Offsets chains of planar edges, `outward` of what a closed one encloses and `inward`: the band between the two, or
 * with `makeRegions` off, their curves.
 */
export function offsetWire(model: GeometryModel, op: FeatureId, tids: readonly string[], normal: Vec3, outward: number, inward: number, makeRegions: boolean): void {
    const edges = tids.flatMap((tid) => (model.entities.get(tid)?.kind === "EDGE" ? [model.entity(tid)] : []));
    if (!edges.length) throw new OperationError("Select edges to offset");
    normal = unit(normal);
    const x = perpendicular(normal);
    const frame: Frame = { origin: model.solids.along(edges[0]!.handle, 0).point, x, y: cross(normal, x), normal };
    const bands = offsetBands(edges.map((edge) => ({ tid: edge.tid, piece: model.solids.piece(edge.handle, frame) })), outward, inward);
    for (const { region, sources, curves } of bands) {
        const near = (handle: number) => lazy(() => sources.filter(({ piece }) => model.solids.isMiddle(handle, piece, frame)).map(({ tid }) => tid));
        const lineage = (kind: EntityKind, handle: number): Lineage | undefined =>
            kind === "EDGE" ? { parents: near(handle) } : kind === "FACE" ? { parents: () => sources.map(({ tid }) => tid) } : undefined;
        if (makeRegions) model.addBody("SHEET", model.solids.loose([model.solids.regionFace(region, frame)], []), op, { lineage });
        else for (const curve of curves) model.addBody("WIRE", model.solids.loose([], curve.map((piece) => model.solids.edge(piece, frame))), op, { lineage });
    }
}
