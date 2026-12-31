import { framesOf, Mechanism } from "../../../../skill/src/assembly/motion.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { CommentView } from "../../../../skill/src/assembly/comment.ts";
import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import type { Shown, Tint } from "./assembly-stage";
import { partsOf } from "./comments";
import { focusOn, lookAtFocus, playFocus } from "./focus";
import { extentOf, playMovement } from "./mechanisms";
import { lookAlong } from "./rigging";
import { playRunning } from "./running";

const PICKED_COLOR = "orange";
const REST_COLOR = "gray";

/** What an article's example shows: some of an assembly picked out of the rest, moving if it does. */
export interface ExampleFocus {
    shown: Shown;
    /** What to fit. */
    around: ReadonlySet<string>;
    from?: CommentView["direction"];
    /** What each color is of. */
    legend: { name: string | undefined; color: string }[];
}

/** Every example is drawn by this, so that they all look alike. */
export function focusOnExample(
    scene: AssemblyScene,
    { parts = [], view }: { parts?: string[]; view?: ViewId },
    colorOf: (name: string) => string
): ExampleFocus {
    const pose = scene.startingPose ?? scene.poses[0];
    const amounts = scene.motion?.poses[pose] ?? {};
    const still: Shown = {
        pose,
        selected: new Set(),
        hidden: new Set(),
        isGhosted: false,
        isFixed: true
    };
    const focus = focusOn(scene, view, colorOf);
    if (focus) {
        const { shown, middle, tints, rigging } = focus;
        const cords = rigging?.cords ?? [];
        const carriers = new Map(
            cords.flatMap(({ wheels }) =>
                wheels.map(({ carrier, color }) => [carrier, color])
            )
        );
        return {
            shown: {
                ...still,
                hidden: new Set(
                    scene.parts
                        .filter(({ id }) => !shown.has(id))
                        .map(({ id }) => id)
                ),
                tints,
                centeredOn: middle,
                playing: playFocus(scene, focus, amounts)
            },
            // What's on them can go much further, such as an arm's poles
            around: middle ?? shown,
            from: lookAtFocus(scene, focus, amounts),
            legend: [
                ...cords.map(({ id, color }) => ({ name: labelOf(id), color })),
                ...[...carriers].map(([name, color]) => ({ name, color }))
            ]
        };
    }
    const picked = partsOf(scene.parts, parts);
    if (!picked.length) {
        const all = new Set(scene.parts.map(({ id }) => id));
        return {
            shown: { ...still, playing: playRunning(scene) },
            around: all,
            legend: []
        };
    }
    const isPicked = new Set(picked.map(({ id }) => id));
    const tints = new Map<string, Tint>(
        scene.parts.map(({ id }) => [
            id,
            isPicked.has(id)
                ? { color: colorOf(PICKED_COLOR), isFaint: false }
                : { color: colorOf(REST_COLOR), isFaint: true }
        ])
    );
    return {
        shown: { ...still, tints, ...moving(scene, picked, amounts) },
        around: isPicked,
        from: facing(scene, picked, amounts),
        legend: []
    };
}

/** What most of some parts move with, or turn. */
function moving(
    scene: AssemblyScene,
    picked: ScenePart[],
    amounts: Record<string, number>
): Pick<Shown, "playing" | "isRunning"> {
    const { motion, trains = [] } = scene;
    if (!motion) return {};
    const mechanism = new Mechanism(motion);
    const { position } = mechanism.moveTo(amounts);
    const trainsOf = picked.flatMap(
        ({ spin, run }) => spin?.train ?? run?.loop?.train?.index ?? []
    );
    const votes = [
        ...trainsOf.flatMap((train) => trains[train].mover?.index ?? []),
        ...picked.flatMap(({ place }) =>
            place ? mechanism.driversOf(place).map(({ mover }) => mover) : []
        )
    ].filter((mover) => {
        const [from, to] = extentOf(motion, mechanism, mover, position);
        return from !== to;
    });
    const counted = [...Map.groupBy(votes, (mover) => mover)].sort(
        ([, a], [, b]) => b.length - a.length
    );
    const [most] = counted.at(0) ?? [];
    return {
        playing:
            most === undefined
                ? undefined
                : playMovement(motion, { id: motion.movers[most].id }, amounts),
        isRunning: trainsOf.some((train) => !trains[train].mover)
    };
}

/** Along what a chain or belt of theirs goes around, if there's one. */
function facing(
    { motion }: AssemblyScene,
    picked: ScenePart[],
    amounts: Record<string, number>
): CommentView["direction"] | undefined {
    const loop = picked.find(({ run }) => run?.loop);
    if (!motion || !loop?.place) return undefined;
    const { position } = new Mechanism(motion).moveTo(amounts);
    return lookAlong(framesOf(loop.place, position)[0].z);
}
