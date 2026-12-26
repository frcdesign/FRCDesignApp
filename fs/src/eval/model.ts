/** A Part Studio's geometry, as the evaluator models it: its bodies, and the faces, edges and vertices in them. */

import { OperationError, type FeatureId } from "./geometry-values.ts";
import { Solids, type EntityKind, type Shape } from "./solids.ts";
import type { Vec3 } from "./vectors.ts";
import { Context, FSMap, untag, type Value } from "./values.ts";

export type BodyType = "SOLID" | "SHEET" | "WIRE" | "POINT" | "MATE_CONNECTOR";

export const ENTITY_TYPES: readonly ("BODY" | EntityKind)[] = ["BODY", "FACE", "EDGE", "VERTEX"];
export const SUB_KINDS: readonly EntityKind[] = ["FACE", "EDGE", "VERTEX"];
/** How near a point must be to an entity to be on it (Onshape's zero length tolerance) */
export const POINT_TOLERANCE = 1e-8;

/** A face, edge, or vertex: its handle in the model's `solids`, the body it's in, who made it, and its role in that ("start", "end", "region"). */
export interface Entity {
    tid: string;
    kind: EntityKind;
    handle: number;
    body: string;
    createdBy: FeatureId;
    role?: string;
    /** The pattern instance it's in */
    instance?: string;
    /** The solid whose subtraction cut it, which cuts it again where it's patterned */
    cutter?: number;
    /** The sketch entity it is, as `sketchEntityQuery` names it: `line`, or `line.start` */
    sketchEntity?: string;
    /** What it was made from, by transient id: a face, of the edge extruded into it. Found only once it's asked for. */
    parents?: () => readonly string[];
}

export interface Body {
    tid: string;
    bodyType: BodyType;
    shape?: Shape;
    createdBy: FeatureId;
    /** The sketch it's part of */
    sketch?: FeatureId;
    construction: boolean;
    properties: ReadonlyMap<string, Value>;
    /** A mate connector's (origin, x, z), and the body it's owned by */
    coordSystem?: [Vec3, Vec3, Vec3];
    owner?: string;
    faces: readonly string[];
    edges: readonly string[];
    vertices: readonly string[];
    /** The pattern instance it is */
    instance?: string;
}

export function entitiesOf(body: Body, kind: EntityKind): readonly string[] {
    return kind === "FACE" ? body.faces : kind === "EDGE" ? body.edges : body.vertices;
}

/** What a feature shows besides what it makes: an entity its error or warning is about ("ERROR"), or a debug entity, in its `DebugColor`. */
export interface Shown {
    color: string;
    /** As it was when it was shown, so a feature's rollback leaves it. */
    entity: Body | Entity;
    tid: string;
}

/** Where a face, edge or vertex of a new body comes from: the id it keeps, if any, who made it, and its role. */
export interface Lineage {
    tid?: string;
    /** What it's a piece or copy of, whose creator, role and history it has */
    from?: Entity;
    createdBy?: FeatureId;
    role?: string | undefined;
    instance?: string | undefined;
    cutter?: number | undefined;
    sketchEntity?: string;
    parents?: (() => readonly string[]) | undefined;
}

export type BodyFields = Partial<Pick<Body, "sketch" | "construction" | "properties" | "coordSystem" | "owner" | "instance">> & {
    tid?: string;
    lineage?: (kind: EntityKind, handle: number) => Lineage | undefined;
};

export interface SketchRegions {
    id: FeatureId;
    regions: string[];
    inner: string[];
    plane: [Vec3, Vec3, Vec3];
}

/**
 * A Part Studio's geometry. Bodies are replaced, never changed: an operation which changes one makes a new `Body`
 * with the same transient id, so a feature's rollback (`abortFeature`) restores the bodies as they were at its start.
 */
export class GeometryModel {
    bodies = new Map<string, Body>();
    readonly solids = new Solids();
    entities = new Map<string, Entity>();
    readonly statuses = new Map<string, FSMap>();
    /** The entities shown in red for each feature, by its id's key. */
    readonly errorEntities = new Map<string, Shown[]>();
    readonly debugEntities: Shown[] = [];
    /** The manipulators each feature added, by its id's key, then by name. Onshape shows those of a feature's own id. */
    readonly manipulators = new Map<string, ReadonlyMap<string, FSMap>>();
    attributes: { entity: string; name: string | undefined; value: Value }[] = [];
    faceProperties = new Map<string, Map<string, Value>>();
    readonly sketches = new Map<string, SketchRegions>();
    readonly errors: string[] = [];
    /** The operation run last, by id */
    lastOperation: FeatureId = [];
    private nextId = 1;
    private snapshots = new Map<
        string,
        { bodies: Map<string, Body>; entities: Map<string, Entity>; faceProperties: Map<string, Map<string, Value>>; attributes: number }
    >();

    newId(prefix: string): string {
        return `${prefix}${this.nextId++}`;
    }

    /**
     * Adds a body (or replaces the one with `tid`), naming its faces, edges, and vertices: by `lineage`'s answer for
     * each, or else as new, created by `createdBy`.
     */
    addBody(bodyType: BodyType, shape: Shape | undefined, createdBy: FeatureId, fields: BodyFields = {}): Body {
        const { tid: given, lineage, ...rest } = fields;
        const tid = given ?? this.newId("B");
        const named = (kind: EntityKind, handles: readonly number[] = []): string[] =>
            handles.map((handle) => {
                const from = lineage?.(kind, handle);
                const id = from?.tid ?? this.newId(kind[0]!);
                const source = from?.from;
                const { role = source?.role, instance = source?.instance, cutter = source?.cutter } = from ?? {};
                // A piece that keeps its id keeps what it's from; another is from the one it's a piece of
                const parents = from?.parents ?? (source === undefined ? undefined : source.tid === id ? source.parents : () => [source.tid]);
                this.entities.set(id, {
                    tid: id,
                    kind,
                    handle,
                    body: tid,
                    createdBy: from?.createdBy ?? source?.createdBy ?? [...createdBy],
                    ...(role === undefined ? {} : { role }),
                    ...(instance === undefined ? {} : { instance }),
                    ...(cutter === undefined ? {} : { cutter }),
                    ...(from?.sketchEntity === undefined ? {} : { sketchEntity: from.sketchEntity }),
                    ...(parents === undefined ? {} : { parents })
                });
                // Each piece of a split face keeps its appearance
                const properties = source === undefined ? undefined : this.faceProperties.get(source.tid);
                if (properties !== undefined) this.faceProperties.set(id, properties);
                return id;
            });
        const [faces, edges, vertices] = [named("FACE", shape?.faces), named("EDGE", shape?.edges), named("VERTEX", shape?.vertices)];
        const body: Body = {
            tid,
            bodyType,
            shape,
            createdBy: [...createdBy],
            construction: false,
            properties: new Map(),
            ...rest,
            faces,
            edges,
            vertices
        };
        this.bodies.set(tid, body);
        return body;
    }

    removeBody(tid: string): void {
        this.bodies.delete(tid);
        for (const [mate, body] of [...this.bodies]) if (body.owner === tid) this.bodies.delete(mate);
    }

    /** The body an entity (or body) is in; none for an entity of a body since replaced, but not in it any more. */
    owner(tid: string): Body | undefined {
        const body = this.bodies.get(tid);
        if (body !== undefined) return body;
        const entity = this.entities.get(tid);
        if (entity === undefined) return undefined;
        const found = this.bodies.get(entity.body);
        return found !== undefined && entitiesOf(found, entity.kind).includes(tid) ? found : undefined;
    }

    kind(tid: string): "BODY" | EntityKind | undefined {
        return this.bodies.has(tid) ? "BODY" : this.entities.get(tid)?.kind;
    }

    creator(tid: string): FeatureId {
        return this.bodies.get(tid)?.createdBy ?? this.entities.get(tid)?.createdBy ?? [];
    }

    alive(tid: string): boolean {
        return this.owner(tid) !== undefined;
    }

    entity(tid: string): Entity {
        const found = this.entities.get(tid);
        if (found === undefined) throw new Error(`No face, edge or vertex ${tid}`);
        return found;
    }

    /** What an entity was made from, and that from, all the way back. */
    ancestors(tid: string): Set<string> {
        const found = new Set<string>();
        const left = [...(this.entities.get(tid)?.parents?.() ?? [])];
        for (let parent = left.pop(); parent !== undefined; parent = left.pop()) {
            if (found.has(parent)) continue;
            found.add(parent);
            left.push(...(this.entities.get(parent)?.parents?.() ?? []));
        }
        return found;
    }

    /** Every live entity of `kinds`, bodies first, then each body's faces, edges, and vertices in order. */
    everything(kinds: readonly string[] = ENTITY_TYPES): string[] {
        const found: string[] = [];
        const bodies = [...this.bodies.values()];
        if (kinds.includes("BODY")) found.push(...bodies.map((body) => body.tid));
        for (const kind of SUB_KINDS) if (kinds.includes(kind)) for (const body of bodies) found.push(...entitiesOf(body, kind));
        return found;
    }

    /** The parts: solids which aren't sketches or construction. */
    parts(): Body[] {
        return [...this.bodies.values()].filter((body) => body.bodyType === "SOLID" && body.sketch === undefined && !body.construction);
    }

    mateConnectors(): Body[] {
        return [...this.bodies.values()].filter((body) => body.bodyType === "MATE_CONNECTOR");
    }

    /** Gives one entity another's attributes and appearance. */
    copyAttributes(from: string, to: string): void {
        this.attributes.push(...this.attributes.filter((each) => each.entity === from).map((each) => ({ ...each, entity: to })));
        const properties = this.faceProperties.get(from);
        if (properties !== undefined) this.faceProperties.set(to, properties);
    }

    /** Each entity as it is now, to show in `color`. */
    shown(tids: readonly string[], color: string): Shown[] {
        return tids.map((tid) => ({ color, tid, entity: this.bodies.get(tid) ?? this.entity(tid) }));
    }

    snapshot(feature: FeatureId): void {
        this.snapshots.set(keyOfId(feature), {
            bodies: new Map(this.bodies),
            entities: new Map(this.entities),
            faceProperties: new Map(this.faceProperties),
            attributes: this.attributes.length
        });
    }

    /** The feature being run: the innermost started and not yet ended. */
    activeFeature(): FeatureId {
        const key = [...this.snapshots.keys()].at(-1);
        return key === undefined ? [] : (JSON.parse(key) as FeatureId);
    }

    end(feature: FeatureId): void {
        this.snapshots.delete(keyOfId(feature));
    }

    abort(feature: FeatureId): void {
        const saved = this.snapshots.get(keyOfId(feature));
        if (saved === undefined) return;
        this.snapshots.delete(keyOfId(feature));
        this.bodies = new Map(saved.bodies);
        this.entities = new Map(saved.entities);
        this.faceProperties = new Map(saved.faceProperties);
        this.attributes = this.attributes.slice(0, saved.attributes);
    }
}

export function keyOfId(id: FeatureId): string {
    return JSON.stringify(id);
}

export function startsWith(creator: FeatureId, prefix: FeatureId): boolean {
    return prefix.every((part, i) => creator[i] === part);
}

export function modelOf(value: Value): GeometryModel {
    const context = untag(value);
    if (!(context instanceof Context)) throw new OperationError("expected a context");
    if (!(context.model instanceof GeometryModel)) context.model = new GeometryModel();
    return context.model as GeometryModel;
}

export function geometryModel(context: Value): GeometryModel | undefined {
    const found = untag(context);
    return found instanceof Context && found.model instanceof GeometryModel ? found.model : undefined;
}
