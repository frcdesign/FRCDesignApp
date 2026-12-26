/**
 * Every vendor's sprockets, built offline: one part, its part number and published weight, and near its STEP file's
 * volume. Of the billets, the slowest to build, one of each size of cut; `fs render sprockets --check-all` builds the
 * rest.
 */

import fs from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { listedPartNumber } from "../../../featurescripts/core/lib/pages.ts";
import { COLUMNS, publishedMass, SPROCKETS } from "../../../featurescripts/sprockets/sprocketTables.ts";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;
const read = (file: string) => JSON.parse(fs.readFileSync(new URL(`../../../featurescripts/sprockets/${file}`, import.meta.url), "utf8"));
/** The volumes of the vendors' STEP files, in cubic inches. */
const VOLUMES = read("vendor/volumes.json") as Record<string, number>;
const MANIFEST = read("sprockets.gen.json");

const BILLETS = ["REV-21-3370", "REV-21-3374", "REV-21-3718", "REV-21-3731", "TTB-0248", "TTB-0249", "TTB-0245"];
const BUILT = SPROCKETS.items().filter(([, { sku, variant }]) => variant !== "BILLET" || BILLETS.includes(sku));

describe("sprockets", () => {
    let config: Config;
    let evaluator: Evaluator;
    let ref: StudioRef;

    beforeAll(async () => {
        config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        ref = (await partSetStudios(config, "sprockets"))[0]!;
    }, 60_000);

    it.each(BUILT.map(([key, sprocket]) => [sprocket.sku, key, sprocket] as const))(
        "%s is one part, at its published weight and near its model's volume",
        (sku, key, sprocket) => {
            const model = build(evaluator, ref, configuration(ref.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, key[i]!]))));
            expect(model.parts()).toHaveLength(1);
            const [part] = model.parts();
            const property = (name: string): unknown => {
                const value = part!.properties.get(name);
                return value === undefined ? undefined : toPlain(value);
            };
            expect(property("PART_NUMBER")).toBe(listedPartNumber(sprocket.vendor, sku));
            const published = publishedMass(sprocket);
            if (published === undefined) expect(property("MASS_OVERRIDE")).toBeUndefined();
            else expect(property("MASS_OVERRIDE")).toBeCloseTo(published, 6);
            // Its teeth aren't chamfered, which is more of a small sprocket
            const volume = model.solids.volume(part!.shape!.solid!).volume / INCH ** 3;
            expect(Math.abs(volume / VOLUMES[sku]! - 1)).toBeLessThan(sprocket.teeth > 30 ? 0.07 : 0.18);
        },
        120_000
    );

    it("asks vendor, then chain, bore and teeth", () => {
        expect(MANIFEST.studios.sprocket).toMatchObject({ mateConnector: "mateConnector", topMateConnector: "topMateConnector", bottomMateConnector: "bottomMateConnector" });
        expect(ref.studio.inputs.map((input) => input.id)).toEqual(["vendor", "chain", "bore", "teeth"]);
        expect(ref.studio.defaults()).toEqual({ vendor: "WCP", chain: "ANSI_25", bore: "HEX_1_2", teeth: "T16_ALUMINUM" });
    });

    it("offers every sprocket, each once, with its vendor's full name", () => {
        const records = MANIFEST.studios.sprocket.records as { partNumber: string; vendor: string }[];
        expect(new Set(records.map((record) => record.partNumber)).size).toBe(160);
        expect([...new Set(records.map((record) => record.vendor))]).toEqual(["West Coast Products", "AndyMark", "REV Robotics", "The Thrifty Bot"]);
        expect(records.map((record) => record.partNumber.replace(" (Discontinued)", "")).sort()).toEqual(Object.keys(VOLUMES).sort());
    });
});
