// Tests of features' internal functions, evaluated in their modules' scopes (where what they don't export is visible
// too). Exported functions are tested in FeatureScript, in fs/tests/featurescript
import { expect, it } from "vitest";
import { toPython } from "../../src/eval/index.ts";
import { sharedEvaluator } from "../../src/eval/testing.ts";
import type { Value } from "../../src/eval/values.ts";
import { join } from "../../src/util/path.ts";
import { expectApprox } from "../eval-helpers.ts";

const BELT = "released/belt/robotBelt.fs";
const CHAIN = "chain/robotChain.fs";

function evaluate(expression: string, module: string, variables: Record<string, unknown> = {}): Value {
    return sharedEvaluator().eval(expression, module, variables);
}

it.each([
    [100, [18, 36]],
    [150, [12, 60]],
    [70, [12, 36]],
    [200, [24, 24]]
] as const)("simple belt center distance is exact (%i teeth, %j)", (teeth, pulleys) => {
    const distance = evaluate(`computeBeltCenterToCenter(BeltType._5_MM_HTD, ${teeth}, [${pulleys[0]}, ${pulleys[1]}], 0 * meter)`, BELT);
    const radii = pulleys.map((n) => `getPulleyRadius(5 * millimeter, ${n})`);
    const length = evaluate(`tryTwoCircleLength([${radii[0]}, ${radii[1]}], distance)`, BELT, { distance });
    // To the solver's precision, std's zero length tolerance
    expectApprox(toPython(length), teeth * 0.005, { abs: 1e-8 });
});

it("pitch circle teeth", () => {
    // A 24T 5mm HTD pulley's pitch circle: 120 mm around
    const radius = 0.12 / (2 * 3.141592653589793);
    expectApprox(evaluate(`computeTargetPulleyTeeth(5 * millimeter, ${radius} * meter)`, BELT), 24);
});

it.each([
    [25.0, 100],
    [25.1, 100],
    [25.3, 102],
    [0.1, 2]
])("closest links are even (%s in.)", (length, links) => {
    // Formatted as Python formats the float into the expression
    const text = Number.isInteger(length) ? length.toFixed(1) : String(length);
    expect(evaluate(`closestLinks(getChainInfo(ChainType.ANSI_25), ${text} * inch)`, CHAIN)).toBe(links);
});

const LIGHTEN = "released/lighten/robotLighten.fs";
const SKETCH = "qEverything(EntityType.EDGE)";
const FEW = "qNthElement(qEverything(EntityType.EDGE), 0)";

function lightenDefinition(override: boolean, excluded = false): string {
    return (
        `{ "excludeConstruction" : ${excluded}, "ribEdges" : ${SKETCH}, "ribThickness" : 1 * inch, ` +
        `"overrideRibThickness" : ${override}, ` +
        `"ribOverrides" : [{ "overrideEdges" : ${FEW}, "overrideThickness" : 2 * inch }] }`
    );
}

it("rib overrides take precedence", () => {
    // A whole sketch at 1 in., then a few of its ribs at 2 in.: the sketch's group loses the few
    const groups = `ribGroups(${lightenDefinition(true)})`;
    const sketch = `qEntityFilter(${SKETCH}, EntityType.EDGE)`;
    const few = `qEntityFilter(${FEW}, EntityType.EDGE)`;
    expect(evaluate(`size(${groups})`, LIGHTEN)).toBe(2);
    expect(evaluate(`${groups}[0].edges == qSubtraction(${sketch}, qUnion([${few}]))`, LIGHTEN)).toBe(true);
    expect(evaluate(`${groups}[1].edges == qSubtraction(${few}, qUnion([]))`, LIGHTEN)).toBe(true);
    expectApprox(toPython(evaluate(`${groups}[1].thickness / inch`, LIGHTEN)), 2);
    expect(toPython(evaluate(`${groups}[0].parameters`, LIGHTEN))).toEqual(["ribEdges", "ribThickness"]);
    expect(toPython(evaluate(`${groups}[1].parameters`, LIGHTEN))).toEqual([
        "ribOverrides[0].overrideEdges",
        "ribOverrides[0].overrideThickness"
    ]);
});

it("ribs without overrides are one group less construction", () => {
    const groups = `ribGroups(${lightenDefinition(false, true)})`;
    expect(evaluate(`size(${groups})`, LIGHTEN)).toBe(1);
    expect(
        evaluate(
            `${groups}[0].selected == qConstructionFilter(qEntityFilter(${SKETCH}, EntityType.EDGE), ConstructionObject.NO)`,
            LIGHTEN
        )
    ).toBe(true);
});

it("later wall overrides take precedence", () => {
    const faces = "qEverything(EntityType.FACE)";
    const few = "qNthElement(qEverything(EntityType.FACE), 0)";
    const definition =
        '{ "wallOverrides" : [' +
        `{ "overrideFaces" : ${faces}, "overrideWall" : 1 * inch }, { "overrideFaces" : ${few}, "overrideWall" : 2 * inch }] }`;
    const groups = `wallOverrideGroups(${definition})`;
    const every = `qEntityFilter(${faces}, EntityType.FACE)`;
    const first = `qEntityFilter(${few}, EntityType.FACE)`;
    expect(evaluate(`${groups}[0].faces == qSubtraction(${every}, qUnion([${first}]))`, LIGHTEN)).toBe(true);
    expect(evaluate(`${groups}[1].faces == qSubtraction(${first}, qUnion([]))`, LIGHTEN)).toBe(true);
    expectApprox(toPython(evaluate(`${groups}[1].thickness / inch`, LIGHTEN)), 2);
    expect(toPython(evaluate(`${groups}[0].parameters`, LIGHTEN))).toEqual([
        "wallOverrides[0].overrideFaces",
        "wallOverrides[0].overrideWall"
    ]);
});

const SHAFT = "released/shaft/robotShaft.fs";

/** A shaft's definition (a FeatureScript map): every parameter the end predicates read, set as `overrides` say. */
function shaftDefinition(overrides: Record<string, string> = {}): string {
    const values: Record<string, string> = {
        program: "Program.FRC",
        shaftSource: "ShaftSource.CUSTOM",
        presetShaft: "false",
        factoryEnd: "false",
        factoryGrooved: "false",
        shaftType: "ShaftType.HEX",
        hexType: "HexType.STOCK",
        hexSize: "HexSize._1_2_IN",
        splineType: "SplineType.MAX_SPLINE",
        firstEndOperation: "EndOperation.TAPPED_HOLE",
        secondEndOperation: "SecondEndOperation.TAPPED_HOLE",
        firstEndMetricOperation: "MetricEndOperation.TAPPED_HOLE",
        secondEndMetricOperation: "MetricSecondEndOperation.TAPPED_HOLE",
        mirrorShaft: "false",
        modifyFirstEnd: "true",
        symmetricEnds: "false",
        firstEndTappedHolePath: '{ "size" : "#10", "pitch" : "32 tpi (UNF)" } as LookupTablePath',
        secondEndTappedHolePath: '{ "size" : "#10", "pitch" : "32 tpi (UNF)" } as LookupTablePath',
        ...overrides
    };
    return (
        "{ " +
        Object.entries(values)
            .map(([key, value]) => `"${key}" : ${value}`)
            .join(", ") +
        " }"
    );
}

function shaftIs(predicate: string, overrides: Record<string, string> = {}): Value {
    return evaluate(`${predicate}(${shaftDefinition(overrides)})`, SHAFT);
}

it("COTS shafts are preset lengths when editing logic says so", () => {
    // From its table entry: a length it's sold in, not Custom
    expect(shaftIs("isPresetLength", { program: "Program.FTC", shaftSource: "ShaftSource.COTS" })).toBe(false);
    expect(shaftIs("isPresetLength", { program: "Program.FTC", shaftSource: "ShaftSource.COTS", presetShaft: "true" })).toBe(true);
    expect(shaftIs("isPresetLength", { shaftSource: "ShaftSource.COTS" })).toBe(false);
    expect(shaftIs("isPresetLength", { shaftSource: "ShaftSource.COTS", presetShaft: "true" })).toBe(true);
    expect(shaftIs("isPresetLength", { program: "Program.FTC", presetShaft: "true" })).toBe(false);
});

it.each([
    [{ program: "Program.FTC" }, false],
    [{ hexSize: "HexSize._7_MM" }, true],
    [{ hexSize: "HexSize._11_MM", hexType: "HexType.ROUNDED_HEX" }, true],
    [{ hexSize: "HexSize._3_8_IN" }, false],
    // UltraHex is 1/2 in., whatever its hidden size
    [{ hexSize: "HexSize._7_MM", hexType: "HexType.ULTRA_HEX" }, false],
    // goBILDA's REX at a Custom length, by its profile (from editing logic), FRC or FTC
    [{ hexSize: "HexSize._7_MM", shaftSource: "ShaftSource.COTS" }, true],
    [{ program: "Program.FTC", shaftSource: "ShaftSource.COTS", hexSize: "HexSize._11_MM" }, true],
    [{ program: "Program.FTC", shaftSource: "ShaftSource.COTS", hexSize: "HexSize._3_8_IN" }, false],
    [{ hexSize: "HexSize._7_MM", shaftType: "ShaftType.SPLINE", splineType: "SplineType.SPLINE_XS" }, false]
] as [Record<string, string>, boolean][])("metric hex shafts (%j)", (overrides, metric) => {
    expect(shaftIs("isMetricHexShaft", overrides)).toBe(metric);
});

// Each end predicate against the operation getEndOperation reads, for every end operation on imperial, metric, and
// SplineXS shafts: the predicates repeat isMetricHexShaft's condition, as Onshape needs
const SHAFTS: Record<string, string>[] = [
    {},
    { hexSize: "HexSize._11_MM" },
    { program: "Program.FTC", shaftSource: "ShaftSource.COTS", hexSize: "HexSize._7_MM" },
    { program: "Program.FTC", shaftSource: "ShaftSource.COTS", hexSize: "HexSize._3_8_IN" },
    { shaftType: "ShaftType.SPLINE", splineType: "SplineType.SPLINE_XS" }
];
const FIRST_OPERATIONS = ["TAPPED_HOLE", "CLEARANCE_HOLE", "RETAINING_RING", "CAPTIVE_SHAFT"];
const METRIC_FIRST_OPERATIONS = ["TAPPED_HOLE", "CLEARANCE_HOLE", "E_CLIP", "CAPTIVE_SHAFT"];

it("end predicates match their operations", () => {
    for (const shaft of SHAFTS) {
        for (let index = 0; index < 4; index++) {
            const overrides = {
                ...shaft,
                firstEndOperation: `EndOperation.${FIRST_OPERATIONS[index]}`,
                firstEndMetricOperation: `MetricEndOperation.${METRIC_FIRST_OPERATIONS[index]}`
            };
            const operation = String(evaluate(`getEndOperation(${shaftDefinition(overrides)}, ShaftEnd.FIRST)`, SHAFT))
                .split(".")
                .pop();
            expect(shaftIs("isTappedFirstEnd", overrides)).toBe(operation === "TAPPED_HOLE");
            expect(shaftIs("isClearanceFirstEnd", overrides)).toBe(operation === "CLEARANCE_HOLE");
            expect(shaftIs("isGrooveFirstEnd", overrides)).toBe(operation === "RETAINING_RING");
            // A clearance hole goes through, so there's no second end to choose
            expect(shaftIs("cannotSpecifySecondEnd", overrides)).toBe(operation === "CLEARANCE_HOLE");
        }
        for (let index = 0; index < 3; index++) {
            const overrides = {
                ...shaft,
                secondEndOperation: `SecondEndOperation.${["TAPPED_HOLE", "RETAINING_RING", "CAPTIVE_SHAFT"][index]}`,
                secondEndMetricOperation: `MetricSecondEndOperation.${["TAPPED_HOLE", "E_CLIP", "CAPTIVE_SHAFT"][index]}`
            };
            const operation = String(evaluate(`getEndOperation(${shaftDefinition(overrides)}, ShaftEnd.SECOND)`, SHAFT))
                .split(".")
                .pop();
            expect(shaftIs("isTappedSecondEnd", overrides)).toBe(operation === "TAPPED_HOLE");
            expect(shaftIs("isGrooveSecondEnd", overrides)).toBe(operation === "RETAINING_RING");
        }
    }
});

it("factory end shafts specify only their cut end", () => {
    // A Custom length with factory features: its factory end is as sold, so only the second end (its cut end) is
    // chosen, whatever the hidden first end, Symmetric ends, and Mirror shaft hold
    const cut = { shaftSource: "ShaftSource.COTS", factoryEnd: "true", symmetricEnds: "true", mirrorShaft: "true" };
    expect(shaftIs("hasFactoryEnd", cut)).toBe(true);
    expect(shaftIs("cannotSpecifySecondEnd", cut)).toBe(false);
    expect(shaftIs("cannotSpecifySecondEnd", { ...cut, factoryEnd: "false" })).toBe(true);
    expect(shaftIs("hasFactoryEnd", { ...cut, shaftSource: "ShaftSource.CUSTOM" })).toBe(false);
    expect(shaftIs("canFlipEnds", cut)).toBe(true);
});

it("metric hex e-clip grooves", () => {
    // goBILDA's REX with an e-clip: 8mm REX's groove 6 mm across, 3.2 to 4 mm from its end; 12mm's 9 mm, 3 to 4 mm
    for (const [hexSize, diameter, width] of [
        ["_7_MM", 6, 0.8],
        ["_11_MM", 9, 1]
    ] as const) {
        const groove = toPython(
            evaluate(`getGrooveDefinition(false, HexSize.${hexSize}, UnitSystem.METRIC)`, SHAFT)
        ) as Record<string, number>;
        expectApprox(groove.grooveDiameter, diameter / 1000);
        expectApprox(groove.grooveWidth, width / 1000);
        expectApprox(groove.endWidth, 0.004);
    }
});

/** The parameters a file's features' preconditions declare (directly or through predicates, in any branch). */
function preconditionParameters(module: string): Set<string> {
    // As project-completion.ts's fileDefinitionParameters (Python's _definition_parameters), which it doesn't export
    const evaluator = sharedEvaluator();
    const config = evaluator.config;
    const project = config.project(evaluator.files);
    const parsed = project.module(join(config.codeDir, module))!;
    const names = new Set<string>();
    for (const node of parsed.parsed.nodes) {
        if (node.type !== "PreconditionBlock") continue;
        for (const [name] of project.declaredParameters(parsed, node.start, node.end, "definition", new Set())) {
            names.add(name);
        }
    }
    return names;
}

it.each([
    { shaftSource: "ShaftSource.COTS", frcShaft: '{ "vendor" : "WCP", "type" : "Rounded hex", "size" : "1/2 in." } as LookupTablePath' },
    // A spline with a hole through it, and a preset length
    { shaftSource: "ShaftSource.COTS", frcShaft: '{ "vendor" : "WCP", "type" : "SplineXS", "material" : "Aluminum" } as LookupTablePath' },
    { shaftSource: "ShaftSource.COTS", frcShaft: '{ "vendor" : "ThriftyBot", "type" : "SplineXS stub", "length" : "2 in." } as LookupTablePath' },
    {
        program: "Program.FTC",
        shaftSource: "ShaftSource.COTS",
        ftcShaft: '{ "vendor" : "goBILDA", "type" : "8 mm REX (e-clip)", "length" : "48 mm" } as LookupTablePath'
    },
    {
        program: "Program.FTC",
        shaftSource: "ShaftSource.COTS",
        ftcShaft: '{ "vendor" : "goBILDA", "type" : "8 mm REX (e-clip)", "length" : "Custom" } as LookupTablePath'
    },
    { program: "Program.FTC", firstEndMetricOperation: "MetricEndOperation.E_CLIP", firstEndOverrideGroove: "true" },
    { firstEndOperation: "EndOperation.RETAINING_RING", firstEndOverrideGroove: "true" }
] as Record<string, string>[])("shaft editing logic returns only parameters (%j)", (given) => {
    // Onshape rejects an editing logic result with any other key ("Editing logic result: Unknown parameter
    // unitSystem"), and applies none of it
    const parameters = preconditionParameters(SHAFT);
    const overrides = {
        firstEndOverrideGroove: "false",
        secondEndOverrideGroove: "false",
        firstEndSideMount: "false",
        secondEndSideMount: "false",
        ...given
    };
    const definition = shaftDefinition(overrides);
    for (const key of toPython(evaluate(`keys(${definition})`, SHAFT)) as string[]) expect(parameters).toContain(key);
    const old = shaftDefinition({ ...overrides, firstEndOverrideGroove: "false" });
    const result = evaluate(`robotShaftEditLogic(newContext(), newId(), ${old}, ${definition}, false, {}, qNothing())`, SHAFT);
    const extra = (toPython(evaluate("keys(result)", SHAFT, { result })) as string[]).filter((key) => !parameters.has(key));
    expect(extra).toEqual([]);
});

// Robot pulley's and Robot sprocket's library parts (docs/featurescripts/auto-assembly.md): which of a vendor's products
// each pulley or sprocket they build is, and what they say when the vendor has none
const PULLEY = "released/belt/robotPulley.fs";
const SPROCKET = "chain/robotSprocket.fs";
const HALF_HEX = '1/2" Hex';

function lookupPath(levels: Record<string, string>): string {
    const pairs = Object.entries(levels).map(([level, choice]) => `${JSON.stringify(level)} : ${JSON.stringify(choice)}`);
    return `{ ${pairs.join(", ")} } as LookupTablePath`;
}

/** `withLibraryProduct` of a belt's pulley, in Belt. */
function libraryPulley(vendor: string, teeth: number, width: string): string {
    const definition = `{ "creationMethod" : CreationMethod.BELT, "pulleyProduct" : ${lookupPath({ vendor, bore: HALF_HEX })} }`;
    const pulley = `{ "plane" : XY_PLANE, "beltType" : BeltType._5_MM_HTD, "beltWidth" : ${width}, "teeth" : ${teeth} } as PulleyDefinition`;
    return `withLibraryProduct(${definition}, ${pulley})`;
}

/** `withLibraryProduct` of a chain's sprocket, in Chain. */
function librarySprocket(chainType: string, teeth: number): string {
    const definition = `{ "sprocketProduct" : ${lookupPath({ vendor: "WCP", bore: HALF_HEX })} }`;
    return `withLibraryProduct(${definition}, { "plane" : XY_PLANE, "chainType" : ChainType.${chainType}, "teeth" : ${teeth} })`;
}

function partNumber(expression: string, module: string): unknown {
    return evaluate(`${expression}.partNumber`, module);
}

/** What `call` throws: its message, and the parameters at fault. */
function caught(call: string, module: string): Record<string, unknown> {
    return toPython(evaluate(`(function() { try { ${call}; } catch (error) { return error; } })()`, module)) as Record<string, unknown>;
}

it.each([
    ["WCP", 18, "9 * millimeter", "WCP-0563"],
    // The narrowest at least as wide as the belt: The Thrifty Bot's are 9.5 and 18.5 mm
    ["The Thrifty Bot", 18, "9 * millimeter", "TTB-0346"],
    ["The Thrifty Bot", 18, "15 * millimeter", "TTB-0347"]
])("a library pulley is its vendor's of its teeth and width (%s, %iT, %s)", (vendor, teeth, width, number) => {
    expect(partNumber(`${libraryPulley(vendor, teeth, width)}.product`, PULLEY)).toBe(number);
});

it("a vendor without the pulley says what it has", () => {
    const pulley = libraryPulley("WCP", 17, "9 * millimeter");
    expect(evaluate(`${pulley}.missing`, PULLEY)).toBe(true);
    const definition = `{ "pulleyProduct" : ${lookupPath({ vendor: "WCP", bore: HALF_HEX })} }`;
    expect(caught(`reportMissingProducts(newContext(), ${definition}, [${pulley}], [qNothing()])`, PULLEY)).toMatchObject({
        customMessage:
            'WCP has no 17T 5mm HTD pulley 9 mm or wider with a 1/2" Hex bore: ' +
            "its 5mm HTD ones have 15T, 18T, 20T, 24T, 30T, 36T (9 mm, 15 mm wide).",
        faultyParameters: ["pulleyProduct"]
    });
});

it("pulleys' widths are named in their vendors' units", () => {
    expect(evaluate("widthString(9.5 * millimeter)", PULLEY)).toBe("9.5 mm");
    expect(evaluate("widthString(9 * millimeter)", PULLEY)).toBe("9 mm");
    expect(evaluate("widthString(0.5 * inch)", PULLEY)).toBe("0.5 in");
});

it("a library sprocket is its vendor's first of its teeth", () => {
    // WCP's 16t #25 sprockets are aluminum and steel (and a double, left out): the first
    expect(partNumber(`${librarySprocket("ANSI_25", 16)}.product`, SPROCKET)).toBe("WCP-0578");
    // #25H chain goes on #25 sprockets
    expect(partNumber(`${librarySprocket("ANSI_25H", 16)}.product`, SPROCKET)).toBe("WCP-0578");
});

it("a vendor without the sprocket says what it has", () => {
    const sprocket = librarySprocket("ANSI_35", 16);
    expect(evaluate(`${sprocket}.missing`, SPROCKET)).toBe(true);
    const definition = `{ "sprocketProduct" : ${lookupPath({ vendor: "WCP", bore: HALF_HEX })} }`;
    expect(caught(`reportMissingProducts(${definition}, [${sprocket}], [qNothing()])`, SPROCKET)).toMatchObject({
        customMessage: 'WCP has no 16T #35 sprocket with a 1/2" Hex bore: its #35 ones have 9T, 12T, 15T, 18T.',
        faultyParameters: ["sprocketProduct"]
    });
});

it.each([
    [{ vendor: "WCP", bore: HALF_HEX, beltType: "5mm HTD", pulley: "24T 15 mm" }, "WCP-0992"],
    [{ vendor: "WCP", bore: HALF_HEX, beltType: "3mm GT2", pulley: "36T" }, "WCP-0663"]
])("in Manual, the library pulley chosen is the pulley (%j)", (levels, number) => {
    expect(partNumber(`getManualLibraryPulley({ "libraryPulleyPath" : ${lookupPath(levels)} })`, PULLEY)).toBe(number);
});

it("in Manual, the library sprocket chosen is the sprocket", () => {
    const levels = lookupPath({ vendor: "WCP", bore: HALF_HEX, chainType: "#25", teeth: "16T" });
    const choice = evaluate(`getLookupTable(librarySprocketTable, ${levels})`, SPROCKET);
    expect(toPython(evaluate("SPROCKET_PRODUCTS[choice.vendor][choice.bore][choice.index].partNumber", SPROCKET, { choice }))).toBe("WCP-0578");
});
