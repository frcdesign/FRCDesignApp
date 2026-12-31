/** Aster's video, drawn at any moment of it: `scripts/aster-film.ts` takes a picture of each. */
import {
    Box3,
    BoxGeometry,
    CylinderGeometry,
    EdgesGeometry,
    Group,
    LineBasicMaterial,
    LineSegments,
    type Material,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    type Object3D,
    PerspectiveCamera,
    Scene,
    Vector3,
    WebGLRenderer
} from "three";
import type { Frame } from "../../../../../skill/src/assembly/frames.ts";
import {
    type PackedMesh,
    unpackMeshes
} from "../../../../../skill/src/assembly/mesh-pack.ts";
import {
    framesOf,
    Mechanism
} from "../../../../../skill/src/assembly/motion.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { addLights, buildPart } from "../../generated-parts/part-object";

const FPS = 30;
const SIZE = 540;
const INCH = 0.0254;

/** When each step starts, in seconds. */
const BLOCKS = 2;
const REAL = 9.8;
const CHECKS = 16.4;
const FIXES = 26;
const PASSED = 34.4;
const COMMENTS = 36.4;
const ANSWERS = 46;
/** When the ends are opened. */
const OPENED = 52.4;
const REST = 60.4;
const FIELD = 65.4;
/** From the robot to the field. */
const CUT = 66.6;
const END = 73.6;
const LENGTH = 76;

const STEPS: [number, string][] = [
    [BLOCKS, "Block CAD"],
    [REAL, "Real CAD"],
    [CHECKS, "Checks"],
    [FIXES, "AI fixes"],
    [COMMENTS, "Team review"],
    [ANSWERS, "Redesign"],
    [REST, "Whole robot"],
    [FIELD, "On the field"]
];

interface Said {
    from: number;
    to: number;
    by: string;
    text: string;
    isAi?: boolean;
    /** Typed until then, or there at once. */
    typedBy?: number;
}

const CENTER = "Two sensors just to pick a direction? Can it always center?";
const STICKS_OUT =
    "A coral hanging out the end hits the plate. Can we open it up?";

const SAID: Said[] = [
    {
        from: BLOCKS,
        to: REAL,
        by: "You",
        text: "Block out a Reefscape robot that can score on every level.",
        typedBy: 4
    },
    {
        from: 7,
        to: REAL,
        by: "AI",
        text: "Every roller, wheel and tube is in. Is this the layout you want?",
        isAi: true
    },
    {
        from: REAL,
        to: CHECKS,
        by: "You",
        text: "We like it. Make the intake real first.",
        typedBy: 11.4
    },
    {
        from: 12.6,
        to: CHECKS,
        by: "AI",
        text: "Same rollers and tubes, now with plates, gears and motors.",
        isAi: true
    },
    { from: 37.6, to: ANSWERS, by: "1", text: CENTER, typedBy: 39.4 },
    { from: 41, to: ANSWERS, by: "2", text: STICKS_OUT, typedBy: 42.8 },
    { from: ANSWERS, to: OPENED, by: "1", text: CENTER },
    {
        from: ANSWERS + 0.5,
        to: OPENED,
        by: "AI",
        text: "Swapped the belt for wheels that push it in from both sides.",
        isAi: true
    },
    { from: OPENED, to: REST, by: "2", text: STICKS_OUT },
    {
        from: OPENED + 0.5,
        to: REST,
        by: "AI",
        text: "Opened both ends, so it can stick out and still slide in.",
        isAi: true
    },
    {
        from: REST,
        to: FIELD,
        by: "You",
        text: "That’s the one. Build the rest.",
        typedBy: 61.8
    },
    {
        from: FIELD,
        to: END,
        by: "You",
        text: "Show it scoring on the reef.",
        typedBy: 66.8
    }
];

/** What Aster's checks said of the draft, and what changed. */
const FOUND = [
    {
        at: 18,
        problem: "Arms are metal, and get hit",
        fixedAt: 27.4,
        fix: "Polycarbonate arms, which spring back"
    },
    {
        at: 20.6,
        problem: "Pivot shaft could twist",
        fixedAt: 30,
        fix: "HXL tube, 9 times as hard to twist"
    },
    {
        at: 23.2,
        problem: "Rollers are thin for how long they are",
        fixedAt: 32.6,
        fix: "Bearings hold them in the middle too"
    }
];
const [ARMS, SHAFT, ROLLERS] = FOUND;

/** When the belt goes, and when its wheels start to come. */
const BELT_GOES = ANSWERS + 2;
const WHEELS_COME = ANSWERS + 2.4;
const ENDS_OPEN = OPENED + 1.6;

const ARM = /^Intake\/Roller Frame\/(Left|Right) Arm$/;
const PIVOT_SHAFT = /^Intake\/Pivot Gearbox\/Pivot Shaft$/;
const PIVOT_ENDS =
    /^Intake\/((Left|Right) (Pivot Plate|Arm Collar)$|Pivot Gearbox\/(Pivot Sprocket|Pivot Chain|Motor Plate|Outer Plate))/;
const ROLLER = /^Intake\/Roller Frame\/(Top|Bottom) Roller\/(Axle|Wheels)/;
const HELD =
    /^Intake\/Roller Frame\/((Left|Right) (Top|Bottom) Support$|Middle Bearings|Support Screws|Centering\/.*Middle Strip|(Top|Bottom) Roller\/(Left|Right) Support Spacers)/;
const SENSOR = /^Intake\/Roller Frame\/Centering\/(Left|Right) Coral Sensor$/;
const BELT = /^Intake\/Roller Frame\/Centering\/Coral Belt/;
const CENTER_WHEEL = /^Intake\/Roller Frame\/Centering\/(Flex Wheels|.* Hub$)/;
const CORAL = "Intake/Roller Frame/Coral";
const HELD_CORAL = "Arm/Claw/Coral";

/** What a moment is about: the rest is see-through. */
interface Focus {
    from: number;
    to: number;
    /** In one color. */
    marked: RegExp | ((each: Drawn) => boolean);
    color: "found" | "changed" | "added";
    /** What else is drawn as it is. */
    near?: RegExp;
}

const FOCUSES: Focus[] = [
    { from: ARMS.at, to: SHAFT.at, marked: ARM, color: "found" },
    {
        from: SHAFT.at,
        to: ROLLERS.at,
        marked: PIVOT_SHAFT,
        color: "found",
        near: PIVOT_ENDS
    },
    { from: ROLLERS.at, to: FIXES, marked: ROLLER, color: "found" },
    { from: 26.6, to: ARMS.fixedAt, marked: ARM, color: "found" },
    { from: ARMS.fixedAt, to: 28.8, marked: ARM, color: "changed" },
    {
        from: 28.8,
        to: SHAFT.fixedAt,
        marked: PIVOT_SHAFT,
        color: "found",
        near: PIVOT_ENDS
    },
    {
        from: SHAFT.fixedAt,
        to: 31.4,
        marked: PIVOT_SHAFT,
        color: "changed",
        near: PIVOT_ENDS
    },
    { from: 31.4, to: ROLLERS.fixedAt, marked: ROLLER, color: "found" },
    {
        from: ROLLERS.fixedAt,
        to: PASSED,
        marked: HELD,
        color: "added",
        near: ROLLER
    },
    {
        from: ANSWERS + 0.8,
        to: BELT_GOES + 0.4,
        marked: ({ goes }) => goes === BELT_GOES,
        color: "found",
        near: /^Intake\//
    },
    {
        from: BELT_GOES + 0.4,
        to: WHEELS_COME + 2.6,
        marked: CENTER_WHEEL,
        color: "added",
        near: /^Intake\//
    },
    {
        from: OPENED + 0.7,
        to: ENDS_OPEN,
        marked: ARM,
        color: "found",
        near: /^Intake\//
    },
    {
        from: ENDS_OPEN,
        to: ENDS_OPEN + 1.2,
        marked: ARM,
        color: "changed",
        near: /^Intake\//
    }
];
const FOCUS_COLORS = { found: 0xfa5252, changed: 0xff922b, added: 0x40c057 };

/**
 * What's drawn as a block, and what for: each thing that touches a game piece, each tube, and what turns. The rest has
 * none, but for the swerves and bumpers, which are real from the start.
 */
const BLOCK_COLORS = { touches: 0x51cf66, tube: 0x74c0fc, turns: 0xffd43b };
const BLOCK_PARTS: [keyof typeof BLOCK_COLORS, "box" | "cylinder", RegExp][] = [
    ["tube", "box", /^Drivetrain\/(Front|Back|Left|Right) Rail$/],
    ["tube", "box", /^Elevator\/Stages\/Base Stage\/(Bottom Rail|Crossbar)$/],
    ["tube", "box", /^Elevator\/Stages\/.* Stage\/(Left|Right) Upright$/],
    ["tube", "box", /^Elevator\/Stages\/Second Stage\/(Bottom|Top) Rail$/],
    ["tube", "box", /^Elevator\/Braces\/(Left|Right) Brace$/],
    ["tube", "box", /^Elevator\/Stages\/Carriage\/Back Plate$/],
    ["turns", "cylinder", /^Arm\/Arm Gearbox\/Pivot Pipe$/],
    ["tube", "box", /^Arm\/Tube$/],
    ["turns", "cylinder", /^Arm\/Claw\/(Back|Front) Roller Shaft$/],
    ["touches", "cylinder", /^Arm\/Claw\/(Back|Front) (Left|Right) Wheel$/],
    ["turns", "cylinder", PIVOT_SHAFT],
    ["tube", "box", /^Intake\/Roller Frame\/Centering\/Cross Tube$/],
    ["turns", "cylinder", /^Intake\/Roller Frame\/(Top|Bottom) Roller\/Axle$/],
    [
        "touches",
        "cylinder",
        /^Intake\/Roller Frame\/(Top|Bottom) Roller\/Wheels/
    ],
    ["touches", "box", BELT],
    [
        "touches",
        "cylinder",
        /^Intake\/Roller Frame\/Centering\/(Drive|Idler) Pulley$/
    ]
];
const REAL_FROM_THE_START = /^(Drivetrain\/.* Module$|Bumpers\/)/;

/** A robot, with its meshes. */
interface Built {
    scene: AssemblyScene;
    packs: PackedMesh[][];
}

interface Given {
    today: Built;
    /** The intake before its redesign, and before that, as it was first checked. */
    first: Built;
    draft: Built;
    parts: number;
    flower: string;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
    const x = clamp(value);
    return x * x * (3 - 2 * x);
};
/** Goes a little too far, then settles. */
const pop = (value: number) => {
    const x = clamp(value) - 1;
    return 1 + 2.2 * x ** 3 + 1.2 * x ** 2;
};
const during = (t: number, from: number, seconds: number) =>
    (t - from) / seconds;
const mix = (a: number, b: number, part: number) => a + (b - a) * part;

function matrixOf({ x, y, z, origin }: Frame): Matrix4 {
    return new Matrix4()
        .makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z))
        .setPosition(new Vector3(...origin).divideScalar(1000));
}

function placedAt(at: readonly number[]): Matrix4 {
    const axis = (i: number) => new Vector3(at[i], at[i + 1], at[i + 2]);
    return new Matrix4()
        .makeBasis(axis(0), axis(3), axis(6))
        .setPosition(axis(9));
}

interface Drawn {
    part: ScenePart;
    /** Its part's, but in the robot rather than in only its intake. */
    id: string;
    mechanism: Mechanism;
    mesh: PackedMesh;
    object: Group;
    bodies: Group[];
    own: Map<Object3D, Material>;
    /** Its middle, in its own axes, to grow from. */
    middle: Vector3;
    bounds: Box3;
    /** When it comes and goes, in seconds. */
    comes: number;
    goes: number;
}

/** Whether it's the same thing in the same place. */
/** Whether two robots have the same part, to a few millimeters: the redesign nudged most of them. */
function isSame(a: Drawn, b: Drawn): boolean {
    const [one, other] = [a, b].map(({ part, bounds }) => {
        const at = part.placed.start;
        return at ? bounds.clone().applyMatrix4(placedAt(at)) : bounds;
    });
    const [size, otherSize] = [a, b].map(({ mesh }) =>
        mesh.primitives.reduce(
            (sum, { positions }) => sum + positions.length,
            0
        )
    );
    const [colors, otherColors] = [a, b].map(({ mesh }) =>
        mesh.primitives
            .map(({ color }) => String(color))
            .sort()
            .join()
    );
    return (
        one.min.distanceTo(other.min) < NUDGED &&
        one.max.distanceTo(other.max) < NUDGED &&
        (!ARM.test(a.id) || size === otherSize) &&
        colors === otherColors
    );
}

const NUDGED = 0.005;
const FIELD_POSE = "Score L4";
/** The reef's middle: its half width behind the edge of the one side that's modeled. */
const REEF_MIDDLE = [50.37 * INCH, 0.32 * INCH] as const;

const BASE_WIDTH = 28 * INCH;
const BASE_HEIGHT = 17.5 * INCH;

type View = [number, number, number, [number, number, number], number];

const WHOLE: [number, number, number] = [0, 0, 0.5];
const INTAKE: [number, number, number] = [0, -0.24, 0.3];
const DOWN: [number, number, number] = [0, -0.42, 0.18];
const PIVOT_AT: [number, number, number] = [0, -0.3, 0.2];
const END_AT: [number, number, number] = [0.26, -0.5, 0.15];

/** Where the camera is, as it goes from one to the next: degrees around and up, what it looks at, and how far off. */
const CAMERA: View[] = [
    [BLOCKS, -64, 24, WHOLE, 4.7],
    [REAL, -40, 22, WHOLE, 4.5],
    [11.6, -66, 20, INTAKE, 2.7],
    [CHECKS, -48, 20, INTAKE, 2.6],
    [ARMS.at, -52, 18, INTAKE, 2.7],
    [SHAFT.at - 0.2, -42, 18, INTAKE, 2.6],
    [SHAFT.at + 0.7, -66, 26, PIVOT_AT, 2.3],
    [ROLLERS.at - 0.2, -60, 26, PIVOT_AT, 2.2],
    [ROLLERS.at + 0.7, -74, 12, INTAKE, 2.4],
    [FIXES, -68, 12, INTAKE, 2.3],
    [ARMS.fixedAt - 0.4, -54, 18, INTAKE, 2.7],
    [28.7, -48, 18, INTAKE, 2.6],
    [SHAFT.fixedAt - 0.4, -66, 26, PIVOT_AT, 2.3],
    [31.3, -60, 26, PIVOT_AT, 2.2],
    [ROLLERS.fixedAt - 0.4, -72, 12, INTAKE, 2.4],
    [PASSED, -66, 12, INTAKE, 2.3],
    [COMMENTS, -56, 20, INTAKE, 2.8],
    [37.6, -66, 32, DOWN, 2.7],
    [40.8, -60, 34, DOWN, 2.6],
    [42, -40, 28, END_AT, 2.2],
    [ANSWERS, -36, 28, END_AT, 2.1],
    [ANSWERS + 1, -70, 40, DOWN, 2.4],
    [OPENED, -62, 38, DOWN, 2.3],
    [OPENED + 1, -40, 26, END_AT, 2.2],
    [ENDS_OPEN + 1.4, -44, 28, END_AT, 2.3],
    [ENDS_OPEN + 3, -58, 34, DOWN, 2.6],
    [REST, -54, 32, DOWN, 2.7],
    [REST + 1.6, -52, 22, WHOLE, 4.9],
    [CUT - 0.001, -36, 20, WHOLE, 4.7],
    [CUT, -122, 14, [0, 0, 0.95], 7.6],
    [CUT + 4.2, -104, 9, [0.32, 0, 1.16], 7],
    [LENGTH, -98, 8, [0.32, 0, 1.16], 6.8]
];

/** How far to one side a coral is, and how far in front of the rollers, at a moment. */
type Coral = [at: number, side: number, ahead: number];
/** It hits the closed end of the first intake, then again. Then it goes through the open one, to the middle. */
const HITS: Coral[] = [
    [41, 10, 22],
    [42.6, 10, 4.1],
    [42.9, 10, 7],
    [43.4, 10, 4.1],
    [43.7, 10, 6],
    [44.4, 10, 4.1],
    [ANSWERS, 10, 4.1]
];
const GOES_IN: Coral[] = [
    [ENDS_OPEN + 0.9, 10, 22],
    [ENDS_OPEN + 2.2, 10, 0],
    [ENDS_OPEN + 2.5, 10, 0],
    [ENDS_OPEN + 4, 0, 0],
    [REST + 0.3, 0, 0]
];
/** From the coral it holds to what's in front of the rollers, in that coral's axes. */
const AHEAD = [-0.65, -0.76, 0] as const;
const CORAL_RADIUS = 2.25 * INCH;

const byId = (id: string) => document.getElementById(id)!;

function open(given: Given) {
    const { today, first, draft, parts } = given;
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(2);
    renderer.setSize(SIZE, SIZE);
    byId("stage").append(renderer.domElement);
    const scene = new Scene();
    const camera = new PerspectiveCamera(26, 1, 0.05, 60);
    camera.up.set(0, 0, 1);
    scene.add(camera);
    addLights(scene, camera, 0.75);
    const robot = new Group();
    const field = new Group();
    scene.add(robot, field);

    const gather = ({ scene, packs }: Built, inside = ""): Drawn[] => {
        const mechanism = new Mechanism(scene.motion!);
        const meshes = scene.models.map(
            ({ packed }) => packs[packed![0]][packed![1]]
        );
        const models = meshes.map((mesh) => buildPart(mesh));
        return scene.parts.map((part) => {
            const [low, high] = scene.models[part.model].bounds;
            const bounds = new Box3(new Vector3(...low), new Vector3(...high));
            const count = part.place
                ? framesOf(part.place, mechanism.start).length
                : 1;
            const object = new Group();
            const own = new Map<Object3D, Material>();
            const bodies = Array.from({ length: count }, () => {
                const body = models[part.model].clone();
                for (const child of body.children) {
                    own.set(child, (child as Mesh).material as Material);
                }
                object.add(body);
                return body;
            });
            return {
                part,
                id: inside + part.id,
                mechanism,
                mesh: meshes[part.model],
                object,
                bodies,
                own,
                middle: bounds.getCenter(new Vector3()),
                bounds,
                comes: 0,
                goes: Infinity
            };
        });
    };
    const all = gather(today);
    const reef = all.filter(({ id }) => id.startsWith("Reef/"));
    const now = all.filter(({ id }) => !id.startsWith("Reef/"));
    const before = gather(first, "Intake/");
    const start = gather(draft, "Intake/");
    const coral = before.find(({ id }) => id === CORAL)!;

    const placesOf = (
        { part, mechanism }: Drawn,
        position = mechanism.start
    ): Matrix4[] => {
        if (part.place) return framesOf(part.place, position).map(matrixOf);
        const at = part.placed.start ?? part.placed[FIELD_POSE];
        return at ? [placedAt(at)] : [];
    };
    const isIntake = ({ id }: Drawn) => id.startsWith("Intake/");
    const fixedAt = ({ id }: Drawn) =>
        ARM.test(id)
            ? ARMS.fixedAt
            : HELD.test(id)
              ? ROLLERS.fixedAt
              : SHAFT.fixedAt;
    const twinOf = (each: Drawn, others: Drawn[]) =>
        others.find((other) => other.id === each.id && isSame(each, other));

    // The three intakes share most of their parts, and each is drawn once, from when it's first there
    const arriving: Drawn[] = [];
    for (const each of now.filter(isIntake)) {
        if (!twinOf(each, before)) {
            each.comes = ARM.test(each.id) ? ENDS_OPEN : WHEELS_COME;
        } else if (twinOf(each, start)) arriving.push(each);
        else each.comes = fixedAt(each);
    }
    const old = before.filter((each) => !twinOf(each, now) && each !== coral);
    for (const each of old) {
        each.goes = ARM.test(each.id) ? ENDS_OPEN : BELT_GOES;
        if (twinOf(each, start)) arriving.push(each);
        else each.comes = fixedAt(each);
    }
    const oldest = start.filter(
        (each) =>
            each.id !== CORAL && !twinOf(each, before) && !twinOf(each, now)
    );
    for (const each of oldest) {
        each.goes = fixedAt(each);
        arriving.push(each);
    }
    const drawn = [...now.filter(({ id }) => id !== CORAL), ...old, ...oldest];
    for (const { object } of drawn) robot.add(object);
    robot.add(coral.object);

    // From the ground up, so that each is on what holds it
    const arrive = (some: Drawn[], from: number, seconds: number) => {
        const heights = new Map(
            some.map((each) => {
                const at = each.middle.clone();
                const [place] = placesOf(each);
                if (place) at.applyMatrix4(place);
                return [each, at.z + 0.15 * (at.x + at.y)];
            })
        );
        [...some]
            .sort((a, b) => heights.get(a)! - heights.get(b)!)
            .forEach((each, i) => {
                each.comes = from + (seconds * i) / some.length;
            });
    };
    arrive(arriving, 11.8, 3.4);
    arrive(
        drawn.filter(({ comes }) => comes === WHEELS_COME),
        WHEELS_COME,
        1.4
    );
    const early = now.filter(({ id }) => REAL_FROM_THE_START.test(id));
    arrive(early, 4.2, 0.9);
    arrive(
        now.filter((each) => !isIntake(each) && !early.includes(each)),
        REST + 1.4,
        2.8
    );
    // To fade while the intake is worked on
    const fading: { material: Material; opacity: number }[] = [];
    for (const each of early) {
        for (const [child, material] of each.own) {
            const copy = material.clone();
            fading.push({ material: copy, opacity: material.opacity });
            each.own.set(child, copy);
        }
    }

    const blocks = BLOCK_PARTS.flatMap(([kind, shape, pattern]) => {
        const held = [...drawn]
            .filter(({ id, comes }) => pattern.test(id) && comes < CHECKS)
            .concat(
                drawn.filter(
                    ({ id }) => pattern.test(id) && !id.startsWith("Intake")
                )
            );
        const each = [...new Set(held)];
        if (each.length === 0) throw new Error(`No part for ${pattern}`);
        return each.map((first) => ({ first, kind, shape }));
    }).map(({ first, kind, shape }, i, { length }) => {
        const size = first.bounds.getSize(new Vector3());
        const face = new MeshStandardMaterial({
            color: BLOCK_COLORS[kind],
            roughness: 0.75,
            transparent: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1
        });
        const edge = new LineBasicMaterial({
            color: 0x3b2f4a,
            transparent: true
        });
        const object = new Group();
        const [x, y, z] = size.toArray();
        const geometry =
            shape === "box"
                ? new BoxGeometry(x, y, z)
                : new CylinderGeometry(x / 2, x / 2, z, 28).rotateX(
                      Math.PI / 2
                  );
        object.add(
            new Mesh(geometry, face),
            new LineSegments(new EdgesGeometry(geometry, 30), edge)
        );
        robot.add(object);
        return {
            first,
            middle: first.middle,
            object,
            face,
            edge,
            comes: 4.4 + (2 * i) / length
        };
    });

    const side = new Group();
    for (const each of reef) {
        each.object.matrixAutoUpdate = false;
        each.object.matrix.copy(placesOf(each)[0]);
        side.add(each.object);
    }
    const [x, y] = REEF_MIDDLE;
    for (let i = 0; i < 6; i++) {
        const turned = side.clone();
        turned.position.set(-x, -y, 0);
        const around = new Group().add(turned);
        around.position.set(x, y, 0);
        around.rotation.z = (i * Math.PI) / 3;
        field.add(around);
    }
    // Ours has only the branches and the trough, which would float
    const base = new Mesh(
        new CylinderGeometry(BASE_WIDTH, BASE_WIDTH, BASE_HEIGHT, 6),
        new MeshStandardMaterial({ color: 0xcfc8dc, roughness: 0.8 })
    );
    base.rotation.x = Math.PI / 2;
    base.position.set(x, y, BASE_HEIGHT / 2);
    field.add(base);

    const ghostFace = new MeshStandardMaterial({
        color: 0x9c93a8,
        transparent: true,
        opacity: 0.07,
        depthWrite: false
    });
    const ghostEdge = new LineBasicMaterial({
        color: 0x857b94,
        transparent: true,
        opacity: 0.16
    });
    const marks = Object.fromEntries(
        Object.entries(FOCUS_COLORS).map(([name, color]) => {
            const edge = new LineBasicMaterial({ color });
            edge.color.multiplyScalar(0.4);
            const face = new MeshStandardMaterial({
                color,
                roughness: 0.5,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1
            });
            return [name, { face, edge }];
        })
    ) as Record<
        Focus["color"],
        { face: MeshStandardMaterial; edge: LineBasicMaterial }
    >;
    const pictured = (child: Object3D, face: Material, edge: Material) =>
        ((child as Mesh).material =
            child instanceof LineSegments ? edge : face);

    const robotPoses = today.scene.motion!.poses;
    const PIVOT = "Pivot Gearbox/Pivot Shaft";
    const DEPLOYED = robotPoses.Deployed[`Intake/${PIVOT}`];
    const downAt = (t: number) =>
        ease(during(t, COMMENTS, 1.1)) - ease(during(t, REST + 0.4, 1));
    /** Where each robot's joints are. */
    const positionsAt = (t: number) => {
        const up = ease(during(t, CUT + 2.6, 1.9));
        const swung = ease(during(t, CUT + 3.5, 1.5));
        const amounts = Object.fromEntries(
            Object.entries(robotPoses[FIELD_POSE]).map(([id, amount]) => [
                id,
                amount * (id.startsWith("Arm") ? swung : up)
            ])
        );
        const turned = DEPLOYED * downAt(t);
        amounts[`Intake/${PIVOT}`] = turned;
        return new Map(
            [all, before, start].map(([{ mechanism }]) => [
                mechanism,
                mechanism.moveTo(
                    mechanism === all[0].mechanism
                        ? amounts
                        : { [PIVOT]: turned }
                ).position
            ])
        );
    };

    /** The coral on the ground or in the intake, or nothing. */
    const coralAt = (t: number, held: Matrix4): Matrix4 | undefined => {
        const path = [HITS, GOES_IN].find(
            (each) => t >= each[0][0] && t < each.at(-1)![0]
        );
        if (!path) return undefined;
        const next = path.findIndex(([at]) => at > t);
        const [from, to] = [path[next - 1], path[next]];
        const part = ease(during(t, from[0], to[0] - from[0]));
        const [side, ahead] = [1, 2].map(
            (i) => mix(from[i], to[i], part) * INCH
        );
        const middle = coral.middle.clone().applyMatrix4(held);
        const wanted = middle.clone().add(new Vector3(side, 0, 0));
        const turned = new Vector3(...AHEAD).transformDirection(held);
        wanted.addScaledVector(turned, ahead);
        wanted.z = Math.max(wanted.z, CORAL_RADIUS);
        return new Matrix4().makeTranslation(wanted.sub(middle)).multiply(held);
    };

    const inches = (value: number) => value * INCH;
    const project = (at: Vector3) => {
        const { x, y } = at.clone().project(camera);
        return [((x + 1) / 2) * SIZE, ((1 - y) / 2) * SIZE];
    };

    return (t: number): void => {
        const positions = positionsAt(t);
        const isOnField = t >= CUT;
        const focus = FOCUSES.find(({ from, to }) => t >= from && t < to);
        /** How far the rest has faded, while the intake is worked on. */
        const aside =
            ease(during(t, 10.6, 1)) - ease(during(t, REST + 0.6, 0.8));

        /** Colors a part for what the moment is about, or says it isn't shown. */
        const paint = (each: Drawn): boolean => {
            const { id, own } = each;
            const { category } = each.part;
            const isMarked =
                focus !== undefined &&
                (focus.marked instanceof RegExp
                    ? focus.marked.test(id)
                    : focus.marked(each));
            const isFaint =
                focus !== undefined && !isMarked && !focus.near?.test(id);
            if (isFaint) {
                if (!isIntake(each)) return false;
                if (category !== "stock" && category !== "plate") return false;
            }
            for (const [child, material] of own) {
                child.visible =
                    !child.userData.isDecal || !(isFaint || isMarked);
                if (isFaint) pictured(child, ghostFace, ghostEdge);
                else if (isMarked) {
                    const { face, edge } = marks[focus.color];
                    pictured(child, face, edge);
                } else (child as Mesh).material = material;
            }
            return true;
        };

        for (const { material, opacity } of fading) {
            const left = isOnField ? 1 : 1 - 0.9 * aside;
            const isClear = opacity < 1 || left < 1;
            material.needsUpdate ||= isClear !== material.transparent;
            material.transparent = isClear;
            material.opacity = opacity * left;
            material.depthWrite = left > 0.5;
        }
        for (const each of drawn) {
            const { id, object, bodies, middle, comes, goes } = each;
            const grown = isOnField
                ? Number(goes === Infinity)
                : pop(during(t, comes, 0.45)) *
                  (1 - ease(during(t, goes, 0.3)));
            object.visible =
                (id === HELD_CORAL ? isOnField : grown > 0.01) && paint(each);
            if (!object.visible) continue;
            const places = placesOf(each, positions.get(each.mechanism));
            for (const [i, place] of places.entries()) {
                const body = bodies[i];
                body.matrixAutoUpdate = false;
                body.matrix
                    .copy(place)
                    .multiply(
                        new Matrix4()
                            .makeTranslation(middle)
                            .scale(new Vector3().setScalar(grown))
                            .multiply(
                                new Matrix4().makeTranslation(
                                    middle.clone().negate()
                                )
                            )
                    );
            }
        }
        const [held] = placesOf(coral, positions.get(coral.mechanism));
        const lies = coralAt(t, held);
        coral.object.visible = lies !== undefined;
        if (lies) {
            coral.object.matrixAutoUpdate = false;
            coral.object.matrix.copy(lies);
        }
        for (const block of blocks) {
            const { first, middle, object, face, edge, comes } = block;
            const shown = pop(during(t, comes, 0.5));
            const isAside = !isIntake(first);
            const left =
                (1 - ease(during(t, first.comes + 0.1, 0.7))) *
                (isAside ? 1 - 0.86 * aside : 1);
            object.visible =
                shown > 0.01 && left > 0 && !(isAside && focus) && !isOnField;
            if (!object.visible) continue;
            const drop = (1 - ease(during(t, comes, 0.45))) * 0.35;
            object.matrixAutoUpdate = false;
            object.matrix
                .makeTranslation(0, 0, drop)
                .multiply(placesOf(first, positions.get(first.mechanism))[0])
                .multiply(new Matrix4().makeTranslation(middle))
                .scale(new Vector3().setScalar(shown));
            face.opacity = left;
            face.depthWrite = left > 0.5;
            edge.opacity = left;
        }

        const drive = ease(during(t, CUT + 0.8, 2.4));
        const reach = ease(during(t, CUT + 4.6, 1));
        robot.position.x = isOnField
            ? mix(mix(-inches(70), -inches(9), drive), 0, reach)
            : 0;
        field.visible = isOnField;

        const next = CAMERA.findIndex(([at]) => at > t);
        const b = CAMERA[next === -1 ? CAMERA.length - 1 : Math.max(next, 1)];
        const a = CAMERA[CAMERA.indexOf(b) - 1];
        const part = ease(during(t, a[0], b[0] - a[0]));
        const [around, up, far] = [1, 2, 4].map((i) =>
            mix(a[i] as number, b[i] as number, part)
        );
        const target = new Vector3(...a[3]).lerp(new Vector3(...b[3]), part);
        const [turn, lift] = [around, up].map((each) => (each * Math.PI) / 180);
        camera.position
            .set(
                Math.cos(turn) * Math.cos(lift),
                Math.sin(turn) * Math.cos(lift),
                Math.sin(lift)
            )
            .multiplyScalar(far)
            .add(target);
        camera.lookAt(target);
        // What's said covers the bottom
        camera.setViewOffset(SIZE, SIZE, 0, 76, SIZE, SIZE);
        renderer.render(scene, camera);

        const step = STEPS.findLastIndex(([at]) => t >= at);
        byId("steps").innerHTML =
            step < 0
                ? ""
                : STEPS.map(
                      (_, i) => `<i class="${i === step ? "on" : ""}"></i>`
                  )
                      .join("")
                      .concat(STEPS[step][1]);

        const badge = byId("badge");
        const isPassed = t > REST - 1.6 && t < REST;
        const made = drawn.filter(
            ({ id, comes, goes }) => t >= comes && t < goes && id !== HELD_CORAL
        ).length;
        const isCounted =
            (t > 11.8 && t < CHECKS) || (t > REST + 1.4 && t < FIELD + 0.6);
        badge.hidden = !isCounted && !isPassed;
        badge.className = isPassed ? "pass" : "";
        badge.textContent = isPassed
            ? "✓ All checks pass"
            : `${Math.min(made, parts).toLocaleString("en-US")} parts`;

        const checks = byId("checks");
        checks.hidden = t < CHECKS || t >= COMMENTS;
        const isPassing = t >= PASSED;
        const heading =
            t < ARMS.at - 0.4
                ? "Running checks…"
                : t < FIXES
                  ? "3 things to fix"
                  : isPassing
                    ? "All checks pass"
                    : "AI is fixing them…";
        checks.className = isPassing ? "pass" : "";
        checks.innerHTML =
            `<b>${given.flower}${heading}</b>` +
            FOUND.map(({ at, problem, fixedAt, fix }) => {
                const isFixed = t >= fixedAt;
                const isNow =
                    (t >= at && t < at + 2.5) ||
                    (t >= fixedAt - 1.2 && t < fixedAt + 1.4);
                const come = ease(during(t, at - 0.4, 0.3));
                return `<p class="${isFixed ? "fixed" : ""} ${isNow && !isPassing ? "now" : ""}" style="opacity:${come}"><i>${isFixed ? "✓" : "!"}</i>${isFixed ? fix : problem}</p>`;
            }).join("");

        byId("talk").replaceChildren(
            ...SAID.filter(({ from, to }) => t >= from && t < to).map(
                (said) => {
                    const { from, by, text, isAi, typedBy } = said;
                    const row = document.createElement("div");
                    row.className = isAi ? "say ai" : "say";
                    const come = ease(during(t, from, 0.3));
                    row.style.opacity = String(come);
                    row.style.transform = `translateY(${(1 - come) * 14}px)`;
                    const who = document.createElement("span");
                    who.className = "who";
                    who.textContent = by;
                    const words = document.createElement("span");
                    const typed = typedBy
                        ? clamp(during(t, from + 0.3, typedBy - from - 0.3))
                        : 1;
                    words.textContent = text.slice(
                        0,
                        Math.ceil(text.length * typed)
                    );
                    if (typedBy && t < typedBy + 0.3) {
                        const cursor = document.createElement("i");
                        cursor.className = "cursor";
                        words.append(cursor);
                    }
                    row.append(who, words);
                    return row;
                }
            )
        );

        const pins: [string, RegExp, number, number][] = [
            ["1", SENSOR, 37.6, BELT_GOES],
            ["2", ARM, 41, ENDS_OPEN]
        ];
        byId("pins").replaceChildren(
            ...pins
                .filter(([, , from, to]) => t >= from && t < to)
                .map(([name, on, from]) => {
                    const pinned = drawn.findLast(
                        ({ id, comes }) => on.test(id) && comes <= from
                    )!;
                    const at = pinned.middle
                        .clone()
                        .applyMatrix4(
                            placesOf(pinned, positions.get(pinned.mechanism))[0]
                        );
                    const [left, top] = project(at);
                    const pin = document.createElement("div");
                    pin.className = "pin";
                    pin.textContent = name;
                    pin.style.left = `${left}px`;
                    pin.style.top = `${top}px`;
                    pin.style.transform = `scale(${pop(during(t, from, 0.35))})`;
                    pin.style.transformOrigin = "0 100%";
                    return pin;
                })
        );

        const title = byId("title");
        const closing = ease(during(t, END, 0.6));
        title.style.opacity = String(
            t < BLOCKS ? 1 - ease(during(t, BLOCKS - 0.5, 0.5)) : closing
        );
    };
}

declare global {
    interface Window {
        film: { frames: number; fps: number; draw: (frame: number) => void };
    }
}

async function bytesOf(path: string): Promise<ArrayBuffer> {
    const { body } = await fetch(path);
    return new Response(
        body!.pipeThrough(new DecompressionStream("gzip"))
    ).arrayBuffer();
}

async function built(hash: string): Promise<Built> {
    const scene = JSON.parse(
        new TextDecoder().decode(await bytesOf(`files/${hash}.bin`))
    ) as AssemblyScene;
    const packs = await Promise.all(
        scene.packs!.map(async (pack) =>
            unpackMeshes(await bytesOf(`files/${pack}.bin`))
        )
    );
    return { scene, packs };
}

const { today, first, draft, ...rest } = (await (
    await fetch("given.json")
).json()) as Pick<Given, "parts" | "flower"> &
    Record<"today" | "first" | "draft", string>;
byId("title").innerHTML = `${rest.flower}<h1>Aster</h1>`;
const drawAt = open({
    ...rest,
    today: await built(today),
    first: await built(first),
    draft: await built(draft)
});
window.film = {
    frames: LENGTH * FPS,
    fps: FPS,
    draw: (frame) => drawAt(frame / FPS)
};
