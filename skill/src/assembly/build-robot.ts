/** Builds a robot's page: its scenes, its checks' reports, its picture and the files it's designed in. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import {
    type DesignManifest,
    type DesignSource,
    MAX_DESIGN_BYTES,
    MAX_DESIGN_DOCUMENTS,
    MAX_FILE_BYTES,
    MAX_SOURCE_FILES
} from "../../../src/backend/features/aster/contract.ts";
import { type SourceFiles, sourceOf } from "../app/working-copy.ts";
import { pictureOf } from "../get.ts";
import { PartsError } from "../library.ts";
import type { Assembly, Loader } from "./load.ts";
import { packMeshes } from "./mesh-pack.ts";
import { posedMesh } from "./posed-mesh.ts";
import type { NamedDocument } from "./relink.ts";
import type { Report } from "./report.ts";
import { type AssemblyScene, firstPoseOf } from "./scene.ts";
import { massOf } from "./scene-mass.ts";
import { documentsOf, fileNamer, toScene, touchingIn } from "./to-scene.ts";

/** How much text a pack's meshes are before another is started: about half a megabyte once it's sent. */
const PACK_LENGTH = 4_000_000;

/** A robot's page, and the files it names by their hashes. */
interface BuiltRobot {
    manifest: DesignManifest;
    files: Map<string, Uint8Array<ArrayBuffer>>;
    problems: number;
    source: DesignSource;
    folder: SourceFiles;
    documents: NamedDocument[];
}

/** Builds an assembly, and each inside it. `reportOn` is `check`, or `uncheckedReport` for an import that's still to be cleaned up. The wiki's cards need what touches what. */
export function buildRobot(
    loader: Loader,
    path: string,
    reportOn: (assembly: Assembly) => Report,
    { isForWiki = false } = {}
): BuiltRobot {
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    const add = (bytes: Uint8Array): string => {
        const hash = hashOf(bytes);
        if (bytes.length > MAX_FILE_BYTES) throw tooLarge();
        files.set(hash, new Uint8Array(bytes));
        return hash;
    };
    const addJson = (value: unknown) => add(gzipSync(JSON.stringify(value)));

    const whole = loader.load(path);
    const fileOf = fileNamer(path);
    // Read now, since checking takes long enough for someone to change one
    const read = new Map<string, Uint8Array<ArrayBuffer>>();
    const keep = ({ paths }: Assembly) => {
        for (const each of paths) {
            if (!read.has(each)) {
                read.set(each, new Uint8Array(readFileSync(each)));
            }
        }
    };
    keep(whole);
    const documents = documentsOf(whole, path).map(
        ({ file, name, path }, i) => {
            const assembly = i === 0 ? whole : loader.load(path);
            keep(assembly);
            const scene = toScene(assembly, fileOf);
            return {
                file,
                name,
                scene: isForWiki
                    ? { ...scene, touching: touchingIn(assembly) }
                    : scene,
                report: reportOn(assembly)
            };
        }
    );
    const [{ scene, report }] = documents;
    const { count, grams, isPartial } = massOf(scene);
    const packs = packsOf(documents.map(({ scene }) => scene)).map(
        ({ meshes, scenes }) => ({
            file: add(gzipSync(packMeshes(meshes))),
            meshes,
            scenes
        })
    );
    const manifest: DesignManifest = {
        documents: documents.map(({ file, name, scene, report }) => ({
            file,
            name,
            scene: addJson(
                withPacks(
                    scene,
                    packs.filter(({ scenes }) => scenes.has(scene))
                )
            ),
            report: addJson(report)
        })),
        packs: packs.map(({ file }) => file),
        picture: add(pictureOf(posedMesh(whole, firstPoseOf(scene)), "iso")),
        parts: count,
        mockups: scene.parts.filter(({ category }) => category === "mockup")
            .length,
        massGrams: grams,
        isMassPartial: isPartial,
        units: scene.units,
        isImported: whole.file.imported
    };
    const folder = sourceOf(path, read);
    const sources = Object.fromEntries(
        [...folder.files].map(([each, bytes]) => [each, add(gzipSync(bytes))])
    );
    if (sizeOf(files) > MAX_DESIGN_BYTES) throw tooLarge();
    if (
        documents.length > MAX_DESIGN_DOCUMENTS ||
        folder.files.size > MAX_SOURCE_FILES
    ) {
        throw new PartsError(
            `It has too many files to publish: ${folder.files.size}, of ${MAX_SOURCE_FILES}, and ${documents.length} assemblies, of ${MAX_DESIGN_DOCUMENTS}`
        );
    }
    return {
        manifest,
        files,
        problems: report.findings.length,
        source: { top: folder.top, files: sources },
        folder,
        documents
    };
}

function hashOf(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
}

function sizeOf(files: Map<string, Uint8Array>): number {
    return [...files.values()].reduce((sum, { length }) => sum + length, 0);
}

interface Pack {
    meshes: PageMesh[];
    /** Those that draw every one of its meshes. */
    scenes: Set<AssemblyScene>;
}

/**
 * Shares out every mesh, once each, the largest first. A pack's are all drawn by the same scenes, so that opening one
 * reads nothing it doesn't draw.
 */
function packsOf(scenes: AssemblyScene[]): Pack[] {
    const drawnIn = new Map<PageMesh, Set<AssemblyScene>>();
    for (const scene of scenes) {
        for (const { mesh } of scene.models) {
            const already = drawnIn.get(mesh!) ?? new Set();
            drawnIn.set(mesh!, already.add(scene));
        }
    }
    const packs: Pack[] = [];
    const filling = new Map<string, { pack: Pack; length: number }>();
    const largestFirst = [...drawnIn].sort(
        ([a], [b]) => lengthAcross(b) - lengthAcross(a)
    );
    for (const [mesh, drawing] of largestFirst) {
        const key = [...drawing].map((scene) => scenes.indexOf(scene)).join();
        const length = JSON.stringify(mesh).length;
        const last = filling.get(key);
        if (last && last.length + length <= PACK_LENGTH) {
            last.pack.meshes.push(mesh);
            last.length += length;
            continue;
        }
        const pack = { meshes: [mesh], scenes: drawing };
        packs.push(pack);
        filling.set(key, { pack, length });
    }
    return packs;
}

function lengthAcross({ bounds: [low, high] }: PageMesh): number {
    return Math.hypot(...high.map((value, i) => value - low[i]));
}

/** The scene with its meshes named by where they're packed. */
function withPacks(
    scene: AssemblyScene,
    packs: { file: string; meshes: PageMesh[] }[]
): AssemblyScene {
    const places = new Map(
        packs.flatMap(({ meshes }, pack) =>
            meshes.map((mesh, i): [PageMesh, [number, number]] => [
                mesh,
                [pack, i]
            ])
        )
    );
    return {
        ...scene,
        models: scene.models.map(({ mesh, ...model }) => ({
            ...model,
            packed: places.get(mesh!)
        })),
        packs: packs.map(({ file }) => file)
    };
}

function tooLarge(): PartsError {
    return new PartsError(
        `It's too large to publish: its files can be ${MAX_DESIGN_BYTES / 1e6} MB, compressed`
    );
}
