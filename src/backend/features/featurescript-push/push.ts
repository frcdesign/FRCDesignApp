/**
 * Push FeatureScripts: what a pull request changed in its FeatureScripts, as
 * built into its Preview, written to the main workspace of the user's
 * FeatureScript document. Conflicts are decided as `fs push` decides them
 * (`compare` in `fs/src/cli/workspace.ts`): anything else is listed and
 * written only once asked. Each write ends with the push record. It creates
 * tabs, and deletes and commits nothing.
 */
import type { PostOptions, QueryOptions } from "../../lib/query-params";
import type { PushConflict, PushResult } from "./contract";
import {
    contentHash,
    fileNameOfTab,
    pathImports,
    pathImportsToIds,
    splitRecord,
    withRecord
} from "./imports";

/** A FeatureScript the branch changed, as the build bundled it. */
export interface BundledFile {
    /** Relative to the code folder, using /. */
    path: string;
    code: string;
    /** `contentHash` of the file at the merge-base; undefined if it wasn't there. */
    base?: string;
}

export interface FeatureScriptBundle {
    /** The branch named in push records. */
    branch: string;
    /** What the branch changed since its merge-base with staging, or every file on staging and main. */
    files: BundledFile[];
    /** Every FeatureScript and image in the code folder, which imports name; images are pushed by `fs`, never here. */
    paths: string[];
    /** The backend document's tab of each path, from fs-studios.json. */
    backendElementIds: Record<string, string>;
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

/**
 * Each path's tab: by element id where fs-studios.json names one that's there,
 * else by file name, as a new tab is paired with its file.
 */
export function pairTabs(
    elements: ElementInfo[],
    paths: string[],
    elementIds: Readonly<Record<string, string>>
): Map<string, ElementInfo> {
    const byId = new Map(elements.map((element) => [element.id, element]));
    const byName = new Map<string, ElementInfo>();
    for (const element of elements) {
        const name = fileNameOfTab(
            element.name,
            element.elementType === STUDIO
        );
        if (!byName.has(name)) byName.set(name, element);
    }
    const tabs = new Map<string, ElementInfo>();
    for (const path of paths) {
        const id = elementIds[path];
        const tab =
            (id === undefined ? undefined : byId.get(id)) ??
            byName.get(basename(path));
        if (tab !== undefined) tabs.set(path, tab);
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

/** @param elementIds Each path's tab, when the document is the backend's. */
export async function pushFeatureScripts(
    api: PushApi,
    bundle: FeatureScriptBundle,
    documentId: string,
    overwrite: ReadonlySet<string>,
    elementIds: Readonly<Record<string, string>> = {}
): Promise<PushResult> {
    const document = await api.get<{ defaultWorkspace: { id: string } }>(
        `/documents/${documentId}`
    );
    const workspace = `/d/${documentId}/w/${document.defaultWorkspace.id}`;
    const paths = [
        ...new Set([...bundle.paths, ...bundle.files.map((file) => file.path)])
    ];
    const listTabs = async () =>
        pairTabs(
            await api.get<ElementInfo[]>(`/documents${workspace}/elements`),
            paths,
            elementIds
        );

    let tabs = await listTabs();
    const pathOf = new Map(
        [...tabs].map(([path, tab]) => [tab.id, path] as const)
    );

    const toCreate: BundledFile[] = [];
    const toUpdate: BundledFile[] = [];
    const conflicts: PushConflict[] = [];
    let unchanged = 0;
    for (const file of bundle.files) {
        const tab = tabs.get(file.path);
        if (tab === undefined) {
            toCreate.push(file);
            continue;
        }
        const remote = await api.get<{ contents: string }>(
            `/featurestudios${workspace}/e/${tab.id}`
        );
        const { code, record } = splitRecord(remote.contents);
        const theirs = await contentHash(code, pathOf);
        const recorded = record !== undefined && record.hash === theirs;
        if (theirs === (await contentHash(file.code))) unchanged++;
        else if (
            (recorded && record.branch === bundle.branch) ||
            theirs === file.base ||
            overwrite.has(file.path)
        ) {
            toUpdate.push(file);
        } else {
            conflicts.push({
                path: file.path,
                lastPushedFrom: recorded ? record.branch : undefined
            });
        }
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
        tabs = await listTabs();
        const targets = new Map(
            [...tabs].map(
                ([path, tab]) =>
                    [
                        path,
                        { elementId: tab.id, version: tab.microversionId }
                    ] as const
            )
        );
        for (const file of wave) {
            const tab = tabs.get(file.path);
            if (tab === undefined) throw new Error(`No tab for ${file.path}`);
            const record = {
                branch: bundle.branch,
                hash: await contentHash(file.code)
            };
            await api.post(`/featurestudios${workspace}/e/${tab.id}`, {
                body: {
                    contents: withRecord(
                        pathImportsToIds(file.code, targets),
                        record
                    )
                }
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
