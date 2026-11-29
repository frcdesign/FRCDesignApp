/**
 * `fs push SCRIPT... --to DOC`: pushes FeatureScripts, and every studio and image they import from the repo, to
 * another backend document in fs.toml's [documents] than the one synced with the repo, to try them out there.
 *
 * The target's tabs are matched with files by name (a studio's file name, like `robotFrame.fs`, or its stem), not by
 * fs-studios.json, which is the backend's: a tab of the same name is overwritten, and a missing one is created.
 * Imports are pointed at the target's tabs as each is pushed, in import order. Nothing local changes, nothing is
 * committed, and nothing in the target is deleted.
 *
 * A document with keys of its own (an Onshape Enterprise's) is reached with them, and every request is signed.
 * Otherwise anyone with its link must be able to open it (it's public or link-shared): with the usual keys, tabs are
 * listed with anonymous requests, which only work for those. See docs/featurescripts/fs-cli.md#pushing-to-another-backend.
 */

import type { Config, Document } from "./config.ts";
import { type Remote, type RemoteImage, type RemoteStudio, imageType, isLocal } from "./remote.ts";
import { importVersions, loadImageFiles, loadStudioFiles, pathImports, resolvePathImports, retargetImports } from "./state.ts";
import { MAX_WORKERS, UsageError } from "./workspace.ts";
import type { InstancePath } from "../onshape-api/paths.ts";
import { isFile, mapLimit, readBytes, readText, resolve } from "../util/node-io.ts";
import { basename, join, relativeTo, stem } from "../util/path.ts";

/** A file to push, and the target's tab of the same name, if it has one. */
export class Tab {
    constructor(
        public path: string,
        public file: string,
        public elementId: string | null = null
    ) {}

    get name(): string {
        return basename(this.path);
    }

    matches(tabName: string): boolean {
        return tabName === this.name || tabName === stem(this.path);
    }
}

export class PushToPlan {
    /** Images whose tabs in the target already hold the same file, so aren't uploaded */
    unchangedImages: Tab[] = [];

    constructor(
        public instance: InstancePath,
        public url: string,
        public documentName: string,
        /** In import order: each studio after the studios it imports */
        public studios: Tab[],
        public images: Tab[],
        /** Each studio's path -> the paths of the studios it imports */
        public imports: Map<string, string[]>,
        /** The backend element id each synced file is imported by (from fs-studios.json), by path */
        public backendIds: Map<string, string>
    ) {}
}

/**
 * Refuses a document reached with the usual keys which anyone with its link can't open (with an anonymous request,
 * so free); its name. One with keys of its own is reached with them, and every request signed, so isn't checked.
 */
export async function checkTarget(remote: Remote, target: Document): Promise<string> {
    if (target.keys !== null) return target.name;
    const document = await remote.sharedDocument(target.documentId);
    if (document === null) {
        throw new UsageError(
            `${target.name} is neither public nor link-shared, so \`fs push --to\` can't push to it with the usual ` +
                "keys: fs lists a document's tabs (and their microversions) with anonymous requests, which only work for " +
                "documents anyone with the link can open. Turn on link sharing in its Share dialog (or make it public), " +
                `or give it keys of its own ([documents.${target.name}] keys).`
        );
    }
    return document.name;
}

/**
 * The studios and images pushing scripts needs: each script, and every studio and image it imports from the repo (by
 * element id, through fs-studios.json, or by path), directly or not. Studios come in import order. No API calls.
 */
export function neededFiles(config: Config, scripts: string[]): [Tab[], Tab[], Map<string, string[]>] {
    const codeDir = config.codeDir;
    const studioFiles = loadStudioFiles(config.studiosPath);
    const imageFiles = loadImageFiles(config.studiosPath);
    const imports = new Map<string, string[]>();
    const images: string[] = [];
    const waiting = scripts.map((path) => relativeTo(resolve(path), resolve(codeDir)));
    while (waiting.length) {
        const path = waiting.shift()!;
        if (imports.has(path)) continue;
        const file = join(codeDir, path);
        if (!isFile(file)) throw new UsageError(`${path} doesn't exist.`);
        const code = readText(file);
        const imported: string[] = [];
        for (const elementId of importVersions(code).keys()) {
            if (imageFiles.has(elementId)) images.push(imageFiles.get(elementId)!);
            else if (studioFiles.has(elementId)) imported.push(studioFiles.get(elementId)!);
            else {
                throw new UsageError(
                    `${path} imports the tab ${elementId}, which no file here is synced with (see \`fs tabs\`).`
                );
            }
        }
        for (const importedPath of pathImports(code)) {
            if (!isFile(join(codeDir, importedPath))) throw new UsageError(`${path} imports ${importedPath}, which doesn't exist.`);
            (imageType(importedPath) ? images : imported).push(importedPath);
        }
        imports.set(path, imported);
        waiting.push(...imported);
    }
    for (const path of [...imports.keys(), ...images]) {
        if (isLocal(path)) throw new UsageError(`${path} is a local file, which isn't pushed.`);
    }
    const studios = importOrderOf(imports).map((path) => new Tab(path, join(codeDir, path)));
    const imageTabs = [...new Set(images)].map((path) => new Tab(path, join(codeDir, path)));
    const names = new Map<string, string>();
    for (const tab of [...studios, ...imageTabs]) {
        const key = tab.name.toLowerCase();
        if (!names.has(key)) names.set(key, tab.path);
        const other = names.get(key)!;
        if (other !== tab.path) throw new UsageError(`${other} and ${tab.path} would both be the tab ${tab.name}: rename one.`);
    }
    return [studios, imageTabs, imports];
}

function importOrderOf(imports: Map<string, string[]>): string[] {
    const ordered: string[] = [];
    const visiting: string[] = [];
    const visit = (path: string): void => {
        if (ordered.includes(path)) return;
        if (visiting.includes(path)) {
            const cycle = visiting.slice(visiting.indexOf(path));
            throw new UsageError("These FeatureScripts import each other: " + cycle.join(", "));
        }
        visiting.push(path);
        for (const imported of imports.get(path)!) visit(imported);
        visiting.pop();
        ordered.push(path);
    };
    for (const path of imports.keys()) visit(path);
    return ordered;
}

/**
 * Matches what pushing scripts needs with the target's tabs: `checkTarget`, then listings, and downloads of images
 * with tabs of the same names, to skip those already the same (anonymous, unless the target has keys of its own).
 */
export async function planPushTo(
    config: Config,
    remote: Remote,
    target: Document,
    instance: InstancePath,
    scripts: string[]
): Promise<PushToPlan> {
    const [studios, images, imports] = neededFiles(config, scripts);
    const name = await checkTarget(remote, target);
    const backendIds = new Map<string, string>();
    for (const [elementId, file] of [...loadImageFiles(config.studiosPath), ...loadStudioFiles(config.studiosPath)]) {
        backendIds.set(file, elementId);
    }
    const plan = new PushToPlan(instance, target.url, name, studios, images, imports, backendIds);
    match(studios, await remote.listStudios(instance));
    if (images.length) match(images, await remote.listImages(instance));
    for (const image of images) {
        if (image.elementId && equalBytes(await remote.downloadImage(instance, image.elementId), readBytes(image.file))) {
            plan.unchangedImages.push(image);
        }
    }
    return plan;
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
    return a.length === b.length && a.every((byte, index) => byte === b[index]);
}

function match(tabs: Tab[], remoteTabs: (RemoteStudio | RemoteImage)[]): void {
    for (const tab of tabs) {
        const found = remoteTabs.filter((each) => tab.matches(each.name));
        if (found.length > 1) {
            throw new UsageError(`The target has ${found.length} tabs named ${tab.name}; delete or rename all but one.`);
        }
        if (found.length) tab.elementId = found[0]!.elementId;
    }
}

/**
 * Pushes the plan's images, then its studios in waves, each after the studios it imports, importing the target's
 * tabs at the versions just pushed: 1 call per image and studio pushed, and 1 per tab created, plus anonymous listings.
 */
export async function runPushTo(remote: Remote, plan: PushToPlan): Promise<void> {
    const instance = plan.instance;
    // Each file pushed (or already the same) -> its tab in the target, and the version its importers name
    const targets = new Map<string, [string, string]>();
    const unchanged = plan.unchangedImages.map((image) => image.path);
    let listedImages = new Map<string, string>();
    if (unchanged.length) {
        listedImages = new Map((await remote.listImages(instance)).map((image) => [image.elementId, image.microversionId]));
    }
    for (const image of plan.images) {
        if (unchanged.includes(image.path)) {
            targets.set(image.path, [image.elementId!, listedImages.get(image.elementId!)!]);
            continue;
        }
        const data = readBytes(image.file);
        const uploaded = image.elementId
            ? await remote.updateImage(instance, image.elementId, image.name, data)
            : await remote.uploadImage(instance, image.name, data);
        image.elementId = uploaded.elementId;
        targets.set(image.path, [uploaded.elementId, uploaded.microversionId]);
    }

    await mapLimit(
        plan.studios.filter((tab) => tab.elementId === null),
        MAX_WORKERS,
        async (tab) => {
            tab.elementId = (await remote.create(instance, tab.name)).elementId;
        }
    );

    const push = async (tab: Tab): Promise<void> => {
        // Imports by path, and of the backend's tabs by id, of the target's tabs instead
        const byBackendId = new Map<string, [string, string]>();
        for (const [path, target] of targets) {
            if (plan.backendIds.has(path)) byBackendId.set(plan.backendIds.get(path)!, target);
        }
        const code = retargetImports(resolvePathImports(readText(tab.file), targets), byBackendId);
        await remote.push(instance, tab.elementId!, code);
    };

    const pushed: Tab[] = [];
    for (const wave of waves(plan)) {
        if (pushed.length) {
            // The new microversions of the studios pushed so far, which their importers' imports name
            const listed = new Map((await remote.listStudios(instance)).map((studio) => [studio.elementId, studio.microversionId]));
            for (const tab of pushed) targets.set(tab.path, [tab.elementId!, listed.get(tab.elementId!) ?? ""]);
        }
        await mapLimit(wave, MAX_WORKERS, push);
        pushed.push(...wave);
    }
}

/** The studios in waves, each after every studio it imports (they're in import order, so this can't stall). */
function waves(plan: PushToPlan): Tab[][] {
    const result: Tab[][] = [];
    const done = new Set<string>();
    let waiting = [...plan.studios];
    while (waiting.length) {
        const wave = waiting.filter((tab) => plan.imports.get(tab.path)!.every((path) => done.has(path)));
        result.push(wave);
        for (const tab of wave) done.add(tab.path);
        waiting = waiting.filter((tab) => !wave.includes(tab));
    }
    return result;
}
