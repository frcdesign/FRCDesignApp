import {
    type ChangeGroup,
    type ChangeKind,
    diffScenes,
    groupChanges
} from "../../../../skill/src/assembly/diff.ts";
import type {
    Held,
    MotionJoint,
    Mover,
    Place
} from "../../../../skill/src/assembly/motion.ts";
import type {
    AssemblyScene,
    SceneModel,
    SceneMotion,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { Tint } from "../assemblies/assembly-stage";

/** Two versions drawn as one. */
export interface Compared {
    /** The newer, with what the older had in other places or not at all. */
    scene: AssemblyScene;
    groups: ComparedGroup[];
    tints: ReadonlyMap<string, Tint>;
    /** The parts of only one version, by id. */
    onlyBefore: ReadonlySet<string>;
    onlyAfter: ReadonlySet<string>;
}

export interface ComparedGroup extends ChangeGroup {
    /** Its parts' ids in the scene, as they were and are. */
    parts: string[];
    was?: SceneModel;
    now?: SceneModel;
}

/** Blue is what's selected everywhere else. */
export const CHANGE_COLOR: Record<ChangeKind, string> = {
    added: "green",
    removed: "red",
    changed: "orange",
    moved: "violet"
};

/** No file's part can start with it, since a slash parts names. */
const BEFORE = "/";

export function compareScenes(
    before: AssemblyScene,
    after: AssemblyScene,
    colorOf: (kind: ChangeKind) => string
): Compared {
    const changes = diffScenes(before, after);
    const tints = new Map<string, Tint>();
    const old: ScenePart[] = [];
    for (const change of changes) {
        const color = colorOf(change.kind);
        if (change.after) tints.set(change.after.id, { color, isFaint: false });
        if (!change.before) continue;
        const { id, entry } = change.before;
        old.push({ ...change.before, id: BEFORE + id, entry: BEFORE + entry });
        tints.set(BEFORE + id, { color, isFaint: true });
    }
    const groups = groupChanges(changes, before, after).map((group) => {
        const [{ before: was, after: now }] = group.changes;
        return {
            ...group,
            parts: group.changes.flatMap(({ before, after }) => [
                ...(before ? [BEFORE + before.id] : []),
                ...(after ? [after.id] : [])
            ]),
            was: was && before.models[was.model],
            now: now && after.models[now.model]
        };
    });
    return {
        scene: withOld(after, before, old),
        groups,
        tints,
        onlyBefore: new Set(old.map(({ id }) => id)),
        onlyAfter: new Set(
            changes.flatMap(({ after }) => (after ? [after.id] : []))
        )
    };
}

/** A scene with some of another's parts, and only the models and packs those need. */
function withOld(
    scene: AssemblyScene,
    from: AssemblyScene,
    parts: ScenePart[]
): AssemblyScene {
    const packs = [...(scene.packs ?? [])];
    const models = [...scene.models];
    const places = new Map<number, number>();
    const placeOf = (index: number): number => {
        const known = places.get(index);
        if (known !== undefined) return known;
        const model = from.models[index];
        const place = models.push({
            ...model,
            packed: model.packed && [
                packPlace(from.packs![model.packed[0]]),
                model.packed[1]
            ]
        });
        places.set(index, place - 1);
        return place - 1;
    };
    // The two share every pack that didn't change
    const packPlace = (file: string): number => {
        const known = packs.indexOf(file);
        return known < 0 ? packs.push(file) - 1 : known;
    };
    const { motion, placeIn } = withMotion(scene.motion, from.motion);
    const added = parts.map((part) => ({
        ...part,
        model: placeOf(part.model),
        place: part.place && placeIn(part.place)
    }));
    return {
        ...scene,
        models,
        packs,
        motion,
        parts: [...scene.parts, ...added]
    };
}

const STILL: SceneMotion = { movers: [], joints: [], linkages: [], poses: {} };

/** Two motions as one, each moving its own parts, and where the second's places are in it. */
function withMotion(
    own: SceneMotion = STILL,
    old: SceneMotion = STILL
): { motion: SceneMotion; placeIn: (place: Place) => Place } {
    const [movers, joints] = [own.movers.length, own.joints.length];
    const jointIn = (joint: number | undefined) =>
        joint === undefined ? undefined : joint + joints;
    const heldIn = (held: Held): Held => ({
        ...held,
        joint: jointIn(held.joint)
    });
    const bothIn = ([a, b]: [Held, Held]): [Held, Held] => [
        heldIn(a),
        heldIn(b)
    ];
    const poses = Object.keys({ ...own.poses, ...old.poses }).map((pose) => [
        pose,
        {
            ...own.poses[pose],
            ...Object.fromEntries(
                Object.entries(old.poses[pose] ?? {}).map(([id, amount]) => [
                    BEFORE + id,
                    amount
                ])
            )
        }
    ]);
    return {
        motion: {
            movers: [
                ...own.movers,
                ...old.movers.map((mover): Mover => {
                    const { id, follows, limits } = mover;
                    return {
                        ...mover,
                        id: BEFORE + id,
                        follows: follows && {
                            ...follows,
                            mover: follows.mover + movers,
                            also: follows.also?.map((each) => each + movers)
                        },
                        limits: limits?.map((limit) => ({
                            ...limit,
                            while: {
                                ...limit.while,
                                mover: limit.while.mover + movers
                            }
                        }))
                    };
                })
            ],
            joints: [
                ...own.joints,
                ...old.joints.map(
                    (joint): MotionJoint => ({
                        ...joint,
                        mover: joint.mover + movers,
                        parent: jointIn(joint.parent)
                    })
                )
            ],
            linkages: [
                ...own.linkages,
                ...old.linkages.map(({ id, joins, solves: [a, b] }) => ({
                    id: BEFORE + id,
                    joins: bothIn(joins),
                    solves: [a + movers, b + movers] as [number, number]
                }))
            ],
            poses: Object.fromEntries(poses) as SceneMotion["poses"]
        },
        placeIn: (place) => {
            if ("chain" in place) {
                return { ...place, chain: place.chain.map(heldIn) };
            }
            if ("strip" in place) {
                return { ...place, strip: bothIn(place.strip) };
            }
            if ("rope" in place) {
                return { ...place, rope: place.rope.map(heldIn) };
            }
            if ("loop" in place) {
                return { ...place, loop: bothIn(place.loop) };
            }
            if ("run" in place) return { run: bothIn(place.run) };
            if ("paths" in place) {
                return {
                    own: heldIn(place.own),
                    paths: place.paths.map(({ mover, stops }) => ({
                        mover: mover + movers,
                        stops: stops.map(({ at, around }) => ({
                            at: heldIn(at),
                            around: around && heldIn(around)
                        }))
                    }))
                };
            }
            return heldIn(place);
        }
    };
}
