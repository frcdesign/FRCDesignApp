/** What a hosted robot is stored as: its scenes, its meshes and its built parts. The browser makes these too, when someone edits a part. */
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import {
    type DesignManifest,
    MAX_DESIGN_BYTES,
    MAX_FILE_BYTES
} from "../../../src/backend/features/aster/contract.ts";
import type { PageMesh } from "../../../fs/src/cli/page-mesh.ts";
import { PartsError } from "../library.ts";
import { packBuilt, type PublishedMesh } from "./built.ts";
import { type Assembly, drawnOf, type Model } from "./load.ts";
import { packMeshes } from "./mesh-pack.ts";
import type { AssemblyScene } from "./scene.ts";
import { massOf } from "./scene-mass.ts";

/** How much text a pack's meshes are before another is started: about half a megabyte once it's sent. */
const PACK_LENGTH = 4_000_000;

const MOST_PACKS = 250;

/** Files by the hash of their bytes, as they're stored. */
export class StoredFiles {
    readonly byHash = new Map<string, Uint8Array<ArrayBuffer>>();

    /** Answers its hash. */
    add(bytes: Uint8Array): string {
        const zipped = new Uint8Array(gzipSync(bytes));
        return this.addAsIs(zipped);
    }

    addAsIs(bytes: Uint8Array): string {
        if (bytes.length > MAX_FILE_BYTES) throw tooLarge();
        const hash = createHash("sha256").update(bytes).digest("hex");
        this.byHash.set(hash, new Uint8Array(bytes));
        return hash;
    }

    addJson(value: unknown): string {
        return this.add(new TextEncoder().encode(JSON.stringify(value)));
    }

    checkSize(): void {
        const files = [...this.byHash.values()];
        const size = files.reduce((sum, { length }) => sum + length, 0);
        if (size > MAX_DESIGN_BYTES) throw tooLarge();
    }
}

export interface BuiltDocument {
    file: string;
    name: string;
    assembly: Assembly;
    scene: AssemblyScene;
    /** Its scene as it's published, where nothing in it has changed. */
    published?: string;
}

interface StoredRobot {
    /** Each document's scene, in order. */
    scenes: string[];
    packs: string[];
    /** Its built parts' packs. */
    built: string[];
    /** Remembers what's stored, so that the next version sends only what's new. Call it once this one is saved. */
    keep: () => void;
}

/** Stores what's drawn of a robot, and its parts as they were built, but for what the `published` version already has. */
export function storeRobot(
    documents: readonly BuiltDocument[],
    files: StoredFiles,
    published: { packs: readonly string[]; built: readonly string[] } = {
        packs: [],
        built: []
    }
): StoredRobot {
    // Each edit adds a pack, so they're all made again before a page has to read too many
    const isScattered = published.packs.length >= MOST_PACKS;
    const before: typeof published = isScattered
        ? { packs: [], built: [] }
        : published;
    const models = modelsOf(documents);
    const places = new Map<PageMesh, PublishedMesh>();
    for (const model of models) {
        const { page, published } = drawnOf(model);
        if (published && before.packs.includes(published.pack)) {
            places.set(page, published);
        }
    }
    const isAsPublished = ({ assembly, published }: BuiltDocument) =>
        published !== undefined &&
        assembly.models.every((model) => places.has(drawnOf(model).page));
    const kept = documents.map((each) =>
        isAsPublished(each) ? each.published : undefined
    );
    const drawn = documents.flatMap((each, i) => (kept[i] ? [] : [each.scene]));
    const added = packsOf(drawn, places).map((meshes) => {
        const pack = files.add(packMeshes(meshes));
        meshes.forEach((mesh, at) => places.set(mesh, { pack, at }));
        return pack;
    });
    const used = new Set([...places.values()].map(({ pack }) => pack));
    const packs = [...before.packs.filter((each) => used.has(each)), ...added];

    const isBuilt = ({ drawn }: Model) =>
        drawn?.builtIn !== undefined &&
        before.built.includes(drawn.builtIn) &&
        places.get(drawn.page) === drawn.published;
    const fresh = models.filter((model) => !isBuilt(model));
    const builtIn =
        fresh.length > 0
            ? files.add(
                  packBuilt(
                      fresh.map((model) => ({
                          model,
                          mesh: places.get(drawnOf(model).page)!
                      }))
                  )
              )
            : undefined;
    const builtBefore = new Set(
        models.filter(isBuilt).map(({ drawn }) => drawn!.builtIn)
    );
    return {
        scenes: documents.map(
            (each, i) =>
                kept[i] ?? files.addJson(withPacks(each.scene, places, packs))
        ),
        packs,
        built: [
            ...before.built.filter((each) => builtBefore.has(each)),
            ...(builtIn ? [builtIn] : [])
        ],
        keep: () => {
            for (const model of fresh) {
                const drawn = drawnOf(model);
                drawn.published = places.get(drawn.page);
                drawn.builtIn = builtIn;
            }
        }
    };
}

/** What a list of robots says of one. */
export function summaryOf(
    scene: AssemblyScene
): Pick<
    DesignManifest,
    "parts" | "mockups" | "massGrams" | "isMassPartial" | "units"
> {
    const { count, grams, isPartial } = massOf(scene);
    return {
        parts: count,
        mockups: scene.parts.filter(({ category }) => category === "mockup")
            .length,
        massGrams: grams,
        isMassPartial: isPartial,
        units: scene.units
    };
}

/** Everything built for some assemblies, once each. */
function modelsOf(documents: readonly BuiltDocument[]): Model[] {
    const models = new Map<string, Model>();
    for (const { assembly } of documents) {
        for (const model of assembly.models) models.set(model.key, model);
    }
    return [...models.values()];
}

/**
 * Shares out every mesh that isn't stored yet, once each, the largest first. A pack's are all drawn by the same scenes,
 * so that opening one reads nothing it doesn't draw.
 */
function packsOf(
    scenes: readonly AssemblyScene[],
    stored: ReadonlyMap<PageMesh, PublishedMesh>
): PageMesh[][] {
    const drawnIn = new Map<PageMesh, number[]>();
    scenes.forEach(({ models }, i) => {
        for (const mesh of new Set(models.map(({ mesh }) => mesh!))) {
            if (stored.has(mesh)) continue;
            drawnIn.set(mesh, [...(drawnIn.get(mesh) ?? []), i]);
        }
    });
    const packs: PageMesh[][] = [];
    const filling = new Map<string, { meshes: PageMesh[]; length: number }>();
    const largestFirst = [...drawnIn].sort(
        ([a], [b]) => lengthAcross(b) - lengthAcross(a)
    );
    for (const [mesh, drawing] of largestFirst) {
        const key = drawing.join();
        const length = JSON.stringify(mesh).length;
        const last = filling.get(key);
        if (last && last.length + length <= PACK_LENGTH) {
            last.meshes.push(mesh);
            last.length += length;
            continue;
        }
        const meshes = [mesh];
        packs.push(meshes);
        filling.set(key, { meshes, length });
    }
    return packs;
}

function lengthAcross({ bounds: [low, high] }: PageMesh): number {
    return Math.hypot(...high.map((value, i) => value - low[i]));
}

/** The scene with the meshes that are stored named by where. The rest stay in it. */
export function withPacks(
    scene: AssemblyScene,
    places: ReadonlyMap<PageMesh, PublishedMesh>,
    /** In the order to read them. */
    order: readonly string[]
): AssemblyScene {
    const used = new Set(
        scene.models.map(({ mesh }) => places.get(mesh!)?.pack)
    );
    const packs = order.filter((pack) => used.has(pack));
    return {
        ...scene,
        models: scene.models.map(({ mesh, ...model }) => {
            const place = places.get(mesh!);
            return place
                ? { ...model, packed: [packs.indexOf(place.pack), place.at] }
                : { ...model, mesh };
        }),
        packs
    };
}

function tooLarge(): PartsError {
    return new PartsError(
        `It's too large to publish: its files can be ${MAX_DESIGN_BYTES / 1e6} MB, compressed`
    );
}
