/** Edits a hosted robot's parts where its files are at hand: in the browser, in a worker. */
import { join } from "node:path";
import type {
    DesignManifest,
    DesignSource
} from "../../../src/backend/features/aster/contract.ts";
import type { PartLibrary } from "../library.ts";
import { unpackBuilt } from "./built.ts";
import { check } from "./checks.ts";
import { editedFile, type PartEdit } from "./edit.ts";
import { drawnOf, Loader } from "./load.ts";
import {
    StoredFiles,
    storeRobot,
    summaryOf,
    withPacks
} from "./robot-files.ts";
import type { AssemblyScene } from "./scene.ts";
import { documentsOf, fileNamer, limitsOf, toScene } from "./to-scene.ts";

/** Where the robot's files are read from. */
interface Disk {
    write: (path: string, bytes: Uint8Array<ArrayBuffer>) => void;
}

/** One version of a robot, with the bytes of what the editor was never given. */
export interface OpenedRobot {
    version: number;
    manifest: DesignManifest;
    source: DesignSource;
    /** Unzipped, by hash. */
    files: ReadonlyMap<string, ArrayBuffer>;
}

/** An edit as the next version of its robot. */
export interface EditedRobot {
    base: number;
    manifest: DesignManifest;
    source: DesignSource;
    files: Map<string, Uint8Array<ArrayBuffer>>;
}

const ROOT = "/robot";

export class RobotEditor {
    private readonly loader: Loader;
    private readonly known = new Map<string, Uint8Array<ArrayBuffer>>();
    private readonly kept = new Set<string>();
    private robot: Omit<OpenedRobot, "files"> | undefined;
    /** Each document's in this version, once it's been asked for. */
    private readonly limits = new Map<string, AssemblyScene["limits"]>();
    /** What {@link saved} is waited for. */
    private pending: { keep: () => void; next: EditedRobot } | undefined;

    constructor(
        private readonly library: PartLibrary,
        private readonly disk: Disk,
        /** A folder with nothing else in it. */
        private readonly root = ROOT
    ) {
        this.loader = new Loader(library);
    }

    /** Moves to a version of the robot, keeping the parts it has built. */
    open({ version, manifest, source, files }: OpenedRobot): void {
        this.pending = undefined;
        this.limits.clear();
        this.robot = { version, manifest, source };
        for (const [hash, bytes] of files) {
            if (source.built?.includes(hash)) {
                if (this.kept.has(hash)) continue;
                this.loader.keep(unpackBuilt(bytes), hash);
                this.kept.add(hash);
            } else {
                this.known.set(hash, new Uint8Array(bytes));
            }
        }
        for (const [path, hash] of Object.entries(source.files)) {
            this.disk.write(this.pathOf(path), this.bytesOf(hash));
        }
    }

    /** Makes a part again as it is, so that what's slow only the first time is done before it's changed. */
    warm({ file, entry }: Pick<PartEdit, "file" | "entry">): void {
        this.loader.makeAgain(this.documentPath(file), entry);
    }

    /** A document as it is with some edits, whose parts that aren't published are drawn in it. */
    preview(edits: readonly PartEdit[], file: string): AssemblyScene {
        const { manifest } = this.opened();
        const path = this.documentPath(file);
        const limits = this.limitsIn(path);
        return this.withEdits(edits, () => {
            const assembly = this.loader.tryOut(path);
            const scene = toScene(assembly, fileNamer(this.top()), limits);
            const places = new Map(
                assembly.models.flatMap((model) => {
                    const { page, published } = drawnOf(model);
                    return published && manifest.packs?.includes(published.pack)
                        ? [[page, published] as const]
                        : [];
                })
            );
            return withPacks(scene, places, manifest.packs ?? []);
        });
    }

    /** A document's limits as it was opened: a part being changed hardly moves them, and they take longer than it does. */
    private limitsIn(path: string): AssemblyScene["limits"] {
        if (!this.limits.has(path)) {
            this.limits.set(path, limitsOf(this.loader.load(path)));
        }
        return this.limits.get(path);
    }

    /** The next version, which {@link saved} moves to once it's stored. */
    save(edit: PartEdit, now: Date): EditedRobot {
        const { version, manifest, source } = this.opened();
        return this.withEdits([edit], (texts) => {
            const text = texts.get(this.documentPath(edit.file))!;
            const files = new StoredFiles();
            const top = this.top();
            const edited = this.documentPath(edit.file);
            const whole = this.loader.load(top);
            const documents = documentsOf(whole, top).map(
                ({ file, name, path }, i) => {
                    const assembly = i === 0 ? whole : this.loader.load(path);
                    let scene: AssemblyScene | undefined;
                    return {
                        file,
                        name,
                        assembly,
                        // Only drawn for one that's changed
                        get scene() {
                            return (scene ??= toScene(
                                assembly,
                                fileNamer(top)
                            ));
                        },
                        published: assembly.paths.includes(edited)
                            ? undefined
                            : manifest.documents.find(
                                  (each) => each.file === file
                              )?.scene
                    };
                }
            );
            const { scenes, packs, built, keep } = storeRobot(
                documents,
                files,
                { packs: manifest.packs ?? [], built: source.built ?? [] }
            );
            const unchecked = documents.filter(
                ({ file, assembly: { paths } }) =>
                    paths.includes(edited) ||
                    manifest.checking?.files.includes(file)
            );
            const next: EditedRobot = {
                base: version,
                manifest: {
                    ...summaryOf(documents[0].scene),
                    documents: documents.map(({ file, name }, i) => ({
                        file,
                        name,
                        scene: scenes[i],
                        report: (
                            manifest.documents.find(
                                (each) => each.file === file
                            ) ?? manifest.documents[0]
                        ).report
                    })),
                    packs,
                    picture: manifest.picture,
                    checking: {
                        since: now.toISOString(),
                        files: unchecked.map(({ file }) => file)
                    }
                },
                source: {
                    ...source,
                    files: {
                        ...source.files,
                        [this.sourcePath(edited)]: files.add(text)
                    },
                    built
                },
                files: files.byHash
            };
            files.checkSize();
            this.known.set(next.source.files[this.sourcePath(edited)], text);
            this.pending = { keep, next };
            return next;
        });
    }

    /** The version just saved is this one. */
    saved(version: number): void {
        const { keep, next } = this.pending!;
        keep();
        next.source.built?.forEach((hash) => this.kept.add(hash));
        this.open({ ...next, version, files: new Map() });
    }

    /** The reports of the documents that haven't been checked, as files. */
    check(): { reports: Record<string, string>; files: EditedRobot["files"] } {
        const { manifest } = this.opened();
        const files = new StoredFiles();
        const reports = Object.fromEntries(
            (manifest.checking?.files ?? []).map((file) => [
                file,
                files.addJson(check(this.loader.load(this.documentPath(file))))
            ])
        );
        return { reports, files: files.byHash };
    }

    /** Checks what a file is in only to have what's found of its parts remembered, which makes the next check a quick one. */
    learn(file: string): void {
        const { manifest } = this.opened();
        const changed = this.documentPath(file);
        for (const document of manifest.documents) {
            const assembly = this.loader.load(this.documentPath(document.file));
            if (assembly.paths.includes(changed)) check(assembly);
        }
    }

    /** Which of a version's files it hasn't been given. */
    missing({ files, built = [] }: DesignSource): string[] {
        return [
            ...Object.values(files).filter((hash) => !this.known.has(hash)),
            ...built.filter((hash) => !this.kept.has(hash))
        ];
    }

    private withEdits<Value>(
        edits: readonly PartEdit[],
        make: (texts: ReadonlyMap<string, Uint8Array<ArrayBuffer>>) => Value
    ): Value {
        const { source } = this.opened();
        const savedText = (path: string) =>
            this.bytesOf(source.files[this.sourcePath(path)]);
        const texts = new Map<string, Uint8Array<ArrayBuffer>>();
        for (const edit of edits) {
            const path = this.documentPath(edit.file);
            const text = editedFile(
                new TextDecoder().decode(texts.get(path) ?? savedText(path)),
                path,
                edit,
                this.library,
                this.loader.operations
            );
            texts.set(path, new TextEncoder().encode(text));
        }
        try {
            texts.forEach((text, path) => this.disk.write(path, text));
            return make(texts);
        } finally {
            for (const path of texts.keys()) {
                this.disk.write(path, savedText(path));
            }
        }
    }

    private opened() {
        if (!this.robot) throw new Error("No robot is open");
        return this.robot;
    }

    private top(): string {
        return this.pathOf(this.opened().source.top);
    }

    /** A document's name is its path from the top one's folder. */
    private documentPath(file: string): string {
        return join(this.top(), "..", file);
    }

    private pathOf(sourcePath: string): string {
        return join(this.root, sourcePath);
    }

    private sourcePath(path: string): string {
        return path.slice(this.root.length + 1).replaceAll("\\", "/");
    }

    private bytesOf(hash: string): Uint8Array<ArrayBuffer> {
        const bytes = this.known.get(hash);
        if (!bytes) throw new Error(`File ${hash} wasn't sent`);
        return bytes;
    }
}
