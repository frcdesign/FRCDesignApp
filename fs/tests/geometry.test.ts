import { expect, it } from "vitest";
import { geometryBuiltins, GeometryModel, type MeshShape } from "../src/eval/geometry.ts";
import { Evaluator } from "../src/eval/index.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { Context, FSArray, FSMap } from "../src/eval/values.ts";

const square: MeshShape = {
    vertices: [],
    triangles: [],
    faces: [{ vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], geometry: "PLANE" }]
};

it("extrudes a face and exposes it through transient queries", () => {
    const context = new Context(undefined);
    const model = new GeometryModel();
    context.model = model;
    const sketch = model.addBody("SHEET", square, ["sketch"]);
    const face = sketch.faces[0]!;
    const definition = FSMap.of([
        ["entities", FSMap.of([["queryType", "TRANSIENT"], ["transientId", face]])],
        ["direction", new FSArray([0, 0, 1])],
        ["endBound", "BLIND"],
        ["endDepth", 0.1]
    ]);
    const builtins = geometryBuiltins(new Map());
    builtins.get("opExtrude")!(undefined as never, [context, new FSArray(["extrude"]), definition], ["test", 1]);

    const solids = [...model.bodies.values()].filter((body) => body.bodyType === "SOLID");
    expect(solids).toHaveLength(1);
    expect(solids[0]!.shape?.faces.some((item) => item.role === "start")).toBe(true);
    expect(solids[0]!.shape?.faces.some((item) => item.role === "end")).toBe(true);

    const allBodies = FSMap.of([["queryType", "EVERYTHING"], ["entityType", "BODY"]]);
    const queryDefinition = FSMap.of([["query", allBodies]]);
    const result = builtins.get("evaluateQuery")!(undefined as never, [context, queryDefinition], ["test", 2]) as FSArray;
    expect(result.items).toHaveLength(2);
});

it("rolls geometry back to a feature snapshot", () => {
    const model = new GeometryModel();
    model.snapshot(["feature"]);
    model.addBody("POINT", null, ["feature"]);
    expect(model.bodies).toHaveLength(1);
    model.abort(["feature"]);
    expect(model.bodies).toHaveLength(0);
});

it("runs a FeatureScript sketch and extrusion with geometry enabled", () => {
    const evaluator = new Evaluator(nodeFiles, process.cwd(), { geometry: true });
    const module = evaluator.source(`
        FeatureScript 2960;
        import(path : "onshape/std/common.fs", version : "2960.0");
        export function buildsPart()
        {
            var context = newContext();
            var id = newId();
            var sketch = newSketchOnPlane(context, id, {
                "sketchPlane" : plane(vector(0 * meter, 0 * meter, 0 * meter), vector(0, 0, 1), vector(1, 0, 0))
            });
            skLineSegment(sketch, "a", { "start" : vector(0 * meter, 0 * meter), "end" : vector(1 * meter, 0 * meter) });
            skLineSegment(sketch, "b", { "start" : vector(1 * meter, 0 * meter), "end" : vector(1 * meter, 1 * meter) });
            skLineSegment(sketch, "c", { "start" : vector(1 * meter, 1 * meter), "end" : vector(0 * meter, 1 * meter) });
            skLineSegment(sketch, "d", { "start" : vector(0 * meter, 1 * meter), "end" : vector(0 * meter, 0 * meter) });
            skSolve(sketch);
            opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id),
                "direction" : vector(0, 0, 1),
                "endBound" : BoundingType.BLIND,
                "endDepth" : 1 * meter
            });
            return !isQueryEmpty(context, qEverything(EntityType.BODY));
        }
    `);
    expect(evaluator.eval("buildsPart()", module)).toBe(true);
});

it("refuses a subtraction rather than leaving its targets uncut", () => {
    const context = new Context(undefined);
    const model = new GeometryModel();
    context.model = model;
    const target = model.addBody("SOLID", square, ["target"]);
    const tool = model.addBody("SOLID", square, ["tool"]);
    const definition = FSMap.of([
        ["targets", FSMap.of([["queryType", "TRANSIENT"], ["transientId", target.tid]])],
        ["tools", FSMap.of([["queryType", "TRANSIENT"], ["transientId", tool.tid]])],
        ["operationType", "SUBTRACTION"]
    ]);
    const builtins = geometryBuiltins(new Map());
    expect(() => builtins.get("opBoolean")!(undefined as never, [context, new FSArray(["cut"]), definition], ["test", 1])).toThrow(
        /isn't supported/
    );
});
