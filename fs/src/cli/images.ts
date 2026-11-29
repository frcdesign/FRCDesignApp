/**
 * Syncs the images in the code folder (SVGs and PNGs, for icons) with image tabs in the backend document.
 *
 * A Feature Studio imports an image tab like it imports another studio, then uses its `BLOB_DATA`:
 *
 *     RobotIcon::import(path : "233760ca14ddd2085de9c219", version : "f7c25b250b6b31d37d4e95ff");
 *     annotation { "Feature Type Name" : "Robot grid", "Icon" : RobotIcon::BLOB_DATA }
 *
 * To use a new image, import it by its path in the code folder instead (`RobotIcon::import(path :
 * "core/robotIcon.svg", version : "")`); `fs push` uploads it to a new tab, and replaces the path with the tab's
 * element id, as it does for studios.
 *
 * Images are tracked like studios (see workspace.ts): by element id, in fs-studios.json's "images", with what each
 * looked like when it was last synced in .fs-state.json, and with the same statuses.
 */

import * as git from "./git.ts";
import { type RemoteImage, imageType, safeFileName } from "./remote.ts";
import { StudioState, imageHash, retargetImports } from "./state.ts";
import { Status, type Targets, UsageError, type Workspace, listUntilFound } from "./workspace.ts";
import { isDir, mapLimit, mkdirs, readBytes, readText, rglob, writeBytes, writeText } from "../util/node-io.ts";
import { basename, dirname, join, relativeTo } from "../util/path.ts";
import { compareStrings, escapeRegExp } from "../util/text.ts";

export const MAX_WORKERS = 8;

/** An image, as it exists locally and/or in Onshape. */
export class Image {
    deletedInOnshape = false;
    /** The element id of its tab before the tab was deleted in Onshape, whose imports move to the tab `fs push` recreates. */
    oldElementId: string | null = null;
    remoteData: Uint8Array | null = null;
    /** The path it was synced with, if its file has been renamed or moved since */
    renamedFrom: string | null = null;
    /** Images are never released; this lets code shared with studios ask */
    released = false;
    /** False for images only in Onshape, which are placed beside their importers once those are pulled (see `pull`) */
    located = true;

    constructor(
        /** The local path relative to the code folder (using /), whether or not it exists. */
        public path: string,
        public file: string,
        public remote: RemoteImage | null,
        public saved: StudioState | null,
        public localData: Uint8Array | null,
        public status: Status
    ) {}

    get name(): string {
        return this.remote ? this.remote.name : basename(this.path);
    }
}

export function isImageTarget(target: string): boolean {
    return imageType(target) !== null;
}

export class Images {
    config;
    state;
    remote;
    instance;

    constructor(public workspace: Workspace) {
        this.config = workspace.config;
        this.state = workspace.state;
        this.remote = workspace.remote;
        this.instance = workspace.instance;
    }

    // Scanning

    /**
     * Loads and classifies every image (or just those in targets). Takes 1 call, plus downloading any which changed in
     * Onshape. Unless discover is set, the call is saved when there are no images (since pushing only needs the images
     * which exist locally or are tracked), so images only in Onshape aren't found.
     */
    async scan(targets: Targets | null = null, discover = true): Promise<Image[]> {
        if (!discover && !this.state.images.size && !this.localPaths().length) return [];
        let images = this.match(
            await listUntilFound(() => this.remote.listImages(this.instance), new Set(this.state.images.keys()))
        );
        if (targets !== null) {
            const selected = images.filter((image) => targeted(targets, image));
            for (const target of [...targets.paths, ...targets.names].sort()) {
                if (isImageTarget(target) && !images.some((image) => matches(target, image))) {
                    throw new UsageError(`No image matches "${target}".`);
                }
            }
            images = selected;
        }
        await mapLimit(images, MAX_WORKERS, (image) => this.classify(image));
        for (const image of images) {
            if (image.status === Status.IN_SYNC) this.record(image, image.localData!, image.remote!.microversionId);
        }
        return images.sort((a, b) => compareStrings(a.path, b.path));
    }

    /**
     * Pairs image tabs with local files, as `Workspace.matchStudios` does for studios: by the file recorded in
     * fs-studios.json, following it if it's moved (to a file with the contents last synced), or else by name.
     */
    private match(remoteImages: RemoteImage[]): Image[] {
        const saved = this.state.images;
        const remoteIds = new Set(remoteImages.map((remote) => remote.elementId));
        const codeDir = this.config.codeDir;
        const local = new Map(this.localPaths().map((path) => [path, readBytes(join(codeDir, path))]));
        // The files of images whose tabs were deleted in Onshape, and their old element ids. They stay recorded until
        // `push` recreates them, so their importers can be pointed at their new tabs.
        const deletedInOnshape = new Map<string, string>();
        for (const elementId of [...saved.keys()]) {
            if (remoteIds.has(elementId)) continue;
            const file = saved.get(elementId)!.file;
            if (local.has(file)) deletedInOnshape.set(file, elementId);
            else saved.delete(elementId); // Deleted on both sides
        }
        const images: Image[] = [];
        const claimed = new Set<string>();

        const add = (path: string, remote: RemoteImage | null, extra: Partial<Image> = {}): Image => {
            claimed.add(path);
            const image = new Image(
                path,
                join(codeDir, path),
                remote,
                remote ? (saved.get(remote.elementId) ?? null) : null,
                local.get(path) ?? null,
                Status.IN_SYNC
            );
            Object.assign(image, extra);
            images.push(image);
            return image;
        };

        const unmatched: RemoteImage[] = [];
        for (const remote of remoteImages) {
            const entry = saved.get(remote.elementId);
            if (entry && local.has(entry.file) && !claimed.has(entry.file)) add(entry.file, remote);
            else unmatched.push(remote);
        }

        const mapped = new Set([...saved.values()].map((entry) => entry.file));
        for (const path of deletedInOnshape.keys()) claimed.add(path);
        const byName = new Map<string, string[]>();
        for (const path of local.keys()) {
            if (claimed.has(path) || mapped.has(path)) continue;
            byName.set(basename(path), [...(byName.get(basename(path)) ?? []), path]);
        }
        for (const remote of unmatched) {
            const entry = saved.get(remote.elementId);
            if (entry) {
                // Moved locally: an untracked file holds the contents last synced
                const moved = [...local.keys()].filter(
                    (path) => !claimed.has(path) && !mapped.has(path) && imageHash(local.get(path)!) === entry.hash
                );
                if (moved.length === 1) {
                    add(moved[0]!, remote, { renamedFrom: entry.file });
                    entry.file = moved[0]!;
                } else add(entry.file, remote); // Deleted locally
                continue;
            }
            const candidates = (byName.get(fileNameFor(remote)) ?? []).filter((path) => !claimed.has(path));
            if (candidates.length === 1) add(candidates[0]!, remote);
            else add(this.place(remote, new Set([...local.keys(), ...claimed])), remote, { located: false });
        }

        for (const [path, elementId] of deletedInOnshape) add(path, null, { deletedInOnshape: true, oldElementId: elementId });
        for (const path of [...local.keys()].sort()) if (!claimed.has(path)) add(path, null);
        return images;
    }

    /** The images in the code folder, relative to it. */
    private localPaths(): string[] {
        const codeDir = this.config.codeDir;
        if (!isDir(codeDir)) return [];
        return rglob(codeDir, (name) => imageType(name) !== null)
            .map((path) => relativeTo(path, codeDir))
            .sort();
    }

    /** Where an image new to the repo is pulled to: beside the first file which imports it, or else at the top level. */
    private place(remote: RemoteImage, taken: Set<string>): string {
        const importers = this.workspace.importers(remote.elementId);
        const folder = importers.length ? dirname(importers[0]!) : ".";
        let path = join(folder, fileNameFor(remote));
        if (taken.has(path)) {
            const index = path.lastIndexOf(".");
            path = `${path.slice(0, index)} (${remote.elementId}).${path.slice(index + 1)}`;
        }
        return path;
    }

    private async classify(image: Image): Promise<void> {
        image.status = await this.computeStatus(image);
    }

    private async computeStatus(image: Image): Promise<Status> {
        const { remote, saved, localData: local } = image;
        if (remote === null) return image.deletedInOnshape ? Status.DELETED_IN_ONSHAPE : Status.LOCAL_ONLY;
        if (local === null) {
            if (!saved) return Status.REMOTE_ONLY;
            if (saved.microversionId !== remote.microversionId && imageHash(await this.fetch(image)) !== saved.hash) {
                return Status.DELETE_CONFLICT;
            }
            return Status.DELETED_LOCALLY;
        }
        const localHash = imageHash(local);
        let remoteHash: string;
        if (saved && saved.hash && saved.microversionId === remote.microversionId) {
            // Untouched in Onshape since it was last synced; no need to download it
            remoteHash = saved.hash;
        } else remoteHash = imageHash(await this.fetch(image));
        if (localHash === remoteHash) return Status.IN_SYNC;
        if ((saved && saved.hash === remoteHash) || this.history(image).has(remoteHash)) return Status.LOCAL_CHANGES;
        if (saved && saved.hash === localHash) return Status.REMOTE_CHANGES;
        return Status.CONFLICT;
    }

    private history(image: Image): Set<string> {
        if (!this.workspace.useGit) return new Set();
        return git.committedImageHashes(this.config.root, image.file);
    }

    /** Returns (and caches) the image's file in Onshape. */
    async fetch(image: Image): Promise<Uint8Array> {
        if (image.remoteData === null) image.remoteData = await this.remote.downloadImage(this.instance, image.remote!.elementId);
        return image.remoteData;
    }

    private record(image: Image, data: Uint8Array, microversionId: string): void {
        this.state.images.set(image.remote!.elementId, new StudioState(image.path, imageHash(data), microversionId));
    }

    // Actions

    /**
     * Uploads images to their tabs, creating any which don't exist yet (at the top level of the document, named after
     * their files). Returns the (element id, version) importers of each pushed image should now import, by the
     * element id they import: its old one, for images whose tabs were deleted in Onshape.
     */
    async push(images: Image[]): Promise<Map<string, [string, string]>> {
        await mapLimit(images, MAX_WORKERS, async (image) => {
            if (image.remote === null) {
                image.remote = await this.remote.uploadImage(this.instance, basename(image.path), image.localData!);
            } else {
                image.remote = await this.remote.updateImage(
                    this.instance,
                    image.remote.elementId,
                    image.remote.name,
                    image.localData!
                );
            }
        });
        // The microversions uploads leave them at, to import
        const current = new Map((await this.remote.listImages(this.instance)).map((remote) => [remote.elementId, remote]));
        const imports = new Map<string, [string, string]>();
        for (const image of images) {
            image.remote = current.get(image.remote!.elementId) ?? image.remote;
            this.record(image, image.localData!, image.remote!.microversionId);
            imports.set(image.oldElementId ?? image.remote!.elementId, [image.remote!.elementId, image.remote!.microversionId]);
            if (image.oldElementId) this.state.images.delete(image.oldElementId);
        }
        return imports;
    }

    /**
     * Writes the Onshape files of images to their local files. Pull studios first, so images new to the repo are
     * placed beside the studios which import them.
     */
    async pull(images: Image[]): Promise<void> {
        await mapLimit(images, MAX_WORKERS, (image) => this.fetch(image));
        const taken = new Set(this.localPaths());
        for (const image of images) {
            if (!image.located) {
                image.path = this.place(image.remote!, taken);
                image.file = join(this.config.codeDir, image.path);
                image.located = true;
            }
            taken.add(image.path);
        }
        for (const image of images) {
            mkdirs(dirname(image.file));
            writeBytes(image.file, image.remoteData!);
            image.localData = image.remoteData;
            this.record(image, image.remoteData!, image.remote!.microversionId);
        }
    }

    /** Deletes the tabs of images whose files were deleted locally. */
    async delete(images: Image[]): Promise<void> {
        await mapLimit(images, MAX_WORKERS, (image) => this.remote.delete(this.instance, image.remote!.elementId));
        for (const image of images) this.state.images.delete(image.remote!.elementId);
    }

    /** The (element id, version) of each synced image, by its path, to resolve imports by path. */
    targets(): Map<string, [string, string]> {
        return new Map([...this.state.images].map(([elementId, entry]) => [entry.file, [elementId, entry.microversionId]]));
    }

    /**
     * Points the imports of images in local files at the (element id, version) in imports, by the element id they
     * import (see `push`). Makes no API calls. Returns the files changed, relative to the code folder.
     */
    retarget(imports: Map<string, [string, string]>): string[] {
        if (!imports.size) return [];
        const pattern = new RegExp([...imports.keys()].map((elementId) => escapeRegExp(`"${elementId}"`)).join("|"));
        const changed: string[] = [];
        const codeDir = this.config.codeDir;
        for (const path of rglob(codeDir, (name) => name.endsWith(".fs"))) {
            const code = readText(path);
            if (!pattern.test(code)) continue;
            const updated = retargetImports(code, imports);
            if (updated !== code) {
                writeText(path, updated);
                changed.push(relativeTo(path, codeDir));
            }
        }
        return changed;
    }
}

/** The local file name used for an image tab: its name, with an extension for its type if it has none. */
export function fileNameFor(remote: RemoteImage): string {
    const name = safeFileName(remote.name);
    return imageType(name) ? name : name + remote.extension;
}

function matches(target: string, image: Image): boolean {
    return [image.path, image.name, basename(image.path)].includes(target);
}

function targeted(targets: Targets, image: Image): boolean {
    if ([...targets.folders].some((folder) => folder === "" || image.path.startsWith(folder + "/"))) return true;
    return [...targets.paths, ...targets.names].some((target) => matches(target, image));
}
