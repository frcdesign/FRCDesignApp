import { describe, expect, it } from "vitest";
import {
    type ConfigurationParameter,
    DEFAULT_CONFIGURATION_KEY,
    OptionVisibilityType,
    ParameterType,
    VisibilityType
} from "./contract";
import {
    appliedValues,
    canonicalValue,
    canonicalValues,
    displayedValues,
    findRecord,
    formatValue,
    normalizeSelection,
    onshapeOverrides,
    partStudioInsertOverrides,
    propertySelection,
    toKey,
    toSelection,
    toStoredSelection,
    fillDerivationValues
} from "./selection";
import { QuantityType, Unit } from "./enums";
import { decodeConfiguration } from "./utils";
import {
    boolParam,
    colorParam,
    enumParam,
    quantityParam,
    derivationParam
} from "../../../__test_utils__/configuration-fixtures";

const size = enumParam("size", ["s", "l"]);
const flag = boolParam("flag");
const length = quantityParam("length");
const parameters = [size, flag, length];

/** What every boundary does: whatever arrived, made whole. */
function select(
    values: Record<string, string>,
    params: ConfigurationParameter[] = parameters
) {
    return toSelection(values, params);
}

describe("toSelection", () => {
    it("names every parameter, defaults in their own unit", () => {
        expect(select({ size: "l" })).toEqual({
            size: "l",
            flag: "false",
            length: "1 in"
        });
    });

    it("collapses a quantity to its value in the parameter's unit", () => {
        expect(select({ length: "(2 + 3) in" }).length).toBe("5 in");
        expect(select({ length: "  50.8 mm " }).length).toBe("2 in");
        expect(select({ length: "5" }).length).toBe("5 in");
    });

    it("keeps every digit a repeating value needs", () => {
        expect(select({ length: "1/3 in" }).length).toBe("0.33333333 in");
    });

    it("leaves a value that does not evaluate as it was given", () => {
        expect(select({ length: "2 deg" }).length).toBe("2 deg");
    });

    // So a collapsed selection keeps its thumbnail key and its analytics value.
    it.each([
        ["length", quantityParam("length"), "(2 + 3) in"],
        ["length", quantityParam("length"), "1/3 in"],
        ["length", quantityParam("length"), "1/7 ft"],
        ["length", quantityParam("length"), "0.05715 m"],
        ["length", quantityParam("length"), "3 in + 1 mm"],
        [
            "length",
            quantityParam("length", { unit: Unit.MILLIMETER }),
            "1/3 in"
        ],
        [
            "angle",
            quantityParam("angle", {
                quantityType: QuantityType.ANGLE,
                unit: Unit.DEGREE
            }),
            "100/3 deg"
        ],
        [
            "number",
            quantityParam("count", {
                quantityType: QuantityType.REAL,
                unit: Unit.UNITLESS
            }),
            "1/3 + 2"
        ]
    ])("keeps a %s's canonical value: %s", (_type, parameter, typed) => {
        const collapsed = toSelection({ [parameter.id]: typed }, [parameter])[
            parameter.id
        ];
        expect(canonicalValue(parameter, collapsed)).toBe(
            canonicalValue(parameter, typed)
        );
    });

    it("spells a checkbox the one way Onshape does", () => {
        expect(select({ flag: "TRUE" }).flag).toBe("true");
    });

    it("drops what the parameters do not declare", () => {
        expect(select({ gone: "x" })).not.toHaveProperty("gone");
    });

    it("is unchanged by a second pass", () => {
        const once = select({ size: "l", length: "2 in" });
        expect(select(once)).toEqual(once);
    });
});

describe("colors", () => {
    const color = colorParam("color");
    const withColor = [size, color];

    it("key every spelling of one color alike", () => {
        const keys = ["#c90202", "C90202", "201, 2, 2"].map((value) =>
            toKey(select({ color: value }, withColor), withColor)
        );
        expect(new Set(keys)).toEqual(new Set(["color=C90202"]));
        expect(toKey(select({ color: "#4dd188" }, withColor), withColor)).toBe(
            DEFAULT_CONFIGURATION_KEY
        );
    });

    it("are left at their defaults where properties are looked up", () => {
        const selection = select({ size: "l", color: "C90202" }, withColor);
        expect(propertySelection(selection, withColor)).toEqual({
            size: "l",
            color: "4DD188"
        });
    });
});

describe("toKey", () => {
    it("names only what the selection overrides", () => {
        expect(toKey(select({ size: "l" }), parameters)).toBe("size=l");
    });

    it("is empty for a selection that overrides nothing", () => {
        expect(toKey(select({ size: "s", length: "1 in" }), parameters)).toBe(
            DEFAULT_CONFIGURATION_KEY
        );
    });

    it("keys every spelling of one value alike", () => {
        const keys = ["2in", "2 in", "50.8 mm", "(1 + 1) in"].map((value) =>
            toKey(select({ length: value }), parameters)
        );
        expect(new Set(keys).size).toBe(1);
    });

    it("keys a value equal to the default in another unit as no override", () => {
        expect(toKey(select({ length: "25.4 mm" }), parameters)).toBe(
            DEFAULT_CONFIGURATION_KEY
        );
    });

    // Values the parser reads as equal must key one render, not two.
    it("ignores a difference below the parser's tolerance", () => {
        expect(
            toKey(select({ length: "0.02540000000001 m" }), parameters)
        ).toBe(DEFAULT_CONFIGURATION_KEY);
    });

    it("names parameters in declaration order, not object order", () => {
        const key = toKey(select({ flag: "true", size: "l" }), parameters);
        expect(key).toBe("size=l;flag=true");
    });

    it("drops a parameter the selection hides", () => {
        const hidden = enumParam("hidden", ["x", "y"], {
            condition: { type: VisibilityType.EQUAL, id: "size", value: "s" }
        });
        const params = [size, hidden];
        expect(toKey(select({ size: "l", hidden: "y" }, params), params)).toBe(
            "size=l"
        );
    });

    it("spells an angle in radians", () => {
        const angle = quantityParam("angle", {
            quantityType: QuantityType.ANGLE,
            unit: Unit.DEGREE,
            defaultValue: 0,
            max: 360
        });
        const key = toKey(select({ angle: "180 deg" }, [angle]), [angle]);
        const spelled = decodeConfiguration(key).angle;
        expect(spelled).toMatch(/ rad$/);
        expect(Number.parseFloat(spelled)).toBeCloseTo(Math.PI, 10);
    });
});

describe("onshapeOverrides", () => {
    it("sends a quantity as its value in the parameter's unit", () => {
        expect(
            onshapeOverrides(select({ length: "(2 + 3) in" }), parameters)
        ).toEqual({ length: "5 in" });
    });

    it("leaves out a value that is the default however it is spelled", () => {
        expect(
            onshapeOverrides(select({ length: "25.4 mm" }), parameters)
        ).toEqual({});
    });
});

describe("partStudioInsertOverrides", () => {
    it("sends the overrides when there are any", () => {
        expect(
            partStudioInsertOverrides(select({ size: "l" }), parameters)
        ).toEqual({ size: "l" });
    });

    // Onshape won't insert a Part Studio from an empty configuration
    it("names the first parameter at the defaults", () => {
        expect(partStudioInsertOverrides(select({}), parameters)).toEqual({
            size: "s"
        });
    });
});

describe("appliedValues", () => {
    const params = [
        size,
        {
            ...boolParam("reinforced"),
            condition: {
                type: VisibilityType.EQUAL as const,
                id: "size",
                value: "l"
            }
        }
    ];

    it("leaves out a parameter the selection hides", () => {
        expect(appliedValues(select({ size: "s" }, params), params)).toEqual({
            size: "s"
        });
    });

    it("keeps one the selection shows", () => {
        expect(appliedValues(select({ size: "l" }, params), params)).toEqual({
            size: "l",
            reinforced: "false"
        });
    });

    // Onshape hides it, and refuses a configuration setting it off its default
    it("leaves out a list none of whose options show, and sends no override for it", () => {
        const finish = enumParam("finish", ["stainless", "black"], {
            optionConditions: [
                {
                    type: OptionVisibilityType.LIST,
                    controlledOptions: ["stainless", "black"],
                    condition: {
                        type: VisibilityType.EQUAL,
                        id: "size",
                        value: "l"
                    }
                }
            ]
        });
        const lists = [size, finish];
        const small = select({ size: "s", finish: "black" }, lists);

        expect(appliedValues(small, lists)).toEqual({ size: "s" });
        expect(partStudioInsertOverrides(small, lists)).toEqual({ size: "s" });
        expect(
            partStudioInsertOverrides(
                select({ size: "l", finish: "black" }, lists),
                lists
            )
        ).toEqual({ size: "l", finish: "black" });
    });
});

describe("canonicalValues", () => {
    // Analytics counts these, where one value typed two ways is one value.
    it("spells two expressions of one value alike", () => {
        expect(canonicalValues(select({ length: "5 in" }), parameters)).toEqual(
            canonicalValues(select({ length: "(2 + 3) in" }), parameters)
        );
    });
});

describe("displayedValues", () => {
    const shown = (
        values: Record<string, string>,
        params: ConfigurationParameter[] = parameters
    ) =>
        displayedValues(values, params).map(
            ({ parameter, value, isDefault }) => [
                parameter.id,
                value,
                isDefault
            ]
        );

    it("spells each value for reading, marking what is left at its default", () => {
        expect(shown({ size: "l", length: "(2 + 3) in" })).toEqual([
            ["size", "l", false],
            ["flag", "No", true],
            ["length", "5 in", false]
        ]);
    });

    it("names an enum's option rather than its id", () => {
        const named = {
            ...size,
            options: [
                { id: "s", name: "Small" },
                { id: "l", name: "Large" }
            ]
        };
        expect(shown({ size: "l" }, [named])).toEqual([
            ["size", "Large", false]
        ]);
    });

    it("leaves out a parameter the selection hides", () => {
        const params = [
            size,
            {
                ...boolParam("reinforced"),
                condition: {
                    type: VisibilityType.EQUAL as const,
                    id: "size",
                    value: "l"
                }
            }
        ];
        expect(shown({ size: "s" }, params)).toEqual([["size", "s", true]]);
    });

    it("leaves out a derivation variable", () => {
        expect(shown({}, [size, derivationParam("dv")])).toEqual([
            ["size", "s", true]
        ]);
    });
});

describe("findRecord", () => {
    const own = { values: {} };
    const large = { values: { size: "l" } };
    const largeFlagged = { values: { size: "l", flag: "true" } };
    const records = [own, large, largeFlagged];

    it("picks the record naming the most of the selection", () => {
        expect(findRecord(select({ size: "l", flag: "true" }), records)).toBe(
            largeFlagged
        );
        expect(findRecord(select({ size: "l" }), records)).toBe(large);
    });

    it("matches a record that omits a parameter it hid", () => {
        const b = { values: { size: "l" } };
        expect(findRecord({ size: "l", hidden: "x" }, [own, b])).toBe(b);
    });

    it("falls back to the element's own record", () => {
        expect(findRecord(select({}), records)).toBe(own);
    });
});

describe("formatValue", () => {
    it("reads a quantity evaluated, in the unit its parameter declares", () => {
        expect(formatValue(length, "(1 + 1) in")).toBe("2 in");
        expect(formatValue(length, "0.0508 m")).toBe("2 in");
    });

    it("reads a checkbox as its state rather than as the text it is stored as", () => {
        expect(formatValue(flag, "true")).toBe("Yes");
        expect(formatValue(flag, "false")).toBe("No");
    });

    it("leaves everything else as stored", () => {
        expect(formatValue(size, "l")).toBe("l");
        expect(formatValue(flag, "unset")).toBe("unset");
    });
});

describe("derivation variables", () => {
    const derivation = derivationParam("dv");
    const params: ConfigurationParameter[] = [size, derivation];

    // Unique to each insert by design, so it must not split one render in two.
    it("leaves them out of the key", () => {
        expect(toKey(select({ size: "l", dv: "abc" }, params), params)).toBe(
            "size=l"
        );
    });

    it("fills one still at its default, and keeps one already filled", () => {
        const filled = fillDerivationValues(
            select({ size: "l" }, params),
            params
        );
        expect(filled.dv).not.toBe(derivation.default);
        expect(fillDerivationValues(filled, params)).toEqual(filled);
    });

    it("leaves them out of what is stored", () => {
        expect(toStoredSelection({ size: "l", dv: "abc" }, params)).toEqual({
            size: "l"
        });
    });
});

const NORMALIZE_SIZE: ConfigurationParameter = {
    id: "size",
    name: "Size",
    default: "small",
    type: ParameterType.ENUM,
    options: [
        { id: "small", name: "Small" },
        { id: "large", name: "Large" }
    ],
    optionConditions: []
};

/** Only shown for the large size, so it is hidden by default. */
const NORMALIZE_REINFORCED: ConfigurationParameter = {
    id: "reinforced",
    name: "Reinforced",
    default: "false",
    type: ParameterType.BOOLEAN,
    condition: { type: VisibilityType.EQUAL, id: "size", value: "large" }
};

const NORMALIZE_PARAMS = [NORMALIZE_SIZE, NORMALIZE_REINFORCED];

describe("normalizeSelection", () => {
    it("settles a hidden parameter on its default", () => {
        const selection = toSelection(
            { size: "small", reinforced: "true" },
            NORMALIZE_PARAMS
        );
        expect(normalizeSelection(selection, NORMALIZE_PARAMS).reinforced).toBe(
            "false"
        );
    });

    it("leaves a shown parameter's value alone", () => {
        const selection = toSelection(
            { size: "large", reinforced: "true" },
            NORMALIZE_PARAMS
        );
        expect(normalizeSelection(selection, NORMALIZE_PARAMS).reinforced).toBe(
            "true"
        );
    });

    it("is idempotent, which is what lets the panel stop", () => {
        const once = normalizeSelection(
            toSelection({}, NORMALIZE_PARAMS),
            NORMALIZE_PARAMS
        );
        // Identity: the second pass finds nothing to change.
        expect(normalizeSelection(once, NORMALIZE_PARAMS)).toBe(once);
    });

    it("falls back to a visible option when the selected one is hidden", () => {
        const material: ConfigurationParameter = {
            id: "material",
            name: "Material",
            default: "alu",
            type: ParameterType.ENUM,
            options: [
                { id: "alu", name: "Aluminium" },
                { id: "steel", name: "Steel" }
            ],
            // Steel is only offered on the large size.
            optionConditions: [
                {
                    type: OptionVisibilityType.LIST,
                    controlledOptions: ["steel"],
                    condition: {
                        type: VisibilityType.EQUAL,
                        id: "size",
                        value: "large"
                    }
                },
                {
                    type: OptionVisibilityType.LIST,
                    controlledOptions: ["alu"],
                    condition: { type: VisibilityType.ALWAYS_SHOWN }
                }
            ]
        };
        const params = [NORMALIZE_SIZE, material];
        const selection = toSelection(
            { size: "small", material: "steel" },
            params
        );
        expect(normalizeSelection(selection, params).material).toBe("alu");
    });

    it("settles a chain where one parameter decides the next", () => {
        const bolts: ConfigurationParameter = {
            id: "bolts",
            name: "Bolts",
            default: "2",
            type: ParameterType.ENUM,
            options: [
                { id: "2", name: "Two" },
                { id: "4", name: "Four" }
            ],
            optionConditions: [],
            condition: {
                type: VisibilityType.EQUAL,
                id: "reinforced",
                value: "true"
            }
        };
        const params = [NORMALIZE_SIZE, NORMALIZE_REINFORCED, bolts];
        const selection = toSelection(
            { size: "small", reinforced: "true", bolts: "4" },
            params
        );
        const settled = normalizeSelection(selection, params);
        expect(settled.reinforced).toBe("false");
        expect(settled.bolts).toBe("2");
    });
});
