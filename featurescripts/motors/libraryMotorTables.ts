/**
 * FRCDesign's library motors, generated for FRCDesignApp: motors in full detail, each built by its own function in
 * FeatureScript (`krakenMotor.fs`), with its logos as decals, drawn here from their outlines (`lib/krakenArt.ts`).
 *
 * Each motor has a Part Studio of its own, so FRCDesign lists each by its own name. Its one input, the motor, is fixed.
 * Their low-detail models are the block motors, whose names and weights these are.
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal, type ArtLayer } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields } from "../../fs/src/cli/part-sets.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { MOTORS } from "../blockMotors/blockMotorTables.ts";
import { listedPartNumber, productPage } from "../core/lib/pages.ts";
import { BOARD, LABEL, LOGO, TALON_FX } from "./lib/krakenArt.ts";

/** Where the art's own axes put the mounting face, along the motor. */
const FACE = 31.75;
const alongMotor = (layers: ArtLayer[], right: 1 | -1) => new Decal(layers, { place: ([x, y]) => [right * x, y - FACE] });
/** Seen from behind, which its axes aren't. */
const fromBehind = (layers: ArtLayer[]) => new Decal(layers, { place: ([x, y]) => [-x, y] });

const DECALS: Record<string, { file: string; decal: Decal }> = {
    logo: { file: "krakenX60Logo.png", decal: alongMotor(LOGO, -1) },
    label: { file: "krakenX60Label.png", decal: alongMotor(LABEL, 1) },
    talonFx: { file: "talonFx.png", decal: fromBehind(TALON_FX) },
    powerpoleBoard: { file: "krakenPowerpoleBoard.png", decal: fromBehind(BOARD) }
};

const { name, vendor, partNumber, mass, boardMass } = MOTORS.KRAKEN_X60!;
const KRAKEN = { id: "KRAKEN_X60", studio: "krakenX60", tab: "Kraken X60", name, vendor, partNumber, mass: mass + boardMass! };
const STORE = "WCP";

export const LibraryMotor = new Enum("LibraryMotor", [KRAKEN.id], { [KRAKEN.id]: KRAKEN.tab });

export const STUDIOS = {
    [KRAKEN.studio]: new ConfiguredStudio({
        name: KRAKEN.studio,
        feature: "libraryMotor",
        inputs: [
            new Input({
                id: "motor",
                name: "Motor",
                parameter: "motor",
                enumName: LibraryMotor.name,
                options: [new Option({ id: KRAKEN.id, name: KRAKEN.tab, value: KRAKEN.id })]
            })
        ],
        tab: KRAKEN.tab,
        mateConnector: "mateConnector"
    })
};

// Where each studio was last released: `fs release motors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

const listed = { partNumber: listedPartNumber(STORE, KRAKEN.partNumber), url: productPage(STORE, KRAKEN.partNumber) };

export const CONTENTS = [
    LibraryMotor,
    new Code(
        "/** Each motor's properties. */\n" +
            `export const LIBRARY_MOTORS = {\n    ${LibraryMotor.get(KRAKEN.id)} : ${fsFields({
                name: string(KRAKEN.name),
                vendor: string(KRAKEN.vendor),
                partNumber: string(listed.partNumber),
                ...(listed.url === undefined ? {} : { url: string(listed.url) }),
                mass: `${number(Number(KRAKEN.mass.toFixed(4)))} * kilogram`
            })}\n};`
    ),
    new Code(
        "/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */\n" +
            `export const KRAKEN_DECALS = {\n${Object.entries(DECALS)
                .map(([key, { decal }]) => `    ${string(key)} : ${decal.placement()}`)
                .join(",\n")}\n};`
    )
];

/** What reads the set outside Onshape: its studio, and the part it makes. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/motors/libraryMotorTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: [{ values: {}, name: KRAKEN.name, vendor: KRAKEN.vendor, ...listed }]
                }
            ])
        )
    };
}

export const EXPORTS = {
    "motors.gen.json": jsonDumps(manifest(), 2) + "\n",
    ...Object.fromEntries(Object.values(DECALS).map(({ file, decal }) => [file, decal.png]))
};
