import {
    BufferAttribute,
    BufferGeometry,
    type Camera,
    Color,
    DataTexture,
    DirectionalLight,
    DoubleSide,
    Group,
    HemisphereLight,
    LineBasicMaterial,
    LinearFilter,
    LinearMipmapLinearFilter,
    LineSegments,
    type Material,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    type Object3D,
    type Scene,
    SRGBColorSpace,
    type Texture,
    Vector3
} from "three";
import {
    type CosmeticThread,
    THREAD_SHADER
} from "../../../../fs/src/cli/cosmetic-thread.ts";
import type { PageMesh } from "../../../../fs/src/cli/page-mesh.ts";
import { decodePng, pngOf } from "../../../../fs/src/util/png.ts";
import {
    fromBase64,
    type PackedMesh
} from "../../../../skill/src/assembly/mesh-pack.ts";

export const EDGE_COLOR = 0x14181d;

export type DrawnMesh = PageMesh | PackedMesh;

function insertAfterIncludes(
    source: string,
    parts: Record<string, string>
): string {
    return Object.entries(parts).reduce(
        (code, [name, part]) =>
            code.replace(`#include <${name}>`, (line) => `${line}\n${part}`),
        source
    );
}

/** Draws a cosmetic thread on its face, as the thumbnail does. */
function addThread(material: Material, thread: CosmeticThread): void {
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
            threadOrigin: { value: new Vector3(...thread.origin) },
            threadAxis: { value: new Vector3(...thread.axis) },
            threadXAxis: { value: new Vector3(...thread.xAxis) },
            threadPitch: { value: thread.pitch },
            threadDepth: { value: thread.depth }
        });
        shader.vertexShader = insertAfterIncludes(
            shader.vertexShader,
            THREAD_SHADER.vertex
        );
        shader.fragmentShader = insertAfterIncludes(
            shader.fragmentShader,
            THREAD_SHADER.fragment
        );
    };
}

export function floatsOf(
    values: DrawnMesh["edges"]
): Float32Array<ArrayBuffer> {
    return typeof values === "string"
        ? new Float32Array(fromBase64(values))
        : values;
}

function vectors(values: DrawnMesh["edges"]): BufferAttribute {
    return new BufferAttribute(floatsOf(values), 3);
}

function lineGeometry(edges: DrawnMesh["edges"]): BufferGeometry {
    return new BufferGeometry().setAttribute("position", vectors(edges));
}

export function faceGeometry(primitive: DrawnMesh["primitives"][number]) {
    const { positions, normals, indices } = primitive;
    const geometry = lineGeometry(positions);
    geometry.setAttribute("normal", vectors(normals));
    const corners =
        typeof indices === "string"
            ? new Uint32Array(fromBase64(indices))
            : indices;
    geometry.setIndex(new BufferAttribute(corners, 1));
    return geometry;
}

/** Each decal's image, shared by every part with it, and how many are drawn with it. A robot's can be 100 MB otherwise. */
const decalMaps = new Map<string, { map: DataTexture; uses: number }>();

function takeDecalMap(image: string): DataTexture {
    const known = decalMaps.get(image);
    if (known) {
        known.uses++;
        return known.map;
    }
    const { width, height, rgba } = decodePng(pngOf(image));
    const map = new DataTexture(rgba, width, height);
    map.colorSpace = SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = LinearMipmapLinearFilter;
    map.magFilter = LinearFilter;
    map.anisotropy = 8;
    map.needsUpdate = true;
    map.name = image;
    decalMaps.set(image, { map, uses: 1 });
    return map;
}

function leaveDecalMap(map: Texture): void {
    const known = decalMaps.get(map.name);
    if (!known || --known.uses > 0) return;
    decalMaps.delete(map.name);
    map.dispose();
}

/** An image printed on a face. */
function decalMesh({
    image,
    positions,
    normals,
    uvs
}: NonNullable<DrawnMesh["decals"]>[number]): Mesh {
    const geometry = lineGeometry(positions);
    geometry.setAttribute("normal", vectors(normals));
    // Its first row is the image's top
    const places = floatsOf(uvs).map((value, i) => (i % 2 ? 1 - value : value));
    geometry.setAttribute("uv", new BufferAttribute(places, 2));
    const decal = new Mesh(
        geometry,
        new MeshStandardMaterial({
            map: takeDecalMap(image),
            roughness: 0.42,
            transparent: true,
            depthWrite: false
        })
    );
    decal.userData.isDecal = true;
    return decal;
}

/** Keeps the edges drawn over the faces they bound. */
export const BEHIND_EDGES = {
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
};

/** Drawn after the part, its see-through faces included. */
const HIGHLIGHT_ORDER = 1;

/**
 * Drawn over the part, in their own order. Each color's faces are measured on
 * their own first, so only its nearest surface is blended and hides its own
 * edges, as `raster.ts` does, and what's under it still shows.
 */
function addHighlights(
    part: Group,
    { primitives, lines }: NonNullable<DrawnMesh["highlights"]>
): void {
    const colorOf = ([r, g, b]: number[]) =>
        new Color().setRGB(r, g, b, SRGBColorSpace);
    primitives.forEach((primitive, index) => {
        const geometry = faceGeometry(primitive);
        const depth = new Mesh(
            geometry,
            new MeshBasicMaterial({
                colorWrite: false,
                transparent: true,
                side: DoubleSide,
                ...BEHIND_EDGES
            })
        );
        depth.renderOrder = HIGHLIGHT_ORDER + index;
        depth.onBeforeRender = (renderer) => {
            // WebGL clears no depth while writing it is off, as the last faces left it.
            renderer.state.buffers.depth.setMask(true);
            renderer.clearDepth();
        };
        const faces = new Mesh(
            geometry,
            new MeshStandardMaterial({
                color: colorOf(primitive.color),
                opacity: primitive.color[3],
                transparent: true,
                depthWrite: false,
                roughness: 0.42,
                side: DoubleSide,
                ...BEHIND_EDGES
            })
        );
        faces.renderOrder = HIGHLIGHT_ORDER + index + 0.5;
        part.add(depth, faces);
    });
    for (const { color, edges } of lines) {
        const bounding = primitives.findIndex(
            (primitive) => primitive.color.join() === color.join()
        );
        const drawn = new LineSegments(
            lineGeometry(edges),
            new LineBasicMaterial({
                color: colorOf(color),
                transparent: true,
                depthTest: bounding >= 0,
                depthWrite: false
            })
        );
        drawn.renderOrder =
            HIGHLIGHT_ORDER +
            (bounding >= 0 ? bounding + 0.75 : primitives.length);
        part.add(drawn);
    }
}

/** A part as three.js draws it, in meters. Reading its decals' images takes a while. */
export function buildPart(mesh: DrawnMesh, hasDecals = true): Group {
    const part = new Group();
    for (const primitive of mesh.primitives) {
        const [r = 0.7, g = 0.7, b = 0.7, opacity = 1] = primitive.color;
        const material = new MeshStandardMaterial({
            color: new Color().setRGB(r, g, b, SRGBColorSpace),
            metalness: mesh.metallic * 0.8,
            roughness: 0.42,
            opacity,
            transparent: opacity < 1,
            depthWrite: opacity === 1,
            ...BEHIND_EDGES
        });
        if (primitive.thread) {
            addThread(material, primitive.thread);
        }
        part.add(new Mesh(faceGeometry(primitive), material));
    }
    if (hasDecals) mesh.decals?.forEach((decal) => part.add(decalMesh(decal)));
    if (mesh.edges) {
        part.add(
            new LineSegments(
                lineGeometry(mesh.edges),
                new LineBasicMaterial({ color: EDGE_COLOR })
            )
        );
    }
    if (mesh.highlights) {
        addHighlights(part, mesh.highlights);
    }
    return part;
}

/** Frees what `buildPart` made. */
export function dispose(object: Object3D): void {
    object.traverse((child) => {
        if (child instanceof Mesh || child instanceof LineSegments) {
            const drawn = child as Mesh<BufferGeometry, Material>;
            drawn.geometry.dispose();
            if (drawn.material instanceof MeshStandardMaterial) {
                const { map } = drawn.material;
                if (map) leaveDecalMap(map);
            }
            drawn.material.dispose();
        }
    });
}

/** Lights a scene from the camera, wherever that is. A strength of 1 whites out metal seen square on. */
export function addLights(scene: Scene, camera: Camera, strength = 1): void {
    // Lit as the parts viewer `fs render` writes is; three's lights are in physical units.
    const unit = strength * Math.PI;
    scene.add(new HemisphereLight(0xffffff, 0x7d8794, 0.8 * unit));
    const key = new DirectionalLight(0xffffff, 0.8 * unit);
    key.position.set(0.5, 1, 1.2);
    const fill = new DirectionalLight(0xffffff, 0.3 * unit);
    fill.position.set(-1, -0.3, 0.6);
    camera.add(key, fill);
}

let canDraw: boolean | undefined;

/** Probed once a page: three.js draws with WebGL 2. */
export function hasWebGL(): boolean {
    canDraw ??= document.createElement("canvas").getContext("webgl2") !== null;
    return canDraw;
}
