import {
    directionFrom,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import { Mechanism } from "../../../../skill/src/assembly/motion.ts";
import type {
    AssemblyScene,
    ScenePart,
    SceneSequence
} from "../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import type { CommentView } from "../../../../skill/src/assembly/comment.ts";
import type { Moved, Playing, Tint } from "./assembly-stage";
import {
    mechanismsOf,
    type Movement,
    type MovingMechanism,
    partsMovedBy,
    playMovement
} from "./mechanisms";
import { platesOf } from "./plates";
import {
    hasRigging,
    lookAlong,
    lookAtRigging,
    playRigging,
    riggingOf,
    type RiggingView
} from "./rigging";
import { playSequence } from "./sequences";

const STILL_COLOR = "gray";
const DRIVEN_COLOR = "orange";
/** Much of a robot can be in front of a game piece that's inside it. */
const AROUND_OPACITY = 0.08;
/** A wall it's loaded from can be in front of it too. */
const FIELD_OPACITY = 0.25;

/** What a view shows, with everything else hidden. */
export interface Focus {
    shown: ReadonlySet<string>;
    /** What it's centered on. The middle of what's shown, without. */
    middle?: ReadonlySet<string>;
    tints?: ReadonlyMap<string, Tint>;
    rigging?: RiggingView;
    moving?: {
        mechanisms: MovingMechanism[];
        mechanism: MovingMechanism;
        movement: Movement;
    };
    sequence?: SceneSequence;
}

/** The views there's something to see in. */
export function viewsOf(scene: AssemblyScene): ViewId[] {
    const views: ViewId[] = [];
    if (mechanismsOf(scene).length > 0) views.push("mechanisms");
    if (scene.sequences?.length) views.push("sequences");
    if (hasRigging(scene)) views.push("rigging");
    if (platesOf(scene).length > 0) views.push("plates");
    return views;
}

/** What's in a view, by its id. `movement` is the movement or sequence picked, or the first. */
export function focusOn(
    scene: AssemblyScene,
    view: ViewId | undefined,
    colorOf: (name: string) => string,
    movement?: string
): Focus | undefined {
    switch (view) {
        // Plates are gone through on the whole robot
        case undefined:
        case "plates":
            return undefined;
        case "rigging": {
            const rigging = riggingOf(scene, colorOf);
            return rigging && { ...rigging, rigging };
        }
        case "mechanisms":
            return focusOnMovement(scene, colorOf(STILL_COLOR), movement);
        case "sequences":
            return focusOnSequence(scene, colorOf, movement);
    }
}

function focusOnMovement(
    scene: AssemblyScene,
    stillColor: string,
    picked: string | undefined
): Focus | undefined {
    const mechanisms = mechanismsOf(scene);
    const isPicked = ({ id, lift = [] }: Movement) =>
        id === picked || lift.some((stage) => stage.id === picked);
    const mechanism =
        mechanisms.find(({ movements }) => movements.some(isPicked)) ??
        mechanisms.at(0);
    if (!mechanism) return undefined;
    const { movements } = mechanism;
    const movement = movements.find(isPicked) ?? movements[0];
    const { all, moving } = partsMovedBy(scene, mechanism, movement);
    const still = all.filter((id) => !moving.has(id));
    return {
        shown: new Set(all),
        tints: new Map(
            still.map((id) => [id, { color: stillColor, isFaint: true }])
        ),
        moving: { mechanisms, mechanism, movement }
    };
}

/** The whole robot, see-through around a game piece and what drives it. */
function focusOnSequence(
    { sequences = [], parts }: AssemblyScene,
    colorOf: (name: string) => string,
    picked: string | undefined
): Focus | undefined {
    const sequence =
        sequences.find(({ name }) => name === picked) ?? sequences.at(0);
    if (!sequence) return undefined;
    const { piece } = sequence;
    const others = new Set(piece?.shownBy.filter((id) => id !== piece.part));
    const shown = parts.filter(({ id }) => !others.has(id));
    const around = {
        color: colorOf(STILL_COLOR),
        isFaint: true,
        opacity: AROUND_OPACITY
    };
    const driving = { color: colorOf(DRIVEN_COLOR), isFaint: false };
    const tintOf = ({ id, category }: ScenePart): [string, Tint][] => {
        if (piece?.touching.includes(id)) return [[id, driving]];
        if (id === piece?.part) return [];
        const isField = category === "game-piece";
        return [[id, isField ? { ...around, opacity: FIELD_OPACITY } : around]];
    };
    return {
        shown: new Set(shown.map(({ id }) => id)),
        tints: piece && new Map(shown.flatMap(tintOf)),
        sequence
    };
}

/** What's drawn of a view's tints, where someone can turn off what it picks out. */
export function tintsOf(
    { tints, sequence }: Focus,
    isHighlighted: boolean,
    colorOf: (name: string) => string
): ReadonlyMap<string, Tint> | undefined {
    if (isHighlighted) return tints;
    return sequence ? undefined : plainTints(tints, colorOf);
}

/** A view's tints without what it picks out in color: what's faint is gray, and the rest is as it's made. */
export function plainTints(
    tints: ReadonlyMap<string, Tint> | undefined,
    colorOf: (name: string) => string
): ReadonlyMap<string, Tint> {
    const faint = [...(tints ?? [])].filter(([, { isFaint }]) => isFaint);
    const color = colorOf(STILL_COLOR);
    return new Map(faint.map(([id, tint]) => [id, { ...tint, color }]));
}

/** What a view plays, with everything else at these amounts. */
export function playFocus(
    scene: AssemblyScene,
    { rigging, moving, sequence }: Focus,
    amounts: Moved
): Playing | undefined {
    if (sequence) return playSequence(sequence);
    if (rigging) return playRigging(scene, amounts);
    const { motion } = scene;
    if (!moving || !motion) return undefined;
    return playMovement({ ...scene, motion }, moving.movement, amounts);
}

/** Where a view is best looked at from. Wherever it's looked at from already, without. */
export function lookAtFocus(
    scene: AssemblyScene,
    { rigging, moving }: Focus,
    amounts: Moved
): CommentView["direction"] | undefined {
    const { motion } = scene;
    if (rigging) return lookAtRigging(scene, amounts);
    if (moving?.movement.driver.type !== "turn" || !motion) return undefined;
    const joint = motion.joints.findIndex(
        ({ mover }) => motion.movers[mover].id === moving.movement.id
    );
    const { position } = new Mechanism(motion).moveTo(amounts);
    const axis: Vec3 = motion.joints[joint].axis;
    return lookAlong(directionFrom(position.joints[joint], axis));
}
