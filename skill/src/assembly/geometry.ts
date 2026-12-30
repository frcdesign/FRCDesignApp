import type { Solids } from "../../../fs/src/eval/solids.ts";
import {
    add,
    directionFrom,
    dot,
    type Frame,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "./frames.ts";

/** How far a part's triangles are from its surface at most, in millimeters. */
const DEFLECTION = 0.02;
const MAX_TURN = 0.2;
/** A hole or shank is round all the way around, but where a keyway or split cuts it. */
const SECTORS = 16;
const FEWEST_SECTORS = 12;

/** A part's triangles, in millimeters in its own axes. */
export interface Mesh {
    /** Nine numbers a triangle. */
    triangles: Float64Array;
    /** Three a triangle, out of the part. */
    normals: Float64Array;
}

/** A round hole through a part, or a round boss or shank on it, from `start` to `end` along its axis. */
export interface Round {
    radius: number;
    start: Vec3;
    end: Vec3;
}

export interface Geometry {
    mesh: Mesh;
    holes: Round[];
    shanks: Round[];
    bounds: [Vec3, Vec3];
}

interface RoundFace {
    radius: number;
    axis: Vec3;
    /** On the axis, nearest the origin. */
    foot: Vec3;
    isHole: boolean;
    points: Vec3[];
}

export function geometryOf(
    solids: Solids,
    handles: readonly number[],
    { deflection, turn } = { deflection: DEFLECTION, turn: MAX_TURN }
): Geometry {
    const triangles: number[] = [];
    const normals: number[] = [];
    const faces: RoundFace[] = [];
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const handle of handles) {
        const meshed = solids.mesh(handle, deflection / 1000, turn);
        for (const [face, mesh] of meshed) {
            const points: Vec3[] = [];
            for (let i = 0; i < mesh.positions.length; i += 3) {
                const p: Vec3 = [
                    mesh.positions[i] * 1000,
                    mesh.positions[i + 1] * 1000,
                    mesh.positions[i + 2] * 1000
                ];
                points.push(p);
                for (const axis of [0, 1, 2]) {
                    least[axis] = Math.min(least[axis], p[axis]);
                    most[axis] = Math.max(most[axis], p[axis]);
                }
            }
            for (let i = 0; i < mesh.indices.length; i += 3) {
                const at = [0, 1, 2].map((k) => mesh.indices[i + k]);
                for (const index of at) triangles.push(...points[index]);
                const sum = at
                    .map(
                        (index): Vec3 => [
                            mesh.normals[index * 3],
                            mesh.normals[index * 3 + 1],
                            mesh.normals[index * 3 + 2]
                        ]
                    )
                    .reduce(add);
                normals.push(...scale(sum, 1 / (norm(sum) || 1)));
            }
            const surface = solids.unsided(face);
            if (surface.type !== "cylinder" || !points.length) continue;
            const origin = scale(surface.origin, 1000);
            const axis = upward(surface.axis);
            const foot = sub(origin, scale(axis, dot(origin, axis)));
            const out = sub(
                points[0],
                add(origin, scale(axis, dot(sub(points[0], origin), axis)))
            );
            const normal: Vec3 = [
                mesh.normals[0],
                mesh.normals[1],
                mesh.normals[2]
            ];
            faces.push({
                radius: surface.radius * 1000,
                axis,
                foot,
                isHole: dot(out, normal) < 0,
                points
            });
        }
    }
    const rounds = joined(faces);
    return {
        mesh: {
            triangles: Float64Array.from(triangles),
            normals: Float64Array.from(normals)
        },
        holes: rounds.filter((each) => each.isHole).map(toRound),
        shanks: rounds.filter((each) => !each.isHole).map(toRound),
        bounds: [least, most]
    };
}

/** An axis one way, whichever way its face has it. */
function upward(axis: Vec3): Vec3 {
    const largest = axis.reduce((a, b) =>
        Math.abs(b) > Math.abs(a) + 1e-6 ? b : a
    );
    return largest < 0 ? scale(axis, -1) : axis;
}

interface JoinedRound extends Round {
    isHole: boolean;
}

function toRound({ radius, start, end }: JoinedRound): Round {
    return { radius, start, end };
}

/** Faces of one cylinder put back together, where they go around it. */
function joined(faces: readonly RoundFace[]): JoinedRound[] {
    const groups: RoundFace[][] = [];
    for (const face of faces) {
        const group = groups.find(
            ([first]) =>
                first.isHole === face.isHole &&
                Math.abs(first.radius - face.radius) < 0.01 &&
                dot(first.axis, face.axis) > 1 - 1e-6 &&
                norm(sub(first.foot, face.foot)) < 0.01
        );
        if (group) group.push(face);
        else groups.push([face]);
    }
    return groups.flatMap((group) => {
        const [{ axis, foot, radius, isHole }] = group;
        const spans = group.map((face) => {
            const at = face.points.map((point) => dot(point, axis));
            return { face, from: Math.min(...at), to: Math.max(...at) };
        });
        spans.sort((a, b) => a.from - b.from);
        // A tube's two walls each have their own hole
        const runs: (typeof spans)[] = [];
        let reached = -Infinity;
        for (const span of spans) {
            if (span.from > reached + 0.05) runs.push([]);
            runs.at(-1)!.push(span);
            reached = Math.max(reached, span.to);
        }
        return runs.flatMap((run): JoinedRound[] => {
            if (coverage(run.map(({ face }) => face)) < FEWEST_SECTORS) {
                return [];
            }
            const from = Math.min(...run.map((span) => span.from));
            const to = Math.max(...run.map((span) => span.to));
            return [
                {
                    radius,
                    isHole,
                    start: add(foot, scale(axis, from)),
                    end: add(foot, scale(axis, to))
                }
            ];
        });
    });
}

/** How many of the sectors around their axis faces reach across. */
function coverage(faces: readonly RoundFace[]): number {
    const [{ axis, foot }] = faces;
    const x = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const across = sub(x as Vec3, scale(axis, dot(x as Vec3, axis)));
    const right = scale(across, 1 / norm(across));
    const up: Vec3 = [
        axis[1] * right[2] - axis[2] * right[1],
        axis[2] * right[0] - axis[0] * right[2],
        axis[0] * right[1] - axis[1] * right[0]
    ];
    const reached = new Set<number>();
    for (const { points } of faces) {
        for (const point of points) {
            const out = sub(point, foot);
            const turn = Math.atan2(dot(out, up), dot(out, right));
            reached.add(
                Math.floor(((turn / (2 * Math.PI) + 1) % 1) * SECTORS) % SECTORS
            );
        }
    }
    return reached.size;
}

/** Several shapes as one, each where it is. */
export function together(
    shapes: readonly { geometry: Geometry; at: Frame }[]
): Geometry {
    const moveAll = (values: ArrayLike<number>, move: (value: Vec3) => Vec3) =>
        Array.from({ length: values.length / 3 }, (_, i) =>
            move([values[i * 3], values[i * 3 + 1], values[i * 3 + 2]])
        ).flat();
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    const triangles: number[] = [];
    const normals: number[] = [];
    for (const { geometry, at } of shapes) {
        const { mesh } = geometry;
        const points = moveAll(mesh.triangles, (point) => pointFrom(at, point));
        points.forEach((value, i) => {
            least[i % 3] = Math.min(least[i % 3], value);
            most[i % 3] = Math.max(most[i % 3], value);
            triangles.push(value);
        });
        for (const value of moveAll(mesh.normals, (normal) =>
            directionFrom(at, normal)
        )) {
            normals.push(value);
        }
    }
    const roundsOf = (pick: "holes" | "shanks") =>
        shapes.flatMap(({ geometry, at }) =>
            geometry[pick].map((round) => ({
                ...round,
                start: pointFrom(at, round.start),
                end: pointFrom(at, round.end)
            }))
        );
    return {
        mesh: {
            triangles: new Float64Array(triangles),
            normals: new Float64Array(normals)
        },
        holes: roundsOf("holes"),
        shanks: roundsOf("shanks"),
        bounds: [least, most]
    };
}
