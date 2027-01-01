/// <reference lib="dom" />
/**
 * Draws each article's thumbnail, and the components articles name, into `public/` from the example robots there, so it needs `npm run aster:examples` first.
 * It's apart from that, which takes minutes, since articles change far more often.
 *
 *     npm run aster:pictures
 */
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { DEFAULT_THEME } from "@mantine/core";
import type {
    Color,
    Highlights,
    MeshDecal,
    PartMesh,
    Primitive
} from "../fs/src/cli/part-mesh.ts";
import { png, render } from "../fs/src/cli/raster.ts";
import {
    directionFrom,
    type Frame,
    pointFrom,
    type Vec3
} from "../skill/src/assembly/frames.ts";
import { ARTICLES } from "../skill/src/assembly/articles.ts";
import {
    type PackedMesh,
    unpackMeshes
} from "../skill/src/assembly/mesh-pack.ts";
import {
    type PicturedExample,
    picturedIn,
    pictureKey,
    heldIn
} from "../skill/src/assembly/read-article.ts";
import type { AssemblyScene } from "../skill/src/assembly/scene.ts";
import {
    ARTICLE_PICTURES_PATH,
    articlePicturePath,
    type ArticlePictures,
    COMPONENT_PICTURES_PATH,
    type DesignExample,
    exampleFilePath,
    EXAMPLES_PATH
} from "../src/backend/features/aster/contract.ts";
import { ARTICLE_COMPONENTS } from "../src/frontend/features/aster/article-components.ts";
import { focusOnExample } from "../src/frontend/features/assemblies/example-focus.ts";
import { FILLED_SHADE } from "../src/frontend/lib/style-constants.ts";
import { hashOfCode } from "./aster-kept.ts";

const WIDTH = 720;
const HEIGHT = 320;
/** More than on the page, to be seen this small. */
const FAINT_OPACITY = 0.5;

const root = resolve(import.meta.dirname, "..");
const inPublic = (path: string) => join(root, "public", path);

function readExampleFile(hash: string): Uint8Array {
    return gunzipSync(readFileSync(inPublic(exampleFilePath(hash))));
}

/** Reads each file once, as most pictures are of a few robots. */
function once<T>(read: (hash: string) => T): (hash: string) => T {
    const known = new Map<string, T>();
    return (hash) => {
        const value = known.get(hash) ?? read(hash);
        known.set(hash, value);
        return value;
    };
}

const readScene = once(
    (hash) =>
        JSON.parse(
            new TextDecoder().decode(readExampleFile(hash))
        ) as AssemblyScene
);

const readMeshes = once((hash) =>
    unpackMeshes(new Uint8Array(readExampleFile(hash)).buffer)
);

/** An example as the page shows it before it's turned. */
function draw(
    scene: AssemblyScene,
    { model, around, held }: PicturedExample,
    width = WIDTH,
    height = HEIGHT,
    isHighlighted = true
): Uint8Array {
    const {
        shown,
        around: fitted,
        from
    } = focusOnExample(
        scene,
        {
            parts: model.parts,
            view: model.view,
            pose: model.pose,
            around,
            held: heldIn({ held })[0]?.parts
        },
        (name) => name
    );
    const whole = emptyMesh();
    const fit = emptyMesh();
    const clear: Highlights = { primitives: [], lines: [], occluded: true };
    for (const part of scene.parts) {
        const at = part.placed[shown.pose];
        if (!at || shown.hidden.has(part.id)) continue;
        const { packed } = scene.models[part.model];
        if (!packed) continue;
        const mesh = readMeshes(scene.packs![packed[0]])[packed[1]];
        const tint = isHighlighted ? shown.tints?.get(part.id) : undefined;
        const color = tint && colorNamed(tint.color);
        const placed = placeMesh(mesh, frameOf(at), color);
        if (tint?.isFaint) {
            const faint = colorNamed(tint.color);
            faint[3] = FAINT_OPACITY;
            clear.primitives.push(
                ...placed.primitives.map((each) => ({ ...each, color: faint }))
            );
            continue;
        }
        addTo(whole, placed);
        if (fitted.has(part.id)) addTo(fit, placed);
    }
    const drawn = clear.primitives.length
        ? { ...whole, highlights: clear }
        : whole;
    return png(render(drawn, from ?? "iso", width, height, 2, 0, fit));
}

/** One of Mantine's, which are in OKLCH, in sRGB. */
function colorNamed(name: string): Color {
    const [lightness, chroma, hue] =
        DEFAULT_THEME.colors[name][FILLED_SHADE].match(/[\d.]+/g)!.map(Number);
    const angle = (hue * Math.PI) / 180;
    const [a, b] = [chroma * Math.cos(angle), chroma * Math.sin(angle)];
    const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const [red, green, blue] = [
        4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
        -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
        -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short
    ].map((linear) => {
        const value = Math.min(Math.max(linear, 0), 1);
        return value <= 0.0031308
            ? 12.92 * value
            : 1.055 * value ** (1 / 2.4) - 0.055;
    });
    return [red, green, blue, 1];
}

function emptyMesh(): PartMesh & { decals: MeshDecal[] } {
    return {
        primitives: [],
        decals: [],
        edges: [],
        mateConnectors: [],
        bounds: [
            [0, 0, 0],
            [0, 0, 0]
        ],
        metallic: 0
    };
}

function addTo(whole: PartMesh, { primitives, decals, edges }: PartMesh): void {
    for (const each of primitives) whole.primitives.push(each);
    for (const each of decals ?? []) whole.decals!.push(each);
    for (const each of edges) whole.edges.push(each);
}

/** A pose's X, Y and Z axes, then its origin. */
function frameOf(at: number[]): Frame {
    const axis = (i: number) => at.slice(i, i + 3) as Vec3;
    return { x: axis(0), y: axis(3), z: axis(6), origin: axis(9) };
}

function placeMesh(
    { primitives, decals, edges }: PackedMesh,
    frame: Frame,
    color: Color | undefined
): PartMesh {
    const point = (p: Vec3) => pointFrom(frame, p);
    const normal = (p: Vec3) => directionFrom(frame, p);
    const lines: Vec3[][] = [];
    const ends = vectorsIn(edges).map(point);
    for (let i = 0; i < ends.length; i += 2) lines.push([ends[i], ends[i + 1]]);
    return {
        ...emptyMesh(),
        primitives: primitives.map(
            (each): Primitive => ({
                color: color ?? (each.color as Color),
                positions: vectorsIn(each.positions).flatMap(point),
                normals: vectorsIn(each.normals).flatMap(normal),
                indices: [...each.indices]
            })
        ),
        decals: (decals ?? []).map((each) => ({
            image: each.image,
            positions: vectorsIn(each.positions).flatMap(point),
            normals: vectorsIn(each.normals).flatMap(normal),
            uvs: [...each.uvs]
        })),
        edges: lines
    };
}

function vectorsIn(values: ArrayLike<number>): Vec3[] {
    return Array.from({ length: values.length / 3 }, (_, i) => [
        values[3 * i],
        values[3 * i + 1],
        values[3 * i + 2]
    ]);
}

const examples = JSON.parse(
    readFileSync(inPublic(EXAMPLES_PATH), "utf8")
) as DesignExample[];
const folder = dirname(inPublic(articlePicturePath("")));
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

const keptFolder = join(root, ".aster-pictures");
mkdirSync(keptFolder, { recursive: true });
const code = await hashOfCode(
    root,
    `export { png, render } from "fs/src/cli/raster.ts";
    export { focusOnExample } from "src/frontend/features/assemblies/example-focus.ts";
    export { unpackMeshes } from "skill/src/assembly/mesh-pack.ts";`
);
const ownCode = readFileSync(import.meta.filename);
const used = new Set<string>();

/** Draws it, unless the last run drew the same. */
function picture(
    scene: string,
    example: PicturedExample,
    ...rest: [width?: number, height?: number, isHighlighted?: boolean]
): string {
    const key = createHash("sha256")
        .update(ownCode)
        .update(JSON.stringify([code, scene, example, rest]))
        .digest("hex");
    used.add(key);
    const kept = join(keptFolder, key);
    if (!existsSync(kept)) {
        writeFileSync(kept, draw(readScene(scene), example, ...rest));
    }
    const drawn = readFileSync(kept);
    const hash = createHash("sha256").update(drawn).digest("hex");
    writeFileSync(inPublic(articlePicturePath(hash)), drawn);
    return hash;
}

const pictures: ArticlePictures = {};
for (const article of Object.values(ARTICLES)) {
    const example = picturedIn(article);
    if (!example) continue;
    const { robot, file } = example.model;
    const documents = examples.find(({ id }) => id === robot)?.manifest
        .documents;
    const document = file
        ? documents?.find((each) => each.file === file)
        : documents?.[0];
    if (!document) {
        throw new Error(
            `${article.title} shows ${file ?? "all"} of ${robot}, which isn't there`
        );
    }
    pictures[pictureKey(example)] = picture(document.scene, example);
}
writeFileSync(inPublic(ARTICLE_PICTURES_PATH), JSON.stringify(pictures));

const COMPONENTS = "component-lessons";
const [components] = examples.find(({ id }) => id === COMPONENTS)!.manifest
    .documents;
const scene = readScene(components.scene);
const drawnOf = ({ id }: { id: string }) => {
    if (!scene.parts.some((part) => part.id === id)) {
        throw new Error(`${COMPONENTS} has no ${id}`);
    }
    const model = { robot: COMPONENTS, parts: [id] };
    return picture(components.scene, { model, around: [] }, 480, 280, false);
};
writeFileSync(
    inPublic(COMPONENT_PICTURES_PATH),
    JSON.stringify(
        Object.fromEntries(
            ARTICLE_COMPONENTS.map((each) => [each.id, drawnOf(each)])
        )
    )
);
for (const key of readdirSync(keptFolder)) {
    if (!used.has(key)) rmSync(join(keptFolder, key));
}
console.log(`There are ${Object.keys(pictures).length} articles' thumbnails`);
