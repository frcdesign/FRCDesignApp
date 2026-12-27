// Port of fs/tests/configured_studios_test.py.

import * as fs from "node:fs";
import * as os from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import {
    build,
    type Combinations,
    ConfigureError,
    ConfiguredStudio,
    conditionProblems,
    configurationStages,
    configuredStudios,
    diagnose,
    FEATURE_LIST_READS,
    featureListWait,
    Input,
    type InputFields,
    LookupTable,
    Option,
    products,
    readBackendLocations,
    readLocations
} from "../src/cli/configured-studios.ts";
import { writeLocations } from "../src/cli/configured-studios-node.ts";
import { Api, ApiError, type Body, type HttpMethod, type RequestOptions } from "../src/onshape-api/api.ts";
import { InstancePath } from "../src/onshape-api/paths.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { toPosix } from "../src/util/path.ts";
import { repr } from "../src/util/py-json.ts";
import { capitalize } from "../src/util/text.ts";

type Json = Record<string, any>;

function O(id: string, name: string, value: string, shownWhen?: Combinations): Option {
    return new Option({ id, name, value, shownWhen });
}

function I(id: string, name: string, parameter: string, options: Option[] = [], rest: Partial<InputFields> = {}): Input {
    return new Input({ id, name, parameter, options, ...rest });
}

function studio(): ConfiguredStudio {
    return new ConfiguredStudio({
        name: "screw",
        feature: "fastenerScrew",
        inputs: [
            I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
            I(
                "length",
                "Length",
                "length",
                [O("L1", "1 in.", "1 in"), O("L2", "2 in.", "2 in", [{ size: "B" }]), O("L3", "3 in.", "3 in", [{ size: "A" }, { size: "B" }])],
                { kind: "length" }
            ),
            I("washer", "Washer", "washer", [], { kind: "boolean" })
        ]
    });
}

const S = (inputs: Input[], rest: { factorFirst?: string[] } = {}) =>
    new ConfiguredStudio({ name: "s", feature: "f", inputs, ...rest });

function equal(id: string, value: string): Json {
    return { btType: "BTParameterVisibilityOnEqual-180", parameterId: id, value, inArray: false };
}

function logical(operation: string, ...children: Json[]): Json {
    return { btType: "BTParameterVisibilityLogical-178", operation, children };
}

function finished(): ConfiguredStudio {
    return new ConfiguredStudio({
        name: "screw",
        feature: "f",
        inputs: [
            I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
            I("finish", "Finish", "finish", [O("BLACK", "Black", "BLACK"), O("ZINC", "Zinc", "ZINC", [{ size: "B" }])], {
                enumName: "Finish",
                shownWhen: [{ size: "B" }]
            })
        ]
    });
}

function fixed(): ConfiguredStudio {
    return new ConfiguredStudio({
        name: "nut",
        feature: "f",
        inputs: [
            I("vendor", "Vendor", "vendor", [O("M", "M", "M")], { enumName: "Vendor" }),
            I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" })
        ]
    });
}

function enumInput(id: string, values: string, defaultValue?: string): Input {
    return I(id, capitalize(id), id, values.split(" ").map((value) => O(value, value, value)), {
        enumName: id,
        default: defaultValue
    });
}

const TABLE = new LookupTable(
    ["vendor", "size", "finish"],
    [
        ["A", "S1", "BLACK"],
        ["A", "S1", "ZINC"],
        ["A", "S2", "BLACK"],
        ["B", "S1", "BLACK"]
    ]
);

/** A workspace's Part Studios, by name, each with its features. */
class FakeApi extends Api {
    tabs: Map<string, [string, Json[]]>;
    requests: [string, string, any][] = [];

    constructor(
        tabs: Record<string, Json[]>,
        public status = "OK",
        // What Onshape stores an inserted feature's namespace, and its enums', as; as sent when undefined
        public storedNamespace?: string
    ) {
        super();
        this.tabs = new Map(Object.entries(tabs).map(([name, features], index) => [`e${index}`, [name, features]]));
    }

    request(_method: HttpMethod, _path: string, _body: Body, _options: RequestOptions): Promise<unknown> {
        throw new Error("unused");
    }

    override async delete<T = any>(path: string): Promise<T> {
        this.requests.push(["DELETE", path, undefined]);
        const elementId = path.split("/e/")[1]!.split("/")[0]!;
        const featureId = path.slice(path.lastIndexOf("/") + 1);
        const features = this.tabs.get(elementId)![1];
        features.splice(0, features.length, ...features.filter((feature) => feature.featureId !== featureId));
        return undefined as T;
    }

    override async get<T = any>(path: string): Promise<T> {
        this.requests.push(["GET", path, undefined]);
        if (path.endsWith("/elements")) return [...this.tabs].map(([id, [name]]) => ({ id, name })) as T;
        const elementId = path.split("/e/")[1]!.split("/")[0]!;
        return { features: this.tabs.get(elementId)![1], sourceMicroversion: `mv${this.requests.length}` } as T;
    }

    override async post<T = any>(path: string, body: any = ""): Promise<T> {
        this.requests.push(["POST", path, body]);
        if (path === "/partstudios/d/d/w/w") {
            this.tabs.set("new", [body.name, []]);
            return { id: "new" } as T;
        }
        if (path.endsWith("/configuration")) return body as T;
        if (path.endsWith("/features")) {
            const elementId = path.split("/e/")[1]!.split("/")[0]!;
            const feature: Json = { ...body.feature, featureId: "F" };
            if (this.storedNamespace !== undefined) {
                feature.namespace = this.storedNamespace;
                feature.parameters = feature.parameters.map((parameter: Json) =>
                    "namespace" in parameter ? { ...parameter, namespace: this.storedNamespace } : parameter
                );
            }
            this.tabs.get(elementId)![1].push(feature);
            return { feature, featureState: { featureStatus: this.status } } as T;
        }
        return { featureState: { featureStatus: this.status } } as T;
    }
}

const WORKSPACE = new InstancePath("d", "w");

describe("configured studios", () => {
    afterEach(() => {
        featureListWait.ms = 1000;
    });

    it("inputs are checked", () => {
        expect(() => I("size", "Size", "size", [O("A", "A", "A"), O("A", "A", "A")], { enumName: "Size" })).toThrow(/duplicate/);
        expect(() => I("size", "Size", "size", [O("1/4", "1/4", "A")], { enumName: "Size" })).toThrow(/identifier/);
        expect(() => I("size", "Size", "size", [O("A", "A", "A")])).toThrow(/enum_name/);
        expect(() => I("washer", "Washer", "washer", [O("A", "A", "A")], { kind: "boolean" })).toThrow(/checkbox/);
    });

    it("options show only with earlier inputs", () => {
        const size = I("size", "Size", "size", [O("A", "A", "A"), O("C", "C", "C")], { enumName: "Size" });
        const length = (shownWhen: Combinations) =>
            I("length", "Length", "length", [O("L", "L", "1 in"), O("M", "M", "2 in", shownWhen)], { kind: "length" });
        expect(() => S([length([{ size: "A" }]), size])).toThrow(/isn't before it/);
        expect(() => S([size, length([{ size: "B" }])])).toThrow(/unknown size=B/);
    });

    it("vendor is the first input", () => {
        const size = I("size", "Size", "size", [O("A", "A", "A")], { enumName: "Size" });
        const vendor = I("vendor", "Vendor", "vendor", [O("WCP", "WCP", "WCP")], { enumName: "Vendor" });
        S([vendor, size]);
        expect(() => S([size, vendor])).toThrow(/vendor goes first/);
    });

    it("a default must show with its parent's default", () => {
        expect(
            () =>
                new ConfiguredStudio({
                    name: "screw",
                    feature: "f",
                    inputs: [
                        I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
                        I("length", "Length", "length", [O("L", "L", "1 in", [{ size: "B" }]), O("M", "M", "2 in")], {
                            kind: "length"
                        })
                    ]
                })
        ).toThrow(/default/);
    });

    it("a list with no option shown is hidden, so its default needs no showing", () => {
        const hidden = new ConfiguredStudio({
            name: "screw",
            feature: "f",
            inputs: [
                I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
                I("thread", "Thread", "thread", [O("false", "No", "false", [{ size: "B" }]), O("true", "Yes", "true", [{ size: "B" }])], {
                    kind: "switch"
                })
            ]
        });
        expect(hidden.combinations()).toEqual([{ size: "A" }, { size: "B", thread: "false" }, { size: "B", thread: "true" }]);
        expect(hidden.configuredParameters()[1]!.values[1].value).toEqual({
            btType: "BTMParameterBoolean-144",
            parameterId: "",
            value: true
        });
    });

    it("each option rule is an AND of inputs each one of some values", () => {
        const length = studio().configurationBody().configurationParameters[1];
        expect(studio().configurationBody().configurationParameters[2]).toEqual({
            btType: "BTMConfigurationParameterBoolean-2550",
            parameterId: "washer",
            parameterName: "Washer",
            defaultValue: false
        });
        expect(length.enumName).toBe("length_conf");
        expect(length.options.map((option: Json) => option.option)).toEqual(["L1", "L2", "L3"]);
        expect(length.enumOptionVisibilityConditions.visibilityConditions).toEqual([
            {
                btType: "BTEnumOptionVisibilityForList-1613",
                controlledOptions: ["L2"],
                condition: logical("AND", logical("OR", equal("size", "B")))
            },
            {
                btType: "BTEnumOptionVisibilityForList-1613",
                controlledOptions: ["L3"],
                condition: logical("AND", logical("OR", equal("size", "A"), equal("size", "B")))
            },
            // Onshape hides an option no rule controls, so the rest are shown always, as its UI ends its rules
            {
                btType: "BTEnumOptionVisibilityForList-1613",
                controlledOptions: ["L1"],
                condition: logical("AND", { btType: "BTParameterVisibilityAlwaysShown-5487" })
            }
        ]);
    });

    it("products are factored by input order", () => {
        // Sizes A and B both take heads X and Y, so they share a product
        const combinations = [...["A", "B"].flatMap((size) => ["X", "Y"].map((head) => ({ size, head }))), { size: "C", head: "X" }];
        expect(products(combinations, ["size", "head"])).toEqual([
            { size: ["A", "B"], head: ["X", "Y"] },
            { size: ["C"], head: ["X"] }
        ]);
        expect(products([{ size: "A" }, {}], ["size"])).toEqual([{}]);
    });

    it("a product leaves out an input its combination doesn't name", () => {
        expect(products([{ size: "A", head: "X" }, { size: "B" }], ["size", "head"])).toEqual([
            { size: ["A"], head: ["X"] },
            { size: ["B"] }
        ]);
        expect(products([{ size: "A", head: "X" }, { head: "Y" }], ["size", "head"])).toEqual([
            { size: ["A"], head: ["X"] },
            { head: ["Y"] }
        ]);
    });

    it("products match exactly the combinations", () => {
        const combinations = [
            { v: "1", s: "A", h: "X" },
            { v: "1", s: "B", h: "X" },
            { v: "2", s: "A", h: "Y" }
        ];
        const found = products(combinations, ["v", "s", "h"]);
        for (const v of "12") {
            for (const s of "AB") {
                for (const h of "XY") {
                    const selection: Record<string, string> = { v, s, h };
                    const matched = found.some((product) =>
                        Object.entries(product).every(([id, values]) => values.includes(selection[id]!))
                    );
                    expect(matched).toBe(combinations.some((each) => each.v === v && each.s === s && each.h === h));
                }
            }
        }
    });

    it("products can be factored by a later input first", () => {
        const order = S([...finished().inputs], { factorFirst: ["finish"] }).factorOrder();
        expect(order).toEqual(["finish", "size"]);
        const shown = ["A", "B"].map((size) => ({ size, finish: "BLACK" }));
        expect(products(shown, order)).toEqual([{ finish: ["BLACK"], size: ["A", "B"] }]);
    });

    it("a checkbox shows by one condition", () => {
        const size = I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" });
        const head = I("head", "Head", "head", [O("X", "X", "X"), O("Y", "Y", "Y")], { enumName: "Head" });
        const one = I("thread", "Thread", "thread", [], {
            kind: "boolean",
            shownWhen: ["X", "Y"].map((each) => ({ size: "A", head: each }))
        });
        const parameter = S([size, head, one]).configurationBody().configurationParameters[2];
        expect(parameter.visibilityCondition).toEqual(
            logical("AND", logical("OR", equal("size", "A")), logical("OR", equal("head", "X"), equal("head", "Y")))
        );
        const two = I("thread", "Thread", "thread", [], {
            kind: "boolean",
            shownWhen: [
                { size: "A", head: "X" },
                { size: "B", head: "Y" }
            ]
        });
        expect(() => S([size, head, two])).toThrow(/checkbox thread needs 2 conditions/);
    });

    it("configured parameters set each option", () => {
        const [size, length, washer] = studio().configuredParameters() as [Json, Json, Json];
        expect(washer.values.map((value: Json) => value.booleanValue)).toEqual([false, true]);
        expect(washer.values[1].value).toEqual({ btType: "BTMParameterBoolean-144", parameterId: "", value: true });
        expect(size.configurationParameterId).toBe("size");
        expect(size.values[1].enumValue).toBe("B");
        expect(size.values[1].value).toEqual({
            btType: "BTMParameterEnum-145",
            parameterId: "",
            namespace: "",
            enumName: "Size",
            value: "B"
        });
        expect(length.values[0].value).toEqual({ btType: "BTMParameterQuantity-147", parameterId: "", expression: "1 in" });
    });

    it("a variable is an integer typed in, which the feature's parameter reads", () => {
        const teeth = I("teeth", "Teeth", "teeth", [], { kind: "variable", min: 10, max: 500, default: "60" });
        const belt = new ConfiguredStudio({ name: "belt", feature: "belt", inputs: [studio().inputs[0]!, teeth] });
        expect(belt.configurationBody().configurationParameters[1]).toEqual({
            btType: "BTMConfigurationParameterQuantity-1826",
            parameterId: "teeth",
            parameterName: "Teeth",
            quantityType: "INTEGER",
            rangeAndDefault: { btType: "BTQuantityRange-181", units: "", minValue: 10, maxValue: 500, defaultValue: 60 }
        });
        expect((belt.configuredParameters() as Json[])[1]).toEqual({
            btType: "BTMParameterQuantity-147",
            parameterId: "teeth",
            expression: "#teeth"
        });
        expect(belt.combinations()).toEqual([{ size: "A" }, { size: "B" }]);
        expect(belt.defaults()).toEqual({ size: "A", teeth: "60" });
        expect([teeth.takes("10"), teeth.takes("500"), teeth.takes("501"), teeth.takes("1.5")]).toEqual([true, true, false, false]);
        expect(() => I("teeth", "Teeth", "teeth", [], { kind: "variable", min: 10, max: 500, default: "5" })).toThrow(/default/);
        expect(() => I("teeth", "Teeth", "teeth", [O("A", "A", "A")], { kind: "variable", min: 1, max: 2, default: "1" })).toThrow(
            /no options/
        );
    });

    it("text is typed in, which an isAnything parameter reads", () => {
        const color = I("color", "Color", "color", [], { kind: "text", default: "4DD188" });
        const belt = new ConfiguredStudio({ name: "belt", feature: "belt", inputs: [studio().inputs[0]!, color] });
        expect(belt.configurationBody().configurationParameters[1]).toEqual({
            btType: "BTMConfigurationParameterString-872",
            parameterId: "color",
            parameterName: "Color",
            defaultValue: "4DD188"
        });
        expect((belt.configuredParameters() as Json[])[1]).toEqual({
            btType: "BTMParameterQuantity-147",
            parameterId: "color",
            expression: "#color"
        });
        expect(belt.combinations()).toEqual([{ size: "A" }, { size: "B" }]);
        expect((belt.defaultParameters() as Json[])[1]).toEqual({
            btType: "BTMParameterQuantity-147",
            parameterId: "color",
            expression: '"4DD188"'
        });
        expect(color.takes("anything")).toBe(true);
        expect(() => I("color", "Color", "color", [], { kind: "text" })).toThrow(/default/);
    });

    it("a quantity is a length or angle typed in, in any unit, held in its own", () => {
        const bore = I("bore", "Bore", "bore", [], { kind: "quantity", unit: "in", min: 0.1, max: 2, default: "0.375 in" });
        const angle = I("angle", "Angle", "angle", [], { kind: "quantity", unit: "deg", min: 0, max: 60, default: "25 deg" });
        const pulley = new ConfiguredStudio({ name: "pulley", feature: "pulley", inputs: [bore, angle] });
        const [length, degrees] = pulley.configurationBody().configurationParameters as [Json, Json];
        expect([length.btType, length.quantityType, length.rangeAndDefault]).toEqual([
            "BTMConfigurationParameterQuantity-1826",
            "LENGTH",
            { btType: "BTQuantityRange-181", units: "inch", minValue: 0.1, maxValue: 2, defaultValue: 0.375 }
        ]);
        expect([degrees.quantityType, degrees.rangeAndDefault.units]).toEqual(["ANGLE", "degree"]);
        expect(pulley.configuredParameters()[0]).toEqual({ btType: "BTMParameterQuantity-147", parameterId: "bore", expression: "#bore" });
        // Its ends are in range in any unit
        expect(["0.1 in", "50.8 mm", ".5 in", "50.9 mm", "0.5", "30 deg", "1 + 1 in"].map((value) => bore.takes(value))).toEqual([
            true,
            true,
            true,
            false,
            false,
            false,
            false
        ]);
        expect([bore.spelled("12.7 mm"), bore.spelled("0.50 inch")]).toEqual(["0.5 in", "0.5 in"]);
        expect(() => bore.replace({ default: "3 in" })).toThrow(/a length from 0.1 in to 2 in/);
        expect(() => bore.replace({ unit: undefined })).toThrow(/unit/);
    });

    it("a typed input shows by one condition, which can name a checkbox", () => {
        const flanged = I("flanged", "Flanged", "flanged", [], { kind: "boolean", default: "true" });
        const width = I("width", "Flange width", "width", [], {
            kind: "quantity",
            unit: "mm",
            min: 0,
            max: 5,
            default: "1 mm",
            shownWhen: [{ flanged: "true" }]
        });
        const pulley = new ConfiguredStudio({ name: "pulley", feature: "pulley", inputs: [flanged, width] });
        // A checkbox's state stands alone in the AND, as Onshape's UI writes it
        expect(pulley.configurationBody().configurationParameters[1].visibilityCondition).toEqual(logical("AND", equal("flanged", "true")));
        expect(pulley.problems()).toEqual([]);
        expect(pulley.combinations()).toEqual([{ flanged: "false" }, { flanged: "true" }]);
        expect(() => new ConfiguredStudio({ name: "p", feature: "p", inputs: [flanged, width.replace({ shownWhen: [{ flanged: "yes" }] })] })).toThrow(
            /unknown flanged=yes/
        );
        const either = width.replace({ shownWhen: [{ size: "A", flanged: "true" }, { size: "B", flanged: "false" }] });
        expect(() => new ConfiguredStudio({ name: "p", feature: "p", inputs: [studio().inputs[0]!, flanged, either] })).toThrow(
            /typed input width needs 2 conditions/
        );
    });

    it("combinations are what the configuration shows", () => {
        // L1 shows with any size, L2 only with B, L3 with either
        expect(studio().combinations()).toEqual([
            { size: "A", length: "L1", washer: "false" },
            { size: "A", length: "L1", washer: "true" },
            { size: "A", length: "L3", washer: "false" },
            { size: "A", length: "L3", washer: "true" },
            { size: "B", length: "L1", washer: "false" },
            { size: "B", length: "L1", washer: "true" },
            { size: "B", length: "L2", washer: "false" },
            { size: "B", length: "L2", washer: "true" },
            { size: "B", length: "L3", washer: "false" },
            { size: "B", length: "L3", washer: "true" }
        ]);
    });

    it("a hidden input is left out of combinations", () => {
        expect(finished().combinations()).toEqual([{ size: "A" }, { size: "B", finish: "BLACK" }, { size: "B", finish: "ZINC" }]);
    });

    it("a hidden list folds its visibility into its options", () => {
        const finish = finished().configurationBody().configurationParameters[1];
        expect("visibilityCondition" in finish).toBe(false);
        expect(finish.enumOptionVisibilityConditions.visibilityConditions).toEqual([
            {
                btType: "BTEnumOptionVisibilityForList-1613",
                controlledOptions: ["BLACK", "ZINC"],
                condition: logical("AND", logical("OR", equal("size", "B")))
            }
        ]);
    });

    it("an input is named only where it shows", () => {
        const length = (shownWhen: Combinations) =>
            I("length", "Length", "length", [O("L", "L", "1 in"), O("M", "M", "2 in", shownWhen)], { kind: "length" });
        // Finish shows only with size B
        expect(() => S([...finished().inputs, length([{ finish: "BLACK" }])])).toThrow(/finish=BLACK, which isn't shown there/);
        expect(() => S([...finished().inputs, length([{ size: "A", finish: "ZINC" }])])).toThrow(
            /finish=ZINC, which isn't shown there/
        );
        const shown = S([...finished().inputs, length([{ size: "A" }, { size: "B", finish: "ZINC" }])]);
        expect(shown.combinations()).toContainEqual({ size: "A", length: "M" });
        expect(shown.combinations()).not.toContainEqual({ size: "B", finish: "BLACK", length: "M" });
    });

    it("an input of one option is fixed and left out of the configuration", () => {
        const nut = fixed();
        expect(nut.configuredInputs().map((input) => input.id)).toEqual(["size"]);
        expect(nut.configurationBody().configurationParameters.map((parameter: Json) => parameter.parameterId)).toEqual(["size"]);
        expect(nut.configuredParameters().map((parameter) => parameter.parameterId)).toEqual(["size"]);
        // Set where the feature's inserted
        expect(nut.defaultParameters()[0]!.value).toBe("M");
        expect(nut.combinations()).toEqual([{ size: "A" }, { size: "B" }]);
        expect(nut.defaults()).toEqual({ size: "A" });
    });

    it("nothing shows by a fixed input", () => {
        expect(() => I("vendor", "Vendor", "vendor", [O("M", "M", "M", [{ size: "A" }])], { enumName: "Vendor" })).toThrow(
            /fixed, and shown nowhere/
        );
        const length = I("length", "Length", "length", [O("L", "L", "1 in"), O("M", "M", "2 in", [{ vendor: "M" }])], {
            kind: "length"
        });
        expect(() => S([...fixed().inputs, length])).toThrow(/shows by vendor, which is fixed/);
    });

    it("a lookup table shows an input only where more than one option is made", () => {
        const vendor = TABLE.input(enumInput("vendor", "A B C"));
        const size = TABLE.input(enumInput("size", "S1 S2"));
        const finish = TABLE.input(enumInput("finish", "BLACK ZINC"));
        // C isn't made at all; B makes one size, and A one finish in S2
        expect(vendor.options.map((option) => [option.id, option.shownWhen])).toEqual([
            ["A", undefined],
            ["B", undefined]
        ]);
        expect(size.options.map((option) => [option.id, option.shownWhen])).toEqual([
            ["S1", [{ vendor: "A" }]],
            ["S2", [{ vendor: "A" }]]
        ]);
        expect(finish.options.map((option) => option.shownWhen)).toEqual([
            [{ vendor: "A", size: "S1" }],
            [{ vendor: "A", size: "S1" }]
        ]);
        // A configuration is the choices shown, and so is each thing made
        expect(TABLE.shown(["B", "S1", "BLACK"])).toEqual({ vendor: "B" });
        expect(TABLE.shown(["A", "S2", "BLACK"])).toEqual({ vendor: "A", size: "S2" });
        expect(TABLE.shown(["A", "S1", "ZINC"])).toEqual({ vendor: "A", size: "S1", finish: "ZINC" });
        // What it hides is locked to what's made
        expect(TABLE.locked(["B", "S1", "BLACK"])).toEqual({ size: "S1", finish: "BLACK" });
        expect(TABLE.locked(["A", "S1", "ZINC"])).toEqual({});
        const table = S([vendor, size, finish]);
        const keys = [
            ["A", "S1", "BLACK"],
            ["A", "S1", "ZINC"],
            ["A", "S2", "BLACK"],
            ["B", "S1", "BLACK"]
        ];
        expect(table.combinations().map(repr).sort()).toEqual(keys.map((key) => repr(TABLE.shown(key))).sort());
    });

    it("a lookup table fixes an input never shown", () => {
        const table = new LookupTable(
            ["vendor", "size"],
            [
                ["M", "S1"],
                ["M", "S2"]
            ]
        );
        const vendor = table.input(enumInput("vendor", "G M", "G"));
        expect(vendor.fixed && vendor.options[0]!.id === "M").toBe(true);
        expect(table.shown(["M", "S2"])).toEqual({ size: "S2" });
    });

    it("a lookup table needs an option for everything made", () => {
        expect(() => TABLE.input(enumInput("vendor", "A"))).toThrow(/no option for \['B'\]/);
        expect(() => TABLE.input(enumInput("size", "S1 S2 S3", "S3"))).toThrow(/default 'S3'/);
    });

    it("the manifest holds the feature, not the configuration", () => {
        const manifest = studio().manifest();
        expect(manifest.feature).toBe(studio().feature);
        // What FRCDesign shows, whatever its tab is named
        expect(manifest.name).toBe("Screw");
        expect("configuration" in manifest).toBe(false);
        expect("inputs" in manifest).toBe(false);
    });

    it("the manifest names a top mate connector only where the studio has one", () => {
        expect("topMateConnector" in studio().manifest()).toBe(false);
        const topped = studio().replace({ mateConnector: "bottom", topMateConnector: "top" });
        expect(topped.manifest()).toEqual({
            name: "Screw",
            feature: topped.feature,
            mateConnector: "bottom",
            topMateConnector: "top"
        });
        expect(Object.keys(topped.manifest())).toEqual(["name", "feature", "mateConnector", "topMateConnector"]);
        const ended = topped.replace({ bottomMateConnector: "end" });
        expect(ended.manifest().bottomMateConnector).toBe("end");
    });

    it("configuredStudios searches nested maps", () => {
        const found = studio();
        expect(configuredStudios({ STUDIOS: { frc: { screw: found } } })).toEqual([found]);
        expect(configuredStudios({ STUDIOS: new Map([["screw", found]]) })).toEqual([found]);
        expect(configuredStudios({})).toEqual([]);
    });

    it("locations are recorded beside the definition", () => {
        const directory = toPosix(fs.mkdtempSync(`${os.tmpdir()}/locations-`));
        try {
            const definition = `${directory}/partTables.ts`;
            expect(readLocations(nodeFiles, definition)).toEqual({});
            writeLocations(definition, { documentId: "doc", elements: { screw: "e1" } });
            expect(fs.existsSync(`${directory}/partTables.studios.json`)).toBe(true);
            expect(fs.readFileSync(`${directory}/partTables.studios.json`, "utf8")).toBe(
                '{\n  "documentId": "doc",\n  "elements": {\n    "screw": "e1"\n  }\n}\n'
            );
            expect(readLocations(nodeFiles, definition)).toEqual({ screw: { documentId: "doc", elementId: "e1" } });
            expect(readBackendLocations(nodeFiles, definition)).toEqual({});

            writeLocations(
                definition,
                { documentId: "doc", elements: { screw: "e1" } },
                { documentId: "back", elements: { screw: "e2" } }
            );
            expect(readLocations(nodeFiles, definition)).toEqual({ screw: { documentId: "doc", elementId: "e1" } });
            expect(readBackendLocations(nodeFiles, definition)).toEqual({ screw: { documentId: "back", elementId: "e2" } });
        } finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    });

    it("build creates the tab, then its configuration, then inserts its feature and configures it", async () => {
        const api = new FakeApi({ Other: [] });
        const built = await build(api, WORKSPACE, studio(), "fs", "fsmv");

        expect([built.elementId, built.created, built.status]).toEqual(["new", true, "OK"]);
        const posts = api.requests.filter(([method]) => method === "POST").map(([, path, body]) => [path, body] as const);
        expect(posts.map(([path]) => path)).toEqual([
            "/partstudios/d/d/w/w",
            "/elements/d/d/w/w/e/new/configuration",
            "/partstudios/d/d/w/w/e/new/features",
            "/partstudios/d/d/w/w/e/new/features/featureid/F"
        ]);
        expect(posts[0]![1]).toEqual({ name: "Screw" });
        const configuration = posts[1]![1];
        expect(configuration.configurationParameters.map((parameter: Json) => parameter.parameterId)).toEqual([
            "size",
            "length",
            "washer"
        ]);
        const inserted = posts[2]![1].feature;
        expect(inserted.featureType).toBe("fastenerScrew");
        expect(inserted.namespace).toBe("efs::mfsmv");
        expect(inserted.parameters.map((parameter: Json) => parameter.btType)).toEqual([
            "BTMParameterEnum-145",
            "BTMParameterQuantity-147",
            "BTMParameterBoolean-144"
        ]);
        // Its enums are defined in its FeatureScript, so their values name its namespace too
        expect([inserted.parameters[0].enumName, inserted.parameters[0].namespace]).toEqual(["Size", "efs::mfsmv"]);
        const configured = posts[3]![1].feature;
        expect(configured.parameters.map((parameter: Json) => parameter.btType)).toEqual(Array(3).fill("BTMParameterConfigured-2222"));
        const size = configured.parameters[0].values[0].value;
        expect([size.enumName, size.namespace]).toEqual(["Size", "efs::mfsmv"]);
    });

    it("build refuses a configuration Onshape renamed", async () => {
        class Renaming extends FakeApi {
            override async post<T = any>(path: string, body: any = ""): Promise<T> {
                if (path.endsWith("/configuration")) {
                    return { configurationParameters: [{ parameterId: "List_abc", enumName: "List_abc_conf" }] } as T;
                }
                return super.post(path, body);
            }
        }
        const run = build(new Renaming({}), WORKSPACE, studio(), "fs", "fsmv");
        await expect(run).rejects.toThrow(ConfigureError);
        await expect(build(new Renaming({}), WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(
            /Onshape stored Screw's configuration inputs as/
        );
    });

    it("build replaces the feature a build inserted before", async () => {
        const feature = {
            featureId: "F1",
            featureType: "fastenerScrew",
            namespace: "efs::mold",
            parameters: [{ btType: "BTMParameterEnum-145", parameterId: "size", value: "A" }]
        };
        const api = new FakeApi({ Screw: [{ featureId: "S", featureType: "newSketch" }, feature] });
        const built = await build(api, WORKSPACE, studio(), "fs", "fsmv");

        expect([built.elementId, built.created]).toEqual(["e0", false]);
        const writes = api.requests.filter(([method]) => method !== "GET").map(([method, path]) => [method, path]);
        // Deleted first: Onshape refuses a configuration which leaves its configured parameters naming options it lacks
        expect(writes).toEqual([
            ["DELETE", "/partstudios/d/d/w/w/e/e0/features/featureid/F1"],
            ["POST", "/elements/d/d/w/w/e/e0/configuration"],
            ["POST", "/partstudios/d/d/w/w/e/e0/features"],
            ["POST", "/partstudios/d/d/w/w/e/e0/features/featureid/F"]
        ]);
        const updates = api.requests.filter(([, path]) => path.endsWith("/featureid/F")).map(([, , body]) => body);
        expect(updates).toHaveLength(1);
        const update = updates[0];
        // The feature list's, read after the insert
        expect(update.sourceMicroversion).toBe("mv6");
        expect(update.feature.namespace).toBe("efs::mfsmv");
        const parameters = update.feature.parameters as Json[];
        expect(parameters.map((parameter) => parameter.parameterId)).toEqual(["size", "length", "washer"]);
        expect(parameters.every((parameter) => parameter.btType === "BTMParameterConfigured-2222")).toBe(true);
    });

    it("build configures the feature it inserted once Onshape lists it", async () => {
        // A feature list read just after the insert may still list the feature deleted before it
        featureListWait.ms = 0;
        const old = { featureId: "F1", featureType: "fastenerScrew", namespace: "efs::mold", parameters: [] };

        class Stale extends FakeApi {
            staleReads = 0;
            afterInsert = 2;

            override async get<T = any>(path: string): Promise<T> {
                if (path.includes("/features") && this.staleReads > 0) {
                    this.staleReads -= 1;
                    this.requests.push(["GET", path, undefined]);
                    return { features: [old], sourceMicroversion: "stale" } as T;
                }
                return super.get(path);
            }

            override async post<T = any>(path: string, body: any = ""): Promise<T> {
                const response = await super.post<T>(path, body);
                if (path.endsWith("/features")) this.staleReads = this.afterInsert;
                return response;
            }
        }

        const api = new Stale({ Screw: [{ ...old }] });
        await build(api, WORKSPACE, studio(), "fs", "fsmv");
        const updates = api.requests
            .map(([, path]) => path)
            .filter((path) => path.includes("/featureid/") && !path.endsWith("F1"));
        expect(updates).toEqual(["/partstudios/d/d/w/w/e/e0/features/featureid/F"]);

        // One that never shows is refused, rather than another feature configured
        const never = new Stale({ Screw: [] });
        never.afterInsert = FEATURE_LIST_READS;
        await expect(build(never, WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(
            /still doesn't show the fastenerScrew just inserted/
        );
    });

    it("build reads the feature list again when it names a feature that's gone", async () => {
        featureListWait.ms = 0;
        const gone = { featureId: "F0", featureType: "fastenerScrew", namespace: "efs::mold", parameters: [] };

        class Stale extends FakeApi {
            constructor(
                features: Json[],
                public staleReads: number
            ) {
                super({ Screw: features });
            }

            override async get<T = any>(path: string): Promise<T> {
                if (path.endsWith("/features") && this.staleReads > 0) {
                    this.staleReads -= 1;
                    return { features: [gone], sourceMicroversion: "stale" } as T;
                }
                return super.get(path);
            }

            override async delete<T = any>(path: string): Promise<T> {
                if (path.endsWith("/F0")) throw new ApiError("Feature not found", 404);
                return super.delete(path);
            }
        }

        // The one it holds now is deleted instead, or none when it holds none
        for (const held of [[{ ...gone, featureId: "F1" }], []]) {
            const api = new Stale(held, 2);
            await build(api, WORKSPACE, studio(), "fs", "fsmv");
            expect(api.tabs.get("e0")![1].map((feature) => feature.featureId)).toEqual(["F"]);
        }

        // One it keeps naming stops the build before it writes anything
        const always = new Stale([], Infinity);
        await expect(build(always, WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(/refused to delete the fastenerScrew/);
        expect(always.requests.filter(([method]) => method === "POST")).toEqual([]);
    });

    it("build configures a feature in the namespaces Onshape stored", async () => {
        // As from a Feature Studio re-exporting another document's: Onshape stores where it's defined
        const stored = "dback::vver::eback::mbackmv";
        const api = new FakeApi({}, "OK", stored);
        await build(api, WORKSPACE, studio(), "fs", "fsmv");

        const [update] = api.requests.filter(([, path]) => path.endsWith("/featureid/F")).map(([, , body]) => body);
        expect(update.feature.namespace).toBe(stored);
        const size = update.feature.parameters[0].values[0].value;
        expect([size.enumName, size.namespace]).toEqual(["Size", stored]);
    });

    it("build finds its tab by id and leaves its name", async () => {
        const api = new FakeApi({ Bolt: [], Other: [] });
        const built = await build(api, WORKSPACE, studio(), "fs", "fsmv", "e0", false);

        expect([built.elementId, built.created, built.tabName]).toEqual(["e0", false, "Bolt"]);
        expect(api.tabs.get("e0")![0]).toBe("Bolt");
        expect(api.requests.filter(([, path]) => path === "/partstudios/d/d/w/w")).toEqual([]);
        expect((await build(new FakeApi({}), WORKSPACE, studio(), "fs", "fsmv")).tabName).toBe("Screw");
    });

    it("build takes a tab by name only when told to", async () => {
        // A recorded tab that's gone falls back to the name
        expect((await build(new FakeApi({ Screw: [] }), WORKSPACE, studio(), "fs", "fsmv", "gone")).elementId).toBe("e0");
        const built = await build(new FakeApi({ Screw: [] }), WORKSPACE, studio(), "fs", "fsmv", "gone", false);
        expect([built.elementId, built.created]).toEqual(["new", true]);
    });

    it("build reports a feature that fails to regenerate", async () => {
        expect((await build(new FakeApi({}, "ERROR"), WORKSPACE, studio(), "fs", "fsmv")).status).toBe("ERROR");
    });

    it("build refuses two tabs or features of its kind", async () => {
        const api = new FakeApi({});
        api.tabs = new Map([
            ["a", ["Screw", []]],
            ["b", ["Screw", []]]
        ]);
        await expect(build(api, WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(/2 Part Studios named Screw/);
        const twice = ["F1", "F2"].map((id) => ({ featureId: id, featureType: "fastenerScrew", parameters: [] }));
        await expect(build(new FakeApi({ Screw: twice }), WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(
            /2 fastenerScrew features/
        );
    });

    it("build says which step Onshape refused", async () => {
        class Refusing extends FakeApi {
            override async post<T = any>(path: string, body: any = ""): Promise<T> {
                if (path.endsWith("/features")) {
                    throw new ApiError("The change would result in the feature list becoming invalid", 409);
                }
                return super.post(path, body);
            }
        }
        await expect(build(new Refusing({}), WORKSPACE, studio(), "fs", "fsmv")).rejects.toThrow(
            /Onshape refused to insert fastenerScrew in Screw: .*feature list/
        );
    });

    it("configuration stages add each input's conditions in turn", () => {
        const stages = configurationStages(studio());
        const full = studio().configurationBody();
        expect(stages[0]![1].configurationParameters).toEqual([]);
        expect(
            (stages[1]![1].configurationParameters as Json[]).every(
                (parameter) => !("visibilityCondition" in parameter) && !("enumOptionVisibilityConditions" in parameter)
            )
        ).toBe(true);
        expect(stages[stages.length - 1]![1]).toEqual(full);
        expect(stages.slice(1).map(([, body]) => body.configurationParameters.length)).toEqual(Array(stages.length - 1).fill(3));
    });

    it("diagnose names the first stage Onshape refuses", async () => {
        class Refusing extends FakeApi {
            override async post<T = any>(path: string, body: any = ""): Promise<T> {
                if (
                    path.endsWith("/configuration") &&
                    (body.configurationParameters as Json[]).some(
                        (parameter) => "enumOptionVisibilityConditions" in parameter || "visibilityCondition" in parameter
                    )
                ) {
                    throw new ApiError("The change would result in the feature list becoming invalid", 409);
                }
                return super.post(path, body);
            }
        }
        const api = new Refusing({ "Screw (TEST)": [{ featureType: "fastenerScrew" }] });
        const diagnosis = await diagnose(api, WORKSPACE, studio(), "Screw (TEST)");
        expect(diagnosis.features).toEqual(["fastenerScrew"]);
        expect(diagnosis.accepted).toEqual(["an empty configuration", "the inputs, with no conditions"]);
        expect(diagnosis.refused?.[1]).toContain("feature list becoming invalid");
        expect(diagnosis.elementId).toBe("new");
    });

    describe("groups", () => {
        const on = [{ boss: "true" }];
        const grouped = (...groups: { name: string; driver?: string; inputs: string[] }[]) =>
            new ConfiguredStudio({
                name: "s",
                feature: "f",
                groups,
                inputs: [
                    I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
                    I("boss", "Boss", "boss", [], { kind: "boolean" }),
                    I("wall", "Wall", "wall", [], { kind: "boolean", shownWhen: on }),
                    I("height", "Height", "height", [], { kind: "boolean" })
                ]
            });

        it("are in the manifest, for the app", () => {
            const groups = [{ name: "Boss", driver: "boss", inputs: ["boss", "wall"] }, { name: "Rest", inputs: ["height"] }];
            expect(grouped(...groups).manifest().groups).toEqual(groups);
            expect("groups" in studio().manifest()).toBe(false);
        });

        it("are refused where the app couldn't show them", () => {
            const refused = (...groups: Parameters<typeof grouped>) => expect(() => grouped(...groups));
            refused({ name: "G", inputs: ["boss", "height"] }).toThrow("group G isn't inputs next to each other, in order");
            refused({ name: "G", inputs: ["wall", "height"] }, { name: "H", inputs: ["height"] }).toThrow("height is in two groups");
            refused({ name: "G", driver: "size", inputs: ["size", "boss"] }).toThrow("group G's driver size isn't a checkbox, first in it");
            refused({ name: "G", driver: "boss", inputs: ["boss", "wall", "height"] }).toThrow("height shows without boss, its group's driver");
            refused({ name: "G", driver: "boss", inputs: ["boss", "wall"] }).toThrow("height is in no group, so it goes before the groups");
        });
    });

    it("problems are none for a studio kept to the rules", () => {
        expect(studio().problems()).toEqual([]);
        expect(finished().problems()).toEqual([]);
        const inputs = [
            ["vendor", "A B"],
            ["size", "S1 S2"],
            ["finish", "BLACK ZINC"]
        ].map(([id, values]) => TABLE.input(enumInput(id!, values!)));
        expect(S(inputs).problems()).toEqual([]);
    });

    it("problems name an input shown with one option", () => {
        const one = S([
            I("size", "Size", "size", [O("A", "A", "A"), O("B", "B", "B")], { enumName: "Size" }),
            I("finish", "Finish", "finish", [O("X", "X", "X"), O("Y", "Y", "Y", [{ size: "B" }])], { enumName: "Finish" })
        ]);
        expect(one.problems()).toEqual(["s: finish shows one option, X, with {'size': 'A'}"]);
    });

    describe("Generic", () => {
        const ids = ["vendor", "size", "finish"];
        const inputsOf = (table: LookupTable) =>
            [
                ["vendor", "GENERIC ACME BOLTCO"],
                ["size", "S1 S2"],
                ["finish", "BLACK ZINC"]
            ].map(([id, values]) => table.input(enumInput(id!, values!)));
        const made = (rows: string[]) => new LookupTable(ids, rows.map((row) => row.split(" ")));
        const problems = (rows: string[]) => S(inputsOf(made(rows))).replace({ made: made(rows) }).genericProblems();

        it("makes everything a vendor does", () => {
            const generic = ["GENERIC S1 BLACK", "GENERIC S2 BLACK"];
            expect(problems([...generic, "ACME S1 BLACK", "BOLTCO S2 BLACK"])).toEqual([]);
            // Generic's one finish is hidden, so its configuration alone wouldn't show it's missing ACME's
            const missing = [...generic, "ACME S1 ZINC", "BOLTCO S1 BLACK"];
            expect(problems(missing)).toEqual(["s: ACME makes {'size': 'S1', 'finish': 'ZINC'}, and Generic doesn't"]);
            expect(S(inputsOf(made(missing))).replace({ made: made(missing) }).problems()).toEqual(problems(missing));
            // Without a Generic vendor there's nothing to check
            expect(problems(["ACME S1 ZINC", "BOLTCO S1 BLACK"])).toEqual([]);
        });

        it("can't be left unchecked", () => {
            const table = made(["GENERIC S1 BLACK", "GENERIC S2 ZINC", "ACME S1 BLACK"]);
            expect(S(inputsOf(table)).genericProblems()).toEqual([
                "s: it has a Generic vendor, so it needs `made`, everything it makes"
            ]);
            const partial = new LookupTable(["vendor", "size"], [["GENERIC", "S1"]]);
            expect(S(inputsOf(made(["GENERIC S1 BLACK", "GENERIC S1 ZINC", "ACME S1 BLACK"]))).replace({ made: partial }).genericProblems()).toEqual([
                "s: `made` leaves out finish"
            ]);
        });

        it("covers a vendor's range with its own", () => {
            const ends = (option: string) => option.slice(1).split("_").map(Number) as [number, number];
            const gaps = (vendor: string) => {
                const rows = ["GENERIC G0_40", "GENERIC G40_80", "GENERIC G120_160", `ACME ${vendor}`].map((row) => row.split(" "));
                const table = new LookupTable(["vendor", "grip"], rows);
                const grips = [...new Set(rows.map((row) => row[1]))].join(" ");
                const inputs = [table.input(enumInput("vendor", "GENERIC ACME")), table.input(enumInput("grip", grips))];
                const studio = S(inputs).replace({ made: { ids: table.ids, rows, range: { id: "grip", ends, tolerance: 5 } } });
                return studio.genericProblems().length;
            };
            expect(["G20_60", "G0_80", "G50_84", "G120_160"].map(gaps)).toEqual([0, 0, 0, 0]);
            // Across the gap in Generic's, and past its longest
            expect(["G60_140", "G90_110", "G130_180"].map(gaps)).toEqual([1, 1, 1]);
        });
    });

    it("a choice still shows with one option where the others were dropped", () => {
        const ids = ["vendor", "size"];
        const table = new LookupTable(ids, [["A", "S1"], ["B", "S1"], ["B", "S2"]], [["A", "S2"]]);
        expect([table.shown(["A", "S1"]), table.locked(["A", "S1"])]).toEqual([{ vendor: "A", size: "S1" }, {}]);
        const studio = S([table.input(enumInput("vendor", "A B")), table.input(enumInput("size", "S1 S2"))]);
        expect([studio.problems(), studio.combinations()]).toEqual([
            [],
            [
                { vendor: "A", size: "S1" },
                { vendor: "B", size: "S1" },
                { vendor: "B", size: "S2" }
            ]
        ]);
    });

    it("problems name a condition Onshape refuses", () => {
        const options = { size: ["A", "B"] };
        expect(conditionProblems(logical("AND", logical("OR", equal("size", "A"))), new Set(["size"]), options)).toEqual([]);
        expect(conditionProblems(logical("OR", equal("size", "A")), new Set(["size"]), options)).toEqual([
            "a condition isn't an AND"
        ]);
        expect(conditionProblems(logical("AND", logical("OR", equal("size", "C"))), new Set(["size"]), options)).toEqual([
            "a condition names size's options ['C'], not each one of its options once"
        ]);
        expect(conditionProblems(logical("AND", logical("OR", equal("size", "A"))), new Set(), options)).toEqual([
            "a condition names size, which isn't a configured input before it"
        ]);
        expect(
            conditionProblems(logical("AND", logical("OR", equal("size", "A"), equal("head", "X"))), new Set(["size"]), options)
        ).toEqual(["an OR isn't of one input's options", "a condition names no input"]);
    });
});
