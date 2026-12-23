/** The evaluator's evaluations (`ev...`) of its geometry, made into std's types with std's own constructors. */

import type { At } from "./ast.ts";
import { boolean, coordSystem, items, line, makerOf, number, OperationError, plane, tryVec3, type Maker } from "./geometry-values.ts";
import type { Interpreter } from "./interpreter.ts";
import {
    axisOf,
    boundsOf,
    centroid,
    convexity,
    edgePlane,
    faceParameters,
    measured,
    nearestPoints,
    parallel,
    parameterAlong,
    planeThrough,
    sideOf,
    type Measured
} from "./measure.ts";
import { entitiesOf, keyOfId, POINT_TOLERANCE, type Entity, type GeometryModel } from "./model.ts";
import { evaluateQuery } from "./queries.ts";
import { add, cross, dot, norm, perpendicular, scale, sub, unit, type Vec3 } from "./vectors.ts";
import { FSArray, FSMap, tagOf, untag, type Value } from "./values.ts";

type Evaluation = (maker: Maker, model: GeometryModel, definition: FSMap) => Value;
export type Operation = (interp: Interpreter, model: GeometryModel, args: Value[], at: At) => Value;

function first(model: GeometryModel, query: Value | undefined, what: string): string {
    const [found] = query === undefined ? [] : evaluateQuery(model, query);
    if (found === undefined) throw new OperationError(`Select a ${what}`);
    return found;
}

function entity(model: GeometryModel, query: Value | undefined, kind: Entity["kind"]): Entity {
    const found = model.entities.get(first(model, query, kind.toLowerCase()));
    if (found?.kind !== kind) throw new OperationError(`Select a ${kind.toLowerCase()}`);
    return found;
}

function handles(model: GeometryModel, query: Value | undefined, kind: Entity["kind"]): number[] {
    return evaluateQuery(model, query).flatMap((tid) => (model.entities.get(tid)?.kind === kind ? [model.entity(tid).handle] : []));
}

function numbers(value: Value | undefined): number[] {
    return items(value).map(number);
}

function sum(values: readonly number[]): number {
    return values.reduce((total, each) => total + each, 0);
}

function planeOf(maker: Maker, [origin, normal]: readonly [Vec3, Vec3]): Value {
    return maker.plane(origin, normal, perpendicular(normal));
}

/** A mate connector's coordinate system, for one or something it owns. */
function mateConnector(model: GeometryModel, tid: string): [Vec3, Vec3, Vec3] | undefined {
    return model.bodies.get(tid)?.coordSystem;
}

const surfaceDefinition: Evaluation = (maker, model, definition) => {
    const { handle } = entity(model, definition.getStr("face"), "FACE");
    const surface = model.solids.surface(handle);
    const frame = (origin: Vec3, axis: Vec3): Value => maker.coordSystem(origin, perpendicular(axis), axis);
    const make = (name: string, ...parts: Value[]): Value => maker.call("surfaceGeometry.fs", name, ...parts);
    switch (surface.type) {
        case "plane":
            return planeOf(maker, [surface.origin, surface.normal]);
        case "cylinder":
            return make("cylinder", frame(surface.origin, surface.axis), maker.length(surface.radius));
        case "cone":
            // std's cone has its apex at the origin
            return make("cone", frame(surface.apex, surface.axis), maker.angle(surface.halfAngle));
        case "sphere":
            return make("sphere", frame(surface.center, [0, 0, 1]), maker.length(surface.radius));
        case "torus":
            return make("torus", frame(surface.center, surface.axis), maker.length(surface.minorRadius), maker.length(surface.majorRadius));
        case "other":
            throw new OperationError("Evaluating this surface isn't supported");
    }
};

const curveDefinition: Evaluation = (maker, model, definition) => {
    const curve = model.solids.edgeCurve(entity(model, definition.getStr("edge"), "EDGE").handle);
    if (curve.type === "line") return maker.line(curve.start, curve.direction);
    if (curve.type === "circle") return maker.circle(curve.center, unit(sub(curve.start, curve.center)), curve.axis, curve.radius);
    throw new OperationError("Evaluating this curve isn't supported");
};

const edgeTangentLines: Evaluation = (maker, model, definition) => {
    const { handle } = entity(model, definition.getStr("edge"), "EDGE");
    const face = definition.getStr("face");
    const way = face === undefined ? 1 : sideOf(model, handle, entity(model, face, "FACE").handle);
    return new FSArray(
        numbers(definition.getStr("parameters")).map((t) => {
            const { point, direction } = model.solids.along(handle, way === 1 ? t : 1 - t);
            return maker.line(point, scale(direction, way));
        })
    );
};

const faceTangentPlanes: Evaluation = (maker, model, definition) => {
    const { handle } = entity(model, definition.getStr("face"), "FACE");
    const parameters = faceParameters(model, handle);
    const onFace = boolean(definition.getStr("returnUndefinedOutsideFace"));
    return new FSArray(
        items(definition.getStr("parameters")).map((uv) => {
            const [u, v] = numbers(uv) as [number, number];
            const { point, normal, x } = parameters.at(u, v);
            if (onFace && model.solids.distance("FACE", handle, point) > POINT_TOLERANCE) return undefined;
            return maker.plane(point, normal, x);
        })
    );
};

const faceTangentPlanesAtEdge: Evaluation = (maker, model, definition) => {
    const { handle: edge } = entity(model, definition.getStr("edge"), "EDGE");
    const { handle: face } = entity(model, definition.getStr("face"), "FACE");
    const way = boolean(definition.getStr("usingFaceOrientation")) ? sideOf(model, edge, face) : 1;
    return new FSArray(
        numbers(definition.getStr("parameters")).map((t) => {
            const { point, direction } = model.solids.along(edge, way === 1 ? t : 1 - t);
            return maker.plane(point, model.solids.normal(face, point), scale(direction, way));
        })
    );
};

// Distance

/** A side of a distance: what it's nearest at, which of its things that is, and std's parameter for a point on it. */
interface Side extends Measured {
    index: number;
    parameter(point: Vec3): Value;
}

function sidesOf(maker: Maker, model: GeometryModel, value: Value | undefined, extended: boolean): Side[] {
    const single = (each: Value, index: number): Side | undefined => {
        const type = tagOf(each)?.name;
        if (type === "Line") {
            const [origin, direction] = line(each);
            const along = (p: Vec3) => dot(sub(p, origin), direction);
            return { index, seeds: [origin], nearest: (p) => add(origin, scale(direction, along(p))), parameter: (p) => maker.length(along(p)) };
        }
        if (type === "Plane") {
            const [origin, normal, x] = plane(each);
            const y = cross(normal, x);
            const flat = (p: Vec3) => new FSArray([maker.length(dot(sub(p, origin), x)), maker.length(dot(sub(p, origin), y))]);
            return { index, seeds: [origin], nearest: (p) => sub(p, scale(normal, dot(sub(p, origin), normal))), parameter: (p) => maker.call("vector.fs", "vector", flat(p)) };
        }
        const point = tryVec3(each);
        return point === undefined ? undefined : { index, seeds: [point], nearest: () => point, parameter: () => 0 };
    };
    if (value === undefined) throw new OperationError("There's nothing to measure between");
    const alone = single(value, 0);
    if (alone !== undefined) return [alone];
    const each = tagOf(value)?.name === "Query" ? undefined : items(value);
    if (each !== undefined) return each.flatMap((one, i) => single(one, i) ?? []);
    return evaluateQuery(model, value).flatMap((tid, index): Side[] => {
        const found = model.entities.get(tid);
        if (extended && found === undefined) return [];
        return [{ index, ...(extended ? endless(model, found!) : measured(model, tid)), parameter: (p) => parameterOf(maker, model, found, p) }];
    });
}

/** An edge or face as the whole line or plane it's on. */
function endless(model: GeometryModel, found: Entity): Measured {
    if (found.kind === "EDGE") {
        const curve = model.solids.edgeCurve(found.handle);
        if (curve.type === "line") return { seeds: [curve.start], nearest: (p) => add(curve.start, scale(curve.direction, dot(sub(p, curve.start), curve.direction))) };
    } else if (found.kind === "FACE") {
        const surface = model.solids.surface(found.handle);
        if (surface.type === "plane") return { seeds: [surface.origin], nearest: (p) => sub(p, scale(surface.normal, dot(sub(p, surface.origin), surface.normal))) };
        if (surface.type === "cylinder") {
            const { origin, axis, radius } = surface;
            return {
                seeds: [add(origin, scale(perpendicular(axis), radius))],
                nearest: (p) => {
                    const foot = add(origin, scale(axis, dot(sub(p, origin), axis)));
                    const out = sub(p, foot);
                    return add(foot, scale(norm(out) > 0 ? unit(out) : perpendicular(axis), radius));
                }
            };
        }
    } else return measured(model, found.tid);
    throw new OperationError("Only lines, planes and cylinders can be extended to measure to");
}

function parameterOf(maker: Maker, model: GeometryModel, found: Entity | undefined, p: Vec3): Value {
    if (found?.kind === "EDGE") return parameterAlong(model, found.handle, p);
    if (found?.kind !== "FACE") return 0;
    const { type } = model.solids.surface(found.handle);
    // Any other face's parameters aren't known, and are an error once they're used
    const uv = type === "plane" || type === "cylinder" ? faceParameters(model, found.handle).of(p) : [NaN, NaN];
    return maker.call("vector.fs", "vector", ...uv);
}

const distance: Evaluation = (maker, model, definition) => {
    const [from, to] = [0, 1].map((i) => sidesOf(maker, model, definition.getStr(`side${i}`), boolean(definition.getStr(`extendSide${i}`)))) as [Side[], Side[]];
    if (!from.length || !to.length) throw new OperationError("There's nothing to measure between");
    const maximum = boolean(definition.getStr("maximum"));
    let best: { away: number; sides: [Side, Side]; points: [Vec3, Vec3] } | undefined;
    for (const a of from) {
        for (const b of to) {
            const pairs = maximum ? a.seeds.flatMap((p) => b.seeds.map((q): [Vec3, Vec3] => [p, q])) : [nearestPoints(a, b)];
            for (const points of pairs) {
                const away = norm(sub(points[1], points[0]));
                if (best === undefined || (maximum ? away > best.away : away < best.away)) best = { away, sides: [a, b], points };
            }
        }
    }
    const { away, sides, points } = best!;
    if (maximum) for (const side of sides) if (side.seeds.length > 1) throw new OperationError("The greatest distance is only supported between points");
    return maker.typed("evaluate.fs", "DistanceResult", [
        ["distance", maker.length(away)],
        ["sides", new FSArray(sides.map((side, i) => FSMap.of([["index", side.index], ["point", maker.point(points[i]!)], ["parameter", side.parameter(points[i]!)]])))]
    ]);
};

const box: Evaluation = (maker, model, definition) => {
    const tids = evaluateQuery(model, definition.getStr("topology"));
    if (!tids.length) throw new OperationError("There's nothing to find the box around");
    const system = definition.getStr("cSys");
    let corners: [Vec3, Vec3];
    if (system === undefined) corners = boundsOf(model, tids);
    else {
        const [origin, x, z] = coordSystem(system);
        const y = cross(z, x);
        corners = boundsOf(model, tids, { linear: [x, y, z], translation: [-dot(x, origin), -dot(y, origin), -dot(z, origin)] });
    }
    return FSMap.of([["minCorner", maker.point(corners[0])], ["maxCorner", maker.point(corners[1])]]);
};

const collisions: Evaluation = (maker, model, definition) => {
    const solids = (key: string) =>
        [...new Set(evaluateQuery(model, definition.getStr(key)).flatMap((tid) => model.owner(tid) ?? []))].flatMap((body) => (body.shape?.solid === undefined ? [] : [{ tid: body.tid, solid: body.shape.solid }]));
    const found: Value[] = [];
    for (const tool of solids("tools")) {
        for (const target of solids("targets")) {
            if (tool.tid === target.tid) continue;
            const type = model.solids.clash(tool.solid, target.solid, POINT_TOLERANCE);
            if (type === undefined) continue;
            const [toolQuery, targetQuery] = [maker.transient(tool.tid), maker.transient(target.tid)];
            const clash = maker.enumValue("clashtype.gen.fs", "ClashType", type);
            found.push(FSMap.of([["type", clash], ["target", targetQuery], ["targetBody", targetQuery], ["tool", toolQuery], ["toolBody", toolQuery]]));
        }
    }
    return new FSArray(found);
};

const EVALUATIONS: Record<string, Evaluation> = {
    evSurfaceDefinition: surfaceDefinition,
    evCurveDefinition: curveDefinition,
    evEdgeTangentLines: edgeTangentLines,
    evFaceTangentPlanes: faceTangentPlanes,
    evFaceTangentPlanesAtEdge: faceTangentPlanesAtEdge,
    evDistance: distance,
    evBox: box,
    evCollisionDetection: collisions,
    evRaycast: raycast,
    evLine: (maker, model, definition) => {
        const curve = model.solids.edgeCurve(entity(model, definition.getStr("edge"), "EDGE").handle);
        if (curve.type !== "line") throw new OperationError("The edge isn't a line");
        return maker.line(curve.start, curve.direction);
    },
    evAxis: (maker, model, definition) => {
        const tid = first(model, definition.getStr("axis"), "line, circle or round face");
        const sketch = boolean(definition.getStr("allowSketchPoints")) && model.kind(tid) === "VERTEX" ? model.owner(tid)?.sketch : undefined;
        if (sketch !== undefined) return maker.line(model.solids.vertex(model.entity(tid).handle), model.sketches.get(keyOfId(sketch))!.plane[1]);
        const axis = axisOf(model, tid);
        if (axis === undefined) throw new OperationError("It has no axis");
        return maker.line(...axis);
    },
    evPlane: (maker, model, definition) => {
        const tid = first(model, definition.getStr("face"), "planar face or mate connector");
        const mate = mateConnector(model, tid);
        if (mate !== undefined) return maker.plane(mate[0], mate[2], mate[1]);
        const found = model.entities.get(tid);
        const surface = found?.kind === "FACE" ? model.solids.surface(found.handle) : undefined;
        if (surface?.type !== "plane") throw new OperationError("The face isn't planar");
        return planeOf(maker, [surface.origin, surface.normal]);
    },
    evPlanarEdge: (maker, model, definition) => planeOf(maker, planeOfEdges(model, [entity(model, definition.getStr("edge"), "EDGE").handle])),
    evPlanarEdges: (maker, model, definition) => planeOf(maker, planeOfEdges(model, handles(model, definition.getStr("edges"), "EDGE"))),
    evOwnerSketchPlane: (maker, model, definition) => {
        const sketch = model.owner(first(model, definition.getStr("entity"), "sketch entity"))?.sketch;
        const found = sketch === undefined ? undefined : model.sketches.get(keyOfId(sketch));
        if (found === undefined) throw new OperationError("It isn't in a sketch");
        return maker.plane(...found.plane);
    },
    evVertexPoint: (maker, model, definition) => {
        const tid = first(model, definition.getStr("vertex"), "vertex or mate connector");
        const [origin] = mateConnector(model, tid) ?? [];
        return maker.point(origin ?? model.solids.vertex(entity(model, definition.getStr("vertex"), "VERTEX").handle));
    },
    evMateConnector: (maker, model, definition) => {
        const mate = mateConnector(model, first(model, definition.getStr("mateConnector"), "mate connector"));
        if (mate === undefined) throw new OperationError("Select a mate connector");
        return maker.coordSystem(...mate);
    },
    evEdgeConvexity: (maker, model, definition) => maker.enumValue("edgeconvexitytype.gen.fs", "EdgeConvexityType", convexity(model, entity(model, definition.getStr("edge"), "EDGE").tid)),
    evApproximateCentroid: (maker, model, definition) => {
        const tids = evaluateQuery(model, definition.getStr("entities"));
        if (!tids.length) throw new OperationError("There's nothing to find the middle of");
        return maker.point(centroid(model, tids));
    },
    evLength: (maker, model, definition) => maker.length(sum(handles(model, definition.getStr("edges"), "EDGE").map((edge) => model.solids.length(edge)))),
    evArea: (maker, model, definition) => maker.power(sum(handles(model, definition.getStr("faces"), "FACE").map((face) => model.solids.area(face))), 2),
    evVolume: (maker, model, definition) => {
        const solids = evaluateQuery(model, definition.getStr("bodies")).flatMap((tid) => model.bodies.get(tid)?.shape?.solid ?? []);
        return maker.power(sum(solids.map((solid) => model.solids.volume(solid).volume)), 3);
    }
};

/** Where a ray meets faces, or the faces of bodies: edges and vertices aren't looked for. */
function raycast(maker: Maker, model: GeometryModel, definition: FSMap): Value {
    const ray = line(definition.getStr("ray"));
    const closest = boolean(definition.getStr("closest") ?? true);
    const behind = boolean(definition.getStr("includeIntersectionsBehind"));
    const faces = new Set(
        evaluateQuery(model, definition.getStr("entities")).flatMap((tid) => {
            const body = model.bodies.get(tid);
            return body === undefined ? (model.kind(tid) === "FACE" ? [tid] : []) : entitiesOf(body, "FACE");
        })
    );
    const hits = [...faces]
        .flatMap((tid) => model.solids.crossings(model.entity(tid).handle, ray).map((along) => ({ tid, along })))
        .filter(({ along }) => behind || along > -POINT_TOLERANCE)
        .sort((a, b) => a.along - b.along);
    return new FSArray(
        (closest ? hits.slice(0, 1) : hits).map(({ tid, along }) => {
            const point = add(ray[0], scale(ray[1], along));
            return maker.typed("evaluate.fs", "RaycastResult", [
                ["entity", maker.transient(tid)],
                ["entityType", maker.enumValue("query.fs", "EntityType", "FACE")],
                ["parameter", parametersOn(maker, model, tid, point)],
                ["intersection", maker.point(point)],
                ["distance", maker.length(along)]
            ]);
        })
    );
}

/** A point's parameters on a face, or undefined on a kind of face `faceParameters` can't give them for. */
function parametersOn(maker: Maker, model: GeometryModel, tid: string, point: Vec3): Value {
    const { handle } = model.entity(tid);
    const { type } = model.solids.surface(handle);
    return type === "plane" || type === "cylinder" ? maker.call("vector.fs", "vector", ...faceParameters(model, handle).of(point)) : undefined;
}

/** The plane edges are all in; lines are in one together, as long as they aren't all the same line. */
function planeOfEdges(model: GeometryModel, edges: readonly number[]): [Vec3, Vec3] {
    if (!edges.length) throw new OperationError("Select edges");
    const curved = edges.flatMap((edge) => edgePlane(model, edge) ?? []);
    const points = edges.flatMap((edge) => [0, 0.5, 1].map((t) => model.solids.along(edge, t).point));
    let found = curved.length ? ([curved[0], curved[1]] as [Vec3, Vec3]) : planeThrough(points);
    if (found === undefined && edges.length === 1) {
        // One line is in any plane along it
        const { point, direction } = model.solids.along(edges[0]!, 0);
        found = [point, perpendicular(direction)];
    }
    if (found === undefined) throw new OperationError("The edges aren't in one plane");
    const [origin, normal] = found;
    const flat = points.every((p) => Math.abs(dot(sub(p, origin), normal)) < POINT_TOLERANCE);
    const circles = edges.every((edge) => {
        const plane = edgePlane(model, edge);
        return plane === undefined || parallel(plane[1], normal);
    });
    if (!flat || !circles) throw new OperationError("The edges aren't in one plane");
    return [origin, normal];
}

/** Each evaluation as an operation on a context's geometry. */
export function evaluations(): [string, Operation][] {
    return Object.entries(EVALUATIONS).map(([name, evaluate]) => [
        name,
        (interp, model, args) => {
            const definition = untag(args[1]);
            return evaluate(makerOf(interp), model, definition instanceof FSMap ? definition : new FSMap());
        }
    ]);
}
