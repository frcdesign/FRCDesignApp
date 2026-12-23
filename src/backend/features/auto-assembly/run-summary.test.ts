import { describe, expect, it } from "vitest";
import { BODY, INCH } from "../../../__test_utils__/auto-assembly-fixtures";
import {
    AssemblyJobState,
    AssemblyTaskAction,
    AssemblyTaskState,
    type AssemblyJobStatus,
    type AutoAssemblyIn,
    FastenerMode,
    FastenerType,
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
    FlipKind,
    HoleResult,
    PickMethod,
    RunEnd,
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

    it("tells flipped holes from flipped screws", () => {
        const flip = (request: AutoAssemblyIn) =>
            summarizeRun(request, status({})).flip;

        expect(flip(BODY)).toBe(FlipKind.NONE);
        expect(flip({ ...BODY, flipped: [EDGE] })).toBe(FlipKind.HOLES);
        expect(flip({ ...BODY, flipScrews: true })).toBe(FlipKind.SCREWS);
    });

    it("keeps the max thread depth and max length in inches, only where they apply", () => {
        const summary = (options: Partial<AutoAssemblyIn["options"]>) =>
            summarizeRun(
                { ...BODY, options: { ...BODY.options, ...options } },
                status({})
            );

        expect(summary({ maxThreadDepth: 0.375 * INCH })).toMatchObject({
            maxThreadDepth: 0.375
        });
        expect(summary({}).maxLength).toBeUndefined();
        expect(
            summary({ stop: StopCondition.MAX_LENGTH, maxLength: 2 * INCH })
                .maxLength
        ).toBe(2);
        const manual = summary({ mode: FastenerMode.PRESET });
        expect(manual.maxThreadDepth).toBeUndefined();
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
        expect(
            summary.stacks.map((stack) => [
                stackOf(Object.keys(stack.vendors) as RunPartRole[]),
                stack.count
            ])
        ).toEqual(
            expect.arrayContaining([
                [FastenerStack.NUT, 1],
                [FastenerStack.SCREW, 2]
            ])
        );
    });

    it("counts a riveted hole on its own, under the rivet type, with no screw stack", () => {
        const rivet = {
            vendor: "GENERIC",
            size: "IN_3_16",
            head: "DOME",
            material: "ALUMINUM",
            grip: "GRIP_1_4"
        };
        const summary = summarizeRun(
            {
                ...BODY,
                options: {
                    ...BODY.options,
                    fastener: FastenerType.RIVET,
                    rivet,
                    nut: undefined
                }
            },
            status({
                holes: [
                    hole("riveted", {
                        screw: undefined,
                        nut: undefined,
                        rivet
                    })
                ],
                screws: [screw("riveted", [RunPartRole.RIVET])]
            })
        );
        expect(summary.fastener).toBe(FastenerType.RIVET);
        expect(summary.holes).toEqual({ [HoleResult.RIVETED]: 1 });
        expect(summarizeRun(BODY, status({})).fastener).toBe(
            FastenerType.SCREW
        );
    });

    it("counts each screw by the vendor of every part that went in with it", () => {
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
                    hole("b", { screwWasher: WASHER }),
                    hole("c", { screwWasher: WASHER })
                ],
                // The third hole's nut never went in
                screws: [
                    screw("a", roles),
                    screw("b", roles),
                    screw("c", roles, [RunPartRole.NUT])
                ]
            })
        );

        expect(summary.stacks).toEqual(
            expect.arrayContaining([
                {
                    vendors: {
                        [RunPartRole.SCREW]: SCREW.vendor,
                        [RunPartRole.SCREW_WASHER]: WASHER.vendor,
                        [RunPartRole.NUT]: NUT.vendor
                    },
                    count: 2
                },
                {
                    vendors: {
                        [RunPartRole.SCREW]: SCREW.vendor,
                        [RunPartRole.SCREW_WASHER]: WASHER.vendor
                    },
                    count: 1
                }
            ])
        );
        expect(summary.stacks).toHaveLength(2);
    });

    it("tells a run with nothing to fasten from one that failed", () => {
        const failedIndex = summarizeRun(
            BODY,
            status({
                state: AssemblyJobState.COMPLETE,
                tasks: [
                    {
                        action: AssemblyTaskAction.INDEX,
                        state: AssemblyTaskState.FAILED
                    }
                ]
            })
        );
        expect(failedIndex.end).toBe(RunEnd.FAILED);
        expect(
            summarizeRun(BODY, status({ state: AssemblyJobState.FAILED })).end
        ).toBe(RunEnd.FAILED);

        const nothingReady = summarizeRun(
            BODY,
            status({ holes: [hole("no-fit", { status: HoleStatus.NO_FIT })] })
        );
        expect(nothingReady.end).toBe(RunEnd.NOTHING_TO_FASTEN);
        expect(nothingReady.stacks).toEqual([]);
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
