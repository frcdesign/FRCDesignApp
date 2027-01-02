/** A thin layer over the Onshape API exposing exactly what the CLI needs from Onshape. */

import type { Built, ConfiguredStudio, Diagnosis } from "./configured-studios.ts";
import type { FrontendTab } from "./frontend.ts";
import { ANONYMOUS_REFUSALS, Api, ApiError } from "../onshape-api/api.ts";
import {
    createFeatureStudio,
    createPartStudio,
    createVersion,
    deleteElement,
    downloadFile,
    getElementThumbnail,
    getConfiguration,
    getContents,
    getDefaultWorkspace,
    getDocument,
    getDocumentContents,
    getDocumentElements,
    getElementMetadata,
    getFeatureSpecs,
    getFeatures,
    getLatestStdVersion,
    getVersions,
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
        public description = "",
        /** When Onshape made it, ISO 8601. */
        public createdAt?: string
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

export interface Remote {
    /** Lists the Feature Studios in a document, with their microversions (but not folders). */
    listStudios(instance: InstancePath): Promise<RemoteStudio[]>;
    /** Lists the Part Studios in a document, with their microversions (anonymous). */
    listPartStudios(instance: InstancePath): Promise<RemoteStudio[]>;
    /** A Part Studio's configuration as Onshape stores it. */
    configuration(instance: InstancePath, elementId: string): Promise<Record<string, unknown>>;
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
    /** The document, if anyone with its link can open it; null if not (anonymous, so free). */
    sharedDocument(documentId: string): Promise<RemoteDocument | null>;
    /** Lists the images (blob elements holding SVGs or PNGs) in a document, with their microversions. */
    listImages(instance: InstancePath): Promise<RemoteImage[]>;
    downloadImage(instance: InstancePath, elementId: string): Promise<Uint8Array>;
    /** Creates an image tab named name (a file name, like robotIcon.svg) at the top level of the document. */
    uploadImage(instance: InstancePath, name: string, data: Uint8Array): Promise<RemoteImage>;
    /** Replaces an image tab's file, returning its new microversion. */
    updateImage(instance: InstancePath, elementId: string, name: string, data: Uint8Array): Promise<RemoteImage>;
    /** A tab's name now, which the listings can lag behind (signed). */
    tabName(instance: InstancePath, elementId: string): Promise<string | undefined>;
    /** Every tab in tab-bar order, with its folders (see frontend.ts). */
    frontendTabs(instance: InstancePath): Promise<FrontendTab[]>;
    /** A tab's thumbnail at a size (`WxH`), as Onshape renders it. */
    thumbnail(instance: InstancePath, elementId: string, size: string): Promise<Uint8Array>;
    /** Whether a Part Studio has any features (an anonymous call, for a document anyone with the link can open). */
    hasFeatures(instance: InstancePath, elementId: string): Promise<boolean>;
    /** The id of a Part Studio's one feature of a type, or undefined without one. */
    featureIdOf(instance: InstancePath, elementId: string, featureType: string): Promise<string | undefined>;
    /** Creates an empty Part Studio at the top level. */
    createPartStudio(instance: InstancePath, name: string): Promise<RemoteStudio>;
    /** Makes a configured Part Studio in a workspace, from a Feature Studio there (4 or 5 calls), never in `except`. */
    buildStudio(
        instance: InstancePath,
        studio: ConfiguredStudio,
        featureStudioId: string,
        microversionId: string,
        elementId?: string | null,
        byName?: boolean,
        except?: ReadonlySet<string>
    ): Promise<Built>;
    /** Which part of a studio's configuration Onshape refuses (a call per stage, and 2 or 3 more). */
    diagnoseStudio(instance: InstancePath, studio: ConfiguredStudio, builtTab: string): Promise<Diagnosis>;
}

export class OnshapeRemote implements Remote {
    // Read once a command, as each release asks for both
    private versionLists = new Map<string, Promise<Version[]>>();
    private stdVersion: Promise<string> | undefined;

    constructor(public api: Api) {}

    async listStudios(instance: InstancePath): Promise<RemoteStudio[]> {
        const elements = await getDocumentElements(this.api, instance, ElementType.FEATURE_STUDIO);
        return elements.map((element) => new RemoteStudio(element.id, element.name, element.microversionId));
    }

    async listPartStudios(instance: InstancePath): Promise<RemoteStudio[]> {
        const elements = await getDocumentElements(this.api, instance, ElementType.PART_STUDIO);
        return elements.map((element) => new RemoteStudio(element.id, element.name, element.microversionId));
    }

    configuration(instance: InstancePath, elementId: string): Promise<Record<string, unknown>> {
        return getConfiguration(this.api, ElementPath.fromInstance(instance, elementId));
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
        const read = async (): Promise<Version[]> =>
            (await getVersions(this.api, instance)).map(
                (version) => new Version(version.id, version.name, version.description || "", version.createdAt)
            );
        if (!this.versionLists.has(instance.documentId)) this.versionLists.set(instance.documentId, read());
        return [...(await this.versionLists.get(instance.documentId)!)];
    }

    async createVersion(instance: InstancePath, name: string, description: string): Promise<Version> {
        const response = await createVersion(this.api, instance, name, description);
        const version = new Version(response.id, response.name, description, response.createdAt);
        (await this.versionLists.get(instance.documentId))?.push(version);
        return version;
    }

    latestStdVersion(): Promise<string> {
        return (this.stdVersion ??= getLatestStdVersion(this.api));
    }

    defaultWorkspace(documentId: string): Promise<InstancePath> {
        return getDefaultWorkspace(this.api, new DocumentPath(documentId));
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

    async tabName(instance: InstancePath, elementId: string): Promise<string | undefined> {
        const { properties } = await getElementMetadata(this.api, ElementPath.fromInstance(instance, elementId));
        return (properties ?? []).find((property: { name: string }) => property.name === "Name")?.value;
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

    thumbnail(instance: InstancePath, elementId: string, size: string): Promise<Uint8Array> {
        return getElementThumbnail(this.api, ElementPath.fromInstance(instance, elementId), size);
    }

    async hasFeatures(instance: InstancePath, elementId: string): Promise<boolean> {
        const features = await getFeatures(this.api, ElementPath.fromInstance(instance, elementId));
        return Boolean(features.features?.length);
    }

    async featureIdOf(instance: InstancePath, elementId: string, featureType: string): Promise<string | undefined> {
        const list = await getFeatures(this.api, ElementPath.fromInstance(instance, elementId));
        const features: { featureId: string; featureType: string }[] = list.features ?? [];
        return features.find((feature) => feature.featureType === featureType)?.featureId;
    }

    async createPartStudio(instance: InstancePath, name: string): Promise<RemoteStudio> {
        const response = await createPartStudio(this.api, instance, name);
        return new RemoteStudio(response.id, response.name, response.microversionId);
    }

    async buildStudio(
        instance: InstancePath,
        studio: ConfiguredStudio,
        featureStudioId: string,
        microversionId: string,
        elementId: string | null = null,
        byName = true,
        except?: ReadonlySet<string>
    ): Promise<Built> {
        const { build } = await import("./configured-studios.ts");
        return build(this.api, instance, studio, featureStudioId, microversionId, elementId, byName, except);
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
