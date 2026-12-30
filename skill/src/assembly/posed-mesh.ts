import type {
    Highlights,
    MeshDecal,
    PartMesh,
    Primitive
} from "../../../fs/src/cli/part-mesh.ts";
import { directionFrom, type Frame, pointFrom, type Vec3 } from "./frames.ts";
import { type Assembly, drawnOf, type Model } from "./load.ts";

const MM = 1000;

function each(
    values: readonly number[],
    move: (point: Vec3) => Vec3
): number[] {
    const moved: number[] = [];
    for (let i = 0; i < values.length; i += 3) {
        moved.push(...move([values[i], values[i + 1], values[i + 2]]));
    }
    return moved;
}

/**
 * Every part of an assembly in one mesh, in meters as `render` takes it. What's see-through is a highlight, the only thing
 * `render` blends.
 */
export function posedMesh(
    { parts, placed, isLeftOut }: Assembly,
    pose: string
): PartMesh {
    const frames = placed(pose);
    const primitives: Primitive[] = [];
    const decals: MeshDecal[] = [];
    const edges: Vec3[][] = [];
    const clear: Highlights = { primitives: [], lines: [], occluded: true };
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    parts.forEach((part, i) => {
        if (isLeftOut(part, pose)) return;
        const { model } = part;
        const { mesh } = drawnOf(model);
        const at = frames[i];
        const inMeters: Frame = {
            ...at,
            origin: at.origin.map((value) => value / MM) as Vec3
        };
        const point = (p: Vec3) => pointFrom(inMeters, p);
        for (const { color, positions, normals, indices } of mesh.primitives) {
            const isClear = color[3] < 1;
            (isClear ? clear.primitives : primitives).push({
                color,
                positions: each(positions, point),
                normals: each(normals, (normal) => directionFrom(at, normal)),
                indices
            });
        }
        for (const decal of mesh.decals ?? []) {
            decals.push({
                ...decal,
                positions: each(decal.positions, point),
                normals: each(decal.normals, (normal) =>
                    directionFrom(at, normal)
                )
            });
        }
        const drawn = mesh.edges.map((edge) => edge.map(point));
        edges.push(...drawn);
        const seen = mesh.primitives.find(({ color }) => color[3] < 1);
        if (seen) clear.lines.push({ color: seen.color, edges: drawn });
        const bounds = meshBounds(model, at);
        for (const axis of [0, 1, 2]) {
            least[axis] = Math.min(least[axis], bounds[0][axis] / MM);
            most[axis] = Math.max(most[axis], bounds[1][axis] / MM);
        }
    });
    return {
        primitives,
        ...(decals.length ? { decals } : {}),
        edges,
        highlights: clear.primitives.length ? clear : undefined,
        mateConnectors: [],
        bounds: [least, most],
        metallic: 0
    };
}

/** What a part spans where it's placed, in millimeters. */
export function meshBounds(model: Model, at: Frame): [Vec3, Vec3] {
    const { triangles } = model.geometry.mesh;
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < triangles.length; i += 3) {
        const p = pointFrom(at, [
            triangles[i],
            triangles[i + 1],
            triangles[i + 2]
        ]);
        for (const axis of [0, 1, 2]) {
            least[axis] = Math.min(least[axis], p[axis]);
            most[axis] = Math.max(most[axis], p[axis]);
        }
    }
    return [least, most];
}
