/**
 * FRCDesign's library planetaries, generated for FRCDesignApp: vendors' gearboxes in full detail, each built by its own
 * function in FeatureScript (`maxPlanetary.fs`), with its cartridges' labels as decals, drawn here (`lib/`).
 *
 * Their low-detail models are the block planetaries, which these sit where. Their motors are the shared choice
 * (`motors/lib/motorInputs.ts`).
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal } from "../../fs/src/cli/decal-art.ts";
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
    max90Gearbox: new ConfiguredStudio({ name: "max90Gearbox", feature: "max90Gearbox", inputs: [], mateConnector: "mateConnector" })
};

const LABELS = RATIOS.map(({ id, name, ratio }) => ({ id, ratio, image: `maxPlanetary${ratio}.png`, decal: new Decal(CARTRIDGES[name]!) }));

const MAX_90_DECAL = new Decal(MAX_90);
const MAX_90_PAGE = "https://www.revrobotics.com/rev-21-2120/";

export const CONTENTS = [
    MaxCartridge,
    new Code(
        "/** Each cartridge's reduction, and its label's size and middle, from the middle of its side. */\n" +
            `export const MAX_CARTRIDGES = {\n${LABELS.map(({ id, ratio, decal }) => `    ${MaxCartridge.get(id)} : { "ratio" : ${ratio}, "label" : ${decal.placement()} }`).join(",\n")}\n};`
    ),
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
    "max90Gearbox.png": MAX_90_DECAL.png
};
