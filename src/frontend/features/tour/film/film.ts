/** The clips on the splash screen, drawn at any moment of them: `scripts/tour-film.ts` takes a picture of each. */
import {
    Box3,
    Group,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    type Object3D,
    PerspectiveCamera,
    Scene,
    TorusGeometry,
    Vector3,
    WebGLRenderer
} from "three";
import { unpackMeshes } from "../../../../../skill/src/assembly/mesh-pack.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { addLights, buildPart } from "../../generated-parts/part-object";

const WIDTH = 540;
const HEIGHT = 304;
const FPS = 30;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => {
    const x = clamp(value);
    return x * x * (3 - 2 * x);
};
const byId = (id: string) => document.getElementById(id)!;

/** Each with its example's own thumbnail. */
const FEATURES = [
    ["lighten", "Robot lighten"],
    ["pulley", "Robot pulley"],
    ["gear", "Robot gear"],
    ["frame", "Robot frame"]
];
const FEATURE_SECONDS = 1.8;

function drawFeatures(t: number): void {
    const [now, next] = byId("features").querySelectorAll("img");
    const at = Math.floor(t / FEATURE_SECONDS);
    const fade = ease((t / FEATURE_SECONDS - at - 0.8) / 0.2);
    const [shown, name] = FEATURES[at % FEATURES.length];
    const [coming, nextName] = FEATURES[(at + 1) % FEATURES.length];
    now.src = `${shown}.webp`;
    next.src = `${coming}.webp`;
    now.style.opacity = String(1 - fade);
    next.style.opacity = String(fade);
    const words = byId("features").querySelector("span")!;
    words.textContent = fade < 0.5 ? name : nextName;
    words.style.opacity = String(Math.abs(1 - 2 * fade));
}

const PRESSED = 1.4;
const ARRIVES = 2.5;

function drawVersions(t: number): void {
    const set = (id: string, text: string, isNew: boolean) => {
        const label = byId(id).querySelector("small")!;
        label.textContent = text;
        label.className = isNew ? "new" : "";
    };
    const isPushed = t > PRESSED + 0.15;
    set("intake", isPushed ? "V4" : "2 changes", isPushed);
    for (const id of ["robot", "practice"]) {
        set(id, t > ARRIVES ? "Intake V4" : "Intake V3", t > ARRIVES);
        const grown = 1 + 0.06 * Math.sin(Math.PI * clamp((t - ARRIVES) / 0.4));
        byId(id).style.scale = String(grown);
    }
    const press = Math.sin(Math.PI * clamp((t - PRESSED + 0.15) / 0.3));
    byId("push").style.scale = String(1 - 0.08 * press);
    const run = ease((t - PRESSED) / (ARRIVES - PRESSED));
    for (const line of byId("versions").querySelectorAll<SVGPathElement>(
        ".run"
    )) {
        line.style.strokeDasharray = `${run} 2`;
        line.style.visibility = run > 0 ? "visible" : "hidden";
    }
}

async function bytesOf(hash: string): Promise<ArrayBuffer> {
    const { body } = await fetch(`files/${hash}.bin`);
    return new Response(
        body!.pipeThrough(new DecompressionStream("gzip"))
    ).arrayBuffer();
}

const FASTENER = /(Screws?|Nuts?|Washers?|Rivets)(#\d+)?$/;
const PICKED = 0.5;
const COMES = 1.7;
/** How far out each starts, in meters. */
const OUT = 0.07;
/** What the camera is on, and where from it, in meters. */
const CORNER = /^Right Top Bearing Block$/;
const CENTERED = new Vector3(-0.125, 0, -0.035);
const DISTANCE = 0.56;

async function openHardware(hash: string): Promise<(t: number) => void> {
    const built = JSON.parse(
        new TextDecoder().decode(await bytesOf(hash))
    ) as AssemblyScene;
    const packs = await Promise.all(
        built.packs!.map(async (pack) => unpackMeshes(await bytesOf(pack)))
    );
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(2);
    renderer.setSize(WIDTH, HEIGHT);
    byId("hardware").append(renderer.domElement);
    const scene = new Scene();
    const camera = new PerspectiveCamera(24, WIDTH / HEIGHT, 0.02, 20);
    camera.up.set(0, 0, 1);
    scene.add(camera);
    addLights(scene, camera, 0.75);

    const models = built.models.map(({ packed }) =>
        buildPart(packs[packed![0]][packed![1]])
    );
    const fasteners: { object: Object3D; at: Matrix4; order: number }[] = [];
    const rings: Mesh[] = [];
    const corner = new Box3();
    const blue = new MeshBasicMaterial({
        color: 0x1c7ed6,
        transparent: true
    });
    for (const part of built.parts) {
        const start = part.placed.start;
        if (!start) continue;
        const axis = (i: number) =>
            new Vector3(start[i], start[i + 1], start[i + 2]);
        const at = new Matrix4()
            .makeBasis(axis(0), axis(3), axis(6))
            .setPosition(axis(9));
        const object = new Group().add(models[part.model].clone());
        object.matrixAutoUpdate = false;
        object.matrix.copy(at);
        scene.add(object);
        if (!FASTENER.test(part.id)) {
            if (CORNER.test(part.id)) corner.expandByObject(object);
            continue;
        }
        const origin = axis(9);
        fasteners.push({ object, at, order: origin.x + 0.4 * origin.z });
        if (/(Screws?|Rivets)(#\d+)?$/.test(part.id)) {
            const ring = new Mesh(
                new TorusGeometry(0.0052, 0.0011, 8, 32),
                blue
            );
            ring.applyMatrix4(at);
            rings.push(ring);
            scene.add(ring);
        }
    }
    fasteners.sort((a, b) => a.order - b.order);
    const middle = corner.getCenter(new Vector3()).add(CENTERED);

    return (t) => {
        const turn = ((-62 + 4 * t) * Math.PI) / 180;
        const up = (24 * Math.PI) / 180;
        camera.position
            .set(
                Math.cos(turn) * Math.cos(up),
                Math.sin(turn) * Math.cos(up),
                Math.sin(up)
            )
            .multiplyScalar(DISTANCE)
            .add(middle);
        camera.lookAt(middle);
        for (const [i, { object, at }] of fasteners.entries()) {
            const comes = COMES + (1.3 * i) / fasteners.length;
            const gone = 1 - ease((t - comes) / 0.6);
            object.visible = t > comes;
            object.matrix
                .copy(at)
                .multiply(new Matrix4().makeTranslation(0, 0, gone * OUT));
        }
        for (const [i, ring] of rings.entries()) {
            ring.visible = t > PICKED + (0.8 * i) / rings.length;
        }
        blue.opacity = 1 - ease((t - COMES - 0.6) / 0.8);
        renderer.render(scene, camera);
    };
}

const { carriage } = (await (await fetch("given.json")).json()) as {
    carriage: string;
};
const CLIPS: Record<string, { seconds: number; draw: (t: number) => void }> = {
    features: {
        seconds: FEATURES.length * FEATURE_SECONDS,
        draw: drawFeatures
    },
    versions: { seconds: 4.6, draw: drawVersions },
    hardware: { seconds: 5.4, draw: await openHardware(carriage) }
};

const film = {
    clips: Object.entries(CLIPS).map(([id, { seconds }]) => ({
        id,
        frames: Math.round(seconds * FPS)
    })),
    draw: async (id: string, frame: number) => {
        for (const other of Object.keys(CLIPS)) {
            byId(other).classList.toggle("shown", other === id);
        }
        CLIPS[id].draw(frame / FPS);
        const images = [...document.images].filter(({ src }) => src);
        await Promise.all(images.map(async (image) => image.decode()));
    }
};
Object.assign(window, { film });
