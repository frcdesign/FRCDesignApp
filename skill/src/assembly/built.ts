/**
 * A robot's parts as they were built, kept with its files, so that whoever edits it next builds only what they change.
 * A leaf but for types.
 */
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import type { FeatureName } from "../library.ts";
import type { Frame } from "./frames.ts";
import type { Geometry } from "./geometry.ts";
import type { Model } from "./load.ts";
import { ArrayReader, ArrayWriter } from "./mesh-pack.ts";

/** Raised when a `Model` changes, so that parts built before it are built again. */
const FORMAT = 1;
/** In millimeters: finer than any check looks. */
const POINT_STEP = 1e-5;
const NORMAL_STEP = 1e-5;

/** Where a mesh already is among a published robot's packs, by its pack's hash. */
export interface PublishedMesh {
    pack: string;
    at: number;
}

/** A model whose dialog and looks are said rather than held. */
export interface BuiltModel extends Omit<
    Model,
    "geometry" | "connectors" | "made" | "drawn"
> {
    geometry: Omit<Geometry, "mesh">;
    connectors: [string, Frame[]][];
    made?: { feature?: FeatureName; settings: Record<string, string> };
    looks: Pick<PageMesh, "bounds" | "metallic" | "mateConnectors">;
    mesh: PublishedMesh;
}

interface BuiltPack<Whole, Floats> {
    format: number;
    models: {
        model: BuiltModel;
        points: Floats;
        corners: Whole;
        normals: Floats;
    }[];
}

/** Several models, given where each one's mesh is published. */
export function packBuilt(
    models: readonly { model: Model; mesh: PublishedMesh }[]
): Uint8Array {
    const writer = new ArrayWriter();
    return writer.finish({
        format: FORMAT,
        models: models.map(({ model, mesh: published }) => {
            const { geometry, connectors, made, drawn, ...rest } = model;
            const { mesh, holes, shanks, bounds: size } = geometry;
            const { bounds, metallic, mateConnectors } = drawn!.page;
            const { points, corners } = sharedPoints(mesh.triangles);
            return {
                model: {
                    ...rest,
                    geometry: { holes, shanks, bounds: size },
                    connectors: [...connectors],
                    ...(made && {
                        made: { feature: made.feature, settings: made.settings }
                    }),
                    looks: { bounds, metallic, mateConnectors },
                    mesh: published
                },
                points: writer.add(points, 3),
                corners: writer.add(corners, 1),
                normals: writer.addFloats(mesh.normals, NORMAL_STEP)
            };
        })
    } satisfies BuiltPack<number, number>);
}

/** None where they were built for another version of this. */
export function unpackBuilt(
    pack: ArrayBuffer
): { model: BuiltModel; mesh: Geometry["mesh"] }[] {
    const reader = new ArrayReader<BuiltPack<number, number>>(pack);
    if (reader.lengths.format !== FORMAT) return [];
    return reader.lengths.models.map(({ model, ...lengths }) => {
        const points = reader.read(
            new Float64Array(lengths.points),
            3,
            POINT_STEP
        );
        const corners = reader.read(new Uint32Array(lengths.corners), 1, 1);
        const normals = reader.read(
            new Float64Array(lengths.normals),
            3,
            NORMAL_STEP
        );
        const triangles = new Float64Array(corners.length * 3);
        corners.forEach((corner, i) => {
            for (let k = 0; k < 3; k++) {
                triangles[i * 3 + k] = points[corner * 3 + k];
            }
        });
        return { model, mesh: { triangles, normals } };
    });
}

/** Each corner once, and which one each of the triangles' is. */
function sharedPoints(triangles: Float64Array) {
    const found = new Map<string, number>();
    const points: number[] = [];
    const corners = new Int32Array(triangles.length / 3);
    for (let i = 0; i < corners.length; i++) {
        const at = [0, 1, 2].map((k) =>
            Math.round(triangles[i * 3 + k] / POINT_STEP)
        );
        const key = at.join();
        let index = found.get(key);
        if (index === undefined) {
            index = found.size;
            found.set(key, index);
            points.push(...at);
        }
        corners[i] = index;
    }
    return { points: Int32Array.from(points), corners };
}
