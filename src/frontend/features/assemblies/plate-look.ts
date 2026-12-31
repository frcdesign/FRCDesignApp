import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import {
    cross,
    directionFrom,
    dot,
    type Frame,
    inverse,
    scale,
    unit,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import {
    fromBase64,
    type PackedMesh
} from "../../../../skill/src/assembly/mesh-pack.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { Plate } from "./plates";

const UP: Vec3 = [0, 0, 1];
/** The side of a robot that's looked at unless something says otherwise: its front, right and top. */
const NEAR: Vec3 = [1, -1, 1];
/** How much of a picture is left empty on each side. */
const MARGIN = 0.03;

/** Which way a part's axes point in a pose. */
export function turnIn({ placed }: ScenePart, pose: string): Frame {
    const at = placed[pose] ?? Object.values(placed)[0]!;
    const [x, y, z] = [0, 3, 6].map((i) => at.slice(i, i + 3) as Vec3);
    return { origin: [0, 0, 0], x, y, z };
}

/** A plate where it is on the robot, with nothing else, so nothing there is to move or turn it. */
export function plateAlone(
    { name, units }: AssemblyScene,
    { model }: Plate,
    { id, entry, category, placed }: ScenePart,
    pose: string
): AssemblyScene {
    return {
        name,
        units,
        poses: [pose],
        models: [model],
        parts: [{ id, entry, category, placed, model: 0 }],
        assemblies: [],
        folders: []
    };
}

/** Which way to look at a plate on the robot, square on: from its right, its front or above. */
export function lookAtPlate(normal: Vec3, turn: Frame): Vec3 {
    const facing = directionFrom(turn, normal);
    return dot(facing, NEAR) < 0 ? scale(facing, -1) : facing;
}

/** Draws a plate square on, as it's turned on the robot. */
export function drawPlate(
    canvas: HTMLCanvasElement,
    mesh: PageMesh | PackedMesh,
    turn: Frame,
    from: Vec3,
    colors: { face: string; edge: string }
): void {
    const context = canvas.getContext("2d");
    if (!context) return;
    const level = cross(UP, from);
    const right: Vec3 = Math.hypot(...level) < 1e-3 ? [1, 0, 0] : unit(level);
    const up = cross(from, right);
    // The picture's axes in the part's own, so that each point is only two sums
    const [u, v] = [right, up].map((way) => directionFrom(inverse(turn), way));
    const flat = (points: Float32Array) => {
        const out = new Float32Array((points.length / 3) * 2);
        for (let i = 0, k = 0; i < points.length; i += 3) {
            const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
            out[k++] = x * u[0] + y * u[1] + z * u[2];
            out[k++] = -(x * v[0] + y * v[1] + z * v[2]);
        }
        return out;
    };
    const faces = mesh.primitives.map(({ positions, indices }) => ({
        points: flat(floatsOf(positions)),
        indices:
            typeof indices === "string"
                ? new Uint32Array(fromBase64(indices))
                : indices
    }));
    const low = [Infinity, Infinity];
    const high = [-Infinity, -Infinity];
    for (const { points } of faces) {
        for (let i = 0; i < points.length; i++) {
            low[i % 2] = Math.min(low[i % 2], points[i]);
            high[i % 2] = Math.max(high[i % 2], points[i]);
        }
    }
    const { width, height } = canvas;
    const free = 1 - 2 * MARGIN;
    const zoom = Math.min(
        (width * free) / (high[0] - low[0]),
        (height * free) / (high[1] - low[1])
    );
    const x = (value: number) =>
        width / 2 + (value - (low[0] + high[0]) / 2) * zoom;
    const y = (value: number) =>
        height / 2 + (value - (low[1] + high[1]) / 2) * zoom;

    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (const { points, indices } of faces) {
        for (let i = 0; i < indices.length; i += 3) {
            const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
            const [ax, ay] = [points[2 * a], points[2 * a + 1]];
            const [bx, by] = [points[2 * b], points[2 * b + 1]];
            const [cx, cy] = [points[2 * c], points[2 * c + 1]];
            // Only those facing this way: the rest are under them
            if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) >= 0) continue;
            context.moveTo(x(ax), y(ay));
            context.lineTo(x(bx), y(by));
            context.lineTo(x(cx), y(cy));
        }
    }
    context.fillStyle = colors.face;
    context.fill();
    if (!mesh.edges) return;
    const edges = flat(floatsOf(mesh.edges));
    context.beginPath();
    for (let i = 0; i < edges.length; i += 4) {
        context.moveTo(x(edges[i]), y(edges[i + 1]));
        context.lineTo(x(edges[i + 2]), y(edges[i + 3]));
    }
    context.strokeStyle = colors.edge;
    context.lineWidth = Math.max(1, width / 400);
    context.stroke();
}

function floatsOf(values: string | Float32Array): Float32Array {
    return typeof values === "string"
        ? new Float32Array(fromBase64(values))
        : values;
}
