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
const BLOCKS = 2.4;
const REAL = 8.8;
const CHECKS = 15.4;
const FIXES = 24.6;
const PASSED = 32.6;
const COMMENTS = 34.8;
const ANSWERS = 42.6;
const REST = 54.6;
const FIELD = 60.2;
/** From the robot to the field. */
const CUT = 61.4;
const END = 68.6;
const LENGTH = 71;

const STEPS: [number, string][] = [
    [BLOCKS, "Block CAD"],
    [REAL, "Real CAD"],
    [CHECKS, "Checks"],
    [FIXES, "AI iterates"],
    [COMMENTS, "Team review"],
    [ANSWERS, "Answers and fixes"],
    [REST, "Real CAD"],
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

const HIT = "It sticks out past the bumpers. What if we get hit?";
const SENSE = "How will the robot know it has a coral?";
const SIDEWAYS = "What if a coral comes in off to one side?";
/** When each comment is answered, in that order. */
const ANSWER_SIDEWAYS = ANSWERS;
const ANSWER_HIT = 46.4;
const ANSWER_SENSE = 50.4;

const SAID: Said[] = [
    {
        from: BLOCKS,
        to: REAL,
        by: "You",
        text: "Block out a Reefscape robot that can score on every level.",
        typedBy: 4.4
    },
    {
        from: 6.6,
        to: REAL,
        by: "AI",
        text: "The elevator sets the height, and the arm swings out to the branch.",
        isAi: true
    },
    {
        from: REAL,
        to: CHECKS,
        by: "You",
        text: "We like it. Make the intake real first.",
        typedBy: 10.4
    },
    {
        from: 11.6,
        to: CHECKS,
        by: "AI",
        text: "Two rollers pull a coral in, and small wheels center it.",
        isAi: true
    },
    { from: 36, to: ANSWERS, by: "1", text: HIT, typedBy: 37.6 },
    { from: 38, to: ANSWERS, by: "2", text: SENSE, typedBy: 39.4 },
    { from: 39.8, to: ANSWERS, by: "3", text: SIDEWAYS, typedBy: 41.2 },
    { from: ANSWER_SIDEWAYS, to: ANSWER_HIT, by: "3", text: SIDEWAYS },
    {
        from: ANSWER_SIDEWAYS + 0.5,
        to: ANSWER_HIT,
        by: "AI",
        text: "The wheels on each side spin inward, so it slides to the middle.",
        isAi: true
    },
    { from: ANSWER_HIT, to: ANSWER_SENSE, by: "1", text: HIT },
    {
        from: ANSWER_HIT + 0.5,
        to: ANSWER_SENSE,
        by: "AI",
        text: "Added a crash bar that ties the arms together, so they share a hit.",
        isAi: true
    },
    { from: ANSWER_SENSE, to: REST, by: "2", text: SENSE },
    {
        from: ANSWER_SENSE + 0.5,
        to: REST,
        by: "AI",
        text: "Added a sensor in the middle, so the rollers can stop by themselves.",
        isAi: true
    },
    {
        from: REST,
        to: FIELD,
        by: "You",
        text: "Looks good. Build the rest.",
        typedBy: 55.8
    },
    {
        from: FIELD,
        to: END,
        by: "You",
        text: "Show it scoring on the reef.",
        typedBy: 61.6
    }
];

/** What Aster's checks said of the first intake, which `scripts/aster-film.ts` builds, and what changed. */
const FOUND = [
    {
        at: 17,
        problem: "Solid arms could be 47% lighter",
        fixedAt: 25.8,
        fix: "Polycarbonate arms, 56% lighter"
    },
    {
        at: 19.4,
        problem: "No tool can reach 2 motor screws",
        fixedAt: 28.4,
        fix: "Moved them out from behind the gear"
    },
    {
        at: 22,
        problem: "Only a tight fit holds the bearings in",
        fixedAt: 31,
        fix: "Added screws to hold them in"
    }
];
const [ARMS, SCREWS, BEARINGS] = FOUND;

const ARM = /^Intake\/Roller Frame\/(Left|Right) Arm$/;
const MOTOR_SCREW = /^Intake\/Pivot Gearbox\/Motor Screws#[23]$/;
const GEAR = /^Intake\/Pivot Gearbox\/First Gear$/;
const BEARING = /^Intake\/Roller Frame\/Roller Bearings#/;
const BEARING_SCREW = /^Intake\/Roller Frame\/Bearing Screws#/;
const CRASH_BAR = /^Intake\/Roller Frame\/Crash Bar/;
const SENSOR =
    /^Intake\/Roller Frame\/Centering\/(Coral Sensor|Sensor (Screws|Nuts))/;
const CENTERING =
    /^Intake\/Roller Frame\/Centering\/(Flex Wheels|.* (Hub|Belt)$|.* Belt#|Motor Pulley)/;
const CENTER_WHEEL = "Intake/Roller Frame/Centering/Flex Wheels#1";
const CORALS = ["Intake/Roller Frame/Coral", "Arm/Claw/Coral"];

/** What a moment is about: the rest is see-through. */
interface Focus {
    from: number;
    to: number;
    /** In one color. */
    marked: RegExp;
    color: "found" | "changed" | "added";
    /** What else is drawn as it is. */
    near?: RegExp;
}

const GEARBOX =
    /^Intake\/Pivot Gearbox\/(Motor Plate|Pivot Motor|Motor Screws|Motor Pinion|Standoffs|Middle Shaft)/;
const ROLLER_END =
    /^Intake\/Roller Frame\/((Left|Right) Arm$|Top Roller|Bottom Roller|Roller Bearings|Bearing Screws)/;

const FOCUSES: Focus[] = [
    { from: ARMS.at, to: SCREWS.at, marked: ARM, color: "found" },
    {
        from: SCREWS.at,
        to: BEARINGS.at,
        marked: MOTOR_SCREW,
        color: "found",
        near: GEARBOX
    },
    {
        from: BEARINGS.at,
        to: FIXES,
        marked: BEARING,
        color: "found",
        near: ROLLER_END
    },
    { from: ARMS.fixedAt, to: 26.7, marked: ARM, color: "changed" },
    {
        from: 27.2,
        to: SCREWS.fixedAt,
        marked: MOTOR_SCREW,
        color: "found",
        near: GEARBOX
    },
    {
        from: SCREWS.fixedAt,
        to: 29.8,
        marked: MOTOR_SCREW,
        color: "changed",
        near: GEARBOX
    },
    {
        from: 29.8,
        to: BEARINGS.fixedAt,
        marked: BEARING,
        color: "found",
        near: ROLLER_END
    },
    {
        from: BEARINGS.fixedAt,
        to: PASSED,
        marked: BEARING_SCREW,
        color: "added",
        near: ROLLER_END
    },
    {
        from: ANSWER_SIDEWAYS + 0.4,
        to: ANSWER_HIT,
        marked: CENTERING,
        color: "changed"
    },
    {
        from: ANSWER_HIT + 0.8,
        to: ANSWER_SENSE,
        marked: CRASH_BAR,
        color: "added",
        near: /^Intake\//
    },
    {
        from: ANSWER_SENSE + 0.8,
        to: REST - 1,
        marked: SENSOR,
        color: "added",
        near: /^Intake\/Roller Frame\/Centering\//
    }
];
const FOCUS_COLORS = { found: 0xfa5252, changed: 0xff922b, added: 0x40c057 };

/** What's in each block, in the order they come. The rest of the robot has none. */
const BLOCK_COLORS = {
    drive: 0x74c0fc,
    bumper: 0xff8787,
    elevator: 0xffd43b,
    arm: 0xda77f2,
    intake: 0x69db7c
};
const BLOCK_PARTS: [keyof typeof BLOCK_COLORS, RegExp][] = [
    ["drive", /^Drivetrain\/Front Rail$/],
    ["drive", /^Drivetrain\/Back Rail$/],
    ["drive", /^Drivetrain\/Left Rail$/],
    ["drive", /^Drivetrain\/Right Rail$/],
    ["drive", /^Drivetrain\/Front Left Module$/],
    ["drive", /^Drivetrain\/Front Right Module$/],
    ["drive", /^Drivetrain\/Back Left Module$/],
    ["drive", /^Drivetrain\/Back Right Module$/],
    ["bumper", /^Bumpers\/Front Foam$/],
    ["bumper", /^Bumpers\/Back Foam$/],
    ["bumper", /^Bumpers\/Left Foam$/],
    ["bumper", /^Bumpers\/Right Foam$/],
    ["elevator", /Base Stage\/Bottom Rail$/],
    ["elevator", /Base Stage\/Left Upright$/],
    ["elevator", /Base Stage\/Right Upright$/],
    ["elevator", /Base Stage\/Crossbar$/],
    ["elevator", /Second Stage\/Left Upright$/],
    ["elevator", /Second Stage\/Right Upright$/],
    ["elevator", /Second Stage\/Bottom Rail$/],
    ["elevator", /Second Stage\/Top Rail$/],
    ["elevator", /Braces\/Left Brace$/],
    ["elevator", /Braces\/Right Brace$/],
    ["elevator", /Carriage\/(Back|Left Side|Right Side) Plate$/],
    ["arm", /^Arm\/Arm Gearbox\/.* Plate$/],
    ["arm", /^Arm\/Tube$/],
    ["arm", /^Arm\/Claw\/(Left|Right) Plate$/],
    ["intake", /^Intake\/Pivot Gearbox\/.* Plate$/],
    ["intake", /^Intake\/Roller Frame\/Left Arm$/],
    ["intake", /^Intake\/Roller Frame\/Right Arm$/],
    ["intake", /^Intake\/Roller Frame\/Centering\/.* Plate$/],
    ["intake", /^Intake\/Roller Frame\/Top Roller\/Axle$/],
    ["intake", /^Intake\/Roller Frame\/Bottom Roller\/Axle$/]
];

interface Given {
    scene: AssemblyScene;
    packs: PackedMesh[][];
    /** The parts of the first intake that changed, by their ids. */
    before: Record<string, PackedMesh>;
    /** Where the first intake's screws were, by their ids. */
    moved: Record<string, number[]>;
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
    object: Group;
    bodies: Group[];
    own: Map<Object3D, Material>;
    /** Its middle, in its own axes, to grow from. */
    middle: Vector3;
    /** When it comes, in seconds. */
    comes: number;
    isIn: "robot" | "field";
}

const FIELD_POSE = "Score L4";
/** The reef's middle: its half width behind the edge of the one side that's modeled. */
const REEF_MIDDLE = [50.37 * INCH, 0.32 * INCH] as const;

const BASE_WIDTH = 28 * INCH;
const BASE_HEIGHT = 17.5 * INCH;

type View = [number, number, number, [number, number, number], number];

const WHOLE: [number, number, number] = [0, 0, 0.5];
const INTAKE: [number, number, number] = [0, -0.24, 0.3];
const DOWN: [number, number, number] = [0, -0.42, 0.18];
const MIDDLE: [number, number, number] = [0, -0.44, 0.2];
const GEARS: [number, number, number] = [-0.03, -0.24, 0.125];
const ROLLERS: [number, number, number] = [-0.35, -0.25, 0.5];

/** Where the camera is, as it goes from one to the next: degrees around and up, what it looks at, and how far off. */
const CAMERA: View[] = [
    [2.4, -62, 24, WHOLE, 5.2],
    [REAL, -42, 22, WHOLE, 5],
    [10.6, -66, 20, INTAKE, 2.7],
    [CHECKS, -48, 20, INTAKE, 2.6],
    [ARMS.at, -52, 18, INTAKE, 2.7],
    [SCREWS.at - 0.2, -44, 18, INTAKE, 2.6],
    [SCREWS.at + 0.8, -22, 14, GEARS, 0.85],
    [BEARINGS.at - 0.2, -14, 12, GEARS, 0.8],
    [BEARINGS.at + 0.9, -152, 14, ROLLERS, 1.05],
    [FIXES, -146, 14, ROLLERS, 1],
    [ARMS.fixedAt - 0.1, -60, 18, INTAKE, 2.7],
    [27, -54, 18, INTAKE, 2.6],
    [27.9, -20, 14, GEARS, 0.85],
    [29.7, -14, 12, GEARS, 0.8],
    [30.7, -152, 14, ROLLERS, 1.05],
    [PASSED, -146, 14, ROLLERS, 1],
    [33.6, -58, 20, INTAKE, 2.8],
    [COMMENTS, -56, 20, INTAKE, 2.8],
    [36, -52, 26, DOWN, 3.1],
    [ANSWERS, -40, 26, DOWN, 3],
    [ANSWERS + 0.9, -66, 42, DOWN, 2.4],
    [ANSWER_HIT, -76, 40, DOWN, 2.3],
    [ANSWER_HIT + 0.9, -58, 22, DOWN, 2.7],
    [ANSWER_SENSE, -48, 22, DOWN, 2.7],
    [ANSWER_SENSE + 0.9, -80, 40, MIDDLE, 0.9],
    [REST - 1.4, -84, 38, MIDDLE, 0.9],
    [REST, -80, 34, DOWN, 2.6],
    [56, -52, 22, WHOLE, 4.9],
    [CUT - 0.001, -36, 20, WHOLE, 4.7],
    [CUT, -122, 14, [0, 0, 0.95], 7.6],
    [65.6, -104, 9, [0.32, 0, 1.16], 7],
    [LENGTH, -98, 8, [0.32, 0, 1.16], 6.8]
];

const byId = (id: string) => document.getElementById(id)!;

function open(given: Given) {
    const { scene: assembly, packs, before, moved, parts } = given;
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

    const mechanism = new Mechanism(assembly.motion!);
    const { start } = mechanism;
    const models = assembly.models.map(({ mesh, packed }) =>
        buildPart(mesh ?? packs[packed![0]][packed![1]])
    );
    const isShown = (part: ScenePart) =>
        part.id !== "Intake/Roller Frame/Coral";
    const drawn = assembly.parts.filter(isShown).map((part): Drawn => {
        const object = new Group();
        const isIn = part.id.startsWith("Reef/") ? "field" : "robot";
        if (isIn === "robot") robot.add(object);
        const [low, high] = assembly.models[part.model].bounds;
        const middle = new Vector3(...low)
            .add(new Vector3(...high))
            .divideScalar(2);
        const count = part.place ? framesOf(part.place, start).length : 1;
        const own = new Map<Object3D, Material>();
        const bodies = Array.from({ length: count }, () => {
            const body = models[part.model].clone();
            for (const child of body.children) {
                own.set(child, (child as Mesh).material as Material);
            }
            object.add(body);
            return body;
        });
        return { part, object, bodies, own, middle, comes: 0, isIn };
    });
    const placesOf = ({ part }: Drawn, position: typeof start): Matrix4[] => {
        if (part.place) return framesOf(part.place, position).map(matrixOf);
        const at = part.placed.start ?? part.placed[FIELD_POSE];
        return at ? [placedAt(at)] : [];
    };

    // From the ground up, so that each is on what holds it
    const inOrder = drawn
        .filter(({ isIn }) => isIn === "robot")
        .map((each) => {
            const [place] = placesOf(each, start);
            const at = each.middle.clone();
            if (place) at.applyMatrix4(place);
            return { each, height: at.z + 0.15 * (at.x + at.y) };
        })
        .sort((a, b) => a.height - b.height)
        .map(({ each }) => each);
    const isIntake = ({ part }: Drawn) => part.id.startsWith("Intake/");
    const arrive = (some: Drawn[], from: number, seconds: number) =>
        some.forEach((each, i) => {
            each.comes = from + (seconds * i) / some.length;
        });
    arrive(inOrder.filter(isIntake), 10.8, 3.4);
    arrive(
        inOrder.filter((each) => !isIntake(each)),
        56,
        3
    );
    for (const each of drawn) {
        const { id } = each.part;
        if (id.startsWith("Intake/Roller Frame/Bearing Screws#"))
            each.comes = BEARINGS.fixedAt;
        if (id.startsWith("Intake/Roller Frame/Crash Bar"))
            each.comes = ANSWER_HIT + 0.9;
        if (SENSOR.test(id)) each.comes = ANSWER_SENSE + 0.9;
    }

    const was = drawn
        .filter(({ part }) => before[part.id])
        .map((after) => {
            const group = buildPart(before[after.part.id]);
            robot.add(group);
            const own = new Map(
                group.children.map((child) => [
                    child,
                    (child as Mesh).material as Material
                ])
            );
            const until = ARM.test(after.part.id)
                ? ARMS.fixedAt + 0.45
                : SCREWS.fixedAt;
            return { after, group, own, until };
        });

    const blocks = BLOCK_PARTS.map(([kind, pattern], i) => {
        const held = drawn.filter(({ part }) => pattern.test(part.id));
        const [first] = held;
        if (!first) throw new Error(`No part for ${pattern}`);
        const inFirst = placesOf(first, start)[0].clone().invert();
        const box = new Box3();
        for (const each of held) {
            const [low, high] = assembly.models[each.part.model].bounds;
            box.union(
                new Box3(
                    new Vector3(...low),
                    new Vector3(...high)
                ).applyMatrix4(
                    inFirst.clone().multiply(placesOf(each, start)[0])
                )
            );
        }
        const size = box.getSize(new Vector3());
        const middle = box.getCenter(new Vector3());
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
        const geometry = new BoxGeometry(...size.toArray());
        const object = new Group().add(
            new Mesh(geometry, face),
            new LineSegments(new EdgesGeometry(geometry), edge)
        );
        robot.add(object);
        return {
            first,
            middle,
            object,
            face,
            edge,
            comes: 4.7 + (2.1 * i) / BLOCK_PARTS.length
        };
    });

    const reef = drawn.filter(({ isIn }) => isIn === "field");
    const side = new Group();
    for (const each of reef) {
        each.object.matrixAutoUpdate = false;
        each.object.matrix.copy(placesOf(each, start)[0]);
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
    /** The gear in the way of the screws, which still show behind it. */
    const gearFace = new MeshStandardMaterial({
        color: 0x4dabf7,
        transparent: true,
        opacity: 0.5,
        depthWrite: false
    });
    const gearEdge = new LineBasicMaterial({ color: 0x1864ab });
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

    const poses = assembly.motion!.poses;
    const PIVOT = "Intake/Pivot Gearbox/Pivot Shaft";
    const positionAt = (t: number) => {
        const up = ease(during(t, CUT + 2.6, 1.9));
        const swung = ease(during(t, CUT + 3.5, 1.5));
        const down =
            ease(during(t, COMMENTS, 1.1)) - ease(during(t, REST + 0.4, 1));
        const amounts = Object.fromEntries(
            Object.entries(poses[FIELD_POSE]).map(([id, amount]) => [
                id,
                amount * (id.startsWith("Arm") ? swung : up)
            ])
        );
        amounts[PIVOT] = poses.Deployed[PIVOT] * down;
        return mechanism.moveTo(amounts).position;
    };

    const inches = (value: number) => value * INCH;
    const project = (at: Vector3) => {
        const { x, y } = at.clone().project(camera);
        return [((x + 1) / 2) * SIZE, ((1 - y) / 2) * SIZE];
    };

    return (t: number): void => {
        const position = positionAt(t);
        const isOnField = t >= CUT;
        const focus = FOCUSES.find(({ from, to }) => t >= from && t < to);

        /** Colors a part for what the moment is about, or says it isn't shown. */
        const paint = (
            { id, category }: ScenePart,
            own: Map<Object3D, Material>
        ): boolean => {
            const isMarked = focus?.marked.test(id) ?? false;
            const isFaint =
                focus !== undefined && !isMarked && !focus.near?.test(id);
            const isInTheWay = focus?.near === GEARBOX && GEAR.test(id);
            if (
                isFaint &&
                !isInTheWay &&
                category !== "stock" &&
                category !== "plate"
            ) {
                return false;
            }
            for (const [child, material] of own) {
                child.visible =
                    !child.userData.isDecal || !(isFaint || isMarked);
                if (isFaint) {
                    if (isInTheWay) pictured(child, gearFace, gearEdge);
                    else pictured(child, ghostFace, ghostEdge);
                } else if (isMarked) {
                    const { face, edge } = marks[focus!.color];
                    pictured(child, face, edge);
                } else (child as Mesh).material = material;
            }
            return true;
        };

        for (const each of drawn) {
            if (each.isIn === "field") continue;
            const { part, object, bodies, own, middle, comes } = each;
            const grown = isOnField ? 1 : pop(during(t, comes, 0.45));
            const old = was.find(({ after }) => after === each);
            object.visible =
                (CORALS.includes(part.id)
                    ? isOnField
                    : grown > 0.01 && !(old && t < old.until)) &&
                paint(part, own);
            if (!object.visible) continue;
            const first = moved[part.id];
            const isFirst = first !== undefined && t < SCREWS.fixedAt;
            const places = isFirst
                ? [placedAt(first)]
                : placesOf(each, position);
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
        for (const { after, group, own, until } of was) {
            const grown = pop(during(t, after.comes, 0.45));
            group.visible = grown > 0.01 && t < until && paint(after.part, own);
            if (!group.visible) continue;
            group.matrixAutoUpdate = false;
            group.matrix
                .copy(placesOf(after, position)[0])
                .scale(new Vector3().setScalar(grown));
        }
        // The rest is still blocks while the intake is worked on
        const aside =
            ease(during(t, 9.6, 1)) - ease(during(t, REST + 0.6, 0.8));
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
                .multiply(placesOf(first, position)[0])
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
        const isPassed = t > 53 && t < REST;
        const made = drawn.filter(
            ({ part, comes }) => t >= comes && !CORALS.includes(part.id)
        ).length;
        const isCounted =
            (t > 10.8 && t < CHECKS) || (t > 56 && t < FIELD + 0.6);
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

        const pins: [string, string, number, number][] = [
            ["1", "Intake/Roller Frame/Right Arm", 36, ANSWER_SENSE],
            [
                "2",
                "Intake/Roller Frame/Centering/Top Plate",
                38,
                ANSWER_SENSE + 0.9
            ],
            ["3", CENTER_WHEEL, 39.8, ANSWER_HIT]
        ];
        byId("pins").replaceChildren(
            ...pins
                .filter(([, , from, to]) => t >= from && t < to)
                .map(([name, id, from]) => {
                    const on = drawn.find(({ part }) => part.id === id)!;
                    const at = on.middle
                        .clone()
                        .applyMatrix4(placesOf(on, position)[0]);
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
        const isEnding = t >= END;
        byId("name").textContent = isEnding ? "Aster" : "Introducing Aster";
        byId("tagline").hidden = isEnding;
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

const given = (await (await fetch("given.json")).json()) as Omit<
    Given,
    "packs" | "before" | "scene"
> & {
    scene: string;
    /** Where each plate was before, as a pack and the place in it. */
    before: Record<string, [string, number]>;
};
const scene = JSON.parse(
    new TextDecoder().decode(await bytesOf(given.scene))
) as AssemblyScene;
const packs = await Promise.all(
    scene.packs!.map(async (hash) =>
        unpackMeshes(await bytesOf(`after/${hash}.bin`))
    )
);
const before = Object.fromEntries(
    await Promise.all(
        Object.entries(given.before).map(async ([id, [path, at]]) => [
            id,
            unpackMeshes(await bytesOf(path))[at]
        ])
    )
) as Record<string, PackedMesh>;
byId("title").innerHTML = `${given.flower}
    <h1 id="name"></h1>
    <p id="tagline">A new way to vibeCAD robots.</p>`;
const drawAt = open({ ...given, scene, packs, before });
window.film = {
    frames: LENGTH * FPS,
    fps: FPS,
    draw: (frame) => drawAt(frame / FPS)
};
