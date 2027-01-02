import {
    Box3,
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    DoubleSide,
    Group,
    InstancedMesh,
    Line,
    LineBasicMaterial,
    LineSegments,
    type Material,
    Matrix4,
    Mesh,
    MathUtils,
    MeshBasicMaterial,
    MeshStandardMaterial,
    MOUSE,
    TOUCH,
    type Object3D,
    OrthographicCamera,
    Quaternion,
    Raycaster,
    Scene,
    SphereGeometry,
    Vector2,
    Vector3,
    type WebGLRenderer,
    WebGLRenderTarget
} from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
    type Frame,
    inverse,
    pointFrom,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import type { PackedMesh } from "../../../../skill/src/assembly/mesh-pack.ts";
import type {
    AssemblyScene,
    SceneModel,
    ScenePart,
    SceneSequence,
    SceneSpin,
    SceneTrain
} from "../../../../skill/src/assembly/scene.ts";
import type {
    CommentView,
    TaggedGeometry
} from "../../../../skill/src/assembly/comment.ts";
import {
    amountsBetween,
    type Driver,
    framesOf,
    heightOf,
    type Lift,
    Mechanism,
    piecesIn,
    type Position,
    sizeOfAmount
} from "../../../../skill/src/assembly/motion.ts";
import {
    type Detail,
    DetailPicker,
    type DetailSetting,
    PIXEL_RATIOS,
    startingDetail
} from "./detail";
import { pulled } from "./drag";
import type { Screenshot } from "./drawing";
import { formatAmount, roundAmount } from "./format-amount";
import { type GuideColors, Guides, type GuidesShown } from "./guides";
import { type Handle, handleAt, Handles } from "./handles";
import {
    addLights,
    buildPart,
    dispose,
    type DrawnMesh,
    floatsOf
} from "../generated-parts/part-object";
import {
    buildSimplePart,
    loadSimplifier,
    SimpleMesh,
    type Simplifier
} from "./simple-part";
import { LoopLinks } from "./loop-links";
import { forgetFingers } from "./lost-fingers";
import { type Measured, measuredFrom } from "./measured";
import { Outline, OUTLINED_LAYER } from "./outline";
import {
    DEFAULT_MOUSE_CONTROLS,
    dragAction,
    type MouseControls,
    wheelZoomsInToward
} from "./mouse-controls";
import {
    endRenderer,
    keepShaders,
    leaveRenderer,
    makeRenderer,
    takeRenderer
} from "./page-renderers";
import { copyOf, passGestures } from "./pin-gestures";
import { liftsIn } from "./lifts";
import { amountsAt, paceOf, partOf, type Speed } from "./playback";
import type { RealTime } from "./real-time";
import { moversOf, RUNNING_SPEED } from "./running";
import { poseIn } from "./sequences";
import { type Stroke, Strokes } from "./strokes";
import {
    type Drawn,
    findTagged,
    type FoundGeometry,
    geometryAt,
    holeAround,
    isSameGeometry
} from "./tagged-geometry";
import { threeColor } from "./three-color";
import { meets, onSide, type Point, type Side } from "./wire-drawing";
import {
    CUBE_SIZE,
    type CubeColors,
    type CubeLabels,
    ViewCube
} from "./view-cube";

/** A whole robot can be in front of what's isolated in it. */
const GHOST_OPACITY = 0.1;
/** From the model to the camera, front on the left, as Onshape's own isometric. */
const HOME = new Vector3(1, -1, 1).normalize();
const UP = new Vector3(0, 0, 1);
/** How far back the camera is, in meters: past any robot, since its view has no perspective. */
const DISTANCE = 20;
const MOVE_MS = 300;
/** Further than this and a press is a drag, in pixels. */
const CLICK_SLOP = 4;
/** A finger's, which never holds as still. */
const TOUCH_SLOP = 12;
/** The longest between a double tap's two, and the furthest apart, in pixels. */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_REACH = 30;
const MARGIN = 1.15;
/** How close to a stroke takes a click, and how far off a plate's ribs a press still finds it, in pixels. */
const STROKE_REACH = 8;
const BESIDE = [0, 10, 20, 32];
/** Between one point of a line that's being drawn and the next, in pixels. */
const LINE_STEP = 3;
/** How close to a handle takes hold of it, in pixels. */
const HANDLE_REACH = 10;
const HANDLE_TOUCH_REACH = 22;
/** A slide pointing nearer the camera than this can't be dragged, as a sine. */
const FLAT = 0.15;
/** The furthest a drag goes at a try, in millimeters or radians. */
const MOST_PULL = { slide: 100, turn: Math.PI / 12 };
/** To tag one, which leaves room to tag the faces between. */
const TAG_REACH = 6;
/** How thick a tagged edge is drawn, in pixels. */
const TAG_WIDTH = 4;
/** The radius of what marks each end of what's measured, in pixels. */
const RULER_END = 5;
/** Too small to see, in millimeters or radians. */
const NUDGE = 1e-2;
/** How many times thicker what's traced is drawn. */
const TRACED_GIRTH = 2;
/** How many pixels across each point that knows its part is. */
const SEEN_STEP = 2;
/** The least time between working out which part is at each, in ms, while the view changes. */
const SEEN_MS = 100;
/** The layer of only what has a part's color in that. */
const SEEN_LAYER = 2;
/** How much of a part its edges may cover before they fade. */
const MOST_COVERED = 0.8;
/** Fainter than this and they aren't drawn. */
const FAINTEST_EDGE = 0.1;
/** The most of a frame spent drawing parts another way, in ms, for the view to still turn meanwhile. */
const REDRAWING_MS = 25;
/** That on a slow computer, whose frames would otherwise be mostly spent drawing what's there so far. */
const REDRAWING_SLOWLY_MS = 150;
/** How many triangles are in all that a page's viewer draws before low detail makes its parts simpler, which takes a while. */
const HEAVY = 1_500_000;
/** That in a page, which could be scrolling. */
const REDRAWING_IN_PAGE_MS = 6;
/** The most time one frame moves things on by, in seconds. */
const LONGEST_FRAME = 0.1;
/** The same for what plays, which is as late as it would really be where frames are slow. */
const LONGEST_PLAYED = 0.5;

/** How a part is told apart from the rest. */
export interface Tint {
    color: string;
    /** Whether it's see-through, for what's in its place now to show. */
    isFaint: boolean;
    /** How see-through it is, where many of them are in front of each other. */
    opacity?: number;
    /** Whether it's a cord to follow: drawn thicker than it is, and through what's in front of it. */
    isTraced?: boolean;
}

export interface StageColors extends CubeColors, GuideColors {
    selected: string;
    handle: string;
    hovered: string;
}

/** What's shown of an assembly, each by part id. */
export interface Shown {
    pose: string;
    /** How far each driver has been dragged, by its id, once that isn't where the pose has it. */
    moved?: Moved;
    selected: ReadonlySet<string>;
    hidden: ReadonlySet<string>;
    /** The color hidden parts are drawn in, see-through and out of reach. They aren't drawn without. */
    ghosts?: string;
    /** Whether the rest is see-through, for what's selected to show behind it. */
    isGhosted: boolean;
    /** Whether nothing can be dragged. */
    isFixed?: boolean;
    /** Whether it's looked at square on, so that a finger moves it rather than turns it. */
    isFlat?: boolean;
    /** Whether a click measures what's under it rather than picks it. */
    isMeasuring?: boolean;
    /** Whether a click tags the edge or the face under it rather than picks its part. */
    isTagging?: boolean;
    /** What a drag draws a line on, in place of turning the view. */
    drawingOn?: DrawingOn;
    /** Those picked for an edge or a face of theirs, which is marked in place of all of it. */
    taggedOn?: ReadonlySet<string>;
    /** Those drawn in one color, unless they're selected. */
    tints?: ReadonlyMap<string, Tint>;
    /** What it goes through over and over, in place of staying in its pose. */
    playing?: Playing;
    /** How fast that is. */
    speed?: Speed;
    /** Where it could go, for all of that to be fitted before it plays. */
    reaches?: readonly Moved[];
    /** What it goes through in order, whose poses say what's there in place of `pose`. */
    sequence?: SceneSequence;
    /** Whether what its motors drive turns, over and over. What moves turns what drives it either way. */
    isRunning?: boolean;
    /** What the drawing is centered on, and so turns around, wherever all of it is fitted. The middle of what's fitted, without. */
    centeredOn?: ReadonlySet<string>;
}

export interface DrawingOn {
    parts: ReadonlySet<string>;
    /** The only side there is to draw on, once something is drawn. */
    side?: Side;
    /** The side of a part that faces someone who looks from that way, in its own axes, where they pressed it. */
    sideOf: (part: string, towardEye: Vec3, normal?: Vec3) => Side | undefined;
    color: string;
    width: number;
}

export interface Playing {
    /** How far each driver is at each stop, by its id. It goes evenly from one to the next, slowing only at the ends. */
    stops: readonly Moved[];
    /** From the first stop to the last. */
    seconds: number;
    /** How fast it really goes, or that its file doesn't say enough to know. Absent where more than one movement is played. */
    real?: RealTime | "unknown";
    /** Whether it starts over from the first, rather than coming back the way it went. */
    isOneWay?: boolean;
}

export type Moved = Readonly<Record<string, number>>;

/** A comment's marker, which the stage keeps over its part. */
export interface Pin {
    /** The part's id, or its entry's. */
    part: string;
    /** In the part's own axes. Its middle without. */
    at?: [number, number, number];
}

/** What to fit to the canvas: everything shown, without. */
interface Fit {
    /** Only these parts. */
    only?: ReadonlySet<string>;
    from?: CommentView["direction"];
    /** How many pixels at the bottom are under something. */
    covered?: number;
}

/** What someone does with the part under the pointer, or with none. */
export interface StageActions {
    /** `at` is where on it, in its own axes. */
    onPick: (id: string | undefined, at: Pin["at"]) => void;
    /** A second tap soon after one, which was already picked. */
    onDoubleTap: (id: string | undefined, at: Pin["at"]) => void;
    /** Before a `contextmenu` event for it, which only comes when the press wasn't a drag. */
    onMenu: (id: string | undefined) => void;
    /** Once the pointer is over another part, or over none. */
    onHover?: (id: string | undefined) => void;
    /** Once a drag is done. */
    onMove: (moved: Moved) => void;
    /** What to measure, or nothing for a click past everything. */
    onMeasure?: (measured: Measured | undefined) => void;
    /** What of a part to tag. */
    onTag?: (tag: TaggedGeometry) => void;
    /** What was drawn on a part's side in one go: one point, for a click. */
    onDraw?: (side: Side, points: Point[]) => void;
    /** A click on a pickable stroke, by its key. */
    onStroke?: (key: string) => void;
    /** Each time anything is moved, with how far each driver then is, by its id. */
    onPlaced?: (moved: Moved) => void;
}

/** A scene's packs, each once it has come. */
export type Packs = readonly (PackedMesh[] | undefined)[];

interface Hit {
    id: string;
    at: Pin["at"];
    point: Vector3;
    /** What of the part is under the pointer. */
    body: Object3D;
    /** Which of that's triangles, in `drawnOf`. */
    triangle: number | undefined;
    /** Which way the face there points, in the body's axes. */
    normal?: Vector3;
}

/** An edge or a face of a part, or the wall of a hole in it. */
interface TaggableOn {
    id: string;
    body: Object3D;
    found: FoundGeometry;
}

interface Tap {
    at: Vector2;
    time: number;
    hit: Hit | undefined;
}

interface PlacedPart {
    part: ScenePart;
    object: Group;
    /** What moves by itself: each link of an energy chain, or just `object`. */
    bodies: Group[];
    own: Map<Object3D, Material>;
    /** Only a belt's or chain's, in enough detail to have them. */
    links?: LoopLinks;
    /** Only an inline tensioner's: the chain it goes along with. */
    along?: PlacedPart;
}

/** What someone is drawing on a side of a part. */
interface WireLine {
    side: Side;
    points: Point[];
    press: PointerEvent;
}

/** What someone is moving, or will be once the pointer goes far enough. */
interface Drag {
    driver: Driver;
    /** The lift it drives all of, from wherever that's held: `driver` is its innermost stage. */
    lift?: Lift;
    /** What's held, before its joint moved, in millimeters. */
    home: [number, number, number];
    isMoving: boolean;
}

function matrixOf({ x, y, z, origin }: Frame): Matrix4 {
    return new Matrix4()
        .makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z))
        .setPosition(new Vector3(...origin).divideScalar(1000));
}

function placeOf(part: ScenePart, pose: string): Matrix4 | undefined {
    const at = part.placed[pose];
    if (at === undefined) return undefined;
    const axis = (i: number) => new Vector3(at[i], at[i + 1], at[i + 2]);
    return new Matrix4()
        .makeBasis(axis(0), axis(3), axis(6))
        .setPosition(axis(9));
}

/** What holds a model's place until its mesh comes: the box around it. */
function buildPlaceholder({ bounds: [low, high] }: SceneModel): Group {
    const [corner, opposite] = [new Vector3(...low), new Vector3(...high)];
    const size = opposite.clone().sub(corner);
    const middle = corner.add(opposite).divideScalar(2);
    return new Group().add(
        new Mesh(
            new BoxGeometry(...size.toArray()).translate(...middle.toArray()),
            new MeshStandardMaterial({
                color: 0x868e96,
                transparent: true,
                opacity: 0.15,
                depthWrite: false
            })
        )
    );
}

/** What turning a part about its own axis does, in meters. */
function turnedBy({ origin, axis }: SceneSpin, angle: number): Matrix4 {
    const at = new Vector3(...origin).divideScalar(1000);
    const turn = new Matrix4().makeRotationAxis(new Vector3(...axis), angle);
    return turn.setPosition(at.clone().sub(at.clone().applyMatrix4(turn)));
}

const NOTHING_MOVES = new Mechanism({ movers: [], joints: [], linkages: [] });

/** Draws an assembly in a box, only when something changes. */
export class AssemblyStage {
    private readonly renderer: WebGLRenderer;
    private readonly scene = new Scene();
    private readonly camera = new OrthographicCamera();
    private readonly controls: OrbitControls;
    private readonly stopPassing: () => void;
    private readonly cube: ViewCube;
    private readonly guides: Guides;
    private readonly handles: Handles;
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
    /** By their tint, each made once. */
    private readonly tinted = new Map<
        string,
        [MeshStandardMaterial, LineBasicMaterial]
    >();
    private readonly raycaster = new Raycaster();
    private readonly ruler = new Group();
    private readonly rulerLine: LineBasicMaterial;
    private readonly rulerEnd: MeshBasicMaterial;
    private models: Group[] = [];
    /** The models still held by a placeholder, by index, and where their meshes will be. */
    private awaited = new Map<number, [number, number]>();
    /** What each model is drawn from, once it has come. */
    private meshes: (DrawnMesh | undefined)[] = [];
    /** The models to draw another way, by index. */
    private stale = new Set<number>();
    private redrawing: number | undefined;
    private isSettled = false;
    private simplifier: Simplifier | undefined;
    private isDisposed = false;
    /** To what's on the canvas, which outlives this in a page. */
    private readonly listening = new AbortController();
    private parts: PlacedPart[] = [];
    private shown: Shown | undefined;
    /** What moves the parts. A robot published before they could be dragged has none. */
    private motion: AssemblyScene["motion"];
    private mechanism = NOTHING_MOVES;
    private position = NOTHING_MOVES.start;
    /** Where it's on its way to. */
    private goal = NOTHING_MOVES.start;
    private lifts: Lift[] = [];
    private drag: Drag | undefined;
    /** Whether it's wherever someone slides it, over whatever is shown. */
    private isSliding = false;
    private readout: HTMLElement | undefined;
    private tags: readonly TaggedGeometry[] = [];
    private readonly tagMarks: Mesh[] = [];
    private readonly tagEdge: LineMaterial;
    private readonly tagFace: MeshBasicMaterial;
    private readonly outline: Outline;
    private strokes: readonly Stroke[] = [];
    private readonly strokeMarks = new Strokes();
    private line: WireLine | undefined;
    private readonly lineMark = new Strokes();
    private highlighted: ReadonlySet<string> = new Set();
    /** Where the pointer is, while it's over the drawing and no button is down. */
    private pointer: [number, number] | undefined;
    /** The part it was last found over. */
    private under: string | undefined;
    private seeking: number | undefined;
    /** The place of the part at each point of what's drawn now, once that's needed. */
    private seen: Uint8Array | undefined;
    private seenAt = 0;
    private readonly seenTarget = new WebGLRenderTarget(1, 1);
    private seenAs: MeshBasicMaterial[] = [];
    private hovered: (TaggableOn & { mark: Mesh }) | undefined;
    private readonly hoverEdge: LineMaterial;
    private readonly hoverFace: MeshBasicMaterial;
    private trains: readonly SceneTrain[] = [];
    /** How far each train that moves nothing has turned, in radians of its fastest part. */
    private turned: number[] = [];
    private running = 0;
    private detail: Detail = startingDetail();
    /** Only while nobody has picked how much is drawn. */
    private picker: DetailPicker | undefined = new DetailPicker(this.detail);
    private pins: { pin: Pin; element: HTMLElement }[] = [];
    private mouse: MouseControls = DEFAULT_MOUSE_CONTROLS;
    private pressed:
        | { button: number; at: Vector2; slop: number; isTouch: boolean }
        | undefined;
    private tapped: Tap | undefined;
    private moving = 0;
    private turning = 0;
    private queued: number | undefined;
    /** The model's height across the canvas at a zoom of 1. */
    private span = 1;

    constructor(
        private readonly box: HTMLElement,
        labels: CubeLabels,
        colors: StageColors,
        private readonly actions: StageActions,
        /** Whether it's a figure in a page, which still scrolls over it. */
        private readonly isInPage = false
    ) {
        this.renderer = isInPage ? takeRenderer() : makeRenderer();
        this.setPixels();
        const canvas = this.renderer.domElement;
        canvas.style.display = "block";
        if (isInPage) canvas.style.visibility = "hidden";
        canvas.style.touchAction = "none";
        box.appendChild(canvas);
        this.camera.up.copy(UP);
        this.camera.position.copy(HOME).multiplyScalar(DISTANCE);
        addLights(this.scene, this.camera, 0.7);
        this.scene.add(this.camera);
        // Or drawing a layer they aren't on has every part's lighting set up again
        this.scene.traverse((each) => each.layers.enableAll());
        this.selectedFace = new MeshStandardMaterial({
            color: threeColor(colors.selected),
            roughness: 0.5,
            polygonOffset: true,
            polygonOffsetFactor: 0.5,
            polygonOffsetUnits: 0.5
        });
        this.selectedEdge = new LineBasicMaterial({
            color: threeColor(colors.line)
        });
        this.cube = new ViewCube(labels, colors);
        this.guides = new Guides(colors);
        this.handles = new Handles(colors.handle);
        const seenThrough = {
            color: threeColor(colors.handle),
            depthTest: false,
            transparent: true
        };
        this.rulerLine = new LineBasicMaterial(seenThrough);
        this.rulerEnd = new MeshBasicMaterial(seenThrough);
        this.tagEdge = new LineMaterial({
            ...seenThrough,
            linewidth: TAG_WIDTH
        });
        this.tagFace = new MeshBasicMaterial({
            color: threeColor(colors.handle),
            side: DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1
        });
        const hovered = threeColor(colors.hovered);
        this.outline = new Outline(hovered);
        this.hoverEdge = this.tagEdge.clone();
        this.hoverFace = this.tagFace.clone();
        for (const material of [this.hoverEdge, this.hoverFace]) {
            material.color = hovered;
        }
        this.scene.add(this.guides.root, this.handles.root, this.ruler);

        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.zoomToCursor = true;
        if (isInPage) {
            canvas.style.touchAction = "pan-y";
        }
        this.controls.addEventListener("change", this.changed);
        // Captured, so that they come before the controls' own
        box.addEventListener("pointerdown", this.steer, { capture: true });
        box.addEventListener("wheel", this.steerWheel, {
            capture: true,
            passive: true
        });
        box.addEventListener("contextmenu", this.steerMenu, { capture: true });
        const { signal } = this.listening;
        box.addEventListener("pointerleave", this.letWheelGo, { signal });
        canvas.addEventListener("pointerdown", this.press, { signal });
        canvas.addEventListener("pointermove", this.hover, { signal });
        canvas.addEventListener("pointerup", this.release, { signal });
        canvas.addEventListener("pointercancel", this.letGo, { signal });
        canvas.addEventListener("touchend", this.lift, { signal });
        canvas.addEventListener("touchcancel", this.lift, { signal });
        canvas.addEventListener("click", this.click, { signal });
        canvas.addEventListener("pointerleave", this.leave, { signal });
        this.stopPassing = passGestures(box, canvas);
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(box);
        this.resize();
    }

    /** Swaps in an assembly, keeping the view of the one before it. */
    load(scene: AssemblyScene): void {
        const isFirst = this.models.length === 0;
        this.clear();
        this.meshes = scene.models.map(({ mesh }) => mesh);
        this.models = scene.models.map((model, i) => {
            if (model.packed) this.awaited.set(i, model.packed);
            else this.stale.add(i);
            return buildPlaceholder(model);
        });
        this.parts = scene.parts.map((part) => {
            const object = new Group();
            this.scene.add(object);
            const pieces = part.place && piecesIn(part.place);
            const bodies = pieces
                ? Array.from({ length: pieces }, () => new Group())
                : [object];
            if (pieces) object.add(...bodies);
            return { part, object, bodies, own: new Map<Object3D, Material>() };
        });
        for (const chain of this.parts) {
            const joined = chain.part.run?.loop?.joined;
            const tensioner = this.parts.find(
                ({ part }) => part.id === joined?.part
            );
            if (tensioner) tensioner.along = chain;
        }
        this.parts.forEach(this.dress);
        // Each part's color is its place in the list, counted from 1
        this.seenAs = this.parts.map((_, i) => {
            const material = new MeshBasicMaterial();
            const place = i + 1;
            material.color.setRGB((place & 255) / 255, (place >> 8) / 255, 0);
            return material;
        });
        this.motion = scene.motion;
        this.lifts = liftsIn(scene);
        this.trains = scene.trains ?? [];
        this.turned = this.trains.map(() => 0);
        this.mechanism = scene.motion
            ? new Mechanism(scene.motion)
            : NOTHING_MOVES;
        this.position = this.goal = this.mechanism.start;
        this.guides.load(scene.limits);
        this.shown = undefined;
        this.show({
            pose: scene.poses[0],
            selected: new Set(),
            hidden: new Set(),
            isGhosted: false
        });
        if (isFirst) this.fit(false);
    }

    /** The models of what's drawn or outlined, by index. */
    private needed(): Set<number> {
        return new Set(
            this.parts.flatMap(({ part, object }) =>
                object.visible ||
                this.isGhost(part) ||
                this.highlighted.has(part.id)
                    ? [part.model]
                    : []
            )
        );
    }

    /** Draws each model that's needed and stale as the detail now has it, a few a frame. */
    private redraw(): void {
        const isLeft = this.stale.size > 0 && this.hasAny(this.stale);
        if (!isLeft) {
            if (!this.hasAny(this.awaited)) this.settle();
            return;
        }
        if (this.redrawing !== undefined) return;
        if (this.detail !== "low" || this.simplifier) {
            this.redrawing = requestAnimationFrame(this.redrawSome);
            return;
        }
        void loadSimplifier().then((simplifier) => {
            if (this.isDisposed) return;
            this.simplifier = simplifier;
            // Without one, they're drawn in full
            this.redrawing ??= requestAnimationFrame(this.redrawSome);
        });
    }

    private trianglesIn(models: ReadonlySet<number>): number {
        return [...models].reduce(
            (sum, i) =>
                sum +
                (this.meshes[i]?.primitives ?? []).reduce(
                    (own, { indices }) =>
                        own +
                        (typeof indices === "string"
                            ? (indices.length * 3) / 4 / 4 / 3
                            : indices.length / 3),
                    0
                ),
            0
        );
    }

    private hasAny(models: { has: (model: number) => boolean }): boolean {
        return [...this.needed()].some((model) => models.has(model));
    }

    /** Once everything to show is there. Until then a page has none of it, and nothing moves to where it starts. */
    private settle(): void {
        this.isSettled = true;
        this.renderer.domElement.style.visibility = "";
    }

    /** When the last of it was drawn another way, while there's more to. */
    private redrawnAt?: number;

    private readonly redrawSome = () => {
        this.redrawing = undefined;
        const { simplifier, detail } = this;
        const start = performance.now();
        // What it took to draw what the last one left
        const drawing = start - (this.redrawnAt ?? start);
        const most = this.isInPage
            ? REDRAWING_IN_PAGE_MS
            : MathUtils.clamp(drawing, REDRAWING_MS, REDRAWING_SLOWLY_MS);
        const done = new Set<number>();
        const needed = this.needed();
        const isHeavy = !this.isInPage || this.trianglesIn(needed) > HEAVY;
        for (const i of needed) {
            const mesh = this.meshes[i];
            if (!mesh || !this.stale.delete(i)) continue;
            dispose(this.models[i]);
            this.models[i] =
                detail === "low" && simplifier && isHeavy
                    ? buildSimplePart(mesh, simplifier)
                    : buildPart(mesh, detail !== "low");
            done.add(i);
            if (performance.now() - start > most) break;
        }
        this.dressAll(done);
        this.redraw();
        this.redrawnAt =
            this.redrawing === undefined ? undefined : performance.now();
    };

    /** Draws every part of some models as they now are. */
    private dressAll(models: ReadonlySet<number>): void {
        if (models.size === 0) return;
        this.parts
            .filter(({ part }) => models.has(part.model))
            .forEach(this.dress);
        this.show(this.shown!);
        this.showTags(this.tags);
        this.showStrokes(this.strokes);
    }

    /** Puts each model in its placeholder's place, once its mesh has come. */
    showPacks(packs: Packs): void {
        for (const [i, [pack, place]] of this.awaited) {
            const mesh = packs[pack]?.[place];
            if (!mesh) continue;
            this.awaited.delete(i);
            this.meshes[i] = mesh;
            this.stale.add(i);
        }
        this.redraw();
    }

    /** Draws a part as its model now is. */
    private readonly dress = (placed: PlacedPart) => {
        const { part, bodies, own } = placed;
        own.clear();
        this.thinnedAt = undefined;
        // It could be on what's drawn over
        this.markHovered(undefined);
        placed.links?.dispose();
        const { run } = part;
        placed.links =
            run?.loop &&
            LoopLinks.of(run.loop, run.type === "chain", this.detail);
        for (const body of bodies) {
            body.clear();
            const { children } =
                placed.links?.object ?? this.models[part.model].clone();
            for (const child of children.slice()) {
                child.userData.part = part.id;
                if (child instanceof LineSegments === false) {
                    child.layers.enable(SEEN_LAYER);
                    if (this.highlighted.has(part.id)) {
                        child.layers.enable(OUTLINED_LAYER);
                    }
                }
                own.set(child, (child as Mesh).material as Material);
                body.add(child);
            }
        }
    };

    setDetail(setting: DetailSetting): void {
        const isAuto = setting === "auto";
        if (isAuto && this.picker) return;
        this.picker = isAuto ? new DetailPicker(this.detail) : undefined;
        if (!isAuto) this.drawIn(setting);
    }

    private setPixels(): void {
        this.renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, PIXEL_RATIOS[this.detail])
        );
    }

    private drawIn(detail: Detail): void {
        if (detail === this.detail) return;
        const isOtherShape = (detail === "low") !== (this.detail === "low");
        this.detail = detail;
        this.setPixels();
        if (isOtherShape) {
            this.meshes.forEach((mesh, i) => mesh && this.stale.add(i));
        }
        this.parts.filter(({ part }) => part.run?.loop).forEach(this.dress);
        // Which also draws what's stale
        if (this.shown) this.show(this.shown);
    }

    setMouse(mouse: MouseControls): void {
        this.mouse = mouse;
    }

    show(shown: Shown): void {
        const before = this.shown;
        this.shown = shown;
        this.controls.touches.ONE = shown.isFlat ? TOUCH.PAN : TOUCH.ROTATE;
        for (const [i, { part, object, own }] of this.parts.entries()) {
            object.visible = this.isDrawn(part);
            const isSelected =
                shown.selected.has(part.id) && !shown.taggedOn?.has(part.id);
            const tint =
                this.isGhost(part) && shown.ghosts
                    ? {
                          color: shown.ghosts,
                          isFaint: true,
                          opacity: GHOST_OPACITY
                      }
                    : shown.tints?.get(part.id);
            for (const [child, material] of own) {
                const [face, edge] = isSelected
                    ? [this.selectedFace, this.selectedEdge]
                    : tint
                      ? this.tintedAs(tint)
                      : shown.isGhosted
                        ? [this.ghostFace, this.ghostEdge]
                        : [material, material];
                (child as Mesh).material =
                    child instanceof LineSegments ? edge : face;
                // A see-through face would show where its decals lie
                child.visible = !child.userData.isDecal || face === material;
                // See-through parts are blended in one order, or they'd change color as they pass each other
                child.renderOrder =
                    face === material || isSelected
                        ? 0
                        : tint?.isTraced
                          ? 1
                          : i / this.parts.length;
            }
        }
        if (shown.isRunning !== before?.isRunning) {
            if (shown.isRunning) this.run();
            else cancelAnimationFrame(this.running);
        }
        // Meshes still come while someone drags
        if (this.isSliding) {
            this.place(this.position);
        } else if (shown.playing) {
            if (shown.playing !== before?.playing) this.play(shown.playing);
        } else if (!this.drag?.isMoving) {
            this.goTo(this.goalOf(shown), !before || !this.isSettled);
        }
        this.handles.show(this.handlesOn(shown));
        this.changed();
        this.redraw();
    }

    private isGhost({ id, placed }: ScenePart): boolean {
        const { ghosts, hidden, pose } = this.shown!;
        return (
            ghosts !== undefined && hidden.has(id) && placed[pose] !== undefined
        );
    }

    /** Draws everything, with ghosts only there meanwhile, so that nothing picks, measures or fits them. */
    private drawScene(): void {
        const ghosts = this.parts.filter(({ part }) => this.isGhost(part));
        for (const { object } of ghosts) object.visible = true;
        this.renderer.render(this.scene, this.camera);
        for (const { object } of ghosts) object.visible = false;
    }

    /** Whether a part is there now, or in any pose of the sequence it's in. */
    private isDrawn({ id, placed }: ScenePart, isEver = false): boolean {
        const { hidden, pose, sequence } = this.shown!;
        if (hidden.has(id)) return false;
        if (!sequence) return placed[pose] !== undefined;
        if (id === sequence.piece?.part) return true;
        const poses = isEver
            ? sequence.steps
            : [poseIn(sequence, this.moved())];
        return poses.some((each) => placed[each] !== undefined);
    }

    /** Outlines some parts, even those that are hidden or behind others. */
    highlight(ids: ReadonlySet<string>): void {
        if (ids === this.highlighted) return;
        this.highlighted = ids;
        for (const { part, own } of this.parts) {
            const isOn = ids.has(part.id);
            for (const child of own.keys()) {
                if (child instanceof LineSegments) continue;
                if (isOn) child.layers.enable(OUTLINED_LAYER);
                else child.layers.disable(OUTLINED_LAYER);
            }
        }
        this.redraw();
        this.queue();
    }

    private tintedAs(tint: Tint) {
        const { color, isFaint, isTraced = false } = tint;
        const { opacity = isFaint ? 0.3 : 1 } = tint;
        const key = `${color} ${isFaint} ${isTraced} ${opacity}`;
        const found = this.tinted.get(key);
        if (found) return found;
        const look = {
            color: threeColor(color),
            // What's traced is drawn with what's see-through, after the rest
            transparent: isFaint || isTraced,
            depthWrite: !isFaint,
            depthTest: !isTraced
        };
        const made: [MeshStandardMaterial, LineBasicMaterial] = [
            new MeshStandardMaterial({
                ...look,
                opacity,
                roughness: 0.5,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1
            }),
            new LineBasicMaterial({
                ...look,
                opacity: Math.min(1, 2 * opacity)
            })
        ];
        made[1].color.multiplyScalar(0.5);
        this.tinted.set(key, made);
        return made;
    }

    private goalOf({ pose, moved }: Shown): Position {
        const amounts = moved ?? this.motion?.poses[pose] ?? {};
        return this.mechanism.moveTo(amounts).position;
    }

    private goTo(goal: Position, isFirst: boolean): void {
        cancelAnimationFrame(this.moving);
        this.goal = goal;
        if (this.isElsewhere(goal) && !isFirst) this.move();
        // A pose can still bring back a part, or place one that nothing says how to move
        else this.place(goal);
    }

    private isElsewhere(goal: Position): boolean {
        return goal.amounts.some(
            (amount, i) => Math.abs(amount - this.position.amounts[i]) > 1e-3
        );
    }

    /** A handle for each way that everything picked moves together. */
    private handlesOn({ selected, isFixed, playing }: Shown): Handle[] {
        const { motion, mechanism, position } = this;
        const picked = this.parts.filter(
            ({ part, object }) => object.visible && selected.has(part.id)
        );
        if (!motion || isFixed || playing || picked.length === 0) return [];
        const [first, ...others] = picked.map(({ part }) =>
            part.place ? mechanism.driversOf(part.place) : []
        );
        const shared = first.filter(({ mover }) =>
            others.every((drivers) =>
                drivers.some((driver) => driver.mover === mover)
            )
        );
        if (shared.length === 0) return [];
        const around = new Box3();
        // An energy chain is held by its last link
        for (const { bodies } of picked) {
            around.expandByObject(bodies[bodies.length - 1]);
        }
        const middle = around.getCenter(new Vector3()).multiplyScalar(1000);
        const handles = shared.map((driver) => {
            const joint = motion.joints[driver.joint];
            const { type } = motion.movers[joint.mover];
            return handleAt(
                driver,
                type,
                joint,
                pointFrom(
                    inverse(position.joints[driver.joint]),
                    middle.toArray()
                )
            );
        });
        // Two the same way would be drawn over each other
        return handles.filter(
            ({ type, home }, i) =>
                !handles
                    .slice(0, i)
                    .some(
                        (other) =>
                            other.type === type &&
                            Math.abs(
                                new Vector3(...other.home.z).dot(
                                    new Vector3(...home.z)
                                )
                            ) > 0.99
                    )
        );
    }

    showGuides(shown: GuidesShown): void {
        this.guides.show(shown);
        this.queue();
    }

    /** Marks what's being measured: its ends so far, in meters, and a line between them. */
    showRuler(ends: readonly Vec3[]): void {
        this.clearRuler();
        const points = ends.map((end) => new Vector3(...end));
        for (const point of points) {
            const end = new Mesh(new SphereGeometry(1, 16, 12), this.rulerEnd);
            end.position.copy(point);
            this.ruler.add(end);
        }
        if (points.length > 1) {
            const line = new BufferGeometry().setFromPoints(points);
            this.ruler.add(new Line(line, this.rulerLine));
        }
        this.ruler.traverse((child) => (child.renderOrder = 2));
        this.queue();
    }

    /** Marks edges and faces of parts, each where it is on the part as it's now drawn. */
    showTags(tags: readonly TaggedGeometry[]): void {
        this.tags = tags;
        this.clearTags();
        for (const tag of tags) {
            const on = this.parts.find(({ part }) => part.id === tag.part);
            const body = on?.bodies[0];
            const found = body && foundOn(body, tag);
            if (!found) continue;
            const mark = markOf(found, this.tagEdge, this.tagFace);
            this.tagMarks.push(mark);
            body.add(mark);
        }
        this.queue();
    }

    /** Draws lines on parts from now on, each where its part is. */
    showStrokes(strokes: readonly Stroke[]): void {
        this.strokes = strokes;
        this.strokeMarks.show(strokes, this.bodyOf);
        this.queue();
    }

    private readonly bodyOf = (id: string | undefined) =>
        id === undefined
            ? this.scene
            : this.parts.find(({ part }) => part.id === id)?.bodies[0];

    private clearTags(): void {
        for (const mark of this.tagMarks) {
            clear(mark);
        }
        this.tagMarks.length = 0;
    }

    private markHovered(on: TaggableOn | undefined): void {
        const { hovered } = this;
        if (!hovered && !on) return;
        const isSame =
            on &&
            hovered?.body === on.body &&
            isSameGeometry(hovered.found, on.found);
        if (isSame) return;
        if (hovered) clear(hovered.mark);
        this.hovered = undefined;
        if (on) {
            const mark = markOf(on.found, this.hoverEdge, this.hoverFace);
            this.hovered = { ...on, mark };
            on.body.add(mark);
        }
        this.queue();
    }

    private clearRuler(): void {
        for (const child of this.ruler.children) {
            (child as Mesh | Line).geometry.dispose();
        }
        this.ruler.clear();
    }

    /** Keeps each element over its pin's part from now on. */
    setPins(pins: { pin: Pin; element: HTMLElement }[]): void {
        this.pins = pins;
        this.queue();
    }

    /** Says how far a drag has gone, beside the pointer. */
    setReadout(element: HTMLElement | undefined): void {
        this.readout = element;
    }

    view(): CommentView {
        const { target } = this.controls;
        return {
            direction: this.direction().toArray(),
            target: target.toArray(),
            height: this.span / this.camera.zoom
        };
    }

    lookFrom({ direction, target, height }: CommentView, covered = 0): void {
        const from = new Vector3(...direction);
        this.look(
            from,
            this.above(new Vector3(...target), from, height, covered),
            this.span / height,
            true
        );
    }

    /** What to look at for a point to be in the middle of what isn't covered. */
    private above(
        at: Vector3,
        direction: Vector3,
        height: number,
        covered: number
    ): Vector3 {
        const { up } = axesOf(direction);
        const pixels = covered / 2 / this.box.clientHeight;
        return at.addScaledVector(up, -pixels * height);
    }

    /** A picture of what's shown, without the cube, to draw on. */
    capture(background: string): Screenshot {
        const { domElement } = this.renderer;
        const picture = document.createElement("canvas");
        picture.width = domElement.width;
        picture.height = domElement.height;
        const context = picture.getContext("2d")!;
        context.fillStyle = background;
        context.fillRect(0, 0, picture.width, picture.height);
        this.handles.root.visible = false;
        // What's drawn is gone once this returns to the browser
        this.drawScene();
        context.drawImage(domElement, 0, 0);
        const screenshot = {
            picture,
            width: this.box.clientWidth,
            height: this.box.clientHeight,
            view: this.view(),
            pose: this.shown!.pose,
            moved: this.shown!.moved,
            partAt: this.partsSeen()
        };
        this.handles.root.visible = true;
        this.queue();
        return screenshot;
    }

    /** Finds the part at a point of what's shown now, even once that changes. */
    private partsSeen(): Screenshot["partAt"] {
        const { isGhosted, selected } = this.shown!;
        const { parts, seenTarget } = this;
        const ghosts = parts.filter(
            ({ part, object }) =>
                isGhosted && object.visible && !selected.has(part.id)
        );
        for (const { object } of ghosts) object.visible = false;
        const seen = this.see();
        for (const { object } of ghosts) object.visible = true;
        const { width, height } = seenTarget;
        return (x, y) => partIn(seen, width, height, parts, x, y);
    }

    /** Draws each part in the color of its place in the list, and reads that back. */
    private see(): Uint8Array {
        const { renderer, camera, seenTarget: target } = this;
        const width = Math.ceil(this.box.clientWidth / SEEN_STEP);
        const height = Math.ceil(this.box.clientHeight / SEEN_STEP);
        const drawn = this.parts.flatMap(({ object, own }, i) =>
            object.visible
                ? [...own.keys()].map((child) => {
                      const mesh = child as Mesh;
                      const { material } = mesh;
                      if (mesh.layers.isEnabled(SEEN_LAYER)) {
                          mesh.material = this.seenAs[i];
                      }
                      return { mesh, material };
                  })
                : []
        );
        const { mask: layers } = camera.layers;
        camera.layers.set(SEEN_LAYER);
        target.setSize(width, height);
        renderer.setRenderTarget(target);
        renderer.render(this.scene, camera);
        const seen = new Uint8Array(width * height * 4);
        renderer.readRenderTargetPixels(target, 0, 0, width, height, seen);
        renderer.setRenderTarget(null);
        camera.layers.mask = layers;
        for (const { mesh, material } of drawn) mesh.material = material;
        return seen;
    }

    /** Fits what's shown, or some of it, to the canvas, turning to a view if it's given one. */
    fit(isAnimated = true, { only, from, covered = 0 }: Fit = {}): void {
        const around = new Box3();
        const center = new Box3();
        const corners: Vector3[] = [];
        const { mechanism, shown } = this;
        const centeredOn = shown?.centeredOn ?? new Set<string>();
        // Where it's going, when it's on its way to another pose, or everywhere it plays through
        const stops = shown?.playing?.stops ?? shown?.reaches;
        const positions = stops?.map(
            (amounts) => mechanism.moveTo(amounts).position
        ) ?? [this.goal];
        for (const placed of this.parts) {
            const { part, object, bodies } = placed;
            const isShown = shown?.sequence
                ? this.isDrawn(part, true)
                : object.visible;
            if (!isShown || (only && !only.has(part.id))) continue;
            for (const position of positions) {
                const places = this.placesOf(placed, position);
                for (const [i, place] of places.entries()) {
                    for (const child of bodies[i].children as Mesh[]) {
                        // All of a belt's or chain's links, not one
                        const bounded =
                            child instanceof InstancedMesh
                                ? (child as InstancedMesh)
                                : child.geometry;
                        bounded.computeBoundingBox();
                        const own = bounded.boundingBox!;
                        if (own.isEmpty()) continue;
                        const box = own.clone().applyMatrix4(place);
                        around.union(box);
                        if (centeredOn.has(part.id)) center.union(box);
                        corners.push(
                            ...cornersOf(own).map((at) =>
                                at.applyMatrix4(place)
                            )
                        );
                    }
                }
            }
        }
        if (around.isEmpty()) return;
        const guides = this.guides.bounds();
        if (!only && !guides.isEmpty()) {
            around.union(guides);
            corners.push(...cornersOf(guides));
        }
        const isWhole = !only || [...centeredOn].every((id) => only.has(id));
        const isCentered = isWhole && !center.isEmpty();
        const target = (isCentered ? center : around).getCenter(new Vector3());
        const direction = from ? new Vector3(...from) : this.direction();
        const { right, up } = axesOf(direction);
        // How far across the picture it all reaches, seen from there
        const reach = (axis: Vector3) => {
            const middle = target.dot(axis);
            let low = Infinity;
            let high = -Infinity;
            for (const corner of corners) {
                const at = corner.dot(axis) - middle;
                low = Math.min(low, at);
                high = Math.max(high, at);
            }
            if (isCentered) return 2 * Math.max(high, -low);
            target.addScaledVector(axis, (low + high) / 2);
            return high - low;
        };
        const [across, upward] = [reach(right), reach(up)];
        const { clientWidth, clientHeight } = this.box;
        const free = Math.max(clientHeight - covered, clientHeight / 4, 1);
        const aspect = clientWidth / free;
        const fitted = Math.max(upward, across / aspect, 1e-3);
        const height = (fitted * MARGIN * clientHeight) / free;
        this.look(
            direction,
            this.above(target, direction, height, clientHeight - free),
            this.span / height,
            isAnimated
        );
    }

    /** Closer by this many times, or further away under 1. */
    zoomBy(times: number): void {
        const { controls, camera } = this;
        this.hasWheel = true;
        const zoom = camera.zoom * times;
        this.look(this.direction(), controls.target.clone(), zoom, true);
    }

    dispose(): void {
        this.isDisposed = true;
        cancelAnimationFrame(this.redrawing ?? 0);
        cancelAnimationFrame(this.turning);
        cancelAnimationFrame(this.queued ?? 0);
        this.observer.disconnect();
        this.stopPassing();
        this.box.removeEventListener("pointerdown", this.steer, true);
        this.box.removeEventListener("wheel", this.steerWheel, true);
        this.box.removeEventListener("contextmenu", this.steerMenu, true);
        this.controls.dispose();
        this.listening.abort();
        if (this.isInPage) keepShaders(this.renderer);
        this.clear();
        this.cube.dispose();
        this.guides.dispose();
        this.handles.dispose();
        this.clearRuler();
        this.clearTags();
        this.strokeMarks.dispose();
        this.lineMark.dispose();
        this.tagFace.dispose();
        this.tagEdge.dispose();
        this.hoverFace.dispose();
        this.hoverEdge.dispose();
        this.outline.dispose();
        this.seenTarget.dispose();
        this.rulerLine.dispose();
        this.rulerEnd.dispose();
        this.selectedFace.dispose();
        this.selectedEdge.dispose();
        this.ghostFace.dispose();
        this.ghostEdge.dispose();
        for (const materials of this.tinted.values()) {
            materials.forEach((material) => material.dispose());
        }
        if (this.isInPage) leaveRenderer(this.renderer);
        else endRenderer(this.renderer);
    }

    private clear(): void {
        cancelAnimationFrame(this.moving);
        cancelAnimationFrame(this.running);
        this.letGo();
        this.strokeMarks.clear();
        this.markHovered(undefined);
        this.pointAt(undefined);
        this.seenAs.forEach((material) => material.dispose());
        this.seenAs = [];
        for (const { object, links } of this.parts) {
            this.scene.remove(object);
            links?.dispose();
        }
        this.models.forEach(dispose);
        this.models = [];
        this.meshes = [];
        this.awaited.clear();
        this.stale.clear();
        this.isSettled = false;
        this.parts = [];
    }

    private direction(): Vector3 {
        return this.camera.position
            .clone()
            .sub(this.controls.target)
            .normalize();
    }

    /** Draws again once something moved, or is seen from elsewhere. */
    private readonly changed = () => {
        this.seen = undefined;
        this.queue();
    };

    private readonly queue = () => {
        this.queued ??= requestAnimationFrame(this.draw);
    };

    private readonly draw = () => {
        cancelAnimationFrame(this.queued ?? 0);
        this.queued = undefined;
        // Frames that also draw parts another way are slow for that
        if (
            this.redrawing === undefined &&
            this.picker?.sees(performance.now())
        ) {
            this.drawIn(this.picker.detail);
        }
        const metersPerPixel = this.metersPerPixel();
        this.guides.resize(metersPerPixel);
        for (const child of this.ruler.children) {
            if (child instanceof Mesh) {
                child.scale.setScalar(metersPerPixel * RULER_END);
            }
        }
        this.strokeMarks.scale(metersPerPixel);
        this.handles.place(
            this.position.joints,
            metersPerPixel,
            this.direction()
        );
        this.thinEdges(metersPerPixel / this.renderer.getPixelRatio());
        this.drawScene();
        this.drawOutline();
        const up = new Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
        if (!this.isInPage) {
            this.cube.draw(this.renderer, this.direction(), up);
        }
        this.placePins();
    };

    /** How large a pixel was when its edges were last thinned out. */
    private thinnedAt?: number;

    /** Fades each part's edges as it's drawn smaller, or they'd cover it. */
    private thinEdges(pixel: number): void {
        if (pixel === this.thinnedAt) return;
        this.thinnedAt = pixel;
        const done = new Set<Material>();
        for (const { own } of this.parts) {
            for (const [child, material] of own) {
                if (child instanceof LineSegments === false) continue;
                // One for all that are of its model
                if (done.has(material)) continue;
                done.add(material);
                material.opacity = edgeOpacity(
                    child.geometry as BufferGeometry,
                    pixel
                );
                material.transparent = material.opacity < 1;
                material.visible = material.opacity > FAINTEST_EDGE;
            }
        }
    }

    private drawOutline(): void {
        const { highlighted, under, shown } = this;
        const isMarkOnly =
            shown?.isTagging && under !== undefined && highlighted.has(under);
        if (highlighted.size === 0 || isMarkOnly) return;
        const hidden = this.parts.filter(
            ({ part, object }) =>
                highlighted.has(part.id) &&
                !object.visible &&
                part.placed[shown!.pose] !== undefined
        );
        for (const { object } of hidden) object.visible = true;
        this.outline.draw(this.renderer, this.scene, this.camera);
        for (const { object } of hidden) object.visible = false;
    }

    private metersPerPixel(): number {
        return this.span / this.camera.zoom / this.box.clientHeight;
    }

    private placePins(): void {
        for (const { pin, element } of this.pins) {
            const on = this.parts.find(
                ({ part }) => part.id === pin.part || part.entry === pin.part
            );
            const isShown = on?.object.visible ?? false;
            element.style.visibility = isShown ? "visible" : "hidden";
            if (!on || !isShown) continue;
            const { bodies } = on;
            const body = bodies[Math.floor(bodies.length / 2)];
            body.updateWorldMatrix(true, false);
            const at = pin.at
                ? body.localToWorld(new Vector3(...pin.at))
                : new Box3().setFromObject(body).getCenter(new Vector3());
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
        this.seen = undefined;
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
            this.changed();
        };
        if (!isAnimated || !this.isSettled) step(1);
        else this.turning = animate(step, (id) => (this.turning = id));
    }

    /** Where each of a part's bodies goes. None where it's left out. */
    private placesOf(
        { part, along }: PlacedPart,
        position: Position
    ): Matrix4[] {
        const { place, spin } = part;
        const posed = placeOf(part, this.shown!.pose);
        const places = place
            ? framesOf(place, position).map(matrixOf)
            : posed
              ? [posed]
              : [];
        if (along?.links) {
            const [loop] = this.placesOf(along, position);
            const by = loop
                .clone()
                .multiply(along.links.joinedBy())
                .multiply(loop.clone().invert());
            return places.map((each) => each.premultiply(by));
        }
        if (!spin) return places;
        const { train, turns, clocked = 0 } = spin;
        const turned = this.turnedIn(train, position);
        // Its teeth go between the next ones', since parts are drawn however they were put in
        const angle = turned * turns + clocked;
        return places.map((each) => each.multiply(turnedBy(spin, angle)));
    }

    /** How far a train's fastest part has turned, in radians. */
    private turnedIn(train: number, { amounts }: Position): number {
        const movers = moversOf(this.trains[train]);
        if (!movers.length) return this.turned[train];
        return movers.reduce(
            (sum, { index, turns }) => sum + amounts[index] * turns,
            0
        );
    }

    /** Turns each train that moves nothing, until something else is shown. */
    private run(): void {
        cancelAnimationFrame(this.running);
        let before = performance.now();
        const next = () => {
            const now = performance.now();
            // A tab that was hidden goes on from where it was
            const seconds = Math.min((now - before) / 1000, LONGEST_FRAME);
            before = now;
            this.running = requestAnimationFrame(next);
            if (this.isSliding) return;
            const { speed = 1 } = this.shown ?? {};
            const times = speed === "real" ? 1 : speed;
            this.turned = this.turned.map(
                (each) => each + RUNNING_SPEED * times * seconds
            );
            // What plays places everything as it goes
            if (!this.shown?.playing) {
                this.place(
                    this.position,
                    this.parts.filter(({ part, along }) => {
                        const { spin, run } = along?.part ?? part;
                        const train = spin?.train ?? run?.loop?.train?.index;
                        return train !== undefined && !this.trains[train].mover;
                    })
                );
            }
        };
        this.running = requestAnimationFrame(next);
    }

    private place(position: Position, parts = this.parts): void {
        this.position = position;
        // A field element comes and goes with its poses
        if (this.shown?.sequence) {
            for (const { part, object } of this.parts) {
                object.visible = this.isDrawn(part);
            }
        }
        // First, since an inline tensioner goes where its chain does
        for (const { part, links } of parts) {
            const { train, slides } = part.run?.loop ?? {};
            links?.move(
                train ? train.links * this.turnedIn(train.index, position) : 0,
                slides && position.amounts[slides.mover]
            );
        }
        for (const placed of parts) {
            for (const [i, place] of this.placesOf(
                placed,
                position
            ).entries()) {
                const { position, quaternion, scale } = placed.bodies[i];
                place.decompose(position, quaternion, scale);
                const { id, run } = placed.part;
                const isTraced = this.shown?.tints?.get(id)?.isTraced;
                if (isTraced && run?.type === "cable") {
                    // A cord's pieces are each along X
                    scale.y *= TRACED_GIRTH;
                    scale.z *= TRACED_GIRTH;
                }
            }
        }
        this.changed();
        this.actions.onPlaced?.(this.moved());
    }

    /** Puts everything somewhere at once, for as long as someone slides it. */
    slideTo(amounts: Moved | undefined): void {
        this.isSliding = amounts !== undefined;
        if (amounts) {
            cancelAnimationFrame(this.moving);
            const { mechanism, position } = this;
            this.goal = mechanism.moveTo(amounts, position).position;
            this.place(this.goal);
        } else if (this.shown?.playing) this.play(this.shown.playing);
    }

    /** How far each driver now is, by its id, even on its way somewhere. */
    moved(): Moved {
        return this.mechanism.drivenIn(this.position);
    }

    /** Goes to the nearest of what it plays, then through it all until something else is shown. */
    private play(playing: Playing): void {
        const { mechanism, lifts } = this;
        const { stops, isOneWay } = playing;
        cancelAnimationFrame(this.moving);
        const first = partOf(stops, this.moved(), lifts);
        this.goal = mechanism.moveTo(
            amountsAt(stops, first, lifts),
            this.position
        ).position;
        const go = () => {
            let isBack = false;
            let speed = this.shown?.speed ?? 1;
            let pace = paceOf(playing, speed, isBack);
            let share = pace.shareAt(first);
            let rest = 0;
            let before = performance.now();
            const next = () => {
                const now = performance.now();
                // A tab that was hidden goes on from where it was
                const passed = Math.min((now - before) / 1000, LONGEST_PLAYED);
                before = now;
                const picked = this.shown?.speed ?? 1;
                if (picked !== speed) {
                    const part = pace.partAt(share);
                    speed = picked;
                    pace = paceOf(playing, speed, isBack);
                    share = pace.shareAt(part);
                }
                if (rest > 0) rest -= passed;
                else {
                    if (share === 1) {
                        share = 0;
                        isBack = !isOneWay && !isBack;
                        pace = paceOf(playing, speed, isBack);
                    }
                    share = Math.min(1, share + passed / pace.seconds);
                    if (share === 1) rest = pace.rest;
                }
                const part = pace.partAt(share);
                const amounts = amountsAt(
                    stops,
                    isBack ? 1 - part : part,
                    lifts
                );
                this.place(mechanism.moveTo(amounts, this.position).position);
                this.moving = requestAnimationFrame(next);
            };
            next();
        };
        if (this.isElsewhere(this.goal)) this.move(go);
        else go();
    }

    /** Moves everything to where it's going, the way it would go there. */
    private move(onThere?: () => void): void {
        const { mechanism, goal, lifts } = this;
        const from = mechanism.drivenIn(this.position);
        const to = mechanism.drivenIn(goal);
        this.moving = animate(
            (part) => {
                const amounts = amountsBetween(from, to, part, lifts);
                this.place(
                    part === 1
                        ? goal
                        : mechanism.moveTo(amounts, this.position).position
                );
                // They're put on what's picked where it ends up
                if (part === 1) this.handles.show(this.handlesOn(this.shown!));
            },
            (id) => (this.moving = id),
            onThere
        );
    }

    /** Whether the wheel zooms in a page: once someone has used the viewer, until their pointer leaves it. */
    private hasWheel = false;

    private readonly letWheelGo = () => {
        this.hasWheel = false;
    };

    /** Has the controls do what this press does in the program chosen. */
    private readonly steer = (event: PointerEvent) => {
        const { controls, mouse } = this;
        if (event.pointerType === "touch" && event.isPrimary) {
            forgetFingers(controls);
        }
        controls.zoomSpeed = 1;
        // A second finger has them both move the view
        const held = event.pointerType === "touch" && this.line?.press;
        if (held) {
            this.dropLine();
            controls.enabled = true;
            this.renderer.domElement.dispatchEvent(copyOf(held));
        }
        controls.enabled = !this.startLine(event) && !this.takeHandle(event);
        let action = dragAction(mouse.program, event);
        if (this.isInPage) {
            this.hasWheel = true;
            controls.enableZoom = true;
            // Nothing in a page is moved by it
            if (event.button === 0) action = "rotate";
        }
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
        // Otherwise the wheel is the page's
        if (this.isInPage) {
            this.controls.enableZoom =
                this.hasWheel || event.ctrlKey || event.metaKey;
        }
    };

    /** The view of the cube at a pointer, or undefined off it. */
    private cubeView({ offsetX, offsetY }: MouseEvent): Vector3 | undefined {
        if (this.isInPage) return undefined;
        const x = offsetX - (this.box.clientWidth - CUBE_SIZE);
        if (x < 0 || offsetY > CUBE_SIZE) return undefined;
        return this.cube.viewAt(
            (x / CUBE_SIZE) * 2 - 1,
            1 - (offsetY / CUBE_SIZE) * 2
        );
    }

    /** Takes hold of the side of a part to draw on, where that's what a press does. */
    private startLine(event: PointerEvent): boolean {
        const on = this.shown?.drawingOn;
        const { domElement } = this.renderer;
        const isDrawing =
            on &&
            event.button === 0 &&
            event.isPrimary &&
            event.target === domElement &&
            !this.cubeView(event);
        if (!isDrawing) return false;
        const side = on.side ?? this.sideUnder(event, on);
        const point = side && this.pointOn(side, event);
        // A press past everything still turns the view
        if (!point) return false;
        this.line = { side, points: [point], press: event };
        domElement.setPointerCapture(event.pointerId);
        this.drawLine();
        return true;
    }

    /** The side of what's pressed, or of what's right beside that: a plate can be mostly pockets. */
    private sideUnder(event: PointerEvent, on: DrawingOn): Side | undefined {
        for (const far of BESIDE) {
            for (let turn = 0; turn < (far ? 8 : 1); turn++) {
                const angle = (turn * Math.PI) / 4;
                const hit = this.hitAt(
                    event.offsetX + far * Math.cos(angle),
                    event.offsetY + far * Math.sin(angle),
                    on.parts
                );
                if (!hit) continue;
                const turned = hit.body
                    .getWorldQuaternion(new Quaternion())
                    .invert();
                const toward = this.direction().applyQuaternion(turned);
                return on.sideOf(
                    hit.id,
                    toward.toArray(),
                    hit.normal?.toArray()
                );
            }
        }
        return undefined;
    }

    /** Where a pointer is on a side, as if it had no holes. */
    private pointOn(side: Side, event: PointerEvent): Point | undefined {
        const body = this.bodyOf(side.part);
        if (!body) return undefined;
        const { clientWidth, clientHeight } = this.box;
        this.raycaster.setFromCamera(
            new Vector2(
                (event.offsetX / clientWidth) * 2 - 1,
                1 - (event.offsetY / clientHeight) * 2
            ),
            this.camera
        );
        body.updateWorldMatrix(true, false);
        const { origin, direction } = this.raycaster.ray
            .clone()
            .applyMatrix4(body.matrixWorld.clone().invert());
        return meets(side, origin.toArray(), direction.toArray());
    }

    private extendLine(line: WireLine, event: PointerEvent): void {
        const point = this.pointOn(line.side, event);
        if (!point) return;
        const last = line.points.at(-1)!;
        const away = Math.hypot(point[0] - last[0], point[1] - last[1]);
        if (away < LINE_STEP * this.metersPerPixel()) return;
        line.points.push(point);
        this.drawLine();
    }

    private drawLine(): void {
        const { line, shown } = this;
        const on = shown?.drawingOn;
        const strokes =
            line && on
                ? [
                      {
                          key: "line",
                          part: line.side.part,
                          points: line.points.map((point) =>
                              onSide(line.side, point)
                          ),
                          color: on.color,
                          width: on.width
                      }
                  ]
                : [];
        this.lineMark.show(strokes, this.bodyOf);
        this.queue();
    }

    private dropLine(): void {
        if (!this.line) return;
        this.line = undefined;
        this.drawLine();
    }

    private readonly press = (event: PointerEvent) => {
        // Holding a handle is no press on what's behind it
        if (this.drag || this.line) return;
        const at = new Vector2(event.offsetX, event.offsetY);
        const isTouch = event.pointerType === "touch";
        const slop = isTouch ? TOUCH_SLOP : CLICK_SLOP;
        this.pressed = { button: event.button, at, slop, isTouch };
        // A finger turns the view instead
        if (event.button === 0 && !isTouch) this.takePart(event);
    };

    private handleUnder(event: PointerEvent) {
        const reach =
            event.pointerType === "touch" ? HANDLE_TOUCH_REACH : HANDLE_REACH;
        return this.handles.near(
            [event.offsetX, event.offsetY],
            (at) => this.toPixels(at),
            reach
        );
    }

    private takeHandle(event: PointerEvent): boolean {
        const isOnCanvas = event.target === this.renderer.domElement;
        if (event.button !== 0 || !event.isPrimary || !isOnCanvas) return false;
        if (this.cubeView(event)) return false;
        const over = this.handleUnder(event);
        if (!over) return false;
        this.pressed = undefined;
        this.take(over.handle.driver, over.point);
        this.renderer.domElement.setPointerCapture(event.pointerId);
        return true;
    }

    private takePart(event: PointerEvent): void {
        if (!this.motion || this.shown?.isFixed || this.shown?.playing) return;
        if (this.cubeView(event)) return;
        const hit = this.hitAt(event.offsetX, event.offsetY);
        const place = this.parts.find(({ part }) => part.id === hit?.id)?.part
            .place;
        if (!hit || !place) return;
        const [driver] = this.mechanism.driversOf(place);
        if (driver) this.take(driver, hit.point);
    }

    private take(held: Driver, point: Vector3): void {
        const lift = this.lifts.find((stages) =>
            stages.some(({ mover }) => mover === held.mover)
        );
        // An outer stage waits its turn, so the pointer leads the innermost
        const driver = lift ? lift[0] : held;
        const at = point.clone().multiplyScalar(1000).toArray();
        const joint = this.position.joints[driver.joint];
        this.drag = {
            driver,
            lift,
            home: pointFrom(inverse(joint), at),
            isMoving: false
        };
    }

    /** Brings what's held to the pointer, as near as it goes. */
    private pull(event: PointerEvent): void {
        const { drag, motion, mechanism, pressed } = this;
        if (!drag || !motion) return;
        const { clientWidth, clientHeight } = this.box;
        // What's let go of out of view couldn't be taken hold of again
        const to: [number, number] = [
            MathUtils.clamp(event.offsetX, 0, clientWidth),
            MathUtils.clamp(event.offsetY, 0, clientHeight)
        ];
        if (!drag.isMoving) {
            const at = new Vector2(...to);
            if (pressed && pressed.at.distanceTo(at) < pressed.slop) return;
            // It's no click any more, even back where it started
            this.pressed = undefined;
            cancelAnimationFrame(this.moving);
            drag.isMoving = true;
        }
        const { driver, lift, home } = drag;
        const mover = motion.movers[driver.mover];
        const size = sizeOfAmount(mover);
        const others = mechanism.drivenIn(this.position);
        const start = this.position;
        const reach = (amount: number) =>
            mechanism.moveTo(
                {
                    ...others,
                    ...(lift
                        ? mechanism.raised(lift, amount, start)
                        : { [mover.id]: amount })
                },
                start
            );
        const heldAt = ({ joints }: Position) =>
            this.toPixels(
                new Vector3(
                    ...pointFrom(joints[driver.joint], home)
                ).divideScalar(1000)
            );
        const pixelsPerMm =
            (clientHeight * this.camera.zoom) / this.span / 1000;
        const amount = pulled({
            amount: lift
                ? heightOf(lift, start.amounts)
                : start.amounts[driver.mover],
            range: lift
                ? mechanism.heightsIn(lift, start)
                : mechanism.rangeIn(driver.mover, start),
            seenAt: (amount) => {
                const { position, isThere } = reach(amount);
                return isThere ? heldAt(position) : undefined;
            },
            to,
            nudge: NUDGE / size,
            most: MOST_PULL[mover.type] / size,
            least: mover.type === "slide" ? FLAT * pixelsPerMm * size : 0
        });
        this.place(reach(amount).position);
        this.goal = this.position;
        this.say(heldAt(this.position), drag);
    }

    private say([x, y]: [number, number], { driver: by, lift }: Drag) {
        const { mover: driver, joint } = by;
        const { readout, motion, position } = this;
        if (!readout || !motion) return;
        const own = motion.joints[joint].mover;
        // One that's solved for has no amount that anyone chose
        const mover = motion.movers[own].follows ? own : driver;
        readout.textContent = formatAmount(
            lift ? heightOf(lift, position.amounts) : position.amounts[mover],
            motion.movers[mover]
        );
        readout.style.visibility = "visible";
        readout.style.transform = `translate(${x}px, ${y}px) translate(1rem, -150%)`;
    }

    private readonly letGo = () => {
        const { drag, motion, mechanism } = this;
        this.drag = undefined;
        this.dropLine();
        this.controls.enabled = true;
        if (this.readout) this.readout.style.visibility = "hidden";
        if (!drag?.isMoving || !motion) return;
        const moved = mechanism.drivenIn(this.position);
        const rounded = motion.movers.flatMap((mover) =>
            mover.id in moved
                ? [[mover.id, roundAmount(moved[mover.id], mover)]]
                : []
        );
        this.actions.onMove(Object.fromEntries(rounded) as Moved);
    };

    /** Whether a button was let go where it was pressed. */
    private isClick(event: MouseEvent): boolean {
        const { pressed } = this;
        const at = new Vector2(event.offsetX, event.offsetY);
        return (
            pressed?.button === event.button &&
            pressed.at.distanceTo(at) < pressed.slop
        );
    }

    private readonly hover = (event: PointerEvent) => {
        const { style } = this.renderer.domElement;
        if (this.line && event.pointerId === this.line.press.pointerId) {
            this.extendLine(this.line, event);
            return;
        }
        if (this.drag && event.isPrimary) {
            this.pull(event);
            if (this.drag.isMoving) style.cursor = "grabbing";
            return;
        }
        const view = event.buttons ? undefined : this.cubeView(event);
        const canGrab = !event.buttons && !view && this.handleUnder(event);
        const isDrawing = this.shown?.drawingOn !== undefined;
        style.cursor = view
            ? "pointer"
            : canGrab
              ? "grab"
              : isDrawing
                ? "crosshair"
                : "";
        if (this.cube.highlight(view)) this.queue();
        // A finger would leave the last it was on lit
        const isOver =
            !view && !canGrab && !isDrawing && event.pointerType !== "touch";
        if (!event.buttons) {
            this.pointAt(isOver ? [event.offsetX, event.offsetY] : undefined);
        }
    };

    private pointAt(pointer: [number, number] | undefined): void {
        this.pointer = pointer;
        if (!pointer) {
            clearTimeout(this.seeking);
            this.seeking = undefined;
            this.setUnder(undefined);
            return;
        }
        const wait = this.seen ? 0 : this.seenAt + SEEN_MS - performance.now();
        this.seeking ??= window.setTimeout(this.seek, Math.max(wait, 0));
    }

    private readonly seek = () => {
        this.seeking = undefined;
        const { pointer, parts } = this;
        if (!pointer || parts.length === 0) return;
        if (!this.seen) {
            this.seen = this.see();
            this.seenAt = performance.now();
        }
        const { width, height } = this.seenTarget;
        const id = partIn(this.seen, width, height, parts, ...pointer);
        const on = this.shown?.isTagging
            ? this.taggableAt(...pointer, id)
            : undefined;
        this.setUnder(on?.id ?? id);
        this.markHovered(on);
    };

    private setUnder(id: string | undefined): void {
        if (!id) this.markHovered(undefined);
        if (id === this.under) return;
        this.under = id;
        this.actions.onHover?.(id);
    }

    private readonly leave = () => {
        this.pointAt(undefined);
        if (this.cube.highlight(undefined)) this.queue();
    };

    private readonly click = (event: MouseEvent) => {
        if (!this.isClick(event)) return;
        const before = this.tapped;
        this.tapped = undefined;
        const view = this.cubeView(event);
        if (view) {
            this.cube.highlight(undefined);
            this.fit(true, { from: view.toArray() });
            return;
        }
        if (this.shown?.drawingOn) return;
        const at = new Vector2(event.offsetX, event.offsetY);
        if (this.shown?.isMeasuring) {
            this.actions.onMeasure?.(this.measuredAt(at.x, at.y));
            return;
        }
        const stroke = this.strokeMarks.near(
            [at.x, at.y],
            (point) => this.toPixels(point),
            this.pressed?.isTouch ? HANDLE_TOUCH_REACH / 2 : STROKE_REACH
        );
        if (stroke) {
            this.actions.onStroke?.(stroke);
            return;
        }
        if (this.shown?.isTagging) {
            const on = this.taggableAt(at.x, at.y);
            if (on) this.actions.onTag?.(this.tagFor(on));
            else if (!this.hitAt(at.x, at.y)) {
                this.actions.onPick(undefined, undefined);
            }
            return;
        }
        const isSecond =
            this.pressed?.isTouch &&
            before &&
            event.timeStamp - before.time < DOUBLE_TAP_MS &&
            before.at.distanceTo(at) < DOUBLE_TAP_REACH;
        if (isSecond) {
            this.actions.onDoubleTap(before.hit?.id, before.hit?.at);
            return;
        }
        const hit = this.hitAt(at.x, at.y);
        this.tapped = { at, time: event.timeStamp, hit };
        this.actions.onPick(hit?.id, hit?.at);
    };

    private readonly release = (event: PointerEvent) => {
        const { line } = this;
        if (line && event.pointerId === line.press.pointerId) {
            this.letGo();
            const isTouch = line.press.pointerType === "touch";
            const slop = isTouch ? TOUCH_SLOP : CLICK_SLOP;
            const isClick = line.points.length * LINE_STEP < slop;
            this.actions.onDraw?.(
                line.side,
                isClick ? line.points.slice(0, 1) : line.points
            );
            return;
        }
        if (this.drag && event.isPrimary && event.button === 0) this.letGo();
        if (event.button !== 2) return;
        if (this.isClick(event)) this.openMenu(event);
    };

    private readonly lift = (event: TouchEvent) => {
        if (event.targetTouches.length === 0) forgetFingers(this.controls);
    };

    /** Waits for the button to be let go, since a Mac sends this as it's pressed, before it can be a drag. */
    private readonly steerMenu = (event: MouseEvent) => {
        // The one `openMenu` sends, or one on a pin, which has a menu of its own
        if (event.target !== this.renderer.domElement) return;
        event.preventDefault();
        event.stopPropagation();
        // A held finger, or Ctrl and a click on a Mac, which are no drag
        if (event.button === 0) this.openMenu(event);
    };

    private openMenu(event: MouseEvent): void {
        if (this.cubeView(event) || this.shown?.drawingOn) return;
        const { clientX, clientY } = event;
        this.actions.onMenu(this.hitAt(event.offsetX, event.offsetY)?.id);
        this.box.dispatchEvent(
            new MouseEvent("contextmenu", {
                bubbles: true,
                cancelable: true,
                button: 2,
                clientX,
                clientY
            })
        );
    }

    /** How close to an edge counts as on it, in meters. */
    private edgeReach(pixels: number): number {
        return (
            this.metersPerPixel() *
            (this.pressed?.isTouch ? HANDLE_TOUCH_REACH : pixels)
        );
    }

    /** The edge or face at a point of the canvas, or the hole or pocket that's looked through there. */
    private taggableAt(
        x: number,
        y: number,
        only?: string
    ): TaggableOn | undefined {
        const hit = this.hitAt(x, y, only);
        if (!hit) return this.holeAt();
        const { id, at, body, point, triangle } = hit;
        // One link of an energy chain is no part of its own
        const found =
            at &&
            geometryAt(
                body.worldToLocal(point.clone()).toArray(),
                drawnOf(body),
                this.edgeReach(TAG_REACH),
                triangle
            );
        return found && { id, body, found };
    }

    /** The hole or pocket the ray that was last cast goes through. */
    private holeAt(): TaggableOn | undefined {
        const { ray } = this.raycaster;
        let nearest: (TaggableOn & { away: number }) | undefined;
        for (const { part, object, bodies } of this.parts) {
            if (!object.visible || bodies.length > 1) continue;
            const [body] = bodies;
            const drawn = drawnOf(body);
            const inside = ray
                .clone()
                .applyMatrix4(body.matrixWorld.clone().invert());
            if (!inside.intersectsBox(boxOf(drawn))) continue;
            const hole = holeAround(
                inside.origin.toArray(),
                inside.direction.toArray(),
                drawn
            );
            if (!hole || (nearest && hole.away >= nearest.away)) continue;
            nearest = { id: part.id, body, ...hole };
        }
        return nearest;
    }

    /** The tag that's already on something, or a new one. */
    private tagFor({ id, body, found }: TaggableOn): TaggedGeometry {
        const already = this.tags.find((tag) => {
            const known = tag.part === id && foundOn(body, tag);
            return known && isSameGeometry(known, found);
        });
        if (already) return already;
        const tag = { part: id, ...found.tag };
        foundByTag.set(tag, { drawn: drawnOf(body), found });
        return tag;
    }

    private measuredAt(x: number, y: number): Measured | undefined {
        if (this.shown?.isTagging) {
            const on = this.taggableAt(x, y);
            if (!on) return undefined;
            const { triangles, lines = [], depth } = on.found;
            const points = placedPoints(on.body, triangles ?? lines);
            const tag = this.tagFor(on);
            return measuredFrom(on.id, points, { tag, depth });
        }
        const id = this.hitAt(x, y)?.id;
        const placed = this.parts.find(({ part }) => part.id === id);
        if (!id || !placed) return undefined;
        const each = placed.bodies.map((body) =>
            placedPoints(body, drawnOf(body).triangles)
        );
        const points = new Float64Array(
            each.reduce((sum, { length }) => sum + length, 0)
        );
        let at = 0;
        for (const some of each) {
            points.set(some, at);
            at += some.length;
        }
        return points.length > 0 ? measuredFrom(id, points) : undefined;
    }

    /** The part at a point of the canvas, and where on it in its own axes. */
    private hitAt(
        x: number,
        y: number,
        only?: string | ReadonlySet<string>
    ): Hit | undefined {
        const { clientWidth, clientHeight } = this.box;
        this.raycaster.setFromCamera(
            new Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2),
            this.camera
        );
        // Lines are hit from metres away, so only faces count
        const faces = this.parts
            .filter(
                ({ part, object }) =>
                    object.visible &&
                    (!only ||
                        (typeof only === "string"
                            ? part.id === only
                            : only.has(part.id)))
            )
            .flatMap(({ own }) =>
                [...own.keys()].filter(
                    (child): child is Mesh<BufferGeometry> =>
                        child instanceof Mesh
                )
            );
        const [hit] = this.raycaster.intersectObjects(faces, false);
        if (!hit) return undefined;
        const { object, point } = hit;
        const id = object.userData.part as string;
        const isLink = this.parts.some(
            ({ part, bodies }) => part.id === id && bodies.length > 1
        );
        const at = object.parent!.worldToLocal(point.clone()).toArray();
        const body = object.parent!;
        const normal = hit.face?.normal;
        const before = facesOf(body).indexOf(object as Mesh<BufferGeometry>);
        if (object instanceof SimpleMesh) {
            const triangle = hit.faceIndex ?? undefined;
            return {
                id,
                at: isLink ? undefined : at,
                point,
                body,
                triangle,
                normal
            };
        }
        const triangle =
            before < 0 || typeof hit.faceIndex !== "number"
                ? undefined
                : facesOf(body)
                      .slice(0, before)
                      .reduce((sum, each) => sum + trianglesIn(each), 0) +
                  hit.faceIndex;
        return {
            id,
            at: isLink ? undefined : at,
            point,
            body,
            triangle,
            normal
        };
    }
}

/** The part at a point of the canvas, from what `see` read. */
function partIn(
    seen: Uint8Array,
    width: number,
    height: number,
    parts: readonly PlacedPart[],
    x: number,
    y: number
): string | undefined {
    const column = Math.floor(x / SEEN_STEP);
    // It's read from the bottom up
    const row = height - 1 - Math.floor(y / SEEN_STEP);
    if (column < 0 || column >= width || row < 0 || row >= height) {
        return undefined;
    }
    const i = (row * width + column) * 4;
    return parts[seen[i] + seen[i + 1] * 256 - 1]?.part.id;
}

function markOf(
    { lines, triangles }: FoundGeometry,
    edge: LineMaterial,
    face: MeshBasicMaterial
): Mesh {
    const outline =
        lines &&
        new LineSegments2(new LineSegmentsGeometry().setPositions(lines), edge);
    if (outline) outline.renderOrder = 2;
    const mark =
        outline && !triangles ? outline : new Mesh(faceOf(triangles), face);
    if (outline && mark !== outline) mark.add(outline);
    mark.userData.isTag = true;
    return mark;
}

/** Points of a body, where they are on the robot. */
function placedPoints(body: Object3D, points: ArrayLike<number>) {
    const placed = Float64Array.from(points);
    const at = new Vector3();
    for (let i = 0; i < placed.length; i += 3) {
        at.fromArray(placed, i)
            .applyMatrix4(body.matrixWorld)
            .toArray(placed, i);
    }
    return placed;
}

function clear(mark: Mesh): void {
    mark.removeFromParent();
    mark.traverse((each) => (each as Mesh).geometry.dispose());
}

function faceOf(triangles = new Float32Array()): BufferGeometry {
    const points = new BufferAttribute(triangles, 3);
    return new BufferGeometry().setAttribute("position", points);
}

/** How strongly a shape's edges are drawn, with how large a pixel is. */
export function edgeOpacity(geometry: BufferGeometry, pixel: number): number {
    return Math.min(1, (MOST_COVERED / edgeCover(geometry) / pixel) ** 2);
}

/** How long a shape's edges are for what it covers from a typical side, which times a pixel's size is the share they'd cover. */
function edgeCover(geometry: BufferGeometry): number {
    const { userData } = geometry as { userData: { edgeCover?: number } };
    if (userData.edgeCover === undefined) {
        const at = geometry.getAttribute("position");
        const [from, to] = [new Vector3(), new Vector3()];
        let long = 0;
        for (let i = 0; i < at.count; i += 2) {
            from.fromBufferAttribute(at, i);
            long += from.distanceTo(to.fromBufferAttribute(at, i + 1));
        }
        geometry.computeBoundingBox();
        const { x, y, z } = geometry.boundingBox!.getSize(new Vector3());
        // Half the edges are behind it, and half of a box's sides
        userData.edgeCover = long / (x * y + y * z + z * x);
    }
    return userData.edgeCover;
}

/** A part's edges, two points to a piece. */
function edgesOf(body: Object3D): ArrayLike<number> {
    const lines = body.children.find(
        (child): child is LineSegments =>
            child instanceof LineSegments && !child.userData.isInstanced
    );
    const geometry = lines?.geometry;
    return geometry?.getAttribute("position").array ?? [];
}

function facesOf(body: Object3D): Mesh<BufferGeometry>[] {
    return body.children.filter(
        (child): child is Mesh<BufferGeometry> =>
            child instanceof Mesh &&
            !(child instanceof InstancedMesh) &&
            !child.userData.isDecal &&
            !child.userData.isTag
    );
}

function trianglesIn({ geometry }: Mesh<BufferGeometry>): number {
    return (geometry.index ?? geometry.getAttribute("position")).count / 3;
}

/** By their first face, since every copy of a part shares its faces. */
const drawnByFace = new WeakMap<BufferGeometry, Drawn>();

function drawnOf(body: Object3D): Drawn {
    const faces = facesOf(body);
    const known = faces.length > 0 && drawnByFace.get(faces[0].geometry);
    if (known) return known;
    const [first] = faces;
    const exact = first instanceof SimpleMesh ? first.exact : undefined;
    const shapes = exact ? exact.faces() : faces;
    const each = shapes.map(
        ({ geometry }) =>
            (geometry.index ? geometry.toNonIndexed() : geometry).getAttribute(
                "position"
            ).array
    );
    const triangles = new Float32Array(
        each.reduce((sum, { length }) => sum + length, 0)
    );
    let at = 0;
    for (const some of each) {
        triangles.set(some, at);
        at += some.length;
    }
    const drawn = {
        triangles,
        edges: exact ? floatsOf(exact.mesh.edges) : edgesOf(body)
    };
    if (faces.length > 0) drawnByFace.set(faces[0].geometry, drawn);
    return drawn;
}

const boxes = new WeakMap<Drawn, Box3>();

function boxOf(drawn: Drawn): Box3 {
    const box = boxes.get(drawn) ?? new Box3().setFromArray(drawn.triangles);
    boxes.set(drawn, box);
    return box;
}

/** What each tag was found as, until its part is drawn another way. */
const foundByTag = new WeakMap<
    TaggedGeometry,
    { drawn: Drawn; found?: FoundGeometry }
>();

function foundOn(body: Object3D, tag: TaggedGeometry) {
    const drawn = drawnOf(body);
    const known = foundByTag.get(tag);
    if (known?.drawn === drawn) return known.found;
    const found = findTagged(tag, drawn);
    foundByTag.set(tag, { drawn, found });
    return found;
}

function cornersOf({ min, max }: Box3): Vector3[] {
    return [min.x, max.x].flatMap((x) =>
        [min.y, max.y].flatMap((y) =>
            [min.z, max.z].map((z) => new Vector3(x, y, z))
        )
    );
}

/** Which ways are right and up, seen from a direction. */
function axesOf(direction: Vector3): { right: Vector3; up: Vector3 } {
    const from = direction.clone().normalize();
    const right = new Vector3().crossVectors(UP, from);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    return { right, up: new Vector3().crossVectors(from, right) };
}

/** Runs `step` from 0 to 1, easing out. Each frame's id goes to `onFrame`, to cancel it by. */
function animate(
    step: (part: number) => void,
    onFrame: (id: number) => void,
    onDone?: () => void
): number {
    const start = performance.now();
    const next = () => {
        const part = Math.min(1, (performance.now() - start) / MOVE_MS);
        step(1 - (1 - part) ** 3);
        if (part < 1) onFrame(requestAnimationFrame(next));
        else onDone?.();
    };
    return requestAnimationFrame(next);
}
