import {
    BufferGeometry,
    CanvasTexture,
    DoubleSide,
    Float32BufferAttribute,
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
export const CUBE_SIZE = 128;
/** How far the camera sees from the cube's middle, where a side is half of 1 away. */
const SEEN = 0.74;
/** From a side's middle to where its edges are cut off. */
const CUT = 0.32;
const LABEL_PIXELS = 256;

/** Each side's label: right, left, back, front, top, bottom. */
export type CubeLabels = [string, string, string, string, string, string];
export interface CubeColors {
    side: string;
    edge: string;
    corner: string;
    line: string;
    text: string;
    hover: string;
}

/** Each side's way out, and which way is up on it, as `CubeLabels` has them. */
const SIDES: [Vector3, Vector3][] = [
    [new Vector3(1, 0, 0), new Vector3(0, 0, 1)],
    [new Vector3(-1, 0, 0), new Vector3(0, 0, 1)],
    [new Vector3(0, 1, 0), new Vector3(0, 0, 1)],
    [new Vector3(0, -1, 0), new Vector3(0, 0, 1)],
    [new Vector3(0, 0, 1), new Vector3(0, 1, 0)],
    [new Vector3(0, 0, -1), new Vector3(0, -1, 0)]
];

function labelTexture(text: string, colors: CubeColors): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = LABEL_PIXELS;
    canvas.height = LABEL_PIXELS;
    const context = canvas.getContext("2d")!;
    context.fillStyle = colors.side;
    context.fillRect(0, 0, LABEL_PIXELS, LABEL_PIXELS);
    context.fillStyle = colors.text;
    context.font = "600 76px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
        text,
        LABEL_PIXELS / 2,
        LABEL_PIXELS / 2,
        LABEL_PIXELS * 0.9
    );
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

/** A flat piece with these corners, in order, and where each is on its label. */
function flat(corners: Vector3[], at: number[][] = []): BufferGeometry {
    const order = corners.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
    const geometry = new BufferGeometry().setAttribute(
        "position",
        new Float32BufferAttribute(
            order.flatMap((i) => corners[i].toArray()),
            3
        )
    );
    if (at.length) {
        geometry.setAttribute(
            "uv",
            new Float32BufferAttribute(
                order.flatMap((i) => at[i]),
                2
            )
        );
    }
    return geometry;
}

/** A cube turned as the model is, in a corner of its canvas. Each side, edge and corner is a piece of its own, and a view. */
export class ViewCube {
    private readonly scene = new Scene();
    private readonly camera = new OrthographicCamera(
        -SEEN,
        SEEN,
        SEEN,
        -SEEN,
        0.1,
        10
    );
    private readonly pieces = new Group();
    private readonly hover: Mesh<BufferGeometry, MeshBasicMaterial>;
    private readonly raycaster = new Raycaster();
    private hovered: Vector3 | undefined;

    constructor(labels: CubeLabels, colors: CubeColors) {
        const outlines: Vector3[] = [];
        const add = (
            view: Vector3,
            corners: Vector3[],
            material: MeshBasicMaterial,
            at?: number[][]
        ) => {
            const piece = new Mesh(flat(corners, at), material);
            piece.userData.view = view;
            this.pieces.add(piece);
            corners.forEach((corner, i) =>
                outlines.push(corner, corners[(i + 1) % corners.length])
            );
        };

        SIDES.forEach(([out, up], i) => {
            const right = new Vector3().crossVectors(up, out);
            const corner = (x: number, y: number) =>
                out
                    .clone()
                    .multiplyScalar(0.5)
                    .addScaledVector(right, x * CUT)
                    .addScaledVector(up, y * CUT);
            add(
                out,
                [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
                new MeshBasicMaterial({
                    map: labelTexture(labels[i], colors),
                    side: DoubleSide
                }),
                [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                    [0, 1]
                ]
            );
        });

        const signs = [-1, 0, 1];
        const views = signs.flatMap((x) =>
            signs.flatMap((y) => signs.map((z) => [x, y, z]))
        );
        for (const view of views) {
            const ways = [0, 1, 2].filter((axis) => view[axis] !== 0);
            if (ways.length < 2) continue;
            // Its corner on one of the sides it's between, `along` the edge
            const on = (side: number, along = 0) =>
                new Vector3(
                    ...view.map(
                        (sign, axis) =>
                            (sign || along) * (axis === side ? 0.5 : CUT)
                    )
                );
            const [a, b, c] = ways;
            const isCorner = c !== undefined;
            add(
                new Vector3(...view),
                isCorner
                    ? [on(a), on(b), on(c)]
                    : [on(a, -1), on(b, -1), on(b, 1), on(a, 1)],
                new MeshBasicMaterial({
                    color: threeColor(isCorner ? colors.corner : colors.edge),
                    side: DoubleSide
                })
            );
        }

        const lines = new LineSegments(
            new BufferGeometry().setFromPoints(outlines),
            new LineBasicMaterial({ color: threeColor(colors.line) })
        );
        // Just off the cube, or it would hide half of them
        lines.scale.setScalar(1.004);
        this.hover = new Mesh(
            new BufferGeometry(),
            new MeshBasicMaterial({
                color: threeColor(colors.hover),
                side: DoubleSide,
                transparent: true,
                opacity: 0.55
            })
        );
        this.hover.scale.setScalar(1.002);
        this.hover.visible = false;
        this.scene.add(this.pieces, lines, this.hover);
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
        const [hit] = this.raycaster.intersectObjects(this.pieces.children);
        return hit?.object.userData.view as Vector3 | undefined;
    }

    /** Lights up the piece of a view. Returns whether that changed. */
    highlight(view: Vector3 | undefined): boolean {
        if (view === this.hovered) return false;
        this.hovered = view;
        const piece = this.pieces.children.find(
            ({ userData }) => userData.view === view
        );
        this.hover.visible = piece !== undefined;
        if (piece) this.hover.geometry = (piece as Mesh).geometry;
        return true;
    }

    dispose(): void {
        this.scene.traverse((child) => {
            if (!(child instanceof Mesh || child instanceof LineSegments)) {
                return;
            }
            const { geometry, material } = child as Mesh<
                BufferGeometry,
                MeshBasicMaterial | LineBasicMaterial
            >;
            geometry.dispose();
            material.map?.dispose();
            material.dispose();
        });
    }
}
