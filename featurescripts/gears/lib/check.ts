/**
 * Builds turned gears offline (on OpenCascade) and measures them against their vendors' models, as
 * part-sets-geometry.test.ts does a few of each kind. `npx tsx featurescripts/gears/lib/check.ts [kind or part
 * number...]` checks every gear its arguments name, or every turned gear. OpenCascade's memory isn't freed between
 * builds, so it builds them in batches, each in a process of its own.
 */

import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../../../fs/src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../../fs/src/cli/render.ts";
import { occ, shapeBounds, subshapes, toPlain, volumeProperties } from "../../../fs/src/eval/geometry.ts";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { Evaluator } from "../../../fs/src/eval/index.ts";
import { nodeFiles } from "../../../fs/src/util/node-files.ts";
import { COLUMNS, GEAR_LIST } from "../gearTables.ts";
import { KINDS, kindOf } from "./kinds.ts";

const INCH = 0.0254;

/**
 * How far a gear's diameter may stray from its model's, in mm. REV-21-3361's and REV-21-1998's thickened teeth meet
 * below their tips, so `libraryGearForm` ends them at a land up to 0.05 mm lower.
 */
export const diameterTolerance = (partNumber: string): number => (["REV-21-3361", "REV-21-1998"].includes(partNumber) ? 0.15 : 0.05);

/** A built gear against its vendor's model: its parts, and how far its diameter and width (mm) and volume stray. */
export interface GearCheck {
    partNumber: string;
    kind: string;
    parts: number;
    diameterError: number;
    widthError: number;
    /** As a fraction of the model's. */
    volumeError: number;
    /** Its Part Number property, and its mass override in kilograms. */
    partNumberProperty: unknown;
    massOverride: unknown;
}

/** Builds a turned gear and measures it against what `measureSectioned` read of its vendor's model. */
export function checkGear(evaluator: Evaluator, ref: StudioRef, partNumber: string): GearCheck {
    const gear = GEAR_LIST.find((each) => each.listing.partNumber === partNumber)!;
    const kind = kindOf(partNumber)!;
    const parts = build(evaluator, ref, configuration(ref.studio, Object.fromEntries(COLUMNS.map((column, i) => [column, gear.key[i]!])))).parts();
    const shape = parts[0]!.shape!;
    const measured = gear.sectioned!;
    const oc = occ();
    // Its tips' corners are at its tips' radius
    const radius = Math.max(
        ...subshapes(shape, "VERTEX").map((vertex) => {
            const point = oc.BRep_Tool.Pnt(oc.TopoDS.Vertex_1(vertex));
            return Math.hypot(point.X(), point.Y());
        })
    );
    const [lo, hi] = shapeBounds([shape]);
    const property = (name: string): unknown => {
        const value = parts[0]!.properties.get(name);
        return value === undefined ? undefined : toPlain(value);
    };
    return {
        partNumber,
        kind: kind.id,
        parts: parts.length,
        diameterError: (radius - measured.tipRadius * INCH) * 2000,
        widthError: (hi[2] - lo[2] - (measured.top - measured.bottom) * INCH) * 1000,
        volumeError: volumeProperties(shape).volume / INCH ** 3 / measured.volume - 1,
        partNumberProperty: property("PART_NUMBER"),
        massOverride: property("MASS_OVERRIDE")
    };
}

const BATCH = 12;

async function main(args: string[]): Promise<void> {
    const wanted = args.length ? args.flatMap((arg) => KINDS.find((kind) => kind.id === arg)?.parts ?? [arg]) : KINDS.flatMap((kind) => kind.parts);
    if (process.env.GEAR_CHECK_BATCH) {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        const [ref] = await partSetStudios(config, "gears");
        for (const partNumber of wanted) console.log(JSON.stringify(checkGear(evaluator, ref!, partNumber)));
        return;
    }
    const checks: GearCheck[] = [];
    for (let i = 0; i < wanted.length; i += BATCH) {
        const batch = wanted.slice(i, i + BATCH);
        const run = spawnSync(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), ...batch], {
            env: { ...process.env, GEAR_CHECK_BATCH: "1" },
            encoding: "utf8",
            maxBuffer: 1 << 26
        });
        const done = run.stdout.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line) as GearCheck);
        checks.push(...done);
        for (const partNumber of batch.filter((each) => !done.some((check) => check.partNumber === each))) {
            console.log(`${partNumber}: failed to build`);
        }
        console.log(`${checks.length} of ${wanted.length} built`);
    }
    let failed = wanted.length - checks.length;
    for (const kind of KINDS) {
        const mine = checks.filter((check) => check.kind === kind.id);
        if (!mine.length) continue;
        const worst = mine.reduce((a, b) => (Math.abs(b.volumeError) > Math.abs(a.volumeError) ? b : a));
        console.log(`${kind.id}: ${mine.length} built, worst volume ${(worst.volumeError * 100).toFixed(2)}% (${worst.partNumber})`);
        for (const check of mine) {
            const problems = [
                check.parts !== 1 && `${check.parts} parts`,
                Math.abs(check.diameterError) >= diameterTolerance(check.partNumber) && `diameter ${check.diameterError.toFixed(3)} mm off`,
                Math.abs(check.widthError) >= 0.05 && `width ${check.widthError.toFixed(3)} mm off`,
                Math.abs(check.volumeError) >= kind.tolerance && `volume ${(check.volumeError * 100).toFixed(2)}% off`
            ].filter(Boolean);
            if (problems.length) {
                failed++;
                console.log(`  ${check.partNumber}: ${problems.join(", ")}`);
            }
        }
    }
    process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) await main(process.argv.slice(2));
