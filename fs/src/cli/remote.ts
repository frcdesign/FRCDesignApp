/** A thin layer over the Onshape API exposing exactly what the CLI needs from Onshape. */

import type { Built, ConfiguredStudio, Diagnosis } from "./configured-studios.ts";
import type { FrontendTab } from "./frontend.ts";
import { ANONYMOUS_REFUSALS, Api, ApiError } from "../onshape-api/api.ts";
import {
    createFeatureStudio,
    createPartStudio,
    branchWorkspace,
    createVersion,
    deleteElement,
    deleteWorkspace,
    downloadFile,
    getContents,
    getDefaultWorkspace,
    getDocument,
    getDocumentContents,
    getDocumentElements,
    getFeatureSpecs,
    getFeatures,
    getLatestStdVersion,
    getVersions,
    getWorkspaces,
    renameElement,
    updateContents,
    uploadFileCreateElement,
    uploadFileUpdateElement
} from "../onshape-api/endpoints.ts";
import { DocumentPath, ElementPath, InstancePath } from "../onshape-api/paths.ts";
import { ElementType } from "../onshape-api/types.ts";
import { extname, join, stem } from "../util/path.ts";

/** A Feature Studio in Onshape; its microversion changes whenever it changes in Onshape. */
export class RemoteStudio {
    constructor(
        public elementId: string,
        public name: string,
        public microversionId: string
    ) {}
}

// The images which can be synced, by extension: an image tab's file can be imported for a feature's or parameter's
// "Icon", or a "Description Image"
export const IMAGE_TYPES: Record<string, string> = { ".svg": "image/svg+xml", ".png": "image/png" };

/** An image in Onshape: a blob element (tab) holding an image file. */
export class RemoteImage {
    constructor(
        public elementId: string,
        public name: string,
        public microversionId: string,
        /** Its file's MIME type */
        public dataType = "image/svg+xml"
    ) {}

    get extension(): string {
        return Object.entries(IMAGE_TYPES).find(([, type]) => type === this.dataType)?.[0] ?? ".svg";
    }
}

// Files named like `screenshot.local.png` or `example.local.fs` stay in the repo, and aren't synced with tabs
export const LOCAL_SUFFIX = ".local";

/** Whether a file name is a local one (like `example.local.fs`), which isn't synced. */
export function isLocal(name: string): boolean {
    return stem(name).toLowerCase().endsWith(LOCAL_SUFFIX);
}

/** The MIME type of an image file name, if it's an image which can be synced (not a `.local.png` or `.local.svg`). */
export function imageType(name: string): string | null {
    if (isLocal(name)) return null;
    return IMAGE_TYPES[extname(name).toLowerCase()] ?? null;
}

export function safeFileName(name: string): string {
    name = name.replace(/[/\\]/g, "_").trim();
    return ["", ".", ".."].includes(name) ? "_" : name;
}

/** The path a studio is first pulled to, relative to the code folder (using /). */
export function relativePathFor(studioName: string, folders: readonly string[] = []): string {
    return join(...folders.map(safeFileName), fileNameFor(studioName));
}

/** The local file name used for a Feature Studio. */
export function fileNameFor(studioName: string): string {
    const name = safeFileName(studioName);
    return name.endsWith(".fs") ? name : name + ".fs";
}

export class Version {
    constructor(
        public id: string,
        public name: string,
        public description = ""
    ) {}
}

/**
 * A document anyone with its link can open (public or link-shared), as `fs push --to` checks it before writing to
 * it: fs lists tabs anonymously, which only works for those.
 */
export class RemoteDocument {
    constructor(
        public name: string,
        /** Whether it's public, rather than only link-shared */
        public isPublic: boolean
    ) {}
}

/** A workspace (a branch) of a document. */
export class RemoteWorkspace {
    constructor(
        public id: string,
        public name: string,
        /** The document's microversion it is at */
        public microversionId: string
    ) {}
}

export interface Remote {
    /** Lists the Feature Studios in a document, with their microversions (but not folders). */
    listStudios(instance: InstancePath): Promise<RemoteStudio[]>;
    /** Maps element ids to the folders containing them, outermost first. */
    studioFolders(instance: InstancePath): Promise<Map<string, string[]>>;
    pull(instance: InstancePath, elementId: string): Promise<string>;
    push(instance: InstancePath, elementId: string, code: string): Promise<void>;
    /** Creates a Feature Studio at the top level of the document. */
    create(instance: InstancePath, name: string): Promise<RemoteStudio>;
    /** Deletes a Feature Studio's tab. */
    delete(instance: InstancePath, elementId: string): Promise<void>;
    /** Renames a tab (2 calls). */
    rename(instance: InstancePath, elementId: string, name: string): Promise<void>;
    /** The names of the custom features defined in a Feature Studio. */
    featureNames(instance: InstancePath, elementId: string): Promise<string[]>;
    /** Every version of a document, oldest first. */
    versions(instance: InstancePath): Promise<Version[]>;
    createVersion(instance: InstancePath, name: string, description: string): Promise<Version>;
    latestStdVersion(): Promise<string>;
    defaultWorkspace(documentId: string): Promise<InstancePath>;
    /** A document's workspaces, main included: anonymous first, so free for one anyone with the link can open. */
    listWorkspaces(documentId: string): Promise<RemoteWorkspace[]>;
    /** Branches a workspace from another's current microversion, making no version. */
    branchWorkspace(documentId: string, from: RemoteWorkspace, name: string): Promise<RemoteWorkspace>;
    /** Deletes a workspace and its history. */
    deleteWorkspace(workspace: InstancePath): Promise<void>;
    /** The document, if anyone with its link can open it; null if not (anonymous, so free). */
    sharedDocument(documentId: string): Promise<RemoteDocument | null>;
    /** Lists the images (blob elements holding SVGs or PNGs) in a document, with their microversions. */
    listImages(instance: InstancePath): Promise<RemoteImage[]>;
    downloadImage(instance: InstancePath, elementId: string): Promise<Uint8Array>;
    /** Creates an image tab named name (a file name, like robotIcon.svg) at the top level of the document. */
    uploadImage(instance: InstancePath, name: string, data: Uint8Array): Promise<RemoteImage>;
    /** Replaces an image tab's file, returning its new microversion. */
    updateImage(instance: InstancePath, elementId: string, name: string, data: Uint8Array): Promise<RemoteImage>;
    /** Writes a file to the tab of that name, which it creates if there's none (2 calls, 1 anonymous); its id. */
    putFile(instance: InstancePath, name: string, data: Uint8Array, contentType: string): Promise<string>;
    /** Every tab in tab-bar order, with its folders (see frontend.ts). */
    frontendTabs(instance: InstancePath): Promise<FrontendTab[]>;
    /** Whether a Part Studio has any features (an anonymous call, for a document anyone with the link can open). */
    hasFeatures(instance: InstancePath, elementId: string): Promise<boolean>;
    /** Creates an empty Part Studio at the top level; returns its element id. */
    createPartStudio(instance: InstancePath, name: string): Promise<string>;
    /** The file in the blob tab named `name`, or null without one. */
    readFile(instance: InstancePath, name: string): Promise<Uint8Array | null>;
    /** Makes a configured Part Studio in a workspace, from a Feature Studio there (4 or 5 calls). */
    buildStudio(
        instance: InstancePath,
        studio: ConfiguredStudio,
        featureStudioId: string,
        microversionId: string,
        elementId?: string | null,
        byName?: boolean
    ): Promise<Built>;
    /** Which part of a studio's configuration Onshape refuses (a call per stage, and 2 or 3 more). */
    diagnoseStudio(instance: InstancePath, studio: ConfiguredStudio, builtTab: string): Promise<Diagnosis>;
}

export class OnshapeRemote implements Remote {
    constructor(public api: Api) {}

    async listStudios(instance: InstancePath): Promise<RemoteStudio[]> {
        const elements = await getDocumentElements(this.api, instance, ElementType.FEATURE_STUDIO);
        return elements.map((element) => new RemoteStudio(element.id, element.name, element.microversionId));
    }

    async studioFolders(instance: InstancePath): Promise<Map<string, string[]>> {
        // As of Onshape 1.221 (Oct 2026) the contents endpoint returns 400 "Invalid JSON input." for every document,
        // regardless of auth, API version or query; callers fall back to the top level folder until Onshape fixes it
        const contents = await getDocumentContents(this.api, instance);
        return folderPaths(contents.folders);
    }

    async pull(instance: InstancePath, elementId: string): Promise<string> {
        return (await getContents(this.api, ElementPath.fromInstance(instance, elementId))).contents;
    }

    async push(instance: InstancePath, elementId: string, code: string): Promise<void> {
        await updateContents(this.api, ElementPath.fromInstance(instance, elementId), code);
    }

    async create(instance: InstancePath, name: string): Promise<RemoteStudio> {
        const response = await createFeatureStudio(this.api, instance, name);
        return new RemoteStudio(response.id, response.name, response.microversionId);
    }

    async delete(instance: InstancePath, elementId: string): Promise<void> {
        await deleteElement(this.api, ElementPath.fromInstance(instance, elementId));
    }

    async rename(instance: InstancePath, elementId: string, name: string): Promise<void> {
        await renameElement(this.api, ElementPath.fromInstance(instance, elementId), name);
    }

    async featureNames(instance: InstancePath, elementId: string): Promise<string[]> {
        const specs = await getFeatureSpecs(this.api, ElementPath.fromInstance(instance, elementId));
        return specs.featureSpecs.map((spec) => spec.featureTypeName);
    }

    async versions(instance: InstancePath): Promise<Version[]> {
        return (await getVersions(this.api, instance)).map(
            (version) => new Version(version.id, version.name, version.description || "")
        );
    }

    async createVersion(instance: InstancePath, name: string, description: string): Promise<Version> {
        const response = await createVersion(this.api, instance, name, description);
        return new Version(response.id, response.name, description);
    }

    latestStdVersion(): Promise<string> {
        return getLatestStdVersion(this.api);
    }

    defaultWorkspace(documentId: string): Promise<InstancePath> {
        return getDefaultWorkspace(this.api, new DocumentPath(documentId));
    }

    async listWorkspaces(documentId: string): Promise<RemoteWorkspace[]> {
        const workspaces = await getWorkspaces(this.api, new DocumentPath(documentId), { anonymous: true });
        return workspaces.map((workspace) => new RemoteWorkspace(workspace.id, workspace.name, workspace.microversion));
    }

    async branchWorkspace(documentId: string, from: RemoteWorkspace, name: string): Promise<RemoteWorkspace> {
        const made = await branchWorkspace(this.api, new DocumentPath(documentId), from.id, from.microversionId, name);
        return new RemoteWorkspace(made.id, made.name, made.microversion);
    }

    deleteWorkspace(workspace: InstancePath): Promise<void> {
        return deleteWorkspace(this.api, workspace);
    }

    async sharedDocument(documentId: string): Promise<RemoteDocument | null> {
        let info;
        try {
            info = await getDocument(this.api, new DocumentPath(documentId), false);
        } catch (error) {
            if (error instanceof ApiError && ANONYMOUS_REFUSALS.includes(error.statusCode)) return null;
            throw error;
        }
        return new RemoteDocument(info.name ?? "", Boolean(info.public));
    }

    async listImages(instance: InstancePath): Promise<RemoteImage[]> {
        const elements = await getDocumentElements(this.api, instance, ElementType.BLOB);
        const types = Object.values(IMAGE_TYPES);
        return elements
            .filter((element) => types.includes(element.dataType ?? ""))
            .map((element) => new RemoteImage(element.id, element.name, element.microversionId, element.dataType ?? ""));
    }

    downloadImage(instance: InstancePath, elementId: string): Promise<Uint8Array> {
        return downloadFile(this.api, ElementPath.fromInstance(instance, elementId));
    }

    async uploadImage(instance: InstancePath, name: string, data: Uint8Array): Promise<RemoteImage> {
        const contentType = checkedImageType(name);
        const response = await uploadFileCreateElement(this.api, instance, name, data, contentType);
        return new RemoteImage(response.id, response.name, response.microversionId, contentType);
    }

    async updateImage(instance: InstancePath, elementId: string, name: string, data: Uint8Array): Promise<RemoteImage> {
        const contentType = checkedImageType(name);
        const path = ElementPath.fromInstance(instance, elementId);
        const response = await uploadFileUpdateElement(this.api, path, name, data, contentType);
        return new RemoteImage(response.id, response.name, response.microversionId, contentType);
    }

    private async blobTabs(instance: InstancePath, name: string): Promise<string[]> {
        const tabs = (await getDocumentElements(this.api, instance, ElementType.BLOB))
            .filter((element) => element.name === name)
            .map((element) => element.id);
        if (tabs.length > 1) throw new Error(`The document has ${tabs.length} tabs named ${name}; delete all but one.`);
        return tabs;
    }

    async putFile(instance: InstancePath, name: string, data: Uint8Array, contentType: string): Promise<string> {
        const tabs = await this.blobTabs(instance, name);
        if (tabs.length) {
            const path = ElementPath.fromInstance(instance, tabs[0]!);
            return (await uploadFileUpdateElement(this.api, path, name, data, contentType)).id;
        }
        return (await uploadFileCreateElement(this.api, instance, name, data, contentType)).id;
    }

    async frontendTabs(instance: InstancePath): Promise<FrontendTab[]> {
        const { tabsInOrder } = await import("./frontend.ts");
        const tabs = await getDocumentElements(this.api, instance);
        let root;
        try {
            root = (await getDocumentContents(this.api, instance)).folders;
        } catch (error) {
            if (!(error instanceof ApiError)) throw error;
            // See `studioFolders`: without the tree, an example is found by its name alone
            root = null;
        }
        return tabsInOrder(tabs, root);
    }

    async hasFeatures(instance: InstancePath, elementId: string): Promise<boolean> {
        const features = await getFeatures(this.api, ElementPath.fromInstance(instance, elementId));
        return Boolean(features.features?.length);
    }

    async createPartStudio(instance: InstancePath, name: string): Promise<string> {
        return (await createPartStudio(this.api, instance, name)).id;
    }

    async readFile(instance: InstancePath, name: string): Promise<Uint8Array | null> {
        const tabs = await this.blobTabs(instance, name);
        if (!tabs.length) return null;
        return downloadFile(this.api, ElementPath.fromInstance(instance, tabs[0]!));
    }

    async buildStudio(
        instance: InstancePath,
        studio: ConfiguredStudio,
        featureStudioId: string,
        microversionId: string,
        elementId: string | null = null,
        byName = true
    ): Promise<Built> {
        const { build } = await import("./configured-studios.ts");
        return build(this.api, instance, studio, featureStudioId, microversionId, elementId, byName);
    }

    async diagnoseStudio(instance: InstancePath, studio: ConfiguredStudio, builtTab: string): Promise<Diagnosis> {
        const { diagnose } = await import("./configured-studios.ts");
        return diagnose(this.api, instance, studio, builtTab);
    }
}

function checkedImageType(name: string): string {
    const contentType = imageType(name);
    if (contentType === null) {
        throw new Error(`${name} isn't an image which can be synced (${Object.keys(IMAGE_TYPES).join(", ")}).`);
    }
    return contentType;
}

/** Maps element ids to the folders containing them, given the contents endpoint's folder tree. */
export function folderPaths(root: unknown): Map<string, string[]> {
    const paths = new Map<string, string[]>();
    const walk = (group: Record<string, any>, path: string[]): void => {
        for (const node of group.groups ?? []) {
            if (typeof node !== "object" || node === null || Array.isArray(node)) continue;
            if (node.elementId) paths.set(node.elementId, path);
            else if ("groups" in node || "groupName" in node) walk(node, [...path, node.groupName || ""]);
        }
    };
    if (typeof root === "object" && root !== null && !Array.isArray(root)) walk(root as Record<string, any>, []);
    return paths;
}
