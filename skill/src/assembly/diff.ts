/** What changed from one version of an assembly to another. A leaf: the viewer reads it too. */
import type { AssemblyScene, ScenePart } from "./scene.ts";

export type ChangeKind = "added" | "removed" | "changed" | "moved";

export interface PartChange {
    kind: ChangeKind;
    /** Absent for one that's added. */
    before?: ScenePart;
    /** Absent for one that's removed. */
    after?: ScenePart;
    /** Where it's furthest from where it was, for one that's in both. */
    move?: Move;
}

export interface Move {
    /** 0 for one that only turned. */
    meters: number;
    pose: string;
}

/** The same change to every copy of a part, or to a whole assembly. */
export interface ChangeGroup {
    kind: ChangeKind;
    /** An entry's or an assembly's. */
    id: string;
    changes: PartChange[];
    isAssembly: boolean;
}

/** In meters. Closer than this is where it was. */
const SAME_PLACE = 1e-5;
const SAME_AXIS = 1e-4;

export function diffScenes(
    before: AssemblyScene,
    after: AssemblyScene
): PartChange[] {
    const poses = after.poses.filter((pose) => before.poses.includes(pose));
    // One published by an older command doesn't say which shapes are the same
    const hasShapes = [...before.models, ...after.models].every(
        ({ shape }) => shape !== undefined
    );
    const looks = (scene: AssemblyScene) => {
        const models = scene.models.map(
            ({ shape, name, partNumber, massGrams, bounds }) =>
                hasShapes
                    ? shape
                    : JSON.stringify([name, partNumber, massGrams, bounds])
        );
        return ({ model, modified = "", place }: ScenePart) => {
            const path =
                place &&
                ("chain" in place || "rope" in place || "loop" in place)
                    ? JSON.stringify(place.path)
                    : "";
            return `${models[model]} ${modified} ${path}`;
        };
    };
    const [lookBefore, lookAfter] = [looks(before), looks(after)];
    const moveOf = (from: ScenePart, to: ScenePart) =>
        furthest(from, to, poses);

    const old = new Map(before.parts.map((part) => [part.id, part]));
    const isSame = (part: ScenePart) => {
        const was = old.get(part.id);
        return (
            was !== undefined &&
            lookBefore(was) === lookAfter(part) &&
            !moveOf(was, part)
        );
    };
    const left = after.parts.filter((part) => {
        if (!isSame(part)) return true;
        old.delete(part.id);
        return false;
    });

    // A copy taken out renumbers those after it, and a new name moves nothing
    const byPlace = new Map<string, string[]>();
    const placeKey = (look: string, part: ScenePart) =>
        JSON.stringify([look, poses.map((pose) => rounded(part.placed[pose]))]);
    for (const part of old.values()) {
        const key = placeKey(lookBefore(part), part);
        byPlace.set(key, [...(byPlace.get(key) ?? []), part.id]);
    }
    const fresh = left.filter((part) => {
        const renamed = byPlace.get(placeKey(lookAfter(part), part))?.shift();
        return renamed === undefined || !old.delete(renamed);
    });

    const changes = fresh.map((part): PartChange => {
        const was = old.get(part.id);
        if (!was) return { kind: "added", after: part };
        old.delete(part.id);
        return {
            kind: lookBefore(was) === lookAfter(part) ? "moved" : "changed",
            before: was,
            after: part,
            move: moveOf(was, part)
        };
    });
    return [
        ...changes,
        ...[...old.values()].map((part): PartChange => {
            return { kind: "removed", before: part };
        })
    ];
}

/** Changes as people think of them: a whole assembly that moved is one, and so are a part's copies. */
export function groupChanges(
    changes: readonly PartChange[],
    before: AssemblyScene,
    after: AssemblyScene
): ChangeGroup[] {
    const countIn = (id: string, kind: ChangeKind) => {
        const { parts } = kind === "removed" ? before : after;
        return parts.filter((part) => part.id.startsWith(`${id}/`)).length;
    };
    // The outermost first, which takes those inside it
    const assemblies = [
        ...new Set(
            [...after.assemblies, ...before.assemblies].map(({ id }) => id)
        )
    ].sort((a, b) => a.split("/").length - b.split("/").length);
    const groups: ChangeGroup[] = [];
    let left = [...changes];
    for (const id of assemblies) {
        const inside = left.filter((each) =>
            partOf(each).id.startsWith(`${id}/`)
        );
        if (!inside.length) continue;
        const [{ kind }] = inside;
        const isWhole =
            kind !== "changed" &&
            inside.every((each) => each.kind === kind) &&
            inside.length === countIn(id, kind);
        if (!isWhole) continue;
        groups.push({ kind, id, changes: inside, isAssembly: true });
        left = left.filter((each) => !inside.includes(each));
    }
    const entries = new Map<string, ChangeGroup>();
    for (const change of left) {
        const { kind } = change;
        const { entry: id } = partOf(change);
        const key = `${kind} ${id}`;
        const group = entries.get(key) ?? {
            kind,
            id,
            changes: [],
            isAssembly: false
        };
        group.changes.push(change);
        entries.set(key, group);
    }
    return [...groups, ...entries.values()].sort(
        (a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)
    );
}

export const KINDS: readonly ChangeKind[] = [
    "added",
    "removed",
    "changed",
    "moved"
];

/** The furthest any of them moved. */
export function groupMove({ changes }: ChangeGroup): Move | undefined {
    return changes
        .flatMap(({ move }) => move ?? [])
        .sort((a, b) => b.meters - a.meters)
        .at(0);
}

function partOf({ before, after }: PartChange): ScenePart {
    return (after ?? before)!;
}

/** Undefined for one that's where it was in every pose. */
function furthest(
    from: ScenePart,
    to: ScenePart,
    poses: readonly string[]
): Move | undefined {
    let found: Move | undefined;
    for (const pose of poses) {
        const [a, b] = [from.placed[pose], to.placed[pose]];
        if (!a && !b) continue;
        const meters =
            a && b ? Math.hypot(...[9, 10, 11].map((i) => a[i] - b[i])) : 0;
        const isStill =
            a &&
            b &&
            meters < SAME_PLACE &&
            a
                .slice(0, 9)
                .every((value, i) => Math.abs(value - b[i]) < SAME_AXIS);
        if (isStill) continue;
        const moved = { meters: meters < SAME_PLACE ? 0 : meters, pose };
        if (!found || moved.meters > found.meters) found = moved;
    }
    return found;
}

function rounded(at: number[] | undefined): number[] | undefined {
    return at?.map((value, i) =>
        Math.round(value / (i < 9 ? SAME_AXIS : SAME_PLACE))
    );
}
