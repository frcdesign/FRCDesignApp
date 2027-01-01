/**
 * FRCDesign's library planetaries, generated for FRCDesignApp: vendors' gearboxes in full detail, each built by its own
 * function in FeatureScript (`maxPlanetary.fs`), with its cartridges' labels as decals, drawn here (`lib/`).
 *
 * Their low-detail models are the block planetaries, which these sit where. Their motors are the shared choice
 * (`motors/lib/motorInputs.ts`).
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal, placed } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { MaxPlanetaryStages } from "../blockPlanetaries/blockPlanetaryTables.ts";
import { motorInputs, motorsOnCircle } from "../motors/lib/motorInputs.ts";
import { MAX_90 } from "./lib/max90Art.ts";
import { CARTRIDGES } from "./lib/maxPlanetaryArt.ts";

const RATIOS = Object.keys(CARTRIDGES).map((name) => ({ id: `RATIO_${name.split(":")[0]!}`, name, ratio: Number(name.split(":")[0]) }));
export const MaxCartridge = new Enum("MaxCartridge", RATIOS.map(({ id }) => id), Object.fromEntries(RATIOS.map(({ id, name }) => [id, name])));

const STAGES = MaxPlanetaryStages.values;
/** From its motor to its output: its highest ratio nearest its motor, where there's least torque. */
const DEFAULT_RATIOS = ["RATIO_5", "RATIO_4", "RATIO_3", "RATIO_3"];
const listOf = (enumeration: Enum) => enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
/** What its input bolts to: any 2 in circle, the Kraken X44 through its own plate, and the NEO 550 by its two screws. */
const MOTORS = ["NONE", ...motorsOnCircle(2), "KRAKEN_X44", "NEO_550"];

const POUND = 0.45359237;
/**
 * The Sport Gearbox's ratios whose size is known, each with how AndyMark's part numbers write it. 16:1's weight is am-3754's,
 * and 4:1's is less an add-on stage's.
 */
const SPORT = [
    { id: "RATIO_4", name: "4:1", code: "004", stages: 1, mass: 0.65 * POUND },
    { id: "RATIO_12", name: "12:1", code: "012", stages: 2, mass: 0.88 * POUND },
    { id: "RATIO_16", name: "16:1", code: "016", stages: 2, mass: 0.88 * POUND },
    { id: "RATIO_20", name: "20:1", code: "020", stages: 2, mass: 0.88 * POUND }
];
export const SportRatio = new Enum("SportRatio", SPORT.map(({ id }) => id), Object.fromEntries(SPORT.map(({ id, name }) => [id, name])));
const SHAFTS = [1, 2, 3].map((length) => ({ id: `IN_${length}`, name: `${length} in`, length }));
export const SportShaft = new Enum("SportShaft", SHAFTS.map(({ id }) => id), Object.fromEntries(SHAFTS.map(({ id, name }) => [id, name])));
/** Those AndyMark's CIM, NEO and Kraken block takes that bolt on a 2 in circle. */
const SPORT_MOTORS = ["NONE", "KRAKEN_X60", "NEO_2_0", "NEO", "CIM"];
const SPORT_PAGE = "https://andymark.com/products/sport-gearbox";

/** REV publishes both their weights, without a motor. `center` is how far its motor is from its output, in millimeters. */
const MAX_180 = [
    { id: "RATIO_1", name: "1:1", center: 76.2, mass: 0.324 },
    { id: "RATIO_2", name: "2:1", center: 68.78, mass: 0.292 }
];
export const Max180Ratio = new Enum("Max180Ratio", MAX_180.map(({ id }) => id), Object.fromEntries(MAX_180.map(({ id, name }) => [id, name])));
/** By its bundles of gears: each motor's teeth, then its output's. */
const THROUGH_BORE = [
    { id: "RATIO_1", name: "1:1", motor: 36, output: 36 },
    { id: "RATIO_2", name: "2:1", motor: 24, output: 48 },
    { id: "RATIO_3", name: "3:1", motor: 18, output: 54 },
    { id: "RATIO_5", name: "5:1", motor: 12, output: 60 },
    { id: "RATIO_6", name: "6:1", motor: 10, output: 60 }
];
export const ThroughBoreRatio = new Enum("ThroughBoreRatio", THROUGH_BORE.map(({ id }) => id), Object.fromEntries(THROUGH_BORE.map(({ id, name }) => [id, name])));
const PLATE_MOTORS = ["NONE", ...motorsOnCircle(2).filter((id) => id !== "NEO_1_0")];

/** Its cartridges, by the ratio each is sold as, with what it really is. */
const ULTRA = [
    { id: "RATIO_3", name: "3:1", ratio: 3, actual: "84 / 29" },
    { id: "RATIO_4", name: "4:1", ratio: 4, actual: "76 / 21" },
    { id: "RATIO_5", name: "5:1", ratio: 5, actual: "68 / 13" }
];
export const UltraCartridge = new Enum("UltraCartridge", ULTRA.map(({ id }) => id), Object.fromEntries(ULTRA.map(({ id, name }) => [id, name])));
export const UltraStages = new Enum("UltraStages", ["STAGES_1", "STAGES_2", "STAGES_3"], { STAGES_1: "1", STAGES_2: "2", STAGES_3: "3" });
/** Its first is nearest its motor. */
const ULTRA_RATIOS = ["RATIO_5", "RATIO_4", "RATIO_3"];

/** What its shaft is, by how REV sells it, and what the 1/2 in one weighs. */
export const UltraOutput = new Enum("UltraOutput", ["HEX_1_2", "HEX_5MM"], { HEX_1_2: '1/2" hex shaft', HEX_5MM: "5 mm hex bore" });

const PLANETARY_X = [3, 4, 5].map((ratio) => ({ id: `RATIO_${ratio}`, name: `${ratio}:1`, ratio }));
export const PlanetaryXRatio = new Enum("PlanetaryXRatio", PLANETARY_X.map(({ id }) => id), Object.fromEntries(PLANETARY_X.map(({ id, name }) => [id, name])));
export const PlanetaryXStageCount = new Enum("PlanetaryXStageCount", ["STAGES_1", "STAGES_2", "STAGES_3"], { STAGES_1: "1", STAGES_2: "2", STAGES_3: "3" });
/** Its first is nearest its motor. */
const PLANETARY_X_DEFAULTS = ["RATIO_5", "RATIO_4", "RATIO_3"];
/** By its input's two circles, 2 in and 1.375 in. */
const PLANETARY_X_MOTORS = [...PLATE_MOTORS, "KRAKEN_X44"];

/** What it turns with: its own face, whose #8 holes are on a 1.5 in circle, or the adapter on it. */
export const CycloidalOutput = new Enum("CycloidalOutput", ["FACE", "ADAPTER"], { FACE: "Face", ADAPTER: "Adapter" });

export const STUDIOS = {
    maxPlanetary: new ConfiguredStudio({
        name: "maxPlanetary",
        feature: "maxPlanetary",
        inputs: [
            new Input({ id: "stages", name: "Stages", parameter: "stages", enumName: MaxPlanetaryStages.name, options: listOf(MaxPlanetaryStages), default: "STAGES_3" }),
            ...STAGES.map(
                (_, i) =>
                    new Input({
                        id: `ratio${i + 1}`,
                        name: `Stage ${i + 1} ratio`,
                        parameter: `ratio${i + 1}`,
                        enumName: MaxCartridge.name,
                        options: listOf(MaxCartridge),
                        default: DEFAULT_RATIOS[i]!,
                        shownWhen: i === 0 ? undefined : STAGES.slice(i).map((stages) => ({ stages }))
                    })
            ),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: MOTORS })
        ],
        tab: "MAXPlanetary",
        mateConnector: "mateConnector"
    }),
    sportGearbox: new ConfiguredStudio({
        name: "sportGearbox",
        feature: "sportGearbox",
        inputs: [
            new Input({ id: "ratio", name: "Ratio", parameter: "ratio", enumName: SportRatio.name, options: listOf(SportRatio), default: "RATIO_16" }),
            new Input({ id: "shaftLength", name: "Shaft length", parameter: "shaftLength", enumName: SportShaft.name, options: listOf(SportShaft), default: "IN_1" }),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: SPORT_MOTORS })
        ],
        mateConnector: "mateConnector"
    }),
    max180Gearbox: new ConfiguredStudio({
        name: "max180Gearbox",
        feature: "max180Gearbox",
        inputs: [
            new Input({ id: "ratio", name: "Ratio", parameter: "ratio", enumName: Max180Ratio.name, options: listOf(Max180Ratio), default: "RATIO_1" }),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: PLATE_MOTORS })
        ],
        mateConnector: "mateConnector"
    }),
    throughBoreGearbox: new ConfiguredStudio({
        name: "throughBoreGearbox",
        feature: "throughBoreGearbox",
        inputs: [
            new Input({ id: "ratio", name: "Ratio", parameter: "ratio", enumName: ThroughBoreRatio.name, options: listOf(ThroughBoreRatio), default: "RATIO_1" }),
            ...motorInputs({ motor: ["motor", "Motors"], wiring: ["wiring", "Wiring"], options: PLATE_MOTORS })
        ],
        mateConnector: "mateConnector"
    }),
    ultraPlanetary: new ConfiguredStudio({
        name: "ultraPlanetary",
        feature: "ultraPlanetary",
        inputs: [
            new Input({ id: "stages", name: "Stages", parameter: "stages", enumName: UltraStages.name, options: listOf(UltraStages), default: "STAGES_2" }),
            ...ULTRA_RATIOS.map(
                (ratio, i) =>
                    new Input({
                        id: `ratio${i + 1}`,
                        name: `Stage ${i + 1} ratio`,
                        parameter: `ratio${i + 1}`,
                        enumName: UltraCartridge.name,
                        options: listOf(UltraCartridge),
                        default: ratio,
                        shownWhen: i === 0 ? undefined : UltraStages.values.slice(i).map((stages) => ({ stages }))
                    })
            ),
            new Input({ id: "output", name: "Output", parameter: "output", enumName: UltraOutput.name, options: listOf(UltraOutput), default: "HEX_1_2" }),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: ["NONE", "NEO_550"] })
        ],
        mateConnector: "mateConnector"
    }),
    planetaryX: new ConfiguredStudio({
        name: "planetaryX",
        feature: "planetaryX",
        inputs: [
            new Input({ id: "stages", name: "Stages", parameter: "stages", enumName: PlanetaryXStageCount.name, options: listOf(PlanetaryXStageCount), default: "STAGES_2" }),
            ...PLANETARY_X_DEFAULTS.map(
                (ratio, i) =>
                    new Input({
                        id: `ratio${i + 1}`,
                        name: `Stage ${i + 1} ratio`,
                        parameter: `ratio${i + 1}`,
                        enumName: PlanetaryXRatio.name,
                        options: listOf(PlanetaryXRatio),
                        default: ratio,
                        shownWhen: i === 0 ? undefined : PlanetaryXStageCount.values.slice(i).map((stages) => ({ stages }))
                    })
            ),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: PLANETARY_X_MOTORS })
        ],
        tab: "PlanetaryX",
        mateConnector: "mateConnector"
    }),
    thriftyCycloidal: new ConfiguredStudio({
        name: "thriftyCycloidal",
        feature: "thriftyCycloidal",
        inputs: [
            new Input({ id: "output", name: "Output", parameter: "output", enumName: CycloidalOutput.name, options: listOf(CycloidalOutput), default: "FACE" }),
            ...motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: ["NONE", "KRAKEN_X60", "KRAKEN_X44"] })
        ],
        mateConnector: "mateConnector"
    }),
    max90Gearbox: new ConfiguredStudio({ name: "max90Gearbox", feature: "max90Gearbox", inputs: [], mateConnector: "mateConnector" })
};

const LABELS = RATIOS.map(({ id, name, ratio }) => ({ id, ratio, image: `maxPlanetary${ratio}.png`, decal: new Decal(CARTRIDGES[name]!) }));

/** The ratio alone from a MAXPlanetary cartridge's label, in the same lettering. */
const ULTRA_LABELS = ULTRA.map(({ id, name, ratio, actual }) => ({
    id,
    ratio,
    actual,
    image: `ultraPlanetary${ratio}.png`,
    decal: new Decal(
        CARTRIDGES[name]!.map((layer) => ({
            color: "#8C8C8C",
            shapes: placed(layer.shapes.filter((shape) => shape.split(/[ |]/).every((point) => Number(point.split(",")[1]) > -200)), 0.8, 0, 0)
        }))
    )
}));

const MAX_90_DECAL = new Decal(MAX_90);
const MAX_90_PAGE = "https://www.revrobotics.com/rev-21-2120/";

export const CONTENTS = [
    MaxCartridge,
    SportRatio,
    SportShaft,
    Max180Ratio,
    ThroughBoreRatio,
    UltraStages,
    UltraCartridge,
    UltraOutput,
    PlanetaryXStageCount,
    PlanetaryXRatio,
    CycloidalOutput,
    new Code(
        "/** Each MAX 180 Degree Gearbox's motor, in millimeters from its output, and its weight without it. */\n" +
            `export const MAX_180_RATIOS = {\n${MAX_180.map(({ id, name, center, mass }) => `    ${Max180Ratio.get(id)} : { "name" : ${string(name)}, "center" : ${center}, "mass" : ${mass} * kilogram }`).join(",\n")}\n};\n` +
            'export const MAX_180_PAGE = "https://www.revrobotics.com/rev-25-2741/";'
    ),
    new Code(
        "/** Each Through Bore Gearbox's teeth. */\n" +
            `export const THROUGH_BORE_RATIOS = {\n${THROUGH_BORE.map(({ id, name, motor, output }) => `    ${ThroughBoreRatio.get(id)} : { "name" : ${string(name)}, "motor" : ${motor}, "output" : ${output} }`).join(",\n")}\n};\n` +
            'export const THROUGH_BORE_MASS = 0.31 * kilogram;\nexport const THROUGH_BORE_PAGE = "https://www.revrobotics.com/rev-21-2099/";'
    ),
    new Code(
        "/** Each Sport Gearbox's ratio, stages and weight, without its motor. */\n" +
            `export const SPORT_RATIOS = {\n${SPORT.map(({ id, name, code, stages, mass }) => `    ${SportRatio.get(id)} : { "name" : ${string(name)}, "code" : ${string(code)}, "stages" : ${stages}, "mass" : ${mass.toFixed(4)} * kilogram }`).join(",\n")}\n};`
    ),
    new Code(`/** How far its shaft stands out, in inches. */\nexport const SPORT_SHAFTS = { ${SHAFTS.map(({ id, length }) => `${SportShaft.get(id)} : ${length}`).join(", ")} };`),
    new Code(`/** What each further inch of its shaft weighs. */\nexport const SPORT_SHAFT_MASS = 0.0272 * kilogram;\nexport const SPORT_PAGE = ${string(SPORT_PAGE)};`),
    new Code(
        "/** Each cartridge's reduction, and its label's size and middle, from the middle of its side. */\n" +
            `export const MAX_CARTRIDGES = {\n${LABELS.map(({ id, ratio, decal }) => `    ${MaxCartridge.get(id)} : { "ratio" : ${ratio}, "label" : ${decal.placement()} }`).join(",\n")}\n};`
    ),
    new Code(
        "/** Each UltraPlanetary cartridge's ratio, as sold and as it is, and its label's size and middle. */\n" +
            `export const ULTRA_CARTRIDGES = {\n${ULTRA_LABELS.map(({ id, ratio, actual, decal }) => `    ${UltraCartridge.get(id)} : { "ratio" : ${ratio}, "actual" : ${actual}, "label" : ${decal.placement()} }`).join(",\n")}\n};\n` +
            "/** What each cartridge weighs, what its output and motor plate do, and what its 1/2 in hex shaft does. */\nexport const ULTRA_CARTRIDGE_MASS = 0.0355 * kilogram;\nexport const ULTRA_MASS = 0.1 * kilogram;\nexport const ULTRA_HEX_MASS = 0.018 * kilogram;\n" +
            'export const ULTRA_PAGE = "https://www.revrobotics.com/frc/motion/ultraplanetary/";'
    ),
    new Code(
        "/** Each PlanetaryX gear set's ratio, and what a stage and the rest weigh. */\n" +
            `export const PLANETARY_X_RATIOS = { ${PLANETARY_X.map(({ id, ratio }) => `${PlanetaryXRatio.get(id)} : ${ratio}`).join(", ")} };\n` +
            "export const PLANETARY_X_STAGE_MASS = 0.31 * pound;\nexport const PLANETARY_X_MASS = 0.57 * pound;\n" +
            'export const PLANETARY_X_PAGE = "https://wcproducts.com/products/wcp-planetaryx";'
    ),
    new Code('/** The Thrifty Cycloidal\'s weight, and what its adapter and motor plate add. */\nexport const CYCLOIDAL_MASS = 0.91 * pound;\nexport const CYCLOIDAL_ADAPTER_MASS = 0.16 * pound;\nexport const CYCLOIDAL_PLATE_MASS = 0.1 * pound;\nexport const CYCLOIDAL_PAGE = "https://www.thethriftybot.com/products/thrifty-cycloidal-gearbox";'),
    new Code(`/** The MAX 90 Degree Gearbox's label, from the middle of its bottom. */\nexport const MAX_90_LABEL = ${MAX_90_DECAL.placement()};\nexport const MAX_90_PAGE = ${string(MAX_90_PAGE)};`)
];

// Where each studio was last released: `fs release planetaries` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

/** What reads the set outside Onshape: its studios. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/planetaries/planetaryTables.ts",
        studios: Object.fromEntries(Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }]))
    };
}

export const EXPORTS = {
    "planetaries.gen.json": jsonDumps(manifest(), 2) + "\n",
    ...Object.fromEntries(LABELS.map(({ image, decal }) => [image, decal.png])),
    ...Object.fromEntries(ULTRA_LABELS.map(({ image, decal }) => [image, decal.png])),
    "max90Gearbox.png": MAX_90_DECAL.png
};
