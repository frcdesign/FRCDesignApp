/**
 * Push FeatureScripts: a pull request's FeatureScripts, as built into its
 * Preview, written to the main workspace of the user's FeatureScript document.
 * A studio is overwritten only when Onshape's copy matches a recent version on
 * the branch; anything else is listed and written only once asked. It creates
 * tabs, and deletes and commits nothing.
 */
import type { PostOptions, QueryOptions } from "../../lib/query-params";
import type { PushResult } from "./contract";
import {
    fileNameOfTab,
    fingerprint,
    idImportsToPaths,
    pathImports,
    pathImportsToIds
} from "./imports";

/** A FeatureScript as the build bundled it. */
export interface BundledFile {
    /** Relative to the code folder, using /. */
    path: string;
    code: string;
    /** Fingerprints of its recent versions in the branch's git history. */
    history: string[];
}

export interface FeatureScriptBundle {
    files: BundledFile[];
    /** Images FeatureScripts import, by path; pushed by `fs`, never here. */
    images: string[];
}

/** What the push asks of Onshape; `OnshapeApi` has it. */
export interface PushApi {
    get<T>(path: string, options?: QueryOptions): Promise<T>;
    post<T>(path: string, options?: PostOptions): Promise<T>;
}

interface ElementInfo {
    id: string;
    name: string;
    elementType: string;
    microversionId: string;
}

const STUDIO = "FEATURESTUDIO";

function basename(path: string): string {
    return path.slice(path.lastIndexOf("/") + 1);
}

/** Tabs by the file name they pair with: a new tab is paired with its file by name. */
function tabsByFileName(elements: ElementInfo[]): Map<string, ElementInfo> {
    const tabs = new Map<string, ElementInfo>();
    for (const element of elements) {
        const name = fileNameOfTab(
            element.name,
            element.elementType === STUDIO
        );
        if (!tabs.has(name)) tabs.set(name, element);
    }
    return tabs;
}

/** Files to write in waves, each after the files it imports among them. */
export function importWaves(files: BundledFile[]): BundledFile[][] {
    let waiting = [...files];
    const waves: BundledFile[][] = [];
    while (waiting.length) {
        const pending = new Set(waiting.map((file) => file.path));
        const wave = waiting.filter((file) =>
            pathImports(file.code).every(
                (path) => path === file.path || !pending.has(path)
            )
        );
        if (!wave.length) {
            throw new Error(
                `These FeatureScripts import each other: ${waiting.map((file) => file.path).join(", ")}`
            );
        }
        waves.push(wave);
        waiting = waiting.filter((file) => !wave.includes(file));
    }
    return waves;
}

export async function pushFeatureScripts(
    api: PushApi,
    bundle: FeatureScriptBundle,
    documentId: string,
    overwrite: ReadonlySet<string>
): Promise<PushResult> {
    const document = await api.get<{ defaultWorkspace: { id: string } }>(
        `/documents/${documentId}`
    );
    const workspace = `/d/${documentId}/w/${document.defaultWorkspace.id}`;
    const listElements = () =>
        api.get<ElementInfo[]>(`/documents${workspace}/elements`);

    let tabs = tabsByFileName(await listElements());
    const byFileName = new Map(
        [...bundle.files.map((file) => file.path), ...bundle.images].map(
            (path) => [basename(path), path]
        )
    );
    const pathOf = new Map<string, string>();
    for (const [name, tab] of tabs) {
        const path = byFileName.get(name);
        if (path !== undefined) pathOf.set(tab.id, path);
    }

    const toCreate: BundledFile[] = [];
    const toUpdate: BundledFile[] = [];
    const conflicts: string[] = [];
    let unchanged = 0;
    for (const file of bundle.files) {
        const tab = tabs.get(basename(file.path));
        if (tab === undefined) {
            toCreate.push(file);
            continue;
        }
        const remote = await api.get<{ contents: string }>(
            `/featurestudios${workspace}/e/${tab.id}`
        );
        const theirs = await fingerprint(
            idImportsToPaths(remote.contents, pathOf)
        );
        if (theirs === (await fingerprint(file.code))) unchanged++;
        else if (file.history.includes(theirs) || overwrite.has(file.path)) {
            toUpdate.push(file);
        } else conflicts.push(file.path);
    }
    if (conflicts.length) {
        return { conflicts, created: [], updated: [], unchanged };
    }

    for (const file of toCreate) {
        await api.post(`/featurestudios${workspace}`, {
            body: { name: basename(file.path) }
        });
    }
    for (const wave of importWaves([...toCreate, ...toUpdate])) {
        // Each wave imports the versions the waves before it just made.
        tabs = tabsByFileName(await listElements());
        const targets = new Map<
            string,
            { elementId: string; version: string }
        >();
        for (const [name, tab] of tabs) {
            const path = byFileName.get(name);
            if (path !== undefined) {
                targets.set(path, {
                    elementId: tab.id,
                    version: tab.microversionId
                });
            }
        }
        for (const file of wave) {
            const tab = tabs.get(basename(file.path));
            if (tab === undefined) throw new Error(`No tab for ${file.path}`);
            await api.post(`/featurestudios${workspace}/e/${tab.id}`, {
                body: { contents: pathImportsToIds(file.code, targets) }
            });
        }
    }
    return {
        conflicts: [],
        created: toCreate.map((file) => file.path),
        updated: toUpdate.map((file) => file.path),
        unchanged
    };
}
