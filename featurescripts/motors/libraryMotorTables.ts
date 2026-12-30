/**
 * FRCDesign's library motors, generated for FRCDesignApp: motors in full detail, each built by its own function in
 * FeatureScript (`krakenX60.fs`), with its logos as decals, drawn here from their outlines (`lib/krakenX60Art.ts`).
 *
 * Each motor has a Part Studio of its own, so FRCDesign lists each by its own name. Its motor is
 * fixed.
 * Their low-detail models are the block motors, whose names and weights these are.
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal, type ArtLayer } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields } from "../../fs/src/cli/part-sets.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { capitalize, jsonDumps } from "../../fs/src/util/text.ts";
import { MOTORS } from "../blockMotors/blockMotorTables.ts";
import { listedPartNumber, productPage } from "../core/lib/pages.ts";
import * as x44 from "./lib/krakenX44Art.ts";
import * as x60 from "./lib/krakenX60Art.ts";

/** Where the X60's art's own axes put the mounting face, along the motor. */
const FACE = 31.44;
const alongMotor = (layers: ArtLayer[], right: 1 | -1) => new Decal(layers, { place: ([x, y]) => [right * x, y - FACE] });
/** Seen from behind, which its axes aren't. */
const fromBehind = (layers: ArtLayer[]) => new Decal(layers, { place: ([x, y]) => [-x, y] });

/** Each motor's decals, by the names its builder knows them by. */
const DECALS: Record<string, Record<string, Decal>> = {
    KRAKEN_X60: {
        logo: alongMotor(x60.LOGO, -1),
        label: alongMotor(x60.LABEL, 1),
        talon: fromBehind(x60.TALON_FX),
        board: fromBehind(x60.BOARD),
        cover: new Decal(x60.COVER)
    },
    KRAKEN_X44: {
        logo: new Decal(x44.LOGO),
        label: new Decal(x44.LABEL),
        talon: new Decal(x44.TALON_FX),
        board: new Decal(x44.BOARD),
        cover: new Decal(x44.COVER)
    }
};

const STORE = "WCP";
const motor = (id: string, studio: string) => {
    const { label: tab, name, vendor, partNumber, mass, boardMass } = MOTORS[id]!;
    const url = productPage(STORE, partNumber);
    return { id, studio, tab, name, vendor, mass, boardMass: boardMass!, listed: { partNumber: listedPartNumber(STORE, partNumber), url } };
};
export const LIBRARY_MOTORS = [motor("KRAKEN_X60", "krakenX60"), motor("KRAKEN_X44", "krakenX44")];
const imageOf = (id: string, decal: string) => `${LIBRARY_MOTORS.find((each) => each.id === id)!.studio}${capitalize(decal)}.png`;

export const LibraryMotor = new Enum("LibraryMotor", LIBRARY_MOTORS.map(({ id }) => id), Object.fromEntries(LIBRARY_MOTORS.map(({ id, tab }) => [id, tab])));

export const STUDIOS = Object.fromEntries(
    LIBRARY_MOTORS.map(({ id, studio, tab }) => [
        studio,
        new ConfiguredStudio({
            name: studio,
            feature: "libraryMotor",
            inputs: [
                new Input({ id: "motor", name: "Motor", parameter: "motor", enumName: LibraryMotor.name, options: [new Option({ id, name: tab, value: id })] }),
                new Input({ id: "powerpoleBoard", name: "Powerpole board", parameter: "powerpoleBoard", kind: "boolean", default: "true" })
            ],
            tab,
            mateConnector: "mateConnector"
        })
    ])
);

// Where each studio was last released: `fs release motors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

const kilograms = (mass: number) => `${number(Number(mass.toFixed(4)))} * kilogram`;

export const CONTENTS = [
    LibraryMotor,
    new Code(
        "/** Each motor's properties. */\n" +
            `export const LIBRARY_MOTORS = {\n${LIBRARY_MOTORS.map(
                ({ id, name, vendor, mass, boardMass, listed }) =>
                    `    ${LibraryMotor.get(id)} : ${fsFields({
                        name: string(name),
                        vendor: string(vendor),
                        partNumber: string(listed.partNumber),
                        ...(listed.url === undefined ? {} : { url: string(listed.url) }),
                        mass: kilograms(mass),
                        boardMass: kilograms(boardMass)
                    })}`
            ).join(",\n")}\n};`
    ),
    ...Object.entries(DECALS).map(
        ([id, decals]) =>
            new Code(
                "/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */\n" +
                    `export const ${id}_DECALS = {\n${Object.entries(decals)
                        .map(([key, decal]) => `    ${string(key)} : ${decal.placement()}`)
                        .join(",\n")}\n};`
            )
    )
];

/** What reads the set outside Onshape: its studios, and the part each makes. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/motors/libraryMotorTables.ts",
        studios: Object.fromEntries(
            LIBRARY_MOTORS.map(({ studio, name, vendor, listed }) => [
                studio,
                { ...STUDIOS[studio]!.manifest(), location: LOCATIONS[studio] ?? null, records: [{ values: {}, name, vendor, ...listed }] }
            ])
        )
    };
}

export const EXPORTS = {
    "motors.gen.json": jsonDumps(manifest(), 2) + "\n",
    ...Object.fromEntries(Object.entries(DECALS).flatMap(([id, decals]) => Object.entries(decals).map(([key, { png }]) => [imageOf(id, key), png])))
};
