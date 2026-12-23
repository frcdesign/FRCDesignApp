/** Why each pick won't do what it was picked for, from a run's own indexing and plans. Pure. */
import {
    type FastenerOptions,
    FastenerType,
    HoleStatus,
    type PickCheckIn,
    type PickCheckOut,
    type AssemblyPickProblem,
    type PlannedHole,
    ProblemKind,
    ProblemSeverity
} from "./contract";
import { type IndexedHoles } from "./index-holes";
import { pickKey } from "./picked";
import {
    type FastenerSet,
    FastenerKind,
    headForHole,
    settleRivet,
    settleScrew,
    StudioInput
} from "./studios";

/** What a face's holes say of the fastener a run puts in. */
interface Wording {
    alreadyFastened: string;
    someFastened: string;
    noHoleOfSize: string;
}

const SCREW_WORDING: Wording = {
    alreadyFastened: "This hole already has a screw and will be ignored.",
    someFastened: "Some holes already have screws and will be ignored.",
    noHoleOfSize: "No holes in this face fit the screw."
};

// A rivet's hole is left alone with a screw or a rivet in it
const RIVET_WORDING: Wording = {
    alreadyFastened: "This hole already has a fastener and will be ignored.",
    someFastened: "Some holes already have fasteners and will be ignored.",
    noHoleOfSize: "No holes in this face fit the rivet."
};

type Problem = Omit<AssemblyPickProblem, "key">;

const error = (message: string, kind: ProblemKind): Problem => ({
    message,
    severity: ProblemSeverity.ERROR,
    kind
});

/** What's wrong with a hole's plan, if anything: an error where it won't be fastened, a warning where it will be, poorly. A hole with a screw already is left out. */
function holeProblem(planned: PlannedHole | undefined): Problem | undefined {
    if (!planned) {
        return undefined;
    }
    switch (planned.status) {
        case HoleStatus.READY:
            return planned.warning
                ? {
                      message: planned.warning,
                      severity: ProblemSeverity.WARNING,
                      kind: ProblemKind.HOLE_WARNING
                  }
                : undefined;
        case HoleStatus.FASTENED:
        case HoleStatus.SKIPPED:
            return undefined;
        case HoleStatus.NO_FIT:
            return error(
                planned.reason ?? "This hole can't be fastened.",
                ProblemKind.NO_FIT
            );
    }
}

/**
 * Every hole a pick gave must plan ready, without a warning; a face says how
 * many of its holes don't, errors first, then that some have screws already.
 */
function plannedProblem(
    edges: string[],
    plans: Map<string, PlannedHole> | undefined,
    wording: Wording
): Problem | undefined {
    if (!plans) {
        return undefined;
    }
    // A face's holes made for another size are left out
    const all = edges;
    edges = all.filter(
        (edge) => plans.get(edge)?.status !== HoleStatus.SKIPPED
    );
    if (all.length > 0 && edges.length === 0) {
        return error(wording.noHoleOfSize, ProblemKind.NO_HOLE_OF_SIZE);
    }
    const problems = edges.flatMap((edge) => {
        const problem = holeProblem(plans.get(edge));
        return problem ? [problem] : [];
    });
    const errors = problems.filter(
        (problem) => problem.severity === ProblemSeverity.ERROR
    );
    const worst = errors.length > 0 ? errors : problems;
    if (worst.length === 0) {
        const isFastened = edges.some(
            (edge) => plans.get(edge)?.status === HoleStatus.FASTENED
        );
        return isFastened
            ? {
                  message:
                      edges.length === 1
                          ? wording.alreadyFastened
                          : wording.someFastened,
                  severity: ProblemSeverity.WARNING,
                  kind: ProblemKind.ALREADY_FASTENED
              }
            : undefined;
    }
    if (edges.length === 1) {
        return worst[0];
    }
    const counted =
        worst === errors
            ? `${worst.length} of ${edges.length} holes can't be fastened`
            : `${worst.length} of ${edges.length} holes have a warning`;
    return { ...worst[0], message: `${counted}: ${worst[0].message}` };
}

/**
 * The first hole picked made for a size, in the order picked: a target's, else
 * a screw's to update. Its size and countersink are what the screw follows.
 */
export function pickedHole(
    request: Pick<PickCheckIn, "targets" | "replaced">,
    indexed: IndexedHoles,
    planned: PlannedHole[]
): Pick<PickCheckOut, "holeSize" | "isHoleCountersunk"> {
    const plans = new Map(planned.map((hole) => [hole.key, hole]));
    const first = [...request.targets, ...request.replaced]
        .flatMap((pick) => indexed.pickEdges[pickKey(pick)] ?? [])
        .map((edge) => plans.get(edge))
        .find((plan) => plan?.madeFor !== undefined);
    return first
        ? {
              holeSize: first.madeFor,
              isHoleCountersunk: first.isCountersunk ?? false
          }
        : {};
}

/** Plans are left out when there are no options to plan with. */
export function pickProblems(
    request: Pick<
        PickCheckIn,
        "targets" | "excluded" | "replaced" | "stopFace" | "options"
    >,
    indexed: IndexedHoles,
    planned?: PlannedHole[]
): AssemblyPickProblem[] {
    const wording =
        request.options?.fastener === FastenerType.RIVET
            ? RIVET_WORDING
            : SCREW_WORDING;
    const unfound = new Map(
        indexed.unfound.map((hole) => [hole.key, hole.reason])
    );
    const plans = planned && new Map(planned.map((hole) => [hole.key, hole]));
    const targetEdges = new Set(
        request.targets.flatMap(
            (pick) => indexed.pickEdges[pickKey(pick)] ?? []
        )
    );
    const problem = (key: string, found: Problem | undefined) =>
        found ? [{ key, ...found }] : [];
    const unfoundProblem = (key: string, kind: ProblemKind) => {
        const reason = unfound.get(key);
        return reason === undefined ? undefined : error(reason, kind);
    };

    return [
        ...request.targets.flatMap((pick) => {
            const key = pickKey(pick);
            return problem(
                key,
                unfoundProblem(key, ProblemKind.NOT_A_HOLE) ??
                    plannedProblem(indexed.pickEdges[key] ?? [], plans, wording)
            );
        }),
        ...request.excluded.flatMap((pick) => {
            const key = pickKey(pick);
            const edges = indexed.pickEdges[key] ?? [];
            return problem(
                key,
                edges.some((edge) => targetEdges.has(edge))
                    ? undefined
                    : error(
                          "Not a hole in the faces picked.",
                          ProblemKind.NOT_IN_FACES
                      )
            );
        }),
        ...(request.stopFace
            ? problem(
                  pickKey(request.stopFace),
                  indexed.stopFaceProblem === undefined
                      ? undefined
                      : error(indexed.stopFaceProblem, ProblemKind.STOP_FACE)
              )
            : []),
        ...request.replaced.flatMap((pick) => {
            const key = pickKey(pick);
            const planned = plannedProblem(
                indexed.pickEdges[key] ?? [],
                plans,
                wording
            );
            return problem(
                key,
                unfoundProblem(key, ProblemKind.NOT_A_SCREW) ??
                    (planned?.severity === ProblemSeverity.ERROR
                        ? error(
                              `Its hole can't be fastened again, so it stays: ${planned.message}`,
                              ProblemKind.SCREW_NO_FIT
                          )
                        : planned)
            );
        })
    ];
}

/**
 * Whether the form will follow what's picked to another screw or rivet before
 * it runs: the hole's size and countersink, or the first fastener to update,
 * each for an input not set by hand. Settled as the form settles it.
 */
export function isFollowing(
    set: FastenerSet,
    options: FastenerOptions,
    followed: StudioInput[],
    follow: Pick<
        PickCheckOut,
        "holeSize" | "isHoleCountersunk" | "existingScrew" | "existingRivet"
    >
): boolean {
    const isFollowed = (changes: Record<string, string | undefined>) =>
        Object.fromEntries(
            Object.entries(changes).filter(
                (entry): entry is [string, string] =>
                    entry[1] !== undefined &&
                    followed.includes(entry[0] as StudioInput)
            )
        );
    if (options.fastener === FastenerType.RIVET) {
        const current: Record<string, string> = { ...options.rivet };
        const head =
            follow.isHoleCountersunk === undefined || !options.rivet
                ? undefined
                : headForHole(
                      set,
                      options.rivet.head,
                      follow.isHoleCountersunk,
                      FastenerKind.RIVET
                  );
        const rivet = settleRivet(set, {
            ...current,
            ...isFollowed({
                [StudioInput.SIZE]: follow.holeSize,
                [StudioInput.HEAD]: head,
                ...follow.existingRivet
            })
        });
        const settled: Record<string, string> = { ...rivet };
        return (
            rivet !== undefined &&
            Object.values(StudioInput).some(
                (input) => settled[input] !== current[input]
            )
        );
    }
    const { screw } = options;
    const head =
        follow.isHoleCountersunk === undefined
            ? undefined
            : headForHole(set, screw.head, follow.isHoleCountersunk);
    const changes: Record<string, string | undefined> = {
        [StudioInput.SIZE]: follow.holeSize,
        [StudioInput.HEAD]: head,
        ...follow.existingScrew?.screw
    };
    const applied = isFollowed(changes);
    if (Object.keys(applied).length === 0) {
        return false;
    }
    const current: Record<string, string> = { ...screw };
    const settled: Record<string, string> = {
        ...settleScrew(set, { ...current, ...applied })
    };
    return Object.values(StudioInput).some(
        (input) => settled[input] !== current[input]
    );
}
