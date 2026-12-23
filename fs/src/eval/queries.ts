/** Queries, as the maps std's `q...` functions build, evaluated on the evaluator's geometry. */

import { boolean, enumName, enumNames, idParts, items, line, number, optionalNumber, plane, vec3 } from "./geometry-values.ts";
import { axisOf, boundsOf, convexity, extent, facesAt, measured, parallel, perpendicularTo, sizeOf, topologyOf } from "./measure.ts";
import { ENTITY_TYPES, entitiesOf, keyOfId, POINT_TOLERANCE, startsWith, SUB_KINDS, type GeometryModel } from "./model.ts";
import { tangentEdges } from "./operations.ts";
import type { EntityKind } from "./solids.ts";
import { cross, dot, norm, perpendicular, sub, unit, type Vec3 } from "./vectors.ts";
import { equal, FSArray, FSMap, tagOf, untag, type Value } from "./values.ts";

class QueryError extends Error {}

function unique(tids: Iterable<string>): string[] {
    return [...new Set(tids)];
}

/** The transient ids a query (the map std's `q...` functions build) matches, in a stable order. */
export function evaluateQuery(model: GeometryModel, value: Value | undefined): string[] {
    value = untag(value);
    if (value instanceof FSArray) return unique(value.items.flatMap((item) => evaluateQuery(model, item)));
    if (!(value instanceof FSMap)) throw new QueryError("expected a query");
    const kind = enumName(value.getStr("queryType"));
    const handler = kind === undefined ? undefined : QUERIES[kind];
    if (handler === undefined) throw new QueryError(`Queries of type ${kind} aren't supported by the evaluator's geometry`);
    return handler(model, value).filter((tid) => model.alive(tid));
}

function kindsOf(query: FSMap, key = "entityType"): readonly string[] {
    const name = enumName(query.getStr(key));
    return name === undefined ? ENTITY_TYPES : [name];
}

function subquery(model: GeometryModel, query: FSMap, key = "subquery"): string[] {
    return evaluateQuery(model, query.getStr(key));
}

const QUERIES: Record<string, (model: GeometryModel, query: FSMap) => string[]> = {
    TRANSIENT: (model, query) => {
        const tid = String(untag(query.getStr("transientId")));
        return model.bodies.has(tid) || model.entities.has(tid) ? [tid] : [];
    },
    NOTHING: () => [],
    EVERYTHING: (model, query) => {
        const found = model.everything(kindsOf(query));
        if (query.getStr("bodyType") === undefined) return found;
        const allowed = enumNames(query.getStr("bodyType"));
        return found.filter((tid) => allowed.includes(model.owner(tid)!.bodyType));
    },
    UNION: (model, query) => unique(items(query.getStr("subqueries")).flatMap((each) => evaluateQuery(model, each))),
    INTERSECTION: (model, query) => {
        const sets = items(query.getStr("subqueries")).map((each) => evaluateQuery(model, each));
        if (!sets.length) return [];
        const rest = sets.slice(1).map((each) => new Set(each));
        return sets[0]!.filter((tid) => rest.every((each) => each.has(tid)));
    },
    SUBTRACTION: (model, query) => {
        const removed = new Set(subquery(model, query, "query2"));
        return subquery(model, query, "query1").filter((tid) => !removed.has(tid));
    },
    CREATED_BY: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        return model.everything(kindsOf(query)).filter((tid) => startsWith(model.creator(tid), prefix));
    },
    SKETCH_REGION: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        const inner = boolean(query.getStr("filterInnerLoops"));
        return [...model.sketches.values()].flatMap((sketch) => (startsWith(sketch.id, prefix) ? (inner ? sketch.inner : sketch.regions) : []));
    },
    CAP_ENTITY: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        const cap = enumName(query.getStr("capType")) ?? "EITHER";
        const roles = cap === "START" ? ["start"] : cap === "END" ? ["end"] : ["start", "end"];
        let kinds = kindsOf(query);
        if (kinds === ENTITY_TYPES) kinds = ["FACE"];
        return model.everything(kinds).filter((tid) => {
            const entity = model.entities.get(tid);
            return entity !== undefined && roles.includes(entity.role ?? "") && startsWith(entity.createdBy, prefix);
        });
    },
    BODY_TYPE: (model, query) => {
        const allowed = enumNames(query.getStr("bodyType"));
        return subquery(model, query).filter((tid) => allowed.includes(model.owner(tid)!.bodyType));
    },
    ENTITY_FILTER: (model, query) => {
        const kinds = kindsOf(query);
        return subquery(model, query).filter((tid) => kinds.includes(model.kind(tid)!));
    },
    OWNED_BY_PART: (model, query) => {
        const owners = subquery(model, query, "part").filter((tid) => model.kind(tid) === "BODY");
        const kinds = kindsOf(query);
        const found: string[] = [];
        for (const owner of owners) {
            const body = model.bodies.get(owner)!;
            for (const kind of SUB_KINDS) if (kinds.includes(kind)) found.push(...entitiesOf(body, kind));
            if (kinds.includes("BODY") && query.getStr("entityType") !== undefined) found.push(owner);
        }
        if (query.getStr("subquery") === undefined) return found;
        const allowed = new Set(found);
        return subquery(model, query).filter((tid) => allowed.has(tid));
    },
    OWNER_PART: (model, query) => unique(subquery(model, query, "query").map((tid) => model.owner(tid)!.tid)),
    SKETCH_OBJECT_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("sketchObjectFilter")) === "YES";
        return subquery(model, query).filter((tid) => (model.owner(tid)!.sketch !== undefined) === wanted);
    },
    CONSTRUCTION_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("constructionFilter")) === "YES";
        return subquery(model, query).filter((tid) => model.owner(tid)!.construction === wanted);
    },
    NTH_ELEMENT: (model, query) => {
        const found = subquery(model, query);
        let n = Math.trunc(number(query.getStr("n")));
        if (n < 0) n += found.length;
        return n >= 0 && n < found.length ? [found[n]!] : [];
    },
    GEOMETRY: (model, query) => {
        const wanted = enumNames(query.getStr("geometryType"));
        return subquery(model, query).filter((tid) => wanted.includes(geometryType(model, tid) ?? ""));
    },
    CONTAINS_POINT: (model, query) => {
        const point = vec3(query.getStr("point"));
        return subquery(model, query).filter((tid) => {
            const entity = model.entities.get(tid);
            if (entity !== undefined) return model.solids.distance(entity.kind, entity.handle, point) < POINT_TOLERANCE;
            const { shape, coordSystem: system } = model.bodies.get(tid)!;
            if (shape === undefined) return system !== undefined && norm(sub(system[0], point)) < POINT_TOLERANCE;
            if (shape.solid !== undefined) return model.solids.holds(shape.solid, point, POINT_TOLERANCE);
            const near = (kind: EntityKind, handles: readonly number[]) =>
                handles.some((handle) => model.solids.distance(kind, handle, point) < POINT_TOLERANCE);
            return near("FACE", shape.faces) || near("EDGE", shape.edges) || near("VERTEX", shape.vertices);
        });
    },
    ATTRIBUTE_FILTER: (model, query) => {
        const wanted = (value: Value): boolean => {
            const exact = query.getStr("valueToMatchExactly");
            return (exact === undefined || equal(value, exact)) && matches(value, query.getStr("attributePattern"));
        };
        const raw = untag(query.getStr("name"));
        const having = new Set(model.attributes.filter((each) => (raw === undefined || each.name === raw) && wanted(each.value)).map((each) => each.entity));
        const from = query.getStr("subquery") === undefined ? model.everything() : subquery(model, query);
        return from.filter((tid) => having.has(tid));
    },
    PATTERN_INSTANCES: (model, query) => {
        const prefix = idParts(query.getStr("featureId"));
        const names = items(query.getStr("instanceNames")).map((name) => untag(name));
        return model.everything(kindsOf(query)).filter((tid) => {
            const { instance } = model.bodies.get(tid) ?? model.entities.get(tid) ?? {};
            return instance !== undefined && names.includes(instance) && startsWith(model.creator(tid), prefix);
        });
    },
    TRACKING: (model, query) => {
        const [first, second] = ["subquery1", "subquery2"].map((key) =>
            query.getStr(key) === undefined ? undefined : new Set(items(query.getStr(key)).flatMap((each) => transientIds(each)))
        );
        const identity = boolean(query.getStr("identityPreservingOnly"));
        return model.everything().filter((tid) => {
            if (first?.has(tid)) return false;
            const from = model.ancestors(tid);
            const has = (tracked: ReadonlySet<string> | undefined) =>
                tracked === undefined || [...tracked].some((each) => from.has(each) && (!identity || model.kind(tid) === model.entities.get(each)?.kind));
            return from.size > 0 && has(first) && has(second);
        });
    },
    DEPENDENCY: (model, query) => {
        const found = unique(subquery(model, query).flatMap((tid) => [...model.ancestors(tid)]));
        return found.filter((tid) => !model.ancestors(tid).size);
    },
    IMPRINT: (model, query) => {
        // The regions of a sketch, or those of their edges along what `derivedFrom` finds
        const parts = idParts(query.getStr("operationId"));
        const sketch = keyOfId(parts.at(-1) === "imprint" ? parts.slice(0, -1) : parts);
        const along = query.getStr("derivedFrom") === undefined ? undefined : subquery(model, query, "derivedFrom");
        return model.everything(kindsOf(query)).filter((tid) => {
            const body = model.owner(tid)!;
            if (body.bodyType !== "SHEET" || body.sketch === undefined || keyOfId(body.sketch) !== sketch) return false;
            const from = along === undefined ? undefined : model.ancestors(tid);
            return from === undefined || along!.some((each) => from.has(each));
        });
    },
    SKETCH_ENTITY: (model, query) => {
        const sketch = keyOfId(idParts(query.getStr("operationId")));
        const name = String(untag(query.getStr("sketchEntityId")));
        const kinds = kindsOf(query);
        return model.everything().filter((tid) => {
            const body = model.owner(tid)!;
            if (body.sketch === undefined || keyOfId(body.sketch) !== sketch) return false;
            const own = (each: string) => model.entities.get(each)?.sketchEntity === name;
            return model.kind(tid) === "BODY" ? kinds.includes("BODY") && [...body.edges, ...body.vertices].some(own) : kinds.includes(model.kind(tid)!) && own(tid);
        });
    },
    MATE_CONNECTOR: (model, query) => {
        const parts = new Set(subquery(model, query));
        return model.mateConnectors().flatMap((mate) => (mate.owner !== undefined && parts.has(mate.owner) ? [mate.tid] : []));
    },
    // There are no meshes, sheet metal, or composite parts, and everything can be modified
    MODIFIABLE_ENTITY_FILTER: (model, query) => subquery(model, query),
    MESH_GEOMETRY_FILTER: (model, query) => noneAre(model, query, "meshGeometryFilter"),
    ACTIVE_SM_FILTER: (model, query) => noneAre(model, query, "activeSheetMetal"),
    SM_FLAT_FILTER: (model, query) => noneAre(model, query, "flatFilter"),
    CONSUMED: (model, query) => noneAre(model, query, "consumed"),
    CONTAINED_IN_COMPOSITE: () => [],
    COMPOSITE_CONTAINING: () => [],

    // Topology
    EDGE_ADJACENT: (model, query) => adjacent(model, query, "EDGE"),
    VERTEX_ADJACENT: (model, query) => adjacent(model, query, "VERTEX"),
    EDGE_VERTEX: (model, query) => {
        const at = boolean(query.getStr("atStart")) ? 0 : 1;
        return subquery(model, query, "query").flatMap((tid) => (model.kind(tid) === "EDGE" ? (topologyOf(model, model.owner(tid)!).edgeVertices.get(tid)?.[at] ?? []) : []));
    },
    EDGE_TOPOLOGY_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("edgeTopologyType"));
        const counts: Record<string, number[]> = { WIRE: [0], ONE_SIDED: [1], LAMINAR: [1], TWO_SIDED: [2] };
        return edgesIn(model, query).filter((tid) => counts[wanted ?? ""]?.includes(facesAt(model, tid).length));
    },
    LOOP_EDGES: (model, query) => {
        const seeds = subquery(model, query);
        // The edges only one of the faces is on, less those around holes in them
        const faces = new Set(seeds.filter((tid) => model.kind(tid) === "FACE"));
        const around = [...faces].flatMap((face) => topologyOf(model, model.owner(face)!).faceEdges.get(face) ?? []);
        const boundary = unique(around.filter((edge) => facesAt(model, edge).filter((face) => faces.has(face)).length === 1));
        const loops = connected(model, boundary);
        const outer = loops.length < 2 ? loops : [largestLoop(model, loops)];
        const laminar = seeds.filter((tid) => model.kind(tid) === "EDGE" && facesAt(model, tid).length < 2);
        const wires = laminar.flatMap((edge) => {
            const free = model.owner(edge)!.edges.filter((each) => facesAt(model, each).length < 2);
            return connected(model, free).find((loop) => loop.includes(edge)) ?? [];
        });
        return unique([...outer.flat(), ...wires]);
    },
    TANGENT_CONNECTED_FACES: (model, query) => {
        const tolerance = optionalNumber(query.getStr("angleTolerance"), 0);
        return flooded(model, subquery(model, query), (edge) => smoothWithin(model, edge, tolerance));
    },
    CONVEX_CONNECTED_FACES: (model, query) => flooded(model, subquery(model, query), (edge) => convexity(model, edge) === "CONVEX"),
    CONCAVE_CONNECTED_FACES: (model, query) => flooded(model, subquery(model, query), (edge) => convexity(model, edge) === "CONCAVE"),
    TANGENT_CONNECTED_EDGES: (model, query) => tangentEdges(model, edgesIn(model, query)),
    EDGE_CONVEXITY_FILTER: (model, query) => {
        const wanted = enumName(query.getStr("convexityType"));
        return edgesIn(model, query).filter((tid) => facesAt(model, tid).length === 2 && convexity(model, tid) === wanted);
    },
    UNIQUE_VERTICES: (model, query) => {
        const found: string[] = [];
        const at = (tid: string) => model.solids.vertex(model.entity(tid).handle);
        for (const tid of subquery(model, query)) {
            if (model.kind(tid) === "VERTEX" && !found.some((other) => norm(sub(at(tid), at(other))) < POINT_TOLERANCE)) found.push(tid);
        }
        return found;
    },

    // Geometry
    PLANE_NORMAL: (model, query) => {
        const normal = unit(vec3(query.getStr("normal")));
        const either = boolean(query.getStr("allowAntiparallel"));
        return planarFaces(model, subquery(model, query)).flatMap(([tid, plane]) => (parallel(plane.normal, normal) && (either || dot(plane.normal, normal) > 0) ? [tid] : []));
    },
    PLANE_PARALLEL_DIRECTION: (model, query) => {
        const direction = unit(vec3(query.getStr("direction")));
        return planarFaces(model, subquery(model, query)).flatMap(([tid, plane]) => (perpendicularTo(plane.normal, direction) ? [tid] : []));
    },
    FACE_PARALLEL_DIRECTION: (model, query) => {
        const direction = unit(vec3(query.getStr("direction")));
        return subquery(model, query).filter((tid) => {
            const entity = model.entities.get(tid);
            if (entity?.kind !== "FACE") return false;
            const surface = model.solids.surface(entity.handle);
            if (surface.type === "plane") return perpendicularTo(surface.normal, direction);
            return surface.type === "cylinder" && parallel(surface.axis, direction);
        });
    },
    PARALLEL_EDGES: (model, query) => {
        const directions = (tids: readonly string[]) =>
            tids.flatMap((tid): Vec3[] => {
                const entity = model.entities.get(tid);
                const curve = entity?.kind === "EDGE" ? model.solids.edgeCurve(entity.handle) : undefined;
                return curve?.type === "line" ? [curve.direction] : [];
            });
        const reference = query.getStr("subquery") === undefined ? undefined : subquery(model, query);
        const from = reference === undefined ? subquery(model, query, "queryToFilter") : unique(reference.flatMap((tid) => model.owner(tid)!.edges));
        const wanted =
            query.getStr("direction") === undefined ? directions(reference ?? subquery(model, query, "edges")) : [unit(vec3(query.getStr("direction")))];
        return from.filter((tid) => directions([tid]).some((direction) => wanted.some((each) => parallel(direction, each))));
    },
    AXIS: (model, query) => {
        const [origin, direction] = line(query.getStr("axis"));
        return subquery(model, query).filter((tid) => {
            const axis = axisOf(model, tid);
            return axis !== undefined && parallel(axis[1], direction) && norm(cross(sub(axis[0], origin), direction)) < POINT_TOLERANCE;
        });
    },
    COINCIDES_WITH_PLANE: (model, query) => {
        return besidePlane(model, query, (lo, hi) => Math.abs(lo) < POINT_TOLERANCE && Math.abs(hi) < POINT_TOLERANCE);
    },
    INTERSECTS_PLANE: (model, query) => besidePlane(model, query, (lo, hi) => lo < POINT_TOLERANCE && hi > -POINT_TOLERANCE),
    IN_FRONT_OF_PLANE: (model, query) => besidePlane(model, query, (lo) => lo > -POINT_TOLERANCE),
    INTERSECTS_BALL: (model, query) => {
        const point = vec3(query.getStr("point"));
        const radius = number(query.getStr("radius"));
        return subquery(model, query).filter((tid) => distanceTo(model, tid, point) <= radius + POINT_TOLERANCE);
    },
    CLOSEST_TO: (model, query) => {
        const point = vec3(query.getStr("point"));
        return leastBy(subquery(model, query), (tid) => distanceTo(model, tid, point));
    },
    FARTHEST_ALONG: (model, query) => {
        const direction = unit(vec3(query.getStr("direction")));
        return leastBy(subquery(model, query), (tid) => -reach(model, tid, direction)[1]);
    },
    LARGEST: (model, query) => bySize(model, subquery(model, query), -1),
    SMALLEST: (model, query) => bySize(model, subquery(model, query), 1)
};

/** For a filter to things this geometry has none of: nothing for YES, and everything for NO. */
function noneAre(model: GeometryModel, query: FSMap, key: string): string[] {
    return enumName(query.getStr(key)) === "NO" ? subquery(model, query) : [];
}

/** The transient ids of an evaluated query, whether or not they're still there. */
function transientIds(value: Value): string[] {
    const query = untag(value);
    const tid = query instanceof FSMap ? untag(query.getStr("transientId")) : undefined;
    if (tid === undefined) throw new QueryError("Tracking takes evaluated queries");
    return [String(tid)];
}

/** Whether an attribute's value is `pattern`'s type, with the fields it has. */
export function matches(value: Value, pattern: Value | undefined): boolean {
    if (pattern === undefined) return true;
    const patternTag = tagOf(pattern);
    if (patternTag !== undefined && patternTag !== tagOf(value)) return false;
    const plainPattern = untag(pattern);
    const plainValue = untag(value);
    if (plainPattern instanceof FSMap) {
        if (!(plainValue instanceof FSMap)) return false;
        return plainPattern.sortedItems().every(([k, v]) => equal(plainValue.get(k), v));
    }
    return true;
}

function edgesIn(model: GeometryModel, query: FSMap): string[] {
    return subquery(model, query).filter((tid) => model.kind(tid) === "EDGE");
}

function planarFaces(model: GeometryModel, tids: readonly string[]): [string, { normal: Vec3 }][] {
    return tids.flatMap((tid): [string, { normal: Vec3 }][] => {
        const entity = model.entities.get(tid);
        const surface = entity?.kind === "FACE" ? model.solids.surface(entity.handle) : undefined;
        return surface?.type === "plane" ? [[tid, surface]] : [];
    });
}

/** What shares an edge, or a vertex, with the entities queried. */
function adjacent(model: GeometryModel, query: FSMap, through: "EDGE" | "VERTEX"): string[] {
    const wanted = kindsOf(query);
    const found: string[] = [];
    for (const seed of subquery(model, query, "query")) {
        const kind = model.kind(seed);
        if (kind === undefined || kind === "BODY") continue;
        const { edgeFaces, faceEdges, edgeVertices, vertexEdges } = topologyOf(model, model.owner(seed)!);
        const own = kind === "FACE" ? (faceEdges.get(seed) ?? []) : kind === "EDGE" ? [seed] : [];
        const vertices = kind === "VERTEX" ? [seed] : unique(own.flatMap((edge) => edgeVertices.get(edge) ?? []));
        const edges = through === "EDGE" ? own : unique([...own, ...vertices.flatMap((vertex) => vertexEdges.get(vertex) ?? [])]);
        const around = { FACE: edges.flatMap((edge) => edgeFaces.get(edge) ?? []), EDGE: edges, VERTEX: through === "VERTEX" ? vertices : [] };
        for (const each of SUB_KINDS) if (wanted.includes(each)) found.push(...around[each].filter((tid) => tid !== seed));
    }
    return unique(found);
}

/** Edges in groups that touch. */
function connected(model: GeometryModel, edges: readonly string[]): string[][] {
    const left = new Set(edges);
    const groups: string[][] = [];
    for (const first of edges) {
        if (!left.delete(first)) continue;
        const group = [first];
        for (const edge of group) {
            const { edgeVertices, vertexEdges } = topologyOf(model, model.owner(edge)!);
            for (const next of (edgeVertices.get(edge) ?? []).flatMap((vertex) => vertexEdges.get(vertex) ?? [])) if (left.delete(next)) group.push(next);
        }
        groups.push(group);
    }
    return groups;
}

/** The loop around the others, which reaches farthest. */
function largestLoop(model: GeometryModel, loops: readonly string[][]): string[] {
    const diagonal = (loop: readonly string[]) => {
        const [lo, hi] = boundsOf(model, loop);
        return norm(sub(hi, lo));
    };
    return loops.reduce((a, b) => (diagonal(b) > diagonal(a) ? b : a));
}

/** Faces, and those across edges `crosses` lets through, and so on. */
function flooded(model: GeometryModel, seeds: readonly string[], crosses: (edge: string) => boolean): string[] {
    const found = new Set(seeds.filter((tid) => model.kind(tid) === "FACE"));
    for (const face of found) {
        const { faceEdges, edgeFaces } = topologyOf(model, model.owner(face)!);
        for (const edge of faceEdges.get(face) ?? []) {
            const others = (edgeFaces.get(edge) ?? []).filter((other) => !found.has(other));
            if (others.length && crosses(edge)) for (const other of others) found.add(other);
        }
    }
    return [...found];
}

function smoothWithin(model: GeometryModel, edge: string, tolerance: number): boolean {
    const [a, b] = facesAt(model, edge).map((face) => model.entity(face).handle);
    if (a === undefined || b === undefined) return false;
    return [0.1, 0.5, 0.9].every((t) => {
        const { point } = model.solids.along(model.entity(edge).handle, t);
        const [x, y] = [model.solids.normal(a, point), model.solids.normal(b, point)];
        return Math.atan2(norm(cross(x, y)), dot(x, y)) <= Math.max(tolerance, 1e-6);
    });
}

function besidePlane(model: GeometryModel, query: FSMap, wanted: (lo: number, hi: number) => boolean): string[] {
    const [origin, normal] = plane(query.getStr("plane"));
    const height = dot(origin, normal);
    return subquery(model, query).filter((tid) => {
        const [lo, hi] = reach(model, tid, normal);
        return wanted(lo - height, hi - height);
    });
}

/** The least and greatest something reaches along a direction. */
function reach(model: GeometryModel, tid: string, direction: Vec3): [number, number] {
    const entity = model.entities.get(tid);
    if (entity !== undefined) return extent(model, entity.kind, entity.handle, direction);
    const across = perpendicular(direction);
    const [lo, hi] = boundsOf(model, [tid], { linear: [direction, across, cross(direction, across)], translation: [0, 0, 0] });
    return [lo[0], hi[0]];
}

function distanceTo(model: GeometryModel, tid: string, point: Vec3): number {
    return norm(sub(measured(model, tid).nearest(point), point));
}

/** The ones with the least of a measure, with ties to within the zero length tolerance. */
function leastBy(tids: readonly string[], measure: (tid: string) => number): string[] {
    const values = tids.map(measure);
    const least = Math.min(...values);
    return tids.filter((_, i) => values[i]! <= least + POINT_TOLERANCE);
}

/** The largest (`sign` -1) or smallest (1) of those with the most dimensions, with ties. */
function bySize(model: GeometryModel, tids: readonly string[], sign: 1 | -1): string[] {
    const sized = tids.map((tid) => ({ tid, ...sizeOf(model, tid) }));
    const most = Math.max(...sized.map((each) => each.dimensions));
    const counted = sized.filter((each) => each.dimensions === most);
    const best = sign * Math.min(...counted.map((each) => sign * each.size));
    return counted.filter((each) => Math.abs(each.size - best) <= Math.abs(best) * 1e-7).map((each) => each.tid);
}

const SURFACE_TYPES = { plane: "PLANE", cylinder: "CYLINDER", cone: "CONE", sphere: "SPHERE", torus: "TORUS", other: "OTHER_SURFACE" } as const;

/** A face's or edge's `GeometryType`. */
export function geometryType(model: GeometryModel, tid: string): string | undefined {
    const entity = model.entities.get(tid);
    if (entity?.kind === "FACE") return SURFACE_TYPES[model.solids.surface(entity.handle).type];
    return entity?.kind === "EDGE" ? model.solids.edgeType(entity.handle) : undefined;
}
