/**
 * FRCDesign's block planetaries, generated for FRCDesignApp: REV's MAXPlanetary and WCP's PlanetaryX, simplified to
 * their outlines, mounting holes, inputs and outputs. Sizes are measured from FRCDesignLib's block document
 * (blockPlanetaries.md).
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { type Fits, motorInputs, motorsOnCircle } from "../motors/lib/motorInputs.ts";

export const MaxPlanetaryInput = new Enum("MaxPlanetaryInput", ["STANDARD", "VORTEX", "X44_MINION", "MOTOR_775_550"], {
    STANDARD: "Standard",
    VORTEX: "Vortex",
    X44_MINION: "X44 & Minion",
    MOTOR_775_550: "775 & 550"
});
export const MaxPlanetaryStages = new Enum("MaxPlanetaryStages", ["STAGES_1", "STAGES_2", "STAGES_3", "STAGES_4"], {
    STAGES_1: "1",
    STAGES_2: "2",
    STAGES_3: "3",
    STAGES_4: "4"
});
export const MaxPlanetaryOutput = new Enum("MaxPlanetaryOutput", ["HEX_BORE", "MAX_90_DEGREE_GEARBOX"], {
    HEX_BORE: '1/2" Hex Bore',
    MAX_90_DEGREE_GEARBOX: "MAX 90 Degree Gearbox"
});
export const PlanetaryXInput = new Enum("PlanetaryXInput", ["MOTOR", "HEX_MALE", "HEX_FEMALE", "GEARBOX_180_DEGREE"], {
    MOTOR: "Motor",
    HEX_MALE: '1/2" Hex Male',
    HEX_FEMALE: '1/2" Hex Female',
    GEARBOX_180_DEGREE: "180 Degree Gearbox"
});
export const PlanetaryXStages = new Enum("PlanetaryXStages", ["STAGES_1", "STAGES_2", "STAGES_3"], {
    STAGES_1: "1",
    STAGES_2: "2",
    STAGES_3: "3"
});

/** An input kit's block, on top of the stages, in inches. */
export interface InputKit {
    height: number;
    // The circle on its motor face
    boreDiameter: number;
    // Mounting holes in its sides
    sideHoles: boolean;
    // A plate on the block for the motor: a rectangle with its corners cut off along both edges
    adapter?: { width: number; length: number; cornerWidth: number; cornerLength: number; height: number };
}

export const INPUT_KITS: Record<string, InputKit> = {
    STANDARD: { height: 0.75, boreDiameter: 0.75, sideHoles: true },
    VORTEX: { height: 0.2756, boreDiameter: 1.125, sideHoles: false },
    X44_MINION: {
        height: 0.75,
        boreDiameter: 0.75,
        sideHoles: true,
        adapter: { width: 2.1568, length: 2, cornerWidth: 0.3711, cornerLength: 0.53, height: 0.375 }
    },
    MOTOR_775_550: {
        height: 0.75,
        boreDiameter: 0.75,
        sideHoles: true,
        adapter: { width: 1.5748, length: 1.5748, cornerWidth: 0, cornerLength: 0, height: 0.1181 }
    }
};

export const MOUNT_MATE_CONNECTOR = "mateConnector";

function listInput(id: string, name: string, enumeration: Enum, defaultValue: string): Input {
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue });
}

const TWO_INCH = motorsOnCircle(2);

/** What's bolted to each option of `input`. */
const motorOn = (input: string, fits: Fits) => motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: ["NONE", ...new Set(Object.values(fits).flat())], on: { input, fits } });

export const STUDIOS = {
    maxPlanetary: new ConfiguredStudio({
        name: "maxPlanetary",
        feature: "blockMaxPlanetary",
        inputs: [
            listInput("inputKit", "Input Kit", MaxPlanetaryInput, "STANDARD"),
            listInput("stages", "Stages", MaxPlanetaryStages, "STAGES_3"),
            listInput("output", "Output", MaxPlanetaryOutput, "HEX_BORE"),
            ...motorOn("inputKit", { STANDARD: TWO_INCH, VORTEX: ["NEO_VORTEX"], X44_MINION: ["KRAKEN_X44"], MOTOR_775_550: ["NEO_550"] })
        ],
        tab: "Block MAXPlanetary",
        mateConnector: MOUNT_MATE_CONNECTOR
    }),
    planetaryX: new ConfiguredStudio({
        name: "planetaryX",
        feature: "blockPlanetaryX",
        inputs: [
            listInput("input", "Input", PlanetaryXInput, "MOTOR"),
            listInput("stages", "Stages", PlanetaryXStages, "STAGES_1"),
            ...motorOn("input", { MOTOR: TWO_INCH, GEARBOX_180_DEGREE: TWO_INCH })
        ],
        tab: "Block PlanetaryX",
        mateConnector: MOUNT_MATE_CONNECTOR
    })
};

export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function kitFields(kit: InputKit): string {
    const adapter = kit.adapter;
    const fields = [
        `"height" : ${inch(kit.height)}`,
        `"boreDiameter" : ${inch(kit.boreDiameter)}`,
        `"sideHoles" : ${kit.sideHoles}`,
        ...(adapter
            ? [
                  `"adapter" : { "width" : ${inch(adapter.width)}, "length" : ${inch(adapter.length)}, ` +
                      `"cornerWidth" : ${inch(adapter.cornerWidth)}, "cornerLength" : ${inch(adapter.cornerLength)}, ` +
                      `"height" : ${inch(adapter.height)} }`
              ]
            : [])
    ];
    return `{ ${fields.join(", ")} }`;
}

function map(doc: string, name: string, enumeration: Enum, value: (id: string, index: number) => string): Code {
    const entries = enumeration.values.map((id, index) => `    ${enumeration.get(id)} : ${value(id, index)}`);
    return new Code(`/** ${doc} */\nexport const ${name} = {\n${entries.join(",\n")}\n};`);
}

export const CONTENTS = [
    MaxPlanetaryInput,
    MaxPlanetaryStages,
    MaxPlanetaryOutput,
    PlanetaryXInput,
    PlanetaryXStages,
    map("Each MAXPlanetary input kit's sizes.", "MAX_INPUT_KITS", MaxPlanetaryInput, (id) => kitFields(INPUT_KITS[id]!)),
    map("How many stages each option is.", "MAX_STAGE_COUNTS", MaxPlanetaryStages, (_, index) => String(index + 1)),
    map("How many stages each option is.", "PX_STAGE_COUNTS", PlanetaryXStages, (_, index) => String(index + 1))
];

/** The part set's manifest: its studios, and where each was last released. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockPlanetaries/blockPlanetaryTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }])
        )
    };
}

export const EXPORTS = { "blockPlanetaries.gen.json": jsonDumps(manifest(), 2) + "\n" };
