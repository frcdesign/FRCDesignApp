/**
 * FRCDesign's library motors, generated for FRCDesignApp: motors in full detail, each built by its own function in
 * FeatureScript (`krakenX60.fs`), with its logos as decals, drawn here from their outlines (`lib/krakenX60Art.ts`).
 *
 * Each motor has a Part Studio of its own, so FRCDesign lists each by its own name. Its motor is fixed. Other parts take
 * any of them, as their own choice (`lib/motorInputs.ts`).
 * Their low-detail models are the block motors, whose names and weights these are.
 */

import { ConfiguredStudio, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal, type ArtLayer } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields } from "../../fs/src/cli/part-sets.ts";
import { string } from "../../fs/src/cli/tables.ts";
import { capitalize, jsonDumps } from "../../fs/src/util/text.ts";
import { BlockMotorType, MOTORS } from "../blockMotors/blockMotorTables.ts";
import { listedPartNumber, productPage } from "../core/lib/pages.ts";
import { LibraryMotor, motorInputs, MotorWiring } from "./lib/motorInputs.ts";
import * as falcon from "./lib/falcon500Art.ts";
import * as minion from "./lib/minionArt.ts";
import * as neo from "./lib/neoArt.ts";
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
    },
    // Their sides' run round from their middles, opposite their wires
    NEO: { side: new Decal(neo.NEO_SIDE, { place: ([x, y]) => [x - (30 * 3 * Math.PI) / 4, y] }), back: new Decal(neo.NEO_BACK) },
    NEO_550: { side: new Decal(neo.NEO_550_SIDE, { place: ([x, y]) => [x - 17.5 * Math.PI, y] }) },
    NEO_2_0: { side: new Decal(neo.NEO_2_0_SIDE), plate: new Decal(neo.NEO_2_0_PLATE) },
    NEO_VORTEX: { side: new Decal(neo.NEO_VORTEX_SIDE, { place: ([x, y]) => [x + 7.5, y] }) },
    // Its side's is read with its shaft down, from the middle of its first letters
    MINION: { side: new Decal(minion.SIDE, { place: ([x, y]) => [-x - (91.6 * 19 * Math.PI) / 180, -y] }), back: fromBehind(minion.BACK) },
    // Both of its versions'
    FALCON_500: { talon: new Decal(falcon.TALON_FX), cover: new Decal(falcon.COVER) }
};

/** Those in full detail: each one's Part Studio, and the store its page is on. */
const DETAILED: [id: string, studio: string, store: string][] = [
    ["KRAKEN_X60", "krakenX60", "WCP"],
    ["KRAKEN_X44", "krakenX44", "WCP"],
    ["NEO_VORTEX", "neoVortex", "REV"],
    ["NEO_2_0", "neo20", "REV"],
    ["NEO", "neo", "REV"],
    ["NEO_550", "neo550", "REV"],
    ["FALCON_500_V3", "falcon500V3", "WCP"],
    ["FALCON_500_V1_V2", "falcon500V1V2", "WCP"],
    ["MINION", "minion", "CTRE"],
    ["THRIFTY_PULSAR", "thriftyPulsar", "TTB"],
    ["RS_775", "redLine775", "ANDYMARK"],
    ["CIM", "cim", "ANDYMARK"]
];
export const LIBRARY_MOTORS = DETAILED.map(([id, studio, store]) => {
    const { label: tab, name, vendor, partNumber } = MOTORS[id]!;
    return { id, studio, tab, name, vendor, listed: { partNumber: listedPartNumber(store, partNumber), url: productPage(store, partNumber) } };
});
const imageOf = (id: string, decal: string) => `${LIBRARY_MOTORS.find((each) => each.id === id)?.studio ?? "falcon500"}${capitalize(decal)}.png`;

export const STUDIOS = Object.fromEntries(
    LIBRARY_MOTORS.map(({ id, studio, tab }) => [
        studio,
        new ConfiguredStudio({
            name: studio,
            feature: "libraryMotor",
            inputs: motorInputs({ motor: ["motor", "Motor"], wiring: ["wiring", "Wiring"], options: [id] }),
            tab,
            mateConnector: "mateConnector"
        })
    ])
);

// Where each studio was last released: `fs release motors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    new Import("blockMotors/blockMotorTables.gen.fs"),
    LibraryMotor,
    MotorWiring,
    new Code(
        "/** Each motor's block motor: its low-detail model, whose weight it has. */\n" +
            `export const BLOCK_MOTOR_TYPES = {\n${Object.keys(MOTORS).map((id) => `    ${LibraryMotor.get(id)} : ${BlockMotorType.get(id)}`).join(",\n")}\n};`
    ),
    new Code(
        "/** The properties of each in full detail. */\n" +
            `export const LIBRARY_MOTORS = {\n${LIBRARY_MOTORS.map(
                ({ id, name, vendor, listed }) =>
                    `    ${LibraryMotor.get(id)} : ${fsFields({
                        name: string(name),
                        vendor: string(vendor),
                        partNumber: string(listed.partNumber),
                        ...(listed.url === undefined ? {} : { url: string(listed.url) })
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
