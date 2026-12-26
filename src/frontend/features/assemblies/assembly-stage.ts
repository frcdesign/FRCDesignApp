import {
    Box3,
    type BufferGeometry,
    Group,
    LineBasicMaterial,
    LineSegments,
    type Material,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    MOUSE,
    type Object3D,
    OrthographicCamera,
    Quaternion,
    Raycaster,
    Scene,
    Vector2,
    Vector3,
    WebGLRenderer
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";
import type { CommentView } from "../../../../skill/src/assembly/comment.ts";
import { type Stroke, toPixels } from "./comments";
import { addLights, buildPart, dispose } from "../generated-parts/part-object";
import {
    DEFAULT_MOUSE_CONTROLS,
    dragAction,
    type MouseControls,
    wheelZoomsInToward
} from "./mouse-controls";
import { threeColor } from "./three-color";
import {
    CUBE_SIZE,
    type CubeColors,
    type CubeLabels,
    ViewCube
} from "./view-cube";

/** From the model to the camera, front on the left, as Onshape's own isometric. */
const HOME = new Vector3(1, -1, 1).normalize();
const UP = new Vector3(0, 0, 1);
/** How far back the camera is, in meters: past any robot, since its view has no perspective. */
const DISTANCE = 20;
const MOVE_MS = 300;
/** Further than this and a press is a drag, in pixels. */
const CLICK_SLOP = 4;
const MARGIN = 1.15;
/** How many points across a circle are tried for parts. */
const SAMPLES = 24;

export interface StageColors extends CubeColors {
    selected: string;
}

/** What's shown of an assembly, each by part id. */
export interface Shown {
    pose: string;
    selected: ReadonlySet<string>;
    hidden: ReadonlySet<string>;
    /** Whether the rest is see-through, for what's selected to show behind it. */
    isGhosted: boolean;
}

/** A comment's marker, which the stage keeps over its part. */
export interface Pin {
    /** The part's id, or its entry's. */
    part: string;
    /** In the part's own axes. Its middle without. */
    at?: [number, number, number];
}

interface PlacedPart {
    part: ScenePart;
    object: Group;
    own: Map<Object3D, Material>;
}

function placeOf(part: ScenePart, pose: string): Matrix4 {
    const at = part.placed[pose];
    const axis = (i: number) => new Vector3(at[i], at[i + 1], at[i + 2]);
    return new Matrix4()
        .makeBasis(axis(0), axis(3), axis(6))
        .setPosition(axis(9));
}

/** Draws an assembly in a box, only when something changes. */
export class AssemblyStage {
    private readonly renderer: WebGLRenderer;
    private readonly scene = new Scene();
    private readonly camera = new OrthographicCamera();
    private readonly controls: OrbitControls;
    private readonly cube: ViewCube;
    private readonly observer: ResizeObserver;
    private readonly selectedFace: MeshStandardMaterial;
    private readonly selectedEdge: LineBasicMaterial;
    private readonly ghostFace = new MeshStandardMaterial({
        color: 0x868e96,
        transparent: true,
        opacity: 0.12,
        depthWrite: false
    });
    private readonly ghostEdge = new LineBasicMaterial({
        color: 0x868e96,
        transparent: true,
        opacity: 0.35
    });
    private readonly raycaster = new Raycaster();
    private models: Group[] = [];
    private parts: PlacedPart[] = [];
    private shown: Shown | undefined;
    private pins: { pin: Pin; element: HTMLElement }[] = [];
    private mouse: MouseControls = DEFAULT_MOUSE_CONTROLS;
    private pressedAt: Vector2 | undefined;
    private moving = 0;
    private turning = 0;
    private queued: number | undefined;
    /** The model's height across the canvas at a zoom of 1. */
    private span = 1;

    constructor(
        private readonly box: HTMLElement,
        labels: CubeLabels,
        colors: StageColors,
        /** `isAdding` when it's to go with what's already picked. */
        private readonly onPick: (
            id: string | undefined,
            isAdding: boolean,
            /** Where on it, in its own axes. */
            at: [number, number, number] | undefined
        ) => void
    ) {
        this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setPixelRatio(window.devicePixelRatio || 1);
        const canvas = this.renderer.domElement;
        canvas.style.display = "block";
        canvas.style.touchAction = "none";
        box.appendChild(canvas);
        this.camera.up.copy(UP);
        this.camera.position.copy(HOME).multiplyScalar(DISTANCE);
        addLights(this.scene, this.camera, 0.7);
        this.scene.add(this.camera);
        this.selectedFace = new MeshStandardMaterial({
            color: threeColor(colors.selected),
            roughness: 0.5,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1
        });
        this.selectedEdge = new LineBasicMaterial({
            color: threeColor(colors.line)
        });
        this.cube = new ViewCube(labels, colors);

        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.zoomToCursor = true;
        this.controls.addEventListener("change", this.queue);
        // Captured, so that they come before the controls' own
        box.addEventListener("pointerdown", this.steer, { capture: true });
        box.addEventListener("wheel", this.steerWheel, {
            capture: true,
            passive: true
        });
        canvas.addEventListener("pointerdown", this.press);
        canvas.addEventListener("pointermove", this.hover);
        canvas.addEventListener("pointerup", this.release);
        canvas.addEventListener("pointerleave", this.leave);
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(box);
        this.resize();
    }

    /** Swaps in an assembly, keeping the view of the one before it. */
    load(scene: AssemblyScene): void {
        const isFirst = this.models.length === 0;
        this.clear();
        this.models = scene.models.map((model) => buildPart(model.mesh));
        this.parts = scene.parts.map((part) => {
            const object = this.models[part.model].clone();
            object.matrixAutoUpdate = true;
            const own = new Map<Object3D, Material>();
            object.traverse((child) => {
                child.userData.part = part.id;
                if (child instanceof Mesh || child instanceof LineSegments) {
                    own.set(child, (child as Mesh).material as Material);
                }
            });
            this.scene.add(object);
            return { part, object, own };
        });
        this.shown = undefined;
        this.show({
            pose: scene.poses[0],
            selected: new Set(),
            hidden: new Set(),
            isGhosted: false
        });
        if (isFirst) this.fit(false);
    }

    setMouse(mouse: MouseControls): void {
        this.mouse = mouse;
    }

    show(shown: Shown): void {
        const before = this.shown;
        this.shown = shown;
        for (const { part, object, own } of this.parts) {
            object.visible = !shown.hidden.has(part.id);
            const isSelected = shown.selected.has(part.id);
            for (const [child, material] of own) {
                const [face, edge] = isSelected
                    ? [this.selectedFace, this.selectedEdge]
                    : shown.isGhosted
                      ? [this.ghostFace, this.ghostEdge]
                      : [material, material];
                (child as Mesh).material =
                    child instanceof LineSegments ? edge : face;
            }
        }
        if (before === undefined) this.place(shown.pose);
        else if (before.pose !== shown.pose) this.move(shown.pose);
        this.queue();
    }

    /** Keeps each element over its pin's part from now on. */
    setPins(pins: { pin: Pin; element: HTMLElement }[]): void {
        this.pins = pins;
        this.queue();
    }

    view(): CommentView {
        const { target } = this.controls;
        return {
            direction: this.direction().toArray(),
            target: target.toArray(),
            height: this.span / this.camera.zoom
        };
    }

    lookFrom({ direction, target, height }: CommentView): void {
        this.look(
            new Vector3(...direction),
            new Vector3(...target),
            this.span / height,
            true
        );
    }

    /** A picture of what's shown, without the cube, to draw on. */
    picture(background: string): HTMLCanvasElement {
        const { domElement } = this.renderer;
        const picture = document.createElement("canvas");
        picture.width = domElement.width;
        picture.height = domElement.height;
        const context = picture.getContext("2d")!;
        context.fillStyle = background;
        context.fillRect(0, 0, picture.width, picture.height);
        // What's drawn is gone once this returns to the browser
        this.renderer.render(this.scene, this.camera);
        context.drawImage(domElement, 0, 0);
        this.queue();
        return picture;
    }

    /** The parts a line goes around, the most seen first, or the one it points at if it goes around nothing. */
    partsUnder(drawn: Stroke): string[] {
        const { clientWidth, clientHeight } = this.box;
        const stroke = toPixels(drawn, {
            width: clientWidth,
            height: clientHeight
        });
        const xs = stroke.map(([x]) => x);
        const ys = stroke.map(([, y]) => y);
        const [left, right] = [Math.min(...xs), Math.max(...xs)];
        const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
        const [first, last] = [stroke[0], stroke.at(-1)!];
        const gap = Math.hypot(first[0] - last[0], first[1] - last[1]);
        if (gap > Math.hypot(right - left, bottom - top) * 0.4) {
            const hit = this.hitAt(last[0], last[1]) ?? this.hitAt(...first);
            return hit ? [hit.id] : [];
        }
        const hits = new Map<string, number>();
        for (let i = 0; i < SAMPLES; i++) {
            for (let k = 0; k < SAMPLES; k++) {
                const x = left + ((right - left) * (i + 0.5)) / SAMPLES;
                const y = top + ((bottom - top) * (k + 0.5)) / SAMPLES;
                if (!isInside(stroke, x, y)) continue;
                const hit = this.hitAt(x, y);
                if (hit) hits.set(hit.id, (hits.get(hit.id) ?? 0) + 1);
            }
        }
        // What's behind the parts someone circles reaches far past the circle
        const centered = [...hits.keys()]
            .sort((a, b) => hits.get(b)! - hits.get(a)!)
            .filter((id) => {
                const { object } = this.parts.find(
                    ({ part }) => part.id === id
                )!;
                const middle = new Box3()
                    .setFromObject(object)
                    .getCenter(new Vector3());
                return isInside(stroke, ...this.toPixels(middle));
            });
        if (centered.length || !hits.size) return centered;
        const most = Math.max(...hits.values());
        return [...hits]
            .filter(([, count]) => count === most)
            .map(([id]) => id);
    }

    /** Fits what's shown, or some of it, to the canvas, turning to a view if it's given one. */
    fit(isAnimated = true, only?: ReadonlySet<string>, from?: Vector3): void {
        const around = new Box3();
        for (const { part, object } of this.parts) {
            if (!object.visible || (only && !only.has(part.id))) continue;
            // Where it's going, when it's on its way to another pose
            const place = placeOf(part, this.shown!.pose);
            for (const { geometry } of object.children as Mesh[]) {
                geometry.computeBoundingBox();
                around.union(geometry.boundingBox!.clone().applyMatrix4(place));
            }
        }
        if (around.isEmpty()) return;
        const target = around.getCenter(new Vector3());
        const direction = from ?? this.direction();
        const right = new Vector3().crossVectors(UP, direction);
        if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
        right.normalize();
        const up = new Vector3().crossVectors(direction, right);
        const size = around.getSize(new Vector3());
        const reach = (axis: Vector3) =>
            Math.abs(axis.x) * size.x +
            Math.abs(axis.y) * size.y +
            Math.abs(axis.z) * size.z;
        const { clientWidth, clientHeight } = this.box;
        const aspect = clientWidth / Math.max(clientHeight, 1);
        const height = Math.max(reach(up), reach(right) / aspect, 1e-3);
        this.look(direction, target, this.span / (height * MARGIN), isAnimated);
    }

    dispose(): void {
        cancelAnimationFrame(this.moving);
        cancelAnimationFrame(this.turning);
        cancelAnimationFrame(this.queued ?? 0);
        this.observer.disconnect();
        this.box.removeEventListener("pointerdown", this.steer, true);
        this.box.removeEventListener("wheel", this.steerWheel, true);
        this.controls.dispose();
        this.clear();
        this.cube.dispose();
        this.selectedFace.dispose();
        this.selectedEdge.dispose();
        this.ghostFace.dispose();
        this.ghostEdge.dispose();
        this.renderer.dispose();
        this.renderer.forceContextLoss();
        this.renderer.domElement.remove();
    }

    private clear(): void {
        for (const { object } of this.parts) this.scene.remove(object);
        this.models.forEach(dispose);
        this.models = [];
        this.parts = [];
    }

    private direction(): Vector3 {
        return this.camera.position
            .clone()
            .sub(this.controls.target)
            .normalize();
    }

    private readonly queue = () => {
        this.queued ??= requestAnimationFrame(this.draw);
    };

    private readonly draw = () => {
        cancelAnimationFrame(this.queued ?? 0);
        this.queued = undefined;
        this.renderer.render(this.scene, this.camera);
        const up = new Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
        this.cube.draw(this.renderer, this.direction(), up);
        this.placePins();
    };

    private placePins(): void {
        for (const { pin, element } of this.pins) {
            const on = this.parts.find(
                ({ part }) => part.id === pin.part || part.entry === pin.part
            );
            const isShown = on?.object.visible ?? false;
            element.style.visibility = isShown ? "visible" : "hidden";
            if (!on || !isShown) continue;
            const { object } = on;
            object.updateWorldMatrix(true, false);
            const at = pin.at
                ? object.localToWorld(new Vector3(...pin.at))
                : new Box3().setFromObject(object).getCenter(new Vector3());
            const [x, y] = this.toPixels(at);
            element.style.transform = `translate(${x}px, ${y}px) translateY(-100%)`;
        }
    }

    private toPixels(at: Vector3): [number, number] {
        const { x, y } = at.clone().project(this.camera);
        const { clientWidth, clientHeight } = this.box;
        return [((x + 1) / 2) * clientWidth, ((1 - y) / 2) * clientHeight];
    }

    private readonly resize = () => {
        const { clientWidth, clientHeight } = this.box;
        if (!clientWidth || !clientHeight) return;
        this.renderer.setSize(clientWidth, clientHeight);
        const { camera, span } = this;
        const aspect = clientWidth / clientHeight;
        camera.top = span / 2;
        camera.bottom = -span / 2;
        camera.right = (span * aspect) / 2;
        camera.left = -camera.right;
        camera.near = 0.01;
        camera.far = DISTANCE * 2;
        camera.updateProjectionMatrix();
        // A new size clears the canvas, so waiting for the next frame would flicker
        this.draw();
    };

    /** Turns the camera to look at a point from a direction. */
    private look(
        direction: Vector3,
        target: Vector3,
        zoom: number,
        isAnimated: boolean
    ): void {
        cancelAnimationFrame(this.turning);
        const { camera, controls } = this;
        // Straight down has no up of its own, so it's a hair off, with the front at the bottom
        const to = direction.clone().normalize();
        if (Math.hypot(to.x, to.y) < 1e-3) to.set(0, -1e-3, to.z).normalize();
        const from = this.direction();
        const start = { target: controls.target.clone(), zoom: camera.zoom };
        const turn = new Quaternion().setFromUnitVectors(from, to);
        const step = (part: number) => {
            const some = new Quaternion().slerp(turn, part);
            const at = part === 1 ? to : from.clone().applyQuaternion(some);
            controls.target.lerpVectors(start.target, target, part);
            camera.position.copy(controls.target).addScaledVector(at, DISTANCE);
            camera.zoom = start.zoom * (zoom / start.zoom) ** part;
            camera.updateProjectionMatrix();
            controls.update();
            this.queue();
        };
        if (!isAnimated) step(1);
        else this.turning = animate(step, (id) => (this.turning = id));
    }

    private place(pose: string): void {
        for (const { part, object } of this.parts) {
            placeOf(part, pose).decompose(
                object.position,
                object.quaternion,
                object.scale
            );
        }
        this.queue();
    }

    private move(pose: string): void {
        cancelAnimationFrame(this.moving);
        const moves = this.parts.map(({ part, object }) => {
            const position = new Vector3();
            const quaternion = new Quaternion();
            placeOf(part, pose).decompose(position, quaternion, new Vector3());
            return {
                object,
                from: {
                    position: object.position.clone(),
                    quaternion: object.quaternion.clone()
                },
                to: { position, quaternion }
            };
        });
        this.moving = animate(
            (part) => {
                for (const { object, from, to } of moves) {
                    object.position.lerpVectors(
                        from.position,
                        to.position,
                        part
                    );
                    object.quaternion.slerpQuaternions(
                        from.quaternion,
                        to.quaternion,
                        part
                    );
                }
                this.queue();
            },
            (id) => (this.moving = id)
        );
    }

    /** Has the controls do what this press does in the program chosen. */
    private readonly steer = (event: PointerEvent) => {
        const { controls, mouse } = this;
        controls.zoomSpeed = 1;
        const action = dragAction(mouse.program, event);
        // The controls swap rotating and panning while one of these is held
        const isSwapped = event.ctrlKey || event.metaKey || event.shiftKey;
        const button =
            action === undefined
                ? null
                : action === "zoom"
                  ? MOUSE.DOLLY
                  : (action === "rotate") !== isSwapped
                    ? MOUSE.ROTATE
                    : MOUSE.PAN;
        controls.mouseButtons = { LEFT: button, MIDDLE: button, RIGHT: button };
        // Or the browser starts scrolling by itself
        if (event.button === 1) event.preventDefault();
    };

    private readonly steerWheel = (event: WheelEvent) => {
        // A pinch on a trackpad is a wheel with Ctrl, and goes one way everywhere
        const isReversed = !event.ctrlKey && wheelZoomsInToward(this.mouse);
        this.controls.zoomSpeed = isReversed ? -1 : 1;
    };

    /** The view of the cube at a pointer, or undefined off it. */
    private cubeView({ offsetX, offsetY }: PointerEvent): Vector3 | undefined {
        const x = offsetX - (this.box.clientWidth - CUBE_SIZE);
        if (x < 0 || offsetY > CUBE_SIZE) return undefined;
        return this.cube.viewAt(
            (x / CUBE_SIZE) * 2 - 1,
            1 - (offsetY / CUBE_SIZE) * 2
        );
    }

    private readonly press = (event: PointerEvent) => {
        this.pressedAt =
            event.button === 0
                ? new Vector2(event.offsetX, event.offsetY)
                : undefined;
    };

    private readonly hover = (event: PointerEvent) => {
        const view = event.buttons ? undefined : this.cubeView(event);
        this.renderer.domElement.style.cursor = view ? "pointer" : "";
        if (this.cube.highlight(view)) this.queue();
    };

    private readonly leave = () => {
        if (this.cube.highlight(undefined)) this.queue();
    };

    private readonly release = (event: PointerEvent) => {
        const at = new Vector2(event.offsetX, event.offsetY);
        const isClick =
            this.pressedAt && this.pressedAt.distanceTo(at) < CLICK_SLOP;
        this.pressedAt = undefined;
        if (!isClick) return;
        const view = this.cubeView(event);
        if (view) {
            this.cube.highlight(undefined);
            this.fit(true, undefined, view.normalize());
            return;
        }
        const hit = this.hitAt(at.x, at.y);
        this.onPick(
            hit?.id,
            event.ctrlKey || event.metaKey || event.shiftKey,
            hit?.at
        );
    };

    /** The part at a point of the canvas, and where on it in its own axes. */
    private hitAt(
        x: number,
        y: number
    ): { id: string; at: [number, number, number] } | undefined {
        const { clientWidth, clientHeight } = this.box;
        this.raycaster.setFromCamera(
            new Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2),
            this.camera
        );
        // Lines are hit from metres away, so only faces count
        const faces = this.parts
            .filter(({ object }) => object.visible)
            .flatMap(({ object }) =>
                object.children.filter(
                    (child): child is Mesh<BufferGeometry> =>
                        child instanceof Mesh
                )
            );
        const [hit] = this.raycaster.intersectObjects(faces, false);
        if (!hit) return undefined;
        const { object, point } = hit;
        return {
            id: object.userData.part as string,
            at: object.parent!.worldToLocal(point.clone()).toArray()
        };
    }
}

/** Runs `step` from 0 to 1, easing out. Each frame's id goes to `onFrame`, to cancel it by. */
function animate(
    step: (part: number) => void,
    onFrame: (id: number) => void
): number {
    const start = performance.now();
    const next = () => {
        const part = Math.min(1, (performance.now() - start) / MOVE_MS);
        step(1 - (1 - part) ** 3);
        if (part < 1) onFrame(requestAnimationFrame(next));
    };
    return requestAnimationFrame(next);
}

/** Whether a point is within a line, its ends joined. */
function isInside(stroke: Stroke, x: number, y: number): boolean {
    let isIn = false;
    stroke.forEach(([ax, ay], i) => {
        const [bx, by] = stroke[(i + 1) % stroke.length];
        const isAcross = ay > y !== by > y;
        if (isAcross && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
            isIn = !isIn;
        }
    });
    return isIn;
}
