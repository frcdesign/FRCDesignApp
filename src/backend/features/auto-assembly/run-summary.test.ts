import { describe, expect, it } from "vitest";
import { BODY } from "../../../__test_utils__/auto-assembly-fixtures";
import {
    AssemblyJobOutcome,
    AssemblyJobState,
    type AssemblyJobStatus,
    type AutoAssemblyIn,
    FastenerMode,
    HoleEnd,
    HoleStatus,
    type PlannedHole,
    RunPartRole,
    type RunScrew,
    SelectedEntityType,
    SelectionMode,
    StopCondition
} from "./contract";
import {
    AssemblySizing,
    FastenerStack,
    HoleResult,
    PickMethod,
    stackOf,
    summarizeRun
} from "./run-summary";

const SCREW = BODY.options.screw;
const NUT = { vendor: "MCMASTER", size: "NO_10_32", type: "NYLOCK" };
const WASHER = { vendor: "GENERIC", size: "NO_10_32", type: "FLAT" };

const EDGE = {
    occurrencePath: ["top"],
    entityId: "edge",
    entityType: SelectedEntityType.EDGE
};

function hole(key: string, overrides: Partial<PlannedHole> = {}): PlannedHole {
    return {
        key,
        status: HoleStatus.READY,
        end: HoleEnd.THROUGH,
        screw: SCREW,
        nut: NUT,
        ...overrides
    };
}

/** A screw whose parts all went in, unless `missing` names one that didn't. */
function screw(
    key: string,
    roles: RunPartRole[],
    missing: RunPartRole[] = []
): RunScrew {
    return {
        hole: key,
        isUpdate: false,
        parts: roles.map((role) => ({
            role,
            ...(missing.includes(role) ? {} : { path: [key, role] })
        }))
    };
}

function status(overrides: Partial<AssemblyJobStatus>): AssemblyJobStatus {
    return {
        state: AssemblyJobState.COMPLETE,
        result: { inserted: 0, fastened: 0, replaced: 0 },
        ...overrides
    };
}

describe("summarizeRun", () => {
    it("splits faces by whether any of their edges were excluded", () => {
        const faces: AutoAssemblyIn = {
            ...BODY,
            selectionMode: SelectionMode.FACES
        };
        const run = (request: AutoAssemblyIn) =>
            summarizeRun(request, status({})).pickMethod;

        expect(run(faces)).toBe(PickMethod.FACES);
        expect(run({ ...faces, excluded: [EDGE] })).toBe(
            PickMethod.FACES_EXCLUDING
        );
        expect(run(BODY)).toBe(PickMethod.CIRCULAR_EDGES);
        expect(run({ ...BODY, selectionMode: SelectionMode.SCREWS })).toBe(
            PickMethod.EXISTING_SCREWS
        );
    });

    it("reads sizing from the stop condition, or manual for one length", () => {
        const sized = (options: Partial<AutoAssemblyIn["options"]>) =>
            summarizeRun(
                { ...BODY, options: { ...BODY.options, ...options } },
                status({})
            ).sizing;

        expect(sized({})).toBe(AssemblySizing.ALL_HOLES);
        expect(sized({ stop: StopCondition.MAX_LENGTH })).toBe(
            AssemblySizing.MAX_LENGTH
        );
        expect(sized({ stop: StopCondition.FACE })).toBe(AssemblySizing.FACE);
        expect(
            sized({ mode: FastenerMode.PRESET, stop: StopCondition.FACE })
        ).toBe(AssemblySizing.MANUAL);
    });

    it("notes a flipped hole or flipped screws", () => {
        const flipped = (request: AutoAssemblyIn) =>
            summarizeRun(request, status({})).flipped;

        expect(flipped(BODY)).toBe(false);
        expect(flipped({ ...BODY, flipped: [EDGE] })).toBe(true);
        expect(flipped({ ...BODY, flipScrews: true })).toBe(true);
    });

    it("counts a hole by how its screw ended, and only once the screw went in", () => {
        const summary = summarizeRun(
            BODY,
            status({
                holes: [
                    hole("through"),
                    hole("tapped", { end: HoleEnd.TAPPED, nut: undefined }),
                    hole("never-inserted"),
                    hole("no-fit", { status: HoleStatus.NO_FIT }),
                    hole("fastened", { status: HoleStatus.FASTENED }),
                    hole("skipped", { status: HoleStatus.SKIPPED }),
                    hole("warned", {
                        end: HoleEnd.BLIND,
                        warning: "Too long"
                    })
                ],
                screws: [
                    screw("through", [RunPartRole.SCREW, RunPartRole.NUT]),
                    screw("tapped", [RunPartRole.SCREW]),
                    screw(
                        "never-inserted",
                        [RunPartRole.SCREW, RunPartRole.NUT],
                        [RunPartRole.SCREW, RunPartRole.NUT]
                    ),
                    screw("warned", [RunPartRole.SCREW])
                ]
            })
        );

        expect(summary.holes).toEqual({
            [HoleResult.THROUGH]: 1,
            [HoleResult.TAPPED]: 1,
            [HoleResult.BLIND]: 1,
            [HoleResult.NOT_INSERTED]: 1,
            [HoleResult.NO_FIT]: 1,
            [HoleResult.ALREADY_FASTENED]: 1,
            [HoleResult.SKIPPED]: 1
        });
        expect(summary.warnedHoles).toBe(1);
        expect(summary.stacks).toEqual({
            [FastenerStack.NUT]: 1,
            [FastenerStack.SCREW]: 2
        });
    });

    it("counts each part that went in by its vendor, size and type", () => {
        const roles = [
            RunPartRole.SCREW_WASHER,
            RunPartRole.SCREW,
            RunPartRole.NUT
        ];
        const summary = summarizeRun(
            BODY,
            status({
                holes: [
                    hole("a", { screwWasher: WASHER }),
                    hole("b", { screwWasher: WASHER })
                ],
                // The second hole's nut never went in
                screws: [
                    screw("a", roles),
                    screw("b", roles, [RunPartRole.NUT])
                ]
            })
        );

        expect(summary.parts).toEqual(
            expect.arrayContaining([
                {
                    role: RunPartRole.SCREW,
                    vendor: SCREW.vendor,
                    size: SCREW.size,
                    variant: SCREW.head,
                    count: 2
                },
                {
                    role: RunPartRole.SCREW_WASHER,
                    vendor: WASHER.vendor,
                    size: WASHER.size,
                    variant: WASHER.type,
                    count: 2
                },
                {
                    role: RunPartRole.NUT,
                    vendor: NUT.vendor,
                    size: NUT.size,
                    variant: NUT.type,
                    count: 1
                }
            ])
        );
        expect(summary.parts).toHaveLength(3);
        expect(summary.stacks).toEqual({
            [FastenerStack.SCREW_WASHER_NUT]: 1,
            [FastenerStack.SCREW_WASHER]: 1
        });
    });

    it("reads a run that stopped before inserting as failed", () => {
        const summary = summarizeRun(
            BODY,
            status({ state: AssemblyJobState.FAILED })
        );
        expect(summary.outcome).toBe(AssemblyJobOutcome.FAILED);
        expect(summary.parts).toEqual([]);
    });
});

describe("stackOf", () => {
    it("names every stack a screw can have", () => {
        const {
            SCREW: S,
            SCREW_WASHER: SW,
            NUT: N,
            NUT_WASHER: NW
        } = RunPartRole;
        expect(
            [[S], [SW, S], [S, N], [SW, S, N], [S, NW, N], [SW, S, NW, N]].map(
                stackOf
            )
        ).toEqual([
            FastenerStack.SCREW,
            FastenerStack.SCREW_WASHER,
            FastenerStack.NUT,
            FastenerStack.SCREW_WASHER_NUT,
            FastenerStack.NUT_WASHER,
            FastenerStack.BOTH_WASHERS
        ]);
    });
});
