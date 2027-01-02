import {
    cpSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { beforeAll, expect, it } from "vitest";
import { loadGeometryKernel } from "../../../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../../part-library.ts";
import { check, drives } from "./checks.ts";
import { loadSandbox } from "./sandbox.ts";
import { Loader } from "./load.ts";
import { setSize } from "./sizing.ts";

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

it("makes the example elevator taller with one number", () => {
    const folder = mkdtempSync(join(tmpdir(), "elevator-"));
    try {
        cpSync(join(EXAMPLES, "elevator"), folder, { recursive: true });
        const top = join(folder, "Elevator.assembly.json");
        const { was, is, newProblems } = setSize(
            loader,
            top,
            "uprightLength=42.5"
        );
        expect([was, is]).toEqual([38.5, 42.5]);
        // What was accepted is asked about again, as its parts changed
        expect(
            newProblems.filter(({ inFile }) => !inFile?.includes("accepted"))
        ).toEqual([]);
        expect(loader.load(top).file.poses?.Up).toEqual({
            "Second Stage": 31.5
        });
    } finally {
        rmSync(folder, { recursive: true });
    }
}, 240_000);

it("moves the example gearbox's shafts for another gear", () => {
    const folder = mkdtempSync(join(tmpdir(), "gearbox-"));
    try {
        const path = join(folder, "Pivot Gearbox.assembly.json");
        cpSync(join(EXAMPLES, "robot", basename(path)), path);
        const text = readFileSync(path, "utf8");
        // The first gear, on its own line before the 18 tooth pinion
        writeFileSync(path, text.replace("T54_ALUMINUM", "T50_ALUMINUM"));
        const { findings, guidance } = check(loader.load(path));
        expect([...findings, ...guidance]).toEqual([]);
    } finally {
        rmSync(folder, { recursive: true });
    }
}, 120_000);

it("knows how hard the example arm's motor works", () => {
    const { moves } = drives(
        loader.load(join(EXAMPLES, "robot", "Robot.assembly.json"))
    );
    const arm = moves.find(({ part }) => part.startsWith("Arm/"))!;
    expect(arm.motors.length).toBeGreaterThan(0);
    expect(arm.shareOfStall).toBeGreaterThan(0);
    expect(arm.shareOfStall).toBeLessThan(0.2);
}, 240_000);
