/**
 * Geometry for the evaluator: FeatureScript's operations, queries, evaluations, properties and attributes, modeled on
 * brepkit (`solids.ts`), so FeatureScripts build, measure and draw without Onshape.
 * `new Evaluator(files, root, { geometry: true })` adds these built-ins to its own; brepkit is loaded first, by
 * `loadGeometryKernel` in Node (`geometry-node.ts`) or `setGeometryKernel` elsewhere, so this module runs anywhere.
 *
 * Its parts: the model (`model.ts`), operations (`operations.ts`), queries (`queries.ts`) and evaluations
 * (`evaluations.ts`). What isn't modeled is an error naming the built-in. See docs/featurescripts/rendering.md.
 *
 * A body's faces, edges and vertices are named by transient ids, as `qTransient` names them, and know the operation
 * that made them: new geometry is created by the operation's id, a boolean's result keeps the identity of the body it
 * changed (a union's first tool, a subtraction's targets), and so do the faces, edges and vertices it leaves or trims.
 * Of a face it splits, the first piece keeps the face's id, and the rest its creator. The faces a subtraction cuts are
 * created by the subtraction.
 */

import type { At } from "./ast.ts";
import { FSError } from "./errors.ts";
import type { Interpreter } from "./interpreter.ts";
import { evaluations, type Operation } from "./evaluations.ts";
import { boolean, coordSystem, enumName, field, idParts, items, line, makerOf, motion, number, OperationError, optionalNumber, plane, vec3, type FeatureId } from "./geometry-values.ts";
import { keyOfId, modelOf, POINT_TOLERANCE, type GeometryModel, type Shown } from "./model.ts";
import { booleanOperation, chamfer, constructionPlane, draft, extrude, fillet, loft, offsetFace, offsetWire, pattern, revolve, splitBodies, transformBodies } from "./operations.ts";
import { evaluateQuery, matches } from "./queries.ts";
import { RecordedSketch } from "./sketch.ts";
import { sketchRegions, toPiece } from "./regions.ts";
import type { EntityKind, Frame } from "./solids.ts";
import { add, cross, norm, scale, unit } from "./vectors.ts";
import { Sketch } from "./builtins.ts";
import { FSArray, FSMap, keyOf, untag, type Value } from "./values.ts";

export { toPlain, type FeatureId } from "./geometry-values.ts";
export { geometryModel, modelOf, type Body, type BodyType, type Entity, type GeometryModel, type Shown } from "./model.ts";
export { evaluateQuery, geometryType } from "./queries.ts";
export { hasGeometryKernel, setGeometryKernel, type EntityKind } from "./solids.ts";

type Builtin = (interp: Interpreter, args: Value[], at: At) => Value;

/** How far "through all" reaches */
export const THROUGH_ALL = 10;

/**
 * A solved sketch as geometry, as Onshape makes it: a wire body of its curves on its plane, and a sheet body of the
 * regions they bound. Sketches aren't solved: each entity is built as it's given (see `sketch.ts`), so only sketches
 * whose entities are fully given come out right.
 */
function solveSketch(model: GeometryModel, sketchId: FeatureId, sketch: Sketch): void {
    const [origin, normal, x] = plane(sketch.plane);
    const frame: Frame = { origin, x, y: cross(normal, x), normal };
    const recorded = new RecordedSketch(sketch);
    const edges = recorded.curves.map((curve) => model.solids.edge(toPiece(curve), frame));
    const points = recorded.points.map((p) => add(origin, add(scale(x, p[0]), scale(frame.y, p[1]))));
    let wires: readonly string[] = [];
    if (edges.length || points.length) {
        const names = new Map<string, string>();
        recorded.curves.forEach(({ id }, i) => {
            names.set(`EDGE${edges[i]!}`, id);
            const [start, end] = model.solids.ends(edges[i]!);
            if (start !== undefined) names.set(`VERTEX${start}`, `${id}.start`);
            if (end !== undefined) names.set(`VERTEX${end}`, `${id}.end`);
        });
        const shape = model.solids.loose([], edges, points);
        recorded.pointIds.forEach((id, i) => names.set(`VERTEX${shape.vertices.at(i - points.length)!}`, id));
        const lineage = (kind: EntityKind, handle: number) => {
            const name = names.get(kind + handle);
            return name === undefined ? undefined : { sketchEntity: name };
        };
        wires = model.addBody("WIRE", shape, sketchId, { sketch: sketchId, lineage }).edges;
    }
    const regions = sketchRegions(recorded.curves.filter((curve) => !curve.construction));
    let ids: readonly string[] = [];
    if (regions.length) {
        const faces = regions.map((region) => model.solids.regionFace(region, frame));
        ids = model.addBody("SHEET", model.solids.loose(faces, []), sketchId, {
            sketch: sketchId,
            lineage: (kind, handle) => ({ role: "region", ...(kind === "EDGE" ? { parents: () => curvesAlong(model, wires, handle) } : {}) })
        }).faces;
    }
    model.sketches.set(keyOfId(sketchId), { id: sketchId, regions: [...ids], inner: ids.filter((_, i) => !regions[i]!.nested), plane: [origin, normal, x] });
}

/** The sketch curves a region's edge is along. */
function curvesAlong(model: GeometryModel, curves: readonly string[], edge: number): string[] {
    const { point } = model.solids.along(edge, 0.5);
    return curves.filter((curve) => model.solids.distance("EDGE", model.entity(curve).handle, point) < POINT_TOLERANCE);
}

// Built-ins

function definitionOf(args: Value[], index = 2): FSMap {
    const value = untag(args[index]);
    return value instanceof FSMap ? value : new FSMap();
}

function ids(model: GeometryModel, query: Value | undefined): string[] {
    return query === undefined ? [] : evaluateQuery(model, query);
}

/** A built-in which runs an operation: what goes wrong is remembered on the model, and thrown as a regen error. */
function operation(fn: Operation): Builtin {
    return (interp, args, at) => {
        const model = modelOf(args[0]);
        try {
            return fn(interp, model, args, at);
        } catch (caught) {
            if (caught instanceof FSError) throw caught;
            const message = caught instanceof Error ? caught.message || caught.name : `brepkit failed (${String(caught)})`;
            model.errors.push(message);
            const failed = new FSError(FSMap.of([["message", "REGEN_ERROR"], ["customMessage", message]]), at ? [`${at[0]}:${at[1]}`] : []);
            failed.internal = true;
            throw failed;
        }
    };
}

function single(model: GeometryModel, query: Value | undefined, what: string): string {
    const found = ids(model, query);
    if (!found.length) throw new OperationError(`Select a ${what}`);
    return found[0]!;
}

function propertyKey(definition: FSMap): string {
    const type = enumName(definition.getStr("propertyType"));
    return type === "CUSTOM" ? `CUSTOM:${String(untag(definition.getStr("customPropertyId")))}` : type!;
}

const noop: Builtin = () => undefined;

const SEVERITIES = ["OK", "INFO", "WARNING", "ERROR"];

function severity(status: FSMap | undefined): number {
    return SEVERITIES.indexOf(enumName(status?.getStr("statusType")) ?? "OK");
}

/** The evaluator's built-ins with these, which model geometry, added. */
export function geometryBuiltins(base: ReadonlyMap<string, Builtin>): ReadonlyMap<string, Builtin> {
    const builtins = new Map(base);
    const recordSketch = base.get("skSolve");
    const set = (name: string, fn: Builtin) => builtins.set(name, fn);

    set("startFeature", (_, args) => {
        modelOf(args[0]).snapshot(idParts(args[1]));
        return new FSMap();
    });
    set("endFeature", (_, args) => {
        modelOf(args[0]).end(idParts(args[1]));
        return undefined;
    });
    set("abortFeature", (_, args) => {
        modelOf(args[0]).abort(idParts(args[1]));
        return undefined;
    });
    set("getLastActiveId", (_, args) => new FSArray([...modelOf(args[0]).activeFeature()]));
    set("functionGetFeatureStatus", (_, args) => {
        return modelOf(args[0]).statuses.get(keyOfId(idParts(args[1]))) ?? FSMap.of([["statusType", "OK"], ["statusEnum", "NO_ERROR"]]);
    });
    set("functionReportFeatureStatus", (_, args) => {
        const status = untag(args[2]);
        const { statuses } = modelOf(args[0]);
        const key = keyOfId(idParts(args[1]));
        // Onshape keeps the most severe, and the last of those
        if (status instanceof FSMap && severity(status) >= severity(statuses.get(key))) statuses.set(key, status);
        return undefined;
    });
    for (const name of [
        "setFeatureComputedParameter",
        "setHighlightedEntities",
        "setDimensionedEntities",
        "recordQuery",
        "setFeatureHiddenParameters",
        "skipOrderDisambiguation",
        "addReferenceCSysFrame",
        "setPatternData",
        "setFeaturePatternInstanceData",
        "unsetFeaturePatternInstanceData"
    ]) {
        set(name, noop);
    }
    set("addManipulators", (_, args) => {
        const { manipulators } = modelOf(args[0]);
        const key = keyOfId(idParts(args[1]));
        const added = definitionOf(args).sortedItems().map(([name, manipulator]) => [String(untag(name)), untag(manipulator) as FSMap] as const);
        manipulators.set(key, new Map([...(manipulators.get(key) ?? []), ...added]));
        return undefined;
    });
    set("clearFeatureStatus", (_, args) => {
        const model = modelOf(args[0]);
        const key = keyOfId(idParts(args[1]));
        model.statuses.delete(key);
        if (untag(definitionOf(args).getStr("withDisplayData")) !== false) model.errorEntities.delete(key);
        return undefined;
    });
    const showErrors = (model: GeometryModel, id: Value, shown: readonly Shown[]) => {
        const key = keyOfId(idParts(id));
        model.errorEntities.set(key, [...(model.errorEntities.get(key) ?? []), ...shown]);
    };
    set(
        "setErrorEntities",
        operation((_, model, args) => {
            showErrors(model, args[1], model.shown(ids(model, definitionOf(args).getStr("entities")), "ERROR"));
            return undefined;
        })
    );
    set("transferSubfeatureErrorDisplay", (_, args) => {
        const model = modelOf(args[0]);
        const subfeature = keyOfId(idParts(definitionOf(args).getStr("subfeatureId")));
        showErrors(model, args[1], model.errorEntities.get(subfeature) ?? []);
        return undefined;
    });
    for (const [name, index] of [["addDebugEntities", 1], ["addAuxiliaryEntities", 2]] as const) {
        set(
            name,
            operation((_, model, args) => {
                const d = definitionOf(args, index);
                model.debugEntities.push(...model.shown(ids(model, d.getStr("entities")), enumName(d.getStr("color")) ?? "RED"));
                return undefined;
            })
        );
    }

    // There are no tolerances or sheet metal, and no feature is in a feature pattern
    set("getTolerantParameterIds", () => new FSMap());
    set("queryContainsFlattenedSheetMetal", () => false);
    set("isInFeaturePattern", () => false);
    for (const name of ["getFullPatternTransform", "getRemainderPatternTransform"]) {
        const rows = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((row) => new FSArray(row));
        set(name, () => FSMap.of([["linear", new FSArray(rows)], ["translation", new FSArray([0, 0, 0])]]));
    }

    set("skSolve", (interp, args, at) => {
        recordSketch?.(interp, args, at);
        const sketch = untag(args[0]);
        if (!(sketch instanceof Sketch)) throw new FSError("Expected a sketch", at ? [`${at[0]}:${at[1]}`] : []);
        return operation((_, model) => {
            solveSketch(model, idParts(sketch.id), sketch);
            model.lastOperation = idParts(sketch.id);
            return undefined;
        })(interp, [sketch.context], at);
    });

    const setOperation = (name: string, fn: Operation) =>
        set(
            name,
            operation((interp, model, args, at) => {
                const result = fn(interp, model, args, at);
                model.lastOperation = idParts(args[1]);
                return result;
            })
        );
    setOperation("opExtrude", (_, model, args) => {
        const d = definitionOf(args);
        const depth = (bound: string, value: Value | undefined): number => {
            if (bound === "BLIND") return number(value);
            if (bound === "THROUGH_ALL") return THROUGH_ALL;
            throw new OperationError(`An extrude's ${bound} bound isn't supported`);
        };
        const end = depth(enumName(d.getStr("endBound")) ?? "BLIND", d.getStr("endDepth"));
        const startBound = enumName(d.getStr("startBound"));
        const start = startBound === undefined ? 0 : depth(startBound, d.getStr("startDepth"));
        extrude(model, idParts(args[1]), ids(model, d.getStr("entities")), vec3(d.getStr("direction")), end, start);
        return undefined;
    });
    setOperation("opLoft", (_, model, args) => {
        const d = definitionOf(args);
        for (const field of ["guideSubqueries", "connections", "derivativeInfo", "makePeriodic", "addSections"]) {
            const value = d.getStr(field);
            if (value !== undefined && value !== false && !(value instanceof FSArray && value.items.length === 0)) {
                throw new OperationError(`A loft's ${field} isn't supported`);
            }
        }
        if ((enumName(d.getStr("bodyType")) ?? "SOLID") !== "SOLID") throw new OperationError("Only a solid loft is supported");
        const profiles = d.getStr("profileSubqueries");
        if (!(profiles instanceof FSArray)) throw new OperationError("A loft's profiles are an array of queries");
        loft(model, idParts(args[1]), profiles.items.map((profile) => ids(model, profile)));
        return undefined;
    });
    setOperation("opRevolve", (_, model, args) => {
        const d = definitionOf(args);
        for (const bound of ["startBound", "endBound"]) {
            if ((enumName(d.getStr(bound)) ?? "BLIND") !== "BLIND" || optionalNumber(d.getStr(`${bound}Offset`), 0) !== 0) {
                throw new OperationError("Only a revolve by angles is supported");
            }
        }
        const end = optionalNumber(d.getStr("angleForward") ?? d.getStr("endBoundAngle"), 0);
        const start = optionalNumber(d.getStr("angleBack") ?? d.getStr("startBoundAngle"), 0);
        revolve(model, idParts(args[1]), ids(model, d.getStr("entities")), line(d.getStr("axis")), start, end);
        return undefined;
    });
    setOperation("opBoolean", (_, model, args) => {
        const d = definitionOf(args);
        booleanOperation(
            model,
            idParts(args[1]),
            enumName(d.getStr("operationType")),
            ids(model, d.getStr("tools")),
            ids(model, d.getStr("targets")),
            boolean(d.getStr("keepTools"))
        );
        return undefined;
    });
    setOperation("opTransform", (_, model, args) => {
        const d = definitionOf(args);
        transformBodies(model, ids(model, d.getStr("bodies")), motion(d.getStr("transform")));
        return undefined;
    });
    setOperation("opPattern", (_, model, args) => {
        const d = definitionOf(args);
        const names = items(d.getStr("instanceNames")).map((name) => String(untag(name)));
        const motions = items(d.getStr("transforms")).map(motion);
        if (names.length !== motions.length) throw new OperationError("A pattern needs a name for each transform");
        const copyAttributes = d.getStr("copyPropertiesAndAttributes") === undefined || boolean(d.getStr("copyPropertiesAndAttributes"));
        pattern(model, idParts(args[1]), ids(model, d.getStr("entities")), names.map((name, i) => ({ name, motion: motions[i]! })), copyAttributes);
        return undefined;
    });
    setOperation("opFillet", (_, model, args) => {
        const d = definitionOf(args);
        for (const key of ["isVariable", "partialFilletBounds", "createDetachedSurface", "smoothCorners"]) {
            if (boolean(d.getStr(key))) throw new OperationError(`A fillet's ${key} isn't supported`);
        }
        if ((enumName(d.getStr("crossSection")) ?? "CIRCULAR") !== "CIRCULAR") throw new OperationError("Only round fillets are supported");
        const propagate = d.getStr("tangentPropagation") === undefined || boolean(d.getStr("tangentPropagation"));
        fillet(model, idParts(args[1]), ids(model, d.getStr("entities")), number(d.getStr("radius")), propagate);
        return undefined;
    });
    setOperation("opChamfer", (_, model, args) => {
        const d = definitionOf(args);
        const type = enumName(d.getStr("chamferType"));
        // Two offsets, or an angle, are measured from one of an edge's faces, and which one Onshape takes isn't known
        if (type !== "EQUAL_OFFSETS") throw new OperationError(`A chamfer by ${type} isn't supported`);
        chamfer(model, idParts(args[1]), ids(model, d.getStr("entities")), number(d.getStr("width")), boolean(d.getStr("tangentPropagation")));
        return undefined;
    });
    setOperation("opDraft", (_, model, args) => {
        const d = definitionOf(args);
        const type = enumName(d.getStr("draftType"));
        if (type !== "REFERENCE_SURFACE") throw new OperationError(`A draft by ${type} isn't supported`);
        const [neutral, normal] = plane(d.getStr("referenceSurface"));
        const pull = unit(vec3(d.getStr("pullVec")));
        if (norm(cross(normal, pull)) > 1e-9) throw new OperationError("A draft's reference plane must be across its pull direction");
        draft(model, ids(model, d.getStr("draftFaces")), pull, neutral, number(d.getStr("angle")));
        return undefined;
    });
    setOperation("opSplitPart", (_, model, args) => {
        const d = definitionOf(args);
        const tool = d.getStr("tool");
        if (boolean(d.getStr("useTrimmed"))) throw new OperationError("Splitting by a face's own boundary isn't supported");
        const tools = field(tool, "queryType") === undefined ? [] : ids(model, tool);
        const face = tools.map((tid) => model.bodies.get(tid)?.faces[0] ?? tid)[0];
        const surface = face === undefined ? undefined : model.solids.surface(model.entity(face).handle);
        if (face !== undefined && surface?.type !== "plane") throw new OperationError("Only splitting by a plane is supported");
        const [origin, normal] = surface?.type === "plane" ? [surface.origin, surface.normal] : plane(tool);
        const keep = (enumName(d.getStr("keepType")) ?? "KEEP_ALL") as "KEEP_ALL" | "KEEP_FRONT" | "KEEP_BACK";
        splitBodies(model, idParts(args[1]), ids(model, d.getStr("targets")), origin, normal, keep);
        if (!boolean(d.getStr("keepTools"))) for (const tid of tools) if (model.bodies.has(tid)) model.removeBody(tid);
        return undefined;
    });
    setOperation("opOffsetFace", (_, model, args) => {
        const d = definitionOf(args);
        if (boolean(d.getStr("reFillet"))) throw new OperationError("Offsetting faces with their fillets redone isn't supported");
        offsetFace(model, ids(model, d.getStr("moveFaces")), number(d.getStr("offsetDistance")));
        return undefined;
    });
    setOperation("opOffsetWire", (_, model, args) => {
        const d = definitionOf(args);
        const offsets = [optionalNumber(d.getStr("offset1"), 0), optionalNumber(d.getStr("offset2"), 0)];
        const [outward, inward] = boolean(d.getStr("flip")) ? [offsets[1]!, offsets[0]!] : [offsets[0]!, offsets[1]!];
        offsetWire(model, idParts(args[1]), ids(model, d.getStr("edges")), vec3(d.getStr("normal")), outward, inward, boolean(d.getStr("makeRegions")));
        return undefined;
    });
    setOperation("opMateConnector", (_, model, args) => {
        const d = definitionOf(args);
        const owners = ids(model, d.getStr("owner"));
        const owner = owners.length ? model.owner(owners[0]!)?.tid : undefined;
        const system = coordSystem(d.getStr("coordSystem"));
        model.addBody("MATE_CONNECTOR", undefined, idParts(args[1]), {
            coordSystem: system,
            ...(owner === undefined ? {} : { owner })
        });
        return undefined;
    });
    setOperation("opDeleteBodies", (_, model, args) => {
        for (const tid of ids(model, definitionOf(args).getStr("entities"))) if (model.owner(tid)?.tid === tid) model.removeBody(tid);
        return undefined;
    });
    setOperation("opPolyline", (_, model, args) => {
        const d = definitionOf(args);
        if (d.getStr("bendRadii") !== undefined) throw new OperationError("A polyline's bends aren't supported");
        const points = items(d.getStr("points")).map((point) => vec3(point));
        if (points.length < 2) throw new OperationError("A polyline needs at least two points");
        const edges = points.slice(1).map((end, i) => model.solids.line(points[i]!, end));
        model.addBody("WIRE", model.solids.loose([], edges), idParts(args[1]));
        return undefined;
    });
    setOperation("opPoint", (_, model, args) => {
        const point = vec3(definitionOf(args).getStr("point"));
        model.addBody("POINT", model.solids.loose([], [], [point]), idParts(args[1]), { construction: true });
        return undefined;
    });
    setOperation("opPlane", (_, model, args) => {
        constructionPlane(model, idParts(args[1]), ...plane(definitionOf(args).getStr("plane")));
        return undefined;
    });

    set(
        "evaluateQuery",
        operation((interp, model, args) => {
            const maker = makerOf(interp);
            return new FSArray(evaluateQuery(model, definitionOf(args, 1).getStr("query")).map((tid) => maker.transient(tid)));
        })
    );
    set(
        "isQueryEmpty",
        operation((_, model, args) => evaluateQuery(model, definitionOf(args, 1).getStr("query")).length === 0)
    );
    set(
        "evaluateQueryCount",
        operation((_, model, args) => evaluateQuery(model, definitionOf(args, 1).getStr("query")).length)
    );
    for (const [name, evaluate] of evaluations()) set(name, operation(evaluate));
    set(
        "lastOperationId",
        operation((_, model) => new FSArray([...model.lastOperation]))
    );

    set(
        "setProperty",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const key = propertyKey(d);
            const value = d.getStr("value");
            for (const tid of ids(model, d.getStr("entities"))) {
                const body = model.bodies.get(tid);
                if (body !== undefined) {
                    model.bodies.set(tid, { ...body, properties: new Map([...body.properties, [key, value]]) });
                } else {
                    model.faceProperties.set(tid, new Map([...(model.faceProperties.get(tid) ?? []), [key, value]]));
                }
            }
            return undefined;
        })
    );
    set(
        "getProperty",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const key = propertyKey(d);
            const tid = single(model, d.getStr("entity"), "body");
            return (model.bodies.get(tid)?.properties ?? model.faceProperties.get(tid))?.get(key);
        })
    );
    set(
        "setAttribute",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const raw = untag(d.getStr("name"));
            const name = raw === undefined ? undefined : String(raw);
            const attribute = d.getStr("attribute");
            for (const tid of ids(model, d.getStr("entities"))) {
                model.attributes = model.attributes.filter((each) => !(each.entity === tid && name !== undefined && each.name === name));
                if (attribute !== undefined) model.attributes.push({ entity: tid, name, value: attribute });
            }
            return undefined;
        })
    );
    set(
        "removeAttributes",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const entities = d.getStr("entities");
            const tids = entities === undefined ? undefined : new Set(ids(model, entities));
            const pattern = d.getStr("attributePattern");
            // Named ones are only removed by setting them to undefined
            model.attributes = model.attributes.filter((each) => each.name !== undefined || !(tids?.has(each.entity) ?? true) || !matches(each.value, pattern));
            return undefined;
        })
    );
    set(
        "getAllAttributes",
        operation((_, model, args) => {
            const [entity] = ids(model, definitionOf(args, 1).getStr("entity"));
            return FSMap.of(model.attributes.flatMap((each): [string, Value][] => (each.entity === entity && each.name !== undefined ? [[each.name, each.value]] : [])));
        })
    );
    set(
        "getAttributes",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const tids = new Set(ids(model, d.getStr("entities")));
            const raw = untag(d.getStr("name"));
            const name = raw === undefined ? undefined : String(raw);
            const pattern = d.getStr("attributePattern");
            const seen = new Set<string>();
            const found: Value[] = [];
            for (const each of model.attributes) {
                if (!tids.has(each.entity) || (name !== undefined && each.name !== name) || !matches(each.value, pattern)) continue;
                const key = keyOf(each.value);
                if (seen.has(key)) continue;
                seen.add(key);
                found.push(each.value);
            }
            return new FSArray(found);
        })
    );
    set(
        "getAttribute",
        operation((_, model, args) => {
            const d = definitionOf(args, 1);
            const found = ids(model, d.getStr("entity"));
            const name = String(untag(d.getStr("name")));
            if (!found.length) return undefined;
            return model.attributes.find((each) => each.entity === found[0] && each.name === name)?.value;
        })
    );
    return builtins;
}
