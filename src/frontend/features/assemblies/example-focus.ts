import { dot, type Vec3 } from "../../../../skill/src/assembly/frames.ts";
import type { ArticleLabel } from "../../../../skill/src/assembly/articles.ts";
import { framesOf, Mechanism } from "../../../../skill/src/assembly/motion.ts";
import {
    ALL_MOVES,
    type ViewId
} from "../../../../skill/src/assembly/view-ids.ts";
import { labelOf } from "../../../../skill/src/assembly/report.ts";
import {
    firstPoseOf,
    type AssemblyScene,
    type ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { CommentView } from "../../../../skill/src/assembly/comment.ts";
import type { Playing, Shown, Tint } from "./assembly-stage";
import { partsOf } from "./comments";
import { farParts, nearbyParts, settledParts } from "./nearby";
import { focusOn, lookAtFocus, playFocus } from "./focus";
import { lookAtPlate, turnIn } from "./plate-look";
import { playMovement } from "./mechanisms";
import { lookAlong } from "./rigging";
import { playRunning } from "./running";

/** The cosine of less than a degree. */
const SQUARE = 0.9999;
/** Where a drawing is first seen from. */
const FROM_HOME: Vec3 = [1, -1, 1];
const PICKED_COLOR = "orange";
/** Mantine's names for the colors of labeled parts, in turn. */
const LABEL_COLORS = ["orange", "cyan", "violet", "lime", "pink", "teal"];
const REST_COLOR = "gray";
/** A whole robot can be in front of what an example is about. */
const REST_OPACITY = 0.1;
/** How near a ghost is to what's drawn as it is, in millimeters: 4 in. */
const GHOSTS_WITHIN = 101.6;

/** What an article's example shows: some of an assembly picked out of the rest. */
export interface ExampleFocus {
    shown: Shown;
    /** What to fit. */
    around: ReadonlySet<string>;
    from?: CommentView["direction"];
    /** What each color is of. */
    legend: { name: string | undefined; color: string }[];
    /** What's too far away to be a ghost. */
    far?: ReadonlySet<string>;
}

export interface ExampleParts {
    /** Whether it's part of a robot, so that what's around it is drawn wherever that isn't in the way. */
    isOnRobot?: boolean;
    parts?: string[];
    /** The sorts of them, each in its own color. */
    labels?: ArticleLabel[];
    /** What's drawn with them, in place of the whole assembly. */
    around?: string[];
    /** What's drawn see-through, as it would hide them. */
    faint?: string[];
    /** As in `ArticleExample`. */
    isAlone?: boolean;
    /** As in `ArticleExample`. */
    ghostsWithin?: number | "all";
    /** What they're for, which is drawn too, and fitted with them. */
    held?: string[];
    view?: ViewId;
    pose?: string;
    /** As in `ArticleExample`. */
    moves?: string;
    from?: Vec3;
}

/** How the rest of the assembly is drawn: not at all, see-through, or everything as it is. */
export type RestShown = "hidden" | "ghost" | "real";

export function showRest(
    { parts }: AssemblyScene,
    focus: ExampleFocus,
    rest: RestShown,
    isHighlighted: boolean,
    colorOf: (name: string) => string
): ExampleFocus {
    const { shown, legend, far } = focus;
    const color = colorOf(REST_COLOR);
    const tints = [...(shown.tints ?? [])].filter(([, { isFaint }]) =>
        isFaint ? rest !== "real" : isHighlighted
    );
    const faint = parts.flatMap(({ id }): [string, Tint][] =>
        rest === "ghost" && shown.hidden.has(id) && !far?.has(id)
            ? [[id, { color, isFaint: true, opacity: REST_OPACITY }]]
            : []
    );
    return {
        ...focus,
        shown: {
            ...shown,
            hidden:
                rest === "hidden"
                    ? shown.hidden
                    : new Set(rest === "ghost" ? far : []),
            tints: new Map([...tints, ...faint])
        },
        legend: isHighlighted ? legend : []
    };
}

/** What an example's parts are for, drawn as the rest of a robot is. */
export function showHeld(
    { parts }: AssemblyScene,
    focus: ExampleFocus,
    held: string[],
    as: RestShown,
    colorOf: (name: string) => string
): ExampleFocus {
    if (as === "real") return focus;
    const { shown } = focus;
    const ids = partsOf(parts, held).map(({ id }) => id);
    if (as === "hidden") {
        return {
            ...focus,
            shown: { ...shown, hidden: new Set([...shown.hidden, ...ids]) }
        };
    }
    const faint: Tint = {
        color: colorOf(REST_COLOR),
        isFaint: true,
        opacity: REST_OPACITY
    };
    return {
        ...focus,
        shown: {
            ...shown,
            tints: new Map([
                ...(shown.tints ?? []),
                ...ids.map((id): [string, Tint] => [id, faint])
            ])
        }
    };
}

/** The color of an example's label, by its place among them. */
export function labelColor(
    index: number,
    colorOf: (name: string) => string
): string {
    return colorOf(LABEL_COLORS[index % LABEL_COLORS.length]);
}

/** Only some parts as they're colored, with everything else see-through. */
export function pointOut(
    { parts }: AssemblyScene,
    shown: Shown,
    { names, color }: { names: string[]; color: string },
    colorOf: (name: string) => string
): Shown {
    const pointed = new Set(partsOf(parts, names).map(({ id }) => id));
    const faint = {
        color: colorOf(REST_COLOR),
        isFaint: true,
        opacity: REST_OPACITY
    };
    return {
        ...shown,
        tints: new Map(
            parts.flatMap(({ id }): [string, Tint][] => {
                if (pointed.has(id)) return [[id, { color, isFaint: false }]];
                return shown.hidden.has(id) ? [] : [[id, faint]];
            })
        )
    };
}

/** Every example is drawn by this, so that they all look alike. */
export function focusOnExample(
    scene: AssemblyScene,
    example: ExampleParts,
    colorOf: (name: string) => string
): ExampleFocus {
    const focus = focusWithNear(scene, example, colorOf);
    const { ghostsWithin = GHOSTS_WITHIN, isOnRobot, parts, view } = example;
    const { hidden, playing, pose } = focus.shown;
    // What plays can end up beside what was far from it
    const isTrimmed = isOnRobot && parts?.length && !view && !playing;
    if (!isTrimmed || ghostsWithin === "all") return focus;
    const solid = new Set(
        scene.parts.flatMap(({ id }) => (hidden.has(id) ? [] : [id]))
    );
    return {
        ...focus,
        far: farParts(scene, solid, pose, ghostsWithin / 1000)
    };
}

function focusWithNear(
    scene: AssemblyScene,
    example: ExampleParts,
    colorOf: (name: string) => string
): ExampleFocus {
    const focus = focusOnParts(scene, example, colorOf);
    const from = example.from ?? focus.from;
    const { shown, around } = focus;
    const hasNear = example.isOnRobot && !example.isAlone;
    if (!hasNear || !example.parts?.length || example.view) {
        return { ...focus, from };
    }
    const picked = partsOf(scene.parts, example.parts).map(({ id }) => id);
    const near = nearbyParts(
        scene,
        new Set(picked),
        around,
        shown.pose,
        from ?? FROM_HOME
    );
    const byHand = new Set(
        scene.parts.flatMap(({ id }) => (shown.hidden.has(id) ? [] : [id]))
    );
    const solid = settledParts(
        scene,
        new Set(picked),
        byHand,
        near,
        shown.pose
    );
    const hidden = new Set([...shown.hidden].filter((id) => !solid.has(id)));
    return { ...focus, from, shown: { ...shown, hidden } };
}

function focusOnParts(
    scene: AssemblyScene,
    example: ExampleParts,
    colorOf: (name: string) => string
): ExampleFocus {
    const { parts = [], labels = [], around, faint, held } = example;
    const { view, pose: asked, moves } = example;
    const starting = parts.length
        ? (scene.startingPose ?? scene.poses[0])
        : firstPoseOf(scene);
    const pose = asked && scene.poses.includes(asked) ? asked : starting;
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
        const { shown, middle, tints, rigging, sequence } = focus;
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
                sequence,
                moved: sequence?.stops[0],
                playing:
                    moves === ALL_MOVES
                        ? playFocus(scene, focus, amounts)
                        : playOnly(scene, moves, amounts)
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
            shown: {
                ...still,
                playing:
                    moves === ALL_MOVES
                        ? playRunning(scene)
                        : playOnly(scene, moves, amounts)
            },
            around: all,
            legend: []
        };
    }
    const isPicked = new Set(picked.map(({ id }) => id));
    const legend = labels.map(({ name }, i) => ({
        name,
        color: labelColor(i, colorOf)
    }));
    const labeled = new Map(
        labels.flatMap(({ parts }, i) =>
            partsOf(scene.parts, parts).map(({ id }) => [id, legend[i].color])
        )
    );
    const color = colorOf(PICKED_COLOR);
    const tintOf = (id: string): Tint => ({
        color: labeled.get(id) ?? color,
        isFaint: false
    });
    const isFaint = new Set(
        partsOf(scene.parts, faint ?? []).map(({ id }) => id)
    );
    if (around || faint || held) {
        const fitted = [...parts, ...(held ?? [])];
        const kept = new Set(
            partsOf(scene.parts, [
                ...fitted,
                ...(around ?? []),
                ...(faint ?? [])
            ]).map(({ id }) => id)
        );
        const drawn = scene.parts.filter(({ id }) => kept.has(id));
        const flat = lookAtFlat(scene, drawn, pose);
        return {
            shown: {
                ...still,
                hidden: new Set(
                    scene.parts.flatMap(({ id }) => (kept.has(id) ? [] : [id]))
                ),
                tints: new Map(
                    [...isFaint, ...isPicked].map((id) => [
                        id,
                        isPicked.has(id)
                            ? tintOf(id)
                            : { color: colorOf(REST_COLOR), isFaint: true }
                    ])
                ),
                playing: playOnly(scene, moves, amounts)
            },
            around: flat
                ? kept
                : new Set(partsOf(scene.parts, fitted).map(({ id }) => id)),
            from: flat ?? facing(scene, picked, amounts),
            legend
        };
    }
    return {
        shown: {
            ...still,
            hidden: new Set(
                scene.parts.flatMap(({ id }) => (isPicked.has(id) ? [] : [id]))
            ),
            tints: new Map([...isPicked].map((id) => [id, tintOf(id)])),
            playing: playOnly(scene, moves, amounts)
        },
        around: isPicked,
        from: facing(scene, picked, amounts),
        legend
    };
}

/** One movement, with everything else staying where it is. */
function playOnly(
    scene: AssemblyScene,
    moves: string | undefined,
    amounts: Record<string, number>
): Playing | undefined {
    const { motion } = scene;
    if (!motion?.movers.some(({ id }) => id === moves)) return undefined;
    return playMovement({ ...scene, motion }, { id: moves! }, amounts);
}

/** Square on, where there's nothing but plates that face one way. */
function lookAtFlat(
    { models }: AssemblyScene,
    drawn: ScenePart[],
    pose: string
): Vec3 | undefined {
    const ways = drawn.map((part) => {
        const { plate } = models[part.model];
        return plate && lookAtPlate(plate.normal, turnIn(part, pose));
    });
    const [first] = ways;
    return first && ways.every((way) => way && dot(way, first) > SQUARE)
        ? first
        : undefined;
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
