/**
 * Compares the local .fs files with the Feature Studios in the backend document.
 *
 * Every Feature Studio is classified into a Status by `compare`, from Onshape's copy (O), the local file (L), the file
 * at the branch's merge-base with the main branch (B, see `Baseline`), and O's push record (see push-record.ts).
 * .fs-cache.json only saves downloading O; it decides nothing.
 *
 * Studios are tracked by element id, so the local folder structure is the source of truth: files can be renamed and
 * moved freely, and Onshape's folders are ignored, except when a studio is first pulled into the repo, where it's
 * placed in the matching folder.
 *
 * Git holds imports of other tabs by path, with no version. Onshape holds them by element id and version. Pushing
 * resolves each path to its tab and that tab's current version, only in what it sends; pulling turns element ids back
 * into paths. Comparisons see both as paths and ignore versions (see `contentHash`).
 */

import * as git from "./git.ts";
import { type Baseline, baseline } from "./branches.ts";
import type { Config, Document } from "./config.ts";
import { type PushRecord, splitRecord, withRecord } from "./push-record.ts";
import { mostSimilar } from "./renames.ts";
import { type Remote, type RemoteStudio, fileNameFor, imageType, isLocal, relativePathFor } from "./remote.ts";
import {
    State,
    StudioState,
    applyImportVersions,
    contentHash,
    importVersions,
    loadStudioFiles,
    pathImports,
    resolvePathImports,
    retargetImports,
    studioFiles,
    toPathImports
} from "./state.ts";
import { ApiError } from "../onshape-api/api.ts";
import type { InstancePath } from "../onshape-api/paths.ts";
import { isDir, isFile, mapLimit, mkdirs, readText, resolve, rglob, writeText } from "../util/node-io.ts";
import { basename, dirname, extname, isInside, join, relativeTo } from "../util/path.ts";
import { compareStrings, escapeRegExp, removeSuffix } from "../util/text.ts";

export const MAX_WORKERS = 8;

export const Status = {
    IN_SYNC: "in sync",
    LOCAL_CHANGES: "modified locally",
    LOCAL_ONLY: "new locally",
    REMOTE_CHANGES: "changed in Onshape",
    REMOTE_ONLY: "only in Onshape",
    CONFLICT: "changed locally and in Onshape",
    DELETED_LOCALLY: "deleted locally",
    DELETE_CONFLICT: "deleted locally, changed in Onshape",
    DELETED_IN_ONSHAPE: "deleted in Onshape"
} as const;
export type Status = (typeof Status)[keyof typeof Status];

export const HINTS: Partial<Record<Status, string>> = {
    [Status.LOCAL_CHANGES]: "fs push",
    [Status.LOCAL_ONLY]: "fs push creates it in Onshape",
    [Status.REMOTE_CHANGES]: "fs pull",
    [Status.REMOTE_ONLY]: "fs pull",
    [Status.CONFLICT]: "fs diff, then fs pull --force or fs push --force",
    [Status.DELETED_LOCALLY]: "fs push deletes the tab, or fs pull --force restores it",
    [Status.DELETE_CONFLICT]: "fs push --force deletes the tab, or fs pull --force restores it",
    [Status.DELETED_IN_ONSHAPE]: "fs push recreates it, or delete the file"
};

export const PUSHABLE: Status[] = [Status.LOCAL_CHANGES, Status.LOCAL_ONLY, Status.DELETED_IN_ONSHAPE];
export const PULLABLE: Status[] = [Status.REMOTE_CHANGES, Status.REMOTE_ONLY];

export class UsageError extends Error {}

export interface Comparison {
    status: Status;
    /** Why it's a conflict: "edited in Onshape", or the branch it was last pushed from. */
    reason: string | null;
}

/**
 * How a file compares with its tab, from content hashes: local (L), remote (O, without its push record), base (B, or
 * null without one) and O's push record. A file the branch didn't change (L equals B) only changed in Onshape. One it
 * did may overwrite O when O is the branch's own last push, or what the branch started from; anything else is a
 * conflict.
 */
export function compare(local: string, remote: string, base: string | null, record: PushRecord | null, branch: string): Comparison {
    if (local === remote) return { status: Status.IN_SYNC, reason: null };
    if (base === local) return { status: Status.REMOTE_CHANGES, reason: null };
    return overwritable(remote, base, record, branch, Status.LOCAL_CHANGES, Status.CONFLICT);
}

/** As `compare`'s last step, for a file the branch changed: `pushable` if it may overwrite O, else `conflict`. */
export function overwritable(
    remote: string,
    base: string | null,
    record: PushRecord | null,
    branch: string,
    pushable: Status,
    conflict: Status
): Comparison {
    const recorded = record !== null && record.hash === remote;
    if ((recorded && record.branch === branch) || remote === base) return { status: pushable, reason: null };
    return { status: conflict, reason: recorded ? `last pushed from branch ${record.branch}` : "edited in Onshape" };
}

/** A Feature Studio, as it exists locally and/or in Onshape. */
export class Studio {
    /** Same-document import versions which Onshape changed and the local file doesn't have yet, by element id. */
    importUpdates = new Map<string, string>();
    /** Onshape's copy, without its push record. */
    remoteCode: string | null = null;
    remoteRecord: PushRecord | null = null;
    status: Status = Status.IN_SYNC;
    /** Why it's a conflict (see `Comparison`). */
    reason: string | null = null;
    /** The path it was synced with, if its file has been renamed or moved since */
    renamedFrom: string | null = null;
    /** Whether it's released (see `loadReleased`) */
    released = false;
    /**
     * False if the branch didn't change it, so it wasn't downloaded to see how Onshape's differs (see `scan`): its
     * status says IN_SYNC, but it may have changes in Onshape
     */
    checked = true;

    constructor(
        /** The local path relative to the code folder (using /), whether or not it exists. */
        public path: string,
        /** The absolute local path. */
        public file: string,
        public remote: RemoteStudio | null,
        public saved: StudioState | null,
        public localCode: string | null,
        public deletedInOnshape = false,
        /** False for studios only in Onshape whose folder hasn't been looked up yet. */
        public located = true
    ) {}

    get name(): string {
        return this.remote ? this.remote.name : basename(this.path);
    }
}

/** The studios a command operates on: files or folders inside the code folder, or studio names. */
export class Targets {
    constructor(
        public paths = new Set<string>(),
        public folders = new Set<string>(),
        public names = new Set<string>()
    ) {}

    matches(target: string, studio: Studio): boolean {
        if (this.folders.has(target)) return target === "" || studio.path.startsWith(target + "/");
        if (this.paths.has(target)) return target === studio.path;
        const name = studio.name;
        // A released studio's tab keeps its name when its file is renamed
        const file = basename(studio.path);
        return [name, removeSuffix(name, ".fs"), fileNameFor(name), file, removeSuffix(file, ".fs")].includes(target);
    }

    all(): Set<string> {
        return new Set([...this.paths, ...this.folders, ...this.names]);
    }
}

export class Workspace {
    instance: InstancePath;
    private remotes = new Map<string, Remote>();
    private instances = new Map<string, InstancePath>();
    listedMicroversions = new Map<string, string>();
    /** Every tab, as of the last listing */
    listedStudios: RemoteStudio[] = [];
    private branchBaseline: Baseline | null = null;

    /**
     * @param remote Reaches the backend document, and every other document reached the same way.
     * @param connect Makes a remote reaching a document another way (with its own keys, or on another domain); null
     *   to reach every document with `remote`, as tests do.
     */
    constructor(
        public config: Config,
        public state: State,
        public remote: Remote,
        public useGit = true,
        private connect: ((document: Document) => Remote) | null = null
    ) {
        this.instance = config.backend;
    }

    /** What reaches a document: the backend's remote, unless it's reached another way. */
    remoteFor(document: Document): Remote {
        const backend = this.config.backendDocument;
        if (this.connect === null || (document.keys === backend.keys && document.baseUrl === backend.baseUrl)) {
            return this.remote;
        }
        const way = JSON.stringify([document.keys, document.baseUrl]);
        if (!this.remotes.has(way)) this.remotes.set(way, this.connect(document));
        return this.remotes.get(way)!;
    }

    /** A document's workspace: the one its url names, else its default workspace (a call, once). */
    async instanceOf(document: Document): Promise<InstancePath> {
        if (document.instance !== null) return document.instance;
        if (!this.instances.has(document.name)) {
            this.instances.set(document.name, await this.remoteFor(document).defaultWorkspace(document.documentId));
        }
        return this.instances.get(document.name)!;
    }

    /**
     * Resolves command line arguments into Targets, or null for everything. Arguments may be .fs files, images, or
     * folders inside the code folder, or Feature Studio or image names.
     */
    resolveTargets(args: Iterable<string>): Targets | null {
        const list = [...args];
        if (!list.length) return null;
        const targets = new Targets();
        const codeDir = resolve(this.config.codeDir);
        for (const arg of list) {
            const path = resolve(arg);
            const inside = path === codeDir || isInside(codeDir, path);
            if (inside && (isDir(path) || (extname(path) !== ".fs" && !imageType(basename(path))))) {
                const relative = relativeTo(path, codeDir);
                targets.folders.add(relative === "." ? "" : relative);
            } else if (inside && isLocal(basename(path))) {
                throw new UsageError(`"${arg}" is a local file: it stays in the repo, and isn't synced.`);
            } else if (inside) targets.paths.add(relativeTo(path, codeDir));
            else if (isFile(path) || isDir(path)) {
                throw new UsageError(`"${arg}" is outside ${relativeTo(this.config.codeDir, this.config.root)}/.`);
            } else targets.names.add(arg);
        }
        return targets;
    }

    /** The branch, and what it changed since its merge-base; read from git once. */
    get baseline(): Baseline {
        this.branchBaseline ??= this.useGit
            ? baseline(this.config)
            : { branch: "HEAD", everything: true, changed: new Set(), code: () => null, bytes: () => null };
        return this.branchBaseline;
    }

    // Scanning

    /**
     * Loads and classifies every studio (or just those in targets).
     *
     * Unless checkUnchanged is set, studios the branch didn't change (see `Baseline`) aren't downloaded, and are left
     * unchecked (see `Studio.checked`). A push sends only what its branch changed, so this saves a call for nearly
     * every studio.
     */
    async scan(targets: Targets | null = null, checkUnchanged = true): Promise<Studio[]> {
        const studios = await this.match(targets);
        const { everything, changed } = this.baseline;
        await mapLimit(studios, MAX_WORKERS, async (studio) => {
            if (!checkUnchanged && !everything && studio.remote && studio.localCode !== null && !changed.has(studio.path)) {
                studio.status = Status.IN_SYNC;
                studio.checked = false;
            } else await this.classify(studio);
        });
        for (const studio of studios) {
            // Studios with import updates are recorded once the updates are applied, so they're checked again until then
            if (studio.status === Status.IN_SYNC && studio.checked && !studio.importUpdates.size) {
                this.record(studio, studio.localCode!, studio.remote!.microversionId);
            }
        }
        return studios;
    }

    /** The file each synced tab (studio or image) is synced with, by element id, to read imports by path. */
    importPaths(): Map<string, string> {
        return new Map([...this.state.images, ...this.state.studios].map(([elementId, entry]) => [elementId, entry.file]));
    }

    /** Pairs every tab with its file (or just those in targets), without classifying them: usually 1 call. */
    async match(targets: Targets | null = null): Promise<Studio[]> {
        const remoteStudios = (this.listedStudios = await this.listStudios());
        // Every studio's microversion before anything is pushed (see pushStudios)
        this.listedMicroversions = new Map(remoteStudios.map((remote) => [remote.elementId, remote.microversionId]));
        let studios = await this.matchStudios(remoteStudios);
        if (targets !== null) {
            const selected: Studio[] = [];
            for (const target of [...targets.all()].sort()) {
                const matched = studios.filter((studio) => targets.matches(target, studio));
                if (!matched.length && !targets.folders.has(target) && !imageType(target)) {
                    // Images are matched by `Images.scan`
                    throw new UsageError(`No FeatureScript matches "${target}".`);
                }
                for (const studio of matched) if (!selected.includes(studio)) selected.push(studio);
            }
            studios = selected;
        }
        return studios.sort((a, b) => compareStrings(a.path, b.path));
    }

    /**
     * Lists the tabs, making sure tracked ones missing from the listing were really deleted.
     *
     * Onshape's listing can lag behind tabs just created, so missing tabs are listed again (anonymously, so for
     * free), then fetched: a 404 confirms the deletion, and a tab which is still there stops the command rather
     * than recreating it.
     */
    private async listStudios(): Promise<RemoteStudio[]> {
        const remoteStudios = await listUntilFound(() => this.remote.listStudios(this.instance), new Set(this.state.studios.keys()));
        const listed = new Set(remoteStudios.map((remote) => remote.elementId));
        for (const [elementId, entry] of this.state.studios) {
            if (listed.has(elementId) || this.state.released.has(elementId)) continue;
            try {
                await this.remote.pull(this.instance, elementId);
            } catch (error) {
                if (error instanceof ApiError && error.statusCode === 404) continue;
                throw error;
            }
            throw new UsageError(
                `Onshape's list of tabs is missing the tab of ${entry.file} (${elementId}), but the tab is still ` +
                    "there; try again in a minute."
            );
        }
        return remoteStudios;
    }

    /**
     * Pairs Feature Studios with local files. Synced studios keep the file recorded in the state, following it if
     * it's moved or renamed locally. Otherwise (e.g. on a fresh clone) a studio is paired with the one local file of
     * the same name.
     */
    private async matchStudios(remoteStudios: RemoteStudio[]): Promise<Studio[]> {
        const saved = this.state.studios;
        const remoteIds = new Set(remoteStudios.map((remote) => remote.elementId));
        const deletedInOnshape = new Set<string>();
        // Released studios deleted in Onshape stay recorded, so they aren't recreated as new tabs (see `loadReleased`)
        const releasedDeleted = new Set<string>();
        for (const elementId of [...saved.keys()]) {
            if (remoteIds.has(elementId)) continue;
            const file = saved.get(elementId)!.file;
            if (this.state.released.has(elementId)) {
                releasedDeleted.add(file);
                deletedInOnshape.add(file);
            } else {
                saved.delete(elementId);
                deletedInOnshape.add(file);
            }
        }

        const codeDir = this.config.codeDir;
        const local = new Map<string, string>();
        if (isDir(codeDir)) {
            for (const path of rglob(codeDir, (name) => name.endsWith(".fs") && !isLocal(name))) {
                local.set(relativeTo(path, codeDir), path);
            }
        }
        const studios: Studio[] = [];
        const claimed = new Set<string>();

        const add = (path: string, remote: RemoteStudio | null, located = true): void => {
            claimed.add(path);
            const entry = remote ? (saved.get(remote.elementId) ?? null) : null;
            const studio = new Studio(
                path,
                join(codeDir, path),
                remote,
                entry,
                readFile(local.get(path)),
                remote === null && deletedInOnshape.has(path),
                located
            );
            studio.released = remote ? this.state.released.has(remote.elementId) : releasedDeleted.has(path);
            studios.push(studio);
        };

        const unmatched: RemoteStudio[] = [];
        // Not candidates for other studios
        for (const path of releasedDeleted) claimed.add(path);
        for (const remote of remoteStudios) {
            const entry = saved.get(remote.elementId);
            if (entry && local.has(entry.file) && !claimed.has(entry.file)) add(entry.file, remote);
            else unmatched.push(remote);
        }

        // Files synced with other studios aren't candidates for renamed ones
        const mapped = new Set([...saved.values()].map((entry) => entry.file));
        const byName = new Map<string, string[]>();
        for (const path of local.keys()) {
            if (claimed.has(path)) continue;
            const name = basename(path);
            byName.set(name, [...(byName.get(name) ?? []), path]);
        }
        const wanted = new Map<string, number>();
        for (const remote of unmatched) {
            const name = fileNameFor(remote.name);
            wanted.set(name, (wanted.get(name) ?? 0) + 1);
        }
        for (const remote of unmatched) {
            const name = fileNameFor(remote.name);
            let candidates = byName.get(name) ?? [];
            const entry = saved.get(remote.elementId);
            let remoteCode: string | null = null;
            let remoteRecord: PushRecord | null = null;
            if (entry && !(candidates.length === 1 && wanted.get(name) === 1)) {
                // Renamed locally: an untracked file still holds the last synced contents
                const unclaimed = [...local.keys()].filter((path) => !claimed.has(path) && !mapped.has(path));
                const paths = this.importPaths();
                candidates = unclaimed.filter((path) => contentHash(readFile(local.get(path)) ?? "", paths) === entry.hash);
                if (candidates.length !== 1 && unclaimed.length) {
                    // Renamed and edited: the new file most like what it was
                    let previous = this.committed(entry.file);
                    if (previous === null) {
                        ({ code: remoteCode, record: remoteRecord } = splitRecord(await this.remote.pull(this.instance, remote.elementId)));
                        previous = remoteCode;
                    }
                    const similar = mostSimilar(
                        previous,
                        new Map(unclaimed.map((path) => [path, readFile(local.get(path)) ?? ""]))
                    );
                    candidates = similar ? [similar] : [];
                }
            }
            if (candidates.length === 1 && (entry || wanted.get(name) === 1)) {
                add(candidates[0]!, remote);
                const studio = studios[studios.length - 1]!;
                studio.remoteCode = remoteCode;
                studio.remoteRecord = remoteRecord;
                if (entry && entry.file !== candidates[0]) {
                    // Moved or renamed locally
                    studio.renamedFrom = entry.file;
                    entry.file = candidates[0]!;
                }
            } else if (entry) add(entry.file, remote); // Deleted locally
            else add(relativePathFor(remote.name), remote, false); // Placed in its Onshape folder when it's pulled
        }

        for (const path of [...local.keys()].sort()) {
            if (!claimed.has(path) || releasedDeleted.has(path)) add(path, null);
        }
        return studios;
    }

    private async classify(studio: Studio): Promise<void> {
        const { status, reason } = await this.computeStatus(studio);
        studio.status = status;
        studio.reason = reason;
        studio.checked = true;
    }

    /** Classifies an unchecked studio (see `scan`), recording it if it's in sync. Takes at most 1 call. */
    async check(studio: Studio): Promise<void> {
        if (studio.checked) return;
        await this.classify(studio);
        if (studio.status === Status.IN_SYNC && !studio.importUpdates.size) {
            this.record(studio, studio.localCode!, studio.remote!.microversionId);
        }
    }

    private async computeStatus(studio: Studio): Promise<Comparison> {
        const { remote, saved, localCode: local } = studio;
        const paths = this.importPaths();
        const only = (status: Status): Comparison => ({ status, reason: null });
        if (remote === null) return only(studio.deletedInOnshape ? Status.DELETED_IN_ONSHAPE : Status.LOCAL_ONLY);
        if (local === null && !saved) return only(Status.REMOTE_ONLY);
        const [remoteHash, record] = await this.remoteHash(studio);
        const { branch } = this.baseline;
        const baseCode = this.baseline.code(studio.renamedFrom ?? studio.path);
        const baseHash = baseCode === null ? null : contentHash(baseCode, paths);
        if (local === null) {
            return overwritable(remoteHash, baseHash, record, branch, Status.DELETED_LOCALLY, Status.DELETE_CONFLICT);
        }

        if (studio.remoteCode !== null) {
            const localVersions = importVersions(local);
            studio.importUpdates = new Map(
                [...importVersions(studio.remoteCode)].filter(
                    ([elementId, version]) => (localVersions.get(elementId) ?? version) !== version
                )
            );
        }
        return compare(contentHash(local, paths), remoteHash, baseHash, record, branch);
    }

    /**
     * Onshape's content hash and push record: from the cache while its microversion hasn't changed, else downloaded.
     * Only studios in sync are cached (see `scan`), so one with import versions still to apply is downloaded again.
     */
    private async remoteHash(studio: Studio): Promise<[string, PushRecord | null]> {
        const { remote, saved } = studio;
        if (saved && saved.hash && saved.microversionId === remote!.microversionId) return [saved.hash, saved.record];
        return [contentHash(await this.fetch(studio), this.importPaths()), studio.remoteRecord];
    }

    /** The last committed contents of a file in the code folder, if it's been committed. */
    private committed(path: string): string | null {
        if (!this.useGit) return null;
        return git.committedContents(this.config.root, join(this.config.codeDir, path));
    }

    /** Returns (and caches) the studio's contents in Onshape, without its push record. */
    async fetch(studio: Studio): Promise<string> {
        if (studio.remoteCode === null) {
            const { code, record } = splitRecord(await this.remote.pull(this.instance, studio.remote!.elementId));
            studio.remoteCode = code;
            studio.remoteRecord = record;
        }
        return studio.remoteCode;
    }

    /** Records the studio's file, and caches Onshape's copy as `code`, with its record, at microversionId. */
    private record(studio: Studio, code: string, microversionId: string, record?: PushRecord | null): void {
        const elementId = studio.remote!.elementId;
        record ??= studio.remoteCode !== null ? studio.remoteRecord : (this.state.studios.get(elementId)?.record ?? null);
        const hash = contentHash(code, this.importPaths());
        this.state.studios.set(elementId, new StudioState(studio.path, hash, microversionId, record));
    }

    // Actions

    /** Writes import versions Onshape changed into local files. Makes no API calls. Returns the studios updated. */
    applyImportUpdates(studios: Studio[]): Studio[] {
        const updated: Studio[] = [];
        for (const studio of studios) {
            if (!studio.importUpdates.size || studio.localCode === null) continue;
            if (studio.status !== Status.IN_SYNC && studio.status !== Status.LOCAL_CHANGES) continue;
            const code = applyImportVersions(studio.localCode, studio.importUpdates);
            writeText(studio.file, code);
            studio.localCode = code;
            studio.importUpdates = new Map();
            if (studio.status === Status.IN_SYNC) this.record(studio, code, studio.remote!.microversionId);
            updated.push(studio);
        }
        return updated;
    }

    /**
     * Checks that the imports by path in studios (about to be pushed) can be resolved: a path must be a file in the
     * code folder which is in Onshape, or is being pushed too (like images, the paths being pushed). No API calls.
     */
    pathImportProblems(studios: Studio[], images: Iterable<string> = []): string[] {
        const synced = new Set([...this.state.studios.values(), ...this.state.images.values()].map((entry) => entry.file));
        const pushing = new Set([...studios.map((studio) => studio.path), ...images]);
        const problems: string[] = [];
        for (const studio of studios) {
            for (const path of pathImports(studio.localCode ?? "")) {
                if (!isFile(join(this.config.codeDir, path))) problems.push(`${studio.path} imports ${path}, which doesn't exist.`);
                else if (!synced.has(path) && !pushing.has(path)) {
                    problems.push(`${studio.path} imports ${path}, which isn't in Onshape yet; push it too.`);
                }
            }
        }
        return problems;
    }

    /**
     * The tabs fs-studios.json records for files about to get new ones: each old element id, and its file. Onshape's
     * copies import tabs by id, so a file importing one of these must be pushed with the new tab. Any command saves the
     * file without a tab deleted in Onshape, so its last commit is read too. Makes no API calls.
     */
    previousTabs(studios: Studio[]): Map<string, string> {
        const creating = new Set(studios.filter((studio) => studio.remote === null).map((studio) => studio.path));
        let files = loadStudioFiles(this.config.studiosPath);
        const committed = this.useGit ? git.committedContents(this.config.root, this.config.studiosPath) : null;
        if (committed) files = new Map([...studioFiles(JSON.parse(committed)), ...files]);
        return new Map([...files].filter(([, path]) => creating.has(path)));
    }

    /**
     * Files importing a tab about to be made again under a new id which aren't being pushed with it, so would keep
     * importing a tab that's gone. Makes no API calls.
     */
    staleImportProblems(studios: Studio[]): string[] {
        const pushing = new Set(studios.map((studio) => studio.path));
        const problems: string[] = [];
        for (const [elementId, path] of this.previousTabs(studios)) {
            for (const importer of this.importers(elementId, path)) {
                if (!pushing.has(importer)) {
                    problems.push(
                        `${importer} imports ${path} by its old tab (${elementId}), which this push makes again under a new id; ` +
                            `push ${importer} too.`
                    );
                }
            }
        }
        return problems;
    }

    /**
     * Pushes studios to Onshape, creating any which don't exist yet.
     *
     * New studios are created at the top level of the document, since the API can't place them in folders. What's sent
     * imports each path (see pathImportProblems) by its tab's element id and current version, as are imports of a
     * studio's old tab when it's made again (see staleImportProblems). Local files keep their imports by path.
     */
    async pushStudios(studios: Studio[]): Promise<void> {
        const previous = this.previousTabs(studios);
        await mapLimit(
            studios.filter((studio) => studio.remote === null),
            MAX_WORKERS,
            async (studio) => {
                studio.remote = await this.remote.create(this.instance, studio.name);
            }
        );
        const targets = new Map<string, [string, string]>();
        for (const [elementId, entry] of [...this.state.images, ...this.state.studios]) {
            targets.set(entry.file, [elementId, this.listedMicroversions.get(elementId) ?? entry.microversionId]);
        }
        for (const studio of studios) targets.set(studio.path, [studio.remote!.elementId, studio.remote!.microversionId]);
        const recreated = new Map<string, [string, string]>();
        for (const [elementId, path] of previous) {
            const target = targets.get(path)!;
            if (target[0] !== elementId) recreated.set(elementId, target);
        }

        const paths = this.importPaths();
        const records = new Map<string, PushRecord>(
            studios.map((studio) => [studio.path, { branch: this.baseline.branch, hash: contentHash(studio.localCode!, paths) }])
        );
        const codes = new Map(
            studios.map((studio) => [studio.path, retargetImports(resolvePathImports(studio.localCode!, targets), recreated)])
        );
        const pushedVersions = new Map<string, string>();

        const push = async (studio: Studio): Promise<void> => {
            const code = applyImportVersions(codes.get(studio.path)!, pushedVersions);
            await this.remote.push(this.instance, studio.remote!.elementId, withRecord(code, records.get(studio.path)!));
        };

        const pushedSoFar: Studio[] = [];
        for (const wave of importOrder(studios, codes)) {
            if (pushedSoFar.length) {
                // The new microversions of the tabs pushed so far, which their importers' imports name
                const listed = new Map(
                    (await this.remote.listStudios(this.instance)).map((remote) => [remote.elementId, remote.microversionId])
                );
                for (const studio of pushedSoFar) {
                    if (studio.remote) pushedVersions.set(studio.remote.elementId, listed.get(studio.remote.elementId)!);
                }
            }
            await mapLimit(wave, MAX_WORKERS, push);
            pushedSoFar.push(...wave);
        }

        // Pushing changes each studio's microversion; fetch the new ones so the next command knows Onshape hasn't
        // been modified since
        const settled = await listUntilSettled(() => this.remote.listStudios(this.instance));
        const current = new Map(settled.map((remote) => [remote.elementId, remote]));
        for (const studio of studios) {
            studio.remote = current.get(studio.remote!.elementId) ?? studio.remote;
            this.record(studio, studio.localCode!, studio.remote!.microversionId, records.get(studio.path)!);
        }

        // Onshape updates the versions of imports of the studios just pushed, which changes the microversions of the
        // studios importing them. Cached studios only changed for that reason (barring edits made during the push),
        // and the versions of imports aren't part of the content hash, so cache their new microversions
        const pushed = new Set(studios.filter((studio) => studio.remote).map((studio) => studio.remote!.elementId));
        for (const [elementId, entry] of this.state.studios) {
            const before = this.listedMicroversions.get(elementId);
            const after = current.get(elementId);
            if (pushed.has(elementId) || before === undefined || after === undefined) continue;
            if (entry.microversionId === before && before !== after.microversionId) entry.microversionId = after.microversionId;
        }
    }

    /** Deletes the tabs of studios whose files were deleted locally. */
    async deleteStudios(studios: Studio[]): Promise<void> {
        await mapLimit(studios, MAX_WORKERS, (studio) => this.remote.delete(this.instance, studio.remote!.elementId));
        for (const studio of studios) this.state.studios.delete(studio.remote!.elementId);
    }

    /**
     * The local files (relative to the code folder) which import a tab (a studio, or an image into a namespace), by
     * its element id or by its file's path. Makes no API calls.
     */
    importers(elementId: string, file = this.importPaths().get(elementId)): string[] {
        const targets = [elementId, ...(file === undefined ? [] : [file])].map(escapeRegExp).join("|");
        const pattern = new RegExp(`^\\s*(export\\s+)?(\\w+::)?import\\s*\\(\\s*path\\s*:\\s*"(${targets})"`, "m");
        const codeDir = this.config.codeDir;
        return rglob(codeDir, (name) => name.endsWith(".fs") && !isLocal(name))
            .filter((path) => pattern.test(readFile(path) ?? ""))
            .map((path) => relativeTo(path, codeDir))
            .sort();
    }

    /**
     * Rewrites local imports of tabs just pulled (element ids) as imports by path. A file which was in sync stays
     * recorded as in sync. Makes no API calls.
     */
    importByPath(elementIds: string[]): void {
        const paths = this.importPaths();
        const before = new Map([...paths].filter(([elementId]) => !elementIds.includes(elementId)));
        const files = new Set(elementIds.flatMap((elementId) => this.importers(elementId)));
        for (const file of files) {
            const path = join(this.config.codeDir, file);
            const code = readText(path);
            const updated = toPathImports(code, paths);
            if (updated === code) continue;
            writeText(path, updated);
            for (const entry of this.state.studios.values()) {
                if (entry.file === file && entry.hash === contentHash(code, before)) entry.hash = contentHash(updated, paths);
            }
        }
    }

    /** Writes the Onshape contents of studios to their local files, importing the tabs fs-studios.json has by path. */
    async pullStudios(studios: Studio[]): Promise<void> {
        await this.locate(studios.filter((studio) => !studio.located));
        await mapLimit(studios, MAX_WORKERS, (studio) => this.fetch(studio));
        // Recorded first, so they import each other by path
        for (const studio of studios) this.record(studio, studio.remoteCode!, studio.remote!.microversionId);
        const paths = this.importPaths();
        for (const studio of studios) {
            const code = toPathImports(studio.remoteCode!, paths);
            mkdirs(dirname(studio.file));
            writeText(studio.file, code);
            studio.localCode = code;
            studio.importUpdates = new Map();
            this.record(studio, code, studio.remote!.microversionId);
        }
    }

    /** Places studios new to the repo in the folders they're in in Onshape (an extra call, so only when pulled). */
    private async locate(studios: Studio[]): Promise<void> {
        if (!studios.length) return;
        let folders: Map<string, string[]>;
        try {
            folders = await this.remote.studioFolders(this.instance);
        } catch (error) {
            if (!(error instanceof ApiError)) throw error;
            console.log(
                `Warning: couldn't read the document's folders, so new files go in the top level folder (${error.message}).`
            );
            folders = new Map();
        }
        for (const studio of studios) {
            const path = relativePathFor(studio.remote!.name, folders.get(studio.remote!.elementId) ?? []);
            if (!isFile(join(this.config.codeDir, path)) && !isDir(join(this.config.codeDir, path))) {
                studio.path = path;
                studio.file = join(this.config.codeDir, path);
            }
            studio.located = true;
        }
    }
}

/** Delays before listing again, in seconds (tests set them to 0). */
export const RELIST_DELAYS: number[] = [2.0, 5.0];

/**
 * Lists tabs (studios or images), listing again after each of RELIST_DELAYS while tabs in tracked (element ids) are
 * missing, since Onshape's listing can lag behind tabs just created (see `Workspace.listStudios`).
 */
export async function listUntilFound<T extends { elementId: string }>(
    listTabs: () => Promise<T[]>,
    tracked: Set<string>
): Promise<T[]> {
    let tabs = await listTabs();
    for (const delay of RELIST_DELAYS) {
        const listed = new Set(tabs.map((tab) => tab.elementId));
        if ([...tracked].every((elementId) => listed.has(elementId))) break;
        await new Promise((resolve) => setTimeout(resolve, delay * 1000));
        tabs = await listTabs();
    }
    return tabs;
}

/**
 * Lists tabs until two listings agree, as those importing a tab just pushed may change after it (unverified), and one
 * that changes once it's recorded is downloaded by the next command. Listing is free, and a download isn't.
 */
async function listUntilSettled(listTabs: () => Promise<RemoteStudio[]>): Promise<RemoteStudio[]> {
    const versionsOf = (tabs: RemoteStudio[]): string =>
        tabs.map((tab) => tab.elementId + tab.microversionId).sort().join();
    let tabs = await listTabs();
    for (const delay of RELIST_DELAYS) {
        await new Promise((resolve) => setTimeout(resolve, delay * 1000));
        const before = versionsOf(tabs);
        tabs = await listTabs();
        if (versionsOf(tabs) === before) break;
    }
    return tabs;
}

/**
 * The FeatureScripts (paths in the code folder) sharing a file name, grouped by it. A new tab is paired with its file
 * by name, so each name must be one file's.
 */
export function duplicateFileNames(paths: Iterable<string>): string[][] {
    const byName = new Map<string, string[]>();
    for (const path of paths) byName.set(basename(path), [...(byName.get(basename(path)) ?? []), path]);
    return [...byName.values()].filter((group) => group.length > 1).map((group) => group.sort());
}

export function select<T extends { status: Status }>(studios: T[], ...statuses: Status[]): T[] {
    return studios.filter((studio) => statuses.includes(studio.status));
}

function readFile(path: string | undefined): string | null {
    if (path === undefined || !isFile(path)) return null;
    return readText(path);
}

// Updating the FeatureScript version

const VERSION_PATTERN = /version : "(\d{2,7})\.0"|FeatureScript (\d{2,7});/g;

/** Updates the FeatureScript version header and all std imports to stdVersion. */
export function updateStdVersion(code: string, stdVersion: string): string {
    return code.replace(VERSION_PATTERN, (match) => match.replace(/\d{2,7}/, stdVersion));
}

/** Applies transform to each local file. Returns the studios which changed. */
export function applyToFiles(studios: Studio[], transform: (code: string) => string): Studio[] {
    const changed: Studio[] = [];
    for (const studio of studios) {
        if (studio.localCode === null) continue;
        const code = transform(studio.localCode);
        if (code !== studio.localCode) {
            writeText(studio.file, code);
            studio.localCode = code;
            changed.push(studio);
        }
    }
    return changed;
}

/**
 * Studios to push in waves, each after the tabs it imports among them. Onshape rewrites an importer's import of a tab
 * pushed after it, so the local file falls behind; pushed after the tab, with its new version, it doesn't.
 */
export function importOrder(studios: Studio[], codes: Map<string, string>): Studio[][] {
    let waiting = [...studios];
    const waves: Studio[][] = [];
    while (waiting.length) {
        const pending = new Set(waiting.filter((studio) => studio.remote).map((studio) => studio.remote!.elementId));
        const wave = waiting.filter(
            (studio) =>
                ![...importVersions(codes.get(studio.path)!).keys()].some(
                    (elementId) => pending.has(elementId) && elementId !== studio.remote?.elementId
                )
        );
        if (!wave.length) {
            throw new UsageError("These FeatureScripts import each other: " + waiting.map((studio) => studio.path).join(", "));
        }
        waves.push(wave);
        waiting = waiting.filter((studio) => !wave.includes(studio));
    }
    return waves;
}


