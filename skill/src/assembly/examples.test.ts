import { readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { beforeAll, expect, it } from "vitest";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../../part-library.ts";
import { check, drives } from "./checks.ts";
import { loadSandbox } from "./sandbox.ts";
import { Loader } from "./load.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const EXAMPLES = join(ROOT, "skill/plugin/frcdesign/skills/frc-parts/examples");

let loader: Loader;

beforeAll(async () => {
    const [library] = await Promise.all([
        partLibrary(ROOT, "test"),
        loadGeometryKernel(),
        loadSandbox()
    ]);
    // As the check command loads them
    loader = new Loader(library, { isDrawn: false });
}, 120_000);

// Apart from assembly.test.ts, since a whole robot takes as long as every test there
it.each(
    [
        join(EXAMPLES, "robot"),
        join(EXAMPLES, "elevator"),
        join(EXAMPLES, "wcp-elevator"),
        join(EXAMPLES, "coral-robot"),
        join(ROOT, "articles/models/pivot-lessons")
    ].flatMap((folder) =>
        readdirSync(folder)
            .filter((file) => file.endsWith(".assembly.json"))
            .map((file) => [basename(folder), file, folder])
    )
)(
    "the example %s's %s is sound",
    (_, file, folder) => {
        const { findings, guidance } = check(loader.load(join(folder, file)));
        expect([...findings, ...guidance]).toEqual([]);
    },
    240_000
);

it("knows how hard the example arm's motor works", () => {
    const { moves } = drives(
        loader.load(join(EXAMPLES, "robot", "Robot.assembly.json"))
    );
    const arm = moves.find(({ part }) => part.startsWith("Arm/"))!;
    expect(arm.motors.length).toBeGreaterThan(0);
    expect(arm.shareOfStall).toBeGreaterThan(0);
    expect(arm.shareOfStall).toBeLessThan(0.2);
}, 240_000);
