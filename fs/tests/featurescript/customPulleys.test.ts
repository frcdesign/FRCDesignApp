// The custom pulleys' part sets, FRC's and FTC's: what customPulleyTables.ts lays out, and what each input's extremes
// build. A pulley that can't be made says why, highlights the inputs at fault, and shows bodies.

import { beforeAll, describe, expect, it } from "vitest";
import { FRC, FTC } from "../../../featurescripts/customPulleys/customPulleyTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { type Combination, shows } from "../../src/cli/configured-studios.ts";
import { meshPart } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { builtStatus, FeatureError } from "../../src/cli/render-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const TOO_FEW_TEETH = "Too few teeth for this belt type, add teeth.";

let evaluator: Evaluator;
let studios: Record<string, StudioRef>;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = {
        FRC: (await partSetStudios(config, "customPulleys"))[0]!,
        FTC: (await partSetStudios(config, "ftcCustomPulleys"))[0]!
    };
}, 60_000);

/** What a configuration builds: `built`, with any warning, or its feature's error. Anything else it throws is a failure. */
function outcome(ref: StudioRef, choices: Combination): { built: boolean; message?: string; parameters?: string[]; reds?: number; blues?: number } {
    const chosen = configuration(ref.studio, choices);
    try {
        const model = build(evaluator, ref, chosen);
        const status = builtStatus(evaluator, model, ref.studio, chosen);
        expect(model.parts()).toHaveLength(1);
        model.solids.dispose();
        return { built: true, message: status?.message, parameters: status?.parameters };
    } catch (caught) {
        if (!(caught instanceof FeatureError)) throw caught;
        // With too few teeth, there's nothing to show
        const { primitives, lines } = caught.mesh?.highlights ?? { primitives: [], lines: [] };
        const drawn = [...primitives, ...lines].map(({ color }) => color);
        return {
            built: false,
            message: caught.status.message,
            parameters: caught.status.parameters,
            reds: drawn.filter(([red, , blue]) => red > blue).length,
            blues: drawn.filter(([red, , blue]) => blue > red).length
        };
    }
}

describe("custom pulleys' configurations", () => {
    it.each(Object.entries({ FRC, FTC }))("%s's is one Onshape takes", (_, { studios: { customPulley } }) => {
        expect(customPulley!.problems()).toEqual([]);
        expect(customPulley!.tab).toBe("Custom Pulley (Custom)");
    });

    it("shows only the inputs the bore, flanges and bosses use", () => {
        const { customPulley } = FRC.studios;
        const shown = (choices: Combination) => Object.keys(configuration(customPulley!, choices));
        expect(shown({ flanges: "false", bore: "false" })).toEqual(["beltType", "teeth", "beltWidth", "profileOffset", "color", "flanges", "bore"]);
        expect(shown({ beltWidth: "CUSTOM" })).toContain("width");
        expect(shown({ flangeSize: "CUSTOM" })).toEqual(expect.arrayContaining(["flangeHeight", "flangeWidth", "flangeAngle"]));
        expect(shown({ flangeSize: "LARGE" })).not.toContain("flangeWidth");
        expect(shown({ boreType: "HEX_CUSTOM" })).toContain("hexWidth");
        expect(shown({ boreType: "ROUND" })).not.toContain("hexWidth");
        expect(shown({ boreType: "SPLINE_XS" })).not.toContain("entranceChamfer");
        expect(shown({ entranceChamfer: "false" })).not.toContain("chamferDistance");
        expect(shown({ fit: "CUSTOM" })).toContain("fitClearance");
        // A bore whose size is typed in is that size
        for (const boreType of ["ROUND", "HEX_CUSTOM"]) expect(shown({ boreType })).not.toContain("fit");
        expect(shown({})).not.toContain("frontBossWall");
        expect(shown({ frontBoss: "true" })).toEqual(expect.arrayContaining(["frontBossWall", "frontBossHeight"]));
    });

    it("names a record per belt type and bore type, and one with no bore, as the feature names its part", () => {
        expect(FRC.records.customPulley).toHaveLength(24);
        expect(FTC.records.customPulley).toHaveLength(12);
        const { customPulley } = FRC.studios;
        const { beltType, boreType } = customPulley!.defaults();
        expect(FRC.records.customPulley!.find(({ values }) => values.beltType === beltType && values.boreType === boreType)!.name).toBe(
            "5mm HTD Pulley, 3/8 in. hex bore (Custom)"
        );
        expect(evaluator.eval("pulleyName(BeltType._5_MM_HTD, 24, PulleyBore.HEX_3_8_IN)", "customPulleys/customPulley.fs")).toBe(
            "24T 5mm HTD Pulley, 3/8 in. hex bore (Custom)"
        );
        expect(FRC.records.customPulley!.find(({ values }) => values.bore === "false")!.name).toBe("5mm HTD Pulley (Custom)");
        expect(evaluator.eval("pulleyName(BeltType._5_MM_HTD, 24, undefined)", "customPulleys/customPulley.fs")).toBe(
            "24T 5mm HTD Pulley (Custom)"
        );
    });
});

describe("custom pulleys' standard sizes", () => {
    const made = (catalog: "FRC" | "FTC", choices: Combination) => {
        const ref = studios[catalog]!;
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const [min, max] = meshPart(model).bounds;
        const parts = model.parts();
        model.solids.dispose();
        return { parts: parts.length, diameter: max[0] - min[0], width: max[2] - min[2] };
    };

    it.each(["HEX_1_2_IN", "HEX_3_8_IN", "SPLINE_XS", "SPLINE_XL", "MAX_SPLINE"])("a %s bore builds at each standard fit", (boreType) => {
        for (const fit of ["FREE", "CLOSE", "NONE"]) expect(outcome(studios.FRC!, { teeth: "40", boreType, fit }), fit).toEqual({ built: true });
    }, 60_000);

    it("are Robot pulley's, in inches for FRC and millimeters for FTC", () => {
        const pitch = (24 * 5) / Math.PI;
        // 7/16 in. between flanges 1/8 in. wide, reaching 3/32 in. past the pitch line; and 11 mm between 3 mm ones, 2.5 mm past
        const frc = made("FRC", {});
        expect(frc.width * 1000).toBeCloseTo((7 / 16 + 1 / 4) * 25.4, 4);
        expect(frc.diameter * 1000).toBeCloseTo(pitch + (3 / 16) * 25.4, 1);
        const ftc = made("FTC", {});
        expect(ftc.width * 1000).toBeCloseTo(17, 4);
        expect(ftc.diameter * 1000).toBeCloseTo(pitch + 5, 1);
        // RT25's belts come in inches, and FRC's pulleys for them are 5/8 in. between their flanges
        expect(made("FRC", { beltType: "RT25", flanges: "false" }).width * 1000).toBeCloseTo((5 / 8) * 25.4, 4);
    }, 60_000);
});

describe("custom pulleys that can't be made", () => {
    it.each<[string, Combination, string, string[]]>([
        ["a bore bigger than the pulley", { boreType: "HEX_CUSTOM", hexWidth: "2 in" }, "Bore is bigger than the pulley, shrink it or add teeth.", ["teeth", "hexWidth"]],
        [
            "a bore as far out as the teeth",
            { boreType: "ROUND", boreDiameter: "1.35 in" },
            "Bore cuts into the teeth, shrink it or add teeth.",
            ["teeth", "boreDiameter"]
        ],
        ["a spline too big for its teeth", { boreType: "MAX_SPLINE" }, "Bore cuts into the teeth, shrink it or add teeth.", ["teeth", "boreType"]],
        [
            "a hex whose clearance reaches the teeth",
            { teeth: "11", fit: "CUSTOM", fitClearance: "0.1 in" },
            "Bore cuts into the teeth, shrink it or add teeth.",
            ["teeth", "boreType", "fitClearance"]
        ],
        [
            "a spline with too much clearance",
            { boreType: "SPLINE_XS", fit: "CUSTOM", fitClearance: "0.05 in" },
            "Clearance is too large for this spline.",
            ["fitClearance"]
        ],
        [
            "a flange leaning past its width",
            { flangeSize: "CUSTOM", flangeAngle: "60 deg" },
            "Flanges are too narrow for their angle, widen them or reduce it.",
            ["flangeHeight", "flangeWidth", "flangeAngle"]
        ],
        ["a chamfer past a boss's wall", { frontBoss: "true", chamferDistance: "0.125 in" }, "Bore chamfer is too big for the pulley.", ["chamferDistance"]],
        ["chamfers that meet", { beltWidth: "CUSTOM", width: "0.125 in", chamferDistance: "0.2 in" }, "Bore chamfer is too big for the pulley.", ["chamferDistance"]],
        [
            "teeth offset closed",
            { beltType: "RT25", profileOffset: "-0.03 in" },
            "Profile offset is too large for this belt type's teeth.",
            ["profileOffset"]
        ]
    ])("%s", (_, choices, message, parameters) => {
        const result = outcome(studios.FRC!, choices);
        expect(result).toMatchObject({ built: false, message, parameters });
        expect(result.reds).toBeGreaterThan(0);
        expect(result.blues).toBeGreaterThan(0);
    }, 60_000);

    it("too few teeth has nothing to show", () => {
        expect(outcome(studios.FRC!, { teeth: "8" })).toEqual({ built: false, message: TOO_FEW_TEETH, parameters: ["teeth"], reds: 0, blues: 0 });
    }, 60_000);

    it("shows the pulley over a bore it's inside, and under one inside it", () => {
        const top = (boreDiameter: string) => {
            try {
                build(evaluator, studios.FRC!, configuration(studios.FRC!.studio, { boreType: "ROUND", boreDiameter }));
            } catch (caught) {
                const [red, , blue] = (caught as FeatureError).mesh!.highlights!.primitives.at(-1)!.color;
                return red > blue ? "bore" : "pulley";
            }
            return undefined;
        };
        expect(top("3 in")).toBe("pulley");
        expect(top("1.35 in")).toBe("bore");
    }, 60_000);

    it("an unknown color shows the pulley", () => {
        const result = outcome(studios.FRC!, { color: "puce" });
        expect(result).toMatchObject({ built: false, message: "Unknown color, enter a hex code like 4DD188.", parameters: ["color"] });
        expect(result.blues).toBeGreaterThan(0);
    }, 60_000);

    it("a thin wall under the teeth is made, with a warning", () => {
        const result = outcome(studios.FRC!, { boreType: "ROUND", boreDiameter: "1.25 in" });
        expect(result).toEqual({ built: true, message: "Bore leaves a thin wall under the teeth.", parameters: ["teeth", "boreDiameter"] });
    }, 60_000);
});

// Each input at each end of its range, and each option and checkbox, over designs which show them all
const DESIGNS: Record<string, Combination> = {
    default: {},
    bossed: { frontBoss: "true", backBoss: "true" },
    small: { teeth: "12" },
    custom: { beltWidth: "CUSTOM", flangeSize: "CUSTOM", boreType: "HEX_CUSTOM" },
    bare: { flanges: "false", bore: "false" }
};

describe("inputs' extremes", () => {
    it.each([
        ...Object.keys(DESIGNS).map((name) => ["FRC", name] as const),
        // One feature makes both, so FTC's need only the designs showing its own belts, bores and units
        ["FTC", "default"] as const,
        ["FTC", "custom"] as const
    ])("%s's each build, or say why and show it (%s)", (catalog, name) => {
        const design = DESIGNS[name]!;
        const ref = studios[catalog]!;
        const shown = configuration(ref.studio, design);
        for (const input of ref.studio.configuredInputs()) {
            if (shown[input.id] === undefined || input.kind === "text") continue;
            const values =
                input.kind === "boolean"
                    ? ["true", "false"]
                    : input.typed
                      ? [input.min, input.max].map((end) => (input.unit === undefined ? String(end) : `${end} ${input.unit}`))
                      : input.options.filter((option) => shows(option, shown)).map((option) => option.id);
            for (const value of values) {
                // The most teeth take as long to build as all the rest, so only the default has them
                if (value === shown[input.id] || (input.id === "teeth" && value === String(input.max) && design !== DESIGNS.default)) continue;
                const at = `${input.id}=${value}`;
                const result = outcome(ref, { ...design, [input.id]: value });
                if (result.built) continue;
                expect(result.parameters, at).not.toEqual([]);
                if (result.message !== TOO_FEW_TEETH) expect(result.blues, at).toBeGreaterThan(0);
            }
        }
    }, 300_000);
});
