// The custom pulleys' part sets, FRC's and FTC's: what customPulleyTables.ts lays out, and what each input's extremes
// build. A pulley that can't be made says why, highlights the inputs at fault, and shows bodies.

import { beforeAll, describe, expect, it } from "vitest";
import { FRC, FTC } from "../../../featurescripts/customPulleys/customPulleyTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import type { Combination } from "../../src/cli/configured-studios.ts";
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
        const { primitives, lines } = caught.mesh!.highlights!;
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
        expect(shown({ flanges: "false", bore: "false" })).toEqual(["beltType", "teeth", "width", "profileOffset", "color", "flanges", "bore"]);
        expect(shown({ boreType: "HEX" })).toContain("hexWidth");
        expect(shown({ boreType: "ROUND" })).not.toContain("hexWidth");
        expect(shown({ boreType: "SPLINE_XS" })).not.toContain("boreChamfer");
        expect(shown({})).not.toContain("frontBossWall");
        expect(shown({ frontBoss: "true" })).toEqual(expect.arrayContaining(["frontBossWall", "frontBossHeight"]));
    });

    it("names a record per belt type and bore type, and one with no bore, as the feature names its part", () => {
        expect(FRC.records.customPulley).toHaveLength(18);
        expect(FTC.records.customPulley).toHaveLength(12);
        const { customPulley } = FRC.studios;
        const { beltType, boreType } = customPulley!.defaults();
        expect(FRC.records.customPulley!.find(({ values }) => values.beltType === beltType && values.boreType === boreType)!.name).toBe(
            "5mm HTD Pulley, hex bore (Custom)"
        );
        expect(evaluator.eval("pulleyName(BeltType._5_MM_HTD, 24, 0.375 * inch, PulleyBore.HEX)", "customPulleys/customPulley.fs")).toBe(
            "24T 5mm HTD Pulley, 9.53 mm wide, hex bore (Custom)"
        );
        expect(FRC.records.customPulley!.find(({ values }) => values.bore === "false")!.name).toBe("5mm HTD Pulley (Custom)");
        expect(evaluator.eval("pulleyName(BeltType._5_MM_HTD, 24, 0.375 * inch, undefined)", "customPulleys/customPulley.fs")).toBe(
            "24T 5mm HTD Pulley, 9.53 mm wide (Custom)"
        );
    });
});

describe("custom pulleys that can't be made", () => {
    it.each<[string, Combination, string, string[]]>([
        ["a bore bigger than the pulley", { hexWidth: "2 in" }, "Bore is bigger than the pulley, shrink it or add teeth.", ["teeth", "hexWidth"]],
        [
            "a bore as far out as the teeth",
            { boreType: "ROUND", boreDiameter: "1.35 in", boreOffset: "0.01 in" },
            "Bore cuts into the teeth, shrink it or add teeth.",
            ["teeth", "boreDiameter", "boreOffset"]
        ],
        ["a spline too big for its teeth", { boreType: "MAX_SPLINE" }, "Bore cuts into the teeth, shrink it or add teeth.", ["teeth", "boreType"]],
        ["a spline offset too far", { boreType: "SPLINE_XS", boreOffset: "0.05 in" }, "Bore offset is too large for this spline.", ["boreOffset"]],
        [
            "a flange leaning past its width",
            { flangeAngle: "60 deg" },
            "Flanges are too narrow for their angle, widen them or reduce it.",
            ["flangeHeight", "flangeWidth", "flangeAngle"]
        ],
        ["a chamfer past a boss's wall", { frontBoss: "true", chamferDistance: "0.125 in" }, "Bore chamfer is too big for the pulley.", ["chamferDistance"]],
        ["chamfers that meet", { width: "0.125 in", chamferDistance: "0.13 in" }, "Bore chamfer is too big for the pulley.", ["chamferDistance"]],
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
    bare: { flanges: "false", bore: "false" }
};

describe.each(["FRC", "FTC"])("%s's inputs' extremes", (catalog) => {
    it.each(Object.entries(DESIGNS))("each builds, or says why and shows it (%s)", (_, design) => {
        const ref = studios[catalog]!;
        const shown = configuration(ref.studio, design);
        for (const input of ref.studio.configuredInputs()) {
            if (shown[input.id] === undefined || input.kind === "text") continue;
            const values =
                input.kind === "boolean"
                    ? ["true", "false"]
                    : input.typed
                      ? [input.min, input.max].map((end) => (input.unit === undefined ? String(end) : `${end} ${input.unit}`))
                      : input.options.map((option) => option.id);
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
