import { describe, expect, it } from "vitest";
import {
    boolParam,
    derivationParam,
    enumParam,
    quantityParam,
    stringParam
} from "../../../__test_utils__/configuration-fixtures";
import type {
    ConfigurationParameter,
    PartialSelection,
    SearchRecord
} from "../configurations/contract";
import { toKey, toSelection } from "../configurations/selection";
import type { InsertableConfiguration } from "../configurations/stored-selections";
import { matchSelection } from "./match";

/** A part, and the part number each of its configurations has. */
function part(
    parameters: ConfigurationParameter[],
    partNumbers: [PartialSelection, string][] = []
): InsertableConfiguration {
    return {
        parameters,
        records: partNumbers.map(
            ([values, partNumber]): SearchRecord => ({
                values,
                partNumber,
                configurationKey: toKey(
                    toSelection(values, parameters),
                    parameters
                )
            })
        )
    };
}

const BOLT = part(
    [enumParam("length", ["half", "one"])],
    [
        [{ length: "half" }, "WCP-0250"],
        [{ length: "one" }, "WCP-0254"]
    ]
);

describe("matchSelection", () => {
    it("finds the configuration with the same part number, however it's spelled", () => {
        const screw = part(
            [
                enumParam("vendor", ["mcm", "wcp"]),
                enumParam("size", ["s8", "s10"])
            ],
            [
                [{ vendor: "mcm", size: "s10" }, "91251A345"],
                [{ vendor: "wcp", size: "s10" }, " wcp-0254"]
            ]
        );

        expect(matchSelection({ length: "one" }, BOLT, screw)).toEqual({
            vendor: "wcp",
            size: "s10"
        });
    });

    it("matches nothing when two configurations share the part number", () => {
        const screw = part(
            [enumParam("head", ["button", "cap"])],
            [
                [{ head: "button" }, "WCP-0254"],
                [{ head: "cap" }, "WCP-0254"]
            ]
        );

        expect(matchSelection({ length: "one" }, BOLT, screw)).toBeUndefined();
    });

    it("keeps a typed length beside the part number, and refuses to lose one", () => {
        const tube = part(
            [enumParam("wall", ["thin", "thick"]), quantityParam("length")],
            [[{ wall: "thick" }, "TUBE-2"]]
        );
        const saved = { wall: "thick", length: "7 in" };
        const kinds = enumParam("kind", ["angle", "tube"]);
        const numbers: [PartialSelection, string][] = [
            [{ kind: "tube" }, "TUBE-2"]
        ];

        expect(
            matchSelection(
                saved,
                tube,
                part([kinds, quantityParam("length")], numbers)
            )
        ).toEqual({ kind: "tube", length: "7 in" });
        expect(
            matchSelection(saved, tube, part([kinds], numbers))
        ).toBeUndefined();
        // Left at its default, the length was never chosen.
        expect(
            matchSelection({ wall: "thick" }, tube, part([kinds], numbers))
        ).toEqual({ kind: "tube" });
    });

    it("carries every value when the parameters are the same, filling in new ones", () => {
        const replaced = part([
            enumParam("size", ["s", "m"]),
            quantityParam("length"),
            boolParam("tapped")
        ]);
        const replacement = part([
            enumParam("size", ["m", "s"]),
            quantityParam("length"),
            boolParam("tapped"),
            enumParam("finish", ["black", "zinc"])
        ]);

        expect(
            matchSelection(
                { size: "s", length: "3 in", tapped: "true" },
                replaced,
                replacement
            )
        ).toEqual({
            size: "s",
            length: "3 in",
            tapped: "true",
            finish: "black"
        });
    });

    it.each([
        [
            "an option it doesn't have",
            enumParam("a", ["x"]),
            enumParam("a", ["y"])
        ],
        [
            "a value out of its range",
            quantityParam("a"),
            quantityParam("a", { min: 2 })
        ],
        ["a parameter of another type", stringParam("a"), boolParam("a")],
        [
            "a parameter it doesn't have",
            enumParam("a", ["x"]),
            enumParam("b", ["x"])
        ]
    ])("matches nothing over %s", (_, from, to) => {
        expect(matchSelection({}, part([from]), part([to]))).toBeUndefined();
    });

    it("moves a part with nothing to configure only to another", () => {
        expect(matchSelection(undefined, part([]), part([]))).toEqual({});
        expect(
            matchSelection(undefined, part([]), part([boolParam("a")]))
        ).toBeUndefined();
    });

    it("ignores a derivation variable, which says nothing about the part", () => {
        const size = enumParam("size", ["s", "m"]);
        expect(
            matchSelection(
                { size: "m", unique: "abc" },
                part([size, derivationParam("unique")]),
                part([size])
            )
        ).toEqual({ size: "m" });
    });
});
