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
const REAL = 9.6;
const COMMENTS = 17.4;
const FIX = 23.4;
const FIELD = 31.6;
/** From the carriage to the field. */
const CUT = 32.2;
const END = 40.4;
const LENGTH = 43;

const STEPS: [number, string][] = [
    [BLOCKS, "Block CAD"],
    [REAL, "Real CAD"],
    [COMMENTS, "Comments"],
    [FIX, "Answers and fixes"],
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

const SAID: Said[] = [
    {
        from: BLOCKS,
        to: REAL,
        by: "You",
        text: "Block out a Reefscape robot that can score on every level.",
        typedBy: 4.6
    },
    {
        from: 7,
        to: REAL,
        by: "AI",
        text: "The elevator sets the height, and the arm swings out to the branch.",
        isAi: true
    },
    {
        from: REAL,
        to: COMMENTS,
        by: "You",
        text: "We like it. Make it real.",
        typedBy: 11
    },
    {
        from: 12,
        to: COMMENTS,
        by: "AI",
        text: "Swapping each block for tubes, motors, plates and screws.",
        isAi: true
    },
    {
        from: 18.6,
        to: FIX,
        by: "1",
        text: "What do these rollers do?",
        typedBy: 19.8
    },
    {
        from: 20.4,
        to: FIX,
        by: "2",
        text: "These plates look heavy. Can they be lighter?",
        typedBy: 22
    },
    {
        from: FIX,
        to: 26.4,
        by: "1",
        text: "What do these rollers do?"
    },
    {
        from: FIX + 0.5,
        to: 26.4,
        by: "AI",
        text: "They ride on the elevator's tubes, so the carriage slides without twisting.",
        isAi: true
    },
    {
        from: 26.4,
        to: FIELD,
        by: "2",
        text: "These plates look heavy. Can they be lighter?"
    },
    {
        from: 26.9,
        to: FIELD,
        by: "AI",
        text: "Cut away what carries little load, and left ribs between the holes.",
        isAi: true
    },
    {
        from: FIELD,
        to: END,
        by: "You",
        text: "Show it scoring on the reef.",
        typedBy: 33
    }
];

/** What still shows, faintly, behind the parts a comment is about. */
const FRAME = /(Rail|Upright|Crossbar|Brace)$/;

const PLATES = ["Back Plate", "Left Side Plate", "Right Side Plate"].map(
    (name) => `Elevator/Stages/Carriage/${name}`
);
const ROLLERS = "Elevator/Stages/Carriage/Left Top Bearing Block";
const CARRIAGE = "Elevator/Stages/Carriage/";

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
    ["intake", /^Intake\/Roller Frame\/Crash Bar$/],
    ["intake", /^Intake\/Roller Frame\/Centering\/.* Plate$/],
    ["intake", /^Intake\/Roller Frame\/Top Roller\/Axle$/],
    ["intake", /^Intake\/Roller Frame\/Bottom Roller\/Axle$/]
];

interface Given {
    scene: AssemblyScene;
    packs: PackedMesh[][];
    /** The plates before they're lightened, by their ids. */
    before: Record<string, PackedMesh>;
    parts: number;
    /** Of the plates, in pounds. */
    masses: { before: number; after: number };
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

/** Where the camera is, as it goes from one to the next: degrees around and up, what it looks at, and how far off. */
const CAMERA: [number, number, number, [number, number, number], number][] = [
    [2.4, -62, 24, [0, 0, 0.5], 5.2],
    [9.6, -40, 22, [0, 0, 0.5], 4.9],
    [17.4, -8, 20, [0, 0, 0.5], 4.7],
    [18.8, -38, 14, [0, 0, 0.24], 1.45],
    [23.4, -48, 14, [0, 0, 0.24], 1.4],
    [27, -52, 12, [0, 0, 0.2], 1.25],
    [31.4, -30, 12, [0, 0, 0.2], 1.25],
    [CUT - 0.001, -28, 12, [0, 0, 0.2], 1.25],
    [CUT, -122, 14, [0, 0, 0.95], 7.6],
    [38, -104, 9, [0.32, 0, 1.16], 7],
    [43, -98, 8, [0.32, 0, 1.16], 6.8]
];

const byId = (id: string) => document.getElementById(id)!;

function open(given: Given) {
    const { scene: assembly, packs, before, parts, masses } = given;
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
        .sort((a, b) => a.height - b.height);
    inOrder.forEach(({ each }, i) => {
        each.comes = 12.2 + (3.9 * i) / inOrder.length;
    });

    const wasPlates = drawn
        .filter(({ part }) => PLATES.includes(part.id))
        .map((after) => {
            const group = buildPart(before[after.part.id]);
            robot.add(group);
            const own = group.children.map(
                (child) => (child as Mesh).material as Material
            );
            return { after, group, own };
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
            comes: 5 + (2.4 * i) / BLOCK_PARTS.length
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
    const diffFace = new MeshStandardMaterial({
        color: 0xff922b,
        roughness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
    });
    const diffEdge = new LineBasicMaterial({ color: 0x7a3d00 });
    const pictured = (child: Object3D, face: Material, edge: Material) =>
        ((child as Mesh).material =
            child instanceof LineSegments ? edge : face);

    const poses = assembly.motion!.poses;
    const positionAt = (t: number) => {
        const up = ease(during(t, 35.4, 1.9));
        const from = poses.start;
        const to = poses[FIELD_POSE];
        const amounts = Object.fromEntries(
            Object.keys(to).map((id) => [
                id,
                mix(
                    from[id] ?? 0,
                    to[id],
                    id.startsWith("Arm") ? ease(during(t, 36.3, 1.5)) : up
                )
            ])
        );
        return mechanism.moveTo(amounts).position;
    };

    const inches = (value: number) => value * INCH;
    const project = (at: Vector3) => {
        const { x, y } = at.clone().project(camera);
        return [((x + 1) / 2) * SIZE, ((1 - y) / 2) * SIZE];
    };

    return (t: number): void => {
        const position = positionAt(t);
        const isClose = t > COMMENTS + 0.7 && t < CUT;
        const isFixed = t > 28.4;
        const isDiff = t > 27.4 && t < 30.2;
        const isMade = t > FIELD;

        for (const each of drawn) {
            if (each.isIn === "field") continue;
            const { part, object, bodies, own, middle, comes } = each;
            const isCoral = part.id === "Arm/Claw/Coral";
            const isPlate = PLATES.includes(part.id);
            const grown = isMade ? 1 : pop(during(t, comes, 0.45));
            object.visible = isCoral
                ? isMade
                : grown > 0.01 && (!isPlate || isFixed);
            if (!object.visible) continue;
            const places = placesOf(each, position);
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
            const isAbout = part.id.startsWith(CARRIAGE);
            const isFaint = isClose && !isAbout;
            if (isFaint && !FRAME.test(part.id)) {
                object.visible = false;
                continue;
            }
            for (const [child, material] of own) {
                child.visible = !child.userData.isDecal || !isFaint;
                if (isFaint) pictured(child, ghostFace, ghostEdge);
                else if (isPlate && isDiff) pictured(child, diffFace, diffEdge);
                else (child as Mesh).material = material;
            }
        }
        for (const { after, group, own } of wasPlates) {
            const grown = pop(during(t, after.comes, 0.45));
            group.visible = grown > 0.01 && !isFixed;
            group.matrixAutoUpdate = false;
            group.matrix
                .copy(placesOf(after, position)[0])
                .scale(new Vector3().setScalar(Math.max(grown, 0.01)));
            group.children.forEach((child, i) => {
                if (isDiff) pictured(child, diffFace, diffEdge);
                else (child as Mesh).material = own[i];
            });
        }
        for (const block of blocks) {
            const { first, middle, object, face, edge, comes } = block;
            const shown = pop(during(t, comes, 0.5));
            const left = 1 - ease(during(t, first.comes + 0.1, 0.7));
            object.visible = shown > 0.01 && left > 0;
            if (!object.visible) continue;
            const drop = (1 - ease(during(t, comes, 0.45))) * 0.35;
            object.matrixAutoUpdate = false;
            object.matrix
                .makeTranslation(0, 0, drop)
                .multiply(placesOf(first, position)[0])
                .multiply(new Matrix4().makeTranslation(middle))
                .scale(new Vector3().setScalar(shown));
            face.opacity = left;
            edge.opacity = left;
        }

        const drive = ease(during(t, 33.9, 2.2));
        robot.position.x = t < CUT ? 0 : mix(-inches(70), -inches(9), drive);
        if (t > 37.2) {
            robot.position.x = mix(-inches(9), 0, ease(during(t, 37.2, 1)));
        }
        field.visible = t >= CUT;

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
        const made = clamp(during(t, 12.2, 4.1));
        const saved = (masses.before - masses.after).toFixed(1);
        const isCounted = t > 12.2 && t < COMMENTS + 0.6;
        badge.hidden = !isCounted && !(t > 28.4 && t < FIELD);
        badge.textContent = isCounted
            ? `${Math.round(parts * made).toLocaleString("en-US")} parts`
            : `${masses.before.toFixed(1)} lb → ${masses.after.toFixed(1)} lb (−${saved} lb)`;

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
            ["1", ROLLERS, 18.6, 26.4],
            ["2", PLATES[0], 20.4, FIELD]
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
    <h1>Introducing Aster</h1>
    <p>A new way to vibeCAD robots.</p>`;
const drawAt = open({ ...given, scene, packs, before });
window.film = {
    frames: LENGTH * FPS,
    fps: FPS,
    draw: (frame) => drawAt(frame / FPS)
};
