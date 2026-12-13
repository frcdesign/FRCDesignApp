import { type ReactNode, useEffect, useRef, useState } from "react";
import {
    BufferAttribute,
    BufferGeometry,
    Color,
    DirectionalLight,
    Group,
    HemisphereLight,
    LineBasicMaterial,
    LineSegments,
    type Material,
    Mesh,
    MeshStandardMaterial,
    type Object3D,
    OrthographicCamera,
    Scene,
    SRGBColorSpace,
    Vector2,
    Vector3,
    WebGLRenderer
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh.ts";

export interface PartViewerProps {
    mesh: PageMesh;
    width: number;
    height: number;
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

function buildPart(mesh: PageMesh): Group {
    const part = new Group();
    for (const primitive of mesh.primitives) {
        const geometry = new BufferGeometry();
        geometry.setAttribute(
            "position",
            new BufferAttribute(new Float32Array(bytes(primitive.positions)), 3)
        );
        geometry.setAttribute(
            "normal",
            new BufferAttribute(new Float32Array(bytes(primitive.normals)), 3)
        );
        geometry.setIndex(
            new BufferAttribute(new Uint32Array(bytes(primitive.indices)), 1)
        );
        const [r = 0.7, g = 0.7, b = 0.7] = primitive.color;
        part.add(
            new Mesh(
                geometry,
                new MeshStandardMaterial({
                    color: new Color().setRGB(r, g, b, SRGBColorSpace),
                    metalness: mesh.metallic * 0.8,
                    roughness: 0.42,
                    // Keeps the edges drawn over the faces they bound.
                    polygonOffset: true,
                    polygonOffsetFactor: 1,
                    polygonOffsetUnits: 1
                })
            )
        );
    }
    if (mesh.edges) {
        const geometry = new BufferGeometry();
        geometry.setAttribute(
            "position",
            new BufferAttribute(new Float32Array(bytes(mesh.edges)), 3)
        );
        part.add(
            new LineSegments(
                geometry,
                new LineBasicMaterial({ color: EDGE_COLOR })
            )
        );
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
    halfWidth: number;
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
        return { target: new Vector3(), halfWidth: 1, halfHeight: 1, depth: 1 };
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
        halfWidth: (scale * aspect) / 2,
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

function createStage(width: number, height: number): Stage | undefined {
    let renderer;
    try {
        renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
        return undefined;
    }
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(width, height);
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

function show(stage: Stage, part: Group): void {
    const { renderer, camera, controls } = stage;
    const size = renderer.getSize(new Vector2());
    const framing = frame(part, size.x / Math.max(size.y, 1));
    camera.left = -framing.halfWidth;
    camera.right = framing.halfWidth;
    camera.top = framing.halfHeight;
    camera.bottom = -framing.halfHeight;
    camera.near = -framing.depth * 10;
    camera.far = framing.depth * 10;
    camera.zoom = 1;
    camera.position
        .copy(framing.target)
        .addScaledVector(VIEW_FROM, framing.depth * 2);
    camera.updateProjectionMatrix();
    controls.target.copy(framing.target);
    controls.update();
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
    const { mesh, width, height, fallback } = props;
    const boxRef = useRef<HTMLDivElement>(null);
    const [isDrawable] = useState(hasWebGL);

    useEffect(() => {
        if (!isDrawable) {
            return;
        }
        const stage = createStage(width, height);
        if (stage === undefined) {
            return;
        }
        const canvas = stage.renderer.domElement;
        boxRef.current!.appendChild(canvas);
        const part = buildPart(mesh);
        stage.scene.add(part);
        show(stage, part);
        return () => {
            canvas.remove();
            dispose(part);
            stage.controls.dispose();
            stage.renderer.dispose();
            // Browsers cap live contexts, and a hover card opens one each time.
            stage.renderer.forceContextLoss();
        };
    }, [isDrawable, mesh, width, height]);

    if (!isDrawable) {
        return fallback;
    }
    return <div ref={boxRef} style={{ width, height }} />;
}
