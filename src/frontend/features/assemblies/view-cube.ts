import {
    BoxGeometry,
    CanvasTexture,
    EdgesGeometry,
    Group,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshBasicMaterial,
    OrthographicCamera,
    Raycaster,
    Scene,
    SRGBColorSpace,
    Vector2,
    Vector3,
    type WebGLRenderer
} from "three";
import { threeColor } from "./three-color";

/** The side of the corner it's drawn in, in pixels. */
export const CUBE_SIZE = 112;
/** How much of a side, from the middle, is its face rather than an edge or corner. */
const FACE = 0.62;
const LABEL_PIXELS = 256;

/** Each side's label, in the order three.js has a box's sides: right, left, back, front, top, bottom. */
export type CubeLabels = [string, string, string, string, string, string];
export interface CubeColors {
    side: string;
    line: string;
    text: string;
    hover: string;
}

/** How far each side's label is turned to read upright with Z up. */
const LABEL_TURNS = [-1, 1, 2, 0, 0, 2];

function labelTexture(
    text: string,
    quarterTurns: number,
    colors: CubeColors
): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = LABEL_PIXELS;
    canvas.height = LABEL_PIXELS;
    const context = canvas.getContext("2d")!;
    context.fillStyle = colors.side;
    context.fillRect(0, 0, LABEL_PIXELS, LABEL_PIXELS);
    context.translate(LABEL_PIXELS / 2, LABEL_PIXELS / 2);
    context.rotate((quarterTurns * Math.PI) / 2);
    context.fillStyle = colors.text;
    context.font = "600 58px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 0, 0, LABEL_PIXELS * 0.8);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

/** A cube turned as the model is, in a corner of its canvas. Each side, edge and corner is a view. */
export class ViewCube {
    private readonly scene = new Scene();
    private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    private readonly cube: Mesh<BoxGeometry, MeshBasicMaterial[]>;
    private readonly hover: Mesh<BoxGeometry, MeshBasicMaterial>;
    private readonly root = new Group();
    private readonly raycaster = new Raycaster();

    constructor(labels: CubeLabels, colors: CubeColors) {
        const materials = labels.map(
            (label, i) =>
                new MeshBasicMaterial({
                    map: labelTexture(label, LABEL_TURNS[i], colors)
                })
        );
        const box = new BoxGeometry(1, 1, 1);
        this.cube = new Mesh(box, materials);
        const lines = new LineSegments(
            new EdgesGeometry(box),
            new LineBasicMaterial({ color: threeColor(colors.line) })
        );
        this.hover = new Mesh(
            new BoxGeometry(1, 1, 1),
            new MeshBasicMaterial({
                color: threeColor(colors.hover),
                transparent: true,
                opacity: 0.45
            })
        );
        this.hover.visible = false;
        this.root.add(this.cube, lines, this.hover);
        this.scene.add(this.root);
        this.camera.up.set(0, 0, 1);
    }

    /** Draws it over the canvas's top right corner, seen `from` where the model is. */
    draw(renderer: WebGLRenderer, from: Vector3, up: Vector3): void {
        this.camera.up.copy(up);
        this.camera.position.copy(from).multiplyScalar(4);
        this.camera.lookAt(0, 0, 0);
        const { width, height } = renderer.getSize(new Vector2());
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.setViewport(
            width - CUBE_SIZE,
            height - CUBE_SIZE,
            CUBE_SIZE,
            CUBE_SIZE
        );
        renderer.render(this.scene, this.camera);
        renderer.setViewport(0, 0, width, height);
        renderer.autoClear = true;
    }

    /** The view at a point of its corner, each from -1 to 1, if it's there: the way from the model to the camera. */
    viewAt(x: number, y: number): Vector3 | undefined {
        this.raycaster.setFromCamera(new Vector2(x, y), this.camera);
        const [hit] = this.raycaster.intersectObject(this.cube);
        if (hit === undefined) return undefined;
        const [across, along, up] = hit.point
            .toArray()
            .map((value) =>
                Math.abs(value) * 2 > FACE ? Math.sign(value) : 0
            );
        return new Vector3(across, along, up);
    }

    /** Lights up the side, edge or corner of a view. Returns whether that changed. */
    highlight(view: Vector3 | undefined): boolean {
        const { hover } = this;
        const [wasVisible, before] = [hover.visible, hover.position.clone()];
        hover.visible = view !== undefined;
        if (view) {
            const edge = (1 - FACE) / 2;
            const sides = view
                .toArray()
                .map((side) => (side === 0 ? FACE : edge + 0.02));
            hover.scale.set(sides[0], sides[1], sides[2]);
            hover.position.copy(view).multiplyScalar(0.5 - edge / 2 + 0.01);
        }
        return wasVisible !== hover.visible || !before.equals(hover.position);
    }

    dispose(): void {
        this.root.traverse((child) => {
            if (!(child instanceof Mesh || child instanceof LineSegments)) {
                return;
            }
            const { geometry, material } = child as Mesh;
            geometry.dispose();
            for (const each of [material].flat()) {
                if (each instanceof MeshBasicMaterial) each.map?.dispose();
                each.dispose();
            }
        });
    }
}
