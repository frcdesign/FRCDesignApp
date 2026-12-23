/** Builds block swerves offline, to measure them. */

import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios } from "../../src/cli/render.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

export interface Measured {
    parts: number;
    mateConnectors: number;
    /** Its lowest and highest corners, in inches. */
    bounds: number[][];
}

/** Measures a module's configurations: the choices given, and its defaults. */
export async function blockSwerveMeasurer(module: string): Promise<(choices: Record<string, string>) => Measured> {
    const config = loadConfig(nodeFiles, process.cwd());
    const evaluator = await geometryEvaluator(config);
    const ref = (await partSetStudios(config, "blockSwerves")).find(({ studio }) => studio.name === module)!;
    return (choices) => {
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const solids = model.parts().map((part) => part.shape!.solid!);
        return {
            parts: solids.length,
            mateConnectors: [...model.bodies.values()].filter((body) => body.bodyType === "MATE_CONNECTOR").length,
            bounds: model.solids.bounds(solids).map((corner) => corner.map((value) => value / INCH))
        };
    };
}
