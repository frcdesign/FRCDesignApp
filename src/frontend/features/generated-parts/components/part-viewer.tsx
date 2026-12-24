import {
    type ReactNode,
    type RefObject,
    useEffect,
    useRef,
    useState
} from "react";
import {
    BufferAttribute,
    BufferGeometry,
    Color,
    DirectionalLight,
    DoubleSide,
    Group,
    HemisphereLight,
    LineBasicMaterial,
    LineSegments,
    type Material,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    type Object3D,
    OrthographicCamera,
    Scene,
    SRGBColorSpace,
    Vector3,
    WebGLRenderer
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
    type CosmeticThread,
    THREAD_SHADER
} from "../../../../../fs/src/cli/cosmetic-thread.ts";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh.ts";

/** How a model has been turned and zoomed, from how it opens. */
export interface PartView {
    /** From the model to the camera. */
    from: Vector3;
    zoom: number;
}

export interface PartViewerProps {
    mesh: PageMesh;
    /** The thumbnail's size, which the model opens at. */
    width: number;
    height: number;
    /** Draws across the nearest positioned frame, so a zoomed model reaches its edges. */
    fill?: boolean;
    /** Keeps the view as the model changes. */
    viewRef: RefObject<PartView | undefined>;
    /** Shown when this browser has no WebGL. */
    fallback: ReactNode;
}

/** The thumbnail's view (`THUMBNAIL_VIEW` in `render-part.ts`), so the model opens as the image did. */
const VIEW_FROM = new Vector3(1, -1, 1).normalize();
/** `MARGIN` in `raster.ts`. */
const MARGIN = 0.04;
const EDGE_COLOR = 0x14181d;

function bytes(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
    }
    return out.buffer;
}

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

function lineGeometry(edges: string): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
        "position",
        new BufferAttribute(new Float32Array(bytes(edges)), 3)
    );
    return geometry;
}

function faceGeometry(primitive: PageMesh["primitives"][number]) {
    const geometry = lineGeometry(primitive.positions);
    geometry.setAttribute(
        "normal",
        new BufferAttribute(new Float32Array(bytes(primitive.normals)), 3)
    );
    geometry.setIndex(
        new BufferAttribute(new Uint32Array(bytes(primitive.indices)), 1)
    );
    return geometry;
}

/** Keeps the edges drawn over the faces they bound. */
const BEHIND_EDGES = {
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
};

/** Drawn after the part, whose materials aren't transparent. */
const HIGHLIGHT_ORDER = 1;

/**
 * Drawn over the part, in their own order. Each color's faces are measured on
 * their own first, so only its nearest surface is blended and hides its own
 * edges, as `raster.ts` does, and what's under it still shows.
 */
function addHighlights(
    part: Group,
    { primitives, lines }: NonNullable<PageMesh["highlights"]>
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

function buildPart(mesh: PageMesh): Group {
    const part = new Group();
    for (const primitive of mesh.primitives) {
        const [r = 0.7, g = 0.7, b = 0.7] = primitive.color;
        const material = new MeshStandardMaterial({
            color: new Color().setRGB(r, g, b, SRGBColorSpace),
            metalness: mesh.metallic * 0.8,
            roughness: 0.42,
            ...BEHIND_EDGES
        });
        if (primitive.thread) {
            addThread(material, primitive.thread);
        }
        part.add(new Mesh(faceGeometry(primitive), material));
    }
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

function dispose(object: Object3D): void {
    object.traverse((child) => {
        if (child instanceof Mesh || child instanceof LineSegments) {
            const drawn = child as Mesh<BufferGeometry, Material>;
            drawn.geometry.dispose();
            drawn.material.dispose();
        }
    });
}

interface Framing {
    target: Vector3;
    halfHeight: number;
    depth: number;
}

/** Fitted to the part's outline from the thumbnail's view, as `raster.ts` fits it. */
function frame(part: Group, aspect: number): Framing {
    const right = new Vector3(0, 0, 1).cross(VIEW_FROM).normalize();
    const up = VIEW_FROM.clone().cross(right);
    let minAcross = Infinity;
    let maxAcross = -Infinity;
    let minUp = Infinity;
    let maxUp = -Infinity;
    let minToward = Infinity;
    let maxToward = -Infinity;
    const point = new Vector3();
    part.traverse((child) => {
        if (!(child instanceof Mesh)) {
            return;
        }
        const positions = (child.geometry as BufferGeometry).getAttribute(
            "position"
        );
        for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i);
            const across = point.dot(right);
            const upward = point.dot(up);
            const toward = point.dot(VIEW_FROM);
            minAcross = Math.min(minAcross, across);
            maxAcross = Math.max(maxAcross, across);
            minUp = Math.min(minUp, upward);
            maxUp = Math.max(maxUp, upward);
            minToward = Math.min(minToward, toward);
            maxToward = Math.max(maxToward, toward);
        }
    });
    if (minAcross > maxAcross) {
        return { target: new Vector3(), halfHeight: 1, depth: 1 };
    }
    const width = Math.max(maxAcross - minAcross, 1e-6);
    const height = Math.max(maxUp - minUp, 1e-6);
    const scale = Math.max(width / aspect, height) / (1 - 2 * MARGIN);
    const target = right
        .clone()
        .multiplyScalar((minAcross + maxAcross) / 2)
        .addScaledVector(up, (minUp + maxUp) / 2)
        .addScaledVector(VIEW_FROM, (minToward + maxToward) / 2);
    const depth = Math.hypot(width, height, maxToward - minToward);
    return {
        target,
        halfHeight: scale / 2,
        depth
    };
}

interface Stage {
    renderer: WebGLRenderer;
    scene: Scene;
    camera: OrthographicCamera;
    controls: OrbitControls;
    draw: () => void;
}

function createStage(): Stage | undefined {
    let renderer;
    try {
        renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
        return undefined;
    }
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.cursor = "grab";
    const scene = new Scene();
    const camera = new OrthographicCamera();
    camera.up.set(0, 0, 1);
    // Lit as the parts viewer `fs render` writes is; three's lights are in physical units.
    scene.add(new HemisphereLight(0xffffff, 0x7d8794, 0.8 * Math.PI));
    const key = new DirectionalLight(0xffffff, 0.8 * Math.PI);
    key.position.set(0.5, 1, 1.2);
    const fill = new DirectionalLight(0xffffff, 0.3 * Math.PI);
    fill.position.set(-1, -0.3, 0.6);
    camera.add(key, fill);
    scene.add(camera);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    const draw = () => renderer.render(scene, camera);
    controls.addEventListener("change", draw);
    return { renderer, scene, camera, controls, draw };
}

/** Aims the camera as `view` has it, or as the thumbnail was drawn, returning the scale it was drawn at, in units a pixel. */
function show(
    stage: Stage,
    part: Group,
    width: number,
    height: number,
    view: PartView = { from: VIEW_FROM, zoom: 1 }
): number {
    const { camera, controls } = stage;
    const framing = frame(part, width / Math.max(height, 1));
    camera.near = -framing.depth * 10;
    camera.far = framing.depth * 10;
    camera.zoom = view.zoom;
    camera.position
        .copy(framing.target)
        .addScaledVector(view.from, framing.depth * 2);
    controls.target.copy(framing.target);
    controls.update();
    return (framing.halfHeight * 2) / Math.max(height, 1);
}

/** Sizes the canvas to its box, keeping the part's scale, turn and zoom. */
function resize(stage: Stage, box: HTMLElement, scale: number): void {
    const { renderer, camera } = stage;
    const width = box.clientWidth;
    const height = box.clientHeight;
    renderer.setSize(width, height);
    camera.left = (-width / 2) * scale;
    camera.right = (width / 2) * scale;
    camera.top = (height / 2) * scale;
    camera.bottom = (-height / 2) * scale;
    camera.updateProjectionMatrix();
    stage.draw();
}

let canDraw: boolean | undefined;

/** Probed once a page: three.js draws with WebGL 2. */
function hasWebGL(): boolean {
    canDraw ??= document.createElement("canvas").getContext("webgl2") !== null;
    return canDraw;
}

/** A generated part's model, turned by dragging and zoomed by scrolling. Drawn only when it moves. */
export default function PartViewer(props: PartViewerProps): ReactNode {
    const { mesh, width, height, fill = false, viewRef, fallback } = props;
    const boxRef = useRef<HTMLDivElement>(null);
    const [isDrawable] = useState(hasWebGL);

    useEffect(() => {
        if (!isDrawable) {
            return;
        }
        const stage = createStage();
        if (stage === undefined) {
            return;
        }
        const box = boxRef.current!;
        const canvas = stage.renderer.domElement;
        box.appendChild(canvas);
        const part = buildPart(mesh);
        stage.scene.add(part);
        const scale = show(stage, part, width, height, viewRef.current);
        resize(stage, box, scale);
        const observer = new ResizeObserver(() => resize(stage, box, scale));
        observer.observe(box);
        return () => {
            const { camera, controls } = stage;
            viewRef.current = {
                from: camera.position.clone().sub(controls.target).normalize(),
                zoom: camera.zoom
            };
            observer.disconnect();
            canvas.remove();
            dispose(part);
            stage.controls.dispose();
            stage.renderer.dispose();
            // Browsers cap live contexts, and a hover card opens one each time.
            stage.renderer.forceContextLoss();
        };
    }, [isDrawable, mesh, width, height, viewRef]);

    if (!isDrawable) {
        return fallback;
    }
    if (!fill) {
        return <div ref={boxRef} style={{ width, height }} />;
    }
    // The thumbnail's footprint holds the frame's size.
    return (
        <div style={{ width, height }}>
            <div ref={boxRef} style={{ position: "absolute", inset: 0 }} />
        </div>
    );
}
