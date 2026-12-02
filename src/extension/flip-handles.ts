/**
 * Flip arrows over Onshape's graphics window, styled as a Part Studio's
 * feature dialogs draw their manipulators: white with a gray outline, blue
 * under the mouse, with a "Flip" tooltip. Each points the way its part goes in,
 * at the hole, and follows the camera every frame.
 */
import { type FlipHandle } from "@backend/features/previews/contract";
import { COMPANION_NAME } from "@backend/features/companion/contract";
import {
    type Camera,
    findViewer,
    type OnshapeViewer,
    readCamera
} from "./onshape-viewer";

const SVG = "http://www.w3.org/2000/svg";

/** Onshape's manipulator colors (its `--manipulator-*` tokens) and its hover blue. */
const FILL = "#ffffff";
const OUTLINE = "#606a72";
const HOVER = "#2d8ceb";

/** Screen pixels: the arrow's length, its head, and its gap from the hole. */
const LENGTH = 46;
const HEAD_LENGTH = 14;
const HEAD_WIDTH = 13;
const SHAFT_WIDTH = 4;
const GAP = 6;

type Point = [number, number];

/** Column-major, as the camera's matrices are. */
function transform(matrix: Float32Array, [x, y, z, w]: number[]): number[] {
    return [0, 1, 2, 3].map(
        (row) =>
            matrix[row] * x +
            matrix[4 + row] * y +
            matrix[8 + row] * z +
            matrix[12 + row] * w
    );
}

/** A world point in the canvas's CSS pixels; undefined behind the eye. */
function project(
    camera: Camera,
    point: [number, number, number],
    width: number,
    height: number
): Point | undefined {
    const [x, y, , w] = transform(
        camera.projectionMatrix,
        transform(camera.viewMatrix, [...point, 1])
    );
    if (w <= 0) {
        return undefined;
    }
    return [((x / w + 1) / 2) * width, ((1 - y / w) / 2) * height];
}

/** The arrow's outline, tip at the origin, pointing along +x. */
function arrowPath(): string {
    const shaft = SHAFT_WIDTH / 2;
    const head = HEAD_WIDTH / 2;
    const neck = -HEAD_LENGTH;
    const tail = -LENGTH;
    return [
        `M 0 0`,
        `L ${neck} ${-head}`,
        `L ${neck} ${-shaft}`,
        `L ${tail} ${-shaft}`,
        `L ${tail} ${shaft}`,
        `L ${neck} ${shaft}`,
        `L ${neck} ${head}`,
        `Z`
    ].join(" ");
}

function tooltip(): HTMLDivElement {
    const element = document.createElement("div");
    element.textContent = "Flip";
    Object.assign(element.style, {
        position: "fixed",
        display: "none",
        padding: "4px 8px",
        borderRadius: "3px",
        background: "rgba(33, 37, 41, 0.92)",
        color: "#ffffff",
        font: "12px/1.3 'Noto Sans', Roboto, Arial, sans-serif",
        pointerEvents: "none",
        whiteSpace: "nowrap",
        zIndex: "2147483000"
    } satisfies Partial<CSSStyleDeclaration>);
    return element;
}

export class FlipHandles {
    private handles: FlipHandle[] = [];
    private onFlip: ((key: string) => void) | undefined;
    private overlay: SVGSVGElement | undefined;
    private readonly label = tooltip();
    private frame: number | undefined;

    show(handles: FlipHandle[], onFlip: (key: string) => void) {
        this.handles = handles;
        this.onFlip = onFlip;
        if (handles.length === 0) {
            this.clear();
            return;
        }
        this.frame ??= window.requestAnimationFrame(this.draw);
    }

    clear() {
        this.handles = [];
        if (this.frame !== undefined) {
            window.cancelAnimationFrame(this.frame);
            this.frame = undefined;
        }
        this.overlay?.remove();
        this.overlay = undefined;
        this.hideLabel();
        this.label.remove();
    }

    /** A removed arrow never hears the pointer leave, so its tooltip is hidden by hand. */
    private hideLabel() {
        this.label.style.display = "none";
    }

    /** Every frame while shown, since nothing says when Onshape's camera moves. */
    private readonly draw = () => {
        this.frame = window.requestAnimationFrame(this.draw);
        try {
            const viewer = findViewer();
            const canvas = viewer && canvasOf(viewer);
            const camera = viewer && readCamera(viewer);
            if (!canvas || !camera) {
                this.overlay?.remove();
                this.hideLabel();
                return;
            }
            this.layOut(canvas, camera);
        } catch (error) {
            console.warn(
                `[${COMPANION_NAME}] Drawing flip arrows failed.`,
                error
            );
            this.clear();
        }
    };

    private layOut(canvas: HTMLCanvasElement, camera: Camera) {
        const overlay = this.attach(canvas);
        const rect = canvas.getBoundingClientRect();
        Object.assign(overlay.style, {
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`
        });
        while (overlay.childElementCount < this.handles.length) {
            overlay.append(this.arrow());
        }
        while (overlay.childElementCount > this.handles.length) {
            if (overlay.lastElementChild?.matches(":hover")) {
                this.hideLabel();
            }
            overlay.lastElementChild?.remove();
        }
        this.handles.forEach((handle, index) => {
            const arrow = overlay.children[index] as SVGGElement;
            arrow.dataset.key = handle.key;
            const placed = place(handle, camera, rect.width, rect.height);
            arrow.style.display = placed ? "" : "none";
            if (placed) {
                const [[x, y], angle] = placed;
                arrow.setAttribute(
                    "transform",
                    `translate(${x} ${y}) rotate(${angle})`
                );
            }
        });
    }

    private attach(canvas: HTMLCanvasElement): SVGSVGElement {
        if (this.overlay?.isConnected) {
            return this.overlay;
        }
        const overlay = document.createElementNS(SVG, "svg");
        Object.assign(overlay.style, {
            position: "fixed",
            pointerEvents: "none",
            overflow: "visible",
            zIndex: "1"
        } satisfies Partial<CSSStyleDeclaration>);
        (canvas.parentElement ?? document.body).append(overlay);
        document.body.append(this.label);
        this.overlay = overlay;
        return overlay;
    }

    private arrow(): SVGGElement {
        const group = document.createElementNS(SVG, "g");
        group.style.pointerEvents = "auto";
        group.style.cursor = "pointer";
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("d", arrowPath());
        path.setAttribute("fill", FILL);
        path.setAttribute("stroke", OUTLINE);
        path.setAttribute("stroke-width", "1.5");
        path.setAttribute("stroke-linejoin", "round");
        group.append(path);
        const setHover = (event: MouseEvent | undefined) => {
            path.setAttribute("fill", event ? HOVER : FILL);
            this.label.style.display = event ? "block" : "none";
            if (event) {
                this.label.style.left = `${event.clientX + 12}px`;
                this.label.style.top = `${event.clientY + 16}px`;
            }
        };
        group.addEventListener("pointermove", setHover);
        group.addEventListener("pointerleave", () => {
            setHover(undefined);
        });
        // Onshape's view would take the press as a pick or the start of a rotate
        for (const type of ["pointerdown", "mousedown", "mouseup", "click"]) {
            group.addEventListener(type, (event) => {
                event.stopPropagation();
                event.preventDefault();
            });
        }
        // Only a press that started on this arrow flips it, not a rotate let go over it
        let pressed: number | undefined;
        group.addEventListener("pointerdown", (event) => {
            pressed = event.button === 0 ? event.pointerId : undefined;
        });
        group.addEventListener("pointerleave", () => {
            pressed = undefined;
        });
        group.addEventListener("pointerup", (event) => {
            event.stopPropagation();
            const isClick = pressed === event.pointerId;
            pressed = undefined;
            const key = group.dataset.key;
            if (isClick && key !== undefined) {
                this.onFlip?.(key);
            }
        });
        return group;
    }
}

function canvasOf(viewer: OnshapeViewer): HTMLCanvasElement | undefined {
    const canvas = (viewer.gl as { canvas?: unknown } | undefined)?.canvas;
    return canvas instanceof HTMLCanvasElement && canvas.isConnected
        ? canvas
        : undefined;
}

/**
 * Where the arrow's tip goes, just short of the hole, and its angle in degrees.
 * Seen end on, its direction on screen is lost: it points down the screen.
 */
function place(
    handle: FlipHandle,
    camera: Camera,
    width: number,
    height: number
): [Point, number] | undefined {
    const at = project(camera, handle.origin, width, height);
    if (!at) {
        return undefined;
    }
    const [ox, oy, oz] = handle.origin;
    const [ax, ay, az] = handle.axis;
    const along = project(
        camera,
        [ox + ax * 0.01, oy + ay * 0.01, oz + az * 0.01],
        width,
        height
    );
    let dx = along ? along[0] - at[0] : 0;
    let dy = along ? along[1] - at[1] : 1;
    const length = Math.hypot(dx, dy);
    if (length < 1e-3) {
        dx = 0;
        dy = 1;
    } else {
        dx /= length;
        dy /= length;
    }
    return [
        [at[0] - dx * GAP, at[1] - dy * GAP],
        (Math.atan2(dy, dx) * 180) / Math.PI
    ];
}
